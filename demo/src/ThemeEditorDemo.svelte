<script lang="ts">
  // Example of the theme choice and the theme editor. The theme files stay in this browser under karatala-demo-theme-file.*; the page shows the theme at once.
  import { THEME_TOKEN_GROUPS, appThemeLabel, applyOwnTheme, createStoredThemeFolder, ownThemeTokens, type AppThemePalette, type AppThemeSelection } from "@karatala/karatala-ts/app-theme";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiThemeColorList from "@karatala/ui/UiThemeColorList.svelte";
  import UiThemeEditor from "@karatala/ui/UiThemeEditor.svelte";
  import UiThemeSelect from "@karatala/ui/UiThemeSelect.svelte";
  import { createThemeList } from "@karatala/ui/theme-list.ts";

  let { part }: { part: "UiThemeEditor" | "UiThemeSelect" | "UiThemeColorList" } = $props();
  const modes = (["komandir", "rachana", "shravanam", "dark", "light"] as const).map(value => ({ value, label: appThemeLabel(value, false) }));
  const list = createThemeList(createStoredThemeFolder({ keys: () => Object.keys(localStorage), getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value), removeItem: key => localStorage.removeItem(key) }, "karatala-demo-theme-file."));
  let selection = $state.raw<AppThemeSelection<AppThemePalette>>({ mode: "komandir", colors: {} });
  let open = $state(false);
  function show(next: AppThemeSelection<AppThemePalette>): void { applyOwnTheme(document.documentElement, next.mode, next.colors); }
  function change(next: AppThemeSelection<AppThemePalette>): void { selection = next; show(next); }
  function changeColors(colors: AppThemeSelection["colors"]): void { change({ ...selection, colors }); }
</script>

{#if part === "UiThemeColorList"}
  <div style="width:480px;max-width:100%"><UiThemeColorList groups={THEME_TOKEN_GROUPS} values={ownThemeTokens(selection.mode, selection.colors)} changed={selection.colors} onPreview={(name, color) => show({ ...selection, colors: { ...selection.colors, [name]: color } })} onChange={(name, color) => changeColors({ ...selection.colors, [name]: color })} onReset={name => changeColors(Object.fromEntries(Object.entries(selection.colors).filter(([key]) => key !== name)))} onHighlight={name => show(name ? { ...selection, colors: { ...selection.colors, [name]: "#ff00ff" } } : selection)} /></div>
{:else}
  <div style="width:240px;max-width:100%"><UiThemeSelect label="Theme" {selection} {modes} modeFor={palette => palette} {list} onChange={change} /></div>
  <UiButton onclick={() => { open = true; }}>Theme editor…</UiButton>
  {#if open}<UiThemeEditor {selection} {modes} paletteOf={mode => mode} modeFor={palette => palette} {list} onPreview={next => show(next ?? selection)} onChange={change} onClose={() => { open = false; }} />{/if}
{/if}
