<script lang="ts">
  import type { Snippet } from "svelte";
  import type { FoundProfile, ProfileLocation } from "@karatala/karatala-ts/app-data-folder";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import { useLanguage } from "./host";
  import UiModalDialog from "./UiModalDialog.svelte";

  let { configured = false, error = "", profiles = [], reason = "An external folder makes backup and synchronization easier, and keeps your projects safe if the app is removed by mistake.", translate: translateLabel, formatTime = value => new Date(value).toLocaleString(), notice, class: className = "", onchoose }: {
    /** A folder was chosen before, but it cannot be opened now. */
    configured?: boolean;
    error?: string;
    /** Saved data found in the chosen folder. The person opens one or starts with new data. */
    profiles?: FoundProfile[];
    /** One sentence that says why an external folder is useful. It goes through translate. The default text is common to all applications. */
    reason?: string;
    translate?: (text: string, values?: Record<string, string>) => string;
    formatTime?: (value: number) => string;
    /** Application presenter for the error text. The default is an inline message. */
    notice?: Snippet<[string]>;
    class?: string;
    onchoose: (location: ProfileLocation) => void;
  } = $props();
  const language = useLanguage();
  const translate = (text: string) => translateLabel?.(text) ?? language.translate(text);
</script>

<UiModalDialog title={translate("App data folder")} layoutKey="profile-storage-intro" class={`profile-storage-intro ${className}`} {translate}>
  {#if !profiles.length}
    {#if configured}
      <p>{translate("The current data folder is unavailable. Select it again or open the separate profile inside the app.")}</p>
    {/if}
    <p><strong>{translate(reason)}</strong></p>
  {/if}
  {#if error}
    {#if notice}{@render notice(translate(error))}{:else}<p class="ui-inline-message" role="alert">{translate(error)}</p>{/if}
  {/if}
  {#snippet actions()}
    {#if profiles.length}
      <!-- Beside the other choices: on a phone the message area scrolls, and saved data must never be hidden there. -->
      <p>{translate("This folder already has saved data. Open it or start with new data.")}</p>
      <div class="ui-data-folder-found">
        {#each profiles as profile (profile.folder)}
          {@const label = profile.modified ? `${profile.name} - ${formatTime(profile.modified)}` : profile.name}
          <UiButton variant="text" {label} text={label} onclick={() => onchoose({ folder: profile.folder })} />
        {/each}
      </div>
      <UiButton variant="text" label={translate("Start with new data")} text={translate("Start with new data")} onclick={() => onchoose({ folder: "" })} />
      <UiButton variant="text" label={translate("Choose another folder")} text={translate("Choose another folder")} onclick={() => onchoose("external")} />
    {:else}
      <UiButton variant="text" tone="primary" label={translate("Choose an external folder")} text={translate("Choose an external folder")} onclick={() => onchoose("external")} />
      <UiButton variant="text" label={translate("Use internal storage")} text={translate("Use internal storage")} onclick={() => onchoose("internal")} />
    {/if}
  {/snippet}
</UiModalDialog>

<style>
  .ui-data-folder-found { display: grid; gap: 6px; max-height: 30vh; overflow: auto; }
  .ui-data-folder-found :global(button) { width: 100%; height: auto; min-height: 32px; white-space: normal; overflow-wrap: anywhere; }
</style>