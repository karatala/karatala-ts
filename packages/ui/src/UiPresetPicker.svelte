<script module lang="ts">
  export interface NamedPreset<Layout> { name: string; layout: Layout }
</script>

<script lang="ts" generics="Layout">
  import { useKomandirUiHost } from "./host";
  import UiButton from "./UiButton.svelte";
  import UiDropdown from "./UiDropdown.svelte";
  import UiIcon from "./UiIcon.svelte";
  import UiTextInput from "./UiTextInput.svelte";

  // Named sets of a layout. Layouts are plain data and are compared as JSON, so the application gives them with one order of keys. A saved name replaces its set; the name of a built-in set cannot be used.
  let { current, builtIn, presets, limit = 32, onChange }: { current: Layout; builtIn: readonly NamedPreset<Layout>[]; presets: NamedPreset<Layout>[]; limit?: number; onChange(layout: Layout, presets: NamedPreset<Layout>[]): void } = $props();
  const { message } = useKomandirUiHost();
  let name = $state("");
  let preferred = $state("");
  const all = $derived([...builtIn, ...presets]);
  const serialized = $derived(JSON.stringify(current));
  const matches = $derived(all.map((preset, idx) => JSON.stringify(preset.layout) === serialized ? idx : -1).filter(idx => idx >= 0));
  const selected = $derived(matches.find(idx => all[idx]!.name === preferred) ?? matches[0] ?? -1);
  const ownSelected = $derived(selected - builtIn.length);
  const nameIndex = $derived(presets.findIndex(preset => preset.name === name.trim()));
  const reserved = $derived(builtIn.some(preset => preset.name === name.trim()));
  const canSave = $derived(!!name.trim() && !reserved && (nameIndex >= 0 || presets.length < limit));

  function copy(layout: Layout): Layout { return structuredClone($state.snapshot(layout)) as Layout; }
  function choose(value: string): void {
    const idx = Number(value), preset = all[idx];
    if (!preset) return;
    preferred = preset.name;
    name = idx < builtIn.length ? "" : preset.name;
    onChange(copy(preset.layout), presets);
  }
  function save(): void {
    if (!canSave) return;
    const preset = { name: name.trim(), layout: copy(current) };
    preferred = preset.name;
    onChange(current, nameIndex < 0 ? [...presets, preset] : presets.map((existing, idx) => idx === nameIndex ? preset : existing));
  }
  function remove(): void {
    // The selection changes with preferred, when another preset has the same layout.
    const removed = ownSelected;
    if (removed < 0) return;
    name = "";
    preferred = "";
    onChange(current, presets.filter((_, idx) => idx !== removed));
  }
</script>

<div class="ui-preset-picker">
  <div class="ui-preset-field">
    <span>{message("Layout preset")}</span>
    <UiDropdown label={message("Layout preset")} value={selected < 0 ? "draft" : String(selected)} options={[...all.map((preset, idx) => ({ value: String(idx), label: preset.name })), ...(selected < 0 ? [{ value: "draft", label: message("Custom layout") }] : [])]} onChange={choose} />
  </div>
  <label class="ui-preset-field">
    <span>{message("Preset name")}</span>
    <UiTextInput bind:value={name} maxlength={80} onkeydown={(event: KeyboardEvent) => { if (event.key === "Enter") { event.preventDefault(); save(); } }} />
  </label>
  <UiButton disabled={!canSave} title={reserved ? message("This name belongs to a built-in preset. Use another name, for example My layout.") : undefined} onclick={save}>{message(nameIndex < 0 ? "Save preset" : "Update preset")}</UiButton>
  <UiButton variant="icon" filled={false} label={message("Remove preset")} disabled={ownSelected < 0} onclick={remove}>
    <UiIcon path="M9 3h6v2h5v2H4V5h5zM6 8h12l-1 13H7z" size={15} />
  </UiButton>
</div>

<style>
  .ui-preset-picker { display: flex; flex-wrap: wrap; align-items: end; gap: 6px; min-width: 0; }
  .ui-preset-field { display: grid; flex: 1 1 140px; align-self: stretch; align-content: start; gap: 4px; min-width: 0; }
  .ui-preset-field > span { color: var(--karatala-color-muted); font-size: var(--ui-font-small); }
</style>
