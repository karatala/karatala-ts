<script lang="ts">
  // /theme-tokens: the user sets every token color of each theme. Three live columns (Shravanam samples, Rachana and KoMandir controls) show each change at once.
  // Save writes the colors of all themes to app-theme theme-colors.json. An application gets them with the next update of its shared package.
  import { onMount } from "svelte";
  import { provideKomandirUiHost } from "@karatala/ui/host.ts";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiCheckButton from "@karatala/ui/UiCheckButton.svelte";
  import UiColorPicker from "@karatala/ui/UiColorPicker.svelte";
  import { defaultMatrixState, matrixToggles, type MatrixState } from "./matrix-frame";
  import { THEME_COLORS, completeThemeTokens, type AppThemePalette, type ThemeTokenColors } from "@karatala/karatala-ts/app-theme";
  import { appPalette, tokenGroups, tokenThemes, type TokenTheme } from "./token-set";
  import "./theme-tokens-page.css";

  provideKomandirUiHost({});
  type Token = { name: string; note: string };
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

  function valueOf(name: string) { return colors[name] ?? ""; }
  type SortMode = "groups" | "color" | "group-color";
  const sortModes: { value: SortMode; label: string }[] = [{ value: "groups", label: "Groups" }, { value: "color", label: "Color" }, { value: "group-color", label: "Group + color" }];
  let sortMode = $state<SortMode>("groups");
  /** Sort key of a #rrggbb color: greys first by lightness, then colors by hue and lightness. */
  function colorKey(color: string) {
    const [red, green, blue] = [1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16) / 255) as [number, number, number];
    const high = Math.max(red, green, blue), low = Math.min(red, green, blue), lightness = (high + low) / 2, delta = high - low;
    if (delta < 0.08) return [0, lightness, 0];
    const hue = high === red ? ((green - blue) / delta + 6) % 6 : high === green ? (blue - red) / delta + 2 : (red - green) / delta + 4;
    return [1, hue, lightness];
  }
  function byColor(left: Token, right: Token) { const leftKey = colorKey(valueOf(left.name)), rightKey = colorKey(valueOf(right.name)); for (let idx = 0; idx < 3; idx++) { const diff = (leftKey[idx] ?? 0) - (rightKey[idx] ?? 0); if (diff) return diff; } return 0; }
  const sections = $derived.by(() => {
    if (sortMode === "color") return [{ title: "All tokens by color", tokens: tokenGroups.flatMap(group => group.tokens).sort(byColor) }];
    if (sortMode === "group-color") return tokenGroups.map(group => ({ title: group.title, tokens: [...group.tokens].sort(byColor) }));
    return tokenGroups;
  });
  /** While the pointer is on a swatch, its token is #ff00ff in every column, so the elements that use it are easy to find. Not while a picker is open. */
  function highlight(name: string, on: boolean) { if (on && document.querySelector(".ui-color-picker[aria-expanded='true']")) return; sendTokens(on ? { ...colors, [name]: "#ff00ff" } : colors); }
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
      <div class="tokens-sort" role="group" aria-label="Sort tokens">{#each sortModes as item}<UiButton tone={item.value === sortMode ? "primary" : "default"} aria-pressed={item.value === sortMode} onclick={() => { sortMode = item.value; }}>{item.label}</UiButton>{/each}</div>
      {#each sections as group (group.title)}
        <h2>{group.title}</h2>
        {#each group.tokens as token (token.name)}
          <div class="token-row" class:is-edited={token.name in edits[mode]}>
            <span class="token-swatch" role="presentation" onpointerenter={() => highlight(token.name, true)} onpointerleave={() => highlight(token.name, false)}><UiColorPicker label={`${token.name}: ${token.note}`} value={valueOf(token.name)} onPreview={color => preview(token.name, color)} onChange={color => setToken(token.name, color)} /></span>
            <span class="token-name" title={`${token.name}: ${token.note}`}>{token.name}</span>
            <UiButton label="Back to the saved color" disabled={!(token.name in edits[mode])} onclick={() => resetToken(token.name)}>↺</UiButton>
          </div>
        {/each}
      {/each}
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
  .tokens-layout { display: grid; grid-template-columns: 150px minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); gap: 16px; min-height: 0; }
  .tokens-list { display: grid; align-content: start; gap: 2px; overflow: auto; overscroll-behavior: contain; }
  .tokens-list h2 { margin: 12px 0 4px; font-size: inherit; }
  .token-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 4px; padding: 1px 2px; border-radius: 4px; }
  .token-name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: var(--ui-font-small, 12px); }
  .tokens-list :global(.ui-button:not(.ui-color-picker)) { padding-inline: 4px; }
  .token-row.is-edited { background: color-mix(in srgb, currentColor 8%, transparent); }
  .token-swatch { display: inline-flex; }
  .tokens-sort { display: flex; flex-wrap: wrap; gap: 2px; }
  .tokens-sort :global(.ui-button) { padding-inline: 4px; }
  .tokens-preview { display: grid; grid-template-columns: repeat(3, minmax(245px, 1fr)); align-content: start; gap: 12px; overflow: auto; overscroll-behavior: contain; }
  .tokens-column { display: grid; align-content: start; gap: 4px; }
  .tokens-column strong { position: sticky; top: 0; z-index: 1; background: var(--karatala-color-background); }
  .tokens-column iframe { width: 100%; border: none; }
</style>
