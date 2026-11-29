<script lang="ts">
  import UiValueControl from "./UiValueControl.svelte";

  let { label, caption = label, valueText, min = 0, max, value, step = 1, resetValue, disabled = false, onchange, oncommit, ongesturestart, ongesturecancel }: {
    label: string;
    caption?: string;
    valueText: string;
    min?: number;
    max: number;
    value: number;
    step?: number;
    resetValue: number;
    disabled?: boolean;
    onchange: (value: number) => void;
    oncommit?: (value: number) => void;
    ongesturestart?: (value: number) => void;
    ongesturecancel?: () => void;
  } = $props();
  const sections = [{ from: 0, color: "var(--karatala-color-accent, var(--ui-accent-fill))" }];
</script>

<div class="parameter-tile-frame">
  <UiValueControl class="ui-parameter-tile" {label} title={valueText} {valueText} {min} {max} {value} {step} {resetValue} {disabled} {sections} {onchange} {oncommit} {ongesturestart} {ongesturecancel}>
    <span class="parameter-tile-caption" aria-hidden="true">{caption}</span>
    <span class="parameter-tile-value" aria-hidden="true">{valueText}</span>
  </UiValueControl>
</div>

<style>
  .parameter-tile-frame { width: 100%; min-width: 0; height: 100%; }
  .parameter-tile-frame :global(.ui-parameter-tile) { box-sizing: border-box; display: grid; grid-template-rows: 10px minmax(14px, 1fr) 2px; gap: 2px; width: 100%; min-width: 0; height: 100%; padding: 0 3px; color: var(--karatala-color-text, var(--ui-text)); outline: none; touch-action: none; user-select: none; }
  .parameter-tile-caption, .parameter-tile-value { display: block; min-width: 0; overflow: hidden; text-align: center; text-overflow: ellipsis; white-space: nowrap; pointer-events: none; }
  .parameter-tile-caption { color: var(--karatala-color-muted, var(--ui-text-muted)); font-size: 10px; line-height: 10px; }
  .parameter-tile-value { font-size: 14px; line-height: 14px; font-variant-numeric: tabular-nums; }
  .parameter-tile-frame :global(.ui-parameter-tile .ui-slider-track) { position: relative; display: block; width: 100%; height: 2px; overflow: hidden; border-radius: 1px; background: var(--karatala-color-control, var(--ui-segment-surface)); }
  .parameter-tile-frame :global(.ui-parameter-tile .ui-slider-fill) { position: absolute; left: 0; top: 0; width: var(--control-ratio); height: 100%; border-radius: inherit; background: var(--control-color); }
  .parameter-tile-frame :global(.ui-parameter-tile.is-disabled) { opacity: .42; }
  .parameter-tile-frame :global(.ui-parameter-tile:focus-visible .parameter-tile-value) { color: var(--karatala-color-focus, var(--ui-accent)); }
</style>
