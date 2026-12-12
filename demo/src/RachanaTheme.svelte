<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { installHoverInput } from "@karatala/karatala-ts/dom-input";
  import "@karatala/ui-rachana/styles.css";
  import "@karatala/ui-theme/rachana.css";
  import { provideRachanaUiHost } from "@karatala/ui-rachana/host.ts";
  import UiButton from "@karatala/ui-rachana/UiButton.svelte";
  import UiColorPicker from "@karatala/ui-rachana/UiColorPicker.svelte";
  import UiTextInput from "@karatala/ui-rachana/UiTextInput.svelte";
  import UiCheckboxButton from "@karatala/ui-rachana/UiCheckboxButton.svelte";
  import UiSegmentedControl from "@karatala/ui-rachana/UiSegmentedControl.svelte";
  import UiSegmentedGroup from "@karatala/ui-rachana/UiSegmentedGroup.svelte";
  import UiSegmentedButton from "@karatala/ui-rachana/UiSegmentedButton.svelte";
  import UiSelect from "@karatala/ui-rachana/UiSelect.svelte";
  import UiMiniPopup from "@karatala/ui-rachana/UiMiniPopup.svelte";
  import UiSwitch from "@karatala/ui-rachana/UiSwitch.svelte";
  import UiStepControl from "@karatala/ui-rachana/UiStepControl.svelte";
  import UiWheelButton from "@karatala/ui-rachana/UiWheelButton.svelte";
  import { uiIcons } from "@karatala/ui-rachana/icons.ts";
  import ThemeFields from "./ThemeFields.svelte";
  import { browserColorSampler } from "@karatala/ui-komandir/color-sampler.ts";
  import { themeEditing } from "./theme-editing";
  import { rachanaPalettes, themePalette } from "./theme-preview";
  import ThemeSwatches from "./ThemeSwatches.svelte";
  import "./theme-review.css";
  let { initialPalette = "original", compact = false }: { initialPalette?: string; compact?: boolean } = $props();
  provideRachanaUiHost({ translate: (text, values) => text.replace(/\{([^}]+)\}/g, (match, key: string) => String(values?.[key] ?? match)) });
  onMount(() => installHoverInput(window));
  const colorSampler = browserColorSampler();
  let palette = $state(untrack(() => initialPalette));
  let itemColor = $state("#e08040");
  let automatic = $state(true);
  let text = $state("Sample");
  let amount = $state(75);
  let checked = $state(true);
  let choice = $state("all");
  let open = $state(false);
  let status = $state("Ready");
  const options = [{ value: "all", label: "All" }, { value: "files", label: "Files" }, { value: "folders", label: "Folders" }];
  const sourceColors = $derived(rachanaPalettes[palette]);
  const colors = $derived({ ...sourceColors, "--karatala-color-popup-field": sourceColors["--ui-field-surface"] });
  function choosePalette() { status = "Palette changed; sample values retained"; }
</script>

<div class="app-shell theme-case" data-appearance="rachana-dark" style:display="block" use:themePalette={{ variant: "rachana", colors, mode: palette === "light" ? "light" : "dark" }} use:themeEditing={{ variant: "rachana", palette }}>
  <div class="theme-row"><UiSelect label="Palette" bind:value={palette} onchange={choosePalette}><option value="original">Rachana default</option><option value="light">Rachana light colors</option><option value="shravanam">Shravanam colors</option></UiSelect><span>Item</span><UiColorPicker label="Item color" value={itemColor} draggable {colorSampler} onchange={next => itemColor = next} /></div>
  <div class="theme-row"><UiButton label="Save sample" text="Save" tone="primary" onclick={() => status = "Saved: " + text} /><UiButton label="Action" text="Action" onclick={() => status = "Action requested"} /><UiButton label="Unavailable action" text="Unavailable" disabled /><UiButton label="Remove" text="Remove" tone="danger" onclick={() => status = "Remove requested"} /><UiButton label="Close example" variant="icon" tone="close" path={uiIcons.close} onclick={() => status = "Close requested"} /></div>
  <div class="theme-row"><UiCheckboxButton label="Include folders" {checked} onchange={next => checked = next} /><UiSwitch label="Automatic mode" checked={automatic} onchange={next => automatic = next} /></div>
  <div class="theme-row"><UiSelect label="File scope" bind:value={choice}>{#each options as option}<option value={option.value}>{option.label}</option>{/each}</UiSelect></div>
  <ThemeFields bind:text bind:amount />
  <div class="theme-row"><UiSegmentedControl label="Scope" value={choice} {options} labelMode="all" onchange={next => choice = next} /><UiMiniPopup bind:open label="Palette popup">{#snippet trigger(attributes)}<UiButton {...attributes} label="Open themed popup" text="Open popup" />{/snippet}<p>Popup uses this document's palette.</p><UiTextInput aria-label="Popup sample name" bind:value={text} /><UiButton label="Close themed popup" text="Close" onclick={() => open = false} /></UiMiniPopup></div>
  <section class="theme-popup-sample ui-mini-popup shell-menu" aria-label="Always visible popup"><h4>Popup - always visible</h4><p>Text and field colors can be edited above.</p><UiTextInput aria-label="Pinned popup name" bind:value={text} /><UiSelect label="Pinned popup scope" bind:value={choice}>{#each options as option}<option value={option.value}>{option.label}</option>{/each}</UiSelect><div class="theme-row"><UiButton label="Popup save" text="Save" tone="primary" onclick={() => status = "Popup save requested"} /><UiButton label="Popup cancel" text="Cancel" onclick={() => status = "Popup cancel requested"} /><UiButton label="Popup unavailable" text="Unavailable" disabled /></div></section>
  <section class="theme-specific" aria-label="Rachana specific controls"><h4>Rachana specifics</h4><UiStepControl label="Step value" caption={String(amount)} upLabel="Increase step" downLabel="Decrease step" onup={() => amount += 1} ondown={() => amount -= 1} /><UiWheelButton label="Scope wheel" value={choice} {options} wheel onchange={next => choice = next} /><UiSegmentedGroup label="Plain segments" appearance="plain">{#each options as option}<UiSegmentedButton label={`Plain ${option.label}`} text={option.label} active={choice === option.value} onclick={() => choice = option.value} />{/each}</UiSegmentedGroup></section>
  <output class="theme-status" aria-label="Theme example result">{status}</output>
  {#if !compact}<ThemeSwatches />{/if}
</div>
