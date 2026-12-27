<script lang="ts" generics="Value extends string">
  import { onMount, tick } from "svelte";
  import UiButton from "./UiButton.svelte";
  import UiCheckGlyph from "./UiCheckGlyph.svelte";
  import DropdownChevron from "./internal/DropdownChevron.svelte";
  import Portal from "./internal/Portal.svelte";
  import { registerOverlay } from "./overlay-focus.ts";
  import { popupMotion } from "./internal/popup-motion.ts";
  import { popupContains } from "./portal.ts";
  import "./select-presentation.css";

  let { label, value, options, disabled = false, placeholder = "", toolbar = false, portalTarget = "body", size, onChange }: {
    label: string;
    value: Value | "";
    /** Opt-in: `short` is the text of the closed field for this option (the list shows `label`); `color` is a CSS color for the closed field and a mark beside the option in the list. */
    options: readonly { value: Value; label: string; disabled?: boolean; short?: string; color?: string }[];
    disabled?: boolean;
    placeholder?: string;
    /** The field and the list use the button surface instead of the field surface. */
    toolbar?: boolean;
    /** The element that receives the open list. */
    portalTarget?: string;
    /** A named control size of sizes.css: the height and the icon size follow it. */
    size?: "small" | "medium" | "large";
    onChange(value: Value): void;
  } = $props();
  const dropdownId = $props.id();
  let trigger = $state<HTMLButtonElement | null>(null);
  let listbox = $state<HTMLDivElement | null>(null);
  let expanded = $state(false);
  let activeIndex = $state(-1);
  let selected = $derived(options.find(option => option.value === value));
  let pointerOrigin: HTMLElement | null = null;
  let pointerOpened = false;
  // UiButton releases its pointer focus one frame after pointerup. While that frame is pending, the open list keeps the focus on its field.
  let releasingPointer = false;
  let focusFrame = 0;
  let searchText = "";
  let searchedAt = 0;

  function close(pointer = false): void {
    expanded = false;
    searchText = "";
    pointerOpened = false;
    if (!pointer || !trigger) return;
    const button = trigger;
    const document = button.ownerDocument;
    const origin = pointerOrigin;
    cancelAnimationFrame(focusFrame);
    focusFrame = requestAnimationFrame(() => {
      if (expanded || document.activeElement !== button && document.activeElement !== document.body) return;
      if (origin?.isConnected && origin !== button && origin !== document.body) origin.focus({ preventScroll: true });
      if (document.activeElement === button) button.blur();
    });
  }
  function show(last = false, pointer = false): void {
    if (disabled || !options.length) return;
    cancelAnimationFrame(focusFrame);
    const selectedIndex = options.findIndex(option => option.value === value && !option.disabled);
    activeIndex = selectedIndex >= 0 ? selectedIndex : last ? options.findLastIndex(option => !option.disabled) : options.findIndex(option => !option.disabled);
    searchText = "";
    pointerOpened = pointer;
    expanded = true;
    trigger?.focus({ preventScroll: true });
  }
  function choose(idx: number, pointer = false): void {
    const option = options[idx];
    if (!option || option.disabled) return;
    close(pointer);
    // Opt-in: with data-ui-combo-skip-same-value on the document root, choosing the current value again changes nothing.
    if (option.value === value && document.documentElement.hasAttribute("data-ui-combo-skip-same-value")) return;
    onChange(option.value);
  }
  function navigate(event: KeyboardEvent): void {
    if (event.key === "Escape" && expanded && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      close(pointerOpened);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (performance.now() - searchedAt >= 700) searchText = "";
    if (event.key === "Tab") { close(); return; }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      if (!expanded) {
        show(event.key === "ArrowUp");
        if (event.key === "Home") activeIndex = options.findIndex(option => !option.disabled);
        else if (event.key === "End") activeIndex = options.findLastIndex(option => !option.disabled);
        return;
      }
      const enabled = options.map((option, idx) => option.disabled ? -1 : idx).filter(idx => idx >= 0);
      const direction = event.key === "ArrowUp" ? -1 : 1;
      const current = Math.max(enabled.indexOf(activeIndex), direction < 0 ? 0 : -1);
      activeIndex = event.key === "Home" ? enabled[0] ?? -1 : event.key === "End" ? enabled.at(-1) ?? -1 : enabled[(current + direction + enabled.length) % enabled.length] ?? -1;
      return;
    }
    if (event.key === "Enter" || event.key === " " && !searchText) {
      event.preventDefault();
      event.stopPropagation();
      if (expanded) choose(activeIndex);
      else show();
      return;
    }
    if (event.key.length !== 1) return;
    event.preventDefault();
    event.stopPropagation();
    if (!expanded) show();
    const now = performance.now();
    searchText = `${now - searchedAt < 700 ? searchText : ""}${event.key.toLocaleLowerCase()}`;
    searchedAt = now;
    const query = [...searchText].every(character => character === searchText[0]) ? searchText.charAt(0) : searchText;
    const start = query.length === 1 ? activeIndex + 1 : Math.max(0, activeIndex);
    for (let offset = 0; offset < options.length; offset += 1) {
      const idx = (start + offset) % options.length;
      const option = options[idx];
      if (option && !option.disabled && option.label.toLocaleLowerCase().startsWith(query)) { activeIndex = idx; break; }
    }
  }
  function scrollActive(): void {
    const option = listbox?.ownerDocument.getElementById(`${dropdownId}-option-${activeIndex}`);
    if (!listbox || !option) return;
    if (option.offsetTop < listbox.scrollTop) listbox.scrollTop = option.offsetTop;
    else if (option.offsetTop + option.offsetHeight > listbox.scrollTop + listbox.clientHeight) listbox.scrollTop = option.offsetTop + option.offsetHeight - listbox.clientHeight;
  }
  $effect(() => {
    const activeOption = options[activeIndex];
    if (disabled || !options.length) expanded = false;
    else if (expanded && (!activeOption || activeOption.disabled)) activeIndex = options.findIndex(option => !option.disabled);
  });
  $effect(() => {
    if (!expanded || !listbox || !trigger) return;
    const surface = listbox;
    const button = trigger;
    const document = button.ownerDocument;
    const window = document.defaultView ?? globalThis.window;
    const place = () => {
      if (!button.isConnected) { close(); return; }
      const scale = Number.parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
      const viewport = window.visualViewport;
      const boundary = button.closest<HTMLElement>('[role="dialog"]')?.getBoundingClientRect();
      const leftEdge = Math.max(viewport?.offsetLeft ?? 0, boundary?.left ?? 0) + 6;
      let topEdge = Math.max(viewport?.offsetTop ?? 0, boundary?.top ?? 0) + 6;
      const rightEdge = Math.min((viewport?.offsetLeft ?? 0) + (viewport?.width ?? window.innerWidth), boundary?.right ?? Infinity) - 6;
      let bottomEdge = Math.min((viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight), boundary?.bottom ?? Infinity) - 6;
      const bounds = button.getBoundingClientRect();
      const gap = 3 * scale;
      // The list stays inside its window. A window without enough room for the list does not limit it.
      if (Math.max(bottomEdge - bounds.bottom, bounds.top - topEdge) - gap < Math.min(options.length * 26 + 6, 320) * scale) {
        topEdge = (viewport?.offsetTop ?? 0) + 6;
        bottomEdge = (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight) - 6;
      }
      const below = Math.max(0, bottomEdge - bounds.bottom - gap);
      const above = Math.max(0, bounds.top - gap - topEdge);
      surface.style.setProperty("--ui-dropdown-anchor-width", `${Math.min(bounds.width, Math.max(0, rightEdge - leftEdge)) / scale}px`);
      surface.style.setProperty("--ui-dropdown-available-width", `${Math.max(0, rightEdge - leftEdge) / scale}px`);
      surface.style.setProperty("--ui-dropdown-available-height", `${Math.max(below, above) / scale}px`);
      const menu = surface.getBoundingClientRect();
      const openAbove = menu.height > below && above > below;
      const left = Math.max(leftEdge, Math.min(bounds.left, rightEdge - menu.width));
      const top = Math.max(topEdge, Math.min(openAbove ? bounds.top - gap - menu.height : bounds.bottom + gap, bottomEdge - menu.height));
      surface.style.left = `${left / scale}px`;
      surface.style.top = `${top / scale}px`;
      // A page can move the zero point of fixed elements, for example with scrollbar-gutter on both sides.
      const placed = surface.getBoundingClientRect();
      if (Math.abs(placed.left - left) > 0.5) surface.style.left = `${(2 * left - placed.left) / scale}px`;
      if (Math.abs(placed.top - top) > 0.5) surface.style.top = `${(2 * top - placed.top) / scale}px`;
      surface.style.visibility = "visible";
    };
    const unregister = registerOverlay(surface, () => close(pointerOpened));
    const observer = new ResizeObserver(place);
    observer.observe(surface);
    observer.observe(button);
    const frame = requestAnimationFrame(() => { place(); scrollActive(); });
    const outside = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || button.contains(event.target) || popupContains(surface, event.target)) return;
      queueMicrotask(() => { if (!event.defaultPrevented && surface.isConnected) close(); });
    };
    const blur = () => close();
    const viewport = window.visualViewport;
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    window.addEventListener("blur", blur);
    viewport?.addEventListener("resize", place);
    viewport?.addEventListener("scroll", place);
    return () => {
      unregister();
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      window.removeEventListener("blur", blur);
      viewport?.removeEventListener("resize", place);
      viewport?.removeEventListener("scroll", place);
    };
  });
  $effect(() => { if (expanded && listbox) { activeIndex; void tick().then(() => { if (expanded) scrollActive(); }); } });
  onMount(() => () => cancelAnimationFrame(focusFrame));
