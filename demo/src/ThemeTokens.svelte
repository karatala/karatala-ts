<script lang="ts">
  // /theme-tokens: the user sets every token color of each theme. Three live columns (Shravanam samples, Rachana and KoMandir controls) show each change at once.
  // Save writes the colors of all themes to app-theme theme-colors.json. An application gets them with the next update of its shared package.
  import { onMount } from "svelte";
  import { provideKomandirUiHost } from "@karatala/ui/host.ts";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiCheckButton from "@karatala/ui/UiCheckButton.svelte";
  import UiThemeColorList from "@karatala/ui/UiThemeColorList.svelte";
  import { defaultMatrixState, matrixToggles, type MatrixState } from "./matrix-frame";
  import { THEME_COLORS, THEME_TOKEN_GROUPS, completeThemeTokens, type AppThemePalette, type ThemeTokenColors } from "@karatala/karatala-ts/app-theme";
  import { appPalette, tokenThemes, type TokenTheme } from "./token-set";
  import "./theme-tokens-page.css";

  provideKomandirUiHost({});
  const themeLabels: Record<TokenTheme, string> = { light: "Light", dark: "Dark", original: "Rachana", shravanam: "Shravanam", komandir: "KoMandir" };
  // Every theme shows all three columns with the same tokens.
  const columns = [{ variant: "shravanam", title: "Shravanam samples" }, { variant: "rachana", title: "Rachana controls" }, { variant: "komandir", title: "KoMandir controls" }];

  const firstMode = "light";
  const noEdits = (): Record<TokenTheme, ThemeTokenColors> => ({ light: {}, dark: {}, original: {}, shravanam: {}, komandir: {} });
  let mode = $state<TokenTheme>(firstMode);
  /** The saved colors of all themes, and the changes since the last save. */
  let base = $state<Record<AppThemePalette, ThemeTokenColors>>({ ...THEME_COLORS });
  let edits = $state(noEdits());
  let loaded = $state(false);
  let frames = $state<HTMLIFrameElement[]>([]);
  let frameHeights = $state<number[]>([]);
  let status = $state("");
  let states = $state<MatrixState>({ ...defaultMatrixState });
  const colors = $derived(themeTokens(edits[mode]));
  const changed = $derived(loaded && tokenThemes.some(theme => Object.keys(edits[theme]).length > 0));
  function themeTokens(changes: ThemeTokenColors) { return completeThemeTokens({ ...base[appPalette(mode)], ...changes }); }

  /** While the pointer is on a swatch, its token is #ff00ff in every column, so the elements that use it are easy to find. */
  function highlight(name: string | null) { sendTokens(name ? { ...colors, [name]: "#ff00ff" } : colors); }
  function send(message: unknown) { for (const frame of frames) frame?.contentWindow?.postMessage(message, window.location.origin); }
  function sendTokens(tokens: ThemeTokenColors) { send({ type: "karatala-theme-tokens", tokens: { ...tokens } }); }
  /** The columns stay loaded and change their theme by message; each one answers with karatala-matrix-ready and then gets the tokens and states. */
  function setMode(next: TokenTheme) { if (next === mode) return; mode = next; status = ""; send({ type: "karatala-matrix-palette", palette: next }); }
  function toggleState(key: keyof MatrixState, value: boolean) { states = { ...states, [key]: value }; send({ type: "karatala-matrix-state", state: $state.snapshot(states) }); }
  /** A draft color of the open picker. The hover and pressed colors that follow it change too. */
  function preview(name: string, color: string) { sendTokens(themeTokens({ ...edits[mode], [name]: color })); }
  function setToken(name: string, color: string) { edits[mode] = { ...edits[mode], [name]: color }; status = ""; sendTokens(colors); }
  function resetToken(name: string) { const { [name]: _removed, ...rest } = edits[mode]; edits[mode] = rest; status = ""; sendTokens(colors); }
  function receive(event: MessageEvent) {
    const index = frames.findIndex(frame => frame?.contentWindow === event.source);
    if (index < 0 || event.origin !== window.location.origin || !event.data || typeof event.data !== "object") return;
    if (event.data.type === "karatala-matrix-ready" && event.data.palette !== mode) frames[index]?.contentWindow?.postMessage({ type: "karatala-matrix-palette", palette: mode }, window.location.origin);
    else if (event.data.type === "karatala-matrix-ready") {
      frames[index]?.contentWindow?.postMessage({ type: "karatala-theme-tokens", tokens: { ...colors } }, window.location.origin);
      frames[index]?.contentWindow?.postMessage({ type: "karatala-matrix-state", state: $state.snapshot(states) }, window.location.origin);
    }
    if (event.data.type === "karatala-matrix-height" && typeof event.data.height === "number") frameHeights[index] = event.data.height;
  }
  async function load() {
    try {
      const response = await fetch("/api/theme-tokens");
      if (!response.ok) throw new Error(await response.text());
      base = await response.json();
      loaded = true;
      sendTokens(colors);
    } catch (error) {
      status = `Could not load the saved token colors: ${error instanceof Error ? error.message : String(error)}. Save is off, so the saved colors stay unchanged. Check that the demo server runs (bun run demo) and reload the page.`;
    }
  }
  async function save() {
    status = "Saving…";
    try {
      const sent = $state.snapshot(edits), next = $state.snapshot(base);
      for (const theme of tokenThemes) next[appPalette(theme)] = { ...next[appPalette(theme)], ...sent[theme] };
      const response = await fetch("/api/theme-tokens", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(next) });
      if (!response.ok) throw new Error(await response.text());
      base = next;
      // A color that changed again while the save ran stays as a change.
      for (const theme of tokenThemes) edits[theme] = Object.fromEntries(Object.entries(edits[theme]).filter(([name, color]) => sent[theme][name] !== color));
      status = "Saved to the shared theme. An application gets the colors with the next update of its shared package.";
    } catch (error) {
      status = `Could not save the token colors: ${error instanceof Error ? error.message : String(error)}. Check that the demo server runs (bun run demo) and try again.`;
    }
  }
  onMount(() => { window.addEventListener("message", receive); void load(); return () => window.removeEventListener("message", receive); });
