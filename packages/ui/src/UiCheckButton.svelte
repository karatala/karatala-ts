<script lang="ts">
  import type { ComponentProps } from "svelte";
  import UiButton from "./UiButton.svelte";
  import UiIcon from "./UiIcon.svelte";
  import CheckMark from "./internal/CheckMark.svelte";

  type Props = {
    label: string;
    checked: boolean;
    mixed?: boolean;
    /** The caption; an empty text shows only the mark, and label keeps the accessible name. */
    text?: string;
    /** false centers the caption between the mark and the icon. */
    compact?: boolean;
    dense?: boolean;
    fill?: boolean;
    /** table: only the mark, without a button surface, for a table cell. mark (2026-12-29, opt-in): the same bare mark in a list row, at the normal mark size and with the full touch zone of the check button. */
    appearance?: "button" | "table" | "mark";
    onChange(checked: boolean, event: MouseEvent): void;
  } & Omit<ComponentProps<typeof UiButton>, "active" | "children" | "label" | "onclick" | "text">;
  let { checked, mixed = false, label, text = label, title, path, compact = true, dense = false, fill = false, appearance = "button", disabled = false, class: className = "", onChange, ...buttonProps }: Props = $props();
  const table = $derived(appearance === "table"), bare = $derived(appearance !== "button");
  const iconOnly = $derived(!bare && !text && !path);
</script>

