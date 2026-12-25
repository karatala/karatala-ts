<script lang="ts">
  import type { ControlSurfaceScreen, ControlSurfaceScreenCell } from "@karatala/karatala-ts/control-surface";

  let { screen, translate = (text: string) => text, onpress, onturn, onvalue, ontouch }: {
    screen: ControlSurfaceScreen;
    /** Labels come in English from the Zone texts. The host can give its translation function. */
    translate?: (text: string) => string;
    onpress: (widget: string, isDown: boolean) => void;
    /** steps is positive for a turn to the right. */
    onturn: (widget: string, steps: number) => void;
    onvalue: (widget: string, value: number) => void;
    ontouch: (widget: string, isTouched: boolean) => void;
  } = $props();
  /** Width of one button unit in unit heights, and the space between cells, as in the ReaControlSurface picture. */
  const unitAspect = 1.4, gap = 0.1;
  /** Space inside a fader cell that the track does not use: above and below, in parts of the cell height. */
  const faderInset = 0.06, faderLabel = 0.1;
  /** One wheel step of the mouse changes a fader by this part of its range. */
  const faderWheelStep = 0.02;
  type Placed = { cell: ControlSurfaceScreenCell; left: number; top: number; width: number; height: number };

  // Places the cells in button units. A fader takes its column in the next rows too, so those rows start after it.
  const layout = $derived.by(() => {
    const rows = screen.rows;
    const heights = rows.map(row => Math.max(1, ...row.filter(cell => cell.widget && cell.shape !== "Fader").map(cell => cell.height + cell.top)));
    const tops: number[] = [];
    let bottom = 0;
    for (const height of heights) {
      tops.push(bottom);
      bottom += height + gap;
    }
    const placed: Placed[] = [];
    const reserved: { column: number; fromRow: number; untilRow: number; width: number }[] = [];
    let totalWidth = 0;
    rows.forEach((row, rowIdx) => {
      let left = 0, column = 0;
      const skipReserved = () => {
        for (let found = reserved.find(entry => entry.column === column && entry.fromRow < rowIdx && entry.untilRow >= rowIdx); found; found = reserved.find(entry => entry.column === column && entry.fromRow < rowIdx && entry.untilRow >= rowIdx)) {
          left += found.width + gap;
          column++;
        }
      };
      for (const cell of row) {
        skipReserved();
        const width = cell.width * unitAspect;
        if (cell.widget && cell.shape === "Fader") {
          const lastRow = Math.min(rows.length, rowIdx + Math.max(1, Math.round(cell.height))) - 1;
          reserved.push({ column, fromRow: rowIdx, untilRow: lastRow, width });
          placed.push({ cell, left, top: tops[rowIdx], width, height: tops[lastRow] + heights[lastRow] - tops[rowIdx] });
        } else if (cell.widget) {
          // A round control keeps its own proportions and stands in the middle of its place.
          const bodyWidth = cell.shape === "Round" || cell.kind === "rotary" ? Math.min(width, cell.width) : width;
          placed.push({ cell, left: left + (width - bodyWidth) / 2, top: tops[rowIdx] + cell.top, width: bodyWidth, height: cell.height });
        }
        left += width + gap;
        column++;
      }
      skipReserved();
      totalWidth = Math.max(totalWidth, left - gap);
    });
    return { placed, width: Math.max(1, totalWidth), height: Math.max(1, bottom - gap) };
  });

  function cellColor(cell: ControlSurfaceScreenCell): string | null {
    const light = cell.state?.color;
    // A light color that is almost black means "no light", so the picture uses the color of the cap.
    if (light && light.slice(1).match(/../g)!.some(channel => parseInt(channel, 16) >= 10)) return light;
    return cell.color;
  }
  function describe(cell: ControlSurfaceScreenCell, states: (ControlSurfaceScreenCell["state"])[]): string {
    const lines = states.flatMap(state => state?.bindings ?? []).map(binding => `${binding.modifiers.map(modifier => `[${modifier}] `).join("")}${binding.gesture ? `(${binding.gesture}) ` : ""}${translate(binding.label)}`);
    return [cell.widget, ...new Set(lines)].join("\n");
  }
  const pressStates = $derived(new Map(screen.rows.flat().filter(cell => cell.widget).map(cell => [cell.widget, cell.state])));

  let pressedCells = $state.raw<ReadonlySet<string>>(new Set());
  function setPressed(widget: string, isDown: boolean) {
    const next = new Set(pressedCells);
    if (isDown) next.add(widget);
    else next.delete(widget);
    pressedCells = next;
  }
  function pressDown(event: PointerEvent, cell: ControlSurfaceScreenCell) {
    // preventDefault keeps the keyboard focus in the editor, so Space and the arrow keys stay editor shortcuts.
    event.preventDefault();
    if (!cell.pressTarget || event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    setPressed(cell.widget, true);
    onpress(cell.pressTarget, true);
  }
  function pressUp(cell: ControlSurfaceScreenCell) {
    if (!pressedCells.has(cell.widget)) return;
    setPressed(cell.widget, false);
    onpress(cell.pressTarget, false);
  }
  function faderValue(event: PointerEvent): number {
    const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const trackTop = bounds.top + bounds.height * faderInset, trackBottom = bounds.bottom - bounds.height * (faderInset + faderLabel);
    return Math.min(1, Math.max(0, (trackBottom - event.clientY) / (trackBottom - trackTop)));
  }
  function faderDown(event: PointerEvent, cell: ControlSurfaceScreenCell) {
    event.preventDefault();
    if (event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    setPressed(cell.widget, true);
    if (cell.touchTarget) ontouch(cell.touchTarget, true);
    onvalue(cell.valueTarget, faderValue(event));
  }
  function faderMove(event: PointerEvent, cell: ControlSurfaceScreenCell) {
    if (pressedCells.has(cell.widget)) onvalue(cell.valueTarget, faderValue(event));
  }
  function faderUp(cell: ControlSurfaceScreenCell) {
    if (!pressedCells.has(cell.widget)) return;
    setPressed(cell.widget, false);
    if (cell.touchTarget) ontouch(cell.touchTarget, false);
  }
  /** A wheel listener that can stop the page scroll. Svelte wheel handlers can be passive. */
  function wheel(node: HTMLElement, handler: (event: WheelEvent) => void) {
    let current = handler;
    const listener = (event: WheelEvent) => { event.preventDefault(); current(event); };
    node.addEventListener("wheel", listener, { passive: false });
    return { update(next: (event: WheelEvent) => void) { current = next; }, destroy() { node.removeEventListener("wheel", listener); } };
  }
  const wheelSteps = (event: WheelEvent) => (event.deltaY < 0 ? 1 : -1) * Math.max(1, Math.min(8, Math.round(Math.abs(event.deltaY) / 100)));
</script>

<div class="surface-screen">
  <div class="surface-board" style:--columns={layout.width} style:--rows={layout.height}>
    {#each layout.placed as item (item.cell.widget)}
      {@const cell = item.cell}
      {@const state = cell.state}
      {@const pressState = pressStates.get(cell.pressTarget) ?? null}
      {@const color = cellColor(cell)}
      {@const label = translate(state?.label || cell.label || cell.widget)}
      {@const place = `left: calc(var(--unit) * ${item.left}); top: calc(var(--unit) * ${item.top}); width: calc(var(--unit) * ${item.width}); height: calc(var(--unit) * ${item.height});`}
      {#if cell.kind === "fader"}
        <div
          class="surface-cell surface-fader"
          class:is-idle={state?.value == null}
          role="slider"
          tabindex="-1"
          aria-label={label}
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round((state?.value ?? 0) * 100)}
          title={describe(cell, [state])}
          style={place}
          style:--cell-color={color}
          style:--value={state?.value ?? 0}
          onpointerdown={event => faderDown(event, cell)}
          onpointermove={event => faderMove(event, cell)}
          onpointerup={() => faderUp(cell)}
          onpointercancel={() => faderUp(cell)}
          onlostpointercapture={() => faderUp(cell)}
          use:wheel={event => onvalue(cell.valueTarget, Math.min(1, Math.max(0, (state?.value ?? 0) + wheelSteps(event) * faderWheelStep)))}>
          <span class="surface-fader-track">
            <span class="surface-fader-fill"></span>
            <span class="surface-fader-knob"></span>
          </span>
          <span class="surface-label">{label}</span>
        </div>
      {:else}
        <button
          type="button"
          tabindex="-1"
          class="surface-cell surface-button"
          class:is-round={cell.shape === "Round" || cell.kind === "rotary"}
          class:is-rotary={cell.kind === "rotary"}
          class:is-left={cell.shape === "LeftArrow"}
          class:is-right={cell.shape === "RightArrow"}
          class:is-up={cell.shape === "UpArrow"}
          class:is-down={cell.shape === "DownArrow"}
          class:is-on={cell.kind === "rotary" ? pressState?.isOn : state?.isOn}
          class:is-pressed={pressedCells.has(cell.widget)}
          class:is-idle={!state?.hasAction && !pressState?.hasAction}
          class:has-color={color !== null}
          aria-label={label}
          aria-pressed={state?.isOn ?? false}
          title={describe(cell, cell.pressTarget && cell.pressTarget !== cell.widget ? [state, pressState] : [state])}
          style={place}
          style:--cell-color={color}
          style:--value={state?.value ?? 0}
          onpointerdown={event => pressDown(event, cell)}
          onpointerup={() => pressUp(cell)}
          onpointercancel={() => pressUp(cell)}
          onlostpointercapture={() => pressUp(cell)}
          use:wheel={event => { if (cell.scrollTarget) onturn(cell.scrollTarget, wheelSteps(event)); }}>
          {#if cell.kind === "rotary" && state?.value != null}
            <span class="surface-rotary-value"></span>
          {/if}
          <span class="surface-label">{label}</span>
        </button>
      {/if}
    {/each}
  </div>
</div>

<style>
  .surface-screen { container-type: size; display: grid; place-items: center; width: 100%; height: 100%; min-height: 0; overflow: hidden; user-select: none; touch-action: none; }
  /* One unit is the height of a standard button. The board takes the largest size that fits the panel. */
  .surface-board { --unit: min(100cqw / var(--columns), 100cqh / var(--rows)); position: relative; width: calc(var(--unit) * var(--columns)); height: calc(var(--unit) * var(--rows)); font: calc(var(--unit) * 0.2)/1.1 Tahoma, "Segoe UI", sans-serif; }
  .surface-cell { --cap: var(--cell-color, var(--karatala-color-neutral)); position: absolute; display: grid; place-items: center; box-sizing: border-box; margin: 0; padding: calc(var(--unit) * 0.06); overflow: hidden; border: none; border-radius: calc(var(--unit) * 0.08); color: var(--karatala-color-text); font: inherit; text-align: center; cursor: pointer; }
  /* A button that is off shows a dark form of its color; a lit button shows the full color with dark text. */
  .surface-button { background: color-mix(in srgb, var(--cap) 32%, var(--karatala-color-neutral)); }
  .surface-button.is-on { color: #111; background: var(--cell-color, #ffb029); box-shadow: 0 0 calc(var(--unit) * 0.2) color-mix(in srgb, var(--cell-color, #ffb029) 60%, transparent); }
  .surface-button.is-pressed { filter: brightness(1.35); transform: scale(0.96); }
  .surface-button.is-idle:not(.is-on) { opacity: 0.55; }
  .surface-button.is-round { border-radius: 999px; }
  .surface-button.is-left { clip-path: polygon(0 50%, 28% 0, 100% 0, 100% 100%, 28% 100%); padding-left: calc(var(--unit) * 0.25); border-radius: 0; }
  .surface-button.is-right { clip-path: polygon(0 0, 72% 0, 100% 50%, 72% 100%, 0 100%); padding-right: calc(var(--unit) * 0.25); border-radius: 0; }
  .surface-button.is-up { clip-path: polygon(50% 0, 100% 30%, 100% 100%, 0 100%, 0 30%); border-radius: 0; }
  .surface-button.is-down { clip-path: polygon(0 0, 100% 0, 100% 70%, 50% 100%, 0 70%); border-radius: 0; }
  .surface-rotary-value { position: absolute; inset: 0; border-radius: 999px; background: conic-gradient(from 225deg, var(--karatala-color-accent) calc(var(--value) * 270deg), transparent 0); mask: radial-gradient(closest-side, transparent 82%, #000 84%); pointer-events: none; }
  .surface-label { position: relative; max-width: 100%; overflow: hidden; overflow-wrap: anywhere; pointer-events: none; }
  .surface-fader { grid-template-rows: 1fr auto; padding: 0; background: color-mix(in srgb, var(--karatala-color-neutral) 60%, transparent); cursor: ns-resize; }
  .surface-fader.is-idle { opacity: 0.55; }
  .surface-fader-track { position: absolute; top: 6%; bottom: 16%; left: 35%; right: 35%; border-radius: 999px; background: #262626; pointer-events: none; }
  .surface-fader-fill { position: absolute; left: 0; right: 0; bottom: 0; height: calc(var(--value) * 100%); border-radius: 999px; background: var(--cell-color, #d8d8d8); }
  .surface-fader-knob { position: absolute; left: -60%; right: -60%; bottom: calc(var(--value) * 100% - var(--unit) * 0.09); height: calc(var(--unit) * 0.18); border-radius: calc(var(--unit) * 0.05); background: var(--karatala-color-text); box-shadow: 0 1px 3px #0008; }
  .surface-fader .surface-label { position: absolute; left: 0; right: 0; bottom: 2%; }
  @media (prefers-reduced-motion: reduce) { .surface-button.is-pressed { transform: none; } }
</style>
