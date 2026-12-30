<script lang="ts">
  import { flushSync, untrack, type Snippet } from "svelte";
  import { portal } from "./portal";
  import { hasEscapePriorityOwner } from "./menu-keyboard";
  import type { WindowGeometry } from "./host";
  import { useLanguage } from "./host";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiWindowIcon from "@karatala/ui/UiWindowIcon.svelte";
  import { useWindowLayouts } from "./host";
  import { fieldTopGeometry, fieldTopWidth, fitDialogGeometry, logicalDialogWorkarea, wantedDialogGeometry, type DialogWorkarea } from "./dialog-layout";

  let { title, layoutKey, onclose, children, actions, titleStart, titleEnd, showTitle = true, titleAlign = "center", modal = true, stretchContent = false, portraitHeight, translate: translateLabel, class: className = "" }: {
    title: string;
    layoutKey: string;
    onclose?: () => void;
    translate?: (text: string) => string;
    children: Snippet;
    actions?: Snippet;
    titleStart?: Snippet;
    titleEnd?: Snippet;
    showTitle?: boolean;
    /** Title position in the header: "center" (default) or "start" after the start buttons. */
    titleAlign?: "start" | "center";
    modal?: boolean;
    stretchContent?: boolean;
    /** On a narrow portrait screen: the largest part of the screen height that the window takes, for example 0.85. The window stays as tall as its content up to that part. Without it the window first opens on the lower half. */
    portraitHeight?: number;
    class?: string;
  } = $props();
  type Geometry = WindowGeometry;
  const componentId = $props.id();
  const titleId = `${componentId}-title`;
  const language = useLanguage();
  const translate = (text: string) => translateLabel?.(text) ?? language.translate(text);
  const layouts = useWindowLayouts();
  let panel = $state<HTMLElement | null>(null);
  let content = $state<HTMLElement | null>(null);
  let geometry = $state<Geometry | null>(null);
  let coordinateSpace = $state<HTMLElement | null>(null);
  let workarea = $state<DialogWorkarea | null>(null);
  let previousContentLimit = Infinity;
  /** The geometry before a small viewport limits it, for example above the on-screen keyboard. The window returns to it later. */
  let wanted: Geometry | null = null;
  /** The height of the workarea when the window opened with too little room for its content. In a higher one it takes its first place again. */
  let shortArea = Infinity;
  /** The person moved or resized the window in this opening. */
  let moved = false;
  let gesture = $state.raw<{ pointerId: number; startX: number; startY: number; geometry: Geometry; scale: number; resize: boolean } | null>(null);
  const geometryStyle = $derived(`${workarea ? `--dialog-viewport-width:${Math.max(1, workarea.width - workarea.inset * 2)}px;--dialog-viewport-height:${Math.max(1, workarea.height - workarea.inset * 2)}px;` : ""}${geometry ? `left:${geometry.x}px;top:${geometry.y}px;right:auto;bottom:auto;transform:none;width:${geometry.width}px;height:${geometry.height}px` : ""}`);

  function close() { if (onclose) { save(); onclose(); } }

  function windowBehavior(node: HTMLDivElement) {
    const origin = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const restoreFocus = origin?.matches(":focus-visible") ?? false;
    const siblings = modal ? [...node.parentElement!.children].filter((element): element is HTMLElement => element instanceof HTMLElement && element !== node).map(element => ({ element, inert: element.inert })) : [];
    for (const sibling of siblings) sibling.element.inert = true;
    const topWindow = () => [...document.querySelectorAll("[data-ui-window]")].at(-1) === node;
    // Opt-in: with data-ui-escape-focused-window on the document root, Escape closes only the window that has focus. Without focus in a window, the top window closes as before.
    const escapeWindow = () => {
      const focused = document.documentElement.hasAttribute("data-ui-escape-focused-window") && document.activeElement instanceof Element ? document.activeElement.closest("[data-ui-window]") : null;
      return focused ? focused === node : topWindow();
    };
    const focusable = () => [...node.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]')].filter(element => !element.closest("[inert]") && element.getClientRects().length > 0);
    const frame = requestAnimationFrame(() => {
      if (!modal || !topWindow()) return;
      const requested = node.querySelector<HTMLElement>("[data-dialog-autofocus]");
      // The first focus goes to the window content, not to the move handle or the header buttons.
      const items = focusable();
      (requested ?? items.find(element => element.closest(".modal-content")) ?? items.find(element => !element.classList.contains("dialog-move-handle")) ?? panel)?.focus({ preventScroll: true });
      if (requested instanceof HTMLInputElement && requested.type === "text") requested.select();
    });
    const keyDown = (event: KeyboardEvent) => {
      // Other keys pass at once: the checks below search the whole document.
      if (event.key !== "Escape" && !(modal && event.key === "Tab") || event.defaultPrevented || !(event.key === "Escape" ? escapeWindow() : topWindow())) return;
      const keyOwners = '[data-ui-popup], [role="menu"], [role="listbox"], [role="dialog"], [data-shortcut-recording], [data-favorite-layout-editor]';
      if ([...node.ownerDocument.querySelectorAll<HTMLElement>("[data-application-menu]")].some(menu => {
        if (menu.closest("[inert]") || !menu.getClientRects().length) return false;
        if (!node.contains(menu) || menu.matches(keyOwners)) return true;
        return [...menu.querySelectorAll<HTMLElement>(keyOwners)].some(owner => !owner.closest("[inert]") && owner.getClientRects().length > 0);
      })) return;
      if (event.key === "Escape") {
        if (hasEscapePriorityOwner(node.ownerDocument)) return;
        event.preventDefault(); event.stopPropagation(); close();
      }
      else {
        const controls = focusable();
        const first = controls[0] ?? panel;
        const last = controls.at(-1) ?? panel;
        if (!node.contains(document.activeElement) || event.shiftKey && document.activeElement === first || !event.shiftKey && document.activeElement === last || !controls.length) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus({ preventScroll: true });
        }
      }
    };
    const focusIn = (event: FocusEvent) => {
      if (modal && topWindow() && event.target instanceof Element && !node.contains(event.target) && !event.target.closest("[data-application-menu]")) (focusable()[0] ?? panel)?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", keyDown, true);
    document.addEventListener("focusin", focusIn);
    return { destroy() {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", keyDown, true);
      document.removeEventListener("focusin", focusIn);
      for (const sibling of siblings) sibling.element.inert = sibling.inert;
      if (restoreFocus && origin?.isConnected && !origin.closest("[inert]")) origin.focus({ preventScroll: true });
    } };
  }

  function scale() {
    return coordinateSpace?.getBoundingClientRect().width || Number.parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
  }
  function viewportArea() {
    const visual = window.visualViewport, root = document.documentElement.getBoundingClientRect();
    const viewportLeft = visual?.offsetLeft ?? 0, viewportRight = viewportLeft + (visual?.width ?? window.innerWidth);
    const left = Math.max(viewportLeft, root.left), right = Math.min(viewportRight, root.right > root.left ? root.right : viewportRight);
    const origin = coordinateSpace?.getBoundingClientRect();
    return logicalDialogWorkarea({ left, top: visual?.offsetTop ?? 0, width: Math.max(1, right - left), height: visual?.height ?? window.innerHeight }, scale(), { x: origin?.left ?? 0, y: origin?.top ?? 0 });
  }
  function measure(): Geometry {
    const bounds = panel!.getBoundingClientRect();
    const screenScale = scale(), origin = coordinateSpace?.getBoundingClientRect();
    return { x: (bounds.left - (origin?.left ?? 0)) / screenScale, y: (bounds.top - (origin?.top ?? 0)) / screenScale, width: bounds.width / screenScale, height: bounds.height / screenScale };
  }
  function portraitDock() {
    return window.matchMedia("(max-width: 640px) and (orientation: portrait)").matches;
  }
  function storageKey() {
    return portraitDock() ? `${layoutKey}:portrait` : layoutKey;
  }
  function windowChromeHeight() {
    if (!panel) return 0;
    const styles = getComputedStyle(panel);
    const header = panel.querySelector<HTMLElement>(".dialog-header");
    const footer = panel.querySelector<HTMLElement>(":scope > .modal-actions");
    const padding = (Number.parseFloat(styles.paddingTop) || 0) + (Number.parseFloat(styles.paddingBottom) || 0);
    const gaps = (Number.parseFloat(styles.rowGap) || 0) * (footer ? 2 : 1);
    const screenScale = scale();
    return Math.ceil(padding + gaps + (header?.getBoundingClientRect().height ?? 0) / screenScale + (footer?.getBoundingClientRect().height ?? 0) / screenScale);
  }
  function contentHeightLimit(chromeHeight = windowChromeHeight()) {
    if (stretchContent || !content) return Infinity;
    // A part marked data-dialog-scroll scrolls inside the content: its hidden rows still count, so the window can grow to show them.
    let hidden = 0;
    for (const part of content.querySelectorAll<HTMLElement>("[data-dialog-scroll]")) hidden += Math.max(0, part.scrollHeight - part.clientHeight);
    return chromeHeight + content.scrollHeight + hidden;
  }
  const fieldSelector = "input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=color], [type=file], :disabled, [readonly]), textarea:not(:disabled, [readonly]), [contenteditable=\"true\"], [contenteditable=\"\"]";
  /** Opt-in of the application: on a narrow screen a window with a text field stands at the top (fieldTopGeometry), so the keyboard never covers it. Without the attribute nothing changes. */
  function fieldTop(area: DialogWorkarea) {
    return document.documentElement.hasAttribute("data-ui-field-popups-top") && area.width * scale() < fieldTopWidth && !!content?.querySelector(fieldSelector);
  }
  /** The safe area that the application gives in --ui-safe-top, measured by a hidden probe, because the value can be a calc() of env(). */
  function safeTop() {
    const probe = document.createElement("div");
    probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;width:0;height:var(--ui-safe-top, 0px)";
    document.body.append(probe);
    const height = probe.getBoundingClientRect().height;
    probe.remove();
    return height / scale();
  }
  function fit(next: Geometry, initial = false): Geometry {
    const area = viewportArea();
    workarea = area;
    if (fieldTop(area)) return fieldTopGeometry(area, safeTop(), stretchContent ? Infinity : contentHeightLimit());
    const styles = panel ? getComputedStyle(panel) : null;
    const minimumWidth = Number.parseFloat(styles?.getPropertyValue("--dialog-min-width") ?? "") || 0;
    const maximumWidth = Number.parseFloat(styles?.maxWidth ?? "") || Infinity;
    const chromeHeight = windowChromeHeight();
    return fitDialogGeometry(next, area, { minimumWidth, maximumWidth, chromeHeight, contentHeight: contentHeightLimit(chromeHeight), portraitInitial: initial && portraitDock(), portraitHeight: portraitDock() ? portraitHeight : undefined, portraitBottom: !!portraitHeight && portraitDock() && !moved });
  }
  /** The first place of a window without a saved one. */
  function place() {
    wanted = geometry = fit(measure(), true);
    const { y, height, inset } = workarea!;
    shortArea = geometry.height < contentHeightLimit() - 1 && geometry.y + geometry.height >= y + height - inset - 1 ? height : Infinity;
  }
  function save() {
    if (panel) layouts?.save(storageKey(), wanted ?? measure());
  }
  /** Keeps the geometry that the person chose. A move does not change the wanted size. */
  function choose(next: Geometry, resized: boolean) {
    moved = true;
    wanted = resized || !wanted ? next : { ...wanted, x: next.x, y: next.y };
    shortArea = Infinity;
    layouts?.save(storageKey(), wanted);
  }
  function startGesture(event: PointerEvent, resize = false) {
    if (event.button !== 0 || !panel || gesture) return;
    const control = event.target instanceof Element ? event.target.closest('button, input, select, textarea, a[href], [contenteditable], [role="button"]:not(.dialog-move-handle), [role="slider"], [role="combobox"]') : null;
    if (!resize && control) return;
    event.preventDefault();
    const handle = event.currentTarget as HTMLElement;
    gesture = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, geometry: measure(), scale: scale(), resize };
    handle.setPointerCapture(event.pointerId);
  }
  function moveGesture(event: PointerEvent) {
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const deltaX = (event.clientX - gesture.startX) / gesture.scale;
    const deltaY = (event.clientY - gesture.startY) / gesture.scale;
    const start = gesture.geometry;
    geometry = fit(gesture.resize ? { ...start, width: Math.max(240, start.width + deltaX), height: Math.max(160, start.height + deltaY) } : { ...start, x: start.x + deltaX, y: start.y + deltaY });
  }
  function endGesture(event: PointerEvent) {
    if (gesture?.pointerId !== event.pointerId) return;
    const resized = gesture.resize;
    gesture = null;
    const handle = event.currentTarget as HTMLElement;
    if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
    if (geometry) { geometry = fit(geometry); choose(geometry, resized); }
    handle.blur();
  }
  function moveWithKeys(event: KeyboardEvent, resize = false) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key) || !panel) return;
    event.preventDefault();
    event.stopPropagation();
    const next = measure();
    const deltaX = event.key === "ArrowLeft" ? -16 : event.key === "ArrowRight" ? 16 : 0;
    const deltaY = event.key === "ArrowUp" ? -16 : event.key === "ArrowDown" ? 16 : 0;
    geometry = fit(resize ? { ...next, width: Math.max(240, next.width + deltaX), height: Math.max(160, next.height + deltaY) } : { ...next, x: next.x + deltaX, y: next.y + deltaY });
    choose(geometry, resize);
  }
  $effect(() => {
    if (!panel) return;
    const observedPanel = panel;
    const observedContent = content;
    const contentCanStretch = stretchContent;
    previousContentLimit = shortArea = Infinity;
    const saved = untrack(() => layouts?.read(storageKey()));
    if (saved) geometry = fit(saved);
    const frame = requestAnimationFrame(() => { if (panel && !gesture) { if (saved) geometry = fit(saved); else place(); } });
    const resize = () => {
      if (gesture || !panel) return;
      if (viewportArea().height > shortArea + 1) { geometry = null; flushSync(); place(); }
      const limit = contentCanStretch ? Infinity : contentHeightLimit();
      wanted = wantedDialogGeometry(layouts?.read(storageKey()) ?? wanted ?? measure(), previousContentLimit, limit);
      previousContentLimit = limit;
      geometry = fit(wanted);
    };
    const observer = new ResizeObserver(resize);
    const observe = () => {
      observer.disconnect();
      for (const element of [observedPanel, ...observedPanel.children, ...(observedContent?.children ?? [])]) if (element instanceof HTMLElement) observer.observe(element);
      resize();
    };
    untrack(observe);
    const mutation = new MutationObserver(observe);
    mutation.observe(observedPanel, { childList: true });
    if (observedContent) mutation.observe(observedContent, { childList: true });
    window.addEventListener("resize", resize);
    const visual = window.visualViewport;
    visual?.addEventListener("resize", resize);
    visual?.addEventListener("scroll", resize);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      mutation.disconnect();
      window.removeEventListener("resize", resize);
      visual?.removeEventListener("resize", resize);
      visual?.removeEventListener("scroll", resize);
    };
  });
