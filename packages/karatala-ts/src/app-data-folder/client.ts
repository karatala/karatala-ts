import { prepareProfileTransfer, type ProfileConflict, type ProfileInventory, type ProfileRules, type ProfileSide, type ProfileTransferMode, type ProfileTransferPlan } from "./transfer";

/** One of several profiles in the chosen folder. modified is the time in milliseconds of its newest file, or 0 when it is not known. */
export interface FoundProfile { folder: string; name: string; modified: number }
export interface ProfileStatus { ready: boolean; configured?: boolean; internal?: boolean; name?: string; notice?: string; migrationRequired?: boolean; profiles?: FoundProfile[] }
export interface ProfileBridge<Status extends ProfileStatus = ProfileStatus> {
  initializeProfile(): Promise<Status>;
  chooseProfile(): Promise<Status>;
  /** Only Android with one profile per device. An empty folder starts a new profile. */
  openFoundProfile?(options: { folder: string }): Promise<Status>;
  useInternalProfile(): Promise<Status>;
  chooseTransferFolder(options: { mode: ProfileTransferMode }): Promise<{ chosen: boolean; name?: string }>;
  inspectTransfer(): Promise<ProfileInventory>;
  finishTransfer(plan: ProfileTransferPlan): Promise<{ name: string }>;
  discardTransfer(): Promise<unknown>;
  completeMigration(): Promise<unknown>;
}
export type ProfileLocation = "internal" | "external" | { folder: string };
export interface ProfileQuestion { configured: boolean; error: string; profiles: FoundProfile[] }
export interface NativeProfile<Status extends ProfileStatus = ProfileStatus> { status: Status; bridge: ProfileBridge<Status> }

const message = (failure: unknown) => failure instanceof Error ? failure.message : String(failure);

/** Waits for a bridge that the native shell can add shortly after the page starts. */
export async function waitForBridge<Bridge>(read: () => Bridge | null | undefined, attempts = 100, delayMs = 50): Promise<Bridge | null> {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const bridge = read();
    if (bridge) return bridge;
    await new Promise(resolve => setTimeout(resolve, delayMs));
  }
  return null;
}

/** Opens the saved profile. While there is none, asks where to keep the data until the person makes a choice that works. */
export async function openNativeProfile<Status extends ProfileStatus>(bridge: ProfileBridge<Status>, ask: (question: ProfileQuestion) => Promise<ProfileLocation>): Promise<NativeProfile<Status>> {
  let status = await bridge.initializeProfile();
  const configured = status.configured ?? false;
  let error = status.notice ?? "";
  while (!status.ready) {
    const choice = await ask({ configured, error, profiles: status.profiles ?? [] });
    try {
      status = await (choice === "internal" ? bridge.useInternalProfile() : choice === "external" ? bridge.chooseProfile() : bridge.openFoundProfile!(choice));
      error = "";
    } catch (failure) { error = message(failure); }
  }
  return { status, bridge };
}

export interface PreparedProfileTransfer {
  name: string;
  conflicts: ProfileConflict[];
  complete: (choices: ReadonlyMap<string, ProfileSide>) => Promise<string>;
  cancel: () => Promise<void>;
}
export interface ProfileStorageSettings {
  internal: boolean;
  name: string;
  notice?: string;
  prepare: (mode: ProfileTransferMode) => Promise<PreparedProfileTransfer | null>;
  /** Selects the same folder again after its access was lost. */
  restore?: () => Promise<void>;
}

/** Move, Merge and Back up for the profile that is open now. Move and Merge reload the page, then native code opens the new folder. */
export function profileStorageSettings(profile: NativeProfile, options: { rules: ProfileRules; beginTransfer: () => (() => void) | null; busyMessage: string; flush: () => Promise<unknown>; reload: () => void }): ProfileStorageSettings {
  const { bridge, status } = profile;
  return {
    internal: status.internal ?? false,
    name: status.name ?? "",
    notice: status.notice,
    async prepare(mode) {
      const release = options.beginTransfer();
      if (!release) throw new Error(options.busyMessage);
      let reviewing = false;
      try {
        await options.flush();
        const folder = await bridge.chooseTransferFolder({ mode });
        if (!folder.chosen) { await bridge.discardTransfer(); return null; }
        const prepared = prepareProfileTransfer(mode, await bridge.inspectTransfer(), options.rules);
        reviewing = true;
        return {
          name: folder.name ?? "",
          conflicts: prepared.conflicts,
          async complete(choices) {
            try {
              const result = await bridge.finishTransfer(prepared.plan(choices));
              if (mode === "backup") release();
              else options.reload();
              return result.name;
            } catch (error) {
              await bridge.discardTransfer().catch(() => {});
              release();
              throw error;
            }
          },
          async cancel() { try { await bridge.discardTransfer(); } finally { release(); } },
        };
      } catch (error) {
        await bridge.discardTransfer().catch(() => {});
        throw error;
      } finally { if (!reviewing) release(); }
    },
  };
}