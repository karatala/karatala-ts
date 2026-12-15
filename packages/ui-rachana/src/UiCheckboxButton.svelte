<script lang="ts">
  import type { ComponentProps } from "svelte";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiIcon from "./UiIcon.svelte";
  type Props = { checked: boolean; mixed?: boolean; compact?: boolean; dense?: boolean; fill?: boolean; appearance?: "button" | "table"; onchange: (checked: boolean, event: MouseEvent) => void } & Omit<ComponentProps<typeof UiButton>, "active" | "children" | "onchange" | "onclick">;
  let { checked, mixed = false, label, text = label, title, path, compact = false, dense = false, fill = !compact, appearance = "button", disabled = false, class: className = "", onchange, ...buttonProps }: Props = $props();
  const iconOnly = $derived(appearance !== "table" && !text && !path);
  const markSize = $derived(appearance === "table" ? 12 : dense ? 12 : 14);
</script>

<UiButton
  {...buttonProps}
  class={`ui-checkbox-button ${compact ? "is-compact-checkbox" : ""} ${dense ? "is-dense-checkbox" : ""} ${fill && !iconOnly ? "is-fill-checkbox" : ""} ${iconOnly ? "is-icon-only-checkbox" : ""} ${appearance === "table" ? "is-table-checkbox" : ""} ${className}`}
  {label}
  {title}
  {disabled}
  {text}
  variant={appearance === "table" ? "icon" : buttonProps.variant}
  role={appearance === "table" ? "checkbox" : buttonProps.role}
  aria-checked={appearance === "table" ? mixed ? "mixed" : checked : buttonProps["aria-checked"]}
  active={appearance === "table" ? undefined : mixed ? "mixed" : checked}
  onclick={event => onchange(!checked, event)}>
  <span class="checkbox-mark" class:is-checked={checked || mixed} aria-hidden="true">
    {#if appearance !== "table" || checked || mixed}
      <svg width={markSize} height={markSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path style="fill: none; stroke: currentColor" d={mixed ? "M6 12H18" : "M5 12.5L9.75 17.25L19 7"} /></svg>
    {/if}
  </span>
  {#if path}
    <span class="checkbox-icon" aria-hidden="true"><UiIcon {path} size={16} /></span>
  {/if}
</UiButton>

<style>
  /* Mark spacing: the same gap on the left, top and bottom of the mark. */
  :global([data-appearance] .ui-checkbox-button.ui-button.is-control) { --checkbox-mark-size: 18px; --checkbox-height: 28px; --checkbox-gap: calc((var(--checkbox-height) - var(--checkbox-mark-size)) / 2); display: inline-grid; box-sizing: border-box; grid-template-columns: var(--checkbox-mark-size) minmax(0, 1fr) var(--checkbox-mark-size); align-items: center; gap: 6px; width: auto; max-width: 100%; min-height: var(--checkbox-height); height: auto; padding: var(--checkbox-gap) 6px var(--checkbox-gap) var(--checkbox-gap); border-radius: var(--karatala-radius-control, 4px); color: var(--ui-text-muted, var(--karatala-color-muted)); background: var(--ui-segment-surface, var(--karatala-color-segment)); font-size: 12px; line-height: 1.35; white-space: normal; overflow-wrap: anywhere; font-weight: 400; text-shadow: none; }
  :global([data-appearance] .ui-checkbox-button.ui-button.is-control.is-dense-checkbox) { --checkbox-mark-size: 16px; }
  :global([data-appearance] .ui-checkbox-button.ui-button.is-control.is-fill-checkbox) { display: grid; width: 100%; }
  :global([data-appearance] .ui-checkbox-button.ui-button.is-control.is-compact-checkbox) { --checkbox-height: var(--ui-tab-button-height, 26px); display: inline-flex; flex-direction: row; justify-content: flex-start; }
  :global([data-appearance] .is-compact-checkbox.ui-checkbox-button .checkbox-mark) { order: -1; }
  :global([data-appearance] .ui-checkbox-button.ui-button.is-control.is-compact-checkbox.is-fill-checkbox) { display: flex; }
  :global([data-appearance] .ui-checkbox-button.ui-button.is-control.is-icon-only-checkbox) { display: inline-grid; grid-template-columns: var(--checkbox-mark-size); place-content: center; place-items: center; width: var(--checkbox-height); min-width: var(--checkbox-height); height: var(--checkbox-height); padding: 0; }
  :global([data-appearance] .ui-checkbox-button.ui-button.is-control.is-icon-only-checkbox > span:not(.checkbox-mark)) { display: none; }
  :global([data-appearance] .ui-checkbox-button.ui-button.is-control.is-icon-only-checkbox) .checkbox-mark { grid-column: 1; }
  :global([data-appearance] .is-compact-checkbox.ui-checkbox-button .checkbox-mark) { flex: 0 0 var(--checkbox-mark-size); }
  :global([data-appearance] .ui-checkbox-button.ui-button.is-control > span:first-child) { grid-column: 2; grid-row: 1; text-align: center; }
  :global([data-appearance] .ui-checkbox-button.ui-button.is-control:is([aria-pressed="true"], [aria-pressed="mixed"])) { color: var(--ui-on-accent, var(--karatala-color-on-accent)); background: var(--ui-segment-active, var(--karatala-color-segment-active)); }
  .checkbox-mark { display: grid; grid-column: 1; grid-row: 1; width: var(--checkbox-mark-size, 18px); height: var(--checkbox-mark-size, 18px); place-items: center; border-radius: var(--karatala-radius-mark, 4px); color: transparent; background: var(--ui-control-hover, var(--karatala-color-control-hover)); }
  .checkbox-mark.is-checked { color: var(--ui-on-accent, var(--karatala-color-on-accent)); background: transparent; }
  :global([data-ui-theme="light"] .ui-checkbox-button[aria-pressed="mixed"]) .checkbox-mark { color: var(--ui-text, var(--karatala-color-text)); background: var(--ui-control-hover, var(--karatala-color-control-hover)); }
  .checkbox-icon { display: grid; grid-column: 3; grid-row: 1; place-items: center; }
  /* Table cells: no button surface around the mark in any state; the mark alone carries contrast. */
  :global([data-appearance] .ui-checkbox-button.ui-button.is-icon.is-table-checkbox) { display: inline-grid; place-items: center; width: 22px; min-width: 22px; height: 22px; min-height: 0; padding: 0; background: transparent; }
  :global(.is-table-checkbox) .checkbox-mark { width: 14px; height: 14px; border-radius: var(--karatala-radius-mark, 3px); background: color-mix(in srgb, var(--ui-text, var(--karatala-color-text)) 55%, var(--ui-field-surface, var(--ui-control-surface, var(--karatala-color-control)))); }
  :global(.is-table-checkbox) .checkbox-mark.is-checked { color: var(--ui-on-accent, var(--karatala-color-on-accent)); background: var(--ui-accent-fill, var(--karatala-color-accent)); }
  @media (hover: hover) and (pointer: fine) {
    :global([data-appearance] .ui-checkbox-button.ui-button.is-control:hover:where([data-ui-hover="true"] *):not(:disabled):not([aria-pressed="true"], [aria-pressed="mixed"])) { color: var(--ui-text, var(--karatala-color-text)); background: var(--ui-segment-hover, var(--karatala-color-segment-hover)); }
    :global([data-appearance] .ui-checkbox-button.ui-button.is-control:is([aria-pressed="true"], [aria-pressed="mixed"]):hover:where([data-ui-hover="true"] *):not(:disabled)) { color: var(--ui-on-accent, var(--karatala-color-on-accent)); background: var(--ui-segment-active-hover, var(--karatala-color-segment-active-hover)); }
    :global([data-appearance] .ui-checkbox-button.ui-button.is-icon.is-table-checkbox:hover:where([data-ui-hover="true"] *)) { background: transparent; }
    :global(.is-table-checkbox:hover:where([data-ui-hover="true"] *):not(:disabled)) .checkbox-mark:not(.is-checked) { background: color-mix(in srgb, var(--ui-text, var(--karatala-color-text)) 75%, var(--ui-field-surface, var(--ui-control-surface, var(--karatala-color-control)))); }
  }
</style>
