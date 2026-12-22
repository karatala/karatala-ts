<script lang="ts">
  import { onMount } from "svelte";
  import { installHoverInput } from "@karatala/karatala-ts/dom-input";
  import "@karatala/ui-theme/komandir.css";
  import { provideKomandirUiHost } from "@karatala/ui/host.ts";
  import UiTextInput from "@karatala/ui-rachana/UiTextInput.svelte";
  import UiTextArea from "@karatala/ui-rachana/UiTextArea.svelte";
  import UiPositionSlider from "@karatala/ui-rachana/UiPositionSlider.svelte";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiCheckButton from "@karatala/ui/UiCheckButton.svelte";
  import UiColorPicker from "@karatala/ui/UiColorPicker.svelte";
  import UiDropdown from "@karatala/ui/UiDropdown.svelte";
  import UiNumberStepper from "@karatala/ui/UiNumberStepper.svelte";
  import UiSegmentedControl from "@karatala/ui/UiSegmentedControl.svelte";
  import UiSplitButton from "@karatala/ui/UiSplitButton.svelte";
  import UiSwitch from "@karatala/ui/UiSwitch.svelte";
  import UiIcon from "@karatala/ui/UiIcon.svelte";
  import UiKeycap from "@karatala/ui/UiKeycap.svelte";
  import UiHotkeyEditor from "@karatala/ui/UiHotkeyEditor.svelte";
  import UiHotkeyHint from "@karatala/ui/UiHotkeyHint.svelte";
  import UiLoading from "@karatala/ui/UiLoading.svelte";
  import UiMessageBar from "@karatala/ui/UiMessageBar.svelte";
  import UiPathLabel from "@karatala/ui/UiPathLabel.svelte";
  import UiRowSweepHandle from "@karatala/ui/UiRowSweepHandle.svelte";
  import type { KeyboardShortcut } from "@karatala/ui/shortcut-codec.ts";
  import { themeEditing } from "./theme-editing";
  import palettes from "./palettes.json";
  import { SHARED_THEME_COLORS, appThemeRoles } from "@karatala/karatala-ts/app-theme";
  import { komandirMacos15Palettes, themePalette } from "./theme-preview";
  import { crossThemeSource } from "./theme-sources";
  import { defaultMatrixState, matrixFrame, type MatrixState } from "./matrix-frame";
  import StateSamples from "./StateSamples.svelte";
  import "./theme-review.css";
  import "./theme-matrix.css";
  let { palette: paletteName }: { palette: string } = $props();
  provideKomandirUiHost({});
  onMount(() => installHoverInput(window));
  // Rachana and Shravanam have no KoMandir palette: this column shows them through the shared roles made from their source colors (theme-sources.ts).
  const cross = $derived(paletteName === "original" || paletteName === "shravanam" ? crossThemeSource(paletteName) : undefined);
  const palette = $derived((cross ? "dark" : paletteName in palettes ? paletteName : "komandir") as keyof typeof palettes);
  let states = $state<MatrixState>(defaultMatrixState);
  let text = $state("Sample");
  let note = $state("Multiline sample");
  let amount = $state(75);
  let position = $state(35);
  let choice = $state("all");
  let itemColor = $state("#e08040");
  let bindings = $state<KeyboardShortcut[]>([{ ctrl: true, key: "s" }]);
  const options = [{ value: "all", label: "All" }, { value: "files", label: "Files" }, { value: "folders", label: "Folders" }];
  // The same color set as KomandirTheme.svelte on /themes.
  const sourceColors = $derived({ ...palettes.komandir, ...palettes[palette] });
  // Dark and Light are the shared themes: the KoMandir workbench colors come from the app-theme roles, as in KoMandir appearance.ts.
  const sharedColors = $derived.by(() => {
    if (palette !== "dark" && palette !== "light") return {};
    const shared = cross ?? SHARED_THEME_COLORS[palette], roles = appThemeRoles(shared, palette);
    return { "--theme-workbench-background": shared.background, "--theme-workbench-surface": shared.popup, "--theme-workbench-raised": roles["--karatala-color-control"], "--theme-workbench-hover": roles["--karatala-color-control-hover"], "--theme-workbench-foreground": shared.text, "--theme-workbench-muted": roles["--karatala-color-muted"], "--theme-workbench-accent": shared.accent, "--theme-workbench-input": shared.field, ...roles };
  });
  const colors = $derived({ ...sourceColors, "--theme-workbench-raised": `color-mix(in srgb, ${sourceColors["--theme-workbench-surface"]}, ${sourceColors["--theme-workbench-foreground"]} ${palette === "light" ? 16 : 12}%)`, "--theme-workbench-hover": `color-mix(in srgb, ${sourceColors["--theme-workbench-surface"]}, ${sourceColors["--theme-workbench-foreground"]} ${palette === "light" ? 24 : 18}%)`, ...(palette !== "light" ? { "--karatala-color-popup-field": sourceColors["--theme-workbench-input"], "--karatala-color-on-accent": "#ffffff" } : {}), ...(palette === "komandir" ? {} : komandirMacos15Palettes[palette]), ...sharedColors });
  const fieldStyle = "--ui-text:var(--karatala-color-text);--ui-field-surface:var(--karatala-color-field);--ui-accent:var(--karatala-color-focus)";
  let checked = $state(true);
  let switched = $state(true);
  function applyState(next: MatrixState) { states = next; checked = switched = next.on; text = next.empty ? "" : text || "Sample"; note = next.empty ? "" : note || "Multiline sample"; }
  const field = $derived({ readonly: states.readonly, "aria-invalid": states.invalid || undefined, placeholder: "Placeholder", style: fieldStyle });
