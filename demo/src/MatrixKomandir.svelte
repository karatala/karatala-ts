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
  import { komandirMacos15Palettes, themePalette } from "./theme-preview";
  import { defaultMatrixState, matrixFrame, type MatrixState } from "./matrix-frame";
  import "./theme-review.css";
  import "./theme-matrix.css";
  let { palette: paletteName }: { palette: string } = $props();
  provideKomandirUiHost({});
  onMount(() => installHoverInput(window));
  const palette = $derived((paletteName in palettes ? paletteName : "komandir") as keyof typeof palettes);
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
  const colors = $derived({ ...sourceColors, "--theme-workbench-raised": `color-mix(in srgb, ${sourceColors["--theme-workbench-surface"]}, ${sourceColors["--theme-workbench-foreground"]} ${palette === "light" ? 16 : 12}%)`, "--theme-workbench-hover": `color-mix(in srgb, ${sourceColors["--theme-workbench-surface"]}, ${sourceColors["--theme-workbench-foreground"]} ${palette === "light" ? 24 : 18}%)`, ...(palette !== "light" ? { "--karatala-color-popup-field": sourceColors["--theme-workbench-input"], "--karatala-color-on-accent": "#ffffff" } : {}), ...(palette === "komandir" ? {} : komandirMacos15Palettes[palette]) });
  const fieldStyle = "--ui-text:var(--karatala-color-text);--ui-field-surface:var(--karatala-color-field);--ui-accent:var(--karatala-color-focus)";
  let checked = $state(true);
  let switched = $state(true);
  function applyState(next: MatrixState) { states = next; checked = switched = next.on; text = next.empty ? "" : text || "Sample"; note = next.empty ? "" : note || "Multiline sample"; }
  const field = $derived({ disabled: states.disabled, readonly: states.readonly, "aria-invalid": states.invalid || undefined, placeholder: "Placeholder", style: fieldStyle });
</script>

<div class="theme-case matrix-case" class:macos15={palette !== "komandir"} use:themePalette={{ variant: "komandir", colors, mode: palette === "light" ? "light" : "dark" }} use:themeEditing={{ variant: "komandir", palette }} use:matrixFrame={applyState} style="--ui-text:var(--theme-workbench-foreground);--ui-text-muted:var(--theme-workbench-muted);--ui-segment-surface:var(--theme-workbench-raised);--ui-accent-fill:var(--theme-workbench-accent);--ui-accent:var(--theme-workbench-accent);--ui-field-surface:var(--theme-workbench-input)">
  <div class="matrix-row" data-row="buttons"><UiButton tone="primary" disabled={states.disabled}>Save</UiButton><UiButton disabled={states.disabled}>Action</UiButton><UiButton tone="danger" disabled={states.disabled}>Remove</UiButton><UiButton variant="icon" filled label="Close" class="ui-close-button" disabled={states.disabled}><UiIcon name="sharedControls.remove" size={16} /></UiButton></div>
  <div class="matrix-row" data-row="checks"><UiCheckButton label="Include folders" {checked} disabled={states.disabled} onChange={next => checked = next} /><UiSwitch label="Automatic" checked={switched} disabled={states.disabled} onChange={next => switched = next} /></div>
  <div class="matrix-row" data-row="select"><UiDropdown label="File scope" value={choice} {options} disabled={states.disabled} onChange={next => choice = next} /></div>
  <div data-appearance="shared-fields" style="--ui-accent-fill:var(--karatala-color-accent)">
    <div class="matrix-row" data-row="text"><UiTextInput aria-label="Name" bind:value={text} {...field} /></div>
    <div class="matrix-row" data-row="textarea"><UiTextArea aria-label="Note" rows={2} bind:value={note} {...field} /></div>
    <div class="matrix-row" data-row="number"><UiNumberStepper label="Amount" value={amount} min={0} max={100} suffix="%" disabled={states.disabled} onchange={value => amount = value} /></div>
    <div class="matrix-row" data-row="slider"><UiPositionSlider label="Position" value={position} max={100} disabled={states.disabled} onchange={value => position = value} /></div>
  </div>
  <div class="matrix-row" data-row="segments"><UiSegmentedControl label="Scope" value={states.on ? choice : ""} {options} disabled={states.disabled} onChange={next => choice = next} /></div>
  <div class="matrix-row" data-row="values"><UiSplitButton label="Save" menuLabel="More save actions" expanded={false} disabled={states.disabled} menuDisabled={states.disabled} onAction={() => {}} onMenu={() => {}}>Save</UiSplitButton></div>
  <div class="matrix-row" data-row="color"><UiColorPicker label="Item color" value={itemColor} onChange={next => itemColor = next} /></div>
  <div class="matrix-row" data-row="keys"><UiKeycap text="Ctrl" disabled={states.disabled} /><UiKeycap text="K" disabled={states.disabled} /><UiKeycap text="Gray" tone="gray" disabled={states.disabled} /><UiKeycap text="Conflict" tone="red" disabled={states.disabled} /><UiHotkeyHint bindings={[{ ctrl: true, key: "s" }]} /></div>
  <div class="matrix-row" data-row="hotkeys"><UiHotkeyEditor label="Save" {bindings} defaults={[{ ctrl: true, key: "s" }]} disabled={states.disabled} conflict={states.invalid} onchange={next => bindings = [...next]} /></div>
  <div class="matrix-row" data-row="loading"><UiLoading label="Loading" size={20} /><UiLoading label="Loading dots" kind="dots" size={20} /></div>
  <div class="matrix-row" data-row="info"><UiMessageBar role="status" message="The sample is ready." /><UiPathLabel value="/Documents/Projects/Archive/recording.wav" /></div>
  <section class="matrix-row theme-popup-sample ui-mini-popup" data-row="popup" aria-label="Popup surface"><UiTextInput aria-label="Popup name" bind:value={text} {...field} /><UiButton tone="primary" disabled={states.disabled}>Save</UiButton><UiButton disabled={states.disabled}>Cancel</UiButton></section>
  <div class="matrix-row" data-row="specific"><UiRowSweepHandle label="Mark row" pressed={checked} onclick={() => checked = !checked} /></div>
</div>
