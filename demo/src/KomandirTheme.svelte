<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { installHoverInput } from "@karatala/karatala-ts/dom-input";
  import "@karatala/ui-theme/komandir.css";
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
  import { themeEditing } from "./theme-editing";
  import palettes from "./palettes.json";
  import { komandirMacos15Palettes, themePalette } from "./theme-preview";
  import ThemeSwatches from "./ThemeSwatches.svelte";
  import "./theme-review.css";
  let { initialPalette = "komandir", compact = false }: { initialPalette?: string; compact?: boolean } = $props();
  provideKomandirUiHost({});
  onMount(() => installHoverInput(window));
  const colorSampler = browserColorSampler();
  let palette = $state<keyof typeof palettes>(untrack(() => initialPalette in palettes ? initialPalette as keyof typeof palettes : "komandir"));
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
  const sourceColors = $derived({ ...palettes.komandir, ...palettes[palette] });
  const colors = $derived({ ...sourceColors, "--theme-workbench-raised": `color-mix(in srgb, ${sourceColors["--theme-workbench-surface"]}, ${sourceColors["--theme-workbench-foreground"]} ${palette === "light" ? 16 : 12}%)`, "--theme-workbench-hover": `color-mix(in srgb, ${sourceColors["--theme-workbench-surface"]}, ${sourceColors["--theme-workbench-foreground"]} ${palette === "light" ? 24 : 18}%)`, ...(palette !== "light" ? { "--karatala-color-popup-field": sourceColors["--theme-workbench-input"], "--karatala-color-on-accent": "#ffffff" } : {}), ...(palette === "komandir" ? {} : komandirMacos15Palettes[palette]) });
  const fieldStyle = "--ui-text:var(--karatala-color-text);--ui-field-surface:var(--karatala-color-field);--ui-accent:var(--karatala-color-focus)";
</script>

<div class="theme-case" class:macos15={palette !== "komandir"} use:themePalette={{ variant: "komandir", colors, mode: palette === "light" ? "light" : "dark" }} use:themeEditing={{ variant: "komandir", palette }} style="--ui-text:var(--theme-workbench-foreground);--ui-text-muted:var(--theme-workbench-muted);--ui-segment-surface:var(--theme-workbench-raised);--ui-accent-fill:var(--theme-workbench-accent);--ui-accent:var(--theme-workbench-accent);--ui-field-surface:var(--theme-workbench-input)">
  <div class="theme-row"><UiDropdown label="Palette" value={palette} options={[{ value: "komandir", label: "KoMandir" }, { value: "dark", label: "Dark" }, { value: "light", label: "Light" }]} onChange={next => { palette = next; status = "Palette changed; sample values retained"; }} /><span>Item</span><UiColorPicker label="Item color" value={itemColor} draggable {colorSampler} onChange={next => itemColor = next} /></div>
  <div class="theme-row"><UiButton tone="primary" onclick={() => status = "Saved: " + text}>Save</UiButton><UiButton onclick={() => status = "Action requested"}>Action</UiButton><UiButton disabled>Unavailable</UiButton><UiButton tone="danger" onclick={() => status = "Remove requested"}>Remove</UiButton><UiButton variant="icon" filled  label="Close example" class="ui-close-button" onclick={() => status = "Close requested"}><UiIcon name="sharedControls.remove" size={16} /></UiButton></div>
  <div class="theme-row"><UiCheckButton label="Include folders" {checked} onChange={next => checked = next} /><UiSwitch label="Automatic mode" checked={automatic} onChange={next => automatic = next} /></div>
  <div class="theme-row"><UiDropdown label="File scope" value={choice} {options} onChange={next => choice = next} /></div>
  <ThemeFields bind:text bind:amount />
  <div class="theme-row"><UiSegmentedControl label="Scope" value={choice} {options} onChange={next => choice = next} /><UiButton onclick={event => { trigger = event.currentTarget; open = true; }}>Open popup</UiButton>{#if open}<UiMiniPopup title="Palette popup" {trigger} onClose={() => open = false} onFocusReturn={() => trigger?.focus()}><p>Popup uses this document's palette.</p><UiTextInput aria-label="Popup sample name" bind:value={text} style={fieldStyle} /><UiButton onclick={() => open = false}>Close</UiButton></UiMiniPopup>{/if}</div>
  <section class="theme-popup-sample ui-mini-popup" aria-label="Always visible popup"><h4>Popup - always visible</h4><p>Text and field colors can be edited above.</p><UiTextInput aria-label="Pinned popup name" bind:value={text} style={fieldStyle} /><UiDropdown label="Pinned popup scope" value={choice} {options} onChange={next => choice = next} /><div class="theme-row"><UiButton tone="primary" onclick={() => status = "Popup save requested"}>Save</UiButton><UiButton onclick={() => status = "Popup cancel requested"}>Cancel</UiButton><UiButton disabled>Unavailable</UiButton></div></section>
  <section class="theme-specific" aria-label="KoMandir specific controls"><h4>KoMandir specifics</h4><span>UiRowSweepHandle</span><UiRowSweepHandle label="Mark row" pressed={checked} onclick={() => checked = !checked} /></section>
  <output class="theme-status" aria-label="Theme example result">{status}</output>
  {#if !compact}<ThemeSwatches />{/if}
</div>
