<script lang="ts">
  import { getContext } from "svelte";
  import UiSvgIcon from "./UiSvgIcon.svelte";

  import { useKomandirUiHost, ICON_THEME_ENABLED, type IconName, type CommandIconReference } from "./host";
  const { iconImage, iconFallback, iconPathOptions, ensureReferencedTheme, referencedIcon, themedIcon, commandIconUrl, iconFileReference, iconThemeReference } = useKomandirUiHost();
  const themeEnabled = getContext<boolean>(ICON_THEME_ENABLED) ?? true;
  // path (24 x 24 filled geometry, like Rachana UiIcon) and src (a monochrome image drawn in the text color) skip the icon service. label makes the icon an accessible image instead of decoration.
  let { name, value, themeKey, reference, applicationUrl, path, src, label, size, lazy = false, centerArtwork = false, themed = themeEnabled, class: className = "" }: { name?: IconName; value?: string; themeKey?: string; reference?: CommandIconReference; applicationUrl?: string; path?: string; src?: string; label?: string; size?: number; lazy?: boolean; centerArtwork?: boolean; themed?: boolean; class?: string } = $props();
  let failedUrl = $state<string>();
  const pathOptions = $derived(path ? iconPathOptions?.(path) : undefined);
  let failedCustomUrl = $state<string>();
  let failedApplicationUrl = $state<string>();
  let loadedApplicationUrl = $state<string>();
  let themeReference = $derived(iconThemeReference(value));
  let fileReference = $derived(reference ?? iconFileReference(value));
  let customUrl = $derived(fileReference && commandIconUrl(fileReference, size && size > 16 ? 32 : 16));
  let custom2x = $derived(fileReference && (!size || size <= 16) ? commandIconUrl(fileReference, 32) : undefined);
  let commandImage = $derived(customUrl && customUrl !== failedCustomUrl ? customUrl : undefined);
  let nativeImage = $derived(!commandImage && !value && applicationUrl !== failedApplicationUrl ? applicationUrl : undefined);
  let asset = $derived(themeReference ? referencedIcon(themeReference) : themed ? themedIcon(name, value, themeKey) : undefined);
  let url = $derived(commandImage ?? asset?.url);
  let vector = $derived(!commandImage && asset?.viewBox && url !== failedUrl ? asset : undefined);
  let themeImage = $derived(!vector && url && url !== failedUrl ? url : undefined);
  let image = $derived(vector || themeImage ? undefined : iconImage(name ?? (fileReference || themeReference ? "fileEntries.file" : undefined), fileReference || themeReference ? undefined : value));
  $effect(() => { if (themeReference) ensureReferencedTheme(themeReference.themeId); });
</script>

{#snippet baseIcon(extraClass: string)}
<span class={`app-icon ${extraClass}`} class:svg-icon={Boolean(image)} class:theme-icon={Boolean(themeImage || vector)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"} style:--app-icon-size={size ? `${size}px` : undefined} style:--app-icon-image={image}>
  {#if vector?.viewBox}
    {@const vectorUrl = vector.url}
    {#key vectorUrl}
      <UiSvgIcon url={vectorUrl} viewBox={vector.viewBox} {lazy} {centerArtwork} onError={() => failedUrl = vectorUrl} />
    {/key}
  {:else if themeImage}
    {#key themeImage}
      <img src={themeImage} srcset={themeImage === customUrl && custom2x ? `${custom2x} 2x` : undefined} alt="" draggable={false} decoding="async" loading={lazy ? "lazy" : undefined} onerror={event => {
        const failed = event.currentTarget.getAttribute("src") ?? undefined;
        if (failed === customUrl) failedCustomUrl = failed;
        else failedUrl = failed;
      }} />
    {/key}
  {:else if !image}
    {iconFallback(name, fileReference ? undefined : value)}
  {/if}
</span>
{/snippet}

{#if path}
  <svg class={`app-icon is-plain ${className}`} viewBox={pathOptions?.viewBox ?? "0 0 24 24"} fill="currentColor" focusable="false" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"} style:--app-icon-size={size ? `${size}px` : undefined}><path d={path} fill-rule={pathOptions?.fillRule}></path></svg>
{:else if src}
  <span class={`app-icon is-plain svg-icon ${className}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"} style:--app-icon-size={size ? `${size}px` : undefined} style:--app-icon-image={`url("${src}")`}></span>
{:else if nativeImage}
  {@const nativeSource = nativeImage}
  <span class={`app-icon application-icon ${className}`} class:loaded={loadedApplicationUrl === nativeSource} style:--app-icon-size={size ? `${size}px` : undefined} aria-hidden="true">
    {@render baseIcon("application-placeholder")}
    {#key nativeSource}
      <img src={nativeSource} alt="" draggable={false} decoding="async" loading={lazy ? "lazy" : undefined}
        onload={() => loadedApplicationUrl = nativeSource} onerror={() => { failedApplicationUrl = nativeSource; loadedApplicationUrl = undefined; }} />
    {/key}
  </span>
{:else}
  {@render baseIcon(className)}
{/if}

<style>
  /* A plain icon (path or src) has only base rules without weight, so any rule of a page can set its size. */
  :global(:where(.app-icon.is-plain)) { display: inline-block; flex: 0 0 auto; width: var(--app-icon-size, 16px); height: var(--app-icon-size, 16px); color: inherit; vertical-align: middle; pointer-events: none; }
  /* A path wider than high uses the free width of its button. is-fixed keeps a square box, for an icon that stands alone. */
  :global(:where(svg.app-icon.is-plain:not(.is-fixed))) { width: auto; min-width: var(--app-icon-size, 16px); }
  .app-icon:where(:not(.is-plain)) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: var(--app-icon-size, 16px);
    height: var(--app-icon-size, 16px);
    color: inherit;
    line-height: 1;
    vertical-align: middle;
    pointer-events: none;
  }
  .app-icon:where(:not(.is-plain)):not(.svg-icon):not(.theme-icon) {
    width: auto;
    min-width: var(--app-icon-size, 16px);
  }
  .theme-icon img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .application-icon { position: relative; }
  .application-icon > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; opacity: 0; }
  .application-icon.loaded > img { opacity: 1; }
  .application-icon.loaded > :global(.application-placeholder) { visibility: hidden; }
  .svg-icon {
    background-color: currentColor;
    -webkit-mask: var(--app-icon-image) center / contain no-repeat;
    mask: var(--app-icon-image) center / contain no-repeat;
  }
</style>
