<script lang="ts">
  import { type Snippet } from "svelte";
  import MiniPopup, { type MiniPopupCloseReason } from "@karatala/ui/UiMiniPopup.svelte";
  import { useTranslation } from "./host";

  // Thin Rachana wrapper over the shared @karatala/ui MiniPopup (2026-12-14). It keeps the open state, draws the trigger and keeps the Rachana defaults (288 px wide, aligned to the end of the trigger) and the Rachana popup look. Placement, focus, outside dismissal, Escape and arrow keys come from MiniPopup.
  let { children, trigger, anchorElement, anchorPoint, label, title, initialFocus, restoreFocus = true, pending = false, open = $bindable(false), onbeforeclose, onopenchange, class: className = "", width = 288, align = "end", side = "bottom", sideOffset = 6, viewportPadding = 12 }: {
    children: Snippet;
    trigger?: Snippet<[{ onclick: (event: MouseEvent) => void; "aria-haspopup": "dialog"; "aria-expanded": boolean; "aria-controls": string | undefined }]>;
    anchorElement?: HTMLElement;
    anchorPoint?: { x: number; y: number };
    label?: string;
    /** Optional visible title; a header with the title and a close button is shown inside the popup. */
    title?: string;
    initialFocus?: string;
    restoreFocus?: boolean;
    /** While true (for example during color sampling) outside presses, window blur and Escape do not close the popup. */
    pending?: boolean;
    open?: boolean;
    onbeforeclose?: () => boolean;
    onopenchange?: (open: boolean, returnFocus?: boolean) => void;
    class?: string;
    width?: number;
    align?: "start" | "center" | "end";
    side?: "top" | "bottom" | "left" | "right";
    sideOffset?: number;
    viewportPadding?: number;
  } = $props();
  const { translate } = useTranslation();
  const componentId = $props.id();
  const popupId = `${componentId}-popup`;
  let triggerAnchor = $state<HTMLElement | null>(null);
  const anchor = $derived(anchorElement ?? triggerAnchor);
  let openedWithPointer = false;
  let tooltipDetail = $state<string | undefined>();
  let shortcut = $state<string | undefined>();

  function close(returnToAnchor = false) {
    if (!open) return true;
    if (pending) return false;
    if (onbeforeclose?.() === false) return false;
    open = false;
    onopenchange?.(false, returnToAnchor && restoreFocus && !openedWithPointer);
    return true;
  }

  function toggle(event: MouseEvent) {
    const clicked = event.currentTarget as HTMLElement;
    triggerAnchor = clicked;
    if (open) { close(); return; }
    openedWithPointer = event.detail > 0;
    tooltipDetail = clicked.closest<HTMLElement>("[data-ui-tooltip-detail]")?.dataset.uiTooltipDetail;
    shortcut = clicked.closest<HTMLElement>("[data-ui-shortcut]")?.dataset.uiShortcut;
    open = true;
    onopenchange?.(true);
    // A pointer opening releases the trigger, so the popup takes focus as a pointer opening.
    if (openedWithPointer) clicked.blur();
  }

  function closeRequest(reason: MiniPopupCloseReason) { return close(reason === "escape" || reason === "button"); }
</script>

