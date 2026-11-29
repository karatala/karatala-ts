<script lang="ts">
  import { onMount, untrack, type Component } from "svelte";
  import { rachanaPalettes, themePalette } from "./theme-preview";
  import { themeEditing } from "./theme-editing";
  import palettes from "./palettes.json";
  import "@karatala/ui-theme/rachana.css";
  import "@karatala/ui-theme/komandir.css";
  import "./theme-review.css";
  let { id }: { id: string } = $props();
  const [variant, name] = untrack(() => id.split("/"));
  const previewVariant = variant === "rachana" ? "rachana" : "komandir";
  let Example = $state<Component<{ name: string }> | undefined>();
  let failed = $state("");
  onMount(() => {
    const previousPreview = document.documentElement.getAttribute("data-ui-preview");
    document.documentElement.setAttribute("data-ui-preview", variant);
    let disposed = false;
    const load = variant === "rachana" ? import("./RachanaDemos.svelte") : import("./KomandirDemos.svelte");
    void load.then(module => { if (!disposed) Example = module.default; }).catch(error => { if (!disposed) failed = "Could not load this example. Reload the page."; console.error(error); });
    return () => { disposed = true; if (previousPreview === null) document.documentElement.removeAttribute("data-ui-preview"); else document.documentElement.setAttribute("data-ui-preview", previousPreview); };
  });
</script>

<div use:themePalette={{ variant: previewVariant, colors: previewVariant === "rachana" ? rachanaPalettes.original! : palettes.commander, mode: "dark" }} use:themeEditing={{ variant: previewVariant, palette: previewVariant === "rachana" ? "original" : "commander" }}>
  {#if Example}<Example {name} />{:else}<p class="preview-loading" role="status">{failed || "Loading example…"}</p>{/if}
</div>
