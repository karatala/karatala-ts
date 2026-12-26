<script lang="ts" generics="Value extends string">
  import UiSegmentedButton from "./UiSegmentedButton.svelte";
  import UiSegmentedGroup from "./UiSegmentedGroup.svelte";
  import { chooseOne, extendStroke, startStroke, toggleOne, type FilterStroke } from "./filter-segments.ts";

  /** A filter row of kinds on one calm surface. value lists the chosen kinds; an empty list shows every kind. A press keeps one kind, a stroke over the segments chooses or removes several, Ctrl and a press switch one kind. */
  let { label, options, value, size, onchange }: { label: string; options: readonly { value: Value; label: string; path?: string; count?: number; color?: string }[]; value: readonly Value[]; size?: number; onchange: (value: Value[]) => void } = $props();
  const order = $derived(options.map(option => option.value));
  const visible = (key: Value) => !value.length || value.includes(key);
  let root = $state<HTMLDivElement>();
  let stroke: FilterStroke<Value> | null = null;
  let pointerId: number | null = null;

  /** The segment under the pointer by its horizontal place only, so a row that moves up or down during the stroke still follows the finger. Past the ends it is the first or the last segment. */
  function keyAt(x: number) {
    const segments = [...root?.querySelectorAll<HTMLElement>("[data-filter-value]") ?? []];
    const segment = segments.find(item => x < item.getBoundingClientRect().right) ?? segments.at(-1);
    return segment ? segment.dataset.filterValue as Value : null;
  }
  function down(event: PointerEvent) {
    if (event.button !== 0 || pointerId !== null) return;
    const key = (event.target as Element | null)?.closest<HTMLElement>("[data-filter-value]")?.dataset.filterValue as Value | undefined;
    if (!key) return;
    event.stopPropagation();
    stroke = startStroke(value, key); pointerId = event.pointerId;
    // The pointer can already be gone (a very short tap); the stroke then works without capture.
    try { root?.setPointerCapture(event.pointerId); } catch { /* no active pointer */ }
  }
  function move(event: PointerEvent) {
    if (!stroke || event.pointerId !== pointerId) return;
    event.stopPropagation();
    const key = keyAt(event.clientX);
    if (!key) return;
    const next = extendStroke(stroke, order, key);
    if (next) onchange(next);
  }
  function finish(event: PointerEvent, cancelled: boolean) {
    if (!stroke || event.pointerId !== pointerId) return;
    event.stopPropagation();
    const ended = stroke; stroke = null; pointerId = null;
    if (root?.hasPointerCapture(event.pointerId)) root.releasePointerCapture(event.pointerId);
    if (root?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    if (cancelled) { if (ended.moved) onchange(ended.base.slice()); return; }
    if (!ended.moved) onchange(event.ctrlKey || event.metaKey ? toggleOne(value, ended.start) : chooseOne(value, ended.start));
  }
  /** Keyboard: the arrows, Home and End move between the segments; Enter or Space keeps one kind, with Ctrl it switches one kind. */
  function keydown(event: KeyboardEvent) {
    const buttons = [...root?.querySelectorAll<HTMLButtonElement>("[data-filter-value]") ?? []];
    const from = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (from < 0) return;
    const to = event.key === "ArrowRight" ? Math.min(buttons.length - 1, from + 1) : event.key === "ArrowLeft" ? Math.max(0, from - 1) : event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : -1;
    if (to < 0) return;
    event.preventDefault(); event.stopPropagation();
    buttons[to]?.focus();
  }
  function click(event: MouseEvent, key: Value) {
    // Pointer presses end in finish(); only the keyboard click (detail 0) acts here.
    if (event.detail !== 0) return;
    onchange(event.ctrlKey || event.metaKey ? toggleOne(value, key) : chooseOne(value, key));
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div bind:this={root} class="ui-filter-segments" class:is-chosen={value.length > 0} onpointerdown={down} onpointermove={move} onpointerup={event => finish(event, false)} onpointercancel={event => finish(event, true)} onlostpointercapture={event => finish(event, true)} onkeydown={keydown}>
  <UiSegmentedGroup {label} split={false} hover="color" class="ui-filter-segments-group">
    {#each options as option (option.value)}
      <UiSegmentedButton {size} fillWidth filled={false} label={option.label} text={option.count === undefined ? undefined : String(option.count)} path={option.path} active={value.includes(option.value)} data-filter-value={option.value} class={visible(option.value) ? "is-visible" : "is-hidden"} style={option.color ? `--ui-filter-icon:${option.color}` : undefined} onclick={event => click(event, option.value)} />
    {/each}
  </UiSegmentedGroup>
</div>

<style>
  /* One calm surface for the row; a chosen segment gets a soft accent underlay, the other segments are muted. No bright fill. */
  .ui-filter-segments { display: flex; flex: 1 1 auto; width: 100%; min-width: 0; border-radius: var(--karatala-radius-control, 4px); background: var(--karatala-color-neutral); touch-action: none; user-select: none; -webkit-user-select: none; }
  .ui-filter-segments :global(.ui-filter-segments-group) { flex: 1 1 auto; min-width: 0; display: flex; }
  /* Narrow rows (a phone at 150 percent) keep all segments in view: little side padding and gap. */
  .ui-filter-segments :global(.ui-button.ui-segmented-button) { gap: 3px; padding-inline: 2px; overflow: hidden; color: var(--karatala-color-text); background: transparent; font-variant-numeric: tabular-nums; touch-action: none; }
  .ui-filter-segments :global(.ui-button.ui-segmented-button svg) { color: var(--ui-filter-icon, currentColor); fill: var(--ui-filter-icon, currentColor); }
  .ui-filter-segments :global(.ui-button.ui-segmented-button[aria-pressed="true"]) { color: var(--karatala-color-text); background: color-mix(in srgb, var(--karatala-color-accent) 40%, transparent); }
  .ui-filter-segments :global(.ui-button.ui-segmented-button.is-hidden) { color: var(--karatala-color-muted); }
  .ui-filter-segments :global(.ui-button.ui-segmented-button.is-hidden svg) { color: var(--karatala-color-muted); fill: var(--karatala-color-muted); }
</style>
