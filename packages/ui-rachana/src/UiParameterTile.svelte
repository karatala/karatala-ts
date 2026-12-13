<script lang="ts">
  import UiValueControl from "./UiValueControl.svelte";
  import { useLanguage } from "./host";

  let { label, caption = label, cancelLabel, valueText, min = 0, max, value, step = 1, resetValue, disabled = false, onchange, oncommit, ongesturestart, ongesturecancel }: {
    label: string;
    caption?: string;
    cancelLabel?: string;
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
  const sections = [{ from: 0, color: "var(--karatala-color-accent, var(--ui-accent-fill, var(--karatala-color-accent)))" }];
  const language = useLanguage();
  const cancelCaption = $derived(cancelLabel ?? language.translate("Cancel"));
  let cancelRegion = $state<HTMLElement | null>(null);
  let cancelArmed = $state(false);
</script>

<div class="parameter-tile-frame">
  <UiValueControl class="ui-parameter-tile" {label} title={valueText} {valueText} {min} {max} {value} {step} {resetValue} {disabled} {sections} {onchange} {oncommit} {ongesturestart} {ongesturecancel} {cancelRegion} oncancelarmed={armed => cancelArmed = armed}>
    <span class="parameter-tile-caption" aria-hidden="true">{caption}</span>
    <span class="parameter-tile-value" aria-hidden="true">{valueText}</span>
    <span class="parameter-tile-hold" aria-hidden="true">
      <span class="parameter-tile-bubble"><span class="parameter-tile-bubble-value">{valueText}</span><span bind:this={cancelRegion} class="parameter-tile-cancel" class:is-armed={cancelArmed}>{cancelCaption}</span></span>
      <span class="parameter-tile-scale"><span class="parameter-tile-scale-fill"></span></span>
    </span>
  </UiValueControl>
</div>

<style>
  .parameter-tile-frame { width: 100%; min-width: 0; height: 100%; }
  /* Compact: caption, value and a thin bar take only their own height and stay centered in the caller's box. Fonts use only the standard normal and small sizes. */
  .parameter-tile-frame :global(.ui-parameter-tile) { position: relative; box-sizing: border-box; display: grid; grid-template-rows: auto auto 2px; align-content: center; gap: 1px; width: 100%; min-width: 0; height: 100%; padding: 0 2px; color: var(--karatala-color-text, var(--ui-text, var(--karatala-color-text))); outline: none; touch-action: none; user-select: none; }
  .parameter-tile-caption, .parameter-tile-value { position: relative; z-index: 1; display: block; min-width: 0; overflow: hidden; text-align: center; text-overflow: ellipsis; white-space: nowrap; pointer-events: none; }
  .parameter-tile-caption { color: var(--karatala-color-muted, var(--ui-text-muted, var(--karatala-color-muted))); font-size: var(--ui-font-small, 11px); line-height: 1.1; }
  .parameter-tile-value { font-size: var(--ui-font-normal, 12px); line-height: 1.15; font-variant-numeric: tabular-nums; }
  .parameter-tile-frame :global(.ui-parameter-tile .ui-slider-track) { position: relative; display: block; width: 100%; height: 2px; overflow: hidden; border-radius: 1px; background: var(--ui-segment-surface, var(--karatala-color-control)); }
  .parameter-tile-frame :global(.ui-parameter-tile .ui-slider-fill) { position: absolute; left: 0; top: 0; width: var(--control-ratio); height: 100%; border-radius: inherit; background: var(--control-color); }
  /* While held, a scale at least 116 px wide, like the Rachana pan dial editor, covers the full tile height. A square block of the same width sits directly on top of it with the value and a Cancel target, so a finger does not cover them. Releasing over Cancel restores the start value. */
  .parameter-tile-hold { position: absolute; top: 0; bottom: 0; left: 50%; z-index: 10; display: none; width: max(116px, 100%); transform: translateX(-50%); pointer-events: none; }
  .parameter-tile-frame :global(.ui-parameter-tile.is-dragging .parameter-tile-hold) { display: block; }
  .parameter-tile-frame :global(.ui-parameter-tile.is-dragging > .ui-slider-track) { visibility: hidden; }
  .parameter-tile-scale { position: relative; display: block; height: 100%; overflow: hidden; background: var(--ui-segment-surface, var(--karatala-color-control)); }
  .parameter-tile-scale-fill { position: absolute; inset: 0 auto 0 0; width: var(--control-ratio); background: var(--control-color); }
  .parameter-tile-bubble { position: absolute; left: 0; right: 0; bottom: 100%; display: flex; align-items: stretch; justify-content: space-between; color: var(--karatala-color-text, var(--ui-text, var(--karatala-color-text))); background: var(--karatala-color-surface, var(--ui-surface-raised, #2b2f36)); font-size: var(--ui-font-normal, 12px); line-height: 22px; white-space: nowrap; }
  .parameter-tile-bubble-value { padding: 0 8px; font-variant-numeric: tabular-nums; }
  .parameter-tile-cancel { padding: 0 8px; background: var(--ui-segment-surface, var(--karatala-color-control)); }
  .parameter-tile-cancel.is-armed { color: var(--ui-on-accent, #fff); background: var(--ui-danger, #d84b4b); }
  .parameter-tile-frame :global(.ui-parameter-tile.is-disabled) { opacity: .42; }
  .parameter-tile-frame :global(.ui-parameter-tile:focus-visible .parameter-tile-value) { color: var(--karatala-color-focus, var(--ui-accent, var(--karatala-color-focus))); }
</style>