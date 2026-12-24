<script lang="ts">
  import { untrack } from "svelte";
  import type { AppThemeSelection } from "@karatala/karatala-ts/app-theme";
  import UiThemeEditor from "../src/UiThemeEditor.svelte";
  import type { ThemeList } from "../src/theme-list.ts";

  let { state: box }: { state: { selection: AppThemeSelection<string>; list: ThemeList; previews: unknown[]; onExport?(fileName: string, text: string): Promise<string | null> } } = $props();
  let selection = $state.raw(untrack(() => box.selection));
</script>

<UiThemeEditor {selection} modes={[{ value: "system", label: "Auto" }, { value: "dark", label: "Dark" }, { value: "light", label: "Light" }]} paletteOf={mode => mode === "light" ? "light" : "dark"} modeFor={palette => palette} list={box.list} onExport={box.onExport} onPreview={next => box.previews.push(next)} onChange={next => { selection = box.selection = next; }} onClose={() => {}} />
