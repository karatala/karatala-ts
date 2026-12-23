// Plans how the files of two profiles go into one new profile folder. Native code copies and checks the files.
export type ProfileTransferMode = "move" | "merge" | "backup";
export type ProfileSide = "current" | "selected";
export type ProfileFile = { path: string; hash: string; text?: string };
export type ProfileInventory = { current: ProfileFile[]; selected: ProfileFile[] };
export type ProfileConflict = { id: string; name: string; setting: boolean };
export type ProfileCopy = { side: ProfileSide; path: string; target: string; hash: string };
export type ProfileTransferPlan = { files: ProfileCopy[]; settings?: Record<string, string>; texts?: { target: string; text: string }[] };

export interface ProfileRules {
  /** Every saved setting starts with this text, for example "rachana.". */
  settingPrefix: string;
  /** Root folders whose entries are separate items, for example "projects". Other root files and folders are one item each. */
  collections?: readonly string[];
  /** Collections whose entries have an entry.json with an ID, so a renamed folder is still the same item. */
  identified?: readonly string[];
  /** Collections of files with an extension: a second copy is named "Piano (2).sf2", not "Piano.sf2 (2)". */
  fileCollections?: readonly string[];
  /** Gives one item name to files that belong together, for example a file and its .backup. Return undefined for the usual name. For a root file outside the collections it returns the whole item path, for example "sound-library.json" for "sound-library.json.backup". */
  itemKey?: (parts: readonly string[]) => string | undefined;
  /** Settings that never need a question, for example a storage marker. The current value stays. */
  quietSettings?: readonly string[];
  /** Root files where the current version always stays. The other version goes into the conflict folder. */
  keepCurrent?: readonly string[];
  /** Root files that the application can combine without a question. Their text must be in the inventory. */
  merge?: Readonly<Record<string, (current: string, selected: string) => string>>;
}

const settingsNames = ["settings.json", "settings.json.backup"];
const normalize = (name: string) => name.normalize("NFC").toLowerCase();

type Group = { path: string; name: string; files: ProfileFile[] };

function readObject(text: string | undefined) {
  try { return text ? JSON.parse(text) : null; } catch { return null; }
}

function groups(files: ProfileFile[], rules: ProfileRules) {
  const paths = new Map<string, Group>();
  for (const file of files) {
    if (settingsNames.includes(file.path)) continue;
    const parts = file.path.split("/");
    const [area, entry] = parts;
    const custom = rules.itemKey?.(parts);
    const key = custom ?? entry;
    const path = rules.collections?.includes(area!) && key ? `${area}/${key}` : custom ?? area!;
    const group = paths.get(path) ?? { path, name: key ?? path, files: [] };
    group.files.push(file);
    paths.set(path, group);
  }
  const result = new Map<string, Group>();
  for (const group of paths.values()) {
    const area = group.path.split("/")[0]!;
    const record = readObject(group.files.find(file => file.path === `${group.path}/entry.json`)?.text)
      ?? readObject(group.files.find(file => file.path === `${group.path}/entry.previous.json`)?.text);
    if (typeof record?.name === "string") group.name = record.name;
    const identity = rules.identified?.includes(area) && typeof record?.id === "string" ? `${area}:id:${record.id}` : normalize(group.path);
    if (result.has(identity)) throw new Error("A profile contains duplicate entries. Open its original folder and resolve the duplicates before merging.");
    result.set(identity, group);
  }
  return result;
}

function sameGroup(current: Group, selected: Group) {
  const hashes = new Map(current.files.map(file => [file.path.slice(current.path.length), file.hash]));
  return selected.files.length === current.files.length && selected.files.every(file => hashes.get(file.path.slice(selected.path.length)) === file.hash);
}

/** Returns the values of a version 1 settings document, or null when the text is not one. */
export function readSettingsDocument(text: string | undefined, settingPrefix: string): Record<string, string> | null {
  const envelope = readObject(text);
  if (envelope?.version !== 1 || !envelope.values || typeof envelope.values !== "object" || Array.isArray(envelope.values)) return null;
  return Object.entries(envelope.values).every(([key, value]) => key.startsWith(settingPrefix) && typeof value === "string") ? envelope.values : null;
}

function settings(files: ProfileFile[], rules: ProfileRules) {
  for (const name of settingsNames) {
    const values = readSettingsDocument(files.find(file => file.path === name)?.text, rules.settingPrefix);
    if (values) return values;
  }
  if (files.some(file => settingsNames.includes(file.path))) throw new Error("Cannot read the settings in this profile. Restore settings.json from a complete backup and try again.");
  return {} as Record<string, string>;
}

