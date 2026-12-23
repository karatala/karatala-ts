// Layout rules of the /toolbar-editor trial, without UI. Each toolbar is a grid of 1 or 2 lines. A button stands in one cell and free cells keep their place, so the user makes gaps and groups by leaving cells free.
export type ToolbarSide = "top" | "left" | "right" | "bottom" | "float";
export type ToolbarLook = "icons" | "text" | "both";
export type ToolbarPlace = { side: ToolbarSide; line: number; cell: number };
export type ToolbarTrialItem = { command: string; place: ToolbarPlace; caption?: string; tooltip?: string; icon?: string; look?: ToolbarLook; large?: boolean };
export type ToolbarTrialLayout = { look: ToolbarLook; lines: Record<ToolbarSide, 1 | 2>; shown: Record<ToolbarSide, boolean>; float: { left: number; top: number }; items: ToolbarTrialItem[] };

export const toolbarSides: readonly ToolbarSide[] = ["top", "left", "right", "bottom", "float"];
export const toolbarCells: Readonly<Record<ToolbarSide, number>> = { top: 18, bottom: 18, left: 9, right: 9, float: 6 };
export const isVerticalSide = (side: ToolbarSide) => side === "left" || side === "right";

/** A large button covers both lines. In a toolbar with one line it has the normal size. */
export function coversLine(layout: ToolbarTrialLayout, item: ToolbarTrialItem, line: number) { return item.place.line === line || !!item.large && layout.lines[item.place.side] === 2; }

export function itemAt(layout: ToolbarTrialLayout, place: ToolbarPlace, except?: string) {
  return layout.items.find(item => item.command !== except && item.place.side === place.side && item.place.cell === place.cell && coversLine(layout, item, place.line));
}

/** The nearest free cell of the same toolbar: first forward from the place, then from its start. */
export function freePlace(layout: ToolbarTrialLayout, from: ToolbarPlace): ToolbarPlace | null {
  const count = toolbarCells[from.side];
  const lines = layout.lines[from.side] === 2 ? [from.line, 1 - from.line] : [0];
  for (const line of lines) for (let idx = 0; idx < count; idx++) {
    const place = { side: from.side, line, cell: (from.cell + idx) % count };
    if (!itemAt(layout, place)) return place;
  }
  return null;
}

/** A large button keeps its size only when both lines of its cell are free. It then starts at the first line. */
function settle(layout: ToolbarTrialLayout, commands: readonly string[]): ToolbarTrialLayout {
  let next = layout;
  for (const command of commands) {
    const item = next.items.find(current => current.command === command);
    if (!item?.large || next.lines[item.place.side] === 1) continue;
    const blocked = [0, 1].some(line => itemAt(next, { ...item.place, line }, command));
    next = replaceItem(next, blocked ? { ...item, large: undefined } : { ...item, place: { ...item.place, line: 0 } });
  }
  return next;
}

function replaceItem(layout: ToolbarTrialLayout, item: ToolbarTrialItem): ToolbarTrialLayout { return { ...layout, items: layout.items.map(current => current.command === item.command ? item : current) }; }

/** Puts a button in a cell. A button that is already in a toolbar changes places with the button there. A new button takes the cell, and the button there goes to the nearest free cell. Returns null when the toolbar has no free cell. */
export function dropItem(layout: ToolbarTrialLayout, command: string, place: ToolbarPlace): ToolbarTrialLayout | null {
  const moved = layout.items.find(item => item.command === command);
  const other = itemAt(layout, place, command);
  if (moved) {
    const target = other ? other.place : place;
    const items = layout.items.map(item => item === moved ? { ...item, place: target } : item === other ? { ...item, place: moved.place } : item);
    return settle({ ...layout, items }, other ? [command, other.command] : [command]);
  }
  if (!other) return { ...layout, items: [...layout.items, { command, place }] };
  const free = freePlace(layout, place);
  if (!free) return null;
  return { ...layout, items: [...layout.items.map(item => item === other ? { ...item, place: free, large: undefined } : item), { command, place }] };
}

export function removeItem(layout: ToolbarTrialLayout, command: string): ToolbarTrialLayout { return { ...layout, items: layout.items.filter(item => item.command !== command) }; }

