<script lang="ts">
  import type { ComponentProps } from "svelte";
  import UiButton from "./UiButton.svelte";
  import UiIcon from "./UiIcon.svelte";
  import type { IconName } from "./host";

  let { label, text, icon, path, iconUrl, active, current, labelMode = "all", fillWidth = false, filled = true, class: className = "", ...buttonProps }: Omit<ComponentProps<typeof UiButton>, "variant" | "children"> & { /** An icon name of the host icon service; path and iconUrl are the other icon sources. */ icon?: IconName; current?: "page"; labelMode?: "all" | "icons" | "active"; fillWidth?: boolean } = $props();
  const named = $derived(path || iconUrl ? undefined : icon);
  const hasIcon = $derived(!!(iconUrl || path || icon));
  const visibleText = $derived(hasIcon && (labelMode === "icons" || labelMode === "active" && !active) ? undefined : text);
  const iconOnly = $derived(hasIcon && !visibleText);
</script>

<!-- A segment always has a surface from its group, also when it shows only an icon, so it is filled by default; UiButton would otherwise mark an icon-only button as ghost (no surface). -->
<UiButton
  {...buttonProps}
  {filled}
  {label}
  {path}
  {iconUrl}
  text={named ? undefined : visibleText}
  active={current ? undefined : active}
  aria-current={current && active ? current : undefined}
  variant={iconOnly ? "icon" : "text"}
  class={`ui-segmented-button ${iconOnly && !fillWidth ? "is-square" : ""} ${fillWidth ? "is-fill-width" : ""} ${className}`}>
  {#if named}<UiIcon name={named} size={16} />{#if visibleText}<span>{visibleText}</span>{/if}{/if}
</UiButton>

<style>
  :global(.ui-segmented-control .ui-button.ui-segmented-button) { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; height: var(--ui-tab-button-height, 26px); min-height: var(--ui-tab-button-height, 26px); gap: 4px; }
  :global(.ui-segmented-control .ui-button.ui-segmented-button.is-square) { flex: 0 0 auto; align-self: center; justify-self: center; width: auto; min-width: 0; max-width: none; aspect-ratio: 1; padding: 3px; gap: 0; }
  :global(.ui-segmented-control .ui-button.ui-segmented-button.is-fill-width) { flex: 1 1 0; align-self: stretch; width: 0; min-width: 0; max-width: none; }
  :global(.ui-segmented-control .ui-button.ui-segmented-button svg), :global(.ui-segmented-control .ui-button.ui-segmented-button .ui-raster-icon) { flex: none; width: var(--ui-button-icon-size, 16px); height: var(--ui-button-icon-size, 16px); }
</style>
