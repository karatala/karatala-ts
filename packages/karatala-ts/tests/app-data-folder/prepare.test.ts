import { expect, test } from "bun:test";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dataFolderRussian } from "../../src/app-data-folder/index";
import { renderNativeProfile, writeAndroidProfile, type NativeProfileOptions } from "../../src/app-data-folder/prepare";

const options: NativeProfileOptions = { appName: "Sample", appId: "sample", packageName: "org.example.sample", settingPrefix: "sample-", transferRoots: ["library.json"], metadataPattern: "library\\.json", localOnly: false, perDevice: true, keepAllOldCopies: false };

test("native sources have the application names and no open placeholders", async () => {
  for (const platform of ["android", "ios"] as const) {
    const text = Object.values(await renderNativeProfile(platform, options)).join("\n");
    expect(text).not.toMatch(/__[A-Z_]+__/);
    expect(text).not.toMatch(/rachana|shravanam/i);
    expect(text).toContain("sample-profile.json");
    expect(text).toContain('"settings.json", "settings.json.backup", "library.json"');
    expect(text).toContain("library\\\\.json");
  }
  const android = await renderNativeProfile("android", options);
  expect(android["ProfileStorage.java"]).toContain("boolean perDevice = true;");
  expect(android["NativeProfilePlugin.java"]).toContain("EXTRA_LOCAL_ONLY, false");
  expect(android["ProfileStorage.java"]).toContain('String oldFolderName = "";');
});

test("an old folder name goes into the Android source and a path is refused", async () => {
  const android = await renderNativeProfile("android", { ...options, oldFolder: ".old" });
  expect(android["ProfileStorage.java"]).toContain('String oldFolderName = ".old";');
  expect(android["ProfileStorage.java"]).toContain('noOldCopies = new HashSet<>(Arrays.asList("settings.json", "settings.json.backup"));');
  const skipped = await renderNativeProfile("android", { ...options, transferRoots: ["drafts"], oldFolder: ".old", noOldCopies: ["drafts"] });
  expect(skipped["ProfileStorage.java"]).toContain('Arrays.asList("settings.json", "settings.json.backup", "drafts")');
  await expect(renderNativeProfile("android", { ...options, noOldCopies: ["draft"] })).rejects.toThrow("Cannot skip old copies of 'draft'");
  await expect(renderNativeProfile("android", { ...options, oldFolder: "old/copies" })).rejects.toThrow("Cannot use 'old/copies' as the folder for old copies");
});

test("Android sources go into the folder of their package and wrong names are refused", async () => {
  const folder = await mkdtemp(join(tmpdir(), "native-profile-"));
  await writeAndroidProfile(folder, options);
  expect(await readFile(join(folder, "org/example/sample/NativeSettingsPlugin.java"), "utf8")).toStartWith("package org.example.sample;");
  await expect(renderNativeProfile("ios", { ...options, appName: "My app" })).rejects.toThrow("Cannot prepare the profile code for 'My app'");
  await expect(renderNativeProfile("ios", { ...options, transferRoots: ["a/b"] })).rejects.toThrow("Cannot transfer 'a/b'");
});

test("every message of the native code that a person can see has a Russian text", async () => {
  const text = [...Object.values(await renderNativeProfile("android", options)), ...Object.values(await renderNativeProfile("ios", options))].join("\n");
  const messages = new Set([...text.matchAll(/(?:Exception|reject|failure)\((?:NativeProfileStorage\.failure\()?"((?:[^"\\]|\\.)+)"|unavailableTransfer = "([^"]+)"|\["notice"\] = "([^"]+)"/g)].map(match => match[1] ?? match[2] ?? match[3]!));
  // Short diagnostic texts are replaced by a full message before they reach the page.
  const internal = new Set(["Invalid settings version.", "Invalid settings values.", "Invalid profile"]);
  expect([...messages].filter(message => !internal.has(message) && !dataFolderRussian(message, "Sample"))).toEqual([]);
  expect(messages.size).toBeGreaterThan(50);
});
