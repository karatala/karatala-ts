<script lang="ts">
  import UiWindowDialog from "../src/UiWindowDialog.svelte";
  import UiMiniPopup from "../src/UiMiniPopup.svelte";
  let { report, names = ["First", "Second"], nonModal = false, closeDisabled = false, autoHeight = false }: { report: (name: string) => void; names?: string[]; nonModal?: boolean; closeDisabled?: boolean; autoHeight?: boolean } = $props();
  let closed = $state<string[]>([]), popup = $state(false), blocked = $state(false), trigger = $state<HTMLButtonElement | null>(null);
  const open = $derived(names.filter(name => !closed.includes(name)));
  function close(name: string) { report(name); closed.push(name); }
  export function openPopup() { popup = true; }
  export function setBlocked(next: boolean) { blocked = next; }
</script>

<button id="page">Page</button>
{#snippet headerActions()}<button id="popup-help">Help</button>{/snippet}
{#each open as name, idx (name)}
  <UiWindowDialog title={name} layer={idx} {nonModal} {closeDisabled} {autoHeight} blocked={blocked && name === open.at(-1)} topmost={name === open.at(-1)} onClose={() => close(name)}>
    <input id={`${name}-field`} />
    <button id={`${name}-button`} bind:this={trigger}>Run</button>
    {#if popup && name === open.at(-1)}
      <UiMiniPopup id="popup" title="Options" {trigger} {headerActions} onClose={reason => { report(`popup ${reason}`); popup = false; }} onFocusReturn={() => {}}><input id="popup-field" /></UiMiniPopup>
    {/if}
  </UiWindowDialog>
{/each}