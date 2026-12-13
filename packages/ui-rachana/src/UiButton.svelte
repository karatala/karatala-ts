<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import UiIcon from "./UiIcon.svelte";
  import { releasePointerFocus } from "@karatala/karatala-ts/dom-input";

  type Props = {
    label: string;
    title?: string;
    path?: string;
    iconUrl?: string;
    size?: number;
    width?: number;
    iconSize?: number;
    text?: string;
    active?: boolean | "mixed";
    disabled?: boolean;
    toolbar?: boolean;
    filled?: boolean;
    variant?: "control" | "icon" | "text";
    tone?: "default" | "primary" | "danger" | "close";
    shape?: "circle" | "rounded";
    class?: string;
    type?: "button" | "reset" | "submit";
    onclick?: (event: MouseEvent) => void;
    onpointerup?: (event: PointerEvent & { currentTarget: HTMLButtonElement }) => void;
    children?: Snippet;
  } & Omit<HTMLButtonAttributes, "aria-label" | "aria-pressed" | "children" | "class" | "disabled" | "onclick" | "onpointerup" | "title" | "type">;
  let {
    label,
    title,
    path,
    iconUrl,
    size,
    width,
    iconSize,
    text,
    active,
    disabled = false,
    toolbar = false,
    filled,
    variant = "control",
    tone = "default",
    shape = "rounded",
    class: className = "",
    type = "button",
    onclick,
    onpointerup,
    children,
    style,
    ...buttonProps
  }: Props = $props();
  const tooltip = $derived((title ?? label).trim() === text?.trim() ? undefined : title ?? label);
  const hasCaption = $derived(variant !== "icon" && !!(text || children && !path && !iconUrl));
  const hasFill = $derived(filled ?? (hasCaption || tone !== "default"));
  const classes = $derived(`ui-button is-${variant} is-${tone} is-${shape} ${hasFill ? "is-filled" : ""} ${className}`);
  const controlSize = $derived(typeof size === "number" && Number.isFinite(size) ? Math.max(20, Math.min(64, size)) : undefined);
  const glyphSize = $derived(typeof iconSize === "number" && Number.isFinite(iconSize) ? Math.max(12, Math.min(48, iconSize)) : undefined);
  const controlWidth = $derived(typeof width === "number" && Number.isFinite(width) ? Math.max(20, Math.min(640, width)) : controlSize);
  const dimensions = $derived(`${style ?? ""};${controlWidth ? `width:${controlWidth}px;min-width:${controlWidth}px;` : ""}${controlSize ? `height:${controlSize}px;min-height:${controlSize}px;--ui-tab-button-height:${controlSize}px;` : ""}${glyphSize ? `--ui-button-icon-size:${glyphSize}px;` : ""}`);
  function pointerUp(event: PointerEvent & { currentTarget: HTMLButtonElement }) {
    onpointerup?.(event);
    releasePointerFocus(event);
  }
</script>

{#snippet content()}
  {#if iconUrl || path}
    <UiIcon {path} src={iconUrl} size={glyphSize ?? (iconUrl ? 26 : variant === "icon" ? 16 : 18)} />
  {/if}
  {#if text}<span>{text}</span>{/if}
  {#if children}{@render children()}{/if}
{/snippet}

<button {...buttonProps} style={dimensions} {type} class={classes} {disabled} aria-label={label} aria-pressed={active} data-toolbar-item={toolbar || undefined} data-ui-tooltip={tooltip} {onclick} onpointerup={pointerUp}>
  {@render content()}
</button>

<style>
  /* A button with a surface sinks a little while it is pressed. Buttons without a surface, and buttons joined into one group surface, do not move. */
  :global(.ui-button.is-filled), :global(.ui-button.is-active) { transition: transform 80ms ease-out; }
  :global(.ui-button:is(.is-filled, .is-active):active:not(:disabled, .ui-segmented *, .ui-segmented-group *, .ui-segmented-control *, .ui-number-stepper *, .ui-compact-action-group *)) { transform: scale(.94); }
  @media (prefers-reduced-motion: reduce) { :global(.ui-button:is(.is-filled, .is-active):active:not(:disabled, .ui-segmented *, .ui-segmented-group *, .ui-segmented-control *, .ui-number-stepper *, .ui-compact-action-group *)) { transform: none; } }
</style>
