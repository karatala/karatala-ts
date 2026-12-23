<script lang="ts">
  import { untrack } from "svelte";
  import UiCommandAppearance from "../src/UiCommandAppearance.svelte";
  import UiPresetPicker from "../src/UiPresetPicker.svelte";

  let { state: box }: { state: { layout: { items: string[] }; presets: { name: string; layout: { items: string[] } }[]; changes: unknown[] } } = $props();
  let layout = $state.raw(untrack(() => box.layout)), presets = $state.raw(untrack(() => box.presets));
  export const setItems = (items: string[]) => { layout = { items }; };
</script>

<UiPresetPicker current={layout} builtIn={[{ name: "Standard", layout: { items: ["copy"] } }]} {presets} limit={2} onChange={(next, list) => { layout = box.layout = next; presets = box.presets = list; }} />
<UiCommandAppearance value={{ label: "Mine" }} fallbackLabel="Copy" onChange={change => box.changes.push(change)} />