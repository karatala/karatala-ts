import { expect, test } from "bun:test";
import { alignPrecisionOverlay, closestPrecisionMark, insidePrecisionCancel, placePrecisionOverlay, positionAtPointer, positionAtRangePress, precisePositionAtPointer, precisionMarkPositions, precisionWindow, rangePointerTrack, snapPosition, timeRulerTicks } from "../src/position-precision";

test("coarse positions use physical bounds, clamp at both ends and retain fractional step origins", () => {
  expect(positionAtPointer(110, 10, 200, 0, 100, 0.1)).toBe(50);
  expect(positionAtPointer(-20, 10, 200, 0, 100, 0.1)).toBe(0);
  expect(positionAtPointer(300, 10, 200, 0, 100, 0.1)).toBe(100);
  expect(positionAtPointer(110, 10, 0, 5, 100, 0.1)).toBe(5);
  expect(snapPosition(0.253, 0.05, 1, 0.1)).toBe(0.25);
});

test("precision windows keep their complete span at the beginning and end", () => {
  expect(precisionWindow(50, 0, 100, 30)).toEqual({ min: 35, max: 65 });
  expect(precisionWindow(2, 0, 100, 30)).toEqual({ min: 0, max: 30 });
  expect(precisionWindow(99, 0, 100, 30)).toEqual({ min: 70, max: 100 });
  expect(precisionWindow(12, 10, 20, 30)).toEqual({ min: 10, max: 20 });
  expect(precisionWindow(50, 0, 100, NaN)).toEqual({ min: 35, max: 65 });
});

test("time ticks align to seconds, minutes and ten-minute intervals", () => {
  const fine = timeRulerTicks({ min: 39.5, max: 69.5 });
  expect(fine).toHaveLength(30);
  expect(fine[0]).toEqual({ position: 0.5 / 30 * 100, major: true });
  expect(timeRulerTicks({ min: 0, max: 43 * 60 })).toHaveLength(44);
  const long = timeRulerTicks({ min: 0, max: 108 * 60 });
  expect(long).toHaveLength(11);
  expect(long[6]).toEqual({ position: 3600 / 6480 * 100, major: true });
  expect(timeRulerTicks({ min: 0, max: 1000 * 3600 }).length).toBeLessThanOrEqual(61);
});

test("visible ruler marks clip intervals, retain labels and limit dense marks", () => {
  const point = { id: "point", time: 52, label: "Bookmark", color: "red" };
  const segment = { id: "segment", time: 30, end: 50, label: "Subtitle", color: "green" };
  const later = { id: "later", time: 65, label: "Chapter", color: "gold" };
  const projected = precisionMarkPositions([segment, point, later], { min: 40, max: 60 }, true);
  expect(projected).toEqual([{ marker: segment, from: 0, to: 50 }, { marker: point, from: 60, to: 60 }]);
  expect(closestPrecisionMark(projected, 52)).toEqual(point);
  const dense = Array.from({ length: 10000 }, (_, index) => ({ id: String(index), time: index, label: "", color: "gold" }));
  expect(precisionMarkPositions(dense, { min: 0, max: 10000 }, false)).toHaveLength(91);
});

test("fine pointer movement is relative to the held value, bounded and stable at zoomed physical widths", () => {
  const range = precisionWindow(50, 0, 100, 30);
  expect(precisePositionAtPointer(110, 110, 50, 200, range, 0, 100, 0.1)).toBe(50);
  expect(precisePositionAtPointer(120, 110, 50, 200, range, 0, 100, 0.1)).toBe(51.5);
  expect(precisePositionAtPointer(125, 110, 50, 300, range, 0, 100, 0.1)).toBe(51.5);
  expect(precisePositionAtPointer(10000, 110, 50, 200, range, 0, 100, 0.1)).toBe(65);
  expect(precisePositionAtPointer(-10000, 110, 50, 200, range, 0, 100, 0.1)).toBe(35);
  expect(precisePositionAtPointer(120, 110, 50, 0, range, 0, 100, 0.1)).toBe(50);
});

