<script lang="ts">
  import { onMount, untrack } from "svelte";
  import type * as Monaco from "monaco-editor/editor";

  let { value = $bindable(""), label, loadEngine, language = "plaintext", theme = "vs-dark", readOnly = false, disabled = false, rows = 4, fill = false, maxLength, placeholder = "", class: className = "", oninput, onfocus, onerror }: {
    value?: string; label: string; loadEngine: () => Promise<typeof Monaco>; language?: string; theme?: string; readOnly?: boolean; disabled?: boolean; rows?: number; fill?: boolean; maxLength?: number; placeholder?: string; class?: string;
    oninput?: (value: string) => void; onfocus?: () => void; onerror?: (error: unknown) => void;
  } = $props();
  let container: HTMLDivElement;
  let editor = $state.raw<Monaco.editor.IStandaloneCodeEditor | null>(null);
  let model = $state.raw<Monaco.editor.ITextModel | null>(null);
  let engine: typeof Monaco | null = null;
  let changing = false;
  let measuredHeight = $state(0);
  const height = $derived(fill ? undefined : `${Math.max(rows * 20 + 16, measuredHeight)}px`);

  export function focus() { if (!disabled) editor?.focus(); }

  export function applyEdit(transform: (value: string, selection: { start: number; end: number }) => { start: number; end: number; text: string; selectionStart: number; selectionEnd: number }): boolean {
    const currentEditor = editor, currentModel = model, monaco = engine;
    if (!currentEditor || !currentModel || !monaco || readOnly || disabled) return false;
    const selection = currentEditor.getSelection();
    if (!selection) return false;
    const source = currentModel.getValue(monaco.editor.EndOfLinePreference.TextDefined);
    const change = transform(source, { start: currentModel.getOffsetAt(selection.getStartPosition()), end: currentModel.getOffsetAt(selection.getEndPosition()) });
    const length = source.length - (change.end - change.start) + change.text.length;
    if (![change.start, change.end, change.selectionStart, change.selectionEnd].every(Number.isInteger) || change.start < 0 || change.start > change.end || change.end > source.length || change.selectionStart < 0 || change.selectionStart > change.selectionEnd || change.selectionEnd > length) return false;
    if (maxLength !== undefined && length + (currentModel.getValue(undefined, true).startsWith("\uFEFF") ? 1 : 0) > maxLength) { onerror?.(new RangeError("maxlength")); return false; }
    const start = currentModel.getPositionAt(change.start), end = currentModel.getPositionAt(change.end);
    currentEditor.pushUndoStop();
    currentEditor.executeEdits("format-selection", [{ range: new monaco.Range(start.lineNumber, start.column, end.lineNumber, end.column), text: change.text, forceMoveMarkers: true }]);
    currentEditor.pushUndoStop();
    const selectionStart = currentModel.getPositionAt(change.selectionStart), selectionEnd = currentModel.getPositionAt(change.selectionEnd);
    currentEditor.setSelection(new monaco.Selection(selectionStart.lineNumber, selectionStart.column, selectionEnd.lineNumber, selectionEnd.column));
    currentEditor.focus();
    return true;
  }

  onMount(() => {
    let disposed = false, starting = false, attempted = false;
    const disposables: Monaco.IDisposable[] = [];
    async function start() {
      if (disposed || starting || attempted || editor || !container.getClientRects().length || !container.clientWidth || !container.clientHeight) return;
      starting = true; attempted = true;
      try {
        const monaco = await untrack(loadEngine);
        if (disposed) return;
        engine = monaco;
        const style = getComputedStyle(container);
        const fontSize = Number.parseFloat(style.fontSize) || 14;
        const currentModel = monaco.editor.createModel(untrack(() => value), untrack(() => language));
        model = currentModel;
        const currentEditor = monaco.editor.create(container, {
          automaticLayout: true, model: currentModel, readOnly: untrack(() => readOnly || disabled), theme: untrack(() => theme),
          fontFamily: style.fontFamily, fontSize, fontWeight: style.fontWeight, ariaLabel: untrack(() => label), placeholder: untrack(() => placeholder),
          minimap: { enabled: false }, wordWrap: "on", scrollBeyondLastLine: false, lineNumbers: untrack(() => ["plaintext", "markdown"].includes(language) ? "off" : "on"),
          glyphMargin: false, folding: false, lineDecorationsWidth: 0, lineNumbersMinChars: 3,
          padding: { top: 6, bottom: 6 }, scrollbar: { verticalScrollbarSize: 6, horizontalScrollbarSize: 6, useShadows: false },
          overviewRulerLanes: 0, overviewRulerBorder: false, hideCursorInOverviewRuler: true, renderLineHighlight: "none", roundedSelection: false, fixedOverflowWidgets: true,
        });
        editor = currentEditor;
        disposables.push(currentEditor.onDidFocusEditorText(() => onfocus?.()));
        disposables.push(currentModel.onDidChangeContent(() => {
          if (changing) return;
          const next = currentModel.getValue(monaco.editor.EndOfLinePreference.TextDefined, true);
          if (maxLength !== undefined && next.length > maxLength) {
            changing = true;
            currentEditor.trigger("length-limit", "undo", null);
            changing = false;
            onerror?.(new RangeError("maxlength"));
            return;
          }
          value = next; oninput?.(next);
        }));
        const size = () => { if (!fill && rows === 1) measuredHeight = Math.min(240, currentEditor.getContentHeight()); };
        disposables.push(currentEditor.onDidContentSizeChange(size)); size();
      } catch (error) { for (const disposable of disposables.splice(0)) disposable.dispose(); editor?.dispose(); model?.dispose(); editor = null; model = null; engine = null; if (!disposed) onerror?.(error); }
      finally { starting = false; }
    }
    const observer = new ResizeObserver(() => { if (!editor) void start(); });
    observer.observe(container); void start();
    return () => { disposed = true; observer.disconnect(); for (const disposable of disposables) disposable.dispose(); editor?.dispose(); model?.dispose(); editor = null; model = null; engine = null; };
  });
  $effect(() => {
    const next = value, current = model;
    if (!current || current.getValue(undefined, true) === next) return;
    changing = true; current.setValue(next); changing = false;
  });
  $effect(() => { editor?.updateOptions({ readOnly: readOnly || disabled, ariaLabel: label, placeholder, theme, lineNumbers: ["plaintext", "markdown"].includes(language) ? "off" : "on" }); if (model && engine) engine.editor.setModelLanguage(model, language); });
</script>

<div bind:this={container} class={`ui-text-editor ${className}`} class:fill class:disabled role="group" aria-label={label} aria-disabled={disabled} style:height={height}></div>

<style>
  .ui-text-editor { width: 100%; min-width: 0; box-sizing: border-box; overflow: hidden; border: none; background: var(--theme-editor-background, var(--ui-field-surface, #000)); }
  .ui-text-editor.fill { height: var(--ui-text-editor-height, 100%); min-height: 0; }
  .disabled { opacity: .42; }
</style>