export function prepareProfileTransfer(mode: ProfileTransferMode, inventory: ProfileInventory, rules: ProfileRules) {
  const conflicts: ProfileConflict[] = [];
  function copyFile(file: ProfileFile, side: ProfileSide, target: string): ProfileCopy {
    return { side, path: file.path, target, hash: file.hash };
  }
  if (mode !== "merge") return { conflicts, plan: (): ProfileTransferPlan => ({ files: inventory.current.map(file => copyFile(file, "current", file.path)) }) };
  const currentGroups = groups(inventory.current, rules);
  const selectedGroups = groups(inventory.selected, rules);
  const currentSettings = settings(inventory.current, rules);
  const selectedSettings = settings(inventory.selected, rules);
  // Combined now, so an unreadable file stops the transfer before any folder is created.
  const texts = new Map<string, string>();
  for (const [key, value] of Object.entries(currentSettings)) {
    if (!rules.quietSettings?.includes(key) && Object.hasOwn(selectedSettings, key) && value !== selectedSettings[key]) conflicts.push({ id: `setting:${key}`, name: key.slice(rules.settingPrefix.length).replace(/^[-.]/, ""), setting: true });
  }
  for (const [id, group] of currentGroups) {
    const other = selectedGroups.get(id);
    if (!other || sameGroup(group, other) || rules.keepCurrent?.includes(group.path)) continue;
    const merge = rules.merge && Object.hasOwn(rules.merge, group.path) ? rules.merge[group.path] : undefined;
    const currentText = group.files[0]?.text, selectedText = other.files[0]?.text;
    if (merge && currentText !== undefined && selectedText !== undefined) { texts.set(id, merge(currentText, selectedText)); continue; }
    conflicts.push({ id: `group:${id}`, name: group.name === other.name ? group.name : `${group.name} / ${other.name}`, setting: false });
  }

  return {
    conflicts,
    plan(choices: ReadonlyMap<string, ProfileSide>): ProfileTransferPlan {
      if (conflicts.some(conflict => !choices.has(conflict.id))) throw new Error("Choose a version for every conflict before merging.");
      const files: ProfileCopy[] = [];
      const occupied = new Set<string>();
      const roots = new Set([...inventory.current, ...inventory.selected].map(file => normalize(file.path.split("/")[0]!)));
      let conflictFolder = "profile-conflicts";
      for (let sequence = 2; roots.has(conflictFolder); sequence++) conflictFolder = `profile-conflicts-${sequence}`;
      function copy(group: Group, side: ProfileSide, path: string) {
        for (const file of group.files) files.push(copyFile(file, side, path + file.path.slice(group.path.length)));
      }
      for (const id of new Set([...currentGroups.keys(), ...selectedGroups.keys()])) {
        const current = currentGroups.get(id);
        const selected = selectedGroups.get(id);
        if (texts.has(id) && current && selected) {
          occupied.add(normalize(current.path));
          for (const [side, group] of [["current", current], ["selected", selected]] as const) copy(group, side, `${conflictFolder}/${side}/${group.path}`);
          continue;
        }
        const kept = current && selected && rules.keepCurrent?.includes(current.path) && !sameGroup(current, selected);
        const choice = choices.get(`group:${id}`) ?? (kept ? "current" : undefined);
        const side = choice ?? (current ? "current" : "selected");
        const group = (side === "current" ? current : selected)!;
        let path = group.path;
        for (let sequence = 2; occupied.has(normalize(path)); sequence++) {
          const slash = group.path.lastIndexOf("/");
          const parent = group.path.slice(0, slash + 1);
          const leaf = group.path.slice(slash + 1);
          const dot = rules.fileCollections?.includes(parent.slice(0, -1)) ? leaf.lastIndexOf(".") : -1;
          path = dot > 0 ? `${parent}${leaf.slice(0, dot)} (${sequence})${leaf.slice(dot)}` : `${parent}${leaf.slice(0, 110)} (${sequence})`;
        }
        occupied.add(normalize(path));
        copy(group, side, path);
        if (choice && current && selected) {
          const otherSide = side === "current" ? "selected" : "current";
          const other = side === "current" ? selected : current;
          copy(other, otherSide, `${conflictFolder}/${otherSide}/${other.path}`);
        }
      }
      const merged = { ...selectedSettings, ...currentSettings };
      for (const key of Object.keys(currentSettings)) if (choices.get(`setting:${key}`) === "selected") merged[key] = selectedSettings[key]!;
      if (conflicts.some(conflict => conflict.setting)) {
        for (const side of ["current", "selected"] as const) {
          for (const file of inventory[side]) if (settingsNames.includes(file.path)) files.push(copyFile(file, side, `${conflictFolder}/${side}/${file.path}`));
        }
      }
      return { files, settings: merged, ...(texts.size ? { texts: [...texts].map(([id, text]) => ({ target: currentGroups.get(id)!.path, text })) } : {}) };
    },
  };
}