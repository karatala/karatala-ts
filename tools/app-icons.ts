// Makes application, tray and status icons from the original SVG files.
// Usage: bun vendor/shared/tools/app-icons.ts [path of app-icons.json, default: app-icons.json in the current folder]
// Paths in app-icons.json are relative to the folder that has it. The format is in docs/APP_ICONS.md.
// The application supplies the sharp package. Native build scripts can import the functions for Android, iOS and macOS icons.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, utimes, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { basename, dirname, extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export interface IconSource {
  /** The original SVG file. */
  source: string;
  /** An optional simpler SVG for small sizes. */
  small?: string;
  /** The largest size that uses the small SVG. The default is 32. */
  smallUpTo?: number;
  /** Colors to replace in the SVG, for example { "#ED1C24": "#0B0B0D" }. */
  colors?: Record<string, string>;
  /** The id values of SVG elements to leave out, for example the background. */
  hide?: string[];
  /** The color of a round status mark in the lower right corner. */
  badge?: string;
}
export interface IconOutput { file: string; size?: number; sizes?: number[]; background?: string; }
export interface IconConfig { icons: Record<string, IconSource & { outputs: IconOutput[] }>; }

const example = '{ "icons": { "app": { "source": "assets/app.svg", "outputs": [{ "file": "assets/app.ico" }, { "file": "assets/app.png", "size": 512 }] } } }';
const windowsSizes = [16, 20, 24, 32, 40, 48, 64, 128, 256];
const hexColor = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

let sharpPackage: Promise<typeof import("sharp")> | undefined;
function loadSharp() {
  return sharpPackage ??= (async () => {
    try { return (await import("sharp")).default; } catch { }
    try { return (await import(pathToFileURL(createRequire(resolve("package.json")).resolve("sharp")).href)).default; }
    catch (cause) { throw new Error('The "sharp" package is not installed. Run "bun add --dev sharp" in the folder where you start this command.', { cause }); }
  })();
}

function checkColor(value: unknown, field: string) {
  if (typeof value !== "string" || !hexColor.test(value)) throw new Error(`${field} is ${JSON.stringify(value)}, which is not a hex color. Write it as "#E5484D".`);
}

