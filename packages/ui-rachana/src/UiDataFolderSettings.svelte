<script lang="ts">
  import { onDestroy, type Snippet } from "svelte";
  import type { PreparedProfileTransfer, ProfileSide, ProfileStorageSettings, ProfileTransferMode } from "@karatala/karatala-ts/app-data-folder";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import { useLanguage } from "./host";
  import { uiIcons } from "./icons";
  import UiLoading from "./UiLoading.svelte";
  import UiModalDialog from "./UiModalDialog.svelte";
  import UiSegmentedControl from "./UiSegmentedControl.svelte";

  let { storage, translate: translateLabel, notice }: {
    storage: ProfileStorageSettings;
    translate?: (text: string, values?: Record<string, string>) => string;
    /** Application presenter for an error text. The default is an inline message. */
    notice?: Snippet<[string]>;
  } = $props();
  const language = useLanguage();
  const translate = (text: string, values?: Record<string, string>) => translateLabel?.(text, values) ?? language.translate(text, values);
  const componentId = $props.id();
  const modes: { mode: ProfileTransferMode; label: string; description: string }[] = [
    { mode: "move", label: "Move data", description: "Use a new folder for your data. The old folder stays as a backup." },
    { mode: "merge", label: "Merge folders", description: "Combine the files from two folders. If a file has two versions, you choose which one to use." },
    { mode: "backup", label: "Back up data", description: "Save a copy. Keep using the current folder." },
  ];
  let open = $state(false);
  let busy = $state(false);
  let mode = $state<ProfileTransferMode | "">("");
  let pending = $state.raw<PreparedProfileTransfer | null>(null);
  let choices = $state.raw(new Map<string, ProfileSide>());
  let error = $state("");
  let restoreError = $state("");
  let backupName = $state("");
  let disposed = false;
  const action = $derived(modes.find(option => option.mode === mode));

  const message = (failure: unknown) => failure instanceof Error ? failure.message : String(failure);
  function showError(failure: unknown) { error = message(failure); }
  async function choose(nextMode: ProfileTransferMode) {
    if (busy) return;
    mode = nextMode;
    busy = true;
    error = "";
    choices = new Map();
    try {
      const prepared = await storage.prepare(nextMode);
      if (disposed) await prepared?.cancel();
      else pending = prepared;
    } catch (failure) { showError(failure); }
    finally { busy = false; }
  }
  function close() {
    if (pending) void pending.cancel().catch(showError);
    pending = null;
    open = false;
  }
  async function complete() {
    if (!pending || busy) return;
    busy = true;
    error = "";
    const transfer = pending;
    try {
      const name = await transfer.complete(choices);
      if (mode === "backup") backupName = name;
      pending = null;
      open = false;
    } catch (failure) {
      pending = null;
      showError(failure);
    } finally { busy = false; }
  }
  async function restore() {
    if (busy || !storage.restore) return;
    busy = true;
    restoreError = "";
    try { await storage.restore(); }
    catch (failure) { restoreError = message(failure); }
    finally { busy = false; }
  }
  onDestroy(() => {
    disposed = true;
    if (pending && !busy) void pending.cancel().catch(() => {});
  });
</script>

{#snippet problem(text: string)}
  {#if notice}{@render notice(text)}{:else}<p class="ui-inline-message" role="alert">{text}</p>{/if}
{/snippet}

<div class="profile-folder-settings">
  <div class="profile-folder-actions">
    <span class="profile-folder-name">{translate("App data folder")}: {storage.internal ? translate("Inside the app") : storage.name}</span>
    {#if storage.restore}<UiButton variant="text" label={translate("Select folder again")} text={translate("Select folder again")} disabled={busy} onclick={() => { void restore(); }} />{/if}
    <UiButton variant="icon" path={uiIcons.pencil} label={translate("Manage data folder")} onclick={() => { open = true; mode = ""; error = ""; backupName = ""; }} />
  </div>
  {#if storage.notice}{@render problem(translate(storage.notice))}{/if}
  {#if restoreError}{@render problem(translate(restoreError))}{/if}
  {#if backupName}
    <p role="status">{translate("Backup saved in {value1}.", { value1: backupName })}</p>
  {/if}
</div>

{#if open}
  <UiModalDialog title={translate("App data folder")} layoutKey="profile-storage-manage" onclose={busy ? undefined : close}>
    {#if busy}
      <div class="profile-progress" role="status">
        <UiLoading label={translate("Working with profile files...")} />
        <span>{translate("Working with profile files...")}</span>
      </div>
    {:else if pending && action}
      <p>{translate("A new folder will be created inside {value1}.", { value1: pending.name })}</p>
      <p>{translate(pending.conflicts.length ? "Choose the version to use for each file or setting." : action.description)}</p>
      {#each pending.conflicts as conflict (conflict.id)}
        <div class="setting-field profile-conflict">
          <span>{conflict.setting ? translate("Setting {value1}", { value1: conflict.name }) : conflict.name}</span>
          <UiSegmentedControl
            label={conflict.name}
            value={choices.get(conflict.id) ?? ""}
            options={[{ value: "current", label: translate("Current data") }, { value: "selected", label: translate("Selected folder") }]}
            onchange={value => { if (value === "current" || value === "selected") choices = new Map(choices).set(conflict.id, value); }} />
        </div>
      {/each}
    {:else}
      <p>{translate("Choose one option for your app data.")}</p>
      <div class="profile-transfer-options" role="group" aria-label={translate("Choose one option for your app data.")}>
        {#each modes as option (option.mode)}
          {@const descriptionId = `${componentId}-${option.mode}-description`}
          <UiButton class="profile-transfer-option" variant="text" label={translate(option.label)} aria-describedby={descriptionId} active={mode === option.mode} onclick={() => { mode = option.mode; }}>
            <span class="profile-transfer-copy"><strong>{translate(option.label)}</strong><span id={descriptionId}>{translate(option.description)}</span></span>
          </UiButton>
        {/each}
      </div>
    {/if}
    {#if error}{@render problem(translate(error))}{/if}
    {#snippet actions()}
      {#if !busy}
        <UiButton variant="text" label={translate("Cancel")} text={translate("Cancel")} onclick={close} />
        {#if pending && action}
          <UiButton variant="text" tone="primary" label={translate(action.label)} text={translate(action.label)} disabled={choices.size !== pending.conflicts.length} onclick={() => { void complete(); }} />
        {:else}
          <UiButton variant="text" tone="primary" label={translate("Continue")} text={translate("Continue")} disabled={!mode} onclick={() => { if (mode) void choose(mode); }} />
        {/if}
      {/if}
    {/snippet}
  </UiModalDialog>
{/if}

<style>
  .profile-folder-settings { min-width: 0; }
  .profile-folder-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
  .profile-folder-name { flex: 1 1 140px; min-width: 0; overflow-wrap: anywhere; }
  .profile-progress { display: flex; align-items: center; gap: 8px; }
  .profile-conflict { margin-block: 12px; }
  .profile-transfer-options { display: grid; gap: 6px; }
  .profile-transfer-options :global(button.profile-transfer-option) { display: block; width: 100%; height: auto; padding: 8px; text-align: start; white-space: normal; }
  .profile-transfer-copy { display: grid; gap: 2px; }
</style>