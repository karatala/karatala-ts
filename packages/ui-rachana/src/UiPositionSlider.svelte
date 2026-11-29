<script lang="ts">
  import { onDestroy } from "svelte";
  import { releasePointerFocus } from "@karatala/dom-input";
  import { hasEscapePriorityOwner } from "./menu-keyboard";

  let { label, min = 0, max, value, valueText, step = 1, resetValue, disabled = false, onchange, oncommit, ongesturestart, ongesturecancel }: {
    label: string;
    min?: number;
    max: number;
    value: number;
    valueText?: string;
    step?: number;
    resetValue?: number;
    disabled?: boolean;
    onchange?: (value: number) => void;
    oncommit?: (value: number) => void;
    ongesturestart?: (value: number) => void;
    ongesturecancel?: () => void;
  } = $props();
  let draft = $state<number | null>(null);
  let input: HTMLInputElement;
  let gesture: { initial: number; current: number; started: boolean; pointerId: number | null } | null = null;
  let blockedInput = false;
  onDestroy(cancel);
  $effect(() => { if (disabled) cancel(); });
  function begin(pointerId: number | null = null) {
    gesture ??= { initial: value, current: value, started: false, pointerId };
  }
  function publish(next: number) {
    if (disabled || blockedInput) return;
    begin();
    const active = gesture!;
    if (!active.started) { active.started = true; ongesturestart?.(active.initial); }
    active.current = next;
    if (oncommit) draft = next;
    onchange?.(next);
  }
  function release(active: NonNullable<typeof gesture>) {
    if (active.pointerId !== null && input?.hasPointerCapture(active.pointerId)) input.releasePointerCapture(active.pointerId);
  }
  function finish() {
    const active = gesture;
    gesture = null;
    draft = null;
    if (!active) return;
    release(active);
    if (active.started && (active.current !== value || ongesturestart || ongesturecancel)) oncommit?.(active.current);
  }
  function cancel() {
    const active = gesture;
    gesture = null;
    draft = null;
    if (input) input.value = String(value);
    if (!active) return;
    if (active.pointerId !== null) blockedInput = true;
    release(active);
    if (active.pointerId !== null) input.blur();
    if (active.started) ongesturecancel?.();
  }
  function cancelKey(event: KeyboardEvent) {
    if (!gesture || event.key !== "Escape" || event.defaultPrevented || hasEscapePriorityOwner(input.ownerDocument)) return;
    event.preventDefault(); event.stopPropagation(); cancel();
  }
  function pointerDown(event: PointerEvent) {
    if (disabled || event.button !== 0 || gesture) return;
    blockedInput = false;
    begin(event.pointerId);
    input.setPointerCapture(event.pointerId);
  }
  function pointerUp(event: PointerEvent) {
    if (gesture?.pointerId === event.pointerId) finish();
    blockedInput = false;
    releasePointerFocus(event);
  }
  function pointerCancel(event: PointerEvent) {
    if (gesture?.pointerId === event.pointerId) cancel();
    releasePointerFocus(event);
  }
  function keyDown(event: KeyboardEvent) {
    const direction = event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : event.key === "PageDown" ? -10 : event.key === "PageUp" ? 10 : 0;
    if (disabled || !direction && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault(); event.stopPropagation();
    if (gesture) return;
    blockedInput = false;
    const next = Math.max(min, Math.min(max, event.key === "Home" ? min : event.key === "End" ? max : Number((min + Math.round((value - min + direction * step) / step) * step).toPrecision(15))));
    if (next === value) return;
    publish(next); finish();
  }
  function reset() {
    if (disabled || resetValue === undefined) return;
    cancel();
    blockedInput = false;
    if (!ongesturestart && !ongesturecancel) { if (oncommit) oncommit(resetValue); else onchange?.(resetValue); return; }
    publish(resetValue); finish();
  }
</script>

<svelte:window onkeydowncapture={cancelKey} onblur={cancel} />

<input
  bind:this={input}
  class="position-slider"
  type="range"
  {min}
  {max}
  value={draft ?? value}
  {disabled}
  {step}
  aria-label={label}
  aria-valuetext={valueText}
  onfocus={() => { if (!gesture) blockedInput = false; }}
  oninput={event => publish(event.currentTarget.valueAsNumber)}
  onchange={finish}
  onkeydown={keyDown}
  onpointerdown={pointerDown}
  onpointerup={pointerUp}
  onpointercancel={pointerCancel}
  onlostpointercapture={pointerCancel}
  ondblclick={reset} />

<style>
  .position-slider { box-sizing: border-box; width: 100%; min-width: 0; height: 24px; margin: 0; padding: 0; border: none; appearance: none; background: transparent; cursor: pointer; touch-action: pan-y; direction: ltr; }
  .position-slider::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: var(--ui-segment-surface); }
  .position-slider::-moz-range-track { height: 4px; border-radius: 2px; background: var(--ui-segment-surface); }
  .position-slider::-webkit-slider-thumb { width: 14px; height: 14px; margin-top: -5px; appearance: none; border: none; border-radius: 50%; background: var(--ui-accent-fill); box-shadow: 0 1px 4px rgb(0 0 0 / 25%); }
  .position-slider::-moz-range-thumb { width: 14px; height: 14px; border: none; border-radius: 50%; background: var(--ui-accent-fill); box-shadow: 0 1px 4px rgb(0 0 0 / 25%); }
  .position-slider:disabled { cursor: default; opacity: .5; }
</style>
