<script lang="ts" module>
  /** Why the popup asks to close: Escape, the header close cross, a press outside or the window losing focus. */
  export type MiniPopupCloseReason = "escape" | "button" | "outside" | "blur";
</script>

<script lang="ts">
  import { onMount, tick, type Snippet } from "svelte";
  import Portal from "./internal/Portal.svelte";
  import { popupContains } from "./portal.ts";
  import Popover from "./internal/Popover.svelte";
  import ButtonBody from "./UiButton.svelte";
  import UiWindowIcon from "./UiWindowIcon.svelte";
  import { useKomandirUiHost } from "./host";
  import { dragPopup } from "./internal/popup-drag.ts";
  import { focusMenuItem } from "./menu-keyboard.ts";
  import { hasEscapePriorityOwner } from "./escape-priority.ts";
  const { message } = useKomandirUiHost();

  // One anchored popup for KoMandir and Rachana (UiMiniPopup wraps it). The caller mounts it while it is open.
  let { id, title, trigger, anchorPoint, side = "bottom", align = "start", sideOffset = 6, viewportPadding = 12, width, pending = false, draggable = false, showHeader = true, initialFocus, portalTarget = "body", translate, class: className = "", headerActions, children, onClose, onFocusReturn, ...dataAttributes }: {
    /** Element id of the popup; a generated id by default. */
    id?: string;
    /** Names the dialog; the header shows it when showHeader is true. */
    title: string;
    /** The element the popup is placed next to. It also receives the pointer press that toggles the popup, so that press is not an outside press. */
    trigger: HTMLElement | null;
    /** A point in viewport pixels to place the popup at instead of the trigger box (for example a context click). */
    anchorPoint?: { x: number; y: number };
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
    /** Gap between the anchor and the popup in px. */
    sideOffset?: number;
    /** Free space kept to the window edges in px. */
    viewportPadding?: number;
    /** Popup width in px; without it the stylesheet width (320 px) applies. */
    width?: number;
    pending?: boolean;
    draggable?: boolean;
    showHeader?: boolean;
    initialFocus?: string;
    /** CSS selector of the element that holds the popup, the document body by default. */
    portalTarget?: string;
    /** Translation for the header texts; the KoMandir host message by default. */
    translate?: (text: string) => string;
    class?: string;
    /** Header buttons before the close cross, for example one Help button. */
    headerActions?: Snippet;
    children: Snippet;
    /** Return false to keep the popup open. */
    onClose(reason: MiniPopupCloseReason): boolean | void;
    onFocusReturn(): void;
    [key: `data-${string}`]: string | undefined;
  } = $props();
  const text = (value: string) => translate?.(value) ?? message(value);
  const generatedId = $props.id();
  // svelte-ignore state_referenced_locally
  const popupId = id ?? generatedId;
  const actionSelector = 'button:not(:disabled, [tabindex="-1"], [role="slider"], [role="combobox"], [aria-haspopup="listbox"])';
  let left = $state(0);
  let top = $state(0);
  let placed = $state(false);
  /** The width of a popup with a text field that opens at the top of a narrow screen, else null. */
  let topWidth = $state<number | null>(null);
  let restoreFocus = true;
  /** Opt-in of the application (data-ui-field-popups-top on the root element): on a narrow screen a popup with a text field opens at the top, under the safe area, in the full width, so the keyboard never covers it. */
  const fieldSelector = "input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=color], [type=file], :disabled, [readonly]), textarea:not(:disabled, [readonly]), [contenteditable=\"true\"], [contenteditable=\"\"]";
  const narrowWidth = 600;

  function close(reason: MiniPopupCloseReason): boolean { return !pending && onClose(reason) !== false; }
  function escape(): boolean | void {
    // A shortcut recorder, a pinned tooltip or a Rachana popup opened from this one owns Escape first.
    if (pending || hasEscapePriorityOwner(document) || document.querySelector(`[data-ui-popup-owner="${popupId}"]`)) return false;
    close("escape");
  }
  function keyDown(event: KeyboardEvent) {
    const root = event.currentTarget as HTMLElement;
    if (event.target instanceof HTMLElement && event.target.matches(actionSelector) && event.target.closest("[data-application-menu]") === root) focusMenuItem(event, root, actionSelector);
  }
  onMount(() => {
    let removed = false;
    let dispose: (() => void) | undefined;
    void tick().then(() => { if (!removed) dispose = attachPopup(); });
    return () => { removed = true; dispose?.(); };
  });
  function attachPopup(): () => void {
    const root = document.getElementById(popupId)!;
    const place = () => {
      if (!trigger?.isConnected) { close("outside"); return; }
      const scale = Number.parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
      const viewport = window.visualViewport;
      const leftEdge = (viewport?.offsetLeft ?? 0) + viewportPadding;
      const topEdge = (viewport?.offsetTop ?? 0) + viewportPadding;
      const rightEdge = leftEdge + (viewport?.width ?? innerWidth) - viewportPadding * 2;
      const bottomEdge = topEdge + (viewport?.height ?? innerHeight) - viewportPadding * 2;
      root.style.maxWidth = `${Math.max(0, rightEdge - leftEdge) / scale}px`;
      root.style.maxHeight = `${Math.max(0, bottomEdge - topEdge) / scale}px`;
      // A popup with a text field on a narrow screen of an application that asks for it: at the top, in the full width, as high as its content and not higher than the room above the keyboard; it scrolls inside.
      const visibleWidth = Math.max(0, rightEdge - leftEdge) / scale;
      if (document.documentElement.hasAttribute("data-ui-field-popups-top") && visibleWidth + viewportPadding * 2 / scale < narrowWidth && root.querySelector(fieldSelector)) {
        // The application gives the safe area in --ui-safe-top; a hidden probe measures it, because the value can be a calc() of env().
        const probe = document.createElement("div");
        probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;width:0;height:var(--ui-safe-top, 0px)";
        document.body.append(probe);
        const safeTop = probe.getBoundingClientRect().height / scale;
        probe.remove();
        topWidth = visibleWidth; left = leftEdge / scale; top = topEdge / scale + safeTop;
        root.style.maxHeight = `${Math.max(0, (bottomEdge - topEdge) / scale - safeTop)}px`;
        placed = true;
        return;
      }
      topWidth = null;
      const anchor = anchorPoint ? { left: anchorPoint.x, right: anchorPoint.x, top: anchorPoint.y, bottom: anchorPoint.y } : trigger.getBoundingClientRect();
      const bounds = root.getBoundingClientRect();
      const gap = sideOffset * scale;
      const vertical = side === "top" || side === "bottom";
      // The popup goes to the other side only when its own side has too little room and the other side has more.
      const preferredSpace = side === "top" ? anchor.top - topEdge : side === "bottom" ? bottomEdge - anchor.bottom : side === "left" ? anchor.left - leftEdge : rightEdge - anchor.right;
      const oppositeSpace = side === "top" ? bottomEdge - anchor.bottom : side === "bottom" ? anchor.top - topEdge : side === "left" ? rightEdge - anchor.right : anchor.left - leftEdge;
      const flip = preferredSpace < (vertical ? bounds.height : bounds.width) + gap && oppositeSpace > preferredSpace;
      const before = (side === "top" || side === "left") !== flip;
      const crossLeft = align === "start" ? anchor.left : align === "end" ? anchor.right - bounds.width : (anchor.left + anchor.right - bounds.width) / 2;
      const crossTop = align === "start" ? anchor.top : align === "end" ? anchor.bottom - bounds.height : (anchor.top + anchor.bottom - bounds.height) / 2;
      const desiredLeft = vertical ? crossLeft : before ? anchor.left - bounds.width - gap : anchor.right + gap;
      const desiredTop = vertical ? before ? anchor.top - bounds.height - gap : anchor.bottom + gap : crossTop;
      left = Math.max(leftEdge, Math.min(desiredLeft, rightEdge - bounds.width)) / scale;
      top = Math.max(topEdge, Math.min(desiredTop, bottomEdge - bounds.height)) / scale;
      placed = true;
    };
    const observer = new ResizeObserver(place);
    observer.observe(root);
    if (trigger) observer.observe(trigger);
    const frame = requestAnimationFrame(async () => {
      place();
      await tick();
      const active = document.activeElement;
      if (!root.isConnected || active !== trigger && active !== document.body) return;
      // On every opening the first enabled field takes focus and its text is selected. Without a field, a keyboard opening (focus still on the trigger) focuses the first action; a pointer opening focuses the popup.
      const field = (initialFocus ? root.querySelector<HTMLElement>(initialFocus) : null) ?? root.querySelector<HTMLElement>("input:not(:disabled):not([readonly]), select:not(:disabled), textarea:not(:disabled)");
      const action = field || active !== trigger ? null : root.querySelector<HTMLElement>(actionSelector);
      (field ?? action ?? root).focus({ preventScroll: true });
      if (field instanceof HTMLInputElement) field.select();
    });
    const outside = (event: PointerEvent) => {
      if (pending || !(event.target instanceof Node) || popupContains(root, event.target) || !anchorPoint && trigger?.contains(event.target)) return;
      // A popup that refuses to close (for example a changed color draft) stays open, but the outside press still reaches its target, so outside fields, buttons and lists keep working.
      if (close("outside")) restoreFocus = false;
    };
    const blur = () => { if (!pending && close("blur")) restoreFocus = false; };
    const viewport = window.visualViewport;
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    window.addEventListener("blur", blur);
    viewport?.addEventListener("resize", place);
    viewport?.addEventListener("scroll", place);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      window.removeEventListener("blur", blur);
      viewport?.removeEventListener("resize", place);
      viewport?.removeEventListener("scroll", place);
    };
  }
