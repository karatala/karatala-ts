import { describe, expect, test } from "bun:test";
import { chooseOne, extendStroke, startStroke, toggleOne } from "../src/filter-segments.ts";

const order = ["a", "b", "c", "d", "e"];

describe("filter segments", () => {
  test("a press keeps one kind and a press on the only chosen kind shows all", () => {
    expect(chooseOne([], "b")).toEqual(["b"]);
    expect(chooseOne(["a", "c"], "c")).toEqual(["c"]);
    expect(chooseOne(["c"], "c")).toEqual([]);
  });
  test("ctrl and a press switch one kind", () => {
    expect(toggleOne(["a"], "c")).toEqual(["a", "c"]);
    expect(toggleOne(["a", "c"], "a")).toEqual(["c"]);
  });
  test("a stroke from all visible chooses only the passed kinds", () => {
    const stroke = startStroke<string>([], "b");
    expect(extendStroke(stroke, order, "b")).toBeNull();
    expect(extendStroke(stroke, order, "c")).toEqual(["b", "c"]);
  });
  test("a fast stroke counts the skipped segments", () => {
    const stroke = startStroke<string>(["e"], "a");
    expect(extendStroke(stroke, order, "d")).toEqual(["a", "b", "c", "d", "e"]);
  });
  test("a stroke from a chosen kind removes the passed kinds", () => {
    const stroke = startStroke<string>(["a", "b", "c", "e"], "b");
    expect(stroke.add).toBe(false);
    expect(extendStroke(stroke, order, "c")).toEqual(["a", "e"]);
    // Going back keeps the passed kinds removed.
    expect(extendStroke(stroke, order, "b")).toEqual(["a", "e"]);
  });
  test("removing every kind gives the empty choice, which shows all", () => {
    const stroke = startStroke<string>(["b", "c"], "b");
    expect(extendStroke(stroke, order, "c")).toEqual([]);
  });
});
