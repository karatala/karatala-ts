<script module lang="ts">
  import type { IconName } from "./host";
  /** Without labelMode a segment shows its icon, or its text when text is given or there is no icon. icon is a host icon name; path and iconUrl are the other icon sources. */
  export interface SegmentOption<Value extends string = string> { value: Value; label: string; icon?: IconName; path?: string; iconUrl?: string; text?: string; disabled?: boolean }
</script>

<script lang="ts" generics="Value extends string">
  import UiSegmentedButton from "./UiSegmentedButton.svelte";
  import { swipeTabs } from "./swipe-tabs.ts";

  let { label, options, value, clearValue, disabled = false, toolbar = false, compact = false, flat = false, vertical = false, columns, fillWidth = false, labelMode, current, swipe = false, returnOnReselect = false, split = true, hover = "lift", arrowKeys = true, scrollable = true, size, onChange }: {
    label: string;
    options: readonly SegmentOption<Value>[];
    value: Value | null;
    clearValue?: Value;
    disabled?: boolean;
    toolbar?: boolean;
    compact?: boolean;
    flat?: boolean;
    vertical?: boolean;
    columns?: number;
    fillWidth?: boolean;
    labelMode?: "all" | "icons" | "active";
    current?: "page";
    swipe?: boolean;
    returnOnReselect?: boolean;
    /** true cuts the background between the segments with a 1 px gap, false joins them, null keeps the gap of the container. */
    split?: boolean | null;
    /** "lift" raises a hovered segment like a button; "color" only changes its surface. */
    hover?: "lift" | "color";
    /** true: a radio group with one Tab stop, where arrows, Home and End choose. false: ordinary toggle buttons, for an application that uses the arrow keys itself. */
    arrowKeys?: boolean;
    /** true scrolls the segments sideways when the place is too narrow. */
    scrollable?: boolean;
    /** A named control size of sizes.css: the height and the icon size follow it. */
    size?: "small" | "medium" | "large";
    onChange: (value: Value) => void;
  } = $props();
  let previousValue: Value | null = null;
  let lastValue: Value | null = null;
  const visibleOptions = $derived(options.filter(option => option.value !== clearValue));
  const swipeOptions = $derived(swipe && !disabled ? { values: visibleOptions.map(option => option.value), value, onchange: (next: string) => onChange(next as Value) } : undefined);
  const tabValue = $derived(visibleOptions.find(option => option.value === value && !option.disabled)?.value ?? visibleOptions.find(option => !option.disabled)?.value);
  $effect(() => {
    if (returnOnReselect && value !== null && value !== lastValue) {
      previousValue = lastValue;
      lastValue = value;
    }
  });
  function selectOption(nextValue: Value) {
    if (clearValue !== undefined && nextValue === value) {
      onChange(clearValue);
      return;
    }
    if (returnOnReselect && nextValue === value) {
      if (previousValue === null || !options.some(option => option.value === previousValue)) return;
      nextValue = previousValue;
    }
    onChange(nextValue);
  }
  function navigate(event: KeyboardEvent, current: Value): void {
    if (event.altKey || event.ctrlKey || event.metaKey || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    const button = event.currentTarget as HTMLButtonElement;
    if (button.matches(":disabled")) return;
    const enabled = visibleOptions.filter(option => !option.disabled);
    const position = enabled.findIndex(option => option.value === current);
    const next = event.key === "Home" ? 0 : event.key === "End" ? enabled.length - 1 : (position + (event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1) + enabled.length) % enabled.length;
    event.preventDefault();
    event.stopPropagation();
    button.parentElement?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")[next]?.focus();
    if (enabled[next]) onChange(enabled[next].value);
  }
</script>

<!-- Segments are tabs: tool kind (light surface, no glow, accent when active). -->
<div
  use:swipeTabs={swipeOptions}
  class={`ui-segmented-control ui-tool-grid ${size ? `ui-size-${size}` : ""}`}
  class:has-swipe={!!swipeOptions}
  class:is-compact={compact}
  class:is-opposite={compact && visibleOptions.length === 2}
  class:is-hover-color={hover === "color"}
  class:is-split={split === true}
  class:is-joined={split === false}
  class:is-scrollable={scrollable}
  class:is-vertical={vertical}
  class:is-grid={columns !== undefined}
  class:is-fill-width={fillWidth}
  style:--segment-columns={columns}
  class:has-many-options={compact && visibleOptions.length > 5}
  role={arrowKeys ? "radiogroup" : "group"}
  aria-label={label}
  aria-disabled={arrowKeys ? disabled : undefined}>
  {#each visibleOptions as option (option.value)}
    <UiSegmentedButton
      {...arrowKeys ? { role: "radio", "aria-checked": value === option.value, "data-tooltip-always": true, tabindex: option.value === tabValue ? 0 : -1, onkeydown: (event: KeyboardEvent) => navigate(event, option.value) } : { active: value === option.value, current }}
      {toolbar}
      {flat}
      {labelMode}
      {fillWidth}
      data-ui-value={option.value}
      disabled={disabled || option.disabled}
      label={compact ? `${label}: ${option.label}` : option.label}
      title={option.label}
      icon={option.icon}
      path={option.path}
      iconUrl={option.iconUrl}
      text={option.text ?? (labelMode || !(option.icon || option.path || option.iconUrl) ? option.label : undefined)}
      onclick={() => selectOption(option.value)} />
  {/each}
</div>

<style>
  /* The base has no weight, so a theme or a page can place the control. */
  :global(:where(.ui-segmented-control)) { display: inline-flex; }
  :global(.ui-segmented-control > .ui-button) { border-radius: 0; }
  /* The group scrolls sideways when it is too narrow, and a scroll box cuts off anything outside it. This room above and below keeps a raised segment and its edge visible; the negative margin keeps the layout size unchanged. */
  :global(:where(.ui-segmented-control.is-scrollable)) { flex: 0 0 auto; min-width: 0; max-width: 100%; overflow-x: auto; align-self: start; }
  .is-scrollable { padding-block: 2px 3px; margin-block: -2px -3px; }
  :global(:where(.ui-segmented-control.is-scrollable) > .ui-button.ui-button) { flex: 1 0 auto; white-space: nowrap; }
  /* split cuts the background between the segments with a 1 px gap; split={false} joins them. Without the prop the container keeps its own gap. */
  .ui-segmented-control.ui-segmented-control.is-split { gap: 1px; background: transparent; }
  .ui-segmented-control.ui-segmented-control.is-joined { gap: 0; }
  /* hover="color": the hovered segment keeps its place and only changes its surface (Shravanam): no rise, edge or glow. The doubled classes win over the rise of tabs that are not compact and over the glow of ghost icon buttons. The default "lift" uses the shared button rise with its edge. */
  :global(.ui-segmented-control.ui-segmented-control.is-hover-color .ui-button.ui-button.ui-button.ui-button.ui-button.ui-button:not(:disabled)) { transform: none; translate: none; box-shadow: none; filter: none; }
  :global(.ui-segmented-control.is-hover-color .ui-button.ui-button.ui-button:not(:disabled, :focus-visible)::after) { content: none; }
  /* A segment that does not move must show hover by its surface, also when it is selected. The inset fill lies over any segment color, so no theme rule can hide it. */
  :global(.ui-segmented-control.ui-segmented-control.is-hover-color:not(.is-plain) .ui-button.ui-button.ui-button.ui-button.ui-button.ui-button:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *):not(:disabled)) { box-shadow: inset 0 0 0 100vmax color-mix(in srgb, currentColor 16%, transparent); }
  /* Tabs that are not compact each have their own fill and corners, so the control has no surface: it would only show as a light ring at the rounded corners. */
  .ui-segmented-control.ui-segmented-control:not(.is-compact) { background: transparent; }
  .ui-segmented-control.ui-segmented-control:not(.is-compact, .is-scrollable) { overflow: visible; }
  .ui-segmented-control:not(.is-compact) > :global(.ui-button:first-child) { border-start-start-radius: var(--karatala-radius-control, 4px); border-end-start-radius: var(--karatala-radius-control, 4px); }
  .ui-segmented-control:not(.is-compact) > :global(.ui-button:last-child) { border-start-end-radius: var(--karatala-radius-control, 4px); border-end-end-radius: var(--karatala-radius-control, 4px); }
  .ui-segmented-control.is-vertical { flex-direction: column; }
  .ui-segmented-control.is-vertical:not(.is-compact) > :global(.ui-button:first-child) { border-radius: var(--karatala-radius-control, 4px) var(--karatala-radius-control, 4px) 0 0; }
  .ui-segmented-control.is-vertical:not(.is-compact) > :global(.ui-button:last-child) { border-radius: 0 0 var(--karatala-radius-control, 4px) var(--karatala-radius-control, 4px); }
  /* An inactive tab uses the button roles of the theme (the same fill and text as an ordinary button), so it stays visible without a group surface under it. On hover its own fill gets only a little lighter (12% of the button text), not the much lighter control hover color. */
  /* Tab kind: segments that are not compact, also flat ones. A light surface without glow. On hover a tab gets lighter and rises 2 px with an edge below, like a key; the active tab has the accent fill and also gets lighter on hover. Pressing moves it back down. */
  .ui-segmented-control:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button) { color: var(--karatala-color-on-neutral); background: var(--karatala-color-neutral); filter: none; text-shadow: none; transition: transform 80ms ease-out, box-shadow 80ms ease-out; }
  .ui-segmented-control:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *):not(:disabled)) { background: color-mix(in srgb, var(--karatala-color-neutral), var(--karatala-color-on-neutral) 12%); transform: translateY(-2px); box-shadow: 0 2px 0 var(--karatala-color-edge); filter: none; }
  .ui-segmented-control:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button:is([aria-pressed="true"], [aria-checked="true"], [aria-current="page"]):not(:disabled)) { color: var(--karatala-color-on-accent); background: var(--karatala-color-accent); }
  .ui-segmented-control:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button:is([aria-pressed="true"], [aria-checked="true"], [aria-current="page"]):hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *):not(:disabled)) { background: color-mix(in srgb, var(--karatala-color-accent) 82%, #fff); }
  .ui-segmented-control:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button:active:not(:disabled)) { transform: none; box-shadow: none; }
  /* A disabled tab uses the disabled button roles, so it does not look like an enabled tab with no selection. */
  .ui-segmented-control:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button:disabled) { color: var(--karatala-color-on-disabled); background: var(--karatala-color-disabled); }
  /* Vertical tabs rise sideways: 2 px to the left, away from the content on their right, with the 2 px edge on their right side. */
  .ui-segmented-control.is-vertical:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *):not(:disabled)) { transform: translateX(-2px); box-shadow: 2px 0 0 var(--karatala-color-edge); }
  .ui-segmented-control.is-vertical:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *):not(:disabled)::after) { top: 0; bottom: 0; left: auto; right: -2px; width: 2px; height: auto; animation: none; }
  @media (prefers-reduced-motion: reduce) { .ui-segmented-control > :global(.ui-button.ui-segmented-button) { transition: none; } }
  .has-swipe { touch-action: pan-y; user-select: none; }
  .ui-segmented-control.is-fill-width { width: 100%; }
  .ui-segmented-control.is-grid { display: grid !important; grid-template-columns: repeat(var(--segment-columns), minmax(0, 1fr)); grid-auto-rows: 1fr; width: 100%; }
  .is-grid :global(.ui-button.ui-segmented-button:not(.is-square)) { width: 100%; min-width: 0; max-width: 100%; height: auto; min-height: var(--ui-tab-button-height, 26px); white-space: normal; }
</style>
