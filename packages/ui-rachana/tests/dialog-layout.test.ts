import { expect, test } from "bun:test";
import { fieldTopGeometry, fitDialogGeometry, logicalDialogWorkarea, wantedDialogGeometry } from "../src/dialog-layout";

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

test("a window returns to its size and place after the keyboard closes", () => {
  const open = logicalDialogWorkarea({ left: 0, top: 0, width: 768, height: 1024 }, 1.5), keyboard = logicalDialogWorkarea({ left: 0, top: 0, width: 768, height: 420 }, 1.5), first = { x: 60, y: 200, width: 400, height: 330 };
  let wanted = first, fitted = first, previous = 330;
  const resize = (area: typeof open, content: number) => { wanted = wantedDialogGeometry(wanted, previous, content); previous = content; fitted = fitDialogGeometry(wanted, area, { ...limits, contentHeight: content }); };
  // Each change of the window calls the calculation again, so it runs more than one time for each viewport.
  for (let round = 0; round < 3; round++) resize(keyboard, 330);
  expect(fitted.height * 1.5).toBe(396);
  for (let round = 0; round < 3; round++) resize(open, 330);
  expect(fitted).toEqual(first);
  // Content that grows above the keyboard is complete after the keyboard closes.
  resize(keyboard, 400); resize(open, 400);
  expect(fitted.height).toBe(400);
  resize(open, 250);
  expect(fitted.height).toBe(250);
});

test("a height that the person chose stays when the content changes", () => {
  const chosen = { x: 40, y: 60, width: 400, height: 200 };
  expect(wantedDialogGeometry(chosen, 330, 500)).toEqual(chosen);
  expect(wantedDialogGeometry(chosen, Infinity, 180).height).toBe(180);
  expect(wantedDialogGeometry(chosen, Infinity, Infinity)).toEqual(chosen);
});

test("a window with portraitHeight stays as tall as its content up to that part of a narrow portrait screen", () => {
  const area = logicalDialogWorkarea({ left: 0, top: 0, width: 360, height: 800 }, 1.5);
  const half = fitDialogGeometry({ x: 0, y: 0, width: 300, height: 400 }, area, { ...limits, contentHeight: 2000, portraitInitial: true });
  expect(half.y).toBeCloseTo(area.height / 2);
  const cap = area.height * 0.85 - area.inset;
  const tall = fitDialogGeometry({ x: 0, y: 0, width: 300, height: 2000 }, area, { ...limits, contentHeight: 2000, portraitInitial: true, portraitHeight: 0.85 });
  expect(tall.height).toBeCloseTo(cap);
  expect(tall.y + tall.height).toBeCloseTo(area.height - area.inset);
  expect(tall.y).toBeGreaterThan(area.inset * 2);
  const short = fitDialogGeometry({ x: 0, y: 0, width: 300, height: 2000 }, area, { ...limits, contentHeight: 180, portraitInitial: true, portraitHeight: 0.85 });
  expect(short.height).toBe(180);
  expect(short.y).toBeCloseTo(tall.y);
  const docked = fitDialogGeometry({ x: 0, y: tall.y, width: 300, height: 2000 }, area, { ...limits, contentHeight: 180, portraitInitial: false, portraitHeight: 0.85, portraitBottom: true });
  expect(docked.y + docked.height).toBeCloseTo(area.height - area.inset);
  expect(docked.height).toBe(180);
  // After the first place the saved or chosen geometry wins, but the cap stays.
  const later = fitDialogGeometry({ x: 0, y: 10, width: 300, height: 150 }, area, { ...limits, contentHeight: 2000, portraitInitial: false, portraitHeight: 0.85 });
  expect(later).toMatchObject({ y: 10, height: 150 });
});

test("a window with a text field stands at the top under the safe area, in the full width, and above the keyboard", () => {
  const area = logicalDialogWorkarea({ left: 0, top: 0, width: 375, height: 812 }, 1);
  // A short window takes the height of its content under a 24 px safe area.
  expect(fieldTopGeometry(area, 24, 200)).toEqual({ x: 12, y: 36, width: 351, height: 200 });
  // With the keyboard the visible part is smaller: the window is not higher than the room above it.
  const keyboard = logicalDialogWorkarea({ left: 0, top: 0, width: 375, height: 420 }, 1);
  expect(fieldTopGeometry(keyboard, 24, 900).height).toBe(420 - 12 - 36);
  // At 150 percent the gutters stay twelve physical pixels.
  expect(fieldTopGeometry(logicalDialogWorkarea({ left: 0, top: 0, width: 375, height: 812 }, 1.5), 0, 100)).toEqual({ x: 8, y: 8, width: 234, height: 100 });
});
