<script lang="ts">
  import type { Snippet } from "svelte";
  import { provideButtonSurface } from "./button-surface.ts";
  /** scrollable: the group can be narrower than its buttons and scrolls sideways. hover: "lift" raises a hovered segment like a button; "color" only changes its surface. indicator: "line" (opt-in, with appearance="plain") marks the chosen segment with a 2 px accent line at its bottom, as a simple tab row. shape: "pill" (opt-in) is a rounded group on its own surface with flat segments; even (with pill) gives every segment the same cell width and moves the content of the two edge cells to their optical center; see AGENTS.md. */
  let { label, children, appearance = "default", gap, split, hover = "lift", scrollable = false, indicator, shape, even = false, size, class: className = "" }: { label: string; children: Snippet; appearance?: "default" | "plain" | "primary"; gap?: number; /** true cuts the background between the segments, false joins them. */ split?: boolean; hover?: "lift" | "color"; scrollable?: boolean; indicator?: "line"; shape?: "pill"; even?: boolean; /** A named control size of sizes.css: the height and the icon size follow it. */ size?: "small" | "medium" | "large"; class?: string } = $props();
  // The group draws one surface for its buttons (not plain), so UiButton fills icon-only buttons inside it.
  // svelte-ignore state_referenced_locally
  provideButtonSurface(appearance !== "plain");
</script>

<!-- A default group holds separate actions, so its buttons rise like keys; inside a tool container (palette, toolbar) they follow the tool kind. -->
<div class={`ui-segmented-control ui-segmented-group ${appearance === "default" ? "" : "is-" + appearance} ${hover === "color" ? "is-hover-color" : ""} ${split === undefined ? "" : split ? "is-split" : "is-joined"} ${scrollable ? "is-scrollable" : ""} ${indicator === "line" ? "is-indicator-line" : ""} ${shape === "pill" ? "is-pill" : ""} ${shape === "pill" && even ? "is-even" : ""} ${size ? `ui-size-${size}` : ""} ${className}`} role="group" aria-label={label} style:gap={gap === undefined ? undefined : `${gap}px`}>
  {@render children()}
</div>

