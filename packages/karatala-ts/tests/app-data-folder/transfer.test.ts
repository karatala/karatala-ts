import { expect, test } from "bun:test";
import { prepareProfileTransfer as prepare, type ProfileFile, type ProfileInventory, type ProfileRules, type ProfileTransferMode } from "../../src/app-data-folder/index";

// The rules of Rachana: projects with IDs, single files in collections and pairs of a file with its backup.
const rules: ProfileRules = {
  settingPrefix: "rachana.",
  collections: ["projects", "resources", "soundfonts", "plugin-layouts", "articulation-maps"],
  identified: ["projects"],
  fileCollections: ["soundfonts"],
  itemKey: ([area, entry, mapFile]) => area === "plugin-layouts" && /^[a-f0-9]{32}\.json\.backup$/i.test(entry ?? "") ? entry!.slice(0, -7) : area === "articulation-maps" && entry && mapFile ? `${entry}/${mapFile.replace(/\.backup$/i, "")}` : undefined,
  quietSettings: ["rachana.native-file-storage"],
};
const prepareProfileTransfer = (mode: ProfileTransferMode, inventory: ProfileInventory) => prepare(mode, inventory, rules);

function project(folder: string, id: string, version: string): ProfileFile[] {
  return [
    { path: `projects/${folder}/entry.json`, hash: `entry-${version}`, text: JSON.stringify({ id, name: folder }) },
    { path: `projects/${folder}/manifest.json`, hash: `manifest-${version}` },
    { path: `projects/${folder}/project.rcn`, hash: version },
  ];
}

test("merge asks about one project ID across renamed folders and preserves the complete alternate copy", () => {
  const prepared = prepareProfileTransfer("merge", { current: project("Song", "song-1", "first"), selected: project("Renamed song", "song-1", "second") });
  expect(prepared.conflicts).toEqual([{ id: "group:projects:id:song-1", name: "Song / Renamed song", setting: false }]);
  expect(() => prepared.plan(new Map())).toThrow("Choose a version");
  const plan = prepared.plan(new Map([["group:projects:id:song-1", "selected"]]));
  expect(plan.files.filter(file => file.side === "current").map(file => file.target)).toEqual([
    "profile-conflicts/current/projects/Song/entry.json",
    "profile-conflicts/current/projects/Song/manifest.json",
    "profile-conflicts/current/projects/Song/project.rcn",
  ]);
  expect(plan.files.filter(file => file.side === "selected").map(file => file.target)).toEqual(project("Renamed song", "song-1", "second").map(file => file.path));
});

test("merge keeps distinct projects with the same folder name and reuses identical files", () => {
  const resource = { path: "resources/abc/resource.bin", hash: "same" };
  const prepared = prepareProfileTransfer("merge", { current: [...project("Song", "first", "first"), resource], selected: [...project("song", "second", "second"), resource] });
  expect(prepared.conflicts).toEqual([]);
  const plan = prepared.plan(new Map());
  expect(plan.files.map(file => file.target)).toContain("projects/song (2)/project.rcn");
  expect(plan.files.filter(file => file.target === resource.path)).toHaveLength(1);
});

test("merge keeps settings from both folders and applies only the selected conflict value", () => {
  const settings = (hash: string, values: Record<string, string>) => ({ path: "settings.json", hash, text: JSON.stringify({ version: 1, values }) });
  const prepared = prepareProfileTransfer("merge", {
    current: [settings("old", { "rachana.language": "ru", "rachana.custom": "one" })],
    selected: [settings("new", { "rachana.language": "en", "rachana.theme": "dark" })],
  });
  expect(prepared.conflicts).toEqual([{ id: "setting:rachana.language", name: "language", setting: true }]);
  const plan = prepared.plan(new Map([["setting:rachana.language", "selected"]]));
  expect(plan.settings).toEqual({ "rachana.language": "en", "rachana.custom": "one", "rachana.theme": "dark" });
  expect(plan.files.map(file => file.target)).toEqual(["profile-conflicts/current/settings.json", "profile-conflicts/selected/settings.json"]);
});

test("move and backup copy the current profile without altering settings bytes or importing the destination", () => {
  const source = { path: "settings.json.backup", hash: "old" };
  for (const mode of ["move", "backup"] as const) {
    const prepared = prepareProfileTransfer(mode, { current: [source], selected: project("Song", "song", "new") });
    expect(prepared.conflicts).toEqual([]);
    expect(prepared.plan(new Map())).toEqual({ files: [{ side: "current", path: source.path, target: source.path, hash: source.hash }] });
  }
});

test("profile move and backup retain plugin layout files and their recovery copies", () => {
  const classId = "a".repeat(32), current = [{ path: `plugin-layouts/${classId}.json`, hash: "current" }, { path: `plugin-layouts/${classId}.json.backup`, hash: "recovery" }];
  for (const mode of ["move", "backup"] as const) {
    const prepared = prepareProfileTransfer(mode, { current, selected: [] });
    expect(prepared.conflicts).toEqual([]);
    expect(prepared.plan(new Map()).files).toEqual(current.map(file => ({ side: "current", path: file.path, target: file.path, hash: file.hash })));
  }
});

