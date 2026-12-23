/** An item in the cells of a toolbar. line and place start at 1: line is the row across the toolbar, place is the position along it. along and across are the item size in cells. An item without a place takes the first free one of its line. */
export type ToolbarCell = { key: string; line: number; place?: number; along: number; across: number };
export type SettledToolbarCell<Cell extends ToolbarCell> = Cell & { place: number };

function cellKeys(cell: SettledToolbarCell<ToolbarCell>) {
  const keys: string[] = [];
  for (let line = cell.line; line < cell.line + cell.across; line++) for (let place = cell.place; place < cell.place + cell.along; place++) keys.push(`${line}:${place}`);
  return keys;
}

/**
 * Gives every item a free place. Items keep the requested place when it is free, priority items take their places first, and an item without a free place goes forward along its line.
 * Empty cells stay empty. The result has the order of the input. limit is the last place of a line: an item that would pass it continues from the first place, so a line must have room for all its items.
 */
export function settleToolbarCells<Cell extends ToolbarCell>(cells: readonly Cell[], lines: number, priority: readonly string[] = [], limit = Infinity): SettledToolbarCell<Cell>[] {
  const used = new Set<string>();
  const settled = cells.map((cell): SettledToolbarCell<Cell> => {
    const across = Math.min(cell.across, lines);
    return { ...cell, across, line: Math.max(1, Math.min(cell.line, lines - across + 1)), place: Math.max(1, cell.place ?? 1) };
  });
  const requested = new Set(cells.filter(cell => cell.place !== undefined).map(cell => cell.key));
  const blocked = (cell: SettledToolbarCell<Cell>) => cell.place + cell.along - 1 > limit || cellKeys(cell).some(key => used.has(key));
  const take = (cell: SettledToolbarCell<Cell>) => { for (const key of cellKeys(cell)) used.add(key); };
  const first = priority.flatMap(key => settled.filter(cell => cell.key === key));
  const waiting: SettledToolbarCell<Cell>[] = [];
  for (const cell of [...first, ...settled.filter(cell => !first.includes(cell))]) if (!requested.has(cell.key) || blocked(cell)) waiting.push(cell); else take(cell);
  for (const cell of waiting) {
    while (blocked(cell)) cell.place = cell.place + cell.along > limit ? 1 : cell.place + 1;
    take(cell);
  }
  return settled;
}

/** The size of a joined group of buttons in cells. A group that does not fit across the toolbar in the wanted direction uses the other one. */
export function groupCellSize(count: number, stacked: boolean, large: boolean, maximumColumns: number, maximumRows: number) {
  const unit = large ? 2 : 1;
  const row = [count * unit, count].filter(columns => columns <= maximumColumns).map(columns => ({ columns, rows: Math.min(unit, maximumRows), stacked: false }))[0];
  const stack = [count * unit, count].filter(rows => rows <= maximumRows).map(rows => ({ columns: Math.min(unit, maximumColumns), rows, stacked: true }))[0];
  return (stacked ? stack ?? row : row ?? stack) ?? { columns: maximumColumns, rows: maximumRows, stacked };
}