async function readSvg(icon: IconSource, path: string) {
  if (extname(path).toLowerCase() !== ".svg") throw new Error(`The source "${path}" is not an SVG file. Give the original drawing, for example "assets/app.svg".`);
  let svg: string;
  try { svg = await readFile(path, "utf8"); }
  catch (cause) { throw new Error(`Cannot read the source "${path}". Check its path in the icon settings.`, { cause }); }
  // All colors change in one pass, so two colors can also swap.
  const colors = new Map(Object.entries(icon.colors ?? {}).map(([from, to]) => {
    checkColor(from, "A color to replace");
    checkColor(to, `The new color for "${from}"`);
    return [from.toLowerCase(), to] as const;
  }));
  const used = new Set<string>();
  if (colors.size) svg = svg.replace(/#[0-9a-f]+\b/gi, color => {
    const next = colors.get(color.toLowerCase());
    if (next) used.add(color.toLowerCase());
    return next ?? color;
  });
  for (const color of colors.keys()) if (!used.has(color)) throw new Error(`"${path}" does not contain the color "${color}". Copy the color as it is written in the SVG.`);
  for (const id of icon.hide ?? []) {
    if (!/^[A-Za-z_][\w-]*$/.test(id) || !new RegExp(`\\sid=["']${id}["']`).test(svg)) throw new Error(`"${path}" does not contain an element with the id "${id}". Copy the id from the SVG, for example "background".`);
  }
  if (icon.hide?.length) svg = svg.replace(/<svg\b(?:[^>"']|"[^"]*"|'[^']*')*>/, tag => `${tag}<style>${icon.hide!.map(id => `#${id}`).join(",")}{display:none !important}</style>`);
  return Buffer.from(svg);
}

/** Draws one square PNG. The drawing keeps its proportions and is drawn again for each size. */
export async function renderIcon(icon: IconSource, size: number, background?: string): Promise<Buffer> {
  if (!Number.isInteger(size) || size < 1 || size > 2048) throw new Error(`The icon size ${JSON.stringify(size)} is not valid. Use a whole number from 1 to 2048, for example 256.`);
  if (background !== undefined) checkColor(background, "background");
  if (icon.badge !== undefined) checkColor(icon.badge, "badge");
  const sharp = await loadSharp();
  const svg = await readSvg(icon, icon.small && size <= (icon.smallUpTo ?? 32) ? icon.small : icon.source);
  const canvas = size * (size <= 256 ? 4 : 2);
  const { width, height } = await sharp(svg).metadata();
  const density = Math.min(100000, Math.max(1, 72 * canvas / Math.max(width ?? canvas, height ?? canvas)));
  const transparent = { r: 0, g: 0, b: 0, alpha: 0 };
  let image = await sharp(svg, { density }).resize(canvas, canvas, { fit: "contain", background: transparent }).png().toBuffer();
  if (icon.badge) {
    // The empty ring keeps the mark readable on a drawing of the same color.
    const circle = (radius: number, fill: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${canvas}" height="${canvas}" viewBox="0 0 100 100"><circle cx="75" cy="75" r="${radius}" fill="${fill}"/></svg>`);
    image = await sharp(image).composite([{ input: circle(32, "#fff"), blend: "dest-out" }, { input: circle(25, icon.badge) }]).png().toBuffer();
  }
  let result = sharp(image).resize(size, size);
  if (background) result = result.flatten({ background });
  return result.png({ compressionLevel: 9 }).toBuffer();
}

/** One Windows icon file. Sizes below 128 are bitmaps, because some Windows programs cannot read small PNG pictures in an icon. */
export async function renderIco(icon: IconSource, sizes: readonly number[] = windowsSizes, background?: string): Promise<Buffer> {
  if (!sizes.length || sizes.some(size => !Number.isInteger(size) || size < 1 || size > 256)) throw new Error("An .ico file has sizes from 1 to 256. Use for example [16, 32, 48, 256].");
  const sharp = await loadSharp();
  const images: Buffer[] = [];
  for (const size of sizes) {
    const png = await renderIcon(icon, size, background);
    if (size >= 128) { images.push(png); continue; }
    const pixels = await sharp(png).ensureAlpha().raw().toBuffer();
    const maskRow = Math.ceil(size / 32) * 4;
    const bitmap = Buffer.alloc(40 + size * size * 4 + maskRow * size);
    bitmap.writeUInt32LE(40, 0);
    bitmap.writeInt32LE(size, 4);
    bitmap.writeInt32LE(size * 2, 8); // The height counts the color rows and the mask rows.
    bitmap.writeUInt16LE(1, 12);
    bitmap.writeUInt16LE(32, 14);
    bitmap.writeUInt32LE(size * size * 4 + maskRow * size, 20);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const from = (y * size + x) * 4;
      const row = size - 1 - y;
      const to = 40 + (row * size + x) * 4;
      bitmap[to] = pixels[from + 2];
      bitmap[to + 1] = pixels[from + 1];
      bitmap[to + 2] = pixels[from];
      bitmap[to + 3] = pixels[from + 3];
      const mask = 40 + size * size * 4 + row * maskRow + (x >> 3);
      if (!pixels[from + 3]) bitmap[mask] = bitmap[mask]! | 0x80 >> (x & 7);
    }
    images.push(bitmap);
  }
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  for (const [idx, image] of images.entries()) {
    const entry = 6 + idx * 16;
    header[entry] = header[entry + 1] = sizes[idx]! % 256; // 0 means 256.
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(image.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += image.length;
  }
  return Buffer.concat([header, ...images]);
}

/** Writes only changed files, after all pictures are ready. Returns the changed paths. */
async function writeFiles(files: Map<string, Buffer | string>) {
  const changed: string[] = [];
  for (const [path, value] of files) {
    const data = Buffer.from(value as Buffer);
    if (existsSync(path) && data.equals(await readFile(path))) continue;
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
    changed.push(path);
  }
  return changed;
}

/** The pictures for iconutil, which makes the .icns file on macOS. */
export async function writeMacIconset(icon: IconSource, directory: string) {
  const files = new Map<string, Buffer>();
  for (const size of [16, 32, 128, 256, 512]) {
    files.set(join(directory, `icon_${size}x${size}.png`), await renderIcon(icon, size));
    files.set(join(directory, `icon_${size}x${size}@2x.png`), await renderIcon(icon, size * 2));
  }
  return writeFiles(files);
}

/** One .icns file for a macOS application. Only macOS has iconutil, so call this in a macOS build. */
export async function writeMacIcon(icon: IconSource, file: string) {
  const iconset = `${file.replace(/\.icns$/i, "")}-${process.pid}.iconset`;
  try {
    await writeMacIconset(icon, iconset);
    const { status, stderr, error } = spawnSync("iconutil", ["-c", "icns", iconset, "-o", file], { encoding: "utf8" });
    if (status !== 0) throw new Error(`Cannot make "${file}". Install the Xcode command-line tools with "xcode-select --install", then build again.`, { cause: error ?? stderr });
  } finally { await rm(iconset, { recursive: true, force: true }); }
}

/** Shows a new icon in Finder and the Dock. Call it as the last step of a build, after codesign. macOS keeps the old picture until the date of the .app folder changes, and a build that only replaces files inside it does not change this date. */
export async function refreshMacApp(bundle: string) {
  const path = resolve(bundle);
  const now = new Date();
  await utimes(path, now, now);
  const { status, stderr, error } = spawnSync("/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister", ["-f", path], { encoding: "utf8" });
  if (status !== 0) console.warn(`macOS did not read the new icon of "${path}". Move the application to another folder and back to show it. ${error?.message ?? stderr}`);
}

export interface LinuxDesktopEntry {
  /** The application ID, for example "org.komandir.app". It is the name of both files. */
  id: string;
  name: string;
  /** The path of the built program. Its file name must be the window class, so the desktop can connect a window with the icon. */
  executable: string;
  /** Menu categories, for example ["System", "FileManager"]. */
  categories: string[];
  /** The folder of the user's applications. The default is ~/.local/share/applications. */
  applications?: string;
}

/** Linux has no icon inside a program. This writes <id>.png next to the program and <id>.desktop in the application menu of the user. */
export async function writeLinuxDesktopEntry(icon: IconSource, { id, name, executable, categories, applications = join(process.env.XDG_DATA_HOME || join(homedir(), ".local/share"), "applications") }: LinuxDesktopEntry) {
  const program = resolve(executable);
  if (/[\r\n]/.test(program)) throw new Error("The program folder has a line break in its name. Move the program to another folder and build again.");
  const picture = join(dirname(program), `${id}.png`);
  const entry = join(applications, `${id}.desktop`);
  // A value has its own escaping. Exec adds quotes with a second escaping inside the value.
  const value = (text: string) => text.replaceAll("\\", "\\\\");
  const command = value(`"${program.replace(/[\\"`$]/g, "\\$&")}"`).replaceAll("%", "%%");
  const text = `[Desktop Entry]\nType=Application\nName=${name}\nExec=${command}\nIcon=${value(picture)}\nStartupWMClass=${basename(program)}\nTerminal=false\nCategories=${categories.map(category => `${category};`).join("")}\n`;
  await writeFiles(new Map<string, Buffer | string>([[picture, await renderIcon(icon, 512)], [entry, text]]));
  return { picture, entry };
}

/** The AppIcon.appiconset folder. iOS icons cannot be transparent. */
export async function writeIosIcons(icon: IconSource, directory: string, options: { name: string; background: string }) {
  const filename = `${options.name}-1024.png`;
  return writeFiles(new Map<string, Buffer | string>([
    [join(directory, filename), await renderIcon(icon, 1024, options.background)],
    [join(directory, "Contents.json"), JSON.stringify({ images: [{ filename, idiom: "universal", platform: "ios", size: "1024x1024" }], info: { author: "xcode", version: 1 } }, null, 2)],
  ]));
}

/** Launcher icons in the Android res folder. scale is the part of the adaptive canvas that the drawing fills; launchers can crop outside 0.61. */
export async function writeAndroidIcons(icon: IconSource, resourceRoot: string, options: { background: string; scale?: number }) {
  const sharp = await loadSharp();
  const files = new Map<string, Buffer | string>();
  for (const [density, size] of [["mdpi", 48], ["hdpi", 72], ["xhdpi", 96], ["xxhdpi", 144], ["xxxhdpi", 192]] as const) {
    const directory = join(resourceRoot, `mipmap-${density}`);
    const legacy = await renderIcon(icon, size, options.background);
    files.set(join(directory, "ic_launcher.png"), legacy);
    const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="white"/></svg>`);
    files.set(join(directory, "ic_launcher_round.png"), await sharp(legacy).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer());
    const canvas = size * 108 / 48;
    const mark = await renderIcon(icon, Math.round(canvas * (options.scale ?? 0.6)));
    files.set(join(directory, "ic_launcher_foreground.png"), await sharp({ create: { width: canvas, height: canvas, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: mark, gravity: "centre" }]).png().toBuffer());
  }
  const xml = '<?xml version="1.0" encoding="utf-8"?><adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background><color android:color="BACKGROUND"/></background><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>'.replace("BACKGROUND", options.background);
  for (const name of ["ic_launcher", "ic_launcher_round"]) files.set(join(resourceRoot, "mipmap-anydpi-v26", `${name}.xml`), xml);
  return writeFiles(files);
}

/** Reads app-icons.json and makes its SVG and output paths absolute. */
export async function readIconConfig(path: string): Promise<IconConfig> {
  let config: IconConfig;
  try { config = JSON.parse(await readFile(path, "utf8")); }
  catch (cause) { throw new Error(`Cannot read "${path}". Create this JSON file, for example: ${example}`, { cause }); }
  if (typeof config?.icons !== "object" || config.icons === null || Array.isArray(config.icons)) throw new Error(`"${path}" has no "icons" object. Write it, for example: ${example}`);
  const folder = dirname(resolve(path));
  const icons: IconConfig["icons"] = {};
  for (const [name, icon] of Object.entries(config.icons)) {
    if (typeof icon?.source !== "string" || !Array.isArray(icon.outputs) || !icon.outputs.length || icon.outputs.some(output => typeof output?.file !== "string")) throw new Error(`The icon "${name}" in "${path}" needs a "source" and "outputs" with a "file" in each, for example: ${example}`);
    icons[name] = { ...icon, source: resolve(folder, icon.source), ...(icon.small ? { small: resolve(folder, icon.small) } : {}), outputs: icon.outputs.map(output => ({ ...output, file: resolve(folder, output.file) })) };
  }
  return { icons };
}

/** Makes all files of app-icons.json. Nothing is written if one of them fails. */
export async function generateIcons(path: string) {
  const { icons } = await readIconConfig(path);
  const files = new Map<string, Buffer>();
  for (const [name, icon] of Object.entries(icons)) for (const output of icon.outputs) {
    try {
      if (files.has(output.file)) throw new Error("Two outputs have this path. Give each output its own file.");
      const type = extname(output.file).toLowerCase();
      if (type === ".ico") files.set(output.file, await renderIco(icon, output.sizes, output.background));
      else if (type === ".png") {
        if (output.size === undefined) throw new Error('A PNG needs a "size", for example 512.');
        files.set(output.file, await renderIcon(icon, output.size, output.background));
      } else throw new Error("The file type is not supported. Use .ico or .png.");
    } catch (cause) { throw new Error(`Icon "${name}", file "${output.file}": ${(cause as Error).message}`, { cause }); }
  }
  return { total: files.size, changed: await writeFiles(files) };
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    if (args.length > 1 || args[0]?.startsWith("--")) throw new Error("Give only the path of the settings file, for example: bun vendor/shared/tools/app-icons.ts app-icons.json");
    const { total, changed } = await generateIcons(args[0] ?? "app-icons.json");
    for (const path of changed) console.log(`Wrote ${path}`);
    console.log(`App icons: ${total} files, ${changed.length ? `${changed.length} changed` : "none changed"}.`);
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
