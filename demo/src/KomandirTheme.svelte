<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { installHoverInput } from "@karatala/karatala-ts/dom-input";
  import "@karatala/ui-theme/komandir.css";
  import "@karatala/ui/controls.css";
  import UiTextInput from "@karatala/ui-rachana/UiTextInput.svelte";
  import { provideKomandirUiHost } from "@karatala/ui/host.ts";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiCheckButton from "@karatala/ui/UiCheckButton.svelte";
  import UiColorPicker from "@karatala/ui/UiColorPicker.svelte";
  import UiDropdown from "@karatala/ui/UiDropdown.svelte";
  import UiSegmentedControl from "@karatala/ui/UiSegmentedControl.svelte";
  import UiMiniPopup from "@karatala/ui/UiMiniPopup.svelte";
  import UiSwitch from "@karatala/ui/UiSwitch.svelte";
  import UiIcon from "@karatala/ui/UiIcon.svelte";
  import UiRowSweepHandle from "@karatala/ui/UiRowSweepHandle.svelte";
  import ThemeFields from "./ThemeFields.svelte";
  import { browserColorSampler } from "@karatala/ui/color-sampler.ts";
  import { themePalette } from "./theme-preview";
  import ThemeSwatches from "./ThemeSwatches.svelte";
  import "./theme-review.css";
  let { initialPalette = "komandir", compact = false }: { initialPalette?: string; compact?: boolean } = $props();
  provideKomandirUiHost({});
  onMount(() => installHoverInput(window));
  const colorSampler = browserColorSampler();
  let palette = $state(untrack(() => initialPalette));
  let itemColor = $state("#e08040");
  let automatic = $state(true);
  let amount = $state(75);
  let checked = $state(true);
  let text = $state("Sample");
  let choice = $state("all");
  let status = $state("Ready");
  let open = $state(false);
  let trigger = $state<HTMLElement | null>(null);
  const options = [{ value: "all", label: "All" }, { value: "files", label: "Files" }, { value: "folders", label: "Folders" }];
</script>

<div class="theme-case" use:themePalette={{ variant: "komandir", palette }}>
  <div class="theme-row"><UiDropdown label="Palette" value={palette} options={[{ value: "komandir", label: "KoMandir" }, { value: "dark", label: "Dark" }, { value: "light", label: "Light" }]} onChange={next => { palette = next; status = "Palette changed; sample values retained"; }} /><span>Item</span><UiColorPicker label="Item color" value={itemColor} draggable {colorSampler} onChange={next => itemColor = next} /></div>
  <div class="theme-row"><UiButton tone="primary" onclick={() => status = "Saved: " + text}>Save</UiButton><UiButton onclick={() => status = "Action requested"}>Action</UiButton><UiButton disabled>Unavailable</UiButton><UiButton tone="danger" onclick={() => status = "Remove requested"}>Remove</UiButton><UiButton variant="icon" filled  label="Close example" class="ui-close-button" onclick={() => status = "Close requested"}><UiIcon name="sharedControls.remove" size={16} /></UiButton></div>
  <div class="theme-row"><UiCheckButton label="Include folders" {checked} onChange={next => checked = next} /><UiSwitch label="Automatic mode" checked={automatic} onChange={next => automatic = next} /></div>
  <div class="theme-row"><UiDropdown label="File scope" value={choice} {options} onChange={next => choice = next} /></div>
  <ThemeFields bind:text bind:amount />
  <div class="theme-row"><UiSegmentedControl label="Scope" value={choice} {options} onChange={next => choice = next} /><UiButton onclick={event => { trigger = event.currentTarget; open = true; }}>Open popup</UiButton>{#if open}<UiMiniPopup title="Palette popup" {trigger} onClose={() => open = false} onFocusReturn={() => trigger?.focus()}><p>Popup uses this document's palette.</p><UiTextInput aria-label="Popup sample name" bind:value={text} /><UiButton onclick={() => open = false}>Close</UiButton></UiMiniPopup>{/if}</div>
  <section class="theme-popup-sample ui-mini-popup" aria-label="Always visible popup"><h4>Popup - always visible</h4><p>Text and field colors can be edited above.</p><UiTextInput aria-label="Pinned popup name" bind:value={text} /><UiDropdown label="Pinned popup scope" value={choice} {options} onChange={next => choice = next} /><div class="theme-row"><UiButton tone="primary" onclick={() => status = "Popup save requested"}>Save</UiButton><UiButton onclick={() => status = "Popup cancel requested"}>Cancel</UiButton><UiButton disabled>Unavailable</UiButton></div></section>
  <section class="theme-specific" aria-label="KoMandir specific controls"><h4>KoMandir specifics</h4><span>UiRowSweepHandle</span><UiRowSweepHandle label="Mark row" pressed={checked} onclick={() => checked = !checked} /></section>
  <output class="theme-status" aria-label="Theme example result">{status}</output>
  {#if !compact}<ThemeSwatches />{/if}
</div>
