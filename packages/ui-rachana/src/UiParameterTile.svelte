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
  const sections = [{ from: 0, color: "var(--karatala-color-accent, var(--ui-accent-fill))" }];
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
  /* Compact: caption, value and a thin bar take only their own height and stay centered in the caller's box. */
  .parameter-tile-frame :global(.ui-parameter-tile) { position: relative; box-sizing: border-box; display: grid; grid-template-rows: 10px 13px 2px; align-content: center; gap: 1px; width: 100%; min-width: 0; height: 100%; padding: 0 2px; color: var(--karatala-color-text, var(--ui-text)); outline: none; touch-action: none; user-select: none; }
  .parameter-tile-caption, .parameter-tile-value { position: relative; z-index: 1; display: block; min-width: 0; overflow: hidden; text-align: center; text-overflow: ellipsis; white-space: nowrap; pointer-events: none; }
  .parameter-tile-caption { color: var(--karatala-color-muted, var(--ui-text-muted)); font-size: 10px; line-height: 10px; }
  .parameter-tile-value { font-size: 12px; line-height: 13px; font-variant-numeric: tabular-nums; }
  .parameter-tile-frame :global(.ui-parameter-tile .ui-slider-track) { position: relative; display: block; width: 100%; height: 2px; overflow: hidden; border-radius: 1px; background: var(--karatala-color-control, var(--ui-segment-surface)); }
  .parameter-tile-frame :global(.ui-parameter-tile .ui-slider-fill) { position: absolute; left: 0; top: 0; width: var(--control-ratio); height: 100%; border-radius: inherit; background: var(--control-color); }
  /* While held, a 116 x 18 px scale like the Rachana pan dial editor covers the tile. The value and a Cancel target show above it, so a finger does not cover them. Releasing over Cancel restores the start value. */
  .parameter-tile-hold { position: absolute; left: 50%; top: 50%; z-index: 10; display: none; width: max(116px, 100%); transform: translate(-50%, -50%); pointer-events: none; }
  .parameter-tile-frame :global(.ui-parameter-tile.is-dragging .parameter-tile-hold) { display: block; }
  .parameter-tile-frame :global(.ui-parameter-tile.is-dragging > .ui-slider-track) { visibility: hidden; }
  .parameter-tile-scale { position: relative; display: block; height: 18px; overflow: hidden; background: var(--karatala-color-control, var(--ui-segment-surface)); }
  .parameter-tile-scale-fill { position: absolute; inset: 0 auto 0 0; width: var(--control-ratio); background: var(--control-color); }
  .parameter-tile-bubble { position: absolute; left: 50%; bottom: calc(100% + 8px); display: flex; align-items: center; gap: 8px; padding: 3px 3px 3px 8px; border-radius: var(--karatala-radius-control, 4px); color: var(--karatala-color-text, var(--ui-text)); background: var(--karatala-color-surface, var(--ui-surface-raised, #2b2f36)); white-space: nowrap; transform: translateX(-50%); }
  .parameter-tile-bubble-value { font-size: 16px; line-height: 20px; font-variant-numeric: tabular-nums; }
  .parameter-tile-cancel { padding: 2px 8px; border-radius: var(--karatala-radius-control, 4px); background: var(--karatala-color-control, var(--ui-segment-surface)); font-size: 12px; line-height: 18px; }
  .parameter-tile-cancel.is-armed { color: var(--ui-on-accent, #fff); background: var(--ui-danger, #d84b4b); }
  .parameter-tile-frame :global(.ui-parameter-tile.is-disabled) { opacity: .42; }
  .parameter-tile-frame :global(.ui-parameter-tile:focus-visible .parameter-tile-value) { color: var(--karatala-color-focus, var(--ui-accent)); }
</style>