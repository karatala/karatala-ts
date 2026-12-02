<script lang="ts">
  import { onDestroy, type Snippet } from "svelte";
  import UiButton from "./UiButton.svelte";
  import { swipeActionArmed, swipeActionDirection, swipeActionProgress, swipeActionRevealWidth } from "./swipe-action";
  let { label, removeLabel, path, disabled = false, onremove, children }: { label: string; removeLabel: string; path: string; disabled?: boolean; onremove: () => void | Promise<void>; children: Snippet } = $props();
  let host = $state<HTMLDivElement>(), content = $state<HTMLDivElement>(), removal = $state<HTMLDivElement>();
  let progress = $state(0), revealed = $state(false), focusRevealed = $state(false), dragging = $state(false), armed = $state(false);
  let pointer: { id: number; x: number; y: number; left: number; width: number; revealWidth: number; offset: number } | null = null;
  let suppressClick = false;
  function reset() { dragging = false; armed = false; progress = 0; revealed = false; focusRevealed = false; }
  function releaseCapture(pointerId: number) { if (host?.hasPointerCapture(pointerId)) host.releasePointerCapture(pointerId); }
  function cancel() { const active = pointer; pointer = null; reset(); if (active) releaseCapture(active.id); }
  onDestroy(cancel);
  $effect(() => { if (disabled) cancel(); });
  function down(event: PointerEvent) {
    suppressClick = false;
    if (disabled || pointer || event.button !== 0 || !host || event.target instanceof Element && event.target.closest('button,input,textarea,select,a,[contenteditable="true"],[role="slider"]')) return;
    const bounds = host.getBoundingClientRect();
    const revealWidth = Math.min(bounds.width, removal?.getBoundingClientRect().width ?? 0);
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, left: bounds.left, width: bounds.width, revealWidth, offset: revealed ? revealWidth : 0 };
  }
  function move(event: PointerEvent) {
    const active = pointer;
    if (!active || active.id !== event.pointerId || disabled) return;
    if (!dragging) {
      const direction = swipeActionDirection(event.clientX - active.x, event.clientY - active.y);
      if (direction === "pending") return;
      if (direction !== "left" && !(direction === "right" && active.offset > 0)) { pointer = null; return; }
      dragging = true; host?.setPointerCapture(active.id);
    }
    event.preventDefault();
    progress = swipeActionProgress(active.x + active.offset, event.clientX, active.width);
    armed = swipeActionArmed(active.x, event.clientX, active.left, active.width);
  }
  function remove() { if (disabled) return; reset(); return onremove(); }
  function lostCapture(event: PointerEvent) {
    // Touch starts with implicit capture on a child. Moving capture to the wrapper releases that child first.
    if (event.target === host && pointer?.id === event.pointerId) cancel();
  }
  function up(event: PointerEvent) {
    const active = pointer;
    if (!active || active.id !== event.pointerId) return;
    const shouldRemove = dragging && swipeActionArmed(active.x, event.clientX, active.left, active.width);
    const shouldReveal = dragging && active.revealWidth > 0 && active.offset + active.x - event.clientX >= active.revealWidth / 2;
    pointer = null; suppressClick = dragging; reset(); releaseCapture(active.id);
    if (shouldRemove) void remove();
    else revealed = shouldReveal;
  }
</script>

<svelte:window onblur={cancel} onresize={cancel} />
<!-- svelte-ignore a11y_no_noninteractive_element_interactions (The group only suppresses the click after a drag. Its prepared button owns keyboard activation.) -->
<div bind:this={host} class="swipe-action" class:armed class:dragging class:revealed style:--swipe-reveal-width={`${swipeActionRevealWidth}px`} role="group" aria-label={label} data-hold-action onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={event => { if (pointer?.id === event.pointerId) cancel(); }} onlostpointercapture={lostCapture} onclickcapture={event => { if (suppressClick) { suppressClick = false; if (event.detail > 0) { event.preventDefault(); event.stopPropagation(); } } }}>
  <div bind:this={removal} class="swipe-remove"><UiButton label={removeLabel} variant="icon" {path} {disabled} size={44} iconSize={24} filled={false} aria-keyshortcuts="Delete" onclick={remove} onfocus={() => focusRevealed = true} onblur={() => focusRevealed = false} onkeydown={event => { if (event.key === "Escape") { event.preventDefault(); reset(); content?.focus({ preventScroll: true }); } else if (event.key === "Delete" && !event.repeat) { event.preventDefault(); void remove(); } }} /></div>
  <div bind:this={content} class="swipe-content" tabindex="-1" style:transform={dragging ? `translateX(-${progress * 100}%)` : revealed || focusRevealed ? `translateX(-${swipeActionRevealWidth}px)` : "translateX(0)"}>{@render children()}</div>
</div>

<style>
  .swipe-action { position: relative; min-width: 0; overflow: hidden; border-radius: var(--karatala-radius-control, 5px); touch-action: pan-y; background: var(--ui-danger-fill, #983e49); }
  .swipe-content { display: flow-root; position: relative; min-width: 0; background: var(--ui-surface); transition: transform 140ms ease; }
  .dragging .swipe-content { transition: none; }
  .swipe-remove { position: absolute; inset: 0 0 0 auto; display: flex; align-items: center; justify-content: center; width: min(100%, var(--swipe-reveal-width)); color: var(--ui-text-bright, #fff); --ui-text-muted: currentColor; --ui-control-hover-text: currentColor; --ui-accent: currentColor; opacity: .7; }
  .armed .swipe-remove, .revealed .swipe-remove, .swipe-action:focus-within .swipe-remove { opacity: 1; }
  @media (prefers-reduced-motion: reduce) { .swipe-content { transition: none; } }
</style>
