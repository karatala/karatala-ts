<script lang="ts">
  import type { Snippet } from "svelte";
  import { provideButtonSurface } from "@karatala/ui/button-surface.ts";
  let { label, children, appearance = "default", gap, class: className = "" }: { label: string; children: Snippet; appearance?: "default" | "plain" | "primary"; gap?: number; class?: string } = $props();
  // The group draws one surface for its buttons (not plain), so UiButton fills icon-only buttons inside it.
  // svelte-ignore state_referenced_locally
  provideButtonSurface(appearance !== "plain");
</script>

<!-- A default group holds separate actions, so its buttons rise like keys; inside a tool container (palette, toolbar) they follow the tool kind. -->
<div class={`ui-segmented-control ui-segmented-group ${appearance === "default" ? "" : "is-" + appearance} ${className}`} role="group" aria-label={label} style:gap={gap === undefined ? undefined : `${gap}px`}>
  {@render children()}
</div>

<style>
  .ui-segmented-group { flex: 0 0 auto; align-items: center; }
  /* The legacy segmented rule clips its content; a group must not cut the 2 px rise of its buttons and tabs. */
  .ui-segmented-group.ui-segmented-group { overflow: visible; }
  /* Without a gap the buttons cover the whole group, so a group surface would only show as a light ring at the rounded corners. Primary groups keep it: their buttons have no fill of their own. */
  .ui-segmented-group.ui-segmented-group:not(.is-primary, [style*="gap"]) { background: transparent; }
  .ui-segmented-group.is-plain { --ui-segment-group-surface: transparent; --ui-segment-surface: transparent; --ui-segment-hover: transparent; --ui-segment-active: transparent; --ui-segment-active-hover: transparent; --ui-segment-text: var(--ui-text-muted); --ui-on-accent: var(--ui-accent); --karatala-color-on-accent: var(--ui-accent); --ui-control-hover-text: var(--ui-accent); --ui-focus-line: var(--ui-accent); }
  .ui-segmented-group.is-primary { --ui-segment-group-surface: var(--ui-primary-fill); --ui-segment-text: var(--ui-on-accent); --ui-segment-hover: var(--ui-primary-hover-fill); --ui-control-hover-text: var(--ui-on-accent); }
  .ui-segmented-group > :global(*) { flex: 0 0 auto; }
  .ui-segmented-group > :global(.ui-button:not(.is-fill-width)) { flex: 0 0 auto !important; }
  .ui-segmented-group > :global(.ui-segmented-control) { flex: 1 1 auto; border-radius: 0; background: transparent; }
  .ui-segmented-group :global(.ui-button), .ui-segmented-group :global(.ui-text-input) { border-radius: 0 !important; }
  /* The group does not clip raised segments, so the outer segments carry the group corners themselves. Plain groups have no surface and keep square segments. */
  .ui-segmented-group:not(.is-plain) > :global(:is(.ui-button, .ui-text-input, .ui-segmented-control):first-child) { border-start-start-radius: var(--karatala-radius-control, 4px) !important; border-end-start-radius: var(--karatala-radius-control, 4px) !important; }
  .ui-segmented-group:not(.is-plain) > :global(:is(.ui-button, .ui-text-input, .ui-segmented-control):last-child) { border-start-end-radius: var(--karatala-radius-control, 4px) !important; border-end-end-radius: var(--karatala-radius-control, 4px) !important; }
  .ui-segmented-group :global(.ui-button.is-icon:not(.is-fill-width)) { box-sizing: border-box; flex: 0 0 auto !important; width: var(--ui-tab-button-height, 26px); min-width: var(--ui-tab-button-height, 26px); max-width: var(--ui-tab-button-height, 26px); padding: 3px; }
</style>
