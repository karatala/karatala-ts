<script lang="ts">
  import { onMount, type Component } from "svelte";
  let { variant, palette }: { variant: string; palette: string } = $props();
  let Column = $state<Component<{ palette: string }>>();
  let failed = $state(false);
  onMount(() => {
    let disposed = false;
    const load = variant === "rachana" ? import("./MatrixRachana.svelte") : import("./MatrixKomandir.svelte");
    void load.then(module => { if (!disposed) Column = module.default; }).catch(error => { if (!disposed) failed = true; console.error(error); });
    return () => { disposed = true; };
  });
</script>

{#if Column}<Column {palette} />{:else}<p class="preview-loading" role="status">{failed ? "Could not load the theme column. Reload the page." : "Loading theme column…"}</p>{/if}
