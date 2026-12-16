<script lang="ts">
  import { flushSync, onDestroy, onMount, type Snippet } from "svelte";
  import UiHotkeyHint from "./UiHotkeyHint.svelte";
  import { portal } from "./portal";

  type ShortcutTarget = { id: string; label: string; value: string };
  let { delayMs, touchButtonHints = false, onTouchHintChange, resolveShortcuts, shortcutEditor }: { delayMs: number; touchButtonHints?: boolean; onTouchHintChange?: (active: boolean) => void; resolveShortcuts?: (element: Element) => ShortcutTarget[]; shortcutEditor?: Snippet<[ShortcutTarget[], string]> } = $props();
  const tooltipId = $props.id();
  let tooltip = $state<HTMLDivElement>()!;
  let text = $state("");
  let shortcut = $state("");
  let shortcutId = $state<string | null>(null);
  let shortcutTargets = $state<ShortcutTarget[]>([]);
  let sections = $state<{ title: string; text: string }[]>([]);
  let pinned = $state(false);
  let left = $state(0);
  let top = $state(0);
  let target: HTMLElement | SVGElement | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let leaveTimer: ReturnType<typeof setTimeout> | undefined;
  let keyboardInput = false;
  let hold: { timer: ReturnType<typeof setTimeout>; pointerId: number; startX: number; startY: number } | null = null;
  let heldPointerId: number | null = null;
  let suppressClick: Element | null = null;
  let touchGap = 0;
  const touchButtons = "button, [role=button], [role=tab], [role=checkbox], [role=switch], input[type=button], input[type=submit], input[type=reset]";

  function clearHold() { if (hold) clearTimeout(hold.timer); hold = null; }

  function close() {
    clearHold();
    clearTimeout(timer);
    clearTimeout(leaveTimer);
    if (target) {
      const descriptions = (target.getAttribute("aria-describedby") ?? "").split(" ").filter(description => description && description !== tooltipId);
      if (descriptions.length) target.setAttribute("aria-describedby", descriptions.join(" "));
      else target.removeAttribute("aria-describedby");
    }
    target = null;
    touchGap = 0;
    text = "";
    shortcut = "";
    shortcutId = null;
    shortcutTargets = [];
    sections = [];
    pinned = false;
  }

  function show(element: HTMLElement | SVGElement, detailed = false, plain = false) {
    if (!element.isConnected || !plain && element.closest(".ui-wheel-button.has-actions, .ui-wheel-popup")) return close();
    target = element;
    flushSync(() => {
      text = element.getAttribute("data-ui-tooltip") ?? element.getAttribute("aria-description") ?? element.getAttribute("aria-label") ?? (touchGap ? element.textContent?.trim() || (element instanceof HTMLInputElement ? element.value : "") : "");
      shortcut = plain ? "" : element.closest("[data-ui-shortcut]")?.getAttribute("data-ui-shortcut") ?? "";
      shortcutTargets = plain || !shortcutEditor ? [] : resolveShortcuts?.(element) ?? [];
      shortcutId = shortcutTargets[0]?.id ?? null;
      sections = JSON.parse(element.getAttribute("data-ui-help") ?? "[]");
      const detail = detailed ? element.closest("[data-ui-tooltip-detail]")?.getAttribute("data-ui-tooltip-detail") : null;
      if (!sections.length && detail) {
        const help = JSON.parse(detail);
        const choice = help.choices?.[text];
        sections = [{ title: text, text: [help.text, choice, element.matches(":disabled, [aria-disabled=true]") ? help.unavailable : ""].filter(Boolean).join("\n\n") }];
      }
    });
    const clipped = element instanceof HTMLElement && (element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight);
    if (!text || !sections.length && !shortcut && !shortcutId && !touchGap && !clipped && text.trim() === element.textContent?.trim()) return close();
    element.setAttribute("aria-describedby", [element.getAttribute("aria-describedby"), tooltipId].filter(Boolean).join(" "));
    place();
  }
  function place() {
    if (!tooltip || !target) return;
    const scale = Number.parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    const viewport = window.visualViewport;
    const leftEdge = (viewport?.offsetLeft ?? 0) + 8;
    const topEdge = (viewport?.offsetTop ?? 0) + 8;
    const rightEdge = leftEdge + (viewport?.width ?? window.innerWidth) - 16;
    const bottomEdge = topEdge + (viewport?.height ?? window.innerHeight) - 16;
    tooltip.style.overflowY = "auto";
    tooltip.style.boxSizing = "border-box";
    tooltip.style.width = "max-content";
    tooltip.style.maxWidth = `${Math.min(sections.length ? 420 : shortcutId ? 360 : 280, (rightEdge - leftEdge) / scale)}px`;
    const anchor = target.getBoundingClientRect();
    const gap = touchGap || 6;
    const above = Math.max(0, anchor.top - gap - topEdge);
    const below = Math.max(0, bottomEdge - anchor.bottom - gap);
    const clearAnchor = touchGap > 0 || sections.length > 0;
    tooltip.style.maxHeight = `${(clearAnchor ? Math.max(above, below) : bottomEdge - topEdge) / scale}px`;
    tooltip.style.visibility = touchGap && Math.max(above, below) < 24 ? "hidden" : "";
    const bounds = tooltip.getBoundingClientRect();
    const originLeft = bounds.left - left * scale;
    const originTop = bounds.top - top * scale;
    const preferredLeft = touchGap ? anchor.left + (anchor.width - bounds.width) / 2 : anchor.left;
    const placeAbove = touchGap ? above >= bounds.height || above >= below : sections.length ? bounds.height > below && above >= below : anchor.bottom + gap + bounds.height > bottomEdge;
    left = (Math.max(leftEdge, Math.min(preferredLeft, rightEdge - bounds.width)) - originLeft) / scale;
    top = (Math.max(topEdge, Math.min(placeAbove ? anchor.top - bounds.height - gap : anchor.bottom + gap, bottomEdge - bounds.height)) - originTop) / scale;
  }
  $effect(() => { onTouchHintChange?.(Boolean(pinned && text && touchGap)); });
  $effect(() => {
    if (!tooltip || !text) return;
    const observer = new ResizeObserver(place);
    observer.observe(tooltip);
    return () => observer.disconnect();
  });

  function expandedPopup(element: Element) {
    return !!element.closest('[aria-expanded="true"][aria-haspopup]:not([aria-haspopup="false"]), [role="combobox"][aria-expanded="true"]');
  }

  function enter(event: PointerEvent | FocusEvent) {
    if (event.target instanceof Node && tooltip?.contains(event.target)) { clearTimeout(leaveTimer); return; }
    if (pinned) return;
    if (event instanceof FocusEvent && !keyboardInput) return;
    if (event instanceof PointerEvent && (event.pointerType !== "mouse" || event.buttons > 0)) return close();
    const element = event.target instanceof Element ? event.target.closest<HTMLElement | SVGElement>("[title], [data-ui-tooltip], [data-ui-help], [aria-description], [data-ui-shortcut] button, button[data-ui-shortcut], button[data-ui-shortcut-id], [data-command-id] button, [data-ui-tooltip-detail] button, [data-ui-tooltip-detail] input") : null;
    if (!element) { if (!shortcutId) close(); return; }
    if (element.closest(".ui-wheel-button, .ui-wheel-popup")) return close();
    const title = element.getAttribute("title");
    if (title !== null) {
      element.setAttribute("data-ui-tooltip", title);
      element.removeAttribute("title");
    }
    if (expandedPopup(element)) return close();
    if (element === target) return;
    close();
    if (!element.getAttribute("data-ui-tooltip") && !element.getAttribute("data-ui-help") && !element.getAttribute("aria-description") && !element.closest("[data-ui-tooltip-detail], [data-ui-shortcut], [data-ui-shortcut-id], [data-command-id]")) return;
    target = element;
    timer = setTimeout(() => { if (expandedPopup(element)) close(); else show(element); }, delayMs);
  }

  function leave(event: PointerEvent | FocusEvent) {
    if (pinned) return;
    if (target && event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) return;
    if (event.relatedTarget instanceof Node && tooltip?.contains(event.relatedTarget)) { clearTimeout(leaveTimer); return; }
    if (shortcutId) { clearTimeout(leaveTimer); leaveTimer = setTimeout(close, 180); }
    else close();
  }

  function press(event: PointerEvent) {
    keyboardInput = false;
    heldPointerId = null;
    suppressClick = null;
    if (event.target instanceof Node && tooltip?.contains(event.target)) { pinned = true; clearTimeout(leaveTimer); return; }
    if (pinned && target?.hasAttribute("data-ui-help") && event.target instanceof Node && target.contains(event.target)) return;
    // A right press on the shown target keeps its tooltip, so the context click does not make it flicker.
    if (event.button === 2 && target && event.target instanceof Node && target.contains(event.target)) return;
    close();
    if (event.pointerType === "mouse" || event.button !== 0 || !(event.target instanceof Element)) return;
    // A button with its own hold action still shows its hint, but the hint does not take the pointer or the click, so the hold action runs as usual.
    const passive = !!event.target.closest("[data-hold-action]");
    const holdOwner = event.target.closest(".ui-combo-button, .ui-combo-trigger, .ui-wheel-button, [role=slider], input[type=range]");
    if (holdOwner && (!touchButtonHints || !holdOwner.matches(".swipe-action"))) return;
    if (event.target.closest("[data-hold-context]") && !event.target.closest("input, select, textarea")) return;
    const element = event.target.closest<HTMLElement | SVGElement>(touchButtonHints ? touchButtons : "[title], [data-ui-tooltip], [data-ui-help], [aria-description], [role=button][aria-label], [role=checkbox][aria-label], [role=switch][aria-label], [role=tab][aria-label], button[aria-label], input[aria-label], select[aria-label], textarea[aria-label], [data-ui-tooltip-detail] button, [data-ui-tooltip-detail] input");
    if (!element) return;
    const title = element.getAttribute("title");
    if (title !== null) { element.setAttribute("data-ui-tooltip", title); element.removeAttribute("title"); }
    hold = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, timer: setTimeout(() => {
      hold = null;
      if (touchButtonHints) touchGap = Math.max(24, Math.min(48, event.height / 2 + 12));
      show(element, true);
      if (!text) return;
      pinned = true;
      if (passive) return;
      if (element instanceof HTMLElement) element.blur();
      heldPointerId = event.pointerId;
      suppressClick = element;
    }, 550) };
  }
  function move(event: PointerEvent) { if (hold && event.pointerId === hold.pointerId && Math.hypot(event.clientX - hold.startX, event.clientY - hold.startY) > 10) clearHold(); }
  function release(event: PointerEvent) {
    clearHold();
    if (event.pointerId !== heldPointerId) return;
    event.preventDefault(); event.stopPropagation();
    heldPointerId = null;
  }
  function cancel() { heldPointerId = null; close(); }
  function context(event: MouseEvent) {
    if (hold || heldPointerId !== null || event.target instanceof Node && suppressClick?.contains(event.target)) { event.preventDefault(); return; }
    if (!resolveShortcuts || !shortcutEditor || !(event.target instanceof Element)) return;
    const element = event.target.closest<HTMLButtonElement>("button");
    if (!element || element.closest("[data-hold-context], .ui-wheel-button, .ui-wheel-popup") || !resolveShortcuts(element).length) return;
    event.preventDefault();
    event.stopPropagation();
    close();
    show(element);
    pinned = !!text;
    element.blur();
  }
  // A right click on a button that has no context menu of its own pins its tooltip. Application menus run first and prevent the default.
  function contextTooltip(event: MouseEvent) {
    if (event.defaultPrevented || hold || !(event.target instanceof Element)) return;
    const element = event.target.closest<HTMLElement>("button, [role=button]");
    // A wheel trigger without its own command card (no actions) pins its hint like any button; the open value popup keeps its own gestures.
    if (!element || element.closest("[data-hold-context], .ui-wheel-button.has-actions, .ui-wheel-popup")) return;
    if (!element.getAttribute("data-ui-tooltip") && !element.getAttribute("title") && !element.getAttribute("data-ui-help") && !element.getAttribute("aria-description") && !element.getAttribute("aria-label")) return;
    event.preventDefault();
    if (target === element && text) { pinned = true; return; }
    const title = element.getAttribute("title");
    if (title !== null) { element.setAttribute("data-ui-tooltip", title); element.removeAttribute("title"); }
    close();
    // Detailed: a data-ui-tooltip-detail description on the button or its wrapper shows as help text, like palette buttons.
    show(element, true);
    pinned = !!text;
  }
  function keydown(event: KeyboardEvent) {
    keyboardInput = true;
    if (tooltip?.querySelector("[data-shortcut-recording]") || pinned && event.key !== "Escape") return;
    if (pinned && event.key === "Escape") { event.preventDefault(); event.stopPropagation(); }
    close();
  }
  function resize() { if (pinned && target?.isConnected) place(); else close(); }
  function scroll(event: Event) {
    if (!pinned) return close();
    if (!target?.isConnected) return close();
    if (!(event.target instanceof Node && tooltip?.contains(event.target))) place();
  }
  function click(event: MouseEvent) {
    if (suppressClick && (!touchButtonHints || event.detail > 0)) {
      const suppress = !touchButtonHints || event.target instanceof Node && suppressClick.contains(event.target);
      suppressClick = null;
      if (suppress) { event.preventDefault(); event.stopPropagation(); return; }
    }
    const element = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-ui-help]") : null;
    if (!element) return;
    const wasPinned = pinned && target === element;
    close();
    if (!wasPinned) { show(element); pinned = true; }
  }
  onMount(() => {
    const hardwareShortcut = () => {
      if (tooltip?.querySelector("[data-shortcut-recording]") || pinned) return;
      flushSync(close);
    };
    const help = (event: Event) => {
      if (!(event.target instanceof HTMLElement)) return;
      close();
      show(event.target, true, true);
      pinned = !!text;
    };
    document.addEventListener("ui-help-request", help);
    window.addEventListener("ui-hardware-shortcut", hardwareShortcut);
    return () => { document.removeEventListener("ui-help-request", help); window.removeEventListener("ui-hardware-shortcut", hardwareShortcut); };
  });
  onDestroy(close);
