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
    /** Turns off the key behavior on hover: the button does not rise and shows no lower edge. */
    flat?: boolean;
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
    flat = false,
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
  const classes = $derived(`ui-button is-${variant} is-${tone} is-${shape} ${hasFill ? "is-filled" : ""} ${flat ? "is-flat" : ""} ${className}`);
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
  /* A button with a surface works like a key. On mouse hover it rises 2 px and keeps its text and background colors with no glow; a 2 px edge in its text color mixed with grey (the theme can set --karatala-color-edge) appears under it, with no soft shadow. While pressed it moves back down. Segment buttons rise one by one. Buttons without a surface, close buttons, buttons with the flat prop, stepper buttons, compact action groups, select fields and wheel buttons do not move. A ComboButton trigger moves like a button. */
  :global(.ui-button.ui-button:is(.is-filled, .is-active, .ui-color-picker):not(.is-flat, .is-close, .ui-combo-trigger[role="combobox"], .ui-wheel-button .ui-combo-trigger, .ui-number-stepper *, .ui-compact-action-group *)) { transition: transform 80ms ease-out, box-shadow 80ms ease-out; }
  :global([data-appearance] .ui-button.ui-button:is(.is-filled, .is-active, .ui-color-picker):not(.is-flat, .is-close, .ui-combo-trigger[role="combobox"], .ui-wheel-button .ui-combo-trigger, .ui-number-stepper *, .ui-compact-action-group *):hover:where([data-ui-hover="true"] *):not(:disabled)) { position: relative; transform: translateY(-2px); box-shadow: 0 2px 0 var(--karatala-color-edge, color-mix(in srgb, currentColor 35%, #808080)); text-shadow: none; }
  /* Hover keeps the rest colors: legacy.css skips its hover colors for buttons with a surface. */

  /* The segment group does not clip a raised segment. */
  :global([data-appearance] .ui-segmented-control:not(.is-compact)) { overflow: visible; }
  :global([data-appearance] .ui-segmented-control:not(.is-compact) > .ui-button:first-child) { border-start-start-radius: var(--karatala-radius-control, 4px); border-end-start-radius: var(--karatala-radius-control, 4px); }
  :global([data-appearance] .ui-segmented-control:not(.is-compact) > .ui-button:last-child) { border-start-end-radius: var(--karatala-radius-control, 4px); border-end-end-radius: var(--karatala-radius-control, 4px); }

  :global([data-appearance] .ui-button.is-primary:not([aria-pressed="true"], .is-flat):hover:where([data-ui-hover="true"] *):not(:disabled)) { background: var(--ui-primary-fill); }
  :global([data-appearance] .ui-button.ui-button:is(.is-filled, .is-active, .ui-color-picker):not(.is-flat, .is-close, .ui-combo-trigger[role="combobox"], .ui-wheel-button .ui-combo-trigger, .ui-number-stepper *, .ui-compact-action-group *):hover:where([data-ui-hover="true"] *):not(:disabled) :is(svg, .ui-raster-icon)) { filter: none; }
  /* The edge is a 2 px border in the text color outside the button: a solid shadow offset 2 px down that follows the corners and stays where the bottom was. A soft shadow lies only below it. A transparent 2 px strip under the button keeps the pointer over it near its lower edge. */
  :global([data-appearance] .ui-button.ui-button:is(.is-filled, .is-active, .ui-color-picker):not(.is-flat, .is-close, .ui-combo-trigger[role="combobox"], .ui-wheel-button .ui-combo-trigger, .ui-number-stepper *, .ui-compact-action-group *):hover:where([data-ui-hover="true"] *):not(:disabled)::after) { content: ""; position: absolute; left: 0; right: 0; bottom: -2px; height: 2px; }
  :global([data-appearance] .ui-button.ui-button.ui-button.ui-button:is(.is-filled, .is-active, .ui-color-picker):not(.is-flat, .is-close):is(:active, .is-pressed):not(:disabled)) { transform: none; box-shadow: none; }
  :global([data-appearance] .ui-button.ui-button.ui-button:is(.is-filled, .is-active, .ui-color-picker):not(.is-flat, .is-close):is(:active, .is-pressed):not(:disabled)::after) { display: none; }
  /* A button with a surface keeps its icon color, brightness and glow on hover; only icon buttons without a surface light up. */
  :global([data-appearance] .ui-button.ui-button.ui-button.is-filled:hover:where([data-ui-hover="true"] *):not(:disabled) :is(svg, .ui-raster-icon)) { filter: none; }
  :global([data-appearance] .ui-button.ui-button.ui-button.is-icon.is-filled:not(.is-primary, [aria-pressed="true"], [aria-expanded="true"]):hover:where([data-ui-hover="true"] *):not(:disabled) :is(svg, .ui-raster-icon)) { opacity: .58; }
  :global([data-appearance] .ui-button.ui-button.ui-button.is-close.is-filled:hover:where([data-ui-hover="true"] *):not(:disabled)) { color: var(--ui-close); }
  /* A close button with a fill follows the flat rules: it does not rise or glow; only its background changes on hover and press. */
  :global([data-appearance] .ui-button.ui-button.ui-button.ui-button.is-close.is-filled:hover:where([data-ui-hover="true"] *):not(:disabled)) { background: var(--ui-segment-hover, var(--karatala-color-segment-hover)); text-shadow: none; }
  :global([data-appearance] .ui-button.ui-button.ui-button.ui-button.is-close.is-filled:hover:where([data-ui-hover="true"] *):not(:disabled) :is(svg, .ui-raster-icon)) { opacity: 1; filter: none; }
  :global([data-appearance] .ui-button.ui-button.ui-button.ui-button.is-close.is-filled:active:not(:disabled)) { background: color-mix(in srgb, var(--ui-segment-hover, var(--karatala-color-segment-hover)) 70%, #000); }
  /* A flat button keeps its text color and changes only its background: on hover (also when it is on) and darker while pressed. */
  :global([data-appearance] .ui-button.ui-button.ui-button.is-flat.is-filled:not(.is-primary, .is-danger):hover:where([data-ui-hover="true"] *):not(:disabled)) { background: var(--ui-segment-hover, var(--karatala-color-segment-hover)); }
  :global([data-appearance] .ui-button.ui-button.ui-button.is-flat.is-danger:hover:where([data-ui-hover="true"] *):not(:disabled)) { background: color-mix(in srgb, var(--ui-danger-fill) 82%, #fff); }
  :global([data-appearance] .ui-button.ui-button.ui-button.is-flat.is-filled:not(.is-primary, .is-danger)[aria-pressed="true"]:hover:where([data-ui-hover="true"] *):not(:disabled)) { background: color-mix(in srgb, var(--ui-accent, var(--karatala-color-focus)) 30%, var(--ui-segment-surface, var(--karatala-color-segment))); }
  :global([data-appearance] .ui-button.ui-button.ui-button.ui-button.is-flat:is(.is-filled, .is-active):active:not(:disabled)) { background: color-mix(in srgb, var(--ui-segment-hover, var(--karatala-color-segment-hover)) 70%, #000); }
  :global([data-appearance] .ui-button.ui-button.ui-button.ui-button.is-flat.is-primary:active:not(:disabled)) { background: color-mix(in srgb, var(--ui-primary-fill) 75%, #000); }
  :global([data-appearance] .ui-button.ui-button.ui-button.ui-button.is-flat.is-danger:active:not(:disabled)) { background: color-mix(in srgb, var(--ui-danger-fill) 75%, #000); }
  /* Keyboard focus has no outline. A button with a surface that rises on mouse hover rises the same way on keyboard focus and is flat again while pressed. Segments, swatches, wheel buttons, table check boxes, close and flat buttons and buttons without a surface stay in place and show a 2 px bottom line in the edge color, which follows the corner radius; a plain segment group sets --ui-focus-line to its accent. Select fields, switches, number steppers, compact step groups, menu rows and list options draw their own focus mark. */
  :global([data-appearance] .ui-button.ui-button.ui-button:focus-visible) { outline: none; }
  :global([data-appearance] .ui-button.ui-button.ui-button:is(.is-filled, .is-active):not(.is-flat, .is-close, .ui-color-picker, .is-table-checkbox, .ui-switch, .karatala-select-trigger, [role="combobox"], .ui-segmented *, .ui-segmented-control *, .ui-combo-button *, .ui-number-stepper *, .ui-compact-action-group *, .ui-context-surface *):focus-visible:not(:disabled, :active, .is-pressed)) { position: relative; transform: translateY(-2px); box-shadow: 0 2px 0 var(--karatala-color-edge, color-mix(in srgb, currentColor 35%, #808080)); }
  :global([data-appearance] .ui-button.ui-button.ui-button:is(.is-flat, .is-close, .ui-color-picker, .is-table-checkbox, .ui-segmented *, .ui-segmented-control *, .ui-combo-button *, :not(.is-filled, .is-active)):not(.ui-switch, .karatala-select-trigger, [role="combobox"], .ui-number-stepper *, .ui-compact-action-group *, .ui-context-surface *, .shell-menu *, .ui-combo-options *, [role="menuitem"], [role="option"]):focus-visible) { position: relative; }
  :global([data-appearance] .ui-button.ui-button.ui-button.ui-button:is(.is-flat, .is-close, .ui-color-picker, .is-table-checkbox, .ui-segmented *, .ui-segmented-control *, .ui-combo-button *, :not(.is-filled, .is-active)):not(.ui-switch, .karatala-select-trigger, [role="combobox"], .ui-number-stepper *, .ui-compact-action-group *, .ui-context-surface *, .shell-menu *, .ui-combo-options *, [role="menuitem"], [role="option"]):focus-visible::after) { content: ""; display: block; position: absolute; inset: 0; z-index: 2; width: auto; height: auto; box-sizing: border-box; border-bottom: 2px solid var(--ui-focus-line, var(--karatala-color-edge, color-mix(in srgb, currentColor 35%, #808080))); border-radius: inherit; pointer-events: none; }
  @media (prefers-reduced-motion: reduce) { :global(.ui-button:is(.is-filled, .is-active)) { transition: none; } }
</style>