{@render trigger?.({ onclick: toggle, "aria-haspopup": "dialog", "aria-expanded": open, "aria-controls": open ? popupId : undefined })}
{#if open && anchor}
  <MiniPopup
    id={popupId}
    title={title ?? label ?? anchor.getAttribute("aria-label") ?? ""}
    showHeader={Boolean(title)}
    trigger={anchor}
    {anchorPoint}
    {side}
    {align}
    {sideOffset}
    {viewportPadding}
    {width}
    {pending}
    {initialFocus}
    portalTarget=".app-shell"
    translate={text => translate(text)}
    class={`shell-menu ${className}`}
    data-ui-tooltip-detail={tooltipDetail}
    data-ui-shortcut={shortcut}
    onClose={closeRequest}
    onFocusReturn={() => { if (restoreFocus && !openedWithPointer) anchor?.focus({ preventScroll: true }); }}>
    {@render children()}
  </MiniPopup>
{/if}

<style>
  /* Rachana popup look: menu colors and font, its own z-index and shadow, the content layout rules below. */
  :global(.ui-mini-popup.shell-menu), :global([data-appearance] .ui-mini-popup.shell-menu) { z-index: 120; gap: var(--popup-gap, 6px); padding: var(--popup-inset, 8px); --ui-field-surface: var(--karatala-color-popup-field, color-mix(in srgb, var(--ui-menu-surface), var(--ui-menu-text) 24%)); --karatala-color-field: var(--ui-field-surface); color: var(--ui-menu-text); background: var(--ui-menu-surface, var(--karatala-color-popup)); border-radius: var(--karatala-radius-popup, 6px); box-shadow: 0 8px 28px rgb(0 0 0 / 45%); font: 12px/1.45 Tahoma, "Segoe UI", sans-serif; }
  :global(.ui-mini-popup.shell-menu > :is(h2, h3)) { margin: 0; font-size: 12px; font-weight: 600; line-height: 16px; }
  :global(.ui-mini-popup.shell-menu .ui-field-row) { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, auto); align-items: center; gap: 6px 12px; min-width: 0; }
  :global(.ui-mini-popup.shell-menu .ui-field-row > span) { min-width: 0; white-space: normal; }
  :global(.ui-mini-popup.shell-menu .ui-control-row) { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
  :global(.ui-mini-popup.shell-menu .ui-control-row > .ui-zoom-select) { flex: 1 1 68px; }
  :global(.ui-mini-popup.shell-menu .ui-control-grid) { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: center; gap: 6px; min-width: 0; }
  :global(.ui-mini-popup.shell-menu .ui-control-grid > *) { min-width: 0; width: 100%; }
  :global(.ui-mini-popup.shell-menu .ui-field) { display: grid; align-items: center; gap: 6px; min-width: 0; }
  :global(.ui-mini-popup.shell-menu .ui-field-caption) { font-size: inherit; line-height: inherit; }
  :global(.ui-mini-popup.shell-menu .ui-segmented-control) { min-width: 0; max-width: 100%; }
  :global(.ui-mini-popup.shell-menu > .ui-segmented-control), :global(.ui-mini-popup.shell-menu .ui-field > .ui-segmented-control) { display: flex; width: 100%; }
  :global(.ui-mini-popup.shell-menu :is(.ui-field-row, .ui-field:not(.is-stacked)) .ui-segmented-control) { flex-wrap: wrap; justify-content: flex-end; }
  :global(.ui-mini-popup.shell-menu .ui-segmented-control .ui-button.is-text) { min-width: 0; min-height: var(--ui-tab-button-height, 26px); height: auto; padding: 2px 6px; white-space: normal; overflow-wrap: anywhere; line-height: 1.25; }
  :global(.ui-mini-popup.shell-menu .ui-wide-segments .ui-segmented-control .ui-button.is-text) { min-width: var(--ui-tab-button-height, 26px); white-space: nowrap; }
  :global(.ui-mini-popup.shell-menu :is(.ui-field-row, .ui-field:not(.is-stacked)) .ui-segmented-control.is-compact .ui-button) { min-width: 24px; min-height: 24px; height: auto; padding: 2px 5px; font-size: 11px; }
  :global(.ui-mini-popup.shell-menu .ui-control-row .ui-segmented-control .ui-button.is-icon) { box-sizing: border-box; flex: 0 0 var(--ui-tab-button-height, 26px); width: var(--ui-tab-button-height, 26px); min-width: var(--ui-tab-button-height, 26px); height: var(--ui-tab-button-height, 26px); padding: 3px; }
  :global(.ui-mini-popup.shell-menu .ui-control-row .ui-segmented-control .ui-button.is-icon svg), :global(.ui-mini-popup.shell-menu .ui-control-row .ui-segmented-control .ui-button.is-icon .ui-raster-icon) { max-width: 16px; max-height: 16px; }
</style>