</script>

<svelte:document onpointerovercapture={enter} onpointeroutcapture={leave} onfocusincapture={enter} onfocusoutcapture={leave} onpointerdowncapture={press} onpointermovecapture={move} onpointerupcapture={release} onpointercancelcapture={cancel} oncontextmenucapture={context} oncontextmenu={contextTooltip} onclickcapture={click} onscrollcapture={scroll} />
<svelte:window onkeydowncapture={keydown} onblur={close} onresize={resize} />

{#if text}
  <div
    bind:this={tooltip}
    use:portal={null}
    id={tooltipId}
    class="ui-tooltip"
    class:is-help={sections.length > 0}
    role={shortcutId ? "dialog" : "tooltip"}
    aria-label={shortcutId ? text : undefined}
    data-ui-tooltip-pinned={pinned || undefined}
    data-application-menu={shortcutId ? "" : undefined}
    style:position="fixed"
    style:left={`${left}px`}
    style:top={`${top}px`}
    style:pointer-events={pinned || shortcutId ? "auto" : "none"}>
    {#if sections.length}
      {#each sections as section}
        <section>
          <strong>{section.title}</strong>
          <p>{section.text}</p>
        </section>
      {/each}
    {:else}
      <span class="tooltip-caption">{text}</span>
    {/if}
    {#if shortcutId}
      <div class="tooltip-shortcut-controls">
        {@render shortcutEditor?.(shortcutTargets, text)}
      </div>
    {:else if shortcut}<UiHotkeyHint value={shortcut} />{/if}
  </div>
{/if}
