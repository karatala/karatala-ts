<script lang="ts">
  // Shravanam samples for /theme-tokens: the shared controls in the same composition and with the same props as Shravanam (page strip, filled icon buttons, colored timeline filter, chapter rows, Collection cards segments, banners, delete dialog footer).
  // Only the Shravanam color tokens (--app-marker-*, filter shares) are copied from Shravanam theme.css; its own segment rules are not, so the column shows what the shared theme gives.
  import { onMount } from "svelte";
  import "@karatala/ui-rachana/styles.css";
  import "@karatala/ui-theme/rachana.css";
  import { installHoverInput } from "@karatala/karatala-ts/dom-input";
  import { SHARED_NAMED_COLORS, SHARED_THEME_COLORS, appThemeRoles } from "@karatala/karatala-ts/app-theme";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiSegmentedButton from "@karatala/ui-rachana/UiSegmentedButton.svelte";
  import UiSegmentedGroup from "@karatala/ui-rachana/UiSegmentedGroup.svelte";
  import UiSegmentedControl from "@karatala/ui-rachana/UiSegmentedControl.svelte";
  import UiPositionSlider from "@karatala/ui-rachana/UiPositionSlider.svelte";
  import { defaultMatrixState, matrixFrame, type MatrixState } from "./matrix-frame";
  import { rachanaPalettes, themePalette } from "./theme-preview";
  import { crossThemeSource } from "./theme-sources";
  import StateSamples from "./StateSamples.svelte";
  import "./theme-review.css";
  import "./theme-matrix.css";

  let { palette }: { palette: string } = $props();
  onMount(() => installHoverInput(window));
  // light and dark are the shared themes with roles; original (Rachana) and shravanam are the own dark themes with their source colors, as in /theme-matrix.
  const own = $derived(palette === "original" || palette === "shravanam");
  const mode = $derived(palette === "light" ? "light" : "dark");
  // KoMandir has no Rachana palette: it comes through the shared roles made from its source colors (theme-sources.ts).
  const shared = $derived(palette === "komandir" ? crossThemeSource(palette) ?? SHARED_THEME_COLORS.dark : SHARED_THEME_COLORS[mode]);
  // Shravanam theme.css marker colors: the base set for Dark, the deeper set for Light.
  const markers = $derived(mode === "light" ? { bookmark: "#e5304a", chapter: "#d99500", sleep: "#4f5ff0", signal: "#9248e6", pause: "#5cb021", rewind: "#00a88a" } : { bookmark: "#ef7a82", chapter: "#f2c65d", sleep: "#9ba3f2", signal: "#c3a2f0", pause: "#a3d97c", rewind: "#5fcfa0" });
  const ownColors = $derived(own ? { ...rachanaPalettes[palette], "--karatala-color-popup-field": rachanaPalettes[palette]?.["--ui-field-surface"] ?? "", ...Object.fromEntries(Object.entries(SHARED_NAMED_COLORS.dark).map(([name, color]) => [`--karatala-color-${name}`, color])), "--app-filter-text-share": "70%", "--app-filter-fill-share": "24%" } : undefined);
  const colors = $derived(ownColors ?? { "--theme-background": shared.background, "--theme-panels": shared.panels, "--theme-text": shared.text, "--theme-accent": shared.accent, ...appThemeRoles(shared, mode), "--app-filter-text-share": mode === "light" ? "100%" : "70%", "--app-filter-fill-share": mode === "light" ? "30%" : "24%" });
  let states = $state<MatrixState>(defaultMatrixState);
  let page = $state("player");
  let filters = $state<string[]>(["bookmark", "chapter", "sleep", "signal", "pause", "rewind"]);
  let cards = $state("stack");
  let listen = $state(true);
  let position = $state(6);
  // Marker cards: the marker color is the line at the left; the time is a plain badge, not a button (user decision 2026-12-22).
  const markerCards = $derived([{ kind: "rewind", time: "06:52", name: "Rewind" }, { kind: "pause", time: "25:23", name: "Pause" }, { kind: "bookmark", time: "31:10", name: "Named bookmark" }].map(card => ({ ...card, color: markers[card.kind as keyof typeof markers] })));
  const icons = {
    library: "M9 3V18H12V3H9M12 5L16 18L19 17L15 4L12 5M5 5V18H8V5H5M3 19V21H21V19H3Z", player: "M8,5.14V19.14L19,12.14L8,5.14Z", settings: "M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M12,10A2,2 0 0,0 10,12A2,2 0 0,0 12,14A2,2 0 0,0 14,12A2,2 0 0,0 12,10Z",
    trash: "M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z", bookmark: "M17,3A2,2 0 0,1 19,5V21L12,18L5,21V5C5,3.89 5.9,3 7,3H17M11,7V9H9V11H11V13H13V11H15V9H13V7H11Z",
    folder: "M10,4H4C2.89,4 2,4.89 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V8C22,6.89 21.1,6 20,6H12L10,4Z", rewind: "M11.5,12L20,18V6M11,18V6L2.5,12L11,18Z", pause: "M14,19H18V5H14M6,19H10V5H6V19Z",
    refresh: "M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z",
    globe: "M17.9,17.39C17.64,16.59 16.89,16 16,16H15V13A1,1 0 0,0 14,12H8V10H10A1,1 0 0,0 11,9V7H13A2,2 0 0,0 15,5V4.59C17.93,5.77 20,8.64 20,12C20,14.08 19.2,15.97 17.9,17.39M11,19.93C7.05,19.44 4,16.08 4,12C4,11.38 4.08,10.78 4.21,10.21L9,15V16A2,2 0 0,0 11,18M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z",
    text: "M14,17H7V15H14M17,13H7V11H17M17,9H7V7H17M19,3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3Z", volume: "M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.84 14,18.7V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.76 16.5,12M3,9V15H7L12,20V4L7,9H3Z",
    video: "M17,10.5V7A1,1 0 0,0 16,6H4A1,1 0 0,0 3,7V17A1,1 0 0,0 4,18H16A1,1 0 0,0 17,17V13.5L21,17.5V6.5L17,10.5Z", queue: "M15,6H3V8H15V6M15,10H3V12H15V10M3,16H11V14H3V16M17,6V14.18C16.69,14.07 16.35,14 16,14A3,3 0 0,0 13,17A3,3 0 0,0 16,20A3,3 0 0,0 19,17V8H22V6H17Z",
    check: "M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z", more: "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z",
    back: "M12.5,8C9.85,8 7.45,9 5.6,10.6L2,7V16H11L7.38,12.38C8.77,11.22 10.54,10.5 12.5,10.5C16.04,10.5 19.05,12.81 20.1,16L22.47,15.22C21.08,11.03 17.15,8 12.5,8Z", forward: "M18.4,10.6C16.55,9 14.15,8 11.5,8C6.85,8 2.92,11.03 1.54,15.22L3.9,16C4.95,12.81 7.95,10.5 11.5,10.5C13.45,10.5 15.23,11.22 16.62,12.38L13,16H22V7L18.4,10.6Z",
    close: "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
  };
  const pages = [{ value: "library", label: "Library", icon: icons.library }, { value: "player", label: "Player", icon: icons.player }, { value: "settings", label: "Settings", icon: icons.settings }, { value: "trash", label: "Trash", icon: icons.trash }];
  const markerOptions = $derived([{ value: "bookmark", label: "Bookmark", icon: icons.bookmark }, { value: "chapter", label: "Chapters", icon: icons.library }, { value: "sleep", label: "Sleep pause", icon: icons.pause }, { value: "signal", label: "Signal", icon: icons.settings }, { value: "pause", label: "Pause", icon: icons.pause }, { value: "rewind", label: "Rewind", icon: icons.rewind }].map(option => ({ ...option, color: markers[option.value as keyof typeof markers], named: filterColors[option.value as keyof typeof filterColors] })));
  // The selected filter button takes a named shared color as its fill; the icon stays white (user request 2026-12-21). An unselected button keeps the marker color on its icon.
  const filterColors = { bookmark: "red", chapter: "orange", sleep: "indigo", signal: "purple", pause: "green", rewind: "teal" };
  function filterStyle(color: string, named: string) { const fill = `var(--karatala-color-${named})`; return `${optionColors(color)};--ui-segment-active:${fill};--ui-segment-active-hover:color-mix(in srgb, ${fill}, #ffffff 12%);--karatala-button-accent:${fill};--karatala-button-on-accent:#ffffff;--ui-on-accent:#ffffff`; }
  /** The same per-button colors as Shravanam SegmentedFilter optionColors. */
  function optionColors(color: string) { return `--ui-segment-text:color-mix(in srgb, ${color} var(--app-filter-text-share, 70%), var(--ui-segment-surface));--ui-control-hover-text:${color};--ui-text-muted:${color};--ui-on-accent:${color};--ui-segment-active:color-mix(in srgb, ${color} var(--app-filter-fill-share, 24%), var(--ui-segment-surface));--ui-segment-active-hover:color-mix(in srgb, ${color} calc(var(--app-filter-fill-share, 24%) + 10%), var(--ui-segment-surface))`; }
  const chapters = [{ time: "01:26", title: "Chapter that was played" }, { time: "06:52", title: "Current chapter", current: true }, { time: "09:54", title: "Next chapter with a longer title that wraps to a second line in a narrow column" }];
