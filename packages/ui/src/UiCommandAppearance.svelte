<script lang="ts">
  import type { Snippet } from "svelte";
  import { useKomandirUiHost } from "./host";
  import UiCommandDisplay, { type CommandDisplay } from "./UiCommandDisplay.svelte";
  import UiTextInput from "./UiTextInput.svelte";

  type Appearance = { label?: string; tooltip?: string; display?: CommandDisplay };
  // The settings of one toolbar button. The fields are laid out by the container of the application. icon is the icon choice of the application. A change has only the changed field; undefined returns the standard value.
  let { value, fallbackLabel, showLabel = true, showTooltip = true, showDisplay = true, requiredDisplay = false, arrowKeys = true, icon, onChange }: { value: Appearance; fallbackLabel: string; showLabel?: boolean; showTooltip?: boolean; showDisplay?: boolean; requiredDisplay?: boolean; arrowKeys?: boolean; icon?: Snippet; onChange(change: Appearance): void } = $props();
  const { message } = useKomandirUiHost();
  const text = (event: Event) => (event.currentTarget as HTMLInputElement).value || undefined;
</script>

{#if showLabel}
  <label class="ui-command-field">
    <span>{message("Label")}</span>
    <UiTextInput value={value.label ?? ""} placeholder={fallbackLabel} maxlength={100} oninput={(event: Event) => onChange({ label: text(event) })} />
  </label>
{/if}
{@render icon?.()}
{#if showTooltip}
  <label class="ui-command-field">
    <span>{message("Tooltip")}</span>
    <UiTextInput value={value.tooltip ?? ""} placeholder={value.label || fallbackLabel} maxlength={500} oninput={(event: Event) => onChange({ tooltip: text(event) })} />
  </label>
{/if}
{#if showDisplay}
  <div class="ui-command-field is-start">
    <span>{message("Toolbar button format")}</span>
    <UiCommandDisplay value={value.display} required={requiredDisplay} {arrowKeys} onChange={display => onChange({ display })} />
  </div>
{/if}

<style>
  .ui-command-field { display: grid; gap: 4px; min-width: 0; }
  .ui-command-field > span { color: var(--karatala-color-muted); font-size: var(--ui-font-small); }
  .is-start { justify-items: start; }
</style>