test.each([["plugin-layouts", ".json", ""], ["articulation-maps/vst3", ".yaml", "vst3/"]])("profile merge keeps %s by class and resolves each current/backup pair once", (folder, extension, prefix) => {
  const classId = "a".repeat(32), currentOnly = "b".repeat(32), selectedOnly = "c".repeat(32), path = `${folder}/${classId}${extension}`;
  const current = [{ path, hash: "current" }, { path: `${path}.backup`, hash: "current-backup" }, { path: `${folder}/${currentOnly}${extension}`, hash: "only-current" }];
  const selected = [{ path, hash: "selected" }, { path: `${path}.backup`, hash: "selected-backup" }, { path: `${folder}/${selectedOnly}${extension}`, hash: "only-selected" }];
  const prepared = prepareProfileTransfer("merge", { current, selected });
  expect(prepared.conflicts).toEqual([{ id: `group:${path}`, name: `${prefix}${classId}${extension}`, setting: false }]);
  const plan = prepared.plan(new Map([[`group:${path}`, "selected"]]));
  expect(plan.files.filter(file => file.target === path || file.target === `${path}.backup`)).toEqual(selected.slice(0, 2).map(file => ({ side: "selected", path: file.path, target: file.path, hash: file.hash })));
  expect(plan.files.filter(file => file.target.startsWith("profile-conflicts/"))).toEqual(current.slice(0, 2).map(file => ({ side: "current", path: file.path, target: `profile-conflicts/current/${file.path}`, hash: file.hash })));
  expect(plan.files.map(file => file.target)).toContain(`${folder}/${currentOnly}${extension}`);
  expect(plan.files.map(file => file.target)).toContain(`${folder}/${selectedOnly}${extension}`);
});

test("backup-only plugin recovery stays in the same merge conflict as the other profile's current file", () => {
  const classId = "a".repeat(32), path = `plugin-layouts/${classId}.json`;
  const prepared = prepareProfileTransfer("merge", { current: [{ path: `${path}.backup`, hash: "recovery" }], selected: [{ path, hash: "current" }] });
  expect(prepared.conflicts).toHaveLength(1);
  const plan = prepared.plan(new Map([[`group:${path}`, "current"]]));
  expect(plan.files).toEqual([{ side: "current", path: `${path}.backup`, target: `${path}.backup`, hash: "recovery" }, { side: "selected", path, target: `profile-conflicts/selected/${path}`, hash: "current" }]);
});

test("a root file and its backup are one merge item when the application says so", () => {
  const pairRules: ProfileRules = { ...rules, itemKey: parts => parts.length === 1 && /^sound-library\.json\.backup$/i.test(parts[0]!) ? "sound-library.json" : rules.itemKey!(parts) };
  const current = [{ path: "sound-library.json", hash: "a" }, { path: "sound-library.json.backup", hash: "b" }];
  const selected = [{ path: "sound-library.json", hash: "c" }, { path: "sound-library.json.backup", hash: "d" }];
  const prepared = prepare("merge", { current, selected }, pairRules);
  expect(prepared.conflicts).toEqual([{ id: "group:sound-library.json", name: "sound-library.json", setting: false }]);
  const plan = prepared.plan(new Map([["group:sound-library.json", "selected"]]));
  expect(plan.files.map(file => `${file.side} ${file.target}`)).toEqual(["selected sound-library.json", "selected sound-library.json.backup", "current profile-conflicts/current/sound-library.json", "current profile-conflicts/current/sound-library.json.backup"]);
  // Without the rule each file is a separate question, so a person could choose a file from one folder and its backup from the other.
  expect(prepare("merge", { current, selected }, rules).conflicts).toHaveLength(2);
  expect(prepare("merge", { current, selected: current }, pairRules).conflicts).toEqual([]);
});

test("an application can combine one file and keep another without a question", () => {
  const appRules: ProfileRules = { settingPrefix: "app", keepCurrent: ["state.json"], merge: { "library.json": (current, selected) => `${current}+${selected}` } };
  const current = [{ path: "library.json", hash: "a", text: "books" }, { path: "state.json", hash: "b", text: "{}" }];
  const selected = [{ path: "library.json", hash: "c", text: "notes" }, { path: "state.json", hash: "d", text: "[]" }];
  const prepared = prepare("merge", { current, selected }, appRules);
  expect(prepared.conflicts).toEqual([]);
  const plan = prepared.plan(new Map());
  expect(plan.texts).toEqual([{ target: "library.json", text: "books+notes" }]);
  expect(plan.files.map(file => `${file.side} ${file.target}`)).toEqual(["current profile-conflicts/current/library.json", "selected profile-conflicts/selected/library.json", "current state.json", "selected profile-conflicts/selected/state.json"]);
  const only = prepare("merge", { current: [], selected }, appRules).plan(new Map());
  expect(only.texts).toBeUndefined();
  expect(only.files.map(file => file.target)).toEqual(["library.json", "state.json"]);
  expect(() => prepare("merge", { current, selected }, { ...appRules, merge: { "library.json": () => { throw new Error("Cannot read"); } } })).toThrow("Cannot read");
});