</script>

<div class="tokens-page">
  <div class="tokens-bar">
    <div class="tokens-modes" role="group" aria-label="Theme">{#each tokenThemes as item}<UiButton tone={item === mode ? "primary" : "default"} aria-pressed={item === mode} onclick={() => setMode(item)}>{themeLabels[item]}</UiButton>{/each}</div>
    <UiButton tone="primary" disabled={!changed} onclick={save}>Save</UiButton>
    <p class="tokens-status" role="status">{status}</p>
  </div>
  <div class="tokens-states" role="group" aria-label="States of all controls">{#each matrixToggles as item}<UiCheckButton label={item.label} checked={states[item.key]} onChange={next => toggleState(item.key, next)} />{/each}</div>
  <div class="tokens-layout">
    <div class="tokens-list">
      <UiThemeColorList groups={THEME_TOKEN_GROUPS} values={colors} changed={edits[mode]} onPreview={preview} onChange={setToken} onReset={resetToken} onHighlight={highlight} />
    </div>
    <div class="tokens-preview">
      {#each columns as column, idx}<div class="tokens-column"><strong>{column.title}</strong><iframe bind:this={frames[idx]} title={`${column.title}, ${mode} theme`} src={`/theme-matrix-frame/${column.variant}/${firstMode}`} style:height={`${frameHeights[idx] || 600}px`}></iframe></div>{/each}
    </div>
  </div>
</div>

<style>
  .tokens-page { display: grid; flex: 1; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto minmax(0, 1fr); gap: 12px; min-height: 0; }
  .tokens-bar { display: flex; align-items: center; gap: 12px; }
  .tokens-modes, .tokens-states { display: flex; flex-wrap: wrap; gap: 4px; }
  .tokens-status { flex: 1; min-height: 1.5em; margin: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .tokens-layout { display: grid; grid-template-columns: 290px minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); gap: 16px; min-height: 0; }
  .tokens-list { display: grid; align-content: start; gap: 2px; overflow: auto; overscroll-behavior: contain; }
  .tokens-preview { display: grid; grid-template-columns: repeat(3, minmax(245px, 1fr)); align-content: start; gap: 12px; overflow: auto; overscroll-behavior: contain; }
  .tokens-column { display: grid; align-content: start; gap: 4px; }
  .tokens-column strong { position: sticky; top: 0; z-index: 1; background: var(--karatala-color-background); }
  .tokens-column iframe { width: 100%; border: none; }
</style>