</script>

<div class="app-shell theme-case matrix-case shravanam-samples" style:--ui-canvas="var(--karatala-color-background)" style:--ui-font-heading="14px" data-appearance="rachana-dark" use:themePalette={{ variant: "rachana", colors, mode, roles: !own }} use:matrixFrame={next => { states = next; }}>
  {#snippet stripRow(off: boolean)}<UiSegmentedGroup label="Pages" class="is-compact" hover="color">{#each pages as item (item.value)}<UiSegmentedButton size={26} label={item.label} path={item.icon} labelMode="icons" active={states.on && page === item.value} disabled={off} onclick={() => { page = item.value; }} />{/each}</UiSegmentedGroup>{/snippet}
  <section class="matrix-row" data-row="strip" aria-label="Page strip">{@render stripRow(states.disabled)}<StateSamples controls={stripRow} /></section>
  {#snippet headerRow(off: boolean)}<UiButton label="Open recording" variant="icon" filled path={icons.folder} disabled={off} /><UiButton label="Open in Browser" variant="icon" filled path={icons.globe} disabled={off} /><span class="player-status">105 MB <UiButton label="Description" variant="icon" path={icons.text} disabled={off} /><UiButton label="Chapters" variant="icon" path={icons.library} disabled={off} /></span><UiSegmentedGroup label="Playback mode" class="is-compact" hover="color"><UiSegmentedButton label="Listen" path={icons.volume} labelMode="icons" active={states.on && listen} disabled={off} onclick={() => { listen = true; }} /><UiSegmentedButton label="Watch" path={icons.video} labelMode="icons" active={states.on && !listen} disabled={off} onclick={() => { listen = false; }} /></UiSegmentedGroup>{/snippet}
  <section class="matrix-row player-row" data-row="header" aria-label="Player header">{@render headerRow(states.disabled)}<StateSamples controls={headerRow} wide /></section>
  {#snippet transportRow(off: boolean)}<UiButton label="Add bookmark" variant="icon" filled size={32} iconSize={20} path={icons.bookmark} disabled={off} /><span class="transport"><UiButton class="seek-button" label="Back 15 seconds" variant="icon" filled size={38} width={44} iconSize={28} path={icons.back} disabled={off} /><UiButton tone="primary" shape="circle" size={56} iconSize={32} label="Play" variant="icon" path={icons.player} disabled={off} /><UiButton class="seek-button" label="Forward 18 seconds" variant="icon" filled size={38} width={44} iconSize={28} path={icons.forward} disabled={off} /></span><span class="speed">1×</span><UiButton label="Playback queue" variant="icon" filled size={32} iconSize={20} path={icons.queue} disabled={off} />{/snippet}
  <section class="matrix-row player-row" data-row="transport" aria-label="Transport">{@render transportRow(states.disabled)}<StateSamples controls={transportRow} wide /></section>
  {#snippet positionRow(off: boolean)}<span class="time">06:52</span><UiPositionSlider label="Playback position" value={position} max={108} disabled={off} onchange={value => { position = value; }} /><span class="time">1:47:48</span>{/snippet}
  <section class="matrix-row player-row" data-row="position" aria-label="Position">{@render positionRow(states.disabled)}<StateSamples controls={positionRow} wide /></section>
  {#snippet markerToolsRow(off: boolean)}<UiButton label="Select markers" variant="icon" path={icons.check} disabled={off} /><span class="marker-tools-filter">Filter below</span><UiButton label="Marker actions" variant="icon" path={icons.more} disabled={off} />{/snippet}
  <section class="matrix-row player-row" data-row="marker-tools" aria-label="Marker tools">{@render markerToolsRow(states.disabled)}<StateSamples controls={markerToolsRow} wide /></section>
  {#snippet filterRow(off: boolean)}<UiSegmentedGroup label="Timeline filter" class="is-compact" hover="color"><UiSegmentedButton label="All" text="All" active={states.on && filters.length === markerOptions.length} disabled={off} onclick={() => { filters = filters.length === markerOptions.length ? [] : markerOptions.map(option => option.value); }} />{#each markerOptions as option (option.value)}<UiSegmentedButton label={option.label} text={option.label} path={option.icon} style={filterStyle(option.color, option.named)} labelMode="icons" active={states.on && filters.includes(option.value)} disabled={off} onclick={() => { filters = filters.includes(option.value) ? filters.filter(item => item !== option.value) : [...filters, option.value]; }} />{/each}</UiSegmentedGroup>{/snippet}
  <section class="matrix-row marker-filter" data-row="filter" aria-label="Timeline filter">{@render filterRow(states.disabled)}<StateSamples controls={filterRow} /></section>
  {#snippet chaptersRow(off: boolean)}{#each chapters as chapter (chapter.time)}<div class="chapter-row"><UiButton label={`${chapter.time} · ${chapter.title}`} variant="row" class="chapter-item" aria-current={states.on && chapter.current ? "true" : undefined} disabled={off}><span class="chapter-time">{chapter.time}</span><span>{chapter.title}</span></UiButton></div>{/each}{/snippet}
  <section class="matrix-row chapters" data-row="chapters" aria-label="Chapter rows">{@render chaptersRow(states.disabled)}<StateSamples controls={chaptersRow} wide /></section>
  <section class="matrix-row marker-cards" data-row="marker-cards" aria-label="Marker cards">{#each markerCards as card (card.time)}<article style:--marker-color={card.color}><span class="chapter-time">{card.time}</span><span>{card.name}</span></article>{/each}</section>
  <section class="matrix-row library-cards" data-row="library-cards" aria-label="Library cards">{#each [{ time: "43:11", title: "A recording with a long title", meta: "Last played · Preface.", count: 94 }, { time: "1:47:48", title: "Recording with file facts", size: "104.6 MB · 128 kbps" }] as card (card.time)}<div class="collection-stack">{#if card.count}<span class="stack-count"><UiButton tone="primary" filled label={`Show · ${card.count} recordings`} text={String(card.count)} disabled={states.disabled} /></span>{/if}<article class="recording-card"><div class="card-overview"><div class="artwork"></div><div class="recording-info"><div class="resources"><UiButton label="Description" variant="icon" path={icons.text} disabled={states.disabled} /><UiButton label="Chapters" variant="icon" path={icons.library} disabled={states.disabled} /></div><span class="facts">{card.time}</span></div><div class="recording-actions"><UiButton label="Play" variant="icon" shape="circle" tone="primary" size={36} iconSize={24} path={icons.player} disabled={states.disabled} /><UiButton label="More" path={icons.more} variant="icon" size={28} disabled={states.disabled} /></div>{#if card.size}<div class="meta-row"><small>{card.size}</small><small class="listened">~30 min</small></div>{:else}<div class="meta-row"><small class="listened">~12 min</small></div>{/if}</div><h3>{card.title}</h3>{#if card.meta}<small class="card-meta">{card.meta}</small>{/if}</article></div>{/each}</section>
  {#snippet cardsRow(off: boolean)}<span>Collection cards</span><UiSegmentedControl label="Collection cards" fillWidth options={[{ value: "stack", label: "Stack" }, { value: "fan", label: "Fan" }]} value={states.on ? cards : ""} disabled={off} onchange={value => { cards = value; }} />{/snippet}
  <section class="matrix-row" data-row="cards" aria-label="Collection cards">{@render cardsRow(states.disabled)}<StateSamples controls={cardsRow} /></section>
  <section class="matrix-row banners" data-row="banners" aria-label="Banners">
    <aside class="ui-notice ui-toast is-error"><p>Cannot use sources. <small>· +2</small></p><UiButton label="Retry" text="Retry" path={icons.refresh} disabled={states.disabled} /><UiButton variant="icon" size={24} tone="close" path={icons.close} label="Dismiss notification" /></aside>
    <aside class="ui-notice ui-toast"><p>The recording is saved for offline use.</p><UiButton variant="icon" size={24} tone="close" path={icons.close} label="Dismiss notification" /></aside>
  </section>
  <section class="matrix-row status-samples" data-row="status" aria-label="Selected row and message colors"><span class="selected-sample">Selected row</span>{#each ["success", "warning", "info"] as tone}<span class="tone-sample" style:--sample-tone={`var(--karatala-color-${tone})`}>{tone}</span>{/each}</section>
  {#snippet dialogRow(off: boolean)}<UiButton label="Cancel" text="Cancel" disabled={off} /><UiButton label="Delete permanently" text="Delete permanently" tone="danger" path={icons.trash} disabled={off} />{/snippet}
  <section class="matrix-row" data-row="dialog" aria-label="Delete dialog buttons">{@render dialogRow(states.disabled)}<StateSamples controls={dialogRow} /></section>
</div>

<style>
  .shravanam-samples :global(.matrix-row) { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .marker-filter { overflow-x: auto; padding-top: 2px; margin-top: -2px; }
  .chapters { display: grid !important; gap: 4px; }
  /* A chapter is a list row with the surface of a marker card, not a button: it does not rise, and hover changes only its background (user decision 2026-12-22). */
  .chapter-row :global(.chapter-item) { gap: 8px; width: 100%; min-height: 30px; padding: 4px 6px; border-radius: 4px; background: var(--ui-subtle-surface); }
  .chapter-row :global(.chapter-item:is(:hover, :active):not(:disabled)) { box-shadow: inset 0 0 0 100vmax color-mix(in srgb, var(--karatala-color-text) 12%, transparent); }
  .chapter-row :global(.chapter-item[aria-current="true"]) { color: var(--karatala-color-on-accent); background: var(--karatala-color-accent); }
  .chapter-row :global(.chapter-item[aria-current="true"]:is(:hover, :active):not(:disabled)) { box-shadow: none; background: var(--karatala-color-accent-hover); }
  .chapter-row :global(.chapter-item[aria-current="true"]:active:not(:disabled)) { background: var(--karatala-color-accent-pressed); }
  /* Every time badge has the surface and text of an ordinary button. Two sizes: medium (20 px) in chapter rows and marker cards, small in recording cards (user decisions 2026-12-22). */
  .chapter-time, .facts { color: var(--karatala-button-text); background: var(--karatala-button-surface); font-variant-numeric: tabular-nums; }
  .chapter-time { box-sizing: border-box; flex: 0 0 auto; height: 20px; padding: 0 5px; border-radius: 4px; line-height: 20px; }
  .banners { display: grid !important; gap: 6px; }
  /* Library cards: the same rules as Shravanam RecordingCard.svelte and the collection stack. */
  .library-cards { display: grid !important; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); align-items: start; gap: 8px; }
  .collection-stack { position: relative; isolation: isolate; min-width: 0; }
  .collection-stack:has(.stack-count) { padding: 0 12px 12px 0; }
  .collection-stack:has(.stack-count)::before, .collection-stack:has(.stack-count)::after { content: ""; position: absolute; z-index: -1; border-radius: 12px; }
  .collection-stack:has(.stack-count)::before { inset: 12px 0 0 12px; background: color-mix(in srgb, var(--ui-accent) 30%, var(--ui-canvas)); }
  .collection-stack:has(.stack-count)::after { inset: 6px; background: color-mix(in srgb, var(--ui-accent) 55%, var(--ui-canvas)); }
  /* The count sits inside the front card, centered under the 28 px menu button: 12 px of the stack and 8 px of the card padding, the same gap below and at the right. The text of the card keeps clear of it. */
  .stack-count { position: absolute; z-index: 2; inset-block-end: 20px; inset-inline-end: 20px; display: flex; }
  .collection-stack:has(.stack-count) .recording-card > :is(h3, .card-meta) { padding-inline-end: 34px; }
  .stack-count :global(.ui-button) { min-width: 28px; height: 24px; padding: 0 3px; border-radius: 12px; font-size: var(--ui-font-small); font-weight: 700; font-variant-numeric: tabular-nums; }
  /* The Rachana subtle surface is a transparent white, so the card has the page color under it: the stack behind must not show through. */
  .recording-card { display: grid; gap: 4px; padding: 8px; border-radius: 12px; background: linear-gradient(var(--ui-subtle-surface), var(--ui-subtle-surface)) var(--ui-canvas); }
  .card-overview { display: grid; grid-template-columns: minmax(0, 96px) minmax(0, 1fr) auto; gap: 3px 6px; align-items: start; }
  .artwork { grid-area: 1 / 1 / span 2; aspect-ratio: 16 / 9; border-radius: 8px; background: linear-gradient(135deg, #6d3b1f, #d9a441 55%, #2b4c7e); }
  .recording-info { grid-area: 1 / 2; display: grid; align-content: start; gap: 2px; min-width: 0; }
  .resources { display: flex; gap: 0 2px; }
  .recording-actions { grid-area: 1 / 3; display: flex; align-items: center; gap: 2px; }
  .facts { justify-self: start; padding: 1px 7px; border-radius: 10px; font-size: var(--ui-font-small); white-space: nowrap; }
  .meta-row { grid-area: 2 / 2 / auto / -1; display: flex; gap: 0 8px; color: var(--ui-text-muted); }
  .listened { margin-inline-start: auto; }
  .recording-card h3 { margin: 0; min-width: 0; overflow-wrap: anywhere; font-size: var(--ui-font-heading); line-height: 1.35; font-weight: 600; }
  .card-meta { color: var(--ui-text-muted); }
  .player-row, .player-row :global(.state-controls) { justify-content: space-between; }
  .chapters :global(.state-controls) { display: grid; gap: 4px; }
  .player-status { display: inline-flex; align-items: center; gap: 2px; color: var(--ui-text-muted); }
  .transport { display: inline-flex; align-items: center; gap: 10px; }
  .speed, .time { color: var(--ui-text-muted); }
  [data-row="position"] :global(.ui-position-slider), [data-row="position"] > :global(:not(.time, .state-samples)), [data-row="position"] :global(.state-controls > :not(.time)) { flex: 1; }
  .marker-tools-filter { flex: 1; text-align: center; color: var(--ui-text-muted); }
  .marker-cards { display: grid !important; gap: 4px; }
  .marker-cards article { display: flex; align-items: center; gap: 8px; min-height: 30px; padding-inline-start: 6px; border-radius: 4px; background: linear-gradient(to right, var(--marker-color) 3px, var(--ui-subtle-surface) 3px); }
  .banners aside { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: 4px; padding: 6px; border-radius: 7px; }
  .banners p { margin: 0; }
  .status-samples span { padding: 4px 8px; border-radius: 4px; }
  .selected-sample { flex: 1; color: var(--karatala-color-on-selection); background: var(--karatala-color-selection); }
  .tone-sample { background: color-mix(in srgb, var(--sample-tone) 22%, var(--karatala-color-background)); box-shadow: inset 3px 0 0 var(--sample-tone); }
  .shravanam-samples :global([data-row="cards"]) { display: grid !important; grid-template-columns: auto 200px; justify-content: space-between; }
</style>
