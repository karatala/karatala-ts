import { afterAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";
import { generateIcons, refreshMacApp, renderIcon, writeAndroidIcons, writeIosIcons, writeLinuxDesktopEntry, writeMacIcon } from "../app-icons";

const fixtures = resolve(import.meta.dir, `../../tmp/app-icons-${process.pid}-${Date.now()}`);
const square = (color: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect id="back" width="100" height="100" fill="${color}"/><circle id="mark" cx="50" cy="50" r="25" fill="#00FF00"/></svg>`;
let sequence = 0;

function fixture(icons: unknown, files: Record<string, string> = { "app.svg": square("#FF0000") }): string {
  const folder = join(fixtures, `case ${sequence++}`);
  mkdirSync(folder, { recursive: true });
  for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text);
  writeFileSync(join(folder, "app-icons.json"), JSON.stringify({ icons }));
  return folder;
}
async function pixel(png: Buffer, x: number, y: number) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return [...data.subarray((y * info.width + x) * 4, (y * info.width + x) * 4 + 4)];
}

afterAll(() => rmSync(fixtures, { recursive: true, force: true }));

test("an .ico file has all Windows sizes, with bitmaps below 128 and the small drawing up to 32", async () => {
  const folder = fixture({ app: { source: "app.svg", small: "small.svg", outputs: [{ file: "out/app.ico" }] } }, { "app.svg": square("#FF0000"), "small.svg": square("#0000FF") });
  await generateIcons(join(folder, "app-icons.json"));
  const ico = readFileSync(join(folder, "out/app.ico"));
  const entries = Array.from({ length: ico.readUInt16LE(4) }, (_, idx) => ({ size: ico[6 + idx * 16] || 256, length: ico.readUInt32LE(14 + idx * 16), offset: ico.readUInt32LE(18 + idx * 16) }));
  expect(entries.map(entry => entry.size)).toEqual([16, 20, 24, 32, 40, 48, 64, 128, 256]);
  for (const { size, offset, length } of entries) {
    if (size >= 128) { expect(ico.toString("latin1", offset + 1, offset + 4)).toBe("PNG"); continue; }
    expect(ico.readInt32LE(offset + 8)).toBe(size * 2);
    expect(length).toBe(40 + size * size * 4 + Math.ceil(size / 32) * 4 * size);
    // Blue, green, red, alpha.
    expect([...ico.subarray(offset + 40, offset + 44)]).toEqual(size <= 32 ? [255, 0, 0, 255] : [0, 0, 255, 255]);
  }
  expect(entries.at(-1)!.offset + entries.at(-1)!.length).toBe(ico.length);
});

test("one drawing gives status icons with other colors, a hidden element and a badge", async () => {
  const folder = fixture({});
  const source = join(folder, "app.svg");
  expect(await pixel(await renderIcon({ source, colors: { "#ff0000": "#00ff00", "#00ff00": "#ff0000" } }, 32), 1, 1)).toEqual([0, 255, 0, 255]);
  const hidden = await renderIcon({ source, hide: ["back"] }, 32);
  expect(await pixel(hidden, 1, 1)).toEqual([0, 0, 0, 0]);
  expect(await pixel(hidden, 16, 16)).toEqual([0, 255, 0, 255]);
  const badge = await renderIcon({ source, badge: "#0000FF" }, 32);
  expect(await pixel(badge, 24, 24)).toEqual([0, 0, 255, 255]);
  expect((await pixel(badge, 24, 15))[3]).toBeLessThan(128);
  expect(await pixel(badge, 1, 1)).toEqual([255, 0, 0, 255]);
});

test("a drawing that is not square keeps its proportions, and a background fills the rest", async () => {
  const folder = fixture({}, { "app.svg": '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="50"><rect width="100" height="50" fill="#FF0000"/></svg>' });
  const source = join(folder, "app.svg");
  expect(await pixel(await renderIcon({ source }, 64), 32, 4)).toEqual([0, 0, 0, 0]);
  expect(await pixel(await renderIcon({ source }, 64, "#FFFFFF"), 32, 4)).toEqual([255, 255, 255, 255]);
});

test("a second run changes no files, and an error writes nothing", async () => {
  const outputs = [{ file: "app.png", size: 48 }];
  const folder = fixture({ app: { source: "app.svg", outputs } });
  const config = join(folder, "app-icons.json");
  expect((await generateIcons(config)).changed).toHaveLength(1);
  const before = statSync(join(folder, "app.png")).mtimeMs;
  expect((await generateIcons(config)).changed).toHaveLength(0);
  expect(statSync(join(folder, "app.png")).mtimeMs).toBe(before);
  const broken = fixture({ app: { source: "app.svg", outputs }, off: { source: "app.svg", colors: { "#123456": "#000000" }, outputs: [{ file: "off.png", size: 48 }] } });
  expect(generateIcons(join(broken, "app-icons.json"))).rejects.toThrow('does not contain the color "#123456"');
  await generateIcons(join(broken, "app-icons.json")).catch(() => { });
  expect(existsSync(join(broken, "app.png"))).toBe(false);
});

test("Android and iOS folders have opaque icons and a transparent adaptive foreground", async () => {
  const folder = fixture({});
  const icon = { source: join(folder, "app.svg"), hide: ["back"] };
  await writeAndroidIcons(icon, join(folder, "res"), { background: "#102030" });
  await writeIosIcons(icon, join(folder, "ios"), { name: "Sample", background: "#102030" });
  const read = (path: string) => readFileSync(join(folder, path));
  expect(await pixel(read("res/mipmap-mdpi/ic_launcher.png"), 0, 0)).toEqual([16, 32, 48, 255]);
  expect(await pixel(read("res/mipmap-mdpi/ic_launcher_round.png"), 0, 0)).toEqual([0, 0, 0, 0]);
  expect((await sharp(read("res/mipmap-xxxhdpi/ic_launcher_foreground.png")).metadata()).width).toBe(432);
  expect(await pixel(read("res/mipmap-mdpi/ic_launcher_foreground.png"), 0, 0)).toEqual([0, 0, 0, 0]);
  expect(read("res/mipmap-anydpi-v26/ic_launcher.xml").toString()).toContain('android:color="#102030"');
  expect(await pixel(read("ios/Sample-1024.png"), 0, 0)).toEqual([16, 32, 48, 255]);
});

test("the command reads app-icons.json from the current folder and explains a missing file", () => {
  const script = resolve(import.meta.dir, "../app-icons.ts");
  const folder = fixture({ app: { source: "app.svg", outputs: [{ file: "app.png", size: 16 }] } });
  const run = (cwd: string) => spawnSync(process.execPath, [script], { cwd, encoding: "utf8" });
  expect(run(folder).stdout).toContain("App icons: 1 files, 1 changed.");
  const missing = run(join(folder, ".."));
  expect(missing.status).toBe(1);
  expect(missing.stderr).toContain('Cannot read "app-icons.json"');
});

test("a Linux program gets a picture and a menu entry with a safe path", async () => {
  const folder = fixture({});
  const program = join(folder, "my $app 100%", "KoMandir");
  const applications = join(folder, "applications");
  const { picture, entry } = await writeLinuxDesktopEntry({ source: join(folder, "app.svg") }, { id: "org.test.app", name: "Test", executable: program, categories: ["System", "FileManager"], applications });
  expect((await sharp(readFileSync(picture)).metadata()).width).toBe(512);
  expect(entry).toBe(join(applications, "org.test.app.desktop"));
  const lines = readFileSync(entry, "utf8").split("\n");
  expect(lines).toContain(`Icon=${picture}`);
  expect(lines).toContain("StartupWMClass=KoMandir");
  expect(lines).toContain("Categories=System;FileManager;");
  expect(lines).toContain(`Exec="${join(folder, "my \\\\$app 100%%", "KoMandir")}"`);
});

test.if(process.platform === "darwin")("a macOS build gets one .icns file and a new date on the .app folder", async () => {
  const folder = fixture({});
  const bundle = join(folder, "Test.app");
  const resources = join(bundle, "Contents/Resources");
  mkdirSync(resources, { recursive: true });
  await writeMacIcon({ source: join(folder, "app.svg") }, join(resources, "app.icns"));
  expect(readdirSync(resources)).toEqual(["app.icns"]);
  expect(readFileSync(join(resources, "app.icns")).toString("latin1", 0, 4)).toBe("icns");
  utimesSync(bundle, new Date(0), new Date(0));
  await refreshMacApp(bundle);
  expect(Date.now() - statSync(bundle).mtimeMs).toBeLessThan(60_000);
});
