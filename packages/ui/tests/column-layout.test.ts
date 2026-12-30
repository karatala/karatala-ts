import { expect, test } from "bun:test";
import { columnLayout } from "../src/column-layout.ts";

test("columns without a chosen width share the free space, and the others keep their width", () => {
  expect(columnLayout([null, 90, null], [180, 50, 70])).toBe("--table-columns:minmax(180px, 1fr) 90px minmax(70px, 1fr);--table-min-width:340px");
});

test("right-aligned columns: an automatic name takes all free space", () => {
  expect(columnLayout([null, 80, null], [120], true)).toBe("--table-columns:minmax(var(--table-name-minimum,120px),1fr) 0px min(80px,var(--table-column-1-max,80px)) fit-content(var(--table-column-2-max,2000px));--table-min-width:200px");
});

test("right-aligned columns: a chosen name width leaves the free space before the other columns", () => {
  expect(columnLayout([300, 80], [120], true)).toBe("--table-columns:minmax(var(--table-name-minimum,120px),300px) minmax(0,1fr) min(80px,var(--table-column-1-max,80px));--table-min-width:200px");
});
