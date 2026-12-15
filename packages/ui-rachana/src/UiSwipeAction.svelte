<script module lang="ts">
  export type SwipeAction = {
    label: string;
    path: string;
    run: () => unknown;
    tone?: "default" | "primary" | "danger";
    disabled?: boolean;
    fullSwipe?: boolean;
  };
</script>

<script lang="ts">
  import { onDestroy, type Snippet } from "svelte";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import { swipeActionArmed, swipeActionDirection, swipeActionRevealWidth, type SwipeSide } from "./swipe-action";

  let { label, leftActions, rightActions = [], removeLabel, path, disabled = false, onremove, children }: {
    label: string;
    leftActions?: readonly SwipeAction[];
    rightActions?: readonly SwipeAction[];
    removeLabel?: string;
    path?: string;
    disabled?: boolean;
    onremove?: () => unknown;
    children: Snippet;
  } = $props();

  const sides: SwipeSide[] = ["left", "right"];
  const actions: Record<SwipeSide, readonly SwipeAction[]> = $derived({
    left: leftActions ?? (onremove && path && removeLabel ? [{ label: removeLabel, path, run: onremove, tone: "danger" }] : []),
    right: rightActions,
  });
  let host = $state<HTMLDivElement>(), content = $state<HTMLDivElement>();
  let revealed = $state<SwipeSide | null>(null), focused = $state<SwipeSide | null>(null);
  let dragging = $state<SwipeSide | null>(null), progress = $state(0), armed = $state(false);
  let pointer: { id: number; x: number; y: number; left: number; width: number; startSide: SwipeSide | null; offset: number; buttonWidth: number; primaryLabel?: string } | null = null;
  let suppressClick = false;
  const visible = $derived(dragging ?? focused ?? revealed);
  const directionSign = (side: SwipeSide) => side === "right" ? 1 : -1;
  const transform = $derived.by(() => {
    if (dragging) return `translateX(${progress * 100}%)`;
    if (!visible || !actions[visible].length) return "translateX(0)";
    const width = Math.min(host?.clientWidth || Infinity, actions[visible].length * swipeActionRevealWidth);
    return `translateX(${directionSign(visible) * width}px)`;
  });

  function reset() { dragging = null; armed = false; progress = 0; revealed = null; focused = null; }
  function releaseCapture(id: number) { if (host?.hasPointerCapture(id)) host.releasePointerCapture(id); }
  function cancel() {
    const active = pointer;
    pointer = null;
    reset();
    if (active) releaseCapture(active.id);
  }
  onDestroy(cancel);
  $effect(() => { if (disabled) cancel(); });

  function down(event: PointerEvent) {
    suppressClick = false;
    if (disabled || pointer || event.button !== 0 || !host || !actions.left.length && !actions.right.length) return;
    if (event.target instanceof Element && event.target.closest('button,input,textarea,select,a,[contenteditable="true"],[role="slider"]')) return;
    const { left, width } = host.getBoundingClientRect();
    if (width > 0) pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, left, width, startSide: visible, offset: 0, buttonWidth: 0 };
  }
  function move(event: PointerEvent) {
    const active = pointer;
    if (!active || active.id !== event.pointerId || disabled) return;
    const dx = event.clientX - active.x;
    if (!dragging) {
      const intent = swipeActionDirection(dx, event.clientY - active.y);
      if (intent === "pending") return;
      const side = active.startSide ?? intent;
      if (intent === "vertical" || side === "vertical" || !actions[side].length) { pointer = null; return; }
      const shelfWidth = Math.min(active.width, host?.querySelector(`.swipe-${side}`)?.getBoundingClientRect().width || 0);
      active.buttonWidth = shelfWidth / actions[side].length;
      active.offset = active.startSide === side ? shelfWidth : 0;
      active.primaryLabel = actions[side][0].label;
      dragging = side;
      host?.setPointerCapture(active.id);
    }
    const sign = directionSign(dragging);
    event.preventDefault();
    progress = sign * Math.max(0, Math.min(1, (active.offset + sign * dx) / active.width));
    armed = canActivate(dragging, event.clientX);
  }
  function canActivate(side: SwipeSide, x: number) {
    const first = actions[side][0];
    return !!pointer && !!first && !first.disabled && first.fullSwipe !== false && first.label === pointer.primaryLabel
      && swipeActionArmed(pointer.x, x, pointer.left, pointer.width, side);
  }
  function invoke(action: SwipeAction) {
    if (disabled || action.disabled) return;
    reset();
    void action.run();
  }
  function lostCapture(event: PointerEvent) {
    // Implicit capture moves from the original child to the wrapper when dragging starts.
    if (event.target === host && pointer?.id === event.pointerId) cancel();
  }
  function up(event: PointerEvent) {
    const active = pointer;
    if (!active || active.id !== event.pointerId) return;
    const side = dragging;
    const primary = side && canActivate(side, event.clientX) ? actions[side][0] : null;
    const distance = side ? active.offset + directionSign(side) * (event.clientX - active.x) : 0;
    const reveal = side && active.buttonWidth > 0 && distance >= (active.startSide ? active.offset - active.buttonWidth / 2 : active.buttonWidth / 2);
    pointer = null;
    suppressClick = !!side;
    reset();
    releaseCapture(active.id);
    if (primary) invoke(primary);
    else if (reveal) revealed = side;
  }
  function keydown(event: KeyboardEvent, action: SwipeAction, legacyRemove: boolean) {
    if (event.key === "Escape") {
      event.preventDefault();
      reset();
      content?.focus({ preventScroll: true });
    } else if (legacyRemove && event.key === "Delete" && !event.repeat) {
      event.preventDefault();
      invoke(action);
    }
  }
  function clickCapture(event: MouseEvent) {
    if (!suppressClick) return;
    suppressClick = false;
    if (event.detail > 0) { event.preventDefault(); event.stopPropagation(); }
  }
