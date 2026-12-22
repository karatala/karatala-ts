<script lang="ts">
  import { onMount } from "svelte";
  import { installHoverInput } from "@karatala/karatala-ts/dom-input";
  import "@karatala/ui-rachana/styles.css";
  import "@karatala/ui-theme/rachana.css";
  import { provideRachanaUiHost } from "@karatala/ui-rachana/host.ts";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiKeycap from "@karatala/ui/UiKeycap.svelte";
  import UiColorPicker from "@karatala/ui-rachana/UiColorPicker.svelte";
  import UiTextInput from "@karatala/ui-rachana/UiTextInput.svelte";
  import UiTextArea from "@karatala/ui-rachana/UiTextArea.svelte";
  import UiNumberStepper from "@karatala/ui-rachana/UiNumberStepper.svelte";
  import UiPositionSlider from "@karatala/ui-rachana/UiPositionSlider.svelte";
  import UiCheckboxButton from "@karatala/ui-rachana/UiCheckboxButton.svelte";
  import UiSegmentedControl from "@karatala/ui-rachana/UiSegmentedControl.svelte";
  import UiSegmentedGroup from "@karatala/ui-rachana/UiSegmentedGroup.svelte";
  import UiSegmentedButton from "@karatala/ui-rachana/UiSegmentedButton.svelte";
  import UiSelect from "@karatala/ui-rachana/UiSelect.svelte";
  import UiSwitch from "@karatala/ui-rachana/UiSwitch.svelte";
  import UiStepControl from "@karatala/ui-rachana/UiStepControl.svelte";
  import UiWheelButton from "@karatala/ui-rachana/UiWheelButton.svelte";
  import UiValueControl from "@karatala/ui-rachana/UiValueControl.svelte";
  import UiZoomSelect from "@karatala/ui-rachana/UiZoomSelect.svelte";
  import UiComboButton from "@karatala/ui-rachana/UiComboButton.svelte";
  import UiHotkeyEditor from "@karatala/ui-rachana/UiHotkeyEditor.svelte";
  import UiHotkeyHint from "@karatala/ui-rachana/UiHotkeyHint.svelte";
  import UiLoading from "@karatala/ui-rachana/UiLoading.svelte";
  import UiTimelineFlag from "@karatala/ui-rachana/UiTimelineFlag.svelte";
  import UiFavoriteButton from "@karatala/ui-rachana/UiFavoriteButton.svelte";
  import { uiIcons } from "@karatala/ui-rachana/icons.ts";
  import type { KeyboardShortcut } from "@karatala/ui/shortcut-codec.ts";
  import { themeEditing } from "./theme-editing";
  import { SHARED_THEME_COLORS, appThemeRoles } from "@karatala/karatala-ts/app-theme";
  import { rachanaPalettes, themePalette } from "./theme-preview";
  import { crossThemeSource } from "./theme-sources";
  import { defaultMatrixState, matrixFrame, type MatrixState } from "./matrix-frame";
  import StateSamples from "./StateSamples.svelte";
  import "./theme-review.css";
  import "./theme-matrix.css";
  let { palette }: { palette: string } = $props();
  provideRachanaUiHost({ translate: (text, values) => text.replace(/\{([^}]+)\}/g, (match, key: string) => String(values?.[key] ?? match)) });
  onMount(() => installHoverInput(window));
  let states = $state<MatrixState>(defaultMatrixState);
  let text = $state("Sample");
  let note = $state("Multiline sample");
  let amount = $state(75);
  let position = $state(35);
  let zoom = $state(100);
  let choice = $state("all");
  let itemColor = $state("#e08040");
  let bindings = $state<KeyboardShortcut[]>([{ ctrl: true, key: "s" }]);
  const options = [{ value: "all", label: "All" }, { value: "files", label: "Files" }, { value: "folders", label: "Folders" }];
  const sourceColors = $derived(rachanaPalettes[palette] ?? rachanaPalettes.original);
  // Light and Dark are the shared themes: all colors come from the app-theme roles, as in the applications.
  // KoMandir has no Rachana palette: this column shows it through the shared roles made from its source colors (theme-sources.ts).
  const shared = $derived(palette === "light" || palette === "dark" ? SHARED_THEME_COLORS[palette] : palette === "komandir" ? crossThemeSource(palette) : undefined);
  const colors = $derived(shared ? { "--theme-background": shared.background, "--theme-panels": shared.panels, "--theme-text": shared.text, "--theme-accent": shared.accent, ...appThemeRoles(shared, palette === "light" ? "light" : "dark") } : { ...sourceColors, "--karatala-color-popup-field": sourceColors["--ui-field-surface"] });
  let checked = $state(true);
  let switched = $state(true);
  function applyState(next: MatrixState) { states = next; checked = switched = next.on; text = next.empty ? "" : text || "Sample"; note = next.empty ? "" : note || "Multiline sample"; }
  const field = $derived({ readonly: states.readonly, "aria-invalid": states.invalid || undefined, placeholder: "Placeholder" });
</script>

