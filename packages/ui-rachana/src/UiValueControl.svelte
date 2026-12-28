<script lang="ts">
  import { onDestroy, type Snippet } from "svelte";
  import type { ControlColorSection } from "./control-types";
  import { hasEscapePriorityOwner } from "./menu-keyboard";
  import { releasePointerFocus } from "@karatala/karatala-ts/dom-input";
  import { insidePrecisionCancel } from "./position-precision";
  const volumeSections: ControlColorSection[] = [
    { color: "#36c978", from: 0 },
    { color: "#ffd34e", from: 50 },
    { color: "#ff5b57", from: 100.000001 },
  ];
  const panSections: ControlColorSection[] = [
    { color: "#4070ff", from: 0 },
    { color: "#ffff1e", from: 8 },
    { color: "#ff5b57", from: 9 },
  ];
  let {
    label,
    title = label,
    valueText,
    children,
    min = 0,
    max,
    step = 1,
    value,
    resetValue,
    disabled = false,
    dial = false,
    orientation = "horizontal",
    center,
    class: className = "",
    sections,
    onchange,
    oninteraction,
    oncommit,
    ongesturestart,
    ongesturecancel,
    cancelRegion,
    oncancelarmed,
    travel = 116,
  }: {
    label: string;
    title?: string;
    valueText?: string;
    children?: Snippet;
    min?: number;
    max: number;
    step?: number;
    value: number;
    resetValue: number;
    disabled?: boolean;
    dial?: boolean;
    /** The direction of the drag and of the scale: to the right or up increases the value. Movement across it changes nothing. */
    orientation?: "horizontal" | "vertical";
    /** The drag distance in pixels for the full range. Give the drawn track length to make the value follow the pointer exactly. */
    travel?: number;
    center?: number;
    class?: string;
    sections?: readonly ControlColorSection[];
    onchange: (value: number) => void;
    oninteraction?: () => void;
    oncommit?: (value: number) => void;
    ongesturestart?: (value: number) => void;
    ongesturecancel?: () => void;
    /** Releasing the pointer over this element cancels the drag and restores the start value. */
    cancelRegion?: HTMLElement | null;
    oncancelarmed?: (armed: boolean) => void;
  } = $props();
  let cancelArmed = false;
  function inCancel(event: PointerEvent) { return !!cancelRegion && insidePrecisionCancel(event.clientX, event.clientY, cancelRegion.getBoundingClientRect()); }
  function armCancel(armed: boolean) { if (cancelArmed === armed) return; cancelArmed = armed; oncancelarmed?.(armed); }
  let dragging = $state(false);
  let session: { pointerId: number; target: HTMLElement; startX: number; startY: number; startValue: number; moved: boolean; engaged: boolean; threshold: number } | null = null;
  let gesture: { current: number } | null = null;
  let lastTap = 0;
  onDestroy(cancelInteraction);
  $effect(() => { if (disabled) cancelInteraction(); });
  const activeSections = $derived(sections ?? (dial ? panSections : volumeSections));
  const ratio = $derived(max === min ? 0 : (value - min) / (max - min));
  const centerRatio = $derived(center === undefined || max === min ? 0 : clamp((center - min) / (max - min), 0, 1));
  const centered = $derived(center !== undefined && value === center);
  const color = $derived(centered ? "#ffff1e" : colorAt(value, activeSections));
  const valueAngle = $derived(ratio * 270);
  const centerAngle = $derived(centerRatio * 270);
  const fillStartAngle = $derived(centered ? centerAngle : center === undefined ? 0 : Math.min(valueAngle, centerAngle));
  const fillEndAngle = $derived(centered ? centerAngle : center === undefined ? valueAngle : Math.max(valueAngle, centerAngle));
  const controlStyle = $derived(
    `--control-center:${centerRatio * 100}%;--control-color:${color};--control-ratio:${ratio * 100}%;--control-sections:${sectionGradient(activeSections, min, max)};--control-fill-start:${fillStartAngle}deg;--control-fill-end:${fillEndAngle}deg`,
  );
  function clamp(nextValue: number, minimum: number, maximum: number) {
    return Math.max(minimum, Math.min(maximum, nextValue));
  }
  function colorAt(nextValue: number, colorSections: readonly ControlColorSection[]) {
    return [...colorSections].reverse().find((section) => nextValue >= section.from)?.color ?? colorSections[0]?.color ?? "#ffffff";
  }
  function sectionGradient(colorSections: readonly ControlColorSection[], minimum: number, maximum: number) {
    const span = maximum - minimum || 1;
    const ordered = [...colorSections].sort((first, second) => first.from - second.from);
    const stops = ordered.flatMap((section, idx) => {
      const start = clamp(((section.from - minimum) / span) * 100, 0, 100);
      const end = idx + 1 < ordered.length ? clamp(((ordered[idx + 1].from - minimum) / span) * 100, 0, 100) : 100;
      return [`${section.color} ${start}%`, `${section.color} ${end}%`];
    });
    return `linear-gradient(to right, ${stops.join(", ")})`;
  }
  function change(nextValue: number, force = false) {
    if (disabled) return;
    const next = clamp(Number((min + Math.round((nextValue - min) / step) * step).toPrecision(15)), min, max);
    if (!gesture) {
      if (!force && (oncommit || ongesturestart || ongesturecancel) && next === value) return;
      gesture = { current: next };
      ongesturestart?.(session?.startValue ?? value);
    } else gesture.current = next;
    onchange(next);
  }
  function finishGesture() {
    const active = gesture;
    gesture = null;
    if (active) oncommit?.(active.current);
  }
  function reset() {
    if (disabled) return;
    change(resetValue, true); finishGesture();
  }
  function pointerDown(event: PointerEvent) {
    if (disabled || event.button !== 0 || session) return;
    event.preventDefault();
    oninteraction?.();
    const target = event.currentTarget as HTMLElement;
    target.focus();
    target.setPointerCapture(event.pointerId);
    session = { pointerId: event.pointerId, target, startX: event.clientX, startY: event.clientY, startValue: value, moved: false, engaged: false, threshold: event.pointerType === "touch" ? 10 : 4 };
    dragging = true;
  }
  function pointerMove(event: PointerEvent) {
    if (!session || session.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - session.startX;
    const deltaY = event.clientY - session.startY;
    if (!session.moved && Math.hypot(deltaX, deltaY) <= session.threshold) return;
    session.moved = true;
    armCancel(inCancel(event));
    if (cancelArmed) return;
    const pixels = orientation === "vertical" ? -deltaY : deltaX;
    if (!session.engaged && Math.abs(pixels) <= session.threshold) return;
    session.engaged = true;
    change(session.startValue + (pixels / Math.max(1, travel)) * (max - min));
  }
  function release(event: PointerEvent) {
    if (!session || session.pointerId !== event.pointerId) return;
    session = null;
    dragging = false;
    const target = event.currentTarget as HTMLElement;
    if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId);
  }
  function cancelInteraction() {
    const pointer = session, active = gesture;
    session = null;
    gesture = null;
    dragging = false;
    lastTap = 0;
    armCancel(false);
    if (pointer?.target.hasPointerCapture(pointer.pointerId)) pointer.target.releasePointerCapture(pointer.pointerId);
    pointer?.target.blur();
    if (active) ongesturecancel?.();
  }
  function pointerCancel(event: PointerEvent) { if (session?.pointerId === event.pointerId) cancelInteraction(); }
  function cancelKey(event: KeyboardEvent) {
    if (!session || event.key !== "Escape" || event.defaultPrevented || hasEscapePriorityOwner(session.target.ownerDocument)) return;
    event.preventDefault(); cancelInteraction();
  }
  function pointerUp(event: PointerEvent) {
    if (!session || session.pointerId !== event.pointerId) return;
    if (inCancel(event)) {
      const startValue = session.startValue, active = gesture;
      gesture = null;
      release(event);
      armCancel(false);
      if (active) { onchange(startValue); ongesturecancel?.(); }
      releasePointerFocus(event);
      return;
    }
    if (!session.moved && event.pointerType !== "mouse") {
      const now = Date.now();
      if (now - lastTap < 350) {
        change(resetValue);
        lastTap = 0;
      } else lastTap = now;
    } else lastTap = 0;
    release(event);
    finishGesture();
    releasePointerFocus(event);
  }
  function keyDown(event: KeyboardEvent) {
    const direction = event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : 0;
    if (disabled || !direction && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    event.stopPropagation();
    oninteraction?.();
    if (session) return;
    change(event.key === "Home" ? min : event.key === "End" ? max : value + direction * step);
    finishGesture();
  }
</script>

<svelte:window onkeydowncapture={cancelKey} onblur={cancelInteraction} />

{#if dial}
  <div class={`ui-dial track-dial ${className}`} class:is-disabled={disabled} class:is-dragging={dragging}>
    <button
      type="button"
      role="slider"
      class="ui-dial-button track-dial-button"
      class:is-centered={centered}
      {disabled}
      aria-label={label}
      aria-orientation={orientation}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={valueText}
      {title}
      style={controlStyle}
      onpointerdown={pointerDown}
      onpointermove={pointerMove}
      onpointerup={pointerUp}
      onpointercancel={pointerCancel}
      onlostpointercapture={pointerCancel}
      onkeydown={keyDown}
      ondblclick={reset}
      oncontextmenu={(event) => event.preventDefault()}>
      <span class="ui-dial-ring track-dial-ring" aria-hidden="true"></span>
    </button>
    {#if dragging}
      <div class="ui-dial-editor track-dial-editor" class:is-vertical={orientation === "vertical"} aria-hidden="true">
        <div class="ui-slider mixer-slider track-dial-slider" class:is-vertical={orientation === "vertical"} class:is-bipolar={center !== undefined} class:is-centered={centered} style={controlStyle}>
          <span class="ui-slider-track mixer-slider-track"><span class="ui-slider-fill mixer-slider-fill"></span></span>
        </div>
      </div>
    {/if}
  </div>
{:else}
  <div
    role="slider"
    tabindex={disabled ? -1 : 0}
    class={`ui-slider mixer-slider ${className}`}
    class:is-disabled={disabled}
    class:is-dragging={dragging}
    class:is-vertical={orientation === "vertical"}
    aria-label={label}
    aria-orientation={orientation}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuenow={value}
    aria-valuetext={valueText}
    {title}
    style={controlStyle}
    onpointerdown={pointerDown}
    onpointermove={pointerMove}
    onpointerup={pointerUp}
    onpointercancel={pointerCancel}
    onlostpointercapture={pointerCancel}
    onkeydown={keyDown}
    ondblclick={reset}
    oncontextmenu={(event) => event.preventDefault()}
  >
    {@render children?.()}
    <span class="ui-slider-track mixer-slider-track"><span class="ui-slider-fill mixer-slider-fill"></span></span>
  </div>
{/if}

<style>
  /* The held scale of a vertical dial stands over the dial instead of lying across it. */
  .ui-dial-editor.track-dial-editor.is-vertical { top: 50%; width: 22px; height: 116px; transform: translate(-50%, -50%); }
  .ui-dial-editor.is-vertical > .ui-slider.mixer-slider.track-dial-slider { min-width: 0; }
  .ui-dial-editor.is-vertical > .ui-slider.mixer-slider.track-dial-slider .mixer-slider-track { width: 18px; height: 100%; }
  .ui-dial-editor.is-vertical > .ui-slider.is-centered .mixer-slider-track::after { top: auto; bottom: var(--control-center); left: 0; width: 100%; height: 2px; }
</style>