<UiButton
  {...buttonProps}
  class={`ui-check-button ${compact ? "is-compact-check" : ""} ${dense ? "is-dense-check" : ""} ${fill && !iconOnly ? "is-fill-check" : ""} ${iconOnly ? "is-icon-only-check" : ""} ${table ? "is-table-check" : ""} ${appearance === "mark" ? "is-mark-check" : ""} ${className}`}
  {label}
  {title}
  {disabled}
  {text}
  variant={bare ? "icon" : buttonProps.variant}
  role={bare ? "checkbox" : buttonProps.role}
  aria-checked={bare ? mixed ? "mixed" : checked : buttonProps["aria-checked"]}
  active={bare ? undefined : mixed ? "mixed" : checked}
  onclick={event => onChange(!checked, event)}>
  <CheckMark {checked} {mixed} size={table ? 14 : dense ? 16 : 18} />
  {#if path}<span class="ui-check-icon" aria-hidden="true"><UiIcon {path} size={16} /></span>{/if}
</UiButton>

<style>
  /* The same gap on the left, top and bottom of the mark. The repeated class keeps this geometry above application rules for ordinary buttons. */
  :global(.ui-check-button.ui-button.ui-button.ui-button) { --check-mark: 18px; --check-height: 28px; --check-gap: calc((var(--check-height) - var(--check-mark)) / 2); display: inline-grid; box-sizing: border-box; grid-template-columns: var(--check-mark) minmax(0, 1fr) var(--check-mark); align-items: center; gap: var(--ui-control-gap, 6px); width: auto; max-width: 100%; min-height: var(--check-height); height: auto; padding: var(--check-gap) 6px var(--check-gap) var(--check-gap); font-size: var(--ui-font-normal, 12px); line-height: 1.35; font-weight: 400; white-space: normal; overflow-wrap: anywhere; text-shadow: none; }
  :global(.ui-check-button.ui-button.ui-button.ui-button.is-dense-check) { --check-mark: 16px; padding-block: 4px; }
  :global(.ui-check-button.ui-button.ui-button.ui-button > span:first-child:not(.ui-check-mark)) { grid-column: 2; grid-row: 1; min-width: 0; text-align: center; }
  :global(.ui-check-button.ui-button.ui-button.ui-button > .ui-check-mark) { grid-column: 1; grid-row: 1; }
  :global(.ui-check-button.ui-button.ui-button.ui-button > .ui-check-icon) { display: grid; grid-column: 3; grid-row: 1; place-items: center; }
  /* Compact: mark, caption, then icon in one row. A long word does not make the caption one letter wide. */
  :global(.ui-check-button.ui-button.ui-button.ui-button.is-compact-check) { --check-height: var(--ui-tab-button-height, 26px); display: inline-flex; justify-content: flex-start; overflow-wrap: break-word; }
  :global(.ui-check-button.ui-button.ui-button.ui-button.is-compact-check > .ui-check-mark) { order: -1; }
  :global(.ui-check-button.ui-button.ui-button.ui-button.is-fill-check) { display: grid; width: 100%; }
  :global(.ui-check-button.ui-button.ui-button.ui-button.is-fill-check.is-compact-check) { display: flex; }
  :global(.ui-check-button.ui-button.ui-button.ui-button.is-icon-only-check) { display: inline-grid; grid-template-columns: var(--check-mark); place-content: center; place-items: center; width: var(--check-height); min-width: var(--check-height); height: var(--check-height); padding: 0; }
  /* Off: a dim square in the button text color. On or mixed: a white square with an accent glyph on the accent fill. buttons.css owns the button colors. */
  :global(.ui-check-button.ui-button.ui-button.ui-button:not(.is-table-check, .is-mark-check) .ui-check-mark:not(.checked)) { color: inherit; background: color-mix(in srgb, currentColor 45%, transparent); }
  :global(.ui-check-button.ui-button.ui-button.ui-button:not(.is-table-check, .is-mark-check) .ui-check-mark.checked) { color: var(--karatala-color-accent); background: white; }
  /* Table cells: no button surface around the mark in any state; the mark alone carries contrast. */
  :global(.ui-check-button.ui-button.ui-button.ui-button.is-table-check) { display: inline-grid; grid-template-columns: none; place-items: center; width: 22px; min-width: 22px; height: 22px; min-height: 0; padding: 0; background: transparent; }
  /* A bare mark in a list row: one square, no button surface, the same zone as an icon-only check button. */
  :global(.ui-check-button.ui-button.ui-button.ui-button.is-mark-check) { display: inline-grid; grid-template-columns: none; place-items: center; width: var(--check-height); min-width: var(--check-height); height: var(--check-height); min-height: 0; padding: 0; background: transparent; box-shadow: none; }
  :global(.ui-check-button.ui-button.is-table-check .ui-check-mark.checked), :global(.ui-check-button.ui-button.is-mark-check .ui-check-mark.checked) { color: var(--karatala-color-on-accent); }
  /* The mark is a filled square, so it is a surface: on hover and keyboard focus the square gets lighter and nothing glows (user report 2026-12-31). The overlay keeps the color of the square, also where a row gives the mark other colors. Keyboard focus adds the edge line of the other buttons. */
  :global(.ui-check-button.ui-button.ui-button.ui-button.ui-icon-button:is(.is-mark-check, .is-table-check):is(:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *), :focus-visible):not(:disabled)), :global(.ui-check-button.ui-button.ui-button.ui-button.ui-icon-button:is(.is-mark-check, .is-table-check):is(:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *), :focus-visible):not(:disabled) svg) { filter: none; }
  :global(.ui-check-button.ui-button.ui-button.ui-button.ui-icon-button:is(.is-mark-check, .is-table-check):is(:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *), :focus-visible):not(:disabled) .ui-check-mark.checked) { box-shadow: inset 0 0 0 100vmax color-mix(in srgb, currentColor 16%, transparent); }
  :global(.ui-check-button.ui-button.ui-button.ui-button.ui-icon-button:is(.is-mark-check, .is-table-check):focus-visible .ui-check-mark), :global(.ui-check-button.ui-button.ui-button.ui-button.ui-icon-button:is(.is-mark-check, .is-table-check):focus-visible .ui-check-mark.checked) { box-shadow: 0 2px 0 var(--karatala-color-edge); }
  :global(.ui-check-button.ui-button.is-mark-check:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *):not(:disabled) .ui-check-mark:not(.checked)) { background: color-mix(in srgb, var(--karatala-color-text) 75%, var(--karatala-color-field)); }
  :global(.ui-check-button.ui-button.is-table-check:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *):not(:disabled) .ui-check-mark:not(.checked)) { background: color-mix(in srgb, var(--karatala-color-text) 75%, var(--karatala-color-field)); }
</style>
