import { afterAll, beforeAll, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { runTextEdit, textEditActions, textEditTarget } from "../../src/dom-input/text-edit";

const ownerWindow = new Window();
const names = ["HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "InputEvent"] as const;
const saved = names.map(name => (globalThis as Record<string, unknown>)[name]);
beforeAll(() => { for (const name of names) (globalThis as Record<string, unknown>)[name] = (ownerWindow as unknown as Record<string, unknown>)[name]; });
afterAll(() => { names.forEach((name, idx) => { (globalThis as Record<string, unknown>)[name] = saved[idx]; }); });

function field(type = "text", value = "hello world") {
  const input = ownerWindow.document.createElement("input");
  input.type = type;
  input.value = value;
  ownerWindow.document.body.append(input);
  if (type !== "checkbox") input.setSelectionRange(0, 5);
  return input as unknown as HTMLInputElement;
}

function clipboard(initial = "") {
  const state = { text: initial };
  return { state, api: { readText: async () => state.text, writeText: async (text: string) => { state.text = text; } } };
}

test("finds text targets and keeps their selection", () => {
  const input = field();
  const target = textEditTarget(input)!;
  expect(target.start).toBe(0);
  expect(target.end).toBe(5);
  expect(textEditActions(target)).toEqual({ cut: true, copy: true, paste: true, "select-all": true });
  expect(textEditTarget(ownerWindow.document.createElement("button") as unknown as HTMLElement)).toBeNull();
  expect(textEditTarget(field("checkbox"))).toBeNull();
});

test("password and read-only fields limit the actions", () => {
  expect(textEditActions(textEditTarget(field("password"))!)).toEqual({ cut: false, copy: false, paste: true, "select-all": true });
  const readOnly = field();
  readOnly.readOnly = true;
  expect(textEditActions(textEditTarget(readOnly)!)).toEqual({ cut: false, copy: true, paste: false, "select-all": true });
});

test("copy, cut, paste and select all", async () => {
  const board = clipboard();
  const input = field();
  await runTextEdit(textEditTarget(input)!, "copy", board.api);
  expect(board.state.text).toBe("hello");
  await runTextEdit(textEditTarget(input)!, "cut", board.api);
  expect(input.value).toBe(" world");
  input.setSelectionRange(6, 6);
  await runTextEdit(textEditTarget(input)!, "paste", board.api);
  expect(input.value).toBe(" worldhello");
  await runTextEdit(textEditTarget(input)!, "select-all", board.api);
  expect([input.selectionStart, input.selectionEnd]).toEqual([0, 11]);
});

test("a number field copies its whole value and is never cut", async () => {
  const board = clipboard();
  const input = field();
  input.value = "42";
  const target = { element: input, start: null, end: null, range: null };
  expect(textEditActions(target)).toEqual({ cut: false, copy: true, paste: true, "select-all": true });
  await runTextEdit(target, "copy", board.api);
  expect(board.state.text).toBe("42");
});

test("a late clipboard answer does not reach another field", async () => {
  const first = field();
  const second = field("text", "other");
  await runTextEdit(textEditTarget(first)!, "paste", { readText: async () => { second.focus(); return "late"; }, writeText: async () => undefined });
  expect([first.value, second.value]).toEqual(["hello world", "other"]);
});

test("a refused clipboard gives a message for the person", async () => {
  const input = field();
  const refused = { readText: async () => { throw new Error("NotAllowedError"); }, writeText: async () => { throw new Error("NotAllowedError"); } };
  await expect(runTextEdit(textEditTarget(input)!, "paste", refused)).rejects.toThrow("Use Ctrl+C, Ctrl+X or Ctrl+V");
  expect(input.value).toBe("hello world");
});