export function changeItem(layout: ToolbarTrialLayout, command: string, change: Partial<Omit<ToolbarTrialItem, "command" | "place">>): ToolbarTrialLayout {
  const item = layout.items.find(current => current.command === command);
  return item ? settle(replaceItem(layout, { ...item, ...change }), [command]) : layout;
}

/** True when the button can take both lines of its cell. */
export function canBeLarge(layout: ToolbarTrialLayout, item: ToolbarTrialItem) { return layout.lines[item.place.side] === 2 && ![0, 1].some(line => itemAt(layout, { ...item.place, line }, item.command)); }

/** Changes the number of lines. Buttons of a removed line go to free cells of the first line. Returns null when they do not fit. */
export function setLines(layout: ToolbarTrialLayout, side: ToolbarSide, lines: 1 | 2): ToolbarTrialLayout | null {
  const displaced = lines === 1 ? layout.items.filter(item => item.place.side === side && item.place.line === 1) : [];
  let next: ToolbarTrialLayout = { ...layout, lines: { ...layout.lines, [side]: lines }, items: layout.items.filter(item => !displaced.includes(item)) };
  for (const item of displaced) {
    const place = freePlace(next, { ...item.place, line: 0 });
    if (!place) return null;
    next = { ...next, items: [...next.items, { ...item, place }] };
  }
  return settle(next, next.items.filter(item => item.place.side === side).map(item => item.command));
}

/** The cell beside the button in the direction of an arrow key, or null at the edge of the toolbar. */
export function neighborPlace(layout: ToolbarTrialLayout, item: ToolbarTrialItem, key: string): ToolbarPlace | null {
  const { side, line, cell } = item.place;
  const vertical = isVerticalSide(side);
  const along = key === (vertical ? "ArrowDown" : "ArrowRight") ? 1 : key === (vertical ? "ArrowUp" : "ArrowLeft") ? -1 : 0;
  const across = key === (vertical ? "ArrowRight" : "ArrowDown") ? 1 : key === (vertical ? "ArrowLeft" : "ArrowUp") ? -1 : 0;
  const next = { side, line: line + across, cell: cell + along };
  return (along || across) && next.cell >= 0 && next.cell < toolbarCells[side] && next.line >= 0 && next.line < layout.lines[side] ? next : null;
}

type Row = readonly (string | null)[];
function rowItems(side: ToolbarSide, rows: readonly Row[]): ToolbarTrialItem[] { return rows.flatMap((row, line) => row.flatMap((command, cell) => command ? [{ command, place: { side, line, cell } }] : [])); }
function trialLayout(look: ToolbarLook, rows: Partial<Record<ToolbarSide, readonly Row[]>>, change: Record<string, Partial<ToolbarTrialItem>> = {}): ToolbarTrialLayout {
  const record = <Value>(read: (side: ToolbarSide) => Value) => Object.fromEntries(toolbarSides.map(side => [side, read(side)])) as Record<ToolbarSide, Value>;
  return { look, lines: record(side => rows[side]?.length === 2 ? 2 : 1), shown: record(side => !!rows[side]), float: { left: 150, top: 60 }, items: toolbarSides.flatMap(side => rowItems(side, rows[side] ?? [])).map(item => ({ ...item, ...change[item.command] })) };
}

export const builtInLayouts: Readonly<Record<string, ToolbarTrialLayout>> = {
  "Two-line ribbon": trialLayout("icons", { top: [["copy", null, "back", "forward", null, "move", "rename", null, "list", "thumbnails", null, "search"], [null, null, "up", "favorite", null, "folder", "trash", null, "panels", null, null, "settings"]] }, { copy: { large: true, look: "both" }, search: { look: "both" } }),
  "Rows on all sides": trialLayout("icons", { top: [["back", "forward", null, "search", null, null, "settings"]], left: [["copy", "move", "rename", null, "folder", "trash"]], bottom: [["stop", "play", "record", null, "favorite"]], float: [["list", "thumbnails", "panels"]] }),
  "Text buttons": trialLayout("text", { top: [["back", "forward", null, "copy", "move", "rename", null, "search"]] }),
};
