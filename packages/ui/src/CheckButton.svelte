<script lang="ts">
  import Button from "./Button.svelte";
  import CheckMark from "./internal/CheckMark.svelte";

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
  /* Colors follow the Rachana and Shravanam checkbox button: unchecked, the button keeps its own fill and the empty mark is a dim square in the text color (45%); checked, the button takes the accent fill and the mark becomes a white square with an accent check. */
  /* The empty mark has no glyph, so it keeps the button text color: setting a transparent color here would make currentColor transparent and hide the square. */
  :global(.ui-check-button.ui-button.ui-button.ui-button .ui-check-mark:not(.checked)) { color: inherit; background: color-mix(in srgb, currentColor 45%, transparent); }
  :global(.ui-check-button.ui-button.ui-button.ui-button[aria-pressed="true"]:not(:disabled)) { color: var(--karatala-color-on-accent, #fff); background: var(--theme-workbench-accent, var(--karatala-color-accent)); }
  :global(.ui-check-button.ui-button.ui-button.ui-button[aria-pressed="true"] .ui-check-mark.checked) { color: var(--theme-workbench-accent, var(--karatala-color-accent)); background: var(--karatala-color-on-accent, #fff); }
</style>