</script>

<UiButton variant="unstyled"
  class={`ui-dropdown karatala-select-trigger ${toolbar ? "is-toolbar" : ""} ${selected?.color ? "has-color" : ""} ${size ? `ui-size-${size}` : ""}`}
  style={selected?.color ? `--ui-dropdown-color: ${selected.color}` : undefined}
  role="combobox"
  aria-label={label}
  aria-haspopup="listbox"
  aria-expanded={expanded}
  aria-controls={expanded ? `${dropdownId}-options` : undefined}
  aria-activedescendant={expanded && activeIndex >= 0 ? `${dropdownId}-option-${activeIndex}` : undefined}
  data-state={expanded ? "open" : "closed"}
  disabled={disabled || !options.length}
  onpointerdown={event => { if (!expanded) { const active = event.currentTarget.ownerDocument.activeElement; pointerOrigin = active instanceof HTMLElement ? active : null; } }}
  onclick={event => { trigger = event.currentTarget; if (expanded) close(event.detail > 0); else show(false, event.detail > 0); }}
  onpointerup={() => { releasingPointer = true; requestAnimationFrame(() => requestAnimationFrame(() => releasingPointer = false)); }}
  onfocus={event => trigger = event.currentTarget}
  onblur={event => {
    if (expanded && releasingPointer && !(event.relatedTarget instanceof Node)) { event.currentTarget.focus({ preventScroll: true }); return; }
    if (!(event.relatedTarget instanceof Node) || !popupContains(listbox, event.relatedTarget)) close();
  }}
  onkeydown={navigate}>
  <span>{selected?.short ?? selected?.label ?? placeholder}</span>
  <DropdownChevron />