</script>

<svelte:window onblur={cancel} onresize={cancel} />
<!-- svelte-ignore a11y_no_noninteractive_element_interactions (The group tracks swipes. Each action is a keyboard-accessible button.) -->
<div bind:this={host} class="swipe-action" class:armed class:dragging={!!dragging} class:revealed={!!revealed}
  data-tone={visible ? actions[visible][0]?.tone ?? "default" : undefined} role="group" aria-label={label} data-hold-action
  onpointerdown={down} onpointermove={move} onpointerup={up}
  onpointercancel={event => { if (pointer?.id === event.pointerId) cancel(); }} onlostpointercapture={lostCapture} onclickcapture={clickCapture}>
  {#each sides as side}
    {#if actions[side].length}
      <div class="swipe-shelf swipe-{side}" class:swipe-remove={side === "left"} class:active={visible === side}
        style:--swipe-shelf-width={`${actions[side].length * swipeActionRevealWidth}px`}>
        {#each actions[side] as action}
          {@const legacyRemove = side === "left" && !leftActions}
          <div class="swipe-slot" data-tone={action.tone ?? "default"}>
            <UiButton label={action.label} variant="icon" path={action.path} disabled={disabled || action.disabled} size={44} iconSize={24} filled={false}
              aria-keyshortcuts={legacyRemove ? "Delete" : undefined}
              onclick={() => invoke(action)} onfocus={() => focused = side} onblur={() => focused = null}
              onkeydown={event => keydown(event, action, legacyRemove)} />
          </div>
        {/each}
      </div>
    {/if}
  {/each}
  <div bind:this={content} class="swipe-content" tabindex="-1" style:transform={transform}>{@render children()}</div>
</div>

<style>
  .swipe-action { position: relative; min-width: 0; overflow: hidden; border-radius: var(--karatala-radius-control, 5px); touch-action: pan-y; isolation: isolate; }
  [data-tone="default"] { background: var(--ui-control-bg, var(--ui-surface, var(--karatala-color-background))); }
  [data-tone="primary"] { background: var(--ui-accent, var(--karatala-color-focus)); }
  [data-tone="danger"] { background: var(--ui-danger-fill, #983e49); }
  .swipe-content { display: flow-root; position: relative; z-index: 2; min-width: 0; background: var(--ui-surface, var(--karatala-color-background)); transition: transform 140ms ease; }
  .dragging .swipe-content { transition: none; }
  .swipe-shelf { position: absolute; inset-block: 0; display: flex; width: min(100%, var(--swipe-shelf-width)); }
  .swipe-left { right: 0; flex-direction: row-reverse; }
  .swipe-right { left: 0; }
  .swipe-shelf.active { z-index: 1; }
  .swipe-slot { display: grid; flex: 1 1 0; min-width: 0; place-items: center; overflow: hidden; color: var(--ui-text-bright, #fff); --ui-text-muted: currentColor; --karatala-color-muted: currentColor; --ui-control-hover-text: currentColor; }
  .swipe-slot[data-tone="primary"] { color: var(--ui-on-accent, #17151a); }
  .armed .swipe-shelf.active .swipe-slot:first-child { outline: 2px solid currentColor; outline-offset: -2px; }
  @media (prefers-reduced-motion: reduce) { .swipe-content { transition: none; } }
</style>
