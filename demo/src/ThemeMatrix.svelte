<script lang="ts">
  import { onMount } from "svelte";
  import { provideKomandirUiHost } from "@karatala/ui/host.ts";
  import UiCheckButton from "@karatala/ui/UiCheckButton.svelte";
  import { defaultMatrixState, matrixRows, type MatrixState } from "./matrix-frame";
  provideKomandirUiHost({});
  // Each column is its own document, so the global styles of the two variants never mix.
  const columns = [
    { variant: "rachana", palette: "original", title: "Rachana" },
    { variant: "rachana", palette: "shravanam", title: "Shravanam" },
    { variant: "rachana", palette: "light", title: "Light" },
    { variant: "komandir", palette: "komandir", title: "KoMandir" },
    { variant: "komandir", palette: "dark", title: "Dark" },
    { variant: "komandir", palette: "light", title: "Light" },
  ];
  const toggles: { key: keyof MatrixState; label: string }[] = [{ key: "disabled", label: "Disabled" }, { key: "readonly", label: "Read only" }, { key: "invalid", label: "Invalid / conflict" }, { key: "on", label: "Checked / selected" }, { key: "empty", label: "Empty fields" }];
  let states = $state<MatrixState>({ ...defaultMatrixState });
  let frames = $state<HTMLIFrameElement[]>([]);
  let frameHeights = $state<number[]>(columns.map(() => 0));
  const columnRows: Record<string, number>[] = columns.map(() => ({}));
  let rowHeights = $state<Record<string, number>>({});
  function send(index: number, message: unknown) { frames[index]?.contentWindow?.postMessage(message, window.location.origin); }
  function sendAll(message: unknown) { for (let idx = 0; idx < columns.length; idx++) send(idx, message); }
  function mergeRows() {
    const merged: Record<string, number> = {};
    for (const rows of columnRows) for (const [row, height] of Object.entries(rows)) merged[row] = Math.max(merged[row] ?? 0, height);
    if (JSON.stringify(merged) === JSON.stringify(rowHeights)) return;
    rowHeights = merged;
    sendAll({ type: "karatala-matrix-heights", heights: merged });
  }
  onMount(() => {
    const root = document.documentElement;
    const previous = root.getAttribute("data-ui-theme");
    root.setAttribute("data-ui-theme", "theme-editor");
    function receive(event: MessageEvent) {
      if (event.origin !== window.location.origin || !event.data || typeof event.data !== "object") return;
      const index = frames.findIndex(frame => frame?.contentWindow === event.source);
      if (index < 0) return;
      if (event.data.type === "karatala-matrix-ready") { send(index, { type: "karatala-matrix-state", state: $state.snapshot(states) }); send(index, { type: "karatala-matrix-heights", heights: $state.snapshot(rowHeights) }); }
      if (event.data.type === "karatala-matrix-rows") { columnRows[index] = event.data.heights ?? {}; mergeRows(); }
      if (event.data.type === "karatala-matrix-height" && typeof event.data.height === "number") frameHeights[index] = event.data.height;
    }
    window.addEventListener("message", receive);
    return () => { window.removeEventListener("message", receive); if (previous === null) root.removeAttribute("data-ui-theme"); else root.setAttribute("data-ui-theme", previous); };
  });
  function toggle(key: keyof MatrixState, value: boolean) { states = { ...states, [key]: value }; sendAll({ type: "karatala-matrix-state", state: $state.snapshot(states) }); }
</script>

<div class="matrix-page">
  <div class="matrix-states" role="group" aria-label="States for all themes">
    <span>States for all themes:</span>
    {#each toggles as item}<UiCheckButton label={item.label} checked={states[item.key]} onChange={next => toggle(item.key, next)} />{/each}
  </div>
  <div class="matrix-scroll">
    <div class="matrix-grid" style:grid-template-columns={`150px repeat(${columns.length}, minmax(280px, 1fr))`}>
      <div class="matrix-corner"></div><div class="matrix-group" style:grid-column="2 / span 3">Rachana controls</div><div class="matrix-group" style:grid-column="5 / span 3">KoMandir controls</div>
      <div class="matrix-head matrix-corner"></div>
      {#each columns as column}<div class="matrix-head"><strong>{column.title}</strong><a href={`/theme-matrix-frame/${column.variant}/${column.palette}`} target="_blank" rel="noopener" title="Open this column on its own page">Open ↗</a></div>{/each}
      <div class="matrix-labels">{#each matrixRows as row}<div style:min-height={`${rowHeights[row.id] ?? 0}px`}>{row.label}</div>{/each}</div>
      {#each columns as column, idx}<iframe bind:this={frames[idx]} title={`${column.title} theme, ${column.variant} controls`} src={`/theme-matrix-frame/${column.variant}/${column.palette}`} style:height={`${frameHeights[idx] || 600}px`}></iframe>{/each}
    </div>
  </div>
  <p class="note">The states above change every column at once. Controls that have no such state keep their normal look. Menus, windows and notifications open above the page, so they stay on their own catalog pages.</p>
</div>

<style>
  .matrix-states { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; position: sticky; top: 0; z-index: 1; padding-block: 8px; background: var(--karatala-color-background); }
  .matrix-scroll { overflow-x: auto; }
  .matrix-grid { display: grid; column-gap: 8px; align-items: start; }
  .matrix-head { display: flex; align-items: baseline; gap: 8px; padding: 4px 10px; }
  .matrix-group { padding: 4px 10px 0; color: var(--karatala-color-muted); }
  .matrix-head a { margin-inline-start: auto; }
  /* Row names stay visible while the columns scroll sideways. */
  .matrix-corner, .matrix-labels { position: sticky; left: 0; z-index: 1; align-self: stretch; background: var(--karatala-color-background); }
  .matrix-labels > div { display: flex; align-items: center; box-sizing: border-box; padding-inline-end: 8px; color: var(--karatala-color-muted); }
  iframe { display: block; width: 100%; border: none; }
  .note { margin-block: 12px; }
  :global(:root:has(.matrix-page)) {
    --karatala-color-background: #15181e; --karatala-color-surface: #252b35; --karatala-color-popup: #252b35; --karatala-color-text: #e6e9ef; --karatala-color-muted: #aab3c3;
    --karatala-color-control: #353d4a; --karatala-color-control-hover: #414c5d; --karatala-color-field: #11151b; --karatala-color-accent: #58a6ff; --karatala-color-focus: #58a6ff; --karatala-color-on-accent: #15181e;
  }
</style>
