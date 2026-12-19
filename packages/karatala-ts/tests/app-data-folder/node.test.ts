import { expect, test } from "bun:test";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createSettingsFile } from "../../src/app-data-folder/node";

const options = { productName: "Test", settingPrefix: "test." };

test("settings file keeps the previous version and recovers from it", async () => {
  const root = await mkdtemp(join(tmpdir(), "settings-file-"));
  const file = createSettingsFile(root, options);
  expect(await file.read()).toEqual({ values: null });
  await file.write({ "test.language": "ru" });
  await file.write({ "test.language": "en" });
  expect(JSON.parse(await readFile(join(root, "settings.json.backup"), "utf8"))).toEqual({ version: 1, values: { "test.language": "ru" } });
  await writeFile(join(root, "settings.json"), "{broken");
  expect(await file.read()).toEqual({ values: { "test.language": "ru" } });
  await writeFile(join(root, "settings.json.backup"), "{broken");
  await expect(file.read()).rejects.toThrow("Restore settings.json");
  await expect(file.write({ other: "1" })).rejects.toThrow("Cannot save settings");
});
