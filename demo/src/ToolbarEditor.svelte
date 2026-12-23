<script lang="ts">
  // /toolbar-editor: a trial of the shared toolbar customization (docs/UNIFIED_LIBRARY_PLAN.md, stage 9). The user tries it here before the code goes into the packages. Everything stays in memory.
  import { tick } from "svelte";
  import "@karatala/ui-theme/komandir.css";
  import "@karatala/ui/controls.css";
  import { provideKomandirUiHost } from "@karatala/ui/host.ts";
  import UiTextInput from "@karatala/ui-rachana/UiTextInput.svelte";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiCheckButton from "@karatala/ui/UiCheckButton.svelte";
  import UiDropdown from "@karatala/ui/UiDropdown.svelte";
  import UiIcon from "@karatala/ui/UiIcon.svelte";
  import UiSegmentedControl from "@karatala/ui/UiSegmentedControl.svelte";
  import { themePalette } from "./theme-preview";
  import { builtInLayouts, canBeLarge, changeItem, dropItem, freePlace, isVerticalSide, itemAt, neighborPlace, removeItem, setLines, toolbarCells, toolbarSides, type ToolbarLook, type ToolbarPlace, type ToolbarSide, type ToolbarTrialItem, type ToolbarTrialLayout } from "./toolbar-trial";
  provideKomandirUiHost({});

  const commands: Record<string, { label: string; path: string }> = {
    back: { label: "Back", path: "M11 5 4 12l7 7v-5h9v-4h-9z" },
    forward: { label: "Forward", path: "M13 5l7 7-7 7v-5H4v-4h9z" },
    up: { label: "Up", path: "M12 4l7 7h-5v9h-4v-9H5z" },
    copy: { label: "Copy", path: "M8 3h11v13h-2V5H8zM4 7h11v14H4z" },
    move: { label: "Move", path: "M4 5h8v3H7v8h5v3H4zM14 7l6 5-6 5v-3H9v-4h5z" },
    rename: { label: "Rename", path: "M4 17 14 7l3 3L7 20H4zM15 6l2-2 3 3-2 2z" },
    folder: { label: "New folder", path: "M3 5h7l2 2h9v12H3zm8 4v3H8v2h3v3h2v-3h3v-2h-3V9z" },
    trash: { label: "Delete", path: "M9 3h6v2h5v2H4V5h5zM6 8h12l-1 13H7z" },
    search: { label: "Search", path: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM15 13l6 6-2 2-6-6z" },
    list: { label: "List", path: "M4 5h16v3H4zM4 10.5h16v3H4zM4 16h16v3H4z" },
    thumbnails: { label: "Thumbnails", path: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
    panels: { label: "Two panels", path: "M3 4h8v16H3zM13 4h8v16h-8z" },
    favorite: { label: "Favorites", path: "M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.3-5.6-3.1-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z" },
    play: { label: "Play", path: "M7 4l13 8-13 8z" },
    stop: { label: "Stop", path: "M6 6h12v12H6z" },
    record: { label: "Record", path: "M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z" },
    settings: { label: "Settings", path: "M4 6h9v2H4zM15 4h3v6h-3zM20 6h1v2h-1zM4 16h4v2H4zM10 14h3v6h-3zM15 16h6v2h-6z" },
  };
  const sideLabels: Record<ToolbarSide, string> = { top: "Top", left: "Left", right: "Right", bottom: "Bottom", float: "Floating" };
  const lookOptions: { value: ToolbarLook; label: string }[] = [{ value: "icons", label: "Icon" }, { value: "text", label: "Text" }, { value: "both", label: "Both" }];
  const themes = [{ value: "komandir", label: "KoMandir" }, { value: "original", label: "Rachana" }, { value: "shravanam", label: "Shravanam" }, { value: "dark", label: "Dark" }, { value: "light", label: "Light" }];
  const firstPreset = Object.keys(builtInLayouts)[0]!;

  let palette = $state("komandir");
  let editing = $state(true);
  let layout = $state.raw<ToolbarTrialLayout>(builtInLayouts[firstPreset]!);
  let history = $state.raw<ToolbarTrialLayout[]>([]);
  let ownPresets = $state.raw<Record<string, ToolbarTrialLayout>>({});
  let presetName = $state("");
  let selected = $state<string | null>("copy");
  let status = $state("Drag a button, or select one and change it in the form.");
  let page = $state<HTMLElement>();
  let desk = $state<HTMLElement>();
  type Drag = { command: string; left: number; top: number; place: ToolbarPlace | null; swap: string | null; remove: boolean };
  let drag = $state.raw<Drag | null>(null);
  let suppressClick = false;

  const presets = $derived<Record<string, ToolbarTrialLayout>>({ ...builtInLayouts, ...ownPresets });
  const currentPreset = $derived(Object.keys(presets).find(name => JSON.stringify(presets[name]) === JSON.stringify(layout)) ?? "");
  const item = $derived(layout.items.find(current => current.command === selected));
  const spare = $derived(Object.keys(commands).filter(command => !layout.items.some(current => current.command === command)));
  const sameName = $derived(presetName.trim() in builtInLayouts);

  const caption = (current: ToolbarTrialItem) => current.caption || commands[current.command]!.label;
  const iconPath = (current: ToolbarTrialItem) => commands[current.icon ?? current.command]!.path;
  const inputText = (event: Event) => (event.currentTarget as HTMLInputElement).value;
  const samePlace = (first: ToolbarPlace | null, second: ToolbarPlace) => !!first && first.side === second.side && first.line === second.line && first.cell === second.cell;

  function apply(next: ToolbarTrialLayout | null, message: string) {
    if (!next) { status = "This toolbar has no free place. Remove a button or use two lines."; return false; }
    history = [...history.slice(-49), layout];
    layout = next;
    status = message;
    return true;
  }
  function undo() {
    const previous = history.at(-1);
    if (!previous) return;
    history = history.slice(0, -1);
    layout = previous;
    status = "The last change is undone.";
  }
  function edit(change: Parameters<typeof changeItem>[2]) { if (item) apply(changeItem(layout, item.command, change), `${caption(item)} is changed.`); }
  function remove(command: string) {
    if (apply(removeItem(layout, command), `${commands[command]!.label} is removed. It is in the list of commands.`) && selected === command) selected = null;
  }
  function drop(command: string, place: ToolbarPlace) {
    const other = itemAt(layout, place, command);
    const known = layout.items.some(current => current.command === command);
    const label = commands[command]!.label;
    if (apply(dropItem(layout, command, place), other ? known ? `${label} and ${caption(other)} changed places.` : `${label} is added. ${caption(other)} moved to the nearest free place.` : known ? `${label} is moved.` : `${label} is added.`)) selected = command;
  }
  /** A click on a command in the list adds it to the first shown toolbar that has a free place. */
  function add(command: string) {
    if (suppressClick) return;
    const side = [item?.place.side, ...toolbarSides].find(current => current && layout.shown[current] && freePlace(layout, { side: current, line: 0, cell: 0 }));
    if (side) drop(command, freePlace(layout, { side, line: 0, cell: 0 })!);
    else status = "The shown toolbars have no free place. Show one more toolbar or use two lines.";
  }
  function press(command: string) {
    if (suppressClick) return;
    if (editing) selected = command; else status = `${commands[command]!.label} runs here.`;
  }

  function startDrag(event: PointerEvent, command: string) {
    suppressClick = false;
    if (!editing || event.button !== 0) return;
    const start = { left: event.clientX, top: event.clientY };
    const move = (next: PointerEvent) => {
      if (next.pointerId !== event.pointerId || !drag && Math.hypot(next.clientX - start.left, next.clientY - start.top) < 5) return;
      const under = document.elementFromPoint(next.clientX, next.clientY);
      const cell = under?.closest<HTMLElement>("[data-toolbar-cell]");
      const place = cell ? { side: cell.dataset.side as ToolbarSide, line: Number(cell.dataset.line), cell: Number(cell.dataset.cell) } : null;
      const other = place ? itemAt(layout, place, command) : undefined;
      drag = { command, left: next.clientX, top: next.clientY, place, swap: other?.command ?? null, remove: !!under?.closest("[data-command-list]") && layout.items.some(current => current.command === command) };
    };
    const finish = (next?: PointerEvent) => {
      if (next && next.pointerId !== event.pointerId) return;
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", finish, true);
      window.removeEventListener("pointercancel", cancel, true);
      window.removeEventListener("keydown", escape, true);
      const result = drag;
      drag = null;
      if (!result) return;
      suppressClick = true;
      setTimeout(() => suppressClick = false);
      if (!next) { status = "The drag is cancelled."; return; }
      if (result.remove) remove(command);
      else if (result.place) drop(command, result.place);
    };
    const cancel = () => finish();
    const escape = (next: KeyboardEvent) => { if (next.key === "Escape") { next.preventDefault(); next.stopPropagation(); finish(); } };
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", finish, true);
    window.addEventListener("pointercancel", cancel, true);
    window.addEventListener("keydown", escape, true);
  }
  async function itemKey(event: KeyboardEvent, current: ToolbarTrialItem) {
    if (!editing) return;
    if (event.key === "Delete") { event.preventDefault(); remove(current.command); return; }
    const place = neighborPlace(layout, current, event.key);
    if (!place) return;
    event.preventDefault();
    drop(current.command, place);
    await tick();
    page?.querySelector<HTMLElement>(`[data-command="${current.command}"] button`)?.focus();
  }
  /** Moves the floating toolbar by its handle and keeps it inside the window. */
  function moveFloat(event: PointerEvent) {
    if (event.button !== 0 || !desk) return;
    const handle = event.currentTarget as HTMLElement;
    const box = handle.parentElement!;
    const area = desk.getBoundingClientRect();
    const start = { left: event.clientX - layout.float.left, top: event.clientY - layout.float.top };
    const before = layout;
    handle.setPointerCapture(event.pointerId);
    handle.onpointermove = next => { layout = { ...layout, float: { left: Math.round(Math.max(0, Math.min(next.clientX - start.left, area.width - box.offsetWidth))), top: Math.round(Math.max(0, Math.min(next.clientY - start.top, area.height - box.offsetHeight))) } }; };
    handle.onpointerup = handle.onpointercancel = () => { handle.onpointermove = handle.onpointerup = handle.onpointercancel = null; if (layout !== before) history = [...history.slice(-49), before]; };
  }

  function choosePreset(name: string) {
    if (!presets[name]) return;
    if (apply(presets[name], `The set "${name}" is shown.`)) { selected = null; presetName = name in ownPresets ? name : ""; }
  }
  function savePreset() {
    const name = presetName.trim();
    ownPresets = { ...ownPresets, [name]: layout };
    status = `The set "${name}" is saved until you reload the page.`;
  }
  function removePreset() {
    const { [currentPreset]: _removed, ...rest } = ownPresets;
    status = `The set "${currentPreset}" is removed. The toolbars stay as they are.`;
    ownPresets = rest;
  }
</script>

{#snippet toolbar(side: ToolbarSide)}
  {#if layout.shown[side]}
    <div class={["trial-toolbar", `is-${side}`, isVerticalSide(side) && "is-vertical", editing && "is-editing"]} role="toolbar" aria-label={`${sideLabels[side]} toolbar`} aria-orientation={isVerticalSide(side) ? "vertical" : "horizontal"} style:left={side === "float" ? `${layout.float.left}px` : undefined} style:top={side === "float" ? `${layout.float.top}px` : undefined}>
      {#if side === "float"}<div class="float-handle" role="presentation" title="Drag to move this toolbar" onpointerdown={moveFloat}></div>{/if}
      <div class="trial-grid">
        {#if editing}
          {#each { length: layout.lines[side] }, line}{#each { length: toolbarCells[side] }, cell}
            {@const place = { side, line, cell }}
            <div class="trial-cell" class:is-target={samePlace(drag?.place ?? null, place) && !drag?.swap} data-toolbar-cell data-side={side} data-line={line} data-cell={cell} style:grid-area={isVerticalSide(side) ? `${cell + 1} / ${line + 1}` : `${line + 1} / ${cell + 1}`}></div>
          {/each}{/each}
        {/if}
        {#each layout.items.filter(current => current.place.side === side) as current (current.command)}
          {@const large = !!current.large && layout.lines[side] === 2}
          {@const look = current.look ?? layout.look}
          {@const span = large ? "span 2" : "span 1"}
          <div class={["trial-item", large && "is-large", drag?.command === current.command && "is-dragged", drag?.swap === current.command && "is-swap", editing && selected === current.command && "is-selected"]} role="presentation" data-command={current.command} data-toolbar-cell data-side={side} data-line={current.place.line} data-cell={current.place.cell} style:grid-area={isVerticalSide(side) ? `${current.place.cell + 1} / ${current.place.line + 1} / span 1 / ${span}` : `${current.place.line + 1} / ${current.place.cell + 1} / ${span} / span 1`} onpointerdown={event => startDrag(event, current.command)} onkeydown={event => itemKey(event, current)}>
            <UiButton variant={look === "icons" ? "icon" : "control"} filled label={caption(current)} title={current.tooltip || caption(current)} onclick={() => press(current.command)}>
              {#if look !== "text"}<UiIcon path={iconPath(current)} size={large ? 24 : 16} />{/if}{#if look !== "icons"}<span>{caption(current)}</span>{/if}
            </UiButton>
          </div>
        {/each}
      </div>
    </div>
  {/if}
{/snippet}

<div class="toolbar-page" bind:this={page} use:themePalette={{ variant: "komandir", palette }}>
  <div class="page-bar">
    <UiCheckButton label="Customize" checked={editing} onChange={next => { editing = next; status = next ? "Drag a button, or select one and change it in the form." : "The buttons work now. Press one."; }} />
    <UiButton disabled={!history.length} onclick={undo}>Undo</UiButton>
    <div class="preset"><UiDropdown label="Toolbar set" value={currentPreset} placeholder="Own changes" options={Object.keys(presets).map(name => ({ value: name, label: name }))} onChange={choosePreset} /></div>
    <div class="preset"><UiTextInput aria-label="Name of the new set" placeholder="Name of the new set" maxlength={40} value={presetName} oninput={(event: Event) => presetName = inputText(event)} /></div>
    <UiButton disabled={!presetName.trim() || sameName} title={sameName ? "This name belongs to a built-in set. Use another name." : undefined} onclick={savePreset}>Save set</UiButton>
    <UiButton disabled={!(currentPreset in ownPresets)} onclick={removePreset}>Remove set</UiButton>
    <div class="themes"><UiSegmentedControl label="Theme" value={palette} options={themes} onChange={next => palette = next} /></div>
  </div>
  <p class="status" role="status">{status}</p>

  <div class="trial">
    <div class="window">
      {@render toolbar("top")}
      <div class="middle">
        {@render toolbar("left")}
        <div class="desk" bind:this={desk}><p>{editing ? "Drop on a free place to move a button. Drop on another button to swap the two. Drop on the list of commands to remove. Escape cancels the drag. With the keyboard: arrows move the selected button, Delete removes it." : "Application content"}</p>{@render toolbar("float")}</div>
        {@render toolbar("right")}
      </div>
      {@render toolbar("bottom")}
    </div>

    <div class="customize" inert={!editing} class:is-off={!editing}>
      <section class="card form">
        <h2>{item ? caption(item) : "Button"}</h2>
        {#if item}
          <label><span>Caption</span><UiTextInput aria-label="Caption" placeholder={commands[item.command]!.label} maxlength={40} value={item.caption ?? ""} onchange={(event: Event) => edit({ caption: inputText(event).trim() || undefined })} /></label>
          <label><span>Tooltip</span><UiTextInput aria-label="Tooltip" placeholder={caption(item)} maxlength={200} value={item.tooltip ?? ""} onchange={(event: Event) => edit({ tooltip: inputText(event).trim() || undefined })} /></label>
          <div class="field"><span>Look</span><UiSegmentedControl label="Look" fillWidth value={item.look ?? "default"} options={[{ value: "default", label: "As toolbar" }, ...lookOptions]} onChange={next => edit({ look: next === "default" ? undefined : next as ToolbarLook })} /></div>
          <div class="field"><span>Size</span><UiSegmentedControl label="Size" fillWidth value={item.large && layout.lines[item.place.side] === 2 ? "large" : "normal"} options={[{ value: "normal", label: "One line" }, { value: "large", label: "Two lines", disabled: !canBeLarge(layout, item) }]} onChange={next => edit({ large: next === "large" || undefined })} /></div>
          <div class="field"><span>Icon</span><div class="icons">
            {#each Object.entries(commands) as [name, command]}<UiButton variant="icon" filled active={(item.icon ?? item.command) === name} label={command.label} title={command.label} onclick={() => edit({ icon: name === item.command ? undefined : name })}><UiIcon path={command.path} size={16} /></UiButton>{/each}
          </div></div>
          <div class="actions"><UiButton disabled={!item.caption && !item.tooltip && !item.icon && !item.look && !item.large} onclick={() => edit({ caption: undefined, tooltip: undefined, icon: undefined, look: undefined, large: undefined })}>Reset button</UiButton><UiButton tone="danger" onclick={() => remove(item.command)}>Remove</UiButton></div>
        {:else}<p class="hint">Select a button in a toolbar to change it.</p>{/if}
      </section>
      <section class="card commands" class:is-remove={drag?.remove} data-command-list>
        <h2>Commands without a button</h2>
        <div class="command-list">
          {#each spare as command (command)}<div role="presentation" class="spare" onpointerdown={event => startDrag(event, command)}><UiButton filled label={`Add ${commands[command]!.label}`} onclick={() => add(command)}><UiIcon path={commands[command]!.path} size={16} /><span>{commands[command]!.label}</span></UiButton></div>{/each}
        </div>
      </section>
      <section class="card">
        <h2>Toolbars</h2>
        <div class="field"><span>Look of all buttons</span><UiSegmentedControl label="Look of all buttons" fillWidth value={layout.look} options={lookOptions} onChange={next => apply({ ...layout, look: next }, "The look of the toolbars is changed.")} /></div>
        {#each toolbarSides as side}
          <div class="side"><UiCheckButton label={sideLabels[side]} checked={layout.shown[side]} onChange={next => apply({ ...layout, shown: { ...layout.shown, [side]: next } }, `${sideLabels[side]} toolbar is ${next ? "shown" : "hidden"}.`)} />
            <UiSegmentedControl label={`Lines of the ${sideLabels[side].toLowerCase()} toolbar`} disabled={!layout.shown[side]} value={String(layout.lines[side])} options={[{ value: "1", label: "1 line" }, { value: "2", label: "2 lines" }]} onChange={next => apply(setLines(layout, side, next === "2" ? 2 : 1), `${sideLabels[side]} toolbar has ${next === "2" ? "2 lines" : "1 line"}.`)} /></div>
        {/each}
      </section>
    </div>
  </div>

  {#if drag}
    <div class="ghost" class:is-invalid={!drag.place && !drag.remove} style:left={`${drag.left + 12}px`} style:top={`${drag.top + 12}px`} aria-hidden="true"><UiIcon path={commands[drag.command]!.path} size={16} /><span>{drag.remove ? "Remove" : drag.swap ? `Swap with ${commands[drag.swap]!.label}` : commands[drag.command]!.label}</span></div>
  {/if}
</div>

<style>
  .toolbar-page { --trial-button: 28px; display: grid; gap: 8px; padding: 12px; border-radius: var(--karatala-radius-popup, 6px); color: var(--karatala-color-text); background: var(--karatala-color-background); font: var(--ui-font-normal)/1.35 var(--ui-font-family); }
  .page-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .preset { width: 170px; }
  .themes { margin-inline-start: auto; }
  .status, .hint { margin: 0; color: var(--karatala-color-muted); }
  .status { min-height: 1.35em; }
  .trial { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 12px; }
  .window { display: flex; flex-direction: column; min-width: 0; min-height: 640px; overflow: hidden; border-radius: var(--karatala-radius-popup, 6px); background: var(--karatala-color-surface); }
  .middle { display: flex; flex: 1; min-height: 0; }
  .desk { position: relative; flex: 1; min-width: 0; overflow: hidden; background: var(--karatala-color-field); }
  .desk > p { position: absolute; inset: auto 0 40%; max-width: 420px; margin: 0 auto; padding-inline: 12px; line-height: 1.6; text-align: center; color: var(--karatala-color-muted); }

  .trial-toolbar { flex: none; padding: 4px; overflow: auto; background: var(--karatala-color-surface); }
  .trial-toolbar.is-float { position: absolute; display: flex; gap: 4px; overflow: visible; border-radius: var(--karatala-radius-popup, 6px); background: var(--karatala-color-popup); box-shadow: var(--ui-popup-shadow); }
  .float-handle { flex: none; width: 10px; border-radius: 3px; background: var(--karatala-color-neutral); cursor: grab; touch-action: none; }
  .float-handle:hover:where(:global([data-ui-hover="true"] *)) { background: var(--karatala-color-neutral-hover); }
  /* Free places keep the size of an icon button, so a gap that the user leaves stays visible. */
  .trial-grid { display: grid; grid-auto-columns: minmax(var(--trial-button), max-content); grid-auto-rows: var(--trial-button); gap: 3px; width: max-content; }
  .trial-cell { min-width: var(--trial-button); border-radius: var(--karatala-radius-control, 5px); background: color-mix(in srgb, var(--karatala-color-accent) 9%, transparent); }
  .trial-cell.is-target { background: color-mix(in srgb, var(--karatala-color-accent) 55%, transparent); }
  .trial-item { position: relative; display: grid; justify-self: start; min-width: 0; }
  .trial-item > :global(.ui-button) { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 5px; width: 100%; min-width: var(--trial-button); height: 100%; min-height: 0; white-space: nowrap; }
  .trial-item.is-large > :global(.ui-button) { flex-direction: column; min-width: calc(2 * var(--trial-button)); }
  .is-editing .trial-item > :global(.ui-button) { cursor: grab; touch-action: none; user-select: none; }
  .trial-item.is-dragged { opacity: .4; }
  .trial-item.is-selected::after, .trial-item.is-swap::after { content: ""; position: absolute; inset: 0; border-radius: var(--karatala-radius-control, 5px); pointer-events: none; outline: 2px solid var(--karatala-color-focus); outline-offset: -2px; }
  .trial-item.is-swap::after { background: color-mix(in srgb, var(--karatala-color-accent) 45%, transparent); }

  .customize { display: grid; align-content: start; gap: 8px; }
  .customize.is-off { opacity: .45; }
  .card { display: grid; align-content: start; gap: 8px; padding: 10px; border-radius: var(--karatala-radius-popup, 6px); background: var(--karatala-color-surface); }
  .card h2 { margin: 0; font-size: var(--ui-font-normal); font-weight: var(--ui-weight-strong); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* The form and the list keep their height, so nothing jumps when the selection changes. */
  .form { height: 366px; }
  .commands { height: 150px; grid-template-rows: auto minmax(0, 1fr); }
  .commands.is-remove { background: color-mix(in srgb, var(--karatala-color-danger) 25%, var(--karatala-color-surface)); }
  .form label, .field { display: grid; gap: 3px; min-width: 0; }
  .form label > span, .field > span { color: var(--karatala-color-muted); font-size: var(--ui-font-small); }
  .icons { display: grid; grid-template-columns: repeat(9, 1fr); gap: 3px; }
  .actions, .side { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .command-list { display: flex; flex-wrap: wrap; align-content: start; gap: 5px; overflow: auto; padding-top: 2px; }
  .spare > :global(.ui-button) { cursor: grab; touch-action: none; user-select: none; }
  .ghost { position: fixed; z-index: 2000; display: flex; align-items: center; gap: 5px; padding: 5px 8px; border-radius: var(--karatala-radius-control, 5px); pointer-events: none; color: var(--karatala-color-on-accent); background: var(--karatala-color-accent); }
  .ghost.is-invalid { color: var(--karatala-color-text); background: var(--karatala-color-neutral); opacity: .7; }
  @media (max-width: 1100px) { .trial { grid-template-columns: minmax(0, 1fr); } }
</style>
