<script module lang="ts">
  import type { Snippet } from "svelte";

  const formattedHints = new WeakMap<HTMLElement, Snippet>();

  export function tooltipContent(element: HTMLElement, content: Snippet | undefined) {
    if (!content) return;
    formattedHints.set(element, content);
    return { destroy: () => formattedHints.delete(element) };
  }

  export type TooltipShortcutTarget = { id: string; label: string; value: string };
</script>

<script lang="ts">
  import { flushSync, onMount, untrack } from "svelte";
  import { shortcutSignature, type ShortcutBindings, type ShortcutCommandId, type KeyboardShortcut } from "./shortcut-codec.ts";
  import Popover from "./internal/Popover.svelte";
  import Portal from "./internal/Portal.svelte";
  import UiHotkeyEditor from "./UiHotkeyEditor.svelte";
  import UiNotification from "./UiNotification.svelte";
  import { DEFAULT_TOOLTIP_DELAY } from "./tooltip-delay.ts";
  import { TooltipTitles } from "./tooltip-titles.ts";

  // One tooltip for KoMandir, Rachana and Shravanam (2026-12-16). Mount one per document.
  // delayMs: how long the pointer rests on a control before its tooltip opens (the application tooltip delay setting).
  // bindings, defaults, commands, ready, validate, onAssign: KoMandir shortcut editing for buttons in [data-shortcut-command].
  // resolveShortcuts and shortcutEditor: an application shortcut editor for any button (Rachana command buttons).
  // shortcutHint renders the data-ui-shortcut text of a control. touchButtonHints: a touch hold on any button shows its hint with a finger gap (Shravanam cards).
  type Props = {
    delayMs?: number;
    bindings?: ShortcutBindings;
    defaults?: ShortcutBindings;
    commands?: readonly ShortcutCommandId[];
    ready?: boolean;
    validate?(command: ShortcutCommandId, shortcuts: KeyboardShortcut[]): string;
    onAssign?(command: ShortcutCommandId, shortcuts: KeyboardShortcut[]): Promise<void>;
    resolveShortcuts?: (element: Element) => TooltipShortcutTarget[];
    shortcutEditor?: Snippet<[TooltipShortcutTarget[], string]>;
    shortcutHint?: Snippet<[string]>;
    touchButtonHints?: boolean;
    onTouchHintChange?: (active: boolean) => void;
    portalTarget?: string;
  };
  let { delayMs = DEFAULT_TOOLTIP_DELAY, bindings = {}, defaults = {}, commands = [], ready = false, validate, onAssign, resolveShortcuts, shortcutEditor, shortcutHint, touchButtonHints = false, onTouchHintChange, portalTarget = "body" }: Props = $props();

  const tooltipId = $props.id();
  const titles = new TooltipTitles();
  const hintSelector = "[title], [data-tooltip], [data-ui-tooltip], [data-shortcut-command], button[aria-label], [data-tooltip-proxy], [data-ui-help], [aria-description], [data-ui-shortcut] button, button[data-ui-shortcut], button[data-ui-shortcut-id], [data-command-id] button, [data-ui-tooltip-detail] button, [data-ui-tooltip-detail] input";
  const holdSelector = `${hintSelector}, [role=button][aria-label], [role=checkbox][aria-label], [role=switch][aria-label], [role=tab][aria-label]`;
  const touchButtons = "button, [role=button], [role=tab], [role=checkbox], [role=switch], input[type=button], input[type=submit], input[type=reset]";
  const wheels = ".ui-wheel-button, .ui-wheel-popup";
  // A wheel trigger without its own command card (no actions) shows and pins its hint like any button; the open value popup keeps its own gestures.
  const wheelCards = ".ui-wheel-button.has-actions, .ui-wheel-popup";
  const recording = ".shortcut-recording, [data-shortcut-recording]";
  let knownCommands = $derived(new Set<string>(commands));
  let text = $state("");
  let command = $state<ShortcutCommandId | null>(null);
  let content = $state<Snippet>();
  let sections = $state<{ title: string; text: string }[]>([]);
  let shortcut = $state("");
  let shortcutTargets = $state<TooltipShortcutTarget[]>([]);
  let shortcutId = $state<string | null>(null);
  let popup = $state<HTMLDivElement | null>(null);
  let left = $state(0);
  let top = $state(0);
  let pinned = $state(false);
  let touchGap = $state(0);
  let saving = $state(false);
  let error = $state("");
  let generation = 0;
  let target: HTMLElement | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let leaveTimer: ReturnType<typeof setTimeout> | undefined;
  let keyboardInput = false;
  let touch: { id: number; startX: number; startY: number; element: HTMLElement; shown: boolean; passive: boolean } | null = null;
  let heldClick: { element: HTMLElement; until: number } | null = null;
  let holdPoint: { x: number; y: number } | null = null;

  function close(): void {
    untrack(() => {
      clearTimeout(timer);
      clearTimeout(leaveTimer);
      touch = null;
      holdPoint = null;
      if (target) {
        const descriptions = (target.getAttribute("aria-describedby") ?? "").split(" ").filter(value => value && value !== tooltipId);
        if (descriptions.length) target.setAttribute("aria-describedby", descriptions.join(" "));
        else target.removeAttribute("aria-describedby");
      }
      target = null;
      text = "";
      command = null;
      content = undefined;
      sections = [];
      shortcut = "";
      shortcutTargets = [];
      shortcutId = null;
      popup = null;
      pinned = false;
      touchGap = 0;
      generation += 1;
    });
  }
  // detailed: a data-ui-tooltip-detail description on the control or its wrapper shows as help text. plain: only the caption, without shortcuts.
  function show(element: HTMLElement, detailed = false, plain = false): void {
    if (!element.isConnected || element.closest("[data-tooltip-disabled]") || !plain && element.closest(wheelCards)) return close();
    const focusedDialog = document.activeElement?.closest("[role=dialog]:not([data-window-non-modal])");
    const interactiveBackground = focusedDialog?.hasAttribute("data-interactive-background") && element.closest("[data-tooltip-interactive-background]");
    if (focusedDialog && !focusedDialog.contains(element) && !focusedDialog.matches(".ui-command-tooltip") && !interactiveBackground) return close();
    const caption = element.getAttribute("data-tooltip") ?? element.getAttribute("data-ui-tooltip") ?? titles.title(element) ?? element.getAttribute("aria-description") ?? element.getAttribute("aria-label") ?? (touchGap ? element.textContent?.trim() || (element instanceof HTMLInputElement ? element.value : "") : "");
    const candidate = plain ? "" : element.closest("[data-shortcut-command]")?.getAttribute("data-shortcut-command") ?? "";
    const commandId = knownCommands.has(candidate) ? candidate as ShortcutCommandId : null;
    const targets = plain || commandId || !shortcutEditor ? [] : resolveShortcuts?.(element) ?? [];
    let help: { title: string; text: string }[] = JSON.parse(element.getAttribute("data-ui-help") ?? "[]");
    const detail = detailed ? element.closest("[data-ui-tooltip-detail]")?.getAttribute("data-ui-tooltip-detail") : null;
    if (!help.length && detail) {
      const description = JSON.parse(detail);
      help = [{ title: caption, text: [description.text, description.choices?.[caption], element.matches(":disabled, [aria-disabled=true]") ? description.unavailable : ""].filter(Boolean).join("\n\n") }];
    }
    const hint = plain ? "" : element.closest("[data-ui-shortcut]")?.getAttribute("data-ui-shortcut") ?? "";
    const formatted = commandId || plain ? undefined : formattedHints.get(element);
    const label = element.querySelector<HTMLElement>("[data-tooltip-text]") ?? element;
    const clipped = label.scrollWidth > label.clientWidth + 1 || label.scrollHeight > label.clientHeight + 1;
    if (element.hasAttribute("data-tooltip-when-clipped") && !clipped) return close();
    const extra = formatted || commandId || targets.length || help.length || hint || touchGap || clipped || element.hasAttribute("data-tooltip-always");
    if (!caption || !extra && caption.trim() === element.textContent?.trim()) return close();
    target = element;
    flushSync(() => {
      text = caption;
      command = commandId;
      content = formatted;
      sections = help;
      shortcut = hint;
      shortcutTargets = targets;
      shortcutId = targets[0]?.id ?? null;
    });
    element.setAttribute("aria-describedby", [element.getAttribute("aria-describedby"), tooltipId].filter(Boolean).join(" "));
    popup = document.getElementById(tooltipId) as HTMLDivElement | null;
    place();
  }
  function place(): void {
    if (!popup || !target?.isConnected) return;
    const scale = Number.parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    const viewport = window.visualViewport;
    const leftEdge = (viewport?.offsetLeft ?? 0) + 8;
    const topEdge = (viewport?.offsetTop ?? 0) + 8;
    const rightEdge = leftEdge + (viewport?.width ?? window.innerWidth) - 16;
    const bottomEdge = topEdge + (viewport?.height ?? window.innerHeight) - 16;
    popup.style.boxSizing = "border-box";
    popup.style.width = "max-content";
    popup.style.maxWidth = `${Math.min(command || shortcutId || sections.length ? 420 : content ? 380 : 280, (rightEdge - leftEdge) / scale)}px`;
    const anchor = target.getBoundingClientRect();
    let preferredLeft = anchor.left;
    let preferredTop: number;
    let bounds: DOMRect;
    if (holdPoint) {
      // A touch hold keeps the hint clear of the finger: above the press, or below it when there is more room there.
      const aboveEdge = Math.min(anchor.top - 12, holdPoint.y - 56);
      const belowEdge = Math.max(anchor.bottom + 12, holdPoint.y + 64);
      const aboveSpace = Math.max(0, aboveEdge - topEdge);
      const belowSpace = Math.max(0, bottomEdge - belowEdge);
      popup.style.maxHeight = `${Math.max(aboveSpace, belowSpace) / scale}px`;
      bounds = popup.getBoundingClientRect();
      const useAbove = aboveSpace >= bounds.height || aboveSpace >= belowSpace;
      popup.style.maxHeight = `${(useAbove ? aboveSpace : belowSpace) / scale}px`;
      bounds = popup.getBoundingClientRect();
      preferredTop = useAbove ? aboveEdge - bounds.height : belowEdge;
      preferredLeft = holdPoint.x - bounds.width / 2;
    }
    else {
      const gap = touchGap || 6;
      const above = Math.max(0, anchor.top - gap - topEdge);
      const below = Math.max(0, bottomEdge - anchor.bottom - gap);
      popup.style.maxHeight = `${(touchGap || sections.length ? Math.max(above, below) : bottomEdge - topEdge) / scale}px`;
      // A touch button hint waits until there is room outside the pressed control.
      popup.style.visibility = touchGap && Math.max(above, below) < 24 ? "hidden" : "";
      bounds = popup.getBoundingClientRect();
      if (touchGap) preferredLeft = anchor.left + (anchor.width - bounds.width) / 2;
      const placeAbove = touchGap ? above >= bounds.height || above >= below : sections.length ? bounds.height > below && above >= below : anchor.bottom + gap + bounds.height > bottomEdge;
      preferredTop = placeAbove ? anchor.top - bounds.height - gap : anchor.bottom + gap;
    }
    // The fixed containing block can be offset under root zoom, so positions are relative to the measured origin.
    const originLeft = bounds.left - left * scale;
    const originTop = bounds.top - top * scale;
    left = (Math.max(leftEdge, Math.min(preferredLeft, rightEdge - bounds.width)) - originLeft) / scale;
    top = (Math.max(topEdge, Math.min(preferredTop, bottomEdge - bounds.height)) - originTop) / scale;
  }
  function expandedPopup(element: Element): boolean {
    return !!element.closest('[aria-expanded="true"][aria-haspopup]:not([aria-haspopup="false"]), [role="combobox"][aria-expanded="true"]');
  }
  function hintTarget(event: MouseEvent | FocusEvent): HTMLElement | null {
    const source = event.target;
    titles.setSource(event instanceof FocusEvent ? "focus" : "pointer", source instanceof Element ? source : null);
    if (!(source instanceof Element) || source.closest("iframe, object, embed, [data-tooltip-disabled]")) return null;
    let element = source.closest<HTMLElement>(hintSelector);
    if (element?.hasAttribute("data-tooltip-proxy")) {
      if (!(event instanceof MouseEvent)) return null;
      element = [...element.querySelectorAll<HTMLButtonElement>("button:disabled")].find(button => {
        const bounds = button.getBoundingClientRect();
        return event.clientX >= bounds.left && event.clientX < bounds.right && event.clientY >= bounds.top && event.clientY < bounds.bottom;
      }) ?? null;
    }
    return element;
  }
  function isToggle(element: Element | null): boolean { return !!element?.matches("[data-ui-help], [data-tooltip-toggle]"); }
  function enter(event: PointerEvent | FocusEvent): void {
    if (content && !pinned && event instanceof PointerEvent && event.target instanceof Node && popup?.contains(event.target)) return close();
    if (event.target instanceof Node && popup?.contains(event.target)) { clearTimeout(leaveTimer); return; }
    if (pinned) return;
    if (event instanceof FocusEvent && !keyboardInput) return;
    if (event instanceof PointerEvent && event.pointerType !== "mouse") return;
    if (event instanceof PointerEvent && event.buttons) return close();
    const element = hintTarget(event);
    if (!element || element === target) return;
    if (element.closest(wheels) || expandedPopup(element)) return close();
    close();
    target = element;
    timer = setTimeout(() => { if (expandedPopup(element)) close(); else show(element); }, delayMs);
  }
  function leave(event: PointerEvent | FocusEvent): void {
    titles.setSource(event instanceof PointerEvent ? "pointer" : "focus", event.relatedTarget instanceof Element ? event.relatedTarget : null);
    if (pinned || touch) return;
    if (event.relatedTarget instanceof Node && target?.contains(event.relatedTarget)) return;
    if (content && event instanceof PointerEvent) return close();
    if (event.relatedTarget instanceof Node && popup?.contains(event.relatedTarget)) return;
    if (command || shortcutId || content) { clearTimeout(leaveTimer); leaveTimer = setTimeout(close, 180); }
    else close();
  }
  async function assign(shortcuts: KeyboardShortcut[]): Promise<void> {
    if (!command || saving || !ready || !validate || !onAssign) return;
    const assignedCommand = command;
    const assignedGeneration = generation;
    saving = true;
    error = "";
    try {
      const conflict = validate(assignedCommand, shortcuts);
      if (conflict) throw new Error(conflict);
      if ((bindings[assignedCommand] ?? []).map(shortcutSignature).join("|") !== shortcuts.map(shortcutSignature).join("|")) await onAssign(assignedCommand, shortcuts);
    }
    catch (saveError) { if (generation === assignedGeneration) error = saveError instanceof Error ? saveError.message : String(saveError); }
    finally { saving = false; }
  }
  $effect(() => { onTouchHintChange?.(Boolean(pinned && text && touchGap)); });
  $effect(() => {
    if (!popup || !text) return;
    let frame = 0;
    const observer = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(place); });
    observer.observe(popup);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  });
  onMount(() => {
    const titleObserver = new MutationObserver(() => {
      titles.refresh();
      if (target && !target.isConnected) close();
    });
    titleObserver.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["title"] });
    const blur = () => { close(); titles.clear(); };
    const keyboard = (event: KeyboardEvent) => {
      keyboardInput = true;
      heldClick = null;
      if (event.target instanceof Node && popup?.contains(event.target)) {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          // Escape during shortcut recording only cancels the recording in the editor.
          if (!popup?.querySelector(recording)) { const origin = target; close(); keyboardInput = false; origin?.focus(); }
        }
        return;
      }
      if (popup?.querySelector(recording)) return;
      if (pinned) {
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); }
        return;
      }
      close();
    };
    const pointer = (event: PointerEvent) => {
      keyboardInput = false;
      heldClick = null;
      if (event.target instanceof Node && popup?.contains(event.target)) { pinned = true; clearTimeout(leaveTimer); return; }
      if (pinned && isToggle(target) && event.target instanceof Node && target?.contains(event.target)) return;
      // A right press on the shown target keeps its tooltip, so the context click does not make it flicker.
      if (event.button === 2 && target && event.target instanceof Node && target.contains(event.target)) return;
      close();
      if (event.pointerType === "mouse" || event.button !== 0 || !(event.target instanceof Element)) return;
      // Controls with their own hold gesture keep it. Swipe cards still show button hints with touchButtonHints.
      const holdOwner = event.target.closest(".ui-combo-button, .ui-combo-trigger, .ui-wheel-button, [role=slider], input[type=range]");
      if (holdOwner && (!touchButtonHints || !holdOwner.matches(".swipe-action"))) return;
      if (event.target.closest("[data-hold-context]") && !event.target.closest("input, select, textarea")) return;
      titles.setSource("pointer", event.target);
      const element = event.target.closest<HTMLElement>(touchButtonHints ? touchButtons : holdSelector);
      if (!element || element.closest("iframe, object, embed, [data-tooltip-disabled]")) return;
      // A button with its own hold action (data-hold-action) still shows its hint, but keeps its click.
      const passive = !!event.target.closest("[data-hold-action]");
      touch = { id: event.pointerId, startX: event.clientX, startY: event.clientY, element, shown: false, passive };
      const fingerGap = Math.max(24, Math.min(48, event.height / 2 + 12));
      timer = setTimeout(() => {
        if (!touch || touch.id !== event.pointerId) return;
        touch.shown = true;
        if (touchButtonHints) touchGap = fingerGap;
        else holdPoint = { x: touch.startX, y: touch.startY };
        show(element, true);
        if (!text) return;
        pinned = true;
        if (!passive) element.blur();
      }, 500);
    };
    const move = (event: PointerEvent) => { if (touch && !touch.shown && event.pointerId === touch.id && Math.hypot(event.clientX - touch.startX, event.clientY - touch.startY) > 10) close(); };
    const release = (event: PointerEvent) => {
      if (!touch || event.pointerId !== touch.id) return;
      clearTimeout(timer);
      // The release still reaches the control, so a button with its own hold action can finish it; only the following click is suppressed.
      if (touch.shown) {
        if (!touch.passive && text) heldClick = { element: touch.element, until: Date.now() + 1000 };
        touch = null;
      }
      else close();
    };
    const click = (event: MouseEvent) => {
      // A click from the keyboard (detail 0) still runs the action of a held button.
      if (heldClick && event.detail > 0 && Date.now() < heldClick.until && event.target instanceof Node && heldClick.element.contains(event.target)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        heldClick = null;
        return;
      }
      const element = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-ui-help], [data-tooltip-toggle]") : null;
      if (!element) return;
      const wasPinned = pinned && target === element;
      close();
      if (wasPinned) return;
      show(element);
      pinned = !!text;
    };
    const scroll = (event: Event) => {
      if (event.target instanceof Node && popup?.contains(event.target)) return;
      if (pinned && target?.isConnected) place();
      else close();
    };
    const resize = () => { if (pinned && target?.isConnected) place(); else close(); };
    const context = (event: MouseEvent) => {
      if (touch?.element.contains(event.target as Node) || heldClick?.element.contains(event.target as Node)) { event.preventDefault(); return; }
      // A right click on a button with an application shortcut editor pins the editor.
      if (!resolveShortcuts || !shortcutEditor || !(event.target instanceof Element)) return;
      const element = event.target.closest<HTMLButtonElement>("button");
      if (!element || element.closest(`[data-hold-context], ${wheels}`) || !resolveShortcuts(element).length) return;
      event.preventDefault();
      event.stopPropagation();
      close();
      show(element);
      pinned = !!text;
      element.blur();
    };
    // A right click on a button that has no context menu of its own pins its tooltip. Application menus run first and prevent the default.
    const contextTooltip = (event: MouseEvent) => {
      if (event.defaultPrevented || touch || !(event.target instanceof Element)) return;
      const element = event.target.closest<HTMLElement>("button, [role=button], [data-tooltip]");
      if (!element || element.closest(`[data-hold-context], ${wheelCards}`)) return;
      if (!["data-tooltip", "data-ui-tooltip", "data-ui-help", "aria-description", "aria-label"].some(name => element.getAttribute(name)) && !titles.title(element)) return;
      event.preventDefault();
      if (target === element && text) { pinned = true; return; }
      close();
      show(element, true);
      pinned = !!text;
    };
    const hardwareShortcut = () => { if (!popup?.querySelector(recording) && !pinned) close(); };
    const help = (event: Event) => {
      if (!(event.target instanceof HTMLElement)) return;
      close();
      show(event.target, true, true);
      pinned = !!text;
    };
    const untracked = <T,>(handler: (event: T) => void) => (event: T) => untrack(() => handler(event));
    const listeners: [EventTarget, string, (event: never) => void, boolean][] = [
      [document, "pointerover", untracked(enter), true],
      [document, "pointerout", untracked(leave), true],
      [document, "focusin", untracked(enter), true],
      [document, "focusout", untracked(leave), true],
      [document, "pointerdown", untracked(pointer), true],
      [document, "pointermove", move, true],
      [document, "pointerup", release, true],
      // A finger that scrolls a pinned help popup cancels its pointer; that must not close the popup.
      [document, "pointercancel", (event: PointerEvent) => { if (!(event.target instanceof Node && popup?.contains(event.target))) close(); }, true],
      [document, "click", untracked(click), true],
      [document, "contextmenu", untracked(context), true],
      // On the root element: after application menus on inner elements, before the document listener that suppresses the native page menu.
      [document.documentElement, "contextmenu", untracked(contextTooltip), false],
      [document, "scroll", scroll, true],
      [document, "ui-help-request", untracked(help), false],
      [window, "ui-hardware-shortcut", hardwareShortcut, false],
      [window, "keydown", keyboard, true],
      [window, "blur", blur, false],
      [window, "resize", resize, false],
    ];
    for (const [owner, type, handler, capture] of listeners) owner.addEventListener(type, handler as EventListener, capture);
    return () => {
      close();
      titleObserver.disconnect();
      titles.clear();
      for (const [owner, type, handler, capture] of listeners) owner.removeEventListener(type, handler as EventListener, capture);
    };
  });
