<!-- One command's shortcuts in a settings list, shared by KoMandir and Rachana (UiHotkeyEditor wraps it). -->
<script lang="ts">
  import { tick } from "svelte";
  import UiButton from "./UiButton.svelte";
  import UiKeycap from "./UiKeycap.svelte";
  import { useKomandirUiHost } from "./host";
  import { formatShortcut, shortcutFromEvent, shortcutSignature, type KeyboardShortcut } from "./shortcut-codec.ts";
  import type { UiHotkeyAlternative } from "./hotkey-alternative.ts";

  // With no shortcut it shows a "+ hotkey" key. With shortcuts, or when the list differs from the defaults, a pencil turns on edit mode: a cross after each shortcut, a "+" key and a reset icon. Removing the last shortcut keeps edit mode, so the pencil and the reset icon stay. In edit mode a click on a shortcut records a replacement; an undo arrow then cancels the recording, so it does not look like the remove cross. Recording: the shortcut is assigned when the keys are released, with no separate confirm button. Escape or leaving the window cancels. Other input types (for example MIDI) use the same list and the same "+" key: the host shows their bindings in alternatives, removes them in onremovealternative and listens for them through capture while a new shortcut is recorded. What is pressed first is assigned.
  let { label, bindings, defaults, disabled = false, conflict = false, onchange, alternatives = [], onremovealternative, capture, recordingText, translate }: {
    label: string; bindings: readonly KeyboardShortcut[]; defaults?: readonly KeyboardShortcut[]; disabled?: boolean;
    /** Marks the shortcuts red when the application found a conflict with another command. */ conflict?: boolean;
    onchange(bindings: KeyboardShortcut[]): void;
    /** Bindings of other input types, for example a MIDI note. They show as keys after the keyboard shortcuts and have the same remove cross in edit mode. */ alternatives?: readonly UiHotkeyAlternative[];
    onremovealternative?(key: string): void;
    /** Listens for other input types while a new shortcut is recorded. start gets a done callback that the host calls after it assigned the input; stop ends the listening. */ capture?: { start(done: () => void): void; stop(): void };
    /** Text of the recording key; "Press keys" by default. */ recordingText?: string;
    /** Host translation; defaults to the KoMandir UI host. */ translate?: (text: string, values?: Record<string, string | number>) => string;
  } = $props();
  const host = useKomandirUiHost();
  const message = $derived(translate ?? host.message);
  const icons = {
    undo: "M12.5,8C9.85,8 7.45,9 5.6,10.6L2,7V16H11L7.38,12.38C8.77,11.22 10.54,10.5 12.5,10.5C16.04,10.5 19.05,12.81 20.1,16L22.47,15.22C21.08,11.03 17.15,8 12.5,8Z",
    close: "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
    restore: "M13,3A9,9 0 0,0 4,12H1L4.89,15.89L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3Z",
    pencil: "M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z",
  };
  let editing = $state(false);
  let recording = $state(false);
  /** Index of the shortcut that the recording replaces, or null when it adds a new one. */
  let replacing = $state<number | null>(null);
  let pending: KeyboardShortcut | null = null;
  let root = $state<HTMLElement | null>(null);
  const isDefault = $derived(!defaults || defaults.length === bindings.length && defaults.every((shortcut, idx) => shortcutSignature(shortcut) === shortcutSignature(bindings[idx]!)));

  function keys(shortcut: KeyboardShortcut): string[] { return formatShortcut(shortcut).split("+").map(part => part || "+"); }
  async function startRecording(target: number | null = null) {
    pending = null; replacing = target; recording = true;
    if (target === null) capture?.start(() => { if (recording) stopRecording(); });
    await tick(); root?.querySelector<HTMLElement>(".shortcut-recording")?.focus({ preventScroll: true });
  }
  function stopRecording() { if (recording && replacing === null) capture?.stop(); recording = false; replacing = null; pending = null; }
  function remove(idx: number) { onchange(bindings.filter((_, position) => position !== idx)); }
  function keyDown(event: KeyboardEvent) {
    if (!recording) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Escape" && !event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey) { stopRecording(); return; }
    pending = shortcutFromEvent(event) ?? pending;
  }
  function keyUp(event: KeyboardEvent) {
    if (!recording) return;
    event.preventDefault();
    event.stopPropagation();
    if (!pending || event.code !== pending.code) return;
    const shortcut = pending;
    const target = replacing;
    if (!bindings.some((item, idx) => idx !== target && shortcutSignature(item) === shortcutSignature(shortcut))) onchange(target === null ? [...bindings, shortcut] : bindings.map((item, idx) => idx === target ? shortcut : item));
    stopRecording();
  }
  function blur() { if (recording) stopRecording(); }
  // Window listeners are added from the element, so the editor also works in hosts that bundle Svelte without <svelte:window> support for this file.
  $effect(() => {
    const view = root?.ownerDocument.defaultView;
    if (!view) return;
    view.addEventListener("keydown", keyDown, true);
    view.addEventListener("keyup", keyUp, true);
    view.addEventListener("blur", blur);
    return () => { view.removeEventListener("keydown", keyDown, true); view.removeEventListener("keyup", keyUp, true); view.removeEventListener("blur", blur); if (recording) stopRecording(); };
  });