<div class="app-shell theme-case matrix-case" data-appearance="rachana-dark" use:themePalette={{ variant: "rachana", colors, mode: palette === "light" ? "light" : "dark", roles: !!shared }} use:themeEditing={{ variant: "rachana", palette: shared ? "shared" : palette }} use:matrixFrame={applyState}>
  {#snippet buttonsRow(off: boolean)}<UiButton label="Save" text="Save" tone="primary" disabled={off} /><UiButton label="Action" text="Action" disabled={off} /><UiButton label="Remove" text="Remove" tone="danger" disabled={off} /><UiButton label="Close" variant="icon" tone="close" path={uiIcons.close} disabled={off} />{/snippet}
  <div class="matrix-row" data-row="buttons">{@render buttonsRow(states.disabled)}<StateSamples controls={buttonsRow} /></div>
  {#snippet checksRow(off: boolean)}<UiCheckboxButton label="Include folders" {checked} disabled={off} onchange={next => checked = next} /><UiSwitch label="Automatic" checked={switched} disabled={off} onchange={next => switched = next} />{/snippet}
  <div class="matrix-row" data-row="checks">{@render checksRow(states.disabled)}<StateSamples controls={checksRow} /></div>
  {#snippet selectRow(off: boolean)}<UiSelect label="File scope" bind:value={choice} disabled={off}>{#each options as option}<option value={option.value}>{option.label}</option>{/each}</UiSelect>{/snippet}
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
  {#snippet segmentsRow(off: boolean)}<UiSegmentedControl label="Scope" value={states.on ? choice : ""} {options} labelMode="all" disabled={off} onchange={next => choice = next} /><UiSegmentedControl label="Scope, split" split value={states.on ? choice : ""} {options} labelMode="all" disabled={off} onchange={next => choice = next} /><UiSegmentedGroup label="Plain segments" appearance="plain">{#each options as option}<UiSegmentedButton label={`Plain ${option.label}`} text={option.label} active={states.on && choice === option.value} disabled={off} onclick={() => choice = option.value} />{/each}</UiSegmentedGroup>{/snippet}
  <div class="matrix-row" data-row="segments">{@render segmentsRow(states.disabled)}<StateSamples controls={segmentsRow} wide /></div>
  {#snippet valuesRow(off: boolean)}<UiValueControl label="Volume" value={amount} max={100} resetValue={75} disabled={off} onchange={value => amount = value} /><UiZoomSelect label="Zoom" value={zoom} disabled={off} onchange={value => zoom = value} /><UiComboButton label="Scope grid" value={choice} {options} disabled={off} onchange={next => choice = next} />{/snippet}
  <div class="matrix-row" data-row="values">{@render valuesRow(states.disabled)}<StateSamples controls={valuesRow} /></div>
  <div class="matrix-row" data-row="color"><UiColorPicker label="Item color" value={itemColor} onchange={next => itemColor = next} /></div>
  {#snippet keysRow(off: boolean)}<UiKeycap text="Ctrl" disabled={off} /><UiKeycap text="K" disabled={off} /><UiKeycap text="Gray" tone="gray" disabled={off} /><UiKeycap text="Conflict" tone="red" disabled={off} /><UiHotkeyHint value="Save: Ctrl+S" />{/snippet}
  <div class="matrix-row" data-row="keys">{@render keysRow(states.disabled)}<StateSamples controls={keysRow} states={["disabled"]} /></div>
  {#snippet hotkeysRow(off: boolean)}<UiHotkeyEditor label="Save" {bindings} defaults={[{ ctrl: true, key: "s" }]} disabled={off} conflict={states.invalid} onchange={next => bindings = [...next]} />{/snippet}
  <div class="matrix-row" data-row="hotkeys">{@render hotkeysRow(states.disabled)}<StateSamples controls={hotkeysRow} /></div>
  <div class="matrix-row" data-row="loading"><UiLoading label="Loading" size={20} /><UiLoading label="Loading dots" kind="dots" size={20} /></div>
  {#snippet infoRow(off: boolean)}<UiTimelineFlag label="Section marker" text="Verse" color={itemColor} /><div data-favorite-item><UiFavoriteButton label="Favorite" active={states.on} onclick={() => {}} /></div>{/snippet}
  <div class="matrix-row" data-row="info">{@render infoRow(states.disabled)}<StateSamples controls={infoRow} states={["hover", "focus"]} /></div>
  <section class="matrix-row theme-popup-sample ui-mini-popup shell-menu" data-row="popup" aria-label="Popup surface"><UiTextInput aria-label="Popup name" bind:value={text} {...field} disabled={states.disabled} /><UiButton label="Popup save" text="Save" tone="primary" disabled={states.disabled} /><UiButton label="Popup cancel" text="Cancel" disabled={states.disabled} /></section>
  <!-- The same containers as the Rachana command palette: its size, surface and hover rules of the wheel and the double buttons apply only inside them. -->
  {#snippet toolRow(off: boolean)}<UiStepControl label="Step value" caption={String(amount)} upLabel="Increase step" downLabel="Decrease step" disabled={off} onup={() => amount += 1} ondown={() => amount -= 1} /><UiWheelButton toolbar label="Scope wheel" value={choice} {options} wheel disabled={off} onchange={next => choice = next} /><UiStepControl orientation="horizontal" opposite label="Navigation"><span class="command-item"><UiButton toolbar variant="icon" path={uiIcons.arrowLeft} label="Previous" disabled={off} /></span><span class="command-item"><UiButton toolbar variant="icon" path={uiIcons.arrowRight} label="Next" disabled={off} /></span></UiStepControl><UiSegmentedControl label="Pair" compact value={states.on ? "all" : ""} options={options.slice(0, 2)} labelMode="all" disabled={off} onchange={() => {}} />{/snippet}
  <div class="matrix-row command-palette ui-tool-grid" data-row="specific"><div class="tool-groups"><div class="notation-tools">{@render toolRow(states.disabled)}<StateSamples controls={toolRow} /></div></div></div>
</div>
