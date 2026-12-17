<script lang="ts">
  import UiModalDialog from "../src/UiModalDialog.svelte";
  let { report, names = ["First", "Second"], modal = true }: { report: (name: string) => void; names?: string[]; modal?: boolean } = $props();
  let closed = $state<string[]>([]);
  function close(name: string) { report(name); closed.push(name); }
</script>

<button id="page">Page</button>
{#each names.filter(name => !closed.includes(name)) as name (name)}
  <UiModalDialog title={name} layoutKey={name} {modal} onclose={() => close(name)}>
    <input id={`${name}-field`} />
    <button id={`${name}-button`}>Run</button>
  </UiModalDialog>
{/each}