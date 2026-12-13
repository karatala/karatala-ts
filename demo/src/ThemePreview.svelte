<script lang="ts">
  import { onMount, type Component } from "svelte";
  import { themeExamples } from "./theme-examples";
  import "./focus-review.css";
  let { variant }: { variant: string } = $props();
  const parameters = new URLSearchParams(window.location.search);
  const palettes = themeExamples.find(example => example.variant === variant)?.palettes;
  const initialPalette = palettes?.find(palette => palette.value === parameters.get("palette"))?.value ?? palettes?.[0].value;
  const compact = parameters.get("compact") === "1";
  let Example = $state<Component<{ initialPalette?: string; compact?: boolean }>>();
  let failed = $state(false);
  onMount(() => {
    let disposed = false;
    const load = variant === "rachana" ? import("./RachanaTheme.svelte") : import("./KomandirTheme.svelte");
    void load.then(module => { if (!disposed) Example = module.default; }).catch(error => { if (!disposed) failed = true; console.error(error); });
    return () => { disposed = true; };
  });
</script>

{#if Example}<div class:compact><Example {initialPalette} {compact} /></div>{:else}<p class="preview-loading" role="status">{failed ? "Could not load the theme example. Reload the page." : "Loading theme example…"}</p>{/if}

<style>
  :global(.theme-case) { padding: 18px; font: 12px Tahoma, "Segoe UI", sans-serif; color: var(--karatala-color-text); background: var(--karatala-color-background); min-height: 100vh; }
  :global(.theme-row) { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-block: 12px; }
  :global(.theme-row .ui-text-input) { max-width: 150px; }
  :global(.theme-row .ui-select), :global(.theme-row .ui-dropdown) { max-width: 260px; }
  :global(.theme-status) { display: block; block-size: 4em; overflow: auto; margin-top: 16px; color: var(--karatala-color-muted); }
  .compact :global(.theme-case) { padding: 8px 10px; height: auto; min-height: 0; max-height: none; overflow: visible; }
  .compact :global(.theme-row) { gap: 6px; margin-block: 6px; }
  .compact :global(.theme-row:first-child) { margin-top: 0; }
  .compact :global(.theme-row .ui-select), .compact :global(.theme-row .ui-dropdown) { max-width: 180px; }
  .compact :global(.theme-row .ui-text-input) { max-width: 130px; }
  /* A check button is as wide as its label, as in KoMandir, not the whole row. */
  :global([data-appearance] .theme-row > .ui-checkbox-button.ui-button.is-control.ui-button) { width: auto; }
  .compact :global(.theme-status) { block-size: 2.7em; margin-top: 6px; }
  :global(.theme-popup-sample.ui-mini-popup) { position: static; width: 100%; max-width: none; max-height: none; margin-block: 12px; visibility: visible; }
  :global(.theme-popup-sample h4) { margin: 0; font: inherit; font-weight: 600; }
  :global(.theme-popup-sample p) { margin: 0; }
  :global(.theme-popup-sample .theme-row) { margin-block: 0; }
  :global(.theme-specific) { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
  :global(.theme-specific h4) { width: 100%; margin: 0; font: inherit; font-weight: 600; }
</style>
