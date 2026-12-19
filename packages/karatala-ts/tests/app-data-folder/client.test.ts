import { expect, test } from "bun:test";
import { createSettingsStore, openNativeProfile, profileStorageSettings, type ProfileBridge, type ProfileLocation, type ProfileQuestion } from "../../src/app-data-folder/index";

function fakeBridge(changes: Partial<ProfileBridge>) {
  const calls: string[] = [];
  const bridge: ProfileBridge = {
    initializeProfile: async () => ({ ready: false }),
    chooseProfile: async () => ({ ready: true, internal: false, name: "Books" }),
    useInternalProfile: async () => ({ ready: true, internal: true, name: "" }),
    chooseTransferFolder: async ({ mode }) => { calls.push(`folder ${mode}`); return { chosen: true, name: "Backup" }; },
    inspectTransfer: async () => ({ current: [{ path: "library.json", hash: "a" }], selected: [] }),
    finishTransfer: async plan => { calls.push(`finish ${plan.files.length}`); return { name: "App-backup" }; },
    discardTransfer: async () => { calls.push("discard"); },
    completeMigration: async () => {},
    ...changes,
  };
  return { bridge, calls };
}

test("a saved profile opens without a question", async () => {
  const { bridge } = fakeBridge({ initializeProfile: async () => ({ ready: true, name: "Books" }) });
  const profile = await openNativeProfile(bridge, async () => { throw new Error("Not expected"); });
  expect(profile.status.name).toBe("Books");
});

test("a failed folder gives the same question again with its error", async () => {
  let attempt = 0;
  const { bridge } = fakeBridge({ chooseProfile: async () => { if (!attempt++) throw new Error("This folder is not empty."); return { ready: true, name: "Books" }; } });
  const questions: ProfileQuestion[] = [];
  await openNativeProfile(bridge, async question => { questions.push(question); return "external"; });
  expect(questions.map(question => question.error)).toEqual(["", "This folder is not empty."]);
});

test("profiles found in the folder are offered and the selected one opens", async () => {
  const found = { folder: "doc:1", name: "App-Pixel", modified: 5 };
  const opened: string[] = [];
  const { bridge } = fakeBridge({ chooseProfile: async () => ({ ready: false, profiles: [found] }), openFoundProfile: async ({ folder }) => { opened.push(folder); return { ready: true, name: found.name }; } });
  const answers: ProfileLocation[] = ["external", { folder: found.folder }];
  const questions: ProfileQuestion[] = [];
  const profile = await openNativeProfile(bridge, async question => { questions.push(question); return answers.shift()!; });
  expect(questions[1]!.profiles).toEqual([found]);
  expect(opened).toEqual(["doc:1"]);
  expect(profile.status.name).toBe("App-Pixel");
});

function settings(changes: Partial<ProfileBridge> = {}, busy = false) {
  const { bridge, calls } = fakeBridge(changes);
  const storage = profileStorageSettings({ bridge, status: { ready: true, name: "Books" } }, {
    rules: { settingPrefix: "app." }, beginTransfer: () => { if (busy) return null; calls.push("begin"); return () => { calls.push("release"); }; }, busyMessage: "Busy", flush: async () => { calls.push("flush"); }, reload: () => { calls.push("reload"); },
  });
  return { storage, calls };
}

test("backup saves open changes first and releases the application", async () => {
  const { storage, calls } = settings();
  const transfer = await storage.prepare("backup");
  expect(await transfer!.complete(new Map())).toBe("App-backup");
  expect(calls).toEqual(["begin", "flush", "folder backup", "finish 1", "release"]);
});

test("move keeps the application blocked until the page reloads", async () => {
  const { storage, calls } = settings();
  await (await storage.prepare("move"))!.complete(new Map());
  expect(calls).toEqual(["begin", "flush", "folder move", "finish 1", "reload"]);
});

test("a cancelled folder, a failed copy and a busy application leave nothing open", async () => {
  const cancelled = settings({ chooseTransferFolder: async () => ({ chosen: false }) });
  expect(await cancelled.storage.prepare("move")).toBeNull();
  expect(cancelled.calls).toEqual(["begin", "flush", "discard", "release"]);
  const failed = settings({ finishTransfer: async () => { throw new Error("No space"); } });
  const transfer = await failed.storage.prepare("move");
  await expect(transfer!.complete(new Map())).rejects.toThrow("No space");
  expect(failed.calls.slice(-2)).toEqual(["discard", "release"]);
  await expect(settings({}, true).storage.prepare("move")).rejects.toThrow("Busy");
});

test("settings store joins changes, keeps a failed write for the next flush and skips equal values", async () => {
  const writes: Record<string, string>[] = [];
  let fail = true;
  const store = createSettingsStore({ values: { "app.a": "1" }, write: async values => { if (fail) throw new Error("Disk"); writes.push(values); }, onerror: () => {}, delayMs: 60000 });
  store.setItem("app.a", "1");
  await store.flush();
  store.setItem("app.a", "2");
  store.replace({ "app.a": "2", "app.b": "3" });
  await expect(store.flush()).rejects.toThrow("Disk");
  fail = false;
  await store.flush();
  store.replace({ "app.b": "3", "app.a": "2" });
  await store.flush();
  expect(writes).toEqual([{ "app.a": "2", "app.b": "3" }]);
  expect(store.getItem("missing")).toBeNull();
});
