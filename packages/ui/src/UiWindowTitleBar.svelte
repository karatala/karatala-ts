<script lang="ts">
  import type { Snippet } from "svelte";
  import UiButton from "./UiButton.svelte";
  // One header layout for all windows: start buttons, title, end actions and buttons, then the close cross last. titleAlign="center" puts the heading in the middle column.
  let { heading, center, actions, trailingDrag, start, children, titleAlign = "start", onclose, closeLabel = "Close" }: { heading: Snippet; center?: Snippet; actions?: Snippet; trailingDrag?: Snippet; start?: Snippet; children?: Snippet; titleAlign?: "start" | "center"; onclose?: () => void; closeLabel?: string } = $props();
  const centered = $derived(Boolean(center) || titleAlign === "center");
</script>

{#snippet close()}
  {#if onclose}<UiButton variant="icon" filled={false} class="window-heading-close" label={closeLabel} onclick={onclose}><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z" /></svg></UiButton>{/if}
{/snippet}

<header class="window-heading" class:has-center={centered}>
  {#if centered}
    {#if center}{@render start?.()}{@render heading()}{:else}<div class="window-heading-start">{@render start?.()}</div>{/if}
    <div class="window-heading-center">{#if center}{@render center()}{:else}{@render heading()}{/if}</div>
    <div class="window-heading-controls">
      {#if trailingDrag}<div class="window-heading-trailing-drag">{@render trailingDrag()}</div>{/if}
      {#if actions}
        <div class="window-heading-actions">
          {@render actions()}
        </div>
      {/if}
      <div class="window-heading-buttons">{@render children?.()}{@render close()}</div>
    </div>
  {:else}
    {@render start?.()}
    {@render heading()}
    {#if actions}
      <div class="window-heading-actions">
        {@render actions()}
      </div>
    {/if}
    <span class="window-heading-spacer"></span>
    {@render children?.()}
    {@render close()}
  {/if}
</header>

<style>
  .window-heading { display: flex; flex: 0 0 34px; align-items: center; gap: 3px; padding: 3px 5px; background: var(--karatala-color-background); }
  .window-heading.has-center { display: grid; grid-template-columns: minmax(84px, 1fr) min(360px, 45%) minmax(84px, 1fr); column-gap: 0; }
  .window-heading-start { display: flex; align-items: center; gap: 3px; min-width: 0; }
  .window-heading-center { min-width: 0; }
  .window-heading-start + .window-heading-center { display: flex; justify-content: center; }
  .window-heading-actions { flex: 0 1 auto; min-width: 0; max-width: min(75%, calc(100% - 180px)); overflow: auto hidden; scrollbar-width: none; }
  .window-heading-controls { display: flex; align-items: center; align-self: stretch; justify-content: flex-end; }
  .window-heading-buttons { display: flex; align-items: center; gap: 3px; }
  /* Free space goes before the end buttons, so they and the close cross sit at the right edge. */
  .window-heading-spacer { margin-inline-start: auto; }
  .window-heading-trailing-drag { display: flex; flex: 1; min-width: 0; align-self: stretch; }
  /* Header buttons are icons without a surface: transparent in every state, no rise, and they glow on mouse hover. The close cross is red. */
  .window-heading :global(.ui-icon-button.ui-icon-button.ui-icon-button), .window-heading :global(.ui-icon-button.ui-icon-button.ui-icon-button:is(:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *), :active, :focus)) { background: transparent; box-shadow: none; transform: none; }
  .window-heading :global(.ui-icon-button.ui-icon-button.ui-icon-button:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *):not(:disabled)) { filter: drop-shadow(0 0 4px color-mix(in srgb, currentColor 80%, transparent)); }
  .window-heading :global(.ui-icon-button.ui-icon-button.ui-icon-button.window-heading-close) { color: var(--ui-close, var(--delete, #ff3b36)); }
</style>
