<script lang="ts">
  import type { Snippet } from "svelte";
  let { label, children, appearance = "default", gap, class: className = "" }: { label: string; children: Snippet; appearance?: "default" | "plain" | "primary"; gap?: number; class?: string } = $props();
</script>

<div class={`ui-segmented-control ui-segmented-group ${appearance === "default" ? "" : "is-" + appearance} ${className}`} role="group" aria-label={label} style:gap={gap === undefined ? undefined : `${gap}px`}>
  {@render children()}
</div>

<style>
  .ui-segmented-group { flex: 0 0 auto; align-items: center; }
  .ui-segmented-group.is-plain { --ui-segment-group-surface: transparent; --ui-segment-surface: transparent; --ui-segment-hover: transparent; --ui-segment-active: transparent; --ui-segment-active-hover: transparent; --ui-segment-text: var(--ui-text-muted); --ui-on-accent: var(--ui-accent); --karatala-color-on-accent: var(--ui-accent); --ui-control-hover-text: var(--ui-accent); }
  .ui-segmented-group.is-primary { --ui-segment-group-surface: var(--ui-primary-fill); --ui-segment-text: var(--ui-on-accent); --ui-segment-hover: var(--ui-primary-hover-fill); --ui-control-hover-text: var(--ui-on-accent); }
  .ui-segmented-group > :global(*) { flex: 0 0 auto; }
  .ui-segmented-group > :global(.ui-button:not(.is-fill-width)) { flex: 0 0 auto !important; }
  .ui-segmented-group > :global(.ui-segmented-control) { flex: 1 1 auto; border-radius: 0; background: transparent; }
  .ui-segmented-group :global(.ui-button), .ui-segmented-group :global(.ui-text-input) { border-radius: 0 !important; }
  .ui-segmented-group :global(.ui-button.is-icon:not(.is-fill-width)) { box-sizing: border-box; flex: 0 0 auto !important; width: var(--ui-tab-button-height, 26px); min-width: var(--ui-tab-button-height, 26px); max-width: var(--ui-tab-button-height, 26px); padding: 3px; }
</style>
