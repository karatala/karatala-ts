<script lang="ts">
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiIcon from "./UiIcon.svelte";
  import { uiIcons } from "./icons";
  let { active, label, onclick }: { active: boolean; label: string; onclick: () => void } = $props();
</script>

<span class="favorite-slot" class:is-favorite={active}>
  <UiButton variant="icon" {label} {active} {onclick}>
    <UiIcon path={uiIcons.star} size={active ? 18 : 13} />
  </UiButton>
</span>

<style>
  .favorite-slot { display: flex; flex: 0 0 24px; width: 24px; opacity: 0; }
  .favorite-slot.is-favorite, .favorite-slot:focus-within, :global([data-favorite-item]:is(:hover:where([data-ui-hover="true"] *), :focus-within, .is-selected)) .favorite-slot { opacity: 1; }
  .favorite-slot :global(button.ui-button.is-icon) { display: flex; align-items: center; justify-content: center; width: 24px; min-width: 24px; height: 22px; padding: 0; color: var(--ui-text-muted, var(--karatala-color-muted)); background: transparent; text-shadow: none; }
  .favorite-slot:not(.is-favorite) :global(svg) { fill: none; stroke: currentColor; stroke-width: 1.7; }
  .favorite-slot.is-favorite :global(button.ui-button.ui-button.ui-button.is-icon), .favorite-slot :global(button.ui-button.ui-button.ui-button.is-icon:hover:where([data-ui-hover="true"] *)), .favorite-slot :global(button.ui-button.ui-button.ui-button.is-icon:focus-visible) { color: var(--ui-favorite, #ffcc00); background: transparent; }
  /* A saved favorite is a full bright star. Its glow is a lighter tint of the star: a glow in the gold color itself looked like a muddy brown shadow on light surfaces. The Rachana icon button rule fades icons to .58, so the opacity is set here. */
  .favorite-slot.is-favorite :global(button.ui-button.ui-button.is-icon svg) { opacity: 1; filter: drop-shadow(0 0 2px color-mix(in srgb, currentColor 45%, white)); }
  /* The star has no surface: on mouse hover it glows in its own color. */
  .favorite-slot :global(button.ui-button.ui-button.ui-button.is-icon:hover:where([data-ui-hover="true"] *)) { filter: drop-shadow(0 0 3px color-mix(in srgb, currentColor 60%, white)); }
</style>