<style>
  /* The base has no weight, so a theme or a page can place the group. */
  :global(:where(.ui-segmented-group)) { display: inline-flex; }
  .ui-segmented-group { flex: 0 0 auto; align-items: center; }
  /* split cuts the background between the segments with a 1 px gap; split={false} joins them. Without the prop the container keeps its own gap. */
  .ui-segmented-control.ui-segmented-control.is-split { gap: 1px; background: transparent; }
  .ui-segmented-control.ui-segmented-control.is-joined { gap: 0; }
  /* The legacy segmented rule clips its content; a group must not cut the 2 px rise of its buttons and tabs. */
  .ui-segmented-group.ui-segmented-group { overflow: visible; }
  /* A scroll box cuts off anything outside it. This room above and below keeps a raised button visible; the negative margin keeps the layout size unchanged. */
  .ui-segmented-group.ui-segmented-group.is-scrollable { flex-shrink: 1; min-width: 0; max-width: 100%; overflow: auto hidden; padding-block: 2px 3px; margin-block: -2px -3px; }
  /* Without a gap the buttons cover the whole group, so a group surface would only show as a light ring at the rounded corners. Primary groups keep it: their buttons have no fill of their own. */
  .ui-segmented-group.ui-segmented-group:not(.is-primary, [style*="gap"]) { background: transparent; }
  .ui-segmented-group.is-plain { --ui-segment-group-surface: transparent; --ui-segment-surface: transparent; --ui-segment-hover: transparent; --ui-segment-active: transparent; --ui-segment-active-hover: transparent; --ui-segment-text: var(--karatala-color-muted); --karatala-color-on-accent: var(--karatala-color-focus); --karatala-color-on-neutral: var(--karatala-color-focus); --ui-focus-line: var(--karatala-color-focus); }
  /* indicator="line" (Shravanam recording details tabs, 2026-12-28): the chosen segment has a 2 px accent line at its bottom. It is a background image, so the text does not move when the choice changes and no pseudo-element of the button (focus line, touch zone) is used. Without the prop nothing changes. */
  .ui-segmented-group.is-plain.is-indicator-line > :global(.ui-button.ui-button.ui-button.ui-button[aria-pressed="true"]) { background-image: linear-gradient(var(--karatala-color-accent), var(--karatala-color-accent)); background-size: 100% 2px; background-position: bottom; background-repeat: no-repeat; }
  .ui-segmented-group.is-primary { --ui-segment-group-surface: var(--karatala-color-accent); --ui-segment-text: var(--karatala-color-on-accent); --ui-segment-hover: var(--karatala-color-accent-hover); --karatala-color-on-neutral: var(--karatala-color-on-accent); }
  .ui-segmented-group > :global(*) { flex: 0 0 auto; }
  /* hover="color": the hovered segment keeps its place and only changes its surface (Shravanam): no rise, edge or glow. The doubled classes win over the rise of tabs that are not compact and over the glow of ghost icon buttons. The default "lift" uses the shared button rise with its edge. */
  :global(.ui-segmented-control.ui-segmented-control.is-hover-color .ui-button.ui-button.ui-button.ui-button.ui-button.ui-button:not(:disabled)) { transform: none; translate: none; box-shadow: none; filter: none; }
  :global(.ui-segmented-control.is-hover-color .ui-button.ui-button.ui-button:not(:disabled, :focus-visible)::after) { content: none; }
  /* A segment that does not move must show hover by its surface, also when it is selected. The inset fill lies over any segment color, so no theme rule can hide it. */
  :global(.ui-segmented-control.ui-segmented-control.is-hover-color:not(.is-plain) .ui-button.ui-button.ui-button.ui-button.ui-button.ui-button:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *):not(:disabled)) { box-shadow: inset 0 0 0 100vmax color-mix(in srgb, currentColor 16%, transparent); }
  .ui-segmented-group > :global(.ui-button:not(.is-fill-width)) { flex: 0 0 auto !important; }
  .ui-segmented-group > :global(.ui-segmented-control) { flex: 1 1 auto; border-radius: 0; background: transparent; }
  .ui-segmented-group :global(.ui-button), .ui-segmented-group :global(.ui-text-input) { border-radius: 0 !important; }
  /* The group does not clip raised segments, so the outer segments carry the group corners themselves. Plain groups have no surface and keep square segments. */
  .ui-segmented-group:not(.is-plain) > :global(:is(.ui-button, .ui-text-input, .ui-segmented-control):first-child) { border-start-start-radius: var(--karatala-radius-control, 4px) !important; border-end-start-radius: var(--karatala-radius-control, 4px) !important; }
  .ui-segmented-group:not(.is-plain) > :global(:is(.ui-button, .ui-text-input, .ui-segmented-control):last-child) { border-start-end-radius: var(--karatala-radius-control, 4px) !important; border-end-end-radius: var(--karatala-radius-control, 4px) !important; }
  /*
   * shape="pill" (opt-in, Shravanam player 2026-12-29): the group has its own rounded surface and inner padding, and its segments are flat on it, with icons at full strength. A pressed segment keeps the shared accent fill with on-accent text, at the full group height; with even it has the group rounding at the group edge and square corners inside; without even every segment is round. A hovered segment gets the group surface mixed with 16% of the text color, so a colored group keeps its color.
   * Variables: --ui-segment-pill-radius (999px), --ui-segment-pill-surface (the field color), --ui-segment-pill-padding (0 4px), --ui-segment-pill-gap (0), --ui-segment-pill-height (the height of the segments; unset keeps their size). A wrapper with the class ui-segment-part (an anchor around a button) is a segment too. Circle buttons keep their shape and size. Groups without the prop do not change.
   */
  .ui-segmented-group.ui-segmented-group.ui-segmented-group.is-pill { --ui-segment-text: var(--karatala-color-text); --ui-segment-surface-hover: color-mix(in srgb, var(--karatala-color-text) 16%, var(--ui-segment-pill-surface, var(--karatala-color-field))); --ui-segment-surface-pressed: color-mix(in srgb, var(--karatala-color-text) 24%, var(--ui-segment-pill-surface, var(--karatala-color-field))); align-items: center; gap: var(--ui-segment-pill-gap, 0px); padding: var(--ui-segment-pill-padding, 0 4px); border-radius: var(--ui-segment-pill-radius, 999px); background: var(--ui-segment-pill-surface, var(--karatala-color-field)); }
  .ui-segmented-group.is-pill > :global(.ui-segment-part) { display: flex; }
  .ui-segmented-group.is-pill > :global(:is(.ui-button, .ui-segment-part) .ui-button), .ui-segmented-group.is-pill > :global(.ui-button) { box-shadow: none; }
  .ui-segmented-group.is-pill :global(.ui-button.ui-button.ui-button.ui-button:not(.is-circle)) { height: var(--ui-segment-pill-height, var(--ui-tab-button-height)) !important; min-height: var(--ui-segment-pill-height, var(--ui-tab-button-height)) !important; }
  .ui-segmented-group.is-pill :global(.ui-button.ui-button.ui-button:not([aria-pressed="true"], .is-primary)) { background: transparent !important; color: var(--karatala-color-text) !important; }
  .ui-segmented-group.is-pill :global(.ui-button:not(.is-primary) svg) { opacity: 1; }
  .ui-segmented-group.is-pill > :global(:is(.ui-button:not(.is-circle), .ui-segment-part):first-child), .ui-segmented-group.is-pill > :global(.ui-segment-part:first-child .ui-button) { border-start-start-radius: var(--ui-segment-pill-radius, 999px) !important; border-end-start-radius: var(--ui-segment-pill-radius, 999px) !important; }
  .ui-segmented-group.is-pill > :global(:is(.ui-button:not(.is-circle), .ui-segment-part):last-child), .ui-segmented-group.is-pill > :global(.ui-segment-part:last-child .ui-button) { border-start-end-radius: var(--ui-segment-pill-radius, 999px) !important; border-end-end-radius: var(--ui-segment-pill-radius, 999px) !important; }
  .ui-segmented-group.is-pill :global(.ui-button.ui-button.is-circle) { border-radius: 50% !important; }
  /* Without even the segments stand apart, so each one has its own round shape: a hovered segment is a circle or a pill, not a half of one. */
  .ui-segmented-group.is-pill:not(.is-even) > :global(.ui-button.ui-button.ui-button:not(.is-circle)) { border-radius: var(--ui-segment-pill-radius, 999px) !important; }
  /* even: equal cells without gaps; the rounded edge takes visible room, so the content of an edge cell moves a little toward the group middle. */
  .ui-segmented-group.ui-segmented-group.is-pill.is-even { gap: 0; padding: 0; }
  .ui-segmented-group.is-pill.is-even > :global(.ui-button.ui-button.ui-button:not(.is-circle)), .ui-segmented-group.is-pill.is-even > :global(.ui-segment-part .ui-button.ui-button.ui-button) { box-sizing: border-box; width: var(--ui-segment-pill-cell, 40px) !important; min-width: var(--ui-segment-pill-cell, 40px) !important; max-width: none !important; padding-inline: 0 !important; justify-content: center; }
  .ui-segmented-group.is-pill.is-even > :global(.ui-button.ui-button.ui-button.ui-button:first-child), .ui-segmented-group.is-pill.is-even > :global(.ui-segment-part:first-child .ui-button.ui-button.ui-button.ui-button) { padding-inline-start: var(--ui-segment-pill-edge-shift, 4px) !important; }
  .ui-segmented-group.is-pill.is-even > :global(.ui-button.ui-button.ui-button.ui-button:last-child), .ui-segmented-group.is-pill.is-even > :global(.ui-segment-part:last-child .ui-button.ui-button.ui-button.ui-button) { padding-inline-end: var(--ui-segment-pill-edge-shift, 4px) !important; }
  .ui-segmented-group :global(.ui-button.is-icon:not(.is-fill-width)) { box-sizing: border-box; flex: 0 0 auto !important; width: var(--ui-tab-button-height, 26px); min-width: var(--ui-tab-button-height, 26px); max-width: var(--ui-tab-button-height, 26px); padding: 3px; }
</style>
