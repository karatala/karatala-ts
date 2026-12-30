import { describe, expect, test } from "bun:test";
import { keepInside, placeBeside, placeSubmenu, visibleEdges } from "../src/popup-position.ts";

const edges = { left: 10, top: 10, right: 790, bottom: 590 };
const size = { width: 200, height: 100 };
const box = (left: number, top: number, width = 40, height = 20) => ({ left, top, right: left + width, bottom: top + height });

describe("visible edges", () => {
  test("use the whole window without a visual viewport", () => {
    expect(visibleEdges(4, { innerWidth: 800, innerHeight: 600, visualViewport: null } as Window)).toEqual({ left: 4, top: 4, right: 796, bottom: 596 });
  });
  test("start under the status bar that the application gives in --ui-safe-top, and keep the bottom edge", () => {
    const probe = { style: {}, getBoundingClientRect: () => ({ height: 42 }), remove() {} };
    const ownerDocument = { body: { append() {} }, documentElement: {}, createElement: () => probe, defaultView: { getComputedStyle: () => ({ getPropertyValue: () => "28px" }) } };
    expect(visibleEdges(8, { innerWidth: 393, innerHeight: 800, visualViewport: null, document: ownerDocument } as unknown as Window)).toEqual({ left: 8, top: 50, right: 385, bottom: 792 });
  });
  test("follow the visual viewport, for example above a screen keyboard", () => {
    expect(visibleEdges(10, { innerWidth: 800, innerHeight: 600, visualViewport: { offsetLeft: 20, offsetTop: 30, width: 400, height: 300 } } as Window)).toEqual({ left: 30, top: 40, right: 410, bottom: 320 });
  });
});

describe("keep inside", () => {
  test("moves a popup back from each edge", () => {
    expect(keepInside({ left: 700, top: 550 }, size, edges)).toEqual({ left: 590, top: 490 });
    expect(keepInside({ left: -50, top: -50 }, size, edges)).toEqual({ left: 10, top: 10 });
  });
  test("a popup larger than the space keeps its start visible", () => {
    expect(keepInside({ left: 100, top: 100 }, { width: 2000, height: 2000 }, edges)).toEqual({ left: 10, top: 10 });
  });
});

describe("place beside an anchor", () => {
  test("opens on the asked side with a gap", () => {
    expect(placeBeside(box(300, 200), size, edges, { gap: 5 })).toEqual({ left: 300, top: 225 });
    expect(placeBeside(box(300, 200), size, edges, { side: "top", gap: 5 })).toEqual({ left: 300, top: 95 });
    expect(placeBeside(box(300, 200), size, edges, { side: "right", gap: 5 })).toEqual({ left: 345, top: 200 });
    expect(placeBeside(box(300, 200), size, edges, { side: "left", gap: 5 })).toEqual({ left: 95, top: 200 });
  });
  test("aligns with the anchor", () => {
    expect(placeBeside(box(300, 200), size, edges, { align: "end" }).left).toBe(140);
    expect(placeBeside(box(300, 200), size, edges, { align: "center" }).left).toBe(220);
    expect(placeBeside(box(300, 200), size, edges, { side: "right", align: "end" }).top).toBe(120);
  });
  test("goes to the other side when its own side is too small", () => {
    expect(placeBeside(box(300, 540), size, edges, { gap: 5 }).top).toBe(435);
    expect(placeBeside(box(300, 40), size, edges, { side: "top", gap: 5 }).top).toBe(65);
    expect(placeBeside(box(700, 200), size, edges, { side: "right", gap: 5 }).left).toBe(495);
  });
  test("an exact fit stays on its own side, one pixel less does not", () => {
    expect(placeBeside(box(300, 465), size, edges, { gap: 5 }).top).toBe(490);
    expect(placeBeside(box(300, 466), size, edges, { gap: 5 }).top).toBe(361);
  });
  test("without room on both sides it takes the larger side and stays inside", () => {
    const tall = { width: 200, height: 500 };
    expect(placeBeside(box(300, 200), tall, edges).top).toBe(90);
    expect(placeBeside(box(300, 400), tall, edges).top).toBe(10);
  });
  test("a point works as an anchor", () => {
    expect(placeBeside({ left: 780, right: 780, top: 100, bottom: 100 }, size, edges)).toEqual({ left: 590, top: 100 });
  });
});

describe("place a submenu", () => {
  test("opens to the right, one pixel over the menu", () => {
    expect(placeSubmenu(box(100, 100, 200, 300), box(100, 150, 200, 26), size, edges)).toEqual({ left: 299, top: 146, overlaps: false });
  });
  test("opens to the left near the right edge", () => {
    expect(placeSubmenu(box(550, 100, 200, 300), box(550, 150, 200, 26), size, edges)).toEqual({ left: 351, top: 146, overlaps: false });
  });
  test("moves up near the lower edge", () => {
    expect(placeSubmenu(box(100, 280, 200, 300), box(100, 560, 200, 26), size, edges).top).toBe(490);
  });
  test("covers the menu when no side has room", () => {
    const narrow = { left: 4, top: 4, right: 316, bottom: 596 };
    expect(placeSubmenu(box(50, 100, 200, 300), box(50, 150, 200, 26), size, narrow)).toEqual({ left: 116, top: 146, overlaps: true });
  });
});
