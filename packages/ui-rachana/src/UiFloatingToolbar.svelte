<script lang="ts">
  import type { Snippet } from "svelte";

  let { label, children }: { label: string; children: Snippet } = $props();
</script>

<div class="floating-toolbar" role="toolbar" aria-label={label}>
  {@render children()}
</div>

<style>
  .floating-toolbar { position: absolute; z-index: 5; inset-inline-end: 14px; inset-block-start: 14px; display: flex; flex-direction: column; gap: 4px; padding: 4px; background: var(--ui-menu-surface, var(--karatala-color-popup)); border-radius: 6px; box-shadow: 0 4px 16px #0005; }
  /* Icons sit in the exact center of each square button. A right click on a button shows its tooltip; a data-ui-tooltip-detail description adds help text, like Rachana palette buttons. */
  .floating-toolbar :global(.ui-button.is-icon) { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; width: var(--ui-tab-button-height, 26px); min-width: var(--ui-tab-button-height, 26px); height: var(--ui-tab-button-height, 26px); padding: 0; background: transparent; }
  .floating-toolbar :global(.ui-button.is-icon > svg) { display: block; flex: 0 0 auto; margin: 0; }
  @media (max-width: 600px) {
    .floating-toolbar { position: relative; inset: auto; flex-direction: row; flex: 0 0 auto; align-self: flex-end; gap: 0; margin: 4px 6px; padding: 2px; }
  }
</style>
