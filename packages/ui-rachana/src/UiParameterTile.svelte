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
    <span class="parameter-tile-bubble" aria-hidden="true">{valueText}</span>
  </UiValueControl>
</div>

<style>
  .parameter-tile-frame { width: 100%; min-width: 0; height: 100%; }
  /* Compact: caption, value and a thin bar take only their own height and stay centered in the caller's box. */
  .parameter-tile-frame :global(.ui-parameter-tile) { position: relative; box-sizing: border-box; display: grid; grid-template-rows: 10px 13px 2px; align-content: center; gap: 1px; width: 100%; min-width: 0; height: 100%; padding: 0 2px; color: var(--karatala-color-text, var(--ui-text)); outline: none; touch-action: none; user-select: none; }
  .parameter-tile-caption, .parameter-tile-value { position: relative; z-index: 1; display: block; min-width: 0; overflow: hidden; text-align: center; text-overflow: ellipsis; white-space: nowrap; pointer-events: none; }
  .parameter-tile-caption { color: var(--karatala-color-muted, var(--ui-text-muted)); font-size: 10px; line-height: 10px; }
  .parameter-tile-value { font-size: 12px; line-height: 13px; font-variant-numeric: tabular-nums; }
  .parameter-tile-frame :global(.ui-parameter-tile .ui-slider-track) { position: relative; display: block; width: 100%; height: 2px; overflow: hidden; border-radius: 1px; background: var(--karatala-color-control, var(--ui-segment-surface)); }
  .parameter-tile-frame :global(.ui-parameter-tile .ui-slider-fill) { position: absolute; left: 0; top: 0; width: var(--control-ratio); height: 100%; border-radius: inherit; background: var(--control-color); }
  /* While held, the bar fills the whole tile like the Rachana pan dial editor, and the value shows above the tile so the finger does not cover it. */
  .parameter-tile-frame :global(.ui-parameter-tile.is-dragging .ui-slider-track) { position: absolute; inset: 0; height: auto; border-radius: var(--karatala-radius-control, 4px); }
  .parameter-tile-frame :global(.ui-parameter-tile.is-dragging .ui-slider-fill) { opacity: .45; }
  .parameter-tile-bubble { position: absolute; left: 50%; bottom: calc(100% + 6px); z-index: 10; display: none; padding: 3px 8px; border-radius: var(--karatala-radius-control, 4px); color: var(--karatala-color-text, var(--ui-text)); background: var(--karatala-color-surface, var(--ui-surface-raised, #2b2f36)); font-size: 16px; line-height: 20px; font-variant-numeric: tabular-nums; white-space: nowrap; transform: translateX(-50%); pointer-events: none; }
  .parameter-tile-frame :global(.ui-parameter-tile.is-dragging .parameter-tile-bubble) { display: block; }
  .parameter-tile-frame :global(.ui-parameter-tile.is-disabled) { opacity: .42; }
  .parameter-tile-frame :global(.ui-parameter-tile:focus-visible .parameter-tile-value) { color: var(--karatala-color-focus, var(--ui-accent)); }
</style>