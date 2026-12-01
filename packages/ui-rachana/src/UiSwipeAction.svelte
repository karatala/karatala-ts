<script lang="ts">
  import { onDestroy, type Snippet } from "svelte";
  import UiButton from "./UiButton.svelte";
  import { swipeActionDirection, swipeActionProgress, swipeActionThreshold } from "./swipe-action";
  let { label, removeLabel, path, disabled = false, onremove, children }: { label: string; removeLabel: string; path: string; disabled?: boolean; onremove: () => void | Promise<void>; children: Snippet } = $props();
  let host = $state<HTMLDivElement>(), content = $state<HTMLDivElement>();
  let progress = $state(0), revealed = $state(false);
  let pointer: { id: number; x: number; y: number; width: number; dragging: boolean } | null = null;
  let suppressClick = false;
  const armed = $derived(progress >= swipeActionThreshold);
  function reset() { progress = 0; revealed = false; }
  function releaseCapture(pointerId: number) { if (host?.hasPointerCapture(pointerId)) host.releasePointerCapture(pointerId); }
  function cancel() { const active = pointer; pointer = null; reset(); if (active) releaseCapture(active.id); }
  onDestroy(cancel);
  $effect(() => { if (disabled) cancel(); });
  function down(event: PointerEvent) {
    suppressClick = false;
    if (disabled || pointer || event.button !== 0 || !host || event.target instanceof Element && event.target.closest('button,input,textarea,select,a,[contenteditable="true"],[role="slider"]')) return;
    revealed = false;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, width: host.getBoundingClientRect().width, dragging: false };
  }
  function move(event: PointerEvent) {
    const active = pointer;
    if (!active || active.id !== event.pointerId || disabled) return;
    if (!active.dragging) {
      const direction = swipeActionDirection(event.clientX - active.x, event.clientY - active.y);
      if (direction === "pending") return;
      if (direction !== "left") { pointer = null; return; }
      active.dragging = true; host?.setPointerCapture(active.id);
    }
    event.preventDefault();
    progress = swipeActionProgress(active.x, event.clientX, active.width);
  }
  function remove() { if (disabled) return; reset(); return onremove(); }
  function up(event: PointerEvent) {
    const active = pointer;
    if (!active || active.id !== event.pointerId) return;
    const shouldRemove = active.dragging && swipeActionProgress(active.x, event.clientX, active.width) >= swipeActionThreshold;
    pointer = null; suppressClick = active.dragging; reset(); releaseCapture(active.id);
    if (shouldRemove && !disabled) void onremove();
  }
</script>

<svelte:window onblur={cancel} onresize={cancel} />
<!-- svelte-ignore a11y_no_noninteractive_element_interactions (The group only suppresses the click after a drag. Its prepared button owns keyboard activation.) -->
<div bind:this={host} class="swipe-action" class:armed class:dragging={progress > 0} role="group" aria-label={label} data-hold-action onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={event => { if (pointer?.id === event.pointerId) cancel(); }} onlostpointercapture={event => { if (pointer?.id === event.pointerId) cancel(); }} onclickcapture={event => { if (suppressClick) { suppressClick = false; if (event.detail > 0) { event.preventDefault(); event.stopPropagation(); } } }}>
  <div class="swipe-remove"><UiButton label={removeLabel} variant="icon" {path} {disabled} size={40} iconSize={24} filled={false} aria-keyshortcuts="Delete" onclick={remove} onfocus={() => revealed = true} onblur={() => revealed = false} onkeydown={event => { if (event.key === "Escape") { event.preventDefault(); revealed = false; content?.focus({ preventScroll: true }); } else if (event.key === "Delete" && !event.repeat) { event.preventDefault(); void remove(); } }} /></div>
  <div bind:this={content} class="swipe-content" tabindex="-1" style:transform={progress > 0 ? `translateX(-${progress * 100}%)` : revealed ? "translateX(-48px)" : "translateX(0)"}>{@render children()}</div>
</div>

<style>
  .swipe-action { position: relative; min-width: 0; overflow: hidden; border-radius: var(--karatala-radius-control, 5px); touch-action: pan-y; background: var(--ui-danger-fill, #983e49); }
  .swipe-content { display: flow-root; position: relative; min-width: 0; background: var(--ui-surface); transition: transform 140ms ease; }
  .dragging .swipe-content { transition: none; }
  .swipe-remove { position: absolute; inset: 0 0 0 auto; display: flex; align-items: center; justify-content: center; width: 48px; color: var(--ui-text-bright, #fff); --ui-text-muted: currentColor; --ui-control-hover-text: currentColor; --ui-accent: currentColor; opacity: .7; }
  .armed .swipe-remove, .swipe-action:focus-within .swipe-remove { opacity: 1; }
  @media (prefers-reduced-motion: reduce) { .swipe-content { transition: none; } }
</style>
