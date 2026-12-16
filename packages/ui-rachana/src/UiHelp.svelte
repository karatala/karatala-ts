<script lang="ts">
  import UiButton from "@karatala/ui/UiButton.svelte";
  // The default glyph is the KoMandir help icon (a circled "i"), drawn as a filled path for UiIcon.
  const helpPath = "M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z";
  let { label, sections, path = helpPath, size, iconSize = 16 }: { label: string; sections: { title: string; text: string }[]; path?: string; size?: number; iconSize?: number } = $props();
</script>

<UiButton class="settings-control ui-help-button" variant="icon" filled={false} {path} {size} {iconSize} {label} data-ui-help={JSON.stringify(sections)} />

<style>
  /* Help has no button surface in any state; hover and focus change only the icon color. */
  :global(.ui-button.ui-help-button), :global(.ui-button.ui-help-button:hover:where([data-ui-hover="true"] *)), :global(.ui-button.ui-help-button:active) { background: transparent; }
  :global(.ui-button.ui-help-button) { color: var(--karatala-color-muted, var(--ui-text-muted, var(--karatala-color-muted))); }
  :global(.ui-button.ui-help-button:hover:where([data-ui-hover="true"] *)), :global(.ui-button.ui-help-button[aria-expanded="true"]) { color: var(--karatala-color-text, var(--ui-text, var(--karatala-color-text))); }
  :global(.ui-button.ui-button.ui-button.ui-icon-button.ui-icon-button.ui-help-button:is(:hover:where([data-ui-hover="true"] *), :focus-visible)) { filter: none; }
</style>