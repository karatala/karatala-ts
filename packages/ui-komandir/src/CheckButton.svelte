<script lang="ts">
  import Button from "./Button.svelte";
  import CheckMark from "./CheckMark.svelte";

  let { checked, label, title, disabled = false, dense = false, fill = false, onChange }: { checked: boolean; label: string; title?: string; disabled?: boolean; dense?: boolean; fill?: boolean; onChange(checked: boolean): void } = $props();
</script>

<Button class={`ui-check-button${dense ? " dense" : ""}${fill ? " fill" : ""}`} aria-pressed={checked} {title} {disabled} onclick={() => onChange(!checked)}>
  <CheckMark {checked} size={dense ? 16 : 18} />
  {label}
</Button>

<style>
  /* The same gap on the left, top and bottom of the mark, as in the Rachana checkbox button. */
  :global(.ui-check-button.ui-button.ui-button.ui-button) { --check-gap: 4px; display: inline-flex; align-items: center; padding: var(--check-gap) 8px var(--check-gap) var(--check-gap); }
  :global(.ui-check-button.dense.ui-button.ui-button.ui-button) { --check-gap: 5px; }
  :global(.ui-check-button.fill.ui-button.ui-button.ui-button) { width: 100%; }
</style>
