<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { installHoverInput } from "@karatala/karatala-ts/dom-input";
  import "@karatala/ui-theme/komandir.css";
  import UiTextInput from "@karatala/ui-rachana/UiTextInput.svelte";
  import { provideKomandirUiHost } from "@karatala/ui-komandir/host.ts";
  import Button from "@karatala/ui-komandir/Button.svelte";
  import CheckButton from "@karatala/ui-komandir/CheckButton.svelte";
  import ColorPicker from "@karatala/ui-komandir/ColorPicker.svelte";
  import Dropdown from "@karatala/ui-komandir/Dropdown.svelte";
  import SegmentedControl from "@karatala/ui-komandir/SegmentedControl.svelte";
  import MiniPopup from "@karatala/ui-komandir/MiniPopup.svelte";
  import Switch from "@karatala/ui-komandir/Switch.svelte";
  import IconButton from "@karatala/ui-komandir/IconButton.svelte";
  import Icon from "@karatala/ui-komandir/Icon.svelte";
  import CheckMark from "@karatala/ui-komandir/CheckMark.svelte";
  import ThemeFields from "./ThemeFields.svelte";
  import { browserColorSampler } from "@karatala/ui-komandir/color-sampler.ts";
  import { themeEditing } from "./theme-editing";
  import palettes from "./palettes.json";
  import { komandirMacos15Palettes, themePalette } from "./theme-preview";
  import ThemeSwatches from "./ThemeSwatches.svelte";
  import "./theme-review.css";
  let { initialPalette = "commander", compact = false }: { initialPalette?: string; compact?: boolean } = $props();
  provideKomandirUiHost({});
  onMount(() => installHoverInput(window));
  const colorSampler = browserColorSampler();
  let palette = $state<keyof typeof palettes>(untrack(() => initialPalette in palettes ? initialPalette as keyof typeof palettes : "commander"));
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
  const sourceColors = $derived({ ...palettes.commander, ...palettes[palette] });
  const colors = $derived({ ...sourceColors, "--theme-workbench-raised": `color-mix(in srgb, ${sourceColors["--theme-workbench-surface"]}, ${sourceColors["--theme-workbench-foreground"]} ${palette === "light" ? 16 : 12}%)`, "--theme-workbench-hover": `color-mix(in srgb, ${sourceColors["--theme-workbench-surface"]}, ${sourceColors["--theme-workbench-foreground"]} ${palette === "light" ? 24 : 18}%)`, ...(palette !== "light" ? { "--karatala-color-popup-field": sourceColors["--theme-workbench-input"], "--karatala-color-on-accent": "#ffffff" } : {}), ...(palette === "commander" ? {} : komandirMacos15Palettes[palette]) });
  const fieldStyle = "--ui-text:var(--karatala-color-text);--ui-field-surface:var(--karatala-color-field);--ui-accent:var(--karatala-color-focus)";
</script>

<div class="theme-case" class:macos15={palette !== "commander"} use:themePalette={{ variant: "komandir", colors, mode: palette === "light" ? "light" : "dark" }} use:themeEditing={{ variant: "komandir", palette }} style="--ui-text:var(--theme-workbench-foreground);--ui-text-muted:var(--theme-workbench-muted);--ui-segment-surface:var(--theme-workbench-raised);--ui-accent-fill:var(--theme-workbench-accent);--ui-accent:var(--theme-workbench-accent);--ui-field-surface:var(--theme-workbench-input)">
  <div class="theme-row"><Dropdown label="Palette" value={palette} options={[{ value: "commander", label: "Commander" }, { value: "dark", label: "Dark · macOS 15" }, { value: "light", label: "Light · macOS 15" }]} onChange={next => { palette = next; status = "Palette changed; sample values retained"; }} /><span>Item</span><ColorPicker label="Item color" value={itemColor} draggable {colorSampler} onChange={next => itemColor = next} /></div>
  <div class="theme-row"><Button tone="primary" onclick={() => status = "Saved: " + text}>Save</Button><Button onclick={() => status = "Action requested"}>Action</Button><Button disabled>Unavailable</Button><Button tone="danger" onclick={() => status = "Remove requested"}>Remove</Button><IconButton label="Close example" class="ui-close-button" onclick={() => status = "Close requested"}><Icon name="sharedControls.remove" size={16} /></IconButton></div>
  <div class="theme-row"><CheckButton label="Include folders" {checked} onChange={next => checked = next} /><Switch label="Automatic mode" checked={automatic} onChange={next => automatic = next} /></div>
  <div class="theme-row"><Dropdown label="File scope" value={choice} {options} onChange={next => choice = next} /></div>
  <ThemeFields bind:text bind:amount />
  <div class="theme-row"><SegmentedControl label="Scope" value={choice} {options} onChange={next => choice = next} /><Button onclick={event => { trigger = event.currentTarget; open = true; }}>Open popup</Button>{#if open}<MiniPopup title="Palette popup" {trigger} onClose={() => open = false} onFocusReturn={() => trigger?.focus()}><p>Popup uses this document's palette.</p><UiTextInput aria-label="Popup sample name" bind:value={text} style={fieldStyle} /><Button onclick={() => open = false}>Close</Button></MiniPopup>{/if}</div>
  <section class="theme-popup-sample ui-mini-popup" aria-label="Always visible popup"><h4>Popup - always visible</h4><p>Text and field colors can be edited above.</p><UiTextInput aria-label="Pinned popup name" bind:value={text} style={fieldStyle} /><Dropdown label="Pinned popup scope" value={choice} {options} onChange={next => choice = next} /><div class="theme-row"><Button tone="primary" onclick={() => status = "Popup save requested"}>Save</Button><Button onclick={() => status = "Popup cancel requested"}>Cancel</Button><Button disabled>Unavailable</Button></div></section>
  <section class="theme-specific" aria-label="KoMandir specific controls"><h4>KoMandir specifics</h4><span>CheckMark</span><CheckMark {checked} /></section>
  <output class="theme-status" aria-label="Theme example result">{status}</output>
  {#if !compact}<ThemeSwatches />{/if}
</div>
