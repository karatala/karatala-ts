import { expect, test } from "bun:test";
import { builtInLayouts, changeItem, dropItem, itemAt, neighborPlace, removeItem, setLines, toolbarCells, toolbarSides, type ToolbarTrialLayout } from "../../demo/src/toolbar-trial.ts";

const ribbon = builtInLayouts["Two-line ribbon"]!;
const placeOf = (layout: ToolbarTrialLayout, command: string) => layout.items.find(item => item.command === command)?.place;
/** No cell has two buttons and no button is outside its toolbar. */
function expectValid(layout: ToolbarTrialLayout) {
  for (const item of layout.items) {
    expect(item.place.cell).toBeLessThan(toolbarCells[item.place.side]);
    expect(item.place.line).toBeLessThan(layout.lines[item.place.side]);
    for (const line of layout.lines[item.place.side] === 2 && item.large ? [0, 1] : [item.place.line]) expect(itemAt(layout, { ...item.place, line }, item.command)).toBeUndefined();
  }
}

test("built-in toolbar sets are valid", () => { for (const layout of Object.values(builtInLayouts)) expectValid(layout); });

test("a drop on a free cell moves the button and keeps the others", () => {
  const next = dropItem(ribbon, "back", { side: "top", line: 0, cell: 15 })!;
  expect(placeOf(next, "back")).toEqual({ side: "top", line: 0, cell: 15 });
  expect(placeOf(next, "forward")).toEqual(placeOf(ribbon, "forward"));
  expectValid(next);
});

test("a drop on another button swaps the two", () => {
  const next = dropItem(ribbon, "back", placeOf(ribbon, "settings")!)!;
  expect(placeOf(next, "back")).toEqual(placeOf(ribbon, "settings"));
  expect(placeOf(next, "settings")).toEqual(placeOf(ribbon, "back"));
  expectValid(next);
});

test("a large button that no longer fits becomes normal", () => {
  const next = dropItem(ribbon, "copy", placeOf(ribbon, "back")!)!;
  expect(next.items.find(item => item.command === "copy")!.large).toBeUndefined();
  expectValid(next);
});

test("a new button takes the cell and the old one goes to a free cell", () => {
  const next = dropItem(ribbon, "play", placeOf(ribbon, "back")!)!;
  expect(placeOf(next, "play")).toEqual(placeOf(ribbon, "back"));
  expect(placeOf(next, "back")).not.toEqual(placeOf(ribbon, "back"));
  expect(next.items).toHaveLength(ribbon.items.length + 1);
  expectValid(next);
});

test("one line keeps all buttons or is refused", () => {
  const next = setLines(ribbon, "top", 1)!;
  expect(next.items).toHaveLength(ribbon.items.length);
  expectValid(next);
  const full = { ...ribbon, items: Array.from({ length: 19 }, (_, idx) => ({ command: `command-${idx}`, place: { side: "top" as const, line: idx < 18 ? 0 : 1, cell: idx % 18 } })) };
  expect(setLines(full, "top", 1)).toBeNull();
});

test("the arrow keys stop at the edge", () => {
  const item = changeItem(ribbon, "back", {}).items.find(current => current.command === "back")!;
  expect(neighborPlace(ribbon, item, "ArrowUp")).toBeNull();
  expect(neighborPlace(ribbon, item, "ArrowDown")).toEqual({ side: "top", line: 1, cell: item.place.cell });
});

test("random drops never lose a button or put two in one cell", () => {
  let seed = 7;
  const random = (count: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * count); };
  let layout: ToolbarTrialLayout = { ...ribbon, lines: { ...ribbon.lines, left: 2, bottom: 2 } };
  const commands = layout.items.map(item => item.command);
  for (let idx = 0; idx < 3000; idx++) {
    const command = commands[random(commands.length)]!;
    const side = toolbarSides[random(toolbarSides.length)]!;
    if (random(5) === 0) layout = changeItem(layout, command, { large: true });
    layout = dropItem(layout, command, { side, line: random(layout.lines[side]), cell: random(toolbarCells[side]) })!;
    if (random(40) === 0) layout = setLines(layout, side, random(2) ? 2 : 1) ?? layout;
    expect(layout.items).toHaveLength(commands.length);
    expectValid(layout);
  }
  expect(removeItem(layout, "back").items).toHaveLength(commands.length - 1);
});