test("fine overlays flip above a bottom dock and stay inside a narrow visual viewport", () => {
  const viewport = { left: 8, right: 367, top: 8, bottom: 804 }, size = { width: 351, height: 114 };
  expect(placePrecisionOverlay({ left: 12, right: 363, top: 670, bottom: 706 }, size, viewport, 24, true)).toEqual({ left: 12, top: 532, side: "top" });
  expect(placePrecisionOverlay({ left: 12, right: 363, top: 200, bottom: 236 }, size, viewport, 24, true)).toEqual({ left: 12, top: 260, side: "bottom" });
  expect(placePrecisionOverlay({ left: 0, right: 351, top: 200, bottom: 236 }, size, viewport, 24, false)).toEqual({ left: 8, top: 62, side: "top" });
  expect(placePrecisionOverlay({ left: 12, right: 363, top: 10, bottom: 46 }, size, viewport, 24, false).side).toBe("bottom");
});

test("cancel hit testing uses physical viewport coordinates and excludes empty bounds", () => {
  const region = { left: 30, right: 300, top: 400, bottom: 448 };
  expect(insidePrecisionCancel(30, 400, region)).toBe(true);
  expect(insidePrecisionCancel(300, 448, region)).toBe(true);
  expect(insidePrecisionCancel(150, 425, region)).toBe(true);
  expect(insidePrecisionCancel(29, 425, region)).toBe(false);
  expect(insidePrecisionCancel(150, 449, region)).toBe(false);
  expect(insidePrecisionCancel(0, 0, { left: 0, right: 0, top: 0, bottom: 0 })).toBe(false);
});

test("the overlay aligns its lower ruler over the base slider and stays inside the viewport", () => {
  const viewport = { left: 8, right: 367, top: 8, bottom: 659 };
  const panel = { left: 0, right: 318, top: 0, bottom: 215 };
  const coarse = { left: 18, right: 300, top: 147, bottom: 198 };
  expect(alignPrecisionOverlay({ left: 42, right: 324, top: 542, bottom: 578 }, panel, coarse, viewport)).toEqual({ left: 24, top: 387.5, trackLeft: 18, trackWidth: 282 });
  expect(alignPrecisionOverlay({ left: 1, right: 283, top: 50, bottom: 86 }, panel, coarse, viewport)).toEqual({ left: 8, top: 8, trackLeft: 0, trackWidth: 275 });
  expect(alignPrecisionOverlay({ left: 85, right: 367, top: 640, bottom: 676 }, panel, coarse, viewport)).toEqual({ left: 49, top: 444, trackLeft: 36, trackWidth: 282 });
  expect(alignPrecisionOverlay({ left: 24, right: 305, top: 542, bottom: 578 }, { ...panel, right: 351 }, coarse, viewport)).toEqual({ left: 8, top: 387.5, trackLeft: 16, trackWidth: 281 });
});

test("native thumb travel preserves off-center grabs and reaches non-grid endpoints", () => {
  const range = { min: 0, max: 962.75 }, track = rangePointerTrack(44, 282, 10.5);
  expect(track).toEqual({ left: 54.5, width: 261 });
  const midpoint = track.left + track.width / 2;
  expect(positionAtRangePress(midpoint - 7, track, range, range.max / 2, 0, range.max, 0.1, 10.5)).toBe(range.max / 2);
  expect(positionAtRangePress(track.left, track, range, 500, 0, range.max, 0.1, 10.5)).toBe(0);
  expect(positionAtRangePress(track.left + track.width, track, range, 500, 0, range.max, 0.1, 10.5)).toBe(range.max);
  const fine = { min: 932.75, max: 962.75 };
  expect(precisePositionAtPointer(track.left - 999, track.left, 960.2, track.width, fine, 0, range.max, 0.1)).toBe(fine.min);
});
