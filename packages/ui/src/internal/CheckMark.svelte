<script lang="ts">
  // The check uses the same stroked line and thickness as the Rachana checkbox button, not an icon-theme glyph.
  let { checked, size = 18 }: { checked: boolean; size?: 14 | 16 | 18 } = $props();
  const checkSize = $derived(size === 18 ? 14 : 12);
</script>

<span class="ui-check-mark" class:checked aria-hidden="true" style:--check-mark-size={`${size}px`}>
  {#if checked}
    <svg width={checkSize} height={checkSize} viewBox="0 0 24 24" focusable="false"><path style="fill: none; stroke: currentColor; stroke-width: 2.75; stroke-linecap: round; stroke-linejoin: round" d="M5 12.5L9.75 17.25L19 7" /></svg>
  {/if}
</span>

<style>
  .ui-check-mark {
    display: inline-grid;
    place-items: center;
    flex: none;
    box-sizing: border-box;
    width: var(--check-mark-size);
    min-width: var(--check-mark-size);
    max-width: var(--check-mark-size);
    height: var(--check-mark-size);
    min-height: var(--check-mark-size);
    max-height: var(--check-mark-size);
    aspect-ratio: 1;
    padding: 0;
    margin: 0;
    line-height: 0;
    border-radius: var(--karatala-radius-mark, min(3px, var(--ui-corner-radius, 6px)));
    color: var(--theme-workbench-background, var(--karatala-color-background));
    background: color-mix(in srgb, var(--theme-workbench-foreground, var(--karatala-color-text)) 55%, var(--theme-workbench-input, var(--karatala-color-field)));
  }
  .ui-check-mark.checked { background: var(--theme-workbench-accent, var(--karatala-color-accent)); }
</style>
