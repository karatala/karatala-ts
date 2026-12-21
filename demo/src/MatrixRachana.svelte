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
  import { rachanaPalettes, themePalette } from "./theme-preview";
  import { defaultMatrixState, matrixFrame, type MatrixState } from "./matrix-frame";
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
  const colors = $derived({ ...sourceColors, "--karatala-color-popup-field": sourceColors["--ui-field-surface"] });
  let checked = $state(true);
  let switched = $state(true);
  function applyState(next: MatrixState) { states = next; checked = switched = next.on; text = next.empty ? "" : text || "Sample"; note = next.empty ? "" : note || "Multiline sample"; }
  const field = $derived({ disabled: states.disabled, readonly: states.readonly, "aria-invalid": states.invalid || undefined, placeholder: "Placeholder" });
</script>

<div class="app-shell theme-case matrix-case" data-appearance="rachana-dark" use:themePalette={{ variant: "rachana", colors, mode: palette === "light" ? "light" : "dark" }} use:themeEditing={{ variant: "rachana", palette }} use:matrixFrame={applyState}>
  <div class="matrix-row" data-row="buttons"><UiButton label="Save" text="Save" tone="primary" disabled={states.disabled} /><UiButton label="Action" text="Action" disabled={states.disabled} /><UiButton label="Remove" text="Remove" tone="danger" disabled={states.disabled} /><UiButton label="Close" variant="icon" tone="close" path={uiIcons.close} disabled={states.disabled} /></div>
  <div class="matrix-row" data-row="checks"><UiCheckboxButton label="Include folders" {checked} disabled={states.disabled} onchange={next => checked = next} /><UiSwitch label="Automatic" checked={switched} disabled={states.disabled} onchange={next => switched = next} /></div>
  <div class="matrix-row" data-row="select"><UiSelect label="File scope" bind:value={choice} disabled={states.disabled}>{#each options as option}<option value={option.value}>{option.label}</option>{/each}</UiSelect></div>
  <div data-appearance="shared-fields" style="--ui-accent-fill:var(--karatala-color-accent)">
    <div class="matrix-row" data-row="text"><UiTextInput aria-label="Name" bind:value={text} {...field} /></div>
    <div class="matrix-row" data-row="textarea"><UiTextArea aria-label="Note" rows={2} bind:value={note} {...field} /></div>
    <div class="matrix-row" data-row="number"><UiNumberStepper label="Amount" value={amount} min={0} max={100} suffix="%" disabled={states.disabled} onchange={value => amount = value} /></div>
    <div class="matrix-row" data-row="slider"><UiPositionSlider label="Position" value={position} max={100} disabled={states.disabled} onchange={value => position = value} /></div>
  </div>
  <div class="matrix-row" data-row="segments"><UiSegmentedControl label="Scope" value={states.on ? choice : ""} {options} labelMode="all" disabled={states.disabled} onchange={next => choice = next} /><UiSegmentedGroup label="Plain segments" appearance="plain">{#each options as option}<UiSegmentedButton label={`Plain ${option.label}`} text={option.label} active={states.on && choice === option.value} disabled={states.disabled} onclick={() => choice = option.value} />{/each}</UiSegmentedGroup></div>
  <div class="matrix-row" data-row="values"><UiValueControl label="Volume" value={amount} max={100} resetValue={75} disabled={states.disabled} onchange={value => amount = value} /><UiZoomSelect label="Zoom" value={zoom} disabled={states.disabled} onchange={value => zoom = value} /><UiComboButton label="Scope grid" value={choice} {options} disabled={states.disabled} onchange={next => choice = next} /></div>
  <div class="matrix-row" data-row="color"><UiColorPicker label="Item color" value={itemColor} onchange={next => itemColor = next} /></div>
  <div class="matrix-row" data-row="keys"><UiKeycap text="Ctrl" disabled={states.disabled} /><UiKeycap text="K" disabled={states.disabled} /><UiKeycap text="Gray" tone="gray" disabled={states.disabled} /><UiKeycap text="Conflict" tone="red" disabled={states.disabled} /><UiHotkeyHint value="Save: Ctrl+S" /></div>
  <div class="matrix-row" data-row="hotkeys"><UiHotkeyEditor label="Save" {bindings} defaults={[{ ctrl: true, key: "s" }]} disabled={states.disabled} conflict={states.invalid} onchange={next => bindings = [...next]} /></div>
  <div class="matrix-row" data-row="loading"><UiLoading label="Loading" size={20} /><UiLoading label="Loading dots" kind="dots" size={20} /></div>
  <div class="matrix-row" data-row="info"><UiTimelineFlag label="Section marker" text="Verse" color={itemColor} /><div data-favorite-item><UiFavoriteButton label="Favorite" active={states.on} onclick={() => {}} /></div></div>
  <section class="matrix-row theme-popup-sample ui-mini-popup shell-menu" data-row="popup" aria-label="Popup surface"><UiTextInput aria-label="Popup name" bind:value={text} {...field} /><UiButton label="Popup save" text="Save" tone="primary" disabled={states.disabled} /><UiButton label="Popup cancel" text="Cancel" disabled={states.disabled} /></section>
  <div class="matrix-row" data-row="specific"><UiStepControl label="Step value" caption={String(amount)} upLabel="Increase step" downLabel="Decrease step" disabled={states.disabled} onup={() => amount += 1} ondown={() => amount -= 1} /><UiWheelButton label="Scope wheel" value={choice} {options} wheel disabled={states.disabled} onchange={next => choice = next} /></div>
</div>
