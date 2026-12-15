<script module lang="ts">
  /** One menu row. A plain action runs on click; heading and separator are not focusable; children opens a submenu (KoMandir UiContextSubmenu). */
  export type ContextMenuCommand = { label: string; path?: string; disabled?: boolean; danger?: boolean; run: () => void };
  export type ContextMenuAction = ContextMenuCommand | { heading: string } | { separator: true } | { label: string; path?: string; disabled?: boolean; children: ContextMenuAction[] };
</script>

<script lang="ts">
  import { onDestroy, type Snippet } from "svelte";
  import UiContextMenu from "@karatala/ui/UiContextMenu.svelte";
  import UiContextSubmenu from "@karatala/ui/UiContextSubmenu.svelte";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiIcon from "@karatala/ui/UiIcon.svelte";

  // Rachana gestures (right click, touch or mouse hold, the context key, openFromTrigger) open the shared KoMandir UiContextMenu. It owns placement, keyboard navigation, typeahead, submenus, outside dismissal and focus return.
  let { children, label, onopen, onselect, actionsFor, holdOnMouse = false, holdOnControls = true, class: className = "shell-menu" }: { children: Snippet; label: string; holdOnMouse?: boolean; holdOnControls?: boolean; onopen?: () => void; onselect?: () => void; actionsFor?: (target: Element, clientX?: number) => ContextMenuAction[]; class?: string } = $props();
  let actions = $state.raw<ContextMenuAction[]>([]);
  let open = $state(false);
  let left = $state(0);
  let top = $state(0);
  let origin: HTMLElement | null = null;
  let triggerAnchor = $state<HTMLElement | null>(null);
  let keyboardOpened = false;
  let hold: { pointerId: number; startX: number; startY: number; timer: ReturnType<typeof setTimeout> } | null = null;
  let suppressRelease = false;

  function clearHold() { if (hold) clearTimeout(hold.timer); hold = null; }
  function close() { clearHold(); open = false; triggerAnchor = null; }
  function show(target: Element, clientX: number, clientY: number, keyboard = false) {
    const next = actionsFor?.(target, keyboard ? undefined : clientX) ?? (onselect ? [{ label, run: onselect }] : []);
    if (!next.length) return false;
    clearHold();
    triggerAnchor = null;
    origin = target.closest("button") ?? target.querySelector("button") ?? (target instanceof HTMLElement ? target : null);
    keyboardOpened = keyboard;
    onopen?.();
    actions = next;
    left = clientX;
    top = clientY;
    open = true;
    return true;
  }

  export function openFromTrigger(trigger: HTMLElement, keyboard: boolean) {
    if (open && triggerAnchor === trigger) { close(); if (keyboard) origin?.focus({ preventScroll: true }); return true; }
    const bounds = trigger.getBoundingClientRect();
    if (!show(trigger, bounds.left, bounds.bottom, keyboard)) return false;
    triggerAnchor = trigger;
    return true;
  }

  function context(event: MouseEvent) {
    if (!holdOnControls && event.defaultPrevented) return;
    if (event.target instanceof Element && show(event.target, event.clientX, event.clientY)) {
      event.preventDefault(); event.stopPropagation();
    }
  }
  function down(event: PointerEvent) {
    clearHold(); suppressRelease = false;
    if (event.button !== 0 || event.pointerType === "mouse" && !holdOnMouse || !(event.target instanceof Element) || holdOnMouse && event.target.closest("input, select, textarea, [role=slider], [data-hold-action]")) return;
    const target = event.target;
    if (!holdOnControls && target.closest("button, [role=button], [role=tab], [role=checkbox], [role=switch], input, select, textarea")) return;
    hold = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, timer: setTimeout(() => {
      suppressRelease = show(target, event.clientX, event.clientY);
    }, 550) };
  }
  function move(event: PointerEvent) { if (hold?.pointerId === event.pointerId && Math.hypot(event.clientX - hold.startX, event.clientY - hold.startY) >= (event.pointerType === "mouse" ? 4 : 10)) clearHold(); }
  function release(event: PointerEvent) { clearHold(); if (suppressRelease) { event.preventDefault(); event.stopPropagation(); } }
  function click(event: MouseEvent) { if (suppressRelease) { event.preventDefault(); event.stopPropagation(); suppressRelease = false; } }
  function triggerKey(event: KeyboardEvent) {
    if (event.key !== "UiContextMenu" && !(event.shiftKey && event.key === "F10") || !(event.target instanceof HTMLElement)) return;
    if (openFromTrigger(event.target, true)) { event.preventDefault(); event.stopPropagation(); }
  }
  function run(action: ContextMenuCommand) { close(); if (keyboardOpened) origin?.focus({ preventScroll: true }); action.run(); }
  onDestroy(clearHold);
</script>

<svelte:window onpointermovecapture={move} onpointerupcapture={clearHold} onpointercancelcapture={clearHold} onblur={() => close()} />
<div style="display:contents" role="presentation" data-hold-context={holdOnControls && (!actionsFor || holdOnMouse) ? "" : undefined} oncontextmenu={context} onpointerdowncapture={down} onpointerupcapture={release} onpointercancelcapture={release} onclickcapture={click} onkeydown={triggerKey}>
  {@render children()}
</div>

{#snippet row(action: ContextMenuAction)}
  {#if "heading" in action}
    <div class="ui-context-heading" role="presentation">{action.heading}</div>
  {:else if "separator" in action}
    <div class="ui-context-separator" role="separator"></div>
  {:else if "children" in action}
    <UiContextSubmenu label={action.label} disabled={action.disabled}>
      {#snippet caption()}{#if action.path}<UiIcon path={action.path} size={16} />{/if}<span class="ui-menu-caption" data-tooltip-text>{action.label}</span>{/snippet}
      {#each action.children as child, idx (idx)}{@render row(child)}{/each}
    </UiContextSubmenu>
  {:else}
    <UiButton role="menuitem" class={action.danger ? "ui-context-danger" : ""} disabled={action.disabled} onclick={() => run(action)}>
      {#if action.path}<UiIcon path={action.path} size={16} />{/if}<span class="ui-menu-caption">{action.label}</span>
    </UiButton>
  {/if}
{/snippet}

{#if open}
  <UiContextMenu {label} class={className} {left} {top} trigger={triggerAnchor} anchor={triggerAnchor} onClose={close} onFocusReturn={() => { if (keyboardOpened) origin?.focus({ preventScroll: true }); }}>
    {#snippet children()}{#each actions as action, idx (idx)}{@render row(action)}{/each}{/snippet}
  </UiContextMenu>
{/if}
