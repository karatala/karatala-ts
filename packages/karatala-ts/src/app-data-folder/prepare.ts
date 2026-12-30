import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export interface NativeProfileOptions {
  /** Name in folder names and messages, for example "Rachana". Letters and digits only. */
  appName: string;
  /** Lowercase name in file names and saved keys, for example "rachana" gives rachana-profile.json. */
  appId: string;
  /** Java package of the generated files. */
  packageName: string;
  settingPrefix: string;
  /** Root files and folders that Move, Merge and Back up copy. settings.json and settings.json.backup are always included. */
  transferRoots: readonly string[];
  /** Regular expression of the paths whose text Merge needs, without ^ and $. */
  metadataPattern: string;
  /** Show only folders on the device in the Android folder window. False also allows cloud applications, for example Google Drive. */
  localOnly?: boolean;
  /** Each device keeps its own profile in a subfolder, for example "Shravanam-Pixel 9". Android only. */
  perDevice?: boolean;
  /** Keep all old copies in a subfolder (default), or only the newest two. Android only. */
  keepAllOldCopies?: boolean;
  /**
   * One folder in the profile root for replaced files, for example ".old". A replaced file goes there with the same relative path and
   * the time in its name, for example .old/projects/My song/project.rcn.2026-12-25_10-34-42, and no old copy stays beside the file.
   * Empty (default) keeps the old copies beside the files. Android only.
   */
  oldFolder?: string;
  /** Root folders whose replaced files are removed after a verified write instead of moved to oldFolder, for example automatic drafts that keep their own revisions. */
  noOldCopies?: readonly string[];
}

const folder = fileURLToPath(new URL("./native/", import.meta.url));
const files = { android: ["ProfileStorage.java", "NativeProfilePlugin.java", "NativeSettingsPlugin.java"], ios: ["NativeProfile.swift", "NativeSettings.swift"] } as const;

/** Returns the native source files for one application, by file name. */
export async function renderNativeProfile(platform: keyof typeof files, options: NativeProfileOptions): Promise<Record<string, string>> {
  if (!/^[A-Za-z][A-Za-z0-9]*$/.test(options.appName) || !/^[a-z][a-z0-9]*$/.test(options.appId) || !/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(options.packageName) || !/^[a-z][a-z0-9._-]*$/.test(options.settingPrefix)) throw new Error(`Cannot prepare the profile code for '${options.appName}'. Use names such as appName "Rachana", appId "rachana", packageName "org.rachana.editor" and settingPrefix "rachana.".`);
  for (const root of options.transferRoots) if (!/^[A-Za-z0-9._-]+$/.test(root)) throw new Error(`Cannot transfer '${root}'. Use the name of a root file or folder, for example "projects".`);
  if (options.oldFolder && !/^\.?[A-Za-z0-9_-]+$/.test(options.oldFolder)) throw new Error(`Cannot use '${options.oldFolder}' as the folder for old copies. Use one folder name of letters, digits, '-' or '_', with an optional dot in front, for example ".old".`);
  for (const root of options.noOldCopies ?? []) if (!options.transferRoots.includes(root)) throw new Error(`Cannot skip old copies of '${root}'. Use one of the names in transferRoots, for example "drafts".`);
  if (/["\r\n]/.test(options.metadataPattern)) throw new Error("Cannot use this metadata pattern. Use one line without quotation marks, for example \"projects/[^/]+/entry\\.json\".");
  const values: Record<string, string> = {
    PACKAGE: options.packageName, APP: options.appName, ID: options.appId, SETTING_PREFIX: options.settingPrefix,
    TRANSFER_ROOTS: ["settings.json", "settings.json.backup", ...options.transferRoots].map(root => JSON.stringify(root)).join(", "),
    METADATA: options.metadataPattern.replaceAll("\\", "\\\\"),
    LOCAL_ONLY: String(options.localOnly ?? true), PER_DEVICE: String(options.perDevice ?? false), KEEP_ALL_OLD_COPIES: String(options.keepAllOldCopies ?? true),
    OLD_FOLDER: options.oldFolder ?? "",
    NO_OLD_COPIES: ["settings.json", "settings.json.backup", ...options.noOldCopies ?? []].map(root => JSON.stringify(root)).join(", "),
  };
  const result: Record<string, string> = {};
  for (const name of files[platform]) result[name] = (await readFile(join(folder, platform, name), "utf8")).replaceAll("\r\n", "\n").replace(/__([A-Z]+(?:_[A-Z]+)*)__/g, (match, key: string) => values[key] ?? match);
  return result;
}

/** Writes the Android source files into a Java source folder of the generated project. */
export async function writeAndroidProfile(javaFolder: string, options: NativeProfileOptions) {
  const target = join(javaFolder, ...options.packageName.split("."));
  await mkdir(target, { recursive: true });
  for (const [name, text] of Object.entries(await renderNativeProfile("android", options))) await writeFile(join(target, name), text);
}