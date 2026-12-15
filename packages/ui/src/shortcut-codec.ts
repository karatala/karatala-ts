export interface KeyboardShortcut {
  code?: string;
  alt?: boolean;
  ctrl?: boolean;
  key: string;
  meta?: boolean;
  shift?: boolean;
}
interface ShortcutEvent {
  code?: string;
  altKey: boolean;
  ctrlKey: boolean;
  key: string;
  metaKey: boolean;
  shiftKey: boolean;
}
export type ShortcutCommandId = string;
export type ShortcutBindings = Record<string, KeyboardShortcut[]>;
const physicalSymbols: Record<string, string> = { Space: " ", Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Backslash: "\\", Semicolon: ";", Quote: "'", Backquote: "`", Comma: ",", Period: ".", Slash: "/" };
export function keyFromCode(code: string): string { return /^Key[A-Z]$/.test(code) ? code.slice(3).toLowerCase() : /^Digit[0-9]$/.test(code) ? code.slice(5) : physicalSymbols[code] ?? code; }
export function codeFromKey(key: string): string { return /^[a-z]$/i.test(key) ? "Key" + key.toUpperCase() : /^[0-9]$/.test(key) ? "Digit" + key : Object.keys(physicalSymbols).find(code => physicalSymbols[code] === key) ?? key; }
export function shortcutFromEvent(event: ShortcutEvent): KeyboardShortcut | null {
  if (!event.code || event.code === "Unidentified" || /^(Alt|Control|Meta|Shift)(Left|Right)$/.test(event.code)) {
    return null;
  }
  const code = event.code;
  return { ...(event.altKey ? { alt: true } : {}), ...(event.ctrlKey ? { ctrl: true } : {}), ...(code ? { code } : {}), key: keyFromCode(code), ...(event.metaKey ? { meta: true } : {}), ...(event.shiftKey ? { shift: true } : {}) };
}

export function shortcutSignature(shortcut: KeyboardShortcut): string {
  return `${shortcut.ctrl ? "1" : "0"}${shortcut.alt ? "1" : "0"}${shortcut.shift ? "1" : "0"}${shortcut.meta ? "1" : "0"}:${shortcut.code ?? codeFromKey(shortcut.key)}`;
}

export function formatShortcut(shortcut: KeyboardShortcut): string {
  const keyLabels: Record<string, string> = { " ": "Space", ArrowDown: "Down", ArrowLeft: "Left", ArrowRight: "Right", ArrowUp: "Up" };
  const parts: string[] = [];
  if (shortcut.ctrl) {
    parts.push("Ctrl");
  }
  if (shortcut.alt) {
    parts.push("Alt");
  }
  if (shortcut.shift) {
    parts.push("Shift");
  }
  if (shortcut.meta) {
    parts.push("Meta");
  }
  parts.push(keyLabels[keyFromCode(shortcut.code ?? codeFromKey(shortcut.key))] ?? keyFromCode(shortcut.code ?? codeFromKey(shortcut.key)).toLocaleUpperCase());
  return parts.join("+");
}
