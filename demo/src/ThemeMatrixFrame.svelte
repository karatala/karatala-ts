<script lang="ts">
  import { onMount, tick, type Component } from "svelte";
  let { variant, palette }: { variant: string; palette: string } = $props();
  // The parent page can change the theme with a message, so the document and its modules stay loaded.
  let chosen = $state<string>();
  let shown = $state(true);
  const current = $derived(chosen ?? palette);
  const root = document.documentElement;
  const initial = new Map(root.getAttributeNames().map(name => [name, root.getAttribute(name)!]));
  /** Removes the column, puts the root attributes back as they were before it, and mounts it again with the other theme. No color of the old theme stays. */
  async function changePalette(next: string) {
    if (next === current) return;
    chosen = next; shown = false;
    await tick();
    for (const name of root.getAttributeNames()) if (name !== "data-ui-hover" && !initial.has(name)) root.removeAttribute(name);
    for (const [name, value] of initial) root.setAttribute(name, value);
    root.dataset.demoPalette = current;
    shown = true;
  }
  function receive(event: MessageEvent) {
    if (event.source !== window.parent || event.origin !== window.location.origin || event.data?.type !== "karatala-matrix-palette" || typeof event.data.palette !== "string") return;
    void changePalette(event.data.palette);
  }
  let Column = $state<Component<{ palette: string }>>();
  let failed = $state(false);
  onMount(() => {
    let disposed = false;
    root.dataset.demoPalette = current;
    window.addEventListener("message", receive);
    const load = variant === "rachana" ? import("./MatrixRachana.svelte") : variant === "shravanam" ? import("./MatrixShravanam.svelte") : import("./MatrixKomandir.svelte");
    void load.then(module => { if (!disposed) Column = module.default; }).catch(error => { if (!disposed) failed = true; console.error(error); });
    return () => { disposed = true; window.removeEventListener("message", receive); };
  });
</script>

{#if Column}{#if shown}<Column palette={current} />{/if}{:else}<p class="preview-loading" role="status">{failed ? "Could not load the theme column. Reload the page." : "Loading theme column…"}</p>{/if}