</UiButton>

{#if expanded}
  <Portal to={portalTarget}>
    <div
      id={`${dropdownId}-options`}
      bind:this={listbox}
      class="ui-dropdown-options karatala-select-menu"
      use:popupMotion
      class:is-toolbar={toolbar}
      role="listbox"
      aria-label={label}
      tabindex="-1"
      data-ui-overlay=""
      data-application-menu=""
      style="position:fixed;visibility:hidden"
      onpointerdown={event => event.preventDefault()}>
      {#each options as option, idx (option.value)}
        <div
          id={`${dropdownId}-option-${idx}`}
          role="option"
          class="karatala-select-option"
          tabindex="-1"
          data-value={option.value}
          aria-selected={option.value === value}
          aria-disabled={option.disabled || undefined}
          data-highlighted={activeIndex === idx ? "" : undefined}
          data-selected={option.value === value ? "" : undefined}
          data-disabled={option.disabled ? "" : undefined}
          onpointermove={event => { if (event.pointerType === "mouse" && !option.disabled) activeIndex = idx; }}
          onclick={event => choose(idx, event.detail > 0)}
          onkeydown={navigate}>
          {#if option.color}<span class="ui-dropdown-color-mark" style={`background: ${option.color}`} aria-hidden="true"></span>{/if}
          <span>{option.label}</span>
          {#if option.value === value}
            <UiCheckGlyph />
          {/if}
        </div>
      {/each}
    </div>
  </Portal>
{/if}
