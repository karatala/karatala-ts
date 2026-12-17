<script lang="ts">
  import { onDestroy, tick, untrack } from "svelte";
  import { releasePointerFocus } from "@karatala/karatala-ts/dom-input";
  import { hasEscapePriorityOwner } from "./menu-keyboard";
  import { alignPrecisionOverlay, closestPrecisionMark, insidePrecisionCancel, placePrecisionOverlay, positionAtPointer, positionAtRangePress, precisePositionAtPointer, precisionHoldDelay, precisionMarkPositions, precisionMoveThreshold, precisionWindow, rangePointerTrack, snapPosition, timeRulerTicks, type PositionPrecision, type PositionWindow } from "./position-precision";
  import { portal } from "./portal";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiIcon from "./UiIcon.svelte";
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
  let precisionDetached = $state(false);
  let fineWindow = $state<PositionWindow | null>(null);
  let previewPanel = $state<HTMLElement | null>(null);
  let coarseRuler = $state<HTMLInputElement>(), fineRuler = $state<HTMLInputElement>();
  let cancelRegion = $state<HTMLElement | null>(null), applyRegion = $state<HTMLElement | null>(null), cancelArmed = $state(false);
  let previewLeft = $state(0), previewTop = $state(0), previewPlaced = $state(false);
  type Ruler = "coarse" | "fine";
  let precisionPointer: {
    pointerId: number;
    touch: boolean;
    clientX: number;
    clientY: number;
    lastX: number;
    lastY: number;
    holdX: number;
    holdY: number;
    left: number;
    width: number;
    initial: number;
    mode: "pending" | "coarse" | "popup";
    ruler?: Ruler | "anchor";
    adjusted?: boolean;
  } | null = null;
  let restorePrecisionFocus = false;
  let holdTimer: ReturnType<typeof setTimeout> | null = null;
  let input = $state<HTMLInputElement>();
  let gesture: { initial: number; current: number; started: boolean; pointerId: number | null; capture?: HTMLInputElement } | null = null;
  let blockedInput = false;
  onDestroy(cancel);
  $effect(() => { if (disabled) cancel(); });
  const displayedValue = $derived(draft ?? value);
  const previewActive = $derived(draft !== null);
  const overlay = $derived(precision?.presentation === "overlay");
  const componentId = $props.id();
  const popupId = `${componentId}-precision`;
  const language = useLanguage();
  const cancelCaption = $derived(precision?.cancelLabel ?? language.translate("Cancel"));
  const coarseCaption = $derived(precision?.coarseLabel ?? language.translate("Full range"));
  const applyCaption = $derived(precision?.applyLabel ?? language.translate("Apply"));
  const proportionalTicks = Array.from({ length: 21 }, (_, index) => ({ position: index * 5, major: index % 5 === 0 }));
  const fullRange = $derived({ min, max });
  function clearHold() { if (holdTimer !== null) clearTimeout(holdTimer); holdTimer = null; }
  function clearPrecision() {
    clearHold(); precisionPointer = null; precisionOpen = false; precisionDetached = false;
    fineWindow = null; previewPlaced = false; cancelArmed = false;
    if (restorePrecisionFocus) { restorePrecisionFocus = false; input?.focus({ preventScroll: true }); }
  }
  function openPrecision(active?: NonNullable<typeof precisionPointer>) {
    if (active) {
      active.initial = displayedValue; active.clientX = active.lastX; active.mode = "popup"; active.ruler = "anchor";
    }
    fineWindow = precisionWindow(displayedValue, min, max, precision?.span);
    precisionOpen = true;
  }
  function schedulePrecisionHold() {
    clearHold();
    const active = precisionPointer;
    if (!active) return;
    active.holdX = active.lastX; active.holdY = active.lastY;
    holdTimer = setTimeout(() => {
      holdTimer = null;
      if (precisionPointer !== active || active.mode === "popup" || disabled || !precision || cancelArmed) return;
      openPrecision(active);
    }, precisionHoldDelay);
  }
  function inRegion(event: PointerEvent, element: HTMLElement | null) { return !!element && insidePrecisionCancel(event.clientX, event.clientY, element.getBoundingClientRect()); }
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
    const desiredWidth = overlay ? Math.max(260, anchor.width / zoom + 36) : 440;
    previewPanel.style.width = precisionOpen ? `${Math.min(desiredWidth, maxWidth / zoom)}px` : "max-content";
    const bounds = previewPanel.getBoundingClientRect();
    const originLeft = bounds.left - previewLeft * zoom, originTop = bounds.top - previewTop * zoom;
    let point;
    if (overlay && precisionOpen && coarseRuler) {
      const aligned = alignPrecisionOverlay(anchor, bounds, coarseRuler.getBoundingClientRect(), limits);
      previewPanel.style.setProperty("--precision-track-inset", `${aligned.trackLeft / zoom}px`);
      previewPanel.style.setProperty("--precision-track-width", `${aligned.trackWidth / zoom}px`);
      point = aligned;
    } else point = placePrecisionOverlay(anchor, bounds, limits, 16 * zoom, false);
    previewLeft = (point.left - originLeft) / zoom;
    previewTop = (point.top - originTop) / zoom;
    previewPlaced = true;
  }
  $effect(() => {
    if (!previewPanel || !previewActive || !precision) return;
    precisionOpen; coarseRuler;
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
    gesture ??= { initial: value, current: value, started: false, pointerId, capture: pointerId === null ? undefined : input };
  }
  function publish(next: number) {
    if (disabled || blockedInput && !precisionDetached) return;
    begin();
    const active = gesture!;
    if (!active.started) { active.started = true; ongesturestart?.(active.initial); }
    active.current = next;
    if (oncommit) draft = next;
    onchange?.(next);
  }
  function release(active: NonNullable<typeof gesture>) {
    if (active.pointerId !== null && active.capture?.hasPointerCapture(active.pointerId)) active.capture.releasePointerCapture(active.pointerId);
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
  function cancelOutside(event: PointerEvent) {
    if (precisionDetached && event.target instanceof Node && !previewPanel?.contains(event.target)) cancel();
  }
  function cancelPrecision() { if (precisionPointer || precisionOpen) cancel(); }
  function applyPrecision() {
    if (!disabled && displayedValue !== value && !gesture?.started) publish(displayedValue);
    finish();
  }
  function setRulerValue(next: number, ruler: Ruler) {
    if (next === displayedValue || disabled) return;
    if (ruler === "coarse") fineWindow = precisionWindow(next, min, max, precision?.span);
    draft = next;
    publish(next);
  }
  function thumbInset(slider: HTMLInputElement, bounds: DOMRect) {
    const size = Number.parseFloat(getComputedStyle(slider).getPropertyValue("--position-thumb-size")) || 14;
    return slider.offsetWidth > 0 ? size / 2 * bounds.width / slider.offsetWidth : 0;
  }
  function moveOnRuler(event: PointerEvent, active: NonNullable<typeof precisionPointer>) {
    const coarse = coarseRuler?.getBoundingClientRect(), fine = fineRuler?.getBoundingClientRect();
    const hit = (bounds?: DOMRect) => !!bounds && bounds.height > 0 && event.clientY >= bounds.top && event.clientY <= bounds.bottom;
    // Keep an uninterrupted drag on the primary timeline relative to its original press.
    const keepAnchor = overlay && active.ruler === "anchor" && hit(input?.getBoundingClientRect());
    const ruler = keepAnchor ? "anchor" : hit(coarse) ? "coarse" : hit(fine) ? "fine" : overlay ? active.ruler ?? "anchor" : "anchor";
    if (ruler !== active.ruler) {
      active.ruler = ruler; active.clientX = event.clientX; active.initial = displayedValue;
    }
    const coarseAnchor = ruler === "anchor" && precision?.openOnPress;
    const coarseSeek = ruler === "coarse" || coarseAnchor;
    const range = coarseSeek ? fullRange : fineWindow;
    if (!range || event.clientX === active.clientX) return;
    if (coarseAnchor && !active.adjusted && Math.abs(event.clientX - active.clientX) < precisionMoveThreshold) return;
    const bounds = ruler === "coarse" ? coarse : ruler === "fine" ? fine : undefined;
    const slider = ruler === "coarse" ? coarseRuler : ruler === "fine" ? fineRuler : undefined;
    const width = bounds && slider && bounds.width > 0
      ? bounds.width - (overlay ? 2 * thumbInset(slider, bounds) : 0)
      : active.width;
    const next = precisePositionAtPointer(event.clientX, active.clientX, active.initial, width, range, min, max, step);
    if (next !== displayedValue) active.adjusted = true;
    setRulerValue(next, coarseSeek ? "coarse" : "fine");
  }
  function capturePrecisionPointer(event: PointerEvent, bounds: { left: number; width: number }, initial: number): NonNullable<typeof precisionPointer> {
    const { pointerId, clientX, clientY } = event;
    return { pointerId, touch: event.pointerType !== "mouse", clientX, clientY, lastX: clientX, lastY: clientY, holdX: clientX, holdY: clientY, left: bounds.left, width: bounds.width, initial, mode: "pending" };
  }
  function pointerDown(event: PointerEvent) {
    if (disabled || event.button !== 0 || gesture || !input) return;
    blockedInput = false;
    begin(event.pointerId);
    if (precision && max > min) {
      event.preventDefault();
      const bounds = input.getBoundingClientRect();
      const inset = overlay ? thumbInset(input, bounds) : 0;
      const track = rangePointerTrack(bounds.left, bounds.width, inset);
      const initial = overlay
        ? positionAtRangePress(event.clientX, track, fullRange, value, min, max, step, inset)
        : positionAtPointer(event.clientX, track.left, track.width, min, max, step);
      precisionPointer = capturePrecisionPointer(event, track, initial);
      draft = initial;
      previewPlaced = false;
      if (precision.openOnPress) openPrecision(precisionPointer);
      else schedulePrecisionHold();
    }
    input.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent) {
    const active = precisionPointer;
    if (!active || active.pointerId !== event.pointerId || disabled || !gesture) return;
    active.lastX = event.clientX; active.lastY = event.clientY;
    const wasCancelArmed = cancelArmed;
    cancelArmed = inRegion(event, cancelRegion);
    if (cancelArmed) { clearHold(); return; }
    if (active.mode === "popup") {
      if (!inRegion(event, applyRegion)) moveOnRuler(event, active);
      return;
    }
    if (wasCancelArmed) schedulePrecisionHold();
    const deltaX = event.clientX - active.clientX, deltaY = event.clientY - active.clientY;
    if (active.mode === "pending") {
      if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < precisionMoveThreshold) return;
      if (Math.abs(deltaY) > Math.abs(deltaX)) { cancel(); return; }
      active.mode = "coarse";
    }
    const next = positionAtPointer(event.clientX, active.left, active.width, min, max, step);
    if (Math.max(Math.abs(event.clientX - active.holdX), Math.abs(event.clientY - active.holdY)) >= precisionMoveThreshold) schedulePrecisionHold();
    if (next === displayedValue) return;
    draft = next;
    publish(next);
  }
  function pointerUp(event: PointerEvent) {
    if (gesture?.pointerId === event.pointerId) {
      const active = precisionPointer;
      if (active && inRegion(event, cancelRegion)) { cancel(); releasePointerFocus(event); return; }
      if (active?.mode === "popup" && inRegion(event, applyRegion)) { applyPrecision(); releasePointerFocus(event); return; }
      if (overlay && active?.mode === "popup") moveOnRuler(event, active);
      if (active?.mode === "popup" && (precision?.openOnPress || active.touch) && !active.adjusted) {
        const held = gesture;
        held.pointerId = null;
        held.capture = undefined;
        precisionPointer = null;
        blockedInput = true;
        precisionDetached = true;
        if (input?.hasPointerCapture(event.pointerId)) input.releasePointerCapture(event.pointerId);
        releasePointerFocus(event);
        return;
      }
      if (active && active.mode !== "popup" && !gesture.started && displayedValue !== value) publish(displayedValue);
      finish();
      blockedInput = !!active;
    }
    releasePointerFocus(event);
  }
  function pointerCancel(event: PointerEvent) {
    if (gesture?.pointerId === event.pointerId) cancel();
    releasePointerFocus(event);
  }
  function startDetachedRuler(event: PointerEvent, ruler: Ruler) {
    if (!overlay || !precisionDetached || !gesture || gesture.pointerId !== null || event.button !== 0 || disabled) return;
    event.preventDefault();
    const target = event.currentTarget as HTMLInputElement;
    const range = ruler === "coarse" ? fullRange : fineWindow;
    if (!range) return;
    const bounds = target.getBoundingClientRect();
    const inset = thumbInset(target, bounds), track = rangePointerTrack(bounds.left, bounds.width, inset);
    gesture.pointerId = event.pointerId;
    gesture.capture = target;
    target.setPointerCapture(event.pointerId);
    setRulerValue(positionAtRangePress(event.clientX, track, range, displayedValue, min, max, step, inset), ruler);
    precisionPointer = { ...capturePrecisionPointer(event, track, displayedValue), mode: "popup", ruler };
  }
  function moveDetachedRuler(event: PointerEvent) {
    if (precisionDetached && gesture?.capture === event.currentTarget) pointerMove(event);
  }
  function releaseDetachedRuler(event: PointerEvent) {
    if (gesture?.pointerId === event.pointerId && gesture.capture === event.currentTarget && precisionDetached) {
      if (inRegion(event, cancelRegion)) cancel();
      else { moveDetachedRuler(event); applyPrecision(); }
    }
    releasePointerFocus(event);
  }
  function rulerKeyDown(event: KeyboardEvent) {
    if (!overlay || !precisionDetached || gesture?.pointerId !== null || event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault(); event.stopPropagation();
    applyPrecision();
  }
  async function keyDown(event: KeyboardEvent) {
    if (!disabled && precision && !gesture && max > min && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault(); event.stopPropagation();
      blockedInput = false;
      begin(); draft = value; precisionDetached = true; restorePrecisionFocus = true;
      openPrecision();
      await tick();
      fineRuler?.focus({ preventScroll: true });
      return;
    }
    const direction = event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : event.key === "PageDown" ? -10 : event.key === "PageUp" ? 10 : 0;
    if (disabled || !direction && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault(); event.stopPropagation();
    if (gesture) return;
    blockedInput = false;
    const next = snapPosition(event.key === "Home" ? min : event.key === "End" ? max : value + direction * step, min, max, step);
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

<svelte:window onkeydowncapture={cancelKey} onpointerdowncapture={cancelOutside} onblur={cancel} onresize={cancelPrecision} onscrollcapture={cancelPrecision} />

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
  aria-haspopup={precision ? "dialog" : undefined}
  aria-controls={precisionOpen ? popupId : undefined}
  aria-keyshortcuts={precision ? "Enter Space" : undefined}
  aria-valuetext={draft !== null && precision ? precision.formatValue(draft) : valueText}
  onfocus={() => { if (!gesture) blockedInput = false; }}
  oninput={event => { if (precisionPointer || blockedInput) event.currentTarget.value = String(displayedValue); else publish(event.currentTarget.valueAsNumber); }}
  onchange={() => { if (!precisionPointer && !precisionOpen) finish(); }}
  onkeydown={keyDown}
  onpointerdown={pointerDown}
  onpointermove={pointerMove}
  onpointerup={pointerUp}
  onpointercancel={pointerCancel}
  onlostpointercapture={pointerCancel}
  oncontextmenu={event => { if (precisionPointer) { event.preventDefault(); event.stopPropagation(); } }}
  ondblclick={reset} />
</span>
{#snippet rulerTrack(ruler: Ruler, caption: string, range: PositionWindow)}
  {@const ticks = precision?.rulerUnits === "seconds" ? timeRulerTicks(range) : proportionalTicks}
  {@const marks = precisionMarkPositions(precision?.markers ?? [], range, ruler === "fine")}
  {@const nearest = ruler === "fine" ? closestPrecisionMark(marks, displayedValue) : undefined}
  <div class="position-ruler" class:coarse-ruler={ruler === "coarse"}>
    {#if !overlay}
      <div class="ruler-heading">
        <span>{caption}</span>
        <output class="ruler-value">{precision?.formatValue(displayedValue)}</output>
      </div>
    {/if}
    <div class="ruler-track">
      <div class="ruler-ticks" aria-hidden="true">
        {#each ticks as tick}<span class:major-tick={tick.major} style:left={`${tick.position}%`}></span>{/each}
      </div>
      {#if marks.length}
        <div class="ruler-marks" aria-hidden="true">
          {#each marks as mark (mark.marker.id)}
            <span class="ruler-mark" class:range-mark={mark.from < mark.to} style:left={`${mark.from}%`} style:width={mark.from < mark.to ? `${mark.to - mark.from}%` : undefined} style:--mark-color={mark.marker.color}></span>
          {/each}
        </div>
      {/if}
      <input
        bind:this={() => ruler === "coarse" ? coarseRuler : fineRuler, element => { if (ruler === "coarse") coarseRuler = element; else fineRuler = element; }}
        class="position-slider ruler-slider"
        type="range"
        min={range.min}
        max={range.max}
        {step}
        value={displayedValue}
        aria-label={caption}
        aria-describedby={nearest ? `${popupId}-marker` : undefined}
        aria-valuetext={precision?.formatValue(displayedValue)}
        aria-keyshortcuts={overlay ? "Enter Space" : undefined}
        oninput={event => {
          if (overlay && gesture?.pointerId !== null) event.currentTarget.value = String(displayedValue);
          else setRulerValue(snapPosition(event.currentTarget.valueAsNumber, min, max, step), ruler);
        }}
        onkeydown={rulerKeyDown}
        onpointerdown={event => startDetachedRuler(event, ruler)}
        onpointermove={moveDetachedRuler}
        onpointerup={releaseDetachedRuler}
        onpointercancel={pointerCancel}
        onlostpointercapture={pointerCancel} />
    </div>
    {#if !overlay || ruler === "coarse"}<div class="ruler-endpoints" class:precision-scale={ruler === "fine"}><span>{precision?.formatValue(range.min)}</span><span>{precision?.formatValue(range.max)}</span></div>{/if}
    {#if ruler === "fine" && precision?.markers?.length}
      <div class="ruler-marker-label" id={`${popupId}-marker`}>
        {#if nearest}
          <span class="ruler-marker-time" style:color={nearest.color}>
            {#if nearest.icon}<UiIcon path={nearest.icon} size={12} />{:else}<span class="ruler-marker-dot"></span>{/if}
            {precision.formatValue(nearest.time)}
          </span>
          <span class="ruler-marker-text">{nearest.label}</span>
        {/if}
      </div>
    {/if}
  </div>
{/snippet}
{#snippet cancelAction()}
  <span bind:this={cancelRegion} class="precision-cancel"><UiButton label={cancelCaption} text={cancelCaption} tone={cancelArmed ? "danger" : "default"} onclick={cancel} /></span>
{/snippet}
{#if precision && draft !== null}
  <div use:portal={input} bind:this={previewPanel} id={popupId} class="position-preview" class:precision-panel={precisionOpen} class:overlay-panel={overlay && precisionOpen} class:cancel-armed={cancelArmed} role={precisionOpen ? "dialog" : "presentation"} aria-label={precisionOpen ? precision.label : undefined} data-application-menu={precisionOpen ? "" : undefined} style:left={`${previewLeft}px`} style:top={`${previewTop}px`} style:visibility={previewPlaced ? "visible" : "hidden"}>
    {#if precisionOpen && fineWindow}
      {#if overlay}
        <!-- One header row: Cancel in the middle and the one draft time at the right. -->
        <div class="overlay-head">
          {@render cancelAction()}
          <output class="ruler-value overlay-value">{precision.formatValue(displayedValue)}</output>
        </div>
        {@render rulerTrack("fine", precision.label, fineWindow)}
        {@render rulerTrack("coarse", coarseCaption, fullRange)}
      {:else}
        {@render rulerTrack("coarse", coarseCaption, fullRange)}
        {@render rulerTrack("fine", precision.label, fineWindow)}
        <div class="precision-actions">
          {@render cancelAction()}
          <span bind:this={applyRegion} class="precision-apply"><UiButton label={applyCaption} text={applyCaption} tone="primary" onclick={applyPrecision} /></span>
        </div>
      {/if}
    {:else}
      <output class="preview-value" aria-hidden="true">{precision.formatValue(displayedValue)}</output>
    {/if}
  </div>
{/if}

<style>
  .position-control { display: block; position: relative; width: 100%; min-width: 0; height: 24px; }
  .position-preview { position: fixed; z-index: 120; pointer-events: none; box-sizing: border-box; border-radius: var(--karatala-radius-popup, 6px); background: var(--ui-menu-surface, var(--ui-control-surface, var(--karatala-color-control))); color: var(--ui-menu-text, var(--ui-text, var(--karatala-color-text))); box-shadow: 0 8px 28px rgb(0 0 0 / 45%); font-variant-numeric: tabular-nums; padding: 4px 8px; font-size: 13px; white-space: nowrap; overflow: hidden; }
  .preview-value { display: block; text-align: center; }
  .precision-panel { display: grid; pointer-events: auto; gap: 8px; padding: 10px 12px; white-space: normal; touch-action: none; }
  .position-ruler { display: grid; min-width: 0; gap: 1px; }
  .coarse-ruler { border-bottom: 1px solid color-mix(in srgb, currentColor 13%, transparent); padding-bottom: 6px; }
  .overlay-panel { gap: 4px; padding: 6px 0; background: var(--ui-canvas, var(--ui-menu-surface, var(--ui-control-surface, var(--karatala-color-control)))); color: var(--ui-text, var(--karatala-color-text)); }
  .overlay-panel .position-ruler { margin-left: var(--precision-track-inset, 12px); width: var(--precision-track-width, calc(100% - 24px)); }
  .overlay-panel .coarse-ruler { border-bottom: none; padding-bottom: 0; }
  .overlay-head { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 8px; padding-inline: 12px; }
  .overlay-panel .precision-cancel { grid-column: 2; }
  .overlay-panel .precision-cancel :global(.ui-button) { min-height: 24px; }
  .overlay-value { grid-column: 3; justify-self: end; }
  .ruler-heading, .ruler-endpoints { display: flex; align-items: baseline; justify-content: space-between; gap: 5px; line-height: 1.2; }
  .ruler-heading { min-height: 18px; font-size: 12px; }
  .ruler-value { flex: none; color: var(--ui-accent-text, var(--ui-text, var(--karatala-color-text))); font-size: var(--ui-font-heading, 14px); font-weight: 600; }
  .ruler-endpoints { color: var(--ui-text-muted, var(--karatala-color-muted)); font-size: var(--ui-font-small, 11px); }
  .ruler-track { display: grid; position: relative; min-width: 0; }
  .ruler-ticks { position: absolute; inset: auto 8px 5px; height: 7px; pointer-events: none; color: var(--ui-text-muted, var(--karatala-color-muted)); }
  .ruler-ticks > span { position: absolute; bottom: 0; width: 1px; height: 4px; background: currentColor; opacity: .65; }
  .ruler-ticks > .major-tick { height: 7px; opacity: 1; }
  .overlay-panel .ruler-ticks, .ruler-marks { inset-inline: calc(var(--position-thumb-size) / 2); }
  .ruler-marks { position: absolute; top: 6px; height: 12px; pointer-events: none; }
  .ruler-mark { position: absolute; top: 0; width: 2px; min-width: 2px; height: 12px; transform: translateX(-50%); background: var(--mark-color); }
  .ruler-mark.range-mark { top: 2px; height: 2px; transform: none; }
  .ruler-marker-label { display: flex; align-items: center; gap: 5px; min-width: 0; min-height: 16px; font-size: 11px; }
  .ruler-marker-time { display: inline-flex; align-items: center; gap: 4px; flex: none; }
  .ruler-marker-dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
  .ruler-marker-text { overflow: hidden; min-width: 0; text-overflow: ellipsis; white-space: nowrap; }
  .precision-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .precision-cancel, .precision-apply { display: grid; min-width: 0; }
  .precision-cancel :global(.ui-button), .precision-apply :global(.ui-button) { width: 100%; min-height: 30px; }
  .precision-cancel :global(.ui-button > span), .precision-apply :global(.ui-button > span) { white-space: normal; }
  .position-control, .position-preview { --position-thumb-size: 14px; }
  .position-slider { box-sizing: border-box; width: 100%; min-width: 0; height: 24px; margin: 0; padding: 0; border: none; appearance: none; background: transparent; cursor: pointer; touch-action: pan-y; direction: ltr; }
  .position-slider::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: var(--ui-segment-surface, var(--karatala-color-segment)); }
  .position-slider::-moz-range-track { height: 4px; border-radius: 2px; background: var(--ui-segment-surface, var(--karatala-color-segment)); }
  .position-slider::-webkit-slider-thumb { width: var(--position-thumb-size); height: var(--position-thumb-size); margin-top: -5px; appearance: none; border: none; border-radius: 50%; background: var(--ui-accent-fill, var(--karatala-color-accent)); box-shadow: 0 1px 4px rgb(0 0 0 / 25%); }
  .position-slider::-moz-range-thumb { width: var(--position-thumb-size); height: var(--position-thumb-size); border: none; border-radius: 50%; background: var(--ui-accent-fill, var(--karatala-color-accent)); box-shadow: 0 1px 4px rgb(0 0 0 / 25%); }
  /* The thumb works like a key, the same for Tab focus and ordinary use: on keyboard focus, mouse hover and while it is held it rises 2 px with a 2 px edge in the text color mixed with grey below it. Only the thumb is marked, so there is no focus outline. */
  .position-slider:focus-visible { outline: none; }
  .position-slider::-webkit-slider-thumb { transition: transform 80ms ease-out, box-shadow 80ms ease-out; }
  .position-slider:not(:disabled):is(:focus-visible, :active)::-webkit-slider-thumb, :global(.position-slider:not(:disabled):hover:where([data-ui-hover="true"] *)::-webkit-slider-thumb) { transform: translateY(-2px); box-shadow: 0 2px 0 var(--karatala-color-edge, color-mix(in srgb, currentColor 35%, #808080)); }
  .position-slider:not(:disabled):is(:focus-visible, :active)::-moz-range-thumb, :global(.position-slider:not(:disabled):hover:where([data-ui-hover="true"] *)::-moz-range-thumb) { transform: translateY(-2px); box-shadow: 0 2px 0 var(--karatala-color-edge, color-mix(in srgb, currentColor 35%, #808080)); }
  @media (prefers-reduced-motion: reduce) { .position-slider::-webkit-slider-thumb { transition: none; } }
  .position-slider:disabled { cursor: default; opacity: .5; }
  .position-slider.has-precision { touch-action: none; }
  .ruler-slider { position: relative; height: 34px; padding-bottom: 6px; touch-action: none; }
  .overlay-panel .ruler-slider { height: 30px; padding-bottom: 6px; }
  .overlay-panel .coarse-ruler .ruler-track { padding-bottom: 10px; }
  .overlay-panel .coarse-ruler .ruler-slider { height: 24px; padding-bottom: 0; }
</style>
