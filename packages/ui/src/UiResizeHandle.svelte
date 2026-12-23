<script lang="ts">
  import { onDestroy } from "svelte";
  import { hasEscapePriorityOwner } from "./escape-priority.ts";

  let {
    label,
    value,
    minimum,
    maximum,
    increaseDirection = 1,
    orientation = "horizontal",
    shadow = false,
    grip = false,
    fromParentEdge = false,
    unitsPerPixel = 1,
    keyboardStep = 8,
    cancelBehavior = "restore",
    class: className = "",
    onstart,
    onchange,
    oncommit,
    onreset,
  }: {
    label: string;
    value: number;
    minimum: number;
    maximum: number;
    increaseDirection?: 1 | -1;
    orientation?: "horizontal" | "vertical";
    shadow?: boolean;
    /** Shows a short rounded line in the center, like the Rachana sidebar and bottom panel grips. */
    grip?: boolean;
    fromParentEdge?: boolean;
    unitsPerPixel?: number;
    keyboardStep?: number;
    cancelBehavior?: "restore" | "keep";
    class?: string;
    onstart?: () => void;
    onchange: (value: number) => void;
    oncommit?: (value: number) => void;
    onreset?: (event: MouseEvent) => void;
  } = $props();
  let drag = $state.raw<{ pointerId: number; target: HTMLElement; startPosition: number; startValue: number; value: number } | null>(null);
  onDestroy(clearGesture);
  let element = $state<HTMLDivElement>();
  // Window listeners are added from the element, so the handle also works in hosts that bundle Svelte without <svelte:window> support for this file.
  $effect(() => {
    const view = element?.ownerDocument.defaultView;
    if (!view) return;
    view.addEventListener("keydown", cancelKey, true);
    view.addEventListener("blur", cancelInteraction);
    return () => { view.removeEventListener("keydown", cancelKey, true); view.removeEventListener("blur", cancelInteraction); };
  });

  function clearGesture() {
    const gesture = drag;
    drag = null;
    if (gesture?.target.hasPointerCapture(gesture.pointerId)) gesture.target.releasePointerCapture(gesture.pointerId);
    gesture?.target.blur();
  }
  function cancelInteraction() {
    const gesture = drag;
    clearGesture();
    if (gesture && cancelBehavior === "restore") onchange(gesture.startValue);
  }
  function cancelKey(event: KeyboardEvent) {
    if (!drag || event.key !== "Escape" || event.defaultPrevented || hasEscapePriorityOwner(drag.target.ownerDocument)) return;
    event.preventDefault(); cancelInteraction();
  }

  // After a pointer gesture the handle gives up focus, so arrow keys and Space go back to the editor shortcuts.
  function releasePointerFocus(event: PointerEvent) {
    const target = event.currentTarget;
    if (!(target instanceof HTMLElement)) return;
    target.ownerDocument.defaultView?.requestAnimationFrame(() => { if (target.ownerDocument.activeElement === target) target.blur(); });
  }

  function clamp(nextValue: number) {
    return Math.max(minimum, Math.min(maximum, fromParentEdge ? nextValue : Math.round(nextValue)));
  }

  function pointerDown(event: PointerEvent) {
    if (event.button !== 0 || drag) return;
    event.preventDefault();
    const target = event.currentTarget as HTMLElement;
    if (!fromParentEdge) target.focus();
    target.setPointerCapture(event.pointerId);
    drag = { pointerId: event.pointerId, target, startPosition: orientation === "vertical" ? event.clientY : event.clientX, startValue: value, value };
    onstart?.();
  }

  function pointerMove(event: PointerEvent) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const position = orientation === "vertical" ? event.clientY : event.clientX;
    if (fromParentEdge) {
      const bounds = (event.currentTarget as HTMLElement).parentElement!.getBoundingClientRect();
      const start = orientation === "vertical" ? bounds.top : bounds.left;
      const end = orientation === "vertical" ? bounds.bottom : bounds.right;
      drag.value = clamp((increaseDirection === 1 ? position - start : end - position) * unitsPerPixel);
    } else {
      drag.value = clamp(drag.startValue + (position - drag.startPosition) * increaseDirection * unitsPerPixel);
    }
    onchange(drag.value);
  }

  function pointerUp(event: PointerEvent) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const nextValue = drag.value;
    drag = null;
    const target = event.currentTarget as HTMLElement;
    if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId);
    oncommit?.(nextValue);
    releasePointerFocus(event);
  }

  function pointerCancel(event: PointerEvent) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const startValue = drag.startValue;
    drag = null;
    const target = event.currentTarget as HTMLElement;
    if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId);
    if (cancelBehavior === "restore") onchange(startValue);
    releasePointerFocus(event);
  }

  function pointerCaptureLost(event: PointerEvent) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const nextValue = drag.value;
    drag = null;
    oncommit?.(nextValue);
    releasePointerFocus(event);
  }

  function keyDown(event: KeyboardEvent) {
    const decreaseKey = orientation === "vertical" ? "ArrowUp" : "ArrowLeft";
    const increaseKey = orientation === "vertical" ? "ArrowDown" : "ArrowRight";
    if (![decreaseKey, increaseKey, "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    onstart?.();
    const direction = event.key === decreaseKey ? -1 : event.key === increaseKey ? 1 : 0;
    const nextValue = clamp(event.key === "Home" ? minimum : event.key === "End" ? maximum : value + direction * increaseDirection * keyboardStep);
    onchange(nextValue);
    oncommit?.(nextValue);
  }
</script>



<div bind:this={element}
  class={`ui-resize-handle ${className}`}
  class:is-resizing={drag !== null}
  class:is-vertical={orientation === "vertical"}
  class:has-shadow={shadow}
  class:has-grip={grip}
  role="slider"
  tabindex="0"
  aria-label={label}
  aria-orientation={orientation}
  aria-valuemin={minimum}
  aria-valuemax={maximum}
  aria-valuenow={value}
  onpointerdown={pointerDown}
  onpointermove={pointerMove}
  onpointerup={pointerUp}
  onpointercancel={pointerCancel}
  onlostpointercapture={pointerCaptureLost}
  onkeydown={keyDown}
  ondblclick={onreset}>{#if grip}<span class="ui-resize-grip" aria-hidden="true"></span>{/if}</div>

<style>
  /* Base look with zero specificity, so an application stylesheet (for example Rachana legacy.css) can set its own size, cursor and highlight. */
  :where(.ui-resize-handle) { box-sizing: border-box; flex: 0 0 auto; width: 6px; margin: 0; padding: 0; border: none; background: transparent; outline: none; touch-action: none; user-select: none; cursor: ew-resize; }
  :where(.ui-resize-handle.is-vertical) { width: auto; height: 6px; cursor: ns-resize; }
  :where(.ui-resize-handle:not(.has-grip)):is(:hover:where(:global(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *)), :focus-visible, .is-resizing) { background: var(--karatala-color-accent, var(--ui-accent-fill, currentColor)); }
  /* Optional grip: a short rounded line centered on the handle. It is muted at rest, gets lighter (the text color) on hover and keyboard focus like the other grip buttons, takes the primary (accent) color only while resizing, and gets thicker (6 px) while pressed or dragged. */
  .ui-resize-handle.has-grip { display: flex; align-items: center; justify-content: center; overflow: visible; color: var(--ui-text-muted, var(--karatala-color-muted)); }
  .ui-resize-grip { display: block; flex: 0 0 auto; width: 4px; height: 22px; border-radius: 999px; background: currentColor; pointer-events: none; }
  .ui-resize-handle.is-vertical .ui-resize-grip { width: 22px; height: 4px; }
  .ui-resize-handle.has-grip:is(:hover:where(:global(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *)), :focus-visible) { color: var(--ui-text, var(--karatala-color-text)); }
  .ui-resize-handle.has-grip.is-resizing { color: var(--ui-accent-fill, var(--karatala-color-accent)); }
  /* While pressed or dragged the grip gets thicker. */
  .ui-resize-grip { transition: width 80ms ease-out, height 80ms ease-out; }
  .ui-resize-handle.has-grip:is(:active, .is-resizing) .ui-resize-grip { width: 6px; }
  .ui-resize-handle.has-grip.is-vertical:is(:active, .is-resizing) .ui-resize-grip { width: 22px; height: 6px; }
  @media (prefers-reduced-motion: reduce) { .ui-resize-grip { transition: none; } }
</style>