</script>

<Portal to={portalTarget}>
  <Popover
    {...dataAttributes}
    id={popupId}
    class={`ui-mini-popup ${className}`}
    aria-labelledby={showHeader ? `${popupId}-title` : undefined}
    aria-label={showHeader ? undefined : title}
    aria-busy={pending}
    tabindex={-1}
    autoFocus={false}
    data-application-menu=""
    data-ui-popup=""
    style={`left:${left}px;top:${top}px;visibility:${placed ? "visible" : "hidden"}${topWidth !== null ? `;width:${topWidth}px` : width === undefined ? "" : `;width:${width}px`}`}
    onkeydown={keyDown}
    onClose={escape}
    onFocusReturn={() => { if (restoreFocus && document.activeElement === document.body) onFocusReturn(); }}>
    {#if showHeader}<header class="mini-popup-heading" use:dragPopup={draggable} role={draggable ? "group" : undefined} aria-label={draggable ? text("Move popup") : undefined}>
      <strong id={`${popupId}-title`}>{title}</strong>
      {@render headerActions?.()}
      <ButtonBody variant="icon" filled={false} tone="close" class="mini-popup-close" label={text("Close")} disabled={pending} onclick={() => close("button")}>
        <UiWindowIcon name="close" />
      </ButtonBody>
    </header>{/if}
    {@render children()}
  </Popover>
</Portal>

<style>
  :global(.ui-mini-popup) { position: fixed; z-index: 1450; display: grid; box-sizing: border-box; width: 320px; max-width: calc(100vw - 24px); max-height: calc(100dvh - 24px); gap: 9px; padding: 8px; overflow: auto; border: 0; border-radius: var(--karatala-radius-popup, var(--ui-corner-radius, 6px)); color: var(--karatala-color-text); background: var(--karatala-color-popup); box-shadow: var(--ui-popup-shadow); font-size: var(--ui-font-normal); line-height: 1.35; }
  .mini-popup-heading { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .mini-popup-heading strong { flex: 1; min-width: 0; overflow-wrap: anywhere; font-weight: var(--ui-weight-strong, 600); }
  /* The close cross has no surface in any state. It is red and glows on mouse hover. */
  .mini-popup-heading :global(.ui-button.ui-button.ui-button.mini-popup-close), .mini-popup-heading :global(.ui-button.ui-button.ui-button.mini-popup-close:is(:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *), :active, :focus)) { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; box-sizing: border-box; width: 24px; min-width: 24px; height: 24px; min-height: 24px; padding: 0; border: 0; color: var(--karatala-color-danger); background: transparent; box-shadow: none; transform: none; cursor: pointer; }
  .mini-popup-heading :global(.ui-button.ui-button.ui-button.mini-popup-close:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *):not(:disabled)) { filter: drop-shadow(0 0 4px color-mix(in srgb, currentColor 80%, transparent)); }
</style>
