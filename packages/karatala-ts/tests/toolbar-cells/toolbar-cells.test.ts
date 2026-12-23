import { expect, test } from "bun:test";
import { groupCellSize, settleToolbarCells } from "../../src/toolbar-cells/index.ts";

const cell = (key: string, line: number, place?: number, along = 1, across = 1) => ({ key, line, place, along, across });
const places = (cells: { key: string; line: number; place: number }[]) => cells.map(({ key, line, place }) => `${key}@${line}:${place}`);

test("items keep their cells and empty cells stay empty", () => {
  expect(places(settleToolbarCells([cell("play", 1, 1, 2, 2), cell("stop", 2, 5)], 2))).toEqual(["play@1:1", "stop@2:5"]);
});

test("a priority item takes its cell and the others go forward along their line", () => {
  const cells = [cell("first", 1, 1), cell("second", 1, 2), cell("moved", 1, 1, 2)];
  expect(places(settleToolbarCells(cells, 1, ["moved"]))).toEqual(["first@1:3", "second@1:4", "moved@1:1"]);
  expect(cells[0]).toEqual(cell("first", 1, 1));
});

test("one line pulls the second line in and limits the item size", () => {
  expect(places(settleToolbarCells([cell("large", 1, 1, 2, 2), cell("low", 2, 1)], 1))).toEqual(["large@1:1", "low@1:3"]);
});

test("an item without a place waits for the items that have one", () => {
  expect(places(settleToolbarCells([cell("new", 1), cell("wide", 1, undefined, 2), cell("fixed", 1, 1)], 2))).toEqual(["new@1:2", "wide@1:3", "fixed@1:1"]);
});

test("an item that passes the limit continues from the first place", () => {
  expect(places(settleToolbarCells([cell("last", 1, 4), cell("over", 1, 4), cell("far", 1, 9)], 1, [], 4))).toEqual(["last@1:4", "over@1:1", "far@1:2"]);
});

test("a group uses the wanted direction only when it fits across the toolbar", () => {
  expect(groupCellSize(2, true, false, Infinity, 2)).toEqual({ columns: 1, rows: 2, stacked: true });
  expect(groupCellSize(3, true, false, Infinity, 2)).toEqual({ columns: 3, rows: 1, stacked: false });
  expect(groupCellSize(2, false, false, 1, Infinity)).toEqual({ columns: 1, rows: 2, stacked: true });
  expect(groupCellSize(2, true, true, Infinity, 2)).toEqual({ columns: 2, rows: 2, stacked: true });
});
