<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import "./button.css";
  import "./sizes.css";
  import UiIcon from "./UiIcon.svelte";
  import { releasePointerFocus } from "@karatala/karatala-ts/dom-input";
  import { hasButtonSurface } from "./button-surface.ts";

  type Props = {
    label?: string;
    title?: string;
    path?: string;
    iconUrl?: string;
    /** A number gives an exact height in pixels; a name uses a step of sizes.css. */
    size?: number | "small" | "medium" | "large";
    width?: number;
    iconSize?: number;
    text?: string;
    active?: boolean | "mixed";
    disabled?: boolean;
    toolbar?: boolean;
    filled?: boolean;
    /** Turns off the key behavior on hover: the button does not rise and shows no lower edge. */
    flat?: boolean;
    /** An invisible touch zone of sizes.css around the button, up to 40 px. */
    touchTarget?: boolean;
    /** row: a list row, file row or timeline clip without a button look (no rise, no glow); its own class sets size and colors. */
    variant?: "control" | "icon" | "text" | "unstyled" | "row";
    tone?: "default" | "primary" | "danger" | "close";
    shape?: "circle" | "rounded";
    class?: string;
    type?: "button" | "reset" | "submit";
    onclick?: (event: MouseEvent & { currentTarget: HTMLButtonElement }) => void;
    onpointerup?: (event: PointerEvent & { currentTarget: HTMLButtonElement }) => void;
    children?: Snippet;
  } & Omit<HTMLButtonAttributes, "children" | "class" | "disabled" | "onclick" | "onpointerup" | "title" | "type">;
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
    flat = false,
    touchTarget = false,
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
  const tooltip = $derived((title ?? label ?? "").trim() === text?.trim() ? undefined : title ?? label);
  const hasCaption = $derived(variant !== "icon" && !!(text || children && !path && !iconUrl));
  // Inside a joined group the group gives every button a surface, so an icon-only button is filled there too.
  const inSurface = hasButtonSurface();
  const hasFill = $derived(variant === "unstyled" || variant === "row" ? false : filled ?? (tone !== "close" && (inSurface || hasCaption || tone !== "default")));
  const named = $derived(typeof size === "string" ? `ui-size-${size}` : "");
  const classes = $derived(variant === "row" ? `ui-row-button is-row ${named} ${className}` : `${variant === "unstyled" ? "" : "ui-button"} is-${variant} is-${tone} is-${shape} ${variant === "icon" ? "ui-icon-button" : ""} ${!hasFill ? "ui-button-ghost" : ""} ${tone === "close" ? "ui-close-button" : ""} ${hasFill ? "is-filled" : ""} ${flat ? "ui-button-flat is-flat" : ""} ${touchTarget ? "ui-touch-target" : ""} ${named} ${className}`);
  const controlSize = $derived(typeof size === "number" && Number.isFinite(size) ? Math.max(20, Math.min(64, size)) : undefined);
  const glyphSize = $derived(typeof iconSize === "number" && Number.isFinite(iconSize) ? Math.max(12, Math.min(48, iconSize)) : undefined);
  const controlWidth = $derived(typeof width === "number" && Number.isFinite(width) ? Math.max(variant === "icon" ? controlSize ?? 26 : 20, Math.min(640, width)) : controlSize);
  const dimensions = $derived(`${style ?? ""};${controlWidth ? `width:${controlWidth}px;min-width:${controlWidth}px;` : ""}${controlSize ? `height:${controlSize}px;min-height:${controlSize}px;--ui-tab-button-height:${controlSize}px;` : ""}${glyphSize ? `--ui-button-icon-size:${glyphSize}px;` : ""}`);
  function pointerUp(event: PointerEvent & { currentTarget: HTMLButtonElement }) {
    onpointerup?.(event);
    releasePointerFocus(event);
  }
</script>

<button {...buttonProps} style={dimensions} {type} class={classes} {disabled} aria-label={label ?? buttonProps["aria-label"]} aria-pressed={active ?? buttonProps["aria-pressed"]} data-toolbar-item={toolbar || undefined} data-ui-tooltip={tooltip} data-tone={tone === "default" ? undefined : tone} {onclick} onpointerup={pointerUp}>
  {#if iconUrl || path}
    <UiIcon {path} src={iconUrl} size={glyphSize ?? (named ? undefined : iconUrl ? 26 : variant === "icon" ? 16 : 18)} />
  {/if}
  {#if text}<span>{text}</span>{/if}
  {#if children}{@render children()}{/if}
</button>
