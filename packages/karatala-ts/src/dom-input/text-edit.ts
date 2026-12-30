import { isEditableTextTarget } from "./context-menu.ts";

export type TextEditAction = "cut" | "copy" | "paste" | "select-all";

/** The text field and its selection when the menu opened. Focus moves into the menu, so the selection is kept here. */
export interface TextEditTarget { element: HTMLElement; start: number | null; end: number | null; range: Range | null }

type TextField = HTMLInputElement | HTMLTextAreaElement;
const isTextField = (element: HTMLElement): element is TextField => element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;

/** Returns the text target of a context menu event, or null outside text. Read-only fields and plain page text allow Copy and Select all. */
export function textEditTarget(target: EventTarget | null): TextEditTarget | null {
  if (!(target instanceof HTMLElement)) return null;
  const element = target.closest<HTMLElement>("input, textarea, [contenteditable]:not([contenteditable='false'])") ?? target;
  const readOnlyText = element instanceof HTMLTextAreaElement || element instanceof HTMLInputElement && ["text", "search", "url", "email", "tel", "password", ""].includes(element.type);
  if (!isEditableTextTarget(element) && !readOnlyText) return null;
  if (isTextField(element)) {
    try { return { element, start: element.selectionStart, end: element.selectionEnd, range: null }; }
    catch { return null; } // Types such as number have no text selection.
  }
  const selection = element.ownerDocument.getSelection();
  const range = selection && selection.rangeCount && element.contains(selection.getRangeAt(0).commonAncestorContainer) ? selection.getRangeAt(0).cloneRange() : null;
  return { element, start: null, end: null, range };
}

function selectedText(target: TextEditTarget): string {
  // A number field does not tell its selection, so Copy takes the whole value.
  if (isTextField(target.element)) return target.start === null || target.end === null ? target.element.value : target.element.value.slice(target.start, target.end);
  return target.range?.toString() ?? "";
}

/** Which actions are available. Password fields never cut or copy; read-only fields never change. */
export function textEditActions(target: TextEditTarget): Record<TextEditAction, boolean> {
  const element = target.element;
  const writable = isTextField(element) ? !element.readOnly && !element.disabled : element.isContentEditable;
  const secret = element instanceof HTMLInputElement && element.type === "password";
  const selected = selectedText(target).length > 0;
  const known = !isTextField(element) || target.start !== null;
  return { cut: writable && selected && known && !secret, copy: selected && !secret, paste: writable, "select-all": true };
}

function restore(target: TextEditTarget): void {
  target.element.focus({ preventScroll: true });
  if (isTextField(target.element)) { if (target.start !== null && target.end !== null) target.element.setSelectionRange(target.start, target.end); return; }
  if (!target.range) return;
  const selection = target.element.ownerDocument.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(target.range);
}

/** Inserts text as typing does, so the field keeps its undo history and input events. */
function insert(target: TextEditTarget, text: string): void {
  const ownerDocument = target.element.ownerDocument;
  // The clipboard can answer late. Text must not go to another field that the person selected in the meantime.
  if (ownerDocument.activeElement !== target.element) return;
  if (ownerDocument.execCommand?.("insertText", false, text)) return;
  if (isTextField(target.element)) {
    target.element.setRangeText(text, target.element.selectionStart ?? 0, target.element.selectionEnd ?? 0, "end");
    target.element.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromPaste", data: text }));
  }
}

/** Runs one action on the saved target. Uses the asynchronous clipboard; a refused clipboard rejects with a message for the person. */
export async function runTextEdit(target: TextEditTarget, action: TextEditAction, clipboard: Pick<Clipboard, "readText" | "writeText"> | undefined = globalThis.navigator?.clipboard): Promise<void> {
  if (!textEditActions(target)[action]) return;
  restore(target);
  if (action === "select-all") {
    if (isTextField(target.element)) target.element.select();
    else target.element.ownerDocument.getSelection()?.selectAllChildren(target.element);
    return;
  }
  const denied = "The clipboard is not available. Use Ctrl+C, Ctrl+X or Ctrl+V in the field instead.";
  if (!clipboard) throw new Error(denied);
  try {
    if (action === "paste") { insert(target, await clipboard.readText()); return; }
    await clipboard.writeText(selectedText(target));
  } catch (error) { throw new Error(denied, { cause: error }); }
  if (action === "cut") insert(target, "");
}