</script>

{#snippet chord(shortcut: KeyboardShortcut)}{#each keys(shortcut) as key, keyIdx}{#if keyIdx}<span class="shortcut-plus" aria-hidden="true">+</span>{/if}<UiKeycap text={key} tone={conflict ? "red" : "light"} {disabled} />{/each}{/snippet}
{#snippet glyph(path: string)}<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="currentColor"><path d={path} /></svg>{/snippet}

<div class="ui-shortcut-editor" class:is-editing={editing} class:is-conflict={conflict} role="group" aria-label={label} bind:this={root}>
  {#each bindings as shortcut, idx (shortcutSignature(shortcut))}
    <span class="shortcut-binding">
      {#if recording && replacing === idx}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (The recording key takes focus so the keys go to it and Escape cancels.) -->
        <span class="shortcut-recording" tabindex="0" role="status" aria-live="polite"><UiKeycap text={recordingText ?? message("Press keys")} tone="red" pulsing /></span>
        <UiButton variant="icon" filled={false} class="shortcut-action shortcut-remove" label={message("Cancel")} onclick={stopRecording}>{@render glyph(icons.undo)}</UiButton>
      {:else}
        {#if editing}
          <!-- In edit mode a click on a shortcut records a replacement for it. -->
          <button type="button" class="shortcut-key-button shortcut-chord" aria-label={message("Replace {shortcut}", { shortcut: formatShortcut(shortcut) })} disabled={disabled || recording} onclick={() => startRecording(idx)}>{@render chord(shortcut)}</button>
        {:else}
          <span class="shortcut-chord" aria-label={formatShortcut(shortcut)}>{@render chord(shortcut)}</span>
        {/if}
        {#if editing}<UiButton variant="icon" filled={false} class="shortcut-action shortcut-remove" label={message("Remove {shortcut}", { shortcut: formatShortcut(shortcut) })} disabled={disabled || recording} onclick={() => remove(idx)}>{@render glyph(icons.close)}</UiButton>{/if}
      {/if}
    </span>
  {/each}
  {#each alternatives as alternative (alternative.key)}
    <span class="shortcut-binding" title={alternative.title}>
      <span class="shortcut-chord" aria-label={alternative.title ? `${alternative.text}, ${alternative.title}` : alternative.text}><UiKeycap text={alternative.text} tone={conflict ? "red" : "light"} {disabled} /></span>
      {#if editing}<UiButton variant="icon" filled={false} class="shortcut-action shortcut-remove" label={message("Remove {shortcut}", { shortcut: alternative.text })} disabled={disabled || recording} onclick={() => onremovealternative?.(alternative.key)}>{@render glyph(icons.close)}</UiButton>{/if}
    </span>
  {/each}
  {#if recording && replacing === null}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (The recording key takes focus so the keys go to it and Escape cancels.) -->
    <span class="shortcut-binding is-recording"><span class="shortcut-recording" tabindex="0" role="status" aria-live="polite"><UiKeycap text={recordingText ?? message("Press keys")} tone="red" pulsing /></span><UiButton variant="icon" filled={false} class="shortcut-action shortcut-remove" label={message("Cancel")} onclick={stopRecording}>{@render glyph(icons.undo)}</UiButton></span>
  {:else if !recording && !bindings.length && !alternatives.length}
    <button type="button" class="shortcut-key-button" aria-label={message("Add shortcut")} {disabled} onclick={() => startRecording()}><UiKeycap text={message("+ hotkey")} {disabled} /></button>
    {#if editing && !isDefault && defaults}<UiButton variant="icon" filled={false} class="shortcut-action shortcut-reset" label={message("Reset to default")} {disabled} onclick={() => onchange([...defaults])}>{@render glyph(icons.restore)}</UiButton>{/if}
  {:else if !recording && editing}
    <button type="button" class="shortcut-key-button" aria-label={message("Add shortcut")} {disabled} onclick={() => startRecording()}><UiKeycap text="+" {disabled} /></button>
    {#if !isDefault && defaults}<UiButton variant="icon" filled={false} class="shortcut-action shortcut-reset" label={message("Reset to default")} {disabled} onclick={() => onchange([...defaults])}>{@render glyph(icons.restore)}</UiButton>{/if}
  {/if}
  {#if !recording && (bindings.length || alternatives.length || editing || !isDefault)}
    <UiButton variant="icon" filled={false} class="shortcut-action shortcut-edit" label={message("Edit shortcuts")} aria-pressed={editing} {disabled} onclick={() => editing = !editing}>{@render glyph(icons.pencil)}</UiButton>
  {/if}
</div>

<style>
  .ui-shortcut-editor { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
  .shortcut-binding, .shortcut-chord { display: inline-flex; align-items: center; gap: 2px; }
  /* Each shortcut sits on its own flat chip so two shortcuts never read as one. The bottom padding leaves room for the 4 px key edge. In edit mode the remove cross is inside the chip. */
  .shortcut-binding { position: relative; isolation: isolate; gap: 3px; padding: 0 4px 6px; }
  /* The chip background starts 4 px (the key edge height) below the key tops, so the keys stick out a little above it. */
  .shortcut-binding::before { position: absolute; inset: 4px 0 0; z-index: -1; border-radius: var(--karatala-radius-control, 4px); background: color-mix(in srgb, currentColor 22%, transparent); content: ""; }
  .is-editing .shortcut-binding { padding-inline-end: 1px; }
  .shortcut-plus { color: var(--ui-text-muted, var(--karatala-color-muted)); font-size: var(--ui-font-small, 11px); }
  .shortcut-key-button { display: inline-flex; align-items: center; gap: 2px; padding: 0 0 4px; border: none; color: inherit; background: transparent; cursor: pointer; }
  .shortcut-key-button:disabled { cursor: not-allowed; opacity: .5; }
  .shortcut-key-button:focus-visible, .shortcut-recording:focus-visible { outline: none; }
  /* Hover and keyboard focus press the key halfway: it moves 2 px down and its 4 px edge becomes 2 px. */
  .shortcut-key-button:focus-visible :global(.ui-keycap), .shortcut-key-button:hover:where(:global(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *)):not(:disabled) :global(.ui-keycap) { transform: translateY(2px); box-shadow: 0 2px 0 var(--keycap-edge); }
  /* A press works like a button press: the key moves down and its edge goes away. */
  .shortcut-key-button :global(.ui-keycap) { transition: transform 90ms ease-out, box-shadow 90ms ease-out; }
  .shortcut-key-button:active:not(:disabled) :global(.ui-keycap) { transform: translateY(4px); box-shadow: none; }
  @media (prefers-reduced-motion: reduce) { .shortcut-key-button :global(.ui-keycap) { transition: none; } }
  .shortcut-recording { display: inline-flex; outline: none; }
  /* Icon actions have no surface: transparent in every state, no rise, and they glow in their own color on mouse hover. */
  .ui-shortcut-editor :global(.shortcut-action.shortcut-action.shortcut-action), .ui-shortcut-editor :global(.shortcut-action.shortcut-action.shortcut-action:is(:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *), :active, :focus, :disabled)) { width: 20px; height: 20px; min-width: 20px; min-height: 20px; padding: 0; background: transparent; box-shadow: none; transform: none; color: var(--ui-text-muted, var(--karatala-color-muted)); }
  .ui-shortcut-editor :global(.shortcut-action.shortcut-action.shortcut-action:is(.shortcut-remove, .shortcut-reset)) { color: var(--ui-close, var(--delete, #ff3b36)); }
  /* The visible chip starts 4 px below the keys and has a larger bottom padding for the key edge, so the cross moves down to sit in the middle of the visible chip. */
  .ui-shortcut-editor :global(.shortcut-action.shortcut-action.shortcut-action.shortcut-remove) { position: relative; top: 5px; }
  .ui-shortcut-editor :global(.shortcut-action.shortcut-action.shortcut-action.shortcut-edit[aria-pressed="true"]) { color: var(--ui-accent, var(--karatala-color-focus)); }
  .ui-shortcut-editor :global(.shortcut-action.shortcut-action.shortcut-action:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *):not(:disabled)) { filter: drop-shadow(0 0 4px color-mix(in srgb, currentColor 80%, transparent)); }
</style>