</script>

{#snippet windowContent()}
  <div
    class="dialog-header"
    class:is-title-start={titleAlign === "start"}
    class:is-moving={gesture !== null && !gesture.resize}
    role="presentation"
    onpointerdown={event => startGesture(event)}
    onpointermove={moveGesture}
    onpointerup={endGesture}
    onpointercancel={endGesture}
    onlostpointercapture={endGesture}>
    {#if titleStart || titleEnd}
      <div class="dialog-title-start">{@render titleStart?.()}</div>
    {/if}
    <div
      class="dialog-move-handle"
      class:is-moving={gesture !== null && !gesture.resize}
      role="button"
      tabindex="0"
      aria-label={translate("Move window")}
      onkeydown={event => moveWithKeys(event)}>
      <h2 id={titleId} class={`modal-title${showTitle ? "" : " visually-hidden"}`}>{title}</h2>
    </div>
    <div class="dialog-title-end">
      {@render titleEnd?.()}
      {#if onclose}
        <UiButton class="modal-close" variant="icon" tone="close" filled={false} label={translate("Close")} onclick={close}><UiWindowIcon name="close" /></UiButton>
      {/if}
    </div>
  </div>
  <div bind:this={content} class="modal-content">{@render children()}</div>
  {#if actions}
    <footer class="modal-actions">{@render actions()}</footer>
  {/if}
  <div
    class="dialog-resize-handle"
    class:is-resizing={gesture?.resize === true}
    role="button"
    tabindex="0"
    aria-label={translate("Resize window")}
    data-ui-tooltip={translate("Resize window")}
    onpointerdown={event => startGesture(event, true)}
    onpointermove={moveGesture}
    onpointerup={endGesture}
    onpointercancel={endGesture}
    onlostpointercapture={endGesture}
    onkeydown={event => moveWithKeys(event, true)}></div>
{/snippet}

<div use:portal use:windowBehavior data-ui-window style="display:contents">
  <span bind:this={coordinateSpace} aria-hidden="true" style="position:fixed;left:0;top:0;width:1px;height:1px;visibility:hidden;pointer-events:none"></span>
  {#if modal}
    <div class="modal-overlay" aria-hidden="true" onpointerdown={close}></div>
  {/if}
  <div bind:this={panel} role="dialog" aria-modal={modal || undefined} aria-labelledby={titleId} tabindex="-1" class={`modal-dialog ${className}`} class:has-stretch-content={stretchContent} style={geometryStyle} style:visibility={workarea ? "visible" : "hidden"}>
    {@render windowContent()}
  </div>
</div>