</script>

<!-- The error stays after the tooltip closes, as a shared notification that does not move the layout. -->
{#if error}<UiNotification tone="danger" group="shortcuts" text={error} onClose={() => { error = ""; }} />{/if}
{#if text}
  {#if command}
    <Popover id={tooltipId} class="ui-tooltip ui-command-tooltip" aria-label={text} autoFocus={false} style={`left:${left}px;top:${top}px`} onClose={close} onFocusReturn={() => {}}>
      <span class="tooltip-caption">{text}</span>
      <UiHotkeyEditor label={text} bindings={bindings[command] ?? []} defaults={defaults[command]} disabled={saving || !ready} onchange={next => void assign(next)} />
    </Popover>
  {:else}
    <Portal to={portalTarget}>
      <div
        id={tooltipId}
        class="ui-tooltip"
        class:is-help={sections.length > 0}
        class:tooltip-formatted={content}
        class:ui-command-tooltip={shortcutId}
        role={shortcutId ? "dialog" : "tooltip"}
        aria-label={shortcutId ? text : undefined}
        data-ui-tooltip-pinned={pinned || undefined}
        data-application-menu={shortcutId ? "" : undefined}
        style:left={`${left}px`}
        style:top={`${top}px`}
        style:pointer-events={pinned || shortcutId ? "auto" : undefined}>
        {#if sections.length}
          {#each sections as section}
            <section>
              <strong>{section.title}</strong>
              <p>{section.text}</p>
            </section>
          {/each}
        {:else if content}
          {@render content()}
        {:else}
          <span class="tooltip-text tooltip-caption">{text}</span>
        {/if}
        {#if shortcutId}
          <div class="tooltip-shortcut-controls">{@render shortcutEditor?.(shortcutTargets, text)}</div>
        {:else if shortcut && shortcutHint}
          {@render shortcutHint(shortcut)}
        {/if}
      </div>
    </Portal>
  {/if}
{/if}

<style>
  :global(.ui-tooltip) { position: fixed; z-index: 4000; display: flex; align-items: center; flex-wrap: wrap; gap: var(--ui-tooltip-gap, 6px); max-width: min(280px, calc(100vw - 16px)); max-height: calc(100vh - 16px); overflow: auto; padding: var(--ui-tooltip-padding, 6px 8px); border: 0; border-radius: var(--ui-corner-radius, 6px); color: var(--karatala-color-text); background: var(--karatala-color-neutral); box-shadow: var(--ui-popup-shadow, 0 3px 12px rgb(0 0 0 / 35%)); font-size: var(--ui-font-small); line-height: 1.35; pointer-events: none; overflow-wrap: anywhere; }
  :global(.ui-command-tooltip) { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; pointer-events: auto; }
  :global(.ui-tooltip.is-help) { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; }
  :global(.ui-tooltip.tooltip-formatted) { display: block; padding: 9px 10px; overscroll-behavior: contain; pointer-events: auto; }
  :global(.ui-tooltip .tooltip-text) { white-space: pre-line; }
  :global(.tooltip-caption) { flex: 1; min-width: 0; }
  :global(.ui-command-tooltip .ui-shortcut-editor) { flex-wrap: wrap; max-width: 100%; }
</style>
