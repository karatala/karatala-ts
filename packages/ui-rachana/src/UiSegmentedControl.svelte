<script lang="ts">
  import UiSegmentedButton from "./UiSegmentedButton.svelte";
  import { swipeTabs } from "./swipe-tabs";

  let { label, options, value, clearValue, disabled = false, toolbar = false, compact = false, flat = false, vertical = false, columns, fillWidth = false, showLabels = false, labelMode, current, swipe = false, returnOnReselect = false, icons = {}, iconUrls = {}, texts = {}, onchange }: {
    label: string;
    options: readonly { label: string; value: string }[];
    value: string | null;
    clearValue?: string;
    disabled?: boolean;
    toolbar?: boolean;
    compact?: boolean;
    flat?: boolean;
    vertical?: boolean;
    columns?: number;
    fillWidth?: boolean;
    showLabels?: boolean;
    labelMode?: "all" | "icons" | "active";
    current?: "page";
    swipe?: boolean;
    returnOnReselect?: boolean;
    icons?: Readonly<Record<string, string>>;
    iconUrls?: Readonly<Record<string, string>>;
    texts?: Readonly<Record<string, string>>;
    onchange: (value: string) => void;
  } = $props();
  let previousValue: string | null = null;
  let lastValue: string | null = null;
  const visibleOptions = $derived(options.filter(option => option.value !== clearValue));
  const swipeOptions = $derived(swipe && !disabled ? { values: visibleOptions.map(option => option.value), value, onchange } : undefined);
  $effect(() => {
    if (returnOnReselect && value !== null && value !== lastValue) {
      previousValue = lastValue;
      lastValue = value;
    }
  });
  function selectOption(nextValue: string) {
    if (clearValue !== undefined && nextValue === value) {
      onchange(clearValue);
      return;
    }
    if (returnOnReselect && nextValue === value) {
      if (previousValue === null || !options.some(option => option.value === previousValue)) return;
      nextValue = previousValue;
    }
    onchange(nextValue);
  }
</script>

{#snippet buttons()}
  {#each visibleOptions as option (option.value)}
    <UiSegmentedButton
      {toolbar}
      {flat}
      labelMode={labelMode ?? (showLabels ? "all" : "icons")}
      {current}
      {fillWidth}
      data-ui-value={option.value}
      {disabled}
      label={compact ? `${label}: ${option.label}` : option.label}
      title={option.label}
      path={icons[option.value]}
      iconUrl={iconUrls[option.value]}
      text={texts[option.value] ?? option.label}
      active={value === option.value}
      onclick={() => selectOption(option.value)} />
  {/each}
{/snippet}

<!-- Segments are tabs: tool kind (light surface, no rise, no glow, accent when active). -->
<div
  use:swipeTabs={swipeOptions}
  class="ui-segmented-control ui-tool-grid"
  class:has-swipe={!!swipeOptions}
  class:is-compact={compact}
  class:is-vertical={vertical}
  class:is-grid={columns !== undefined}
  class:is-fill-width={fillWidth}
  style:--segment-columns={columns}
  class:has-many-options={compact && visibleOptions.length > 5}
  role="group"
  aria-label={label}>
  {@render buttons()}
</div>

<style>
  /* Tabs that are not compact each have their own fill and corners, so the control has no surface: it would only show as a light ring at the rounded corners. */
  .ui-segmented-control.ui-segmented-control:not(.is-compact) { overflow: visible; background: transparent; }
  .ui-segmented-control:not(.is-compact) > :global(.ui-button:first-child) { border-start-start-radius: var(--karatala-radius-control, 4px); border-end-start-radius: var(--karatala-radius-control, 4px); }
  .ui-segmented-control:not(.is-compact) > :global(.ui-button:last-child) { border-start-end-radius: var(--karatala-radius-control, 4px); border-end-end-radius: var(--karatala-radius-control, 4px); }
  .ui-segmented-control.is-vertical { flex-direction: column; }
  .ui-segmented-control.is-vertical:not(.is-compact) > :global(.ui-button:first-child) { border-radius: var(--karatala-radius-control, 4px) var(--karatala-radius-control, 4px) 0 0; }
  .ui-segmented-control.is-vertical:not(.is-compact) > :global(.ui-button:last-child) { border-radius: 0 0 var(--karatala-radius-control, 4px) var(--karatala-radius-control, 4px); }
  /* Tab kind: segments that are not compact, also flat ones. A light surface without glow. On hover a tab gets lighter and rises 2 px with an edge below, like a key; the active tab has the accent fill and also gets lighter on hover. Pressing moves it back down. */
  .ui-segmented-control:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button) { color: var(--karatala-color-text); background: var(--karatala-color-tool, color-mix(in srgb, var(--karatala-color-text) 6%, transparent)); filter: none; text-shadow: none; transition: transform 80ms ease-out, box-shadow 80ms ease-out; }
  .ui-segmented-control:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button:hover:where([data-ui-hover="true"] *):not(:disabled)) { background: var(--karatala-color-control-hover); transform: translateY(-2px); box-shadow: 0 2px 0 var(--karatala-color-edge, color-mix(in srgb, currentColor 35%, #808080)); filter: none; }
  .ui-segmented-control:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button:is([aria-pressed="true"], [aria-current="page"]):not(:disabled)) { color: var(--karatala-color-on-accent); background: var(--karatala-color-accent); }
  .ui-segmented-control:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button:is([aria-pressed="true"], [aria-current="page"]):hover:where([data-ui-hover="true"] *):not(:disabled)) { background: color-mix(in srgb, var(--karatala-color-accent) 82%, #fff); }
  .ui-segmented-control:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button:active:not(:disabled)) { transform: none; box-shadow: none; }
  /* A disabled tab uses the disabled button roles, so it does not look like an enabled tab with no selection. */
  .ui-segmented-control:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button:disabled) { color: var(--karatala-button-disabled-text, var(--karatala-color-muted)); background: var(--karatala-button-disabled-surface, var(--karatala-color-tool, color-mix(in srgb, var(--karatala-color-text) 6%, transparent))); }
  /* Vertical tabs rise sideways: 2 px to the left, away from the content on their right, with the 2 px edge on their right side. */
  .ui-segmented-control.is-vertical:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button:hover:where([data-ui-hover="true"] *):not(:disabled)) { transform: translateX(-2px); box-shadow: 2px 0 0 var(--karatala-color-edge, color-mix(in srgb, currentColor 35%, #808080)); }
  .ui-segmented-control.is-vertical:not(.is-compact) > :global(.ui-button.ui-button.ui-button.ui-button.ui-segmented-button:hover:where([data-ui-hover="true"] *):not(:disabled)::after) { top: 0; bottom: 0; left: auto; right: -2px; width: 2px; height: auto; animation: none; }
  @media (prefers-reduced-motion: reduce) { .ui-segmented-control > :global(.ui-button.ui-segmented-button) { transition: none; } }
  .has-swipe { touch-action: pan-y; user-select: none; }
  .ui-segmented-control.is-fill-width { width: 100%; }
  .ui-segmented-control.is-grid { display: grid !important; grid-template-columns: repeat(var(--segment-columns), minmax(0, 1fr)); grid-auto-rows: 1fr; width: 100%; }
  .is-grid :global(.ui-button.ui-segmented-button:not(.is-square)) { width: 100%; min-width: 0; max-width: 100%; height: auto; min-height: var(--ui-tab-button-height, 26px); white-space: normal; }
</style>
