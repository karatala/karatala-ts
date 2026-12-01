import { expect, test } from "bun:test";
import { fitDialogGeometry, logicalDialogWorkarea } from "../src/dialog-layout";

const limits = { minimumWidth: 360, maximumWidth: Infinity, chromeHeight: 70, contentHeight: Infinity, portraitInitial: false };
test("zoomed portrait dialogs cap inherited minimums and keep twelve physical pixels on every edge", () => {
  const area = logicalDialogWorkarea({ left: 0, top: 0, width: 375, height: 814 }, 1.5);
  const fitted = fitDialogGeometry({ x: 100, y: 100, width: 560, height: 680 }, area, { ...limits, portraitInitial: true });
  expect(fitted.width).toBe(234);
  expect(fitted.x * 1.5).toBe(12);
  expect((fitted.x + fitted.width) * 1.5).toBe(363);
  expect((fitted.y + fitted.height) * 1.5).toBeCloseTo(802);
  expect(fitted.height).toBeGreaterThan(limits.chromeHeight);
});

test("visual viewport and fixed containing-block origins use the same logical coordinates", () => {
  const area = logicalDialogWorkarea({ left: 10, top: 80, width: 375, height: 400 }, 1.5, { x: 10, y: 20 });
  const fitted = fitDialogGeometry({ x: -100, y: -100, width: 900, height: 900 }, area, limits);
  expect(fitted.x * 1.5 + 10).toBe(22);
  expect(fitted.y * 1.5 + 20).toBe(92);
  expect((fitted.x + fitted.width) * 1.5 + 10).toBe(373);
  expect((fitted.y + fitted.height) * 1.5 + 20).toBeCloseTo(468);
});

test("saved and resized geometry stays bounded when the keyboard reduces the viewport", () => {
  const area = logicalDialogWorkarea({ left: 0, top: 0, width: 320, height: 350 }, 1.5);
  const fitted = fitDialogGeometry({ x: 900, y: 900, width: 1200, height: 1000 }, area, limits);
  expect(fitted.width * 1.5).toBe(296);
  expect(fitted.height * 1.5).toBe(326);
  expect(fitted.x * 1.5).toBe(12);
  expect(fitted.y * 1.5).toBe(12);
});

test("desktop content limits, custom maximum width and saved positions keep their existing roles", () => {
  const area = logicalDialogWorkarea({ left: 0, top: 0, width: 1200, height: 800 }, 1);
  const fitted = fitDialogGeometry({ x: 40, y: 60, width: 560, height: 680 }, area, { ...limits, maximumWidth: 440, contentHeight: 180 });
  expect(fitted).toEqual({ x: 40, y: 60, width: 440, height: 180 });
});
