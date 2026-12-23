<script lang="ts">
  import SharedIcon from "@karatala/ui/UiIcon.svelte";

  // A thin wrapper over the shared UiIcon with the Rachana default size. Without a path it draws an empty icon and does not ask the host for a named one.
  let { path, src, size = 20, label, class: className = "" }: { path?: string; src?: string; size?: number; label?: string; class?: string } = $props();
</script>

<SharedIcon {src} path={src ? undefined : path || "M0 0"} {size} {label} class={`${src ? "ui-raster-icon" : "is-fixed"} ${className}`} />

<style>
  /* The size prop of an image icon wins over the icon size of its button or wheel: the note images have their own free space inside. */
  :global(.app-icon.ui-raster-icon) { width: var(--app-icon-size) !important; height: var(--app-icon-size) !important; }
</style>
