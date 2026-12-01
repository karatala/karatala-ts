<script lang="ts">
  import { onDestroy, untrack } from "svelte";
  import { releasePointerFocus } from "@karatala/dom-input";
  import { hasEscapePriorityOwner } from "./menu-keyboard";
  import { positionAtPointer, precisePositionAtPointer, precisionHoldDelay, precisionMoveThreshold, precisionWindow, placePrecisionOverlay, insidePrecisionCancel, type PositionPrecision, type PositionWindow } from "./position-precision";
  import { portal } from "./portal";
  import UiButton from "./UiButton.svelte";
  import { useLanguage } from "./host";

  let { label, min = 0, max, value, valueText, step = 1, resetValue, disabled = false, precision, onchange, oncommit, ongesturestart, ongesturecancel }: {
    label: string;
    min?: number;
    max: number;
    value: number;
    valueText?: string;
    step?: number;
    resetValue?: number;
    disabled?: boolean;
    precision?: PositionPrecision;
    onchange?: (value: number) => void;
    oncommit?: (value: number) => void;
    ongesturestart?: (value: number) => void;
    ongesturecancel?: () => void;
  } = $props();
  let draft = $state<number | null>(null);
  let precisionOpen = $state(false);
  let fineWindow = $state<PositionWindow | null>(null);
  let previewPanel = $state<HTMLElement | null>(null);
  let cancelRegion = $state<HTMLElement | null>(null), cancelArmed = $state(false);
  let previewLeft = $state(0), previewTop = $state(0), previewPlaced = $state(false);
  let precisionPointer: { pointerId: number; clientX: number; clientY: number; lastX: number; lastY: number; left: number; width: number; initial: number; mode: "pending" | "coarse" | "fine" } | null = null;
  let holdTimer: ReturnType<typeof setTimeout> | null = null;
  let input = $state<HTMLInputElement>();
  let gesture: { initial: number; current: number; started: boolean; pointerId: number | null } | null = null;
  let blockedInput = false;
  onDestroy(cancel);
  $effect(() => { if (disabled) cancel(); });
  const displayedValue = $derived(draft ?? value);
  const language = useLanguage();
  const cancelCaption = $derived(precision?.cancelLabel ?? language.translate("Cancel"));
  function clearHold() { if (holdTimer !== null) clearTimeout(holdTimer); holdTimer = null; }
  function clearPrecision() { clearHold(); precisionPointer = null; precisionOpen = false; fineWindow = null; previewPlaced = false; cancelArmed = false; }
  function schedulePrecisionHold() {
    clearHold();
    holdTimer = setTimeout(() => {
      holdTimer = null;
      const active = precisionPointer;
      if (!active || active.mode === "fine" || disabled || !precision || cancelArmed) return;
      active.initial = displayedValue; active.clientX = active.lastX; active.clientY = active.lastY; active.mode = "fine";
      fineWindow = precisionWindow(active.initial, min, max, precision.span);
      precisionOpen = true;
    }, precisionHoldDelay);
  }
  function inCancelRegion(event: PointerEvent) { return !!cancelRegion && insidePrecisionCancel(event.clientX, event.clientY, cancelRegion.getBoundingClientRect()); }
  function placePreview() {
    if (!input || !previewPanel || !precision || draft === null) return;
    const root = input.ownerDocument.documentElement, viewport = window.visualViewport;
    const zoom = Number.parseFloat(getComputedStyle(root).zoom) || 1, rootBounds = root.getBoundingClientRect();
    const viewportLeft = viewport?.offsetLeft ?? 0, viewportTop = viewport?.offsetTop ?? 0;
    const viewportRight = viewportLeft + (viewport?.width ?? window.innerWidth);
    const limits = { left: Math.max(viewportLeft, rootBounds.left) + 8, right: Math.min(viewportRight, rootBounds.right > rootBounds.left ? rootBounds.right : viewportRight) - 8, top: viewportTop + 8, bottom: viewportTop + (viewport?.height ?? window.innerHeight) - 8 };
    const anchor = input.getBoundingClientRect(), maxWidth = Math.max(0, limits.right - limits.left);
    previewPanel.style.maxWidth = `${maxWidth / zoom}px`;
    previewPanel.style.maxHeight = `${Math.max(0, limits.bottom - limits.top) / zoom}px`;
    previewPanel.style.width = precisionOpen ? `${Math.min(anchor.width, maxWidth) / zoom}px` : "max-content";
    const bounds = previewPanel.getBoundingClientRect();
    const originLeft = bounds.left - previewLeft * zoom, originTop = bounds.top - previewTop * zoom;
    const point = placePrecisionOverlay(anchor, bounds, limits, 16 * zoom, precisionOpen);
    previewLeft = (point.left - originLeft) / zoom;
    previewTop = (point.top - originTop) / zoom;
    previewPlaced = true;
  }
  $effect(() => {
    if (!previewPanel || draft === null || !precision) return;
    displayedValue; precisionOpen; fineWindow;
    untrack(placePreview);
  });
  $effect(() => {
    if (!previewPanel || !input) return;
    const observer = new ResizeObserver(placePreview);
    observer.observe(previewPanel); observer.observe(input);
    const viewport = window.visualViewport;
    viewport?.addEventListener("scroll", placePreview);
    return () => { observer.disconnect(); viewport?.removeEventListener("scroll", placePreview); };
  });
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
    clearPrecision();
    if (!active) return;
    release(active);
    if (active.started && (active.current !== value || ongesturestart || ongesturecancel)) oncommit?.(active.current);
  }
  function cancel() {
    const active = gesture;
    gesture = null;
    draft = null;
    clearPrecision();
    if (input) input.value = String(value);
    if (!active) return;
    if (active.pointerId !== null) blockedInput = true;
    release(active);
    if (active.pointerId !== null) input?.blur();
    if (active.started) ongesturecancel?.();
  }
  function cancelKey(event: KeyboardEvent) {
    if (!gesture || event.key !== "Escape" || event.defaultPrevented || hasEscapePriorityOwner(input?.ownerDocument ?? document)) return;
    event.preventDefault(); event.stopPropagation(); cancel();
  }
  function pointerDown(event: PointerEvent) {
    if (disabled || event.button !== 0 || gesture || !input) return;
    blockedInput = false;
    begin(event.pointerId);
    if (precision && max > min) {
      event.preventDefault();
      const bounds = input.getBoundingClientRect();
      const initial = positionAtPointer(event.clientX, bounds.left, bounds.width, min, max, step);
      precisionPointer = { pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY, lastX: event.clientX, lastY: event.clientY, left: bounds.left, width: bounds.width, initial, mode: "pending" };
      draft = initial;
      previewPlaced = false;
      schedulePrecisionHold();
    }
    input.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent) {
    const active = precisionPointer;
    if (!active || active.pointerId !== event.pointerId || disabled || !gesture) return;
    active.lastX = event.clientX; active.lastY = event.clientY;
    const wasCancelArmed = cancelArmed;
    cancelArmed = inCancelRegion(event);
    if (cancelArmed) { clearHold(); return; }
    if (wasCancelArmed && active.mode !== "fine") schedulePrecisionHold();
    const deltaX = event.clientX - active.clientX, deltaY = event.clientY - active.clientY;
    if (active.mode === "pending") {
      if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < precisionMoveThreshold) return;
      if (Math.abs(deltaY) > Math.abs(deltaX)) { cancel(); return; }
      clearHold(); active.mode = "coarse";
    }
    if (active.mode === "fine" && !deltaX) return;
    const next = active.mode === "fine" && fineWindow ? precisePositionAtPointer(event.clientX, active.clientX, active.initial, active.width, fineWindow, min, max, step) : positionAtPointer(event.clientX, active.left, active.width, min, max, step);
    if (active.mode === "coarse") schedulePrecisionHold();
    if (next === displayedValue) return;
    draft = next;
    publish(next);
  }
  function pointerUp(event: PointerEvent) {
    if (gesture?.pointerId === event.pointerId) {
      const precise = !!precisionPointer;
      if (precise && inCancelRegion(event)) { cancel(); releasePointerFocus(event); return; }
      if (precisionPointer && precisionPointer.mode !== "fine" && !gesture.started) publish(displayedValue);
      finish();
      blockedInput = precise;
    }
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

<svelte:window onkeydowncapture={cancelKey} onblur={cancel} onresize={() => { if (precisionPointer) cancel(); }} onscrollcapture={() => { if (precisionPointer) cancel(); }} />

<span class="position-control">
<input
  bind:this={input}
  class="position-slider"
  class:has-precision={!!precision}
  type="range"
  {min}
  {max}
  value={draft ?? value}
  {disabled}
  {step}
  aria-label={label}
  aria-valuetext={draft !== null && precision ? precision.formatValue(draft) : valueText}
  onfocus={() => { if (!gesture) blockedInput = false; }}
  oninput={event => { if (precisionPointer || blockedInput) event.currentTarget.value = String(displayedValue); else publish(event.currentTarget.valueAsNumber); }}
  onchange={() => { if (!precisionPointer) finish(); }}
  onkeydown={keyDown}
  onpointerdown={pointerDown}
  onpointermove={pointerMove}
  onpointerup={pointerUp}
  onpointercancel={pointerCancel}
  onlostpointercapture={pointerCancel}
  oncontextmenu={event => { if (precisionPointer) { event.preventDefault(); event.stopPropagation(); } }}
  ondblclick={reset} />
</span>
{#if precision && draft !== null}
  <span use:portal={input} bind:this={previewPanel} class="position-preview" class:precision-panel={precisionOpen} class:cancel-armed={cancelArmed} role="group" aria-label={precision.label} data-application-menu style:left={`${previewLeft}px`} style:top={`${previewTop}px`} style:visibility={previewPlaced ? "visible" : "hidden"}>
    <output class="preview-value" aria-hidden="true">{cancelArmed ? cancelCaption : precision.formatValue(displayedValue)}</output>
    {#if precisionOpen && fineWindow}
      <span class="precision-label">{precision.label}</span>
      <span class="precision-scale"><span>{precision.formatValue(fineWindow.min)}</span><span>{precision.formatValue(fineWindow.max)}</span></span>
      <span class="precision-track" aria-hidden="true">
        {#each [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100] as tick}<span class="precision-tick" style:left={`${tick}%`}></span>{/each}
        <span class="precision-thumb" style:left={`${Math.max(0, Math.min(100, (displayedValue - fineWindow.min) / Math.max(step, fineWindow.max - fineWindow.min) * 100))}%`}></span>
      </span>
    {/if}
    <span bind:this={cancelRegion} class="precision-cancel"><UiButton label={cancelCaption} text={cancelCaption} tone={cancelArmed ? "danger" : "default"} onclick={cancel} /></span>
  </span>
{/if}

<style>
  .position-control { display: block; position: relative; width: 100%; min-width: 0; height: 24px; }
  .position-preview { position: fixed; z-index: 120; pointer-events: none; box-sizing: border-box; border-radius: var(--karatala-radius-popup, 5px); background: var(--ui-popup-surface, var(--ui-control-surface)); color: var(--ui-text); box-shadow: 0 3px 14px rgb(0 0 0 / 35%); font-variant-numeric: tabular-nums; padding: 4px 8px; font-size: 13px; white-space: nowrap; overflow: hidden; }
  .preview-value { display: block; text-align: center; }
  .precision-panel { padding: 8px; white-space: normal; }
  .precision-cancel { display: grid; margin-top: 6px; min-height: 28px; pointer-events: auto; }
  .precision-label { display: block; font-size: 10px; color: var(--ui-text-muted); }
  .precision-scale { display: flex; justify-content: space-between; gap: 8px; margin-top: 3px; font-size: 11px; }
  .precision-track { display: block; position: relative; height: 22px; margin: 0 7px; }
  .precision-tick { position: absolute; top: 8px; width: 1px; height: 8px; background: var(--ui-text-muted); opacity: .5; }
  .precision-thumb { position: absolute; top: 5px; transform: translateX(-50%); width: 14px; height: 14px; border-radius: 50%; background: var(--ui-accent-fill); }
  .position-slider { box-sizing: border-box; width: 100%; min-width: 0; height: 24px; margin: 0; padding: 0; border: none; appearance: none; background: transparent; cursor: pointer; touch-action: pan-y; direction: ltr; }
  .position-slider::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: var(--ui-segment-surface); }
  .position-slider::-moz-range-track { height: 4px; border-radius: 2px; background: var(--ui-segment-surface); }
  .position-slider::-webkit-slider-thumb { width: 14px; height: 14px; margin-top: -5px; appearance: none; border: none; border-radius: 50%; background: var(--ui-accent-fill); box-shadow: 0 1px 4px rgb(0 0 0 / 25%); }
  .position-slider::-moz-range-thumb { width: 14px; height: 14px; border: none; border-radius: 50%; background: var(--ui-accent-fill); box-shadow: 0 1px 4px rgb(0 0 0 / 25%); }
  .position-slider:disabled { cursor: default; opacity: .5; }
  .position-slider.has-precision { touch-action: none; }
</style>