</script>

<div class="theme-case matrix-case" class:macos15={palette !== "komandir"} use:themePalette={{ variant: "komandir", colors, mode: palette === "light" ? "light" : "dark", roles: palette !== "komandir" }} use:themeEditing={{ variant: "komandir", palette: palette === "komandir" ? palette : "shared" }} use:matrixFrame={applyState} style="--ui-text:var(--theme-workbench-foreground);--ui-text-muted:var(--theme-workbench-muted);--ui-segment-surface:var(--theme-workbench-raised);--ui-accent-fill:var(--theme-workbench-accent);--ui-accent:var(--theme-workbench-accent);--ui-field-surface:var(--theme-workbench-input)">
  {#snippet buttonsRow(off: boolean)}<UiButton tone="primary" disabled={off}>Save</UiButton><UiButton disabled={off}>Action</UiButton><UiButton tone="danger" disabled={off}>Remove</UiButton><UiButton variant="icon" filled label="Close" class="ui-close-button" disabled={off}><UiIcon name="sharedControls.remove" size={16} /></UiButton>{/snippet}
  <div class="matrix-row" data-row="buttons">{@render buttonsRow(states.disabled)}<StateSamples controls={buttonsRow} /></div>
  {#snippet checksRow(off: boolean)}<UiCheckButton label="Include folders" {checked} disabled={off} onChange={next => checked = next} /><UiSwitch label="Automatic" checked={switched} disabled={off} onChange={next => switched = next} />{/snippet}
  <div class="matrix-row" data-row="checks">{@render checksRow(states.disabled)}<StateSamples controls={checksRow} /></div>
  {#snippet selectRow(off: boolean)}<UiDropdown label="File scope" value={choice} {options} disabled={off} onChange={next => choice = next} />{/snippet}
  <div class="matrix-row" data-row="select">{@render selectRow(states.disabled)}<StateSamples controls={selectRow} /></div>
  <div data-appearance="shared-fields" style="--ui-accent-fill:var(--karatala-color-accent)">
    {#snippet textRow(off: boolean)}<UiTextInput aria-label="Name" bind:value={text} {...field} disabled={off} />{/snippet}
    <div class="matrix-row" data-row="text">{@render textRow(states.disabled)}<StateSamples controls={textRow} /></div>
    {#snippet textareaRow(off: boolean)}<UiTextArea aria-label="Note" rows={2} bind:value={note} {...field} disabled={off} />{/snippet}
    <div class="matrix-row" data-row="textarea">{@render textareaRow(states.disabled)}<StateSamples controls={textareaRow} /></div>
    {#snippet numberRow(off: boolean)}<UiNumberStepper label="Amount" value={amount} min={0} max={100} suffix="%" disabled={off} onchange={value => amount = value} />{/snippet}
    <div class="matrix-row" data-row="number">{@render numberRow(states.disabled)}<StateSamples controls={numberRow} /></div>
    {#snippet sliderRow(off: boolean)}<UiPositionSlider label="Position" value={position} max={100} disabled={off} onchange={value => position = value} />{/snippet}
    <div class="matrix-row" data-row="slider">{@render sliderRow(states.disabled)}<StateSamples controls={sliderRow} wide /></div>
  </div>
  {#snippet segmentsRow(off: boolean)}<UiSegmentedControl label="Scope" split={false} value={states.on ? choice : ""} {options} disabled={off} onChange={next => choice = next} /><UiSegmentedControl label="Scope, split" value={states.on ? choice : ""} {options} disabled={off} onChange={next => choice = next} />{/snippet}
  <div class="matrix-row" data-row="segments">{@render segmentsRow(states.disabled)}<StateSamples controls={segmentsRow} wide /></div>
  {#snippet valuesRow(off: boolean)}<UiSplitButton label="Save" menuLabel="More save actions" expanded={false} disabled={off} menuDisabled={off} onAction={() => {}} onMenu={() => {}}>Save</UiSplitButton>{/snippet}
  <div class="matrix-row" data-row="values">{@render valuesRow(states.disabled)}<StateSamples controls={valuesRow} /></div>
  <div class="matrix-row" data-row="color"><UiColorPicker label="Item color" value={itemColor} onChange={next => itemColor = next} /></div>
  {#snippet keysRow(off: boolean)}<UiKeycap text="Ctrl" disabled={off} /><UiKeycap text="K" disabled={off} /><UiKeycap text="Gray" tone="gray" disabled={off} /><UiKeycap text="Conflict" tone="red" disabled={off} /><UiHotkeyHint bindings={[{ ctrl: true, key: "s" }]} />{/snippet}
  <div class="matrix-row" data-row="keys">{@render keysRow(states.disabled)}<StateSamples controls={keysRow} states={["disabled"]} /></div>
  {#snippet hotkeysRow(off: boolean)}<UiHotkeyEditor label="Save" {bindings} defaults={[{ ctrl: true, key: "s" }]} disabled={off} conflict={states.invalid} onchange={next => bindings = [...next]} />{/snippet}
  <div class="matrix-row" data-row="hotkeys">{@render hotkeysRow(states.disabled)}<StateSamples controls={hotkeysRow} /></div>
  <div class="matrix-row" data-row="loading"><UiLoading label="Loading" size={20} /><UiLoading label="Loading dots" kind="dots" size={20} /></div>
  <div class="matrix-row" data-row="info"><UiMessageBar role="status" message="The sample is ready." /><UiPathLabel value="/Documents/Projects/Archive/recording.wav" /></div>
  <section class="matrix-row theme-popup-sample ui-mini-popup" data-row="popup" aria-label="Popup surface"><UiTextInput aria-label="Popup name" bind:value={text} {...field} disabled={states.disabled} /><UiButton tone="primary" disabled={states.disabled}>Save</UiButton><UiButton disabled={states.disabled}>Cancel</UiButton></section>
  {#snippet specificRow(off: boolean)}<UiRowSweepHandle label="Mark row" pressed={checked} onclick={() => checked = !checked} />{/snippet}
  <div class="matrix-row" data-row="specific">{@render specificRow(states.disabled)}<StateSamples controls={specificRow} states={["hover", "pressed"]} /></div>
</div>
