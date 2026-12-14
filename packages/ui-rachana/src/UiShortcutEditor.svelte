<script lang="ts">
  import { tick } from "svelte";
  import UiButton from "./UiButton.svelte";
  import UiKeycap from "./UiKeycap.svelte";
  import { uiIcons } from "./icons";
  import { useTranslation } from "./host";
  import { formatShortcut, shortcutFromEvent, shortcutSignature, type KeyboardShortcut } from "@karatala/ui-komandir/shortcut-codec.ts";

  // One command's shortcuts in a settings list. Recording works as in KoMandir: the shortcut is assigned when the keys are released, with no separate confirm button. Escape or leaving the window cancels.
  let { label, bindings, defaults, disabled = false, onchange }: { label: string; bindings: readonly KeyboardShortcut[]; defaults?: readonly KeyboardShortcut[]; disabled?: boolean; onchange(bindings: KeyboardShortcut[]): void } = $props();
  const { translate } = useTranslation();
  let editing = $state(false);
  let recording = $state(false);
  let pending: KeyboardShortcut | null = null;
  let root = $state<HTMLElement | null>(null);
  const isDefault = $derived(!defaults || defaults.length === bindings.length && defaults.every((shortcut, idx) => shortcutSignature(shortcut) === shortcutSignature(bindings[idx]!)));

  function keys(shortcut: KeyboardShortcut): string[] { return formatShortcut(shortcut).split("+").map(part => part || "+"); }
  async function startRecording() { pending = null; recording = true; await tick(); root?.querySelector<HTMLElement>(".shortcut-recording")?.focus({ preventScroll: true }); }
  function stopRecording() { recording = false; pending = null; if (!bindings.length) editing = false; }
  function remove(idx: number) { const next = bindings.filter((_, position) => position !== idx); onchange(next); if (!next.length) editing = false; }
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
    if (!pending) return;
    const shortcut = pending;
    if (!bindings.some(item => shortcutSignature(item) === shortcutSignature(shortcut))) onchange([...bindings, shortcut]);
    stopRecording();
  }
</script>

<svelte:window onkeydowncapture={keyDown} onkeyupcapture={keyUp} onblur={() => { if (recording) stopRecording(); }} />
<div class="ui-shortcut-editor" class:is-editing={editing} role="group" aria-label={label} bind:this={root}>
  {#each bindings as shortcut, idx (shortcutSignature(shortcut))}
    <span class="shortcut-binding">
      <span class="shortcut-chord" aria-label={formatShortcut(shortcut)}>
        {#each keys(shortcut) as key, keyIdx}{#if keyIdx}<span class="shortcut-plus" aria-hidden="true">+</span>{/if}<UiKeycap text={key} />{/each}
      </span>
      {#if editing}<UiButton class="shortcut-remove" variant="icon" filled={false} size={20} iconSize={14} label={translate("Remove {shortcut}", { shortcut: formatShortcut(shortcut) })} path={uiIcons.close} {disabled} onclick={() => remove(idx)} />{/if}
    </span>
  {/each}
  {#if recording}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (The recording key takes focus so the keys go to it and Escape cancels.) -->
    <span class="shortcut-binding is-recording"><span class="shortcut-recording" tabindex="0" role="status" aria-live="polite"><UiKeycap text={translate("Press keys")} tone="red" pulsing /></span><UiButton class="shortcut-remove" variant="icon" filled={false} size={20} iconSize={14} label={translate("Cancel")} path={uiIcons.close} onclick={stopRecording} /></span>
  {:else if !bindings.length}
    <button type="button" class="shortcut-key-button" aria-label={translate("Add shortcut")} {disabled} onclick={startRecording}><UiKeycap text={translate("+ hotkey")} /></button>
  {:else if editing}
    <button type="button" class="shortcut-key-button" aria-label={translate("Add shortcut")} {disabled} onclick={startRecording}><UiKeycap text="+" /></button>
    {#if !isDefault && defaults}<UiButton class="shortcut-reset" variant="icon" filled={false} size={20} iconSize={14} label={translate("Reset to default")} path={uiIcons.restore} {disabled} onclick={() => onchange([...defaults])} />{/if}
  {/if}
  {#if bindings.length && !recording}
    <UiButton class="shortcut-edit" variant="icon" filled={false} size={20} iconSize={14} label={translate("Edit shortcuts")} path={uiIcons.pencil} active={editing} {disabled} onclick={() => editing = !editing} />
  {/if}
</div>

<style>
  .ui-shortcut-editor { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
  .shortcut-binding, .shortcut-chord { display: inline-flex; align-items: center; gap: 2px; }
  /* Each shortcut sits on its own flat chip so two shortcuts never read as one. The bottom padding leaves room for the 4 px key edge. In edit mode the remove cross is inside the chip. */
  .shortcut-binding { position: relative; isolation: isolate; gap: 3px; padding: 0 4px 6px; }
  /* The chip background starts 4 px (the key edge height) below the key tops, so the keys stick out a little above it. */
  .shortcut-binding::before { position: absolute; inset: 4px 0 0; z-index: -1; border-radius: var(--karatala-radius-control, 4px); background: color-mix(in srgb, currentColor 9%, transparent); content: ""; }
  .is-editing .shortcut-binding { padding-inline-end: 1px; }
  .shortcut-plus { color: var(--ui-text-muted, var(--karatala-color-muted)); font-size: var(--ui-font-small, 11px); }
  .shortcut-key-button { display: inline-flex; padding: 0 0 4px; border: none; color: inherit; background: transparent; cursor: pointer; }
  .shortcut-key-button:disabled { cursor: default; opacity: .5; }
  .shortcut-key-button:focus-visible, .shortcut-recording:focus-visible { outline: none; }
  /* Hover and keyboard focus press the key halfway: it moves 2 px down and its 4 px edge becomes 2 px. */
  .shortcut-key-button:focus-visible :global(.ui-keycap), .shortcut-key-button:hover:not(:disabled) :global(.ui-keycap) { transform: translateY(2px); box-shadow: 0 2px 0 var(--keycap-edge), 0 3px 3px rgb(0 0 0 / 24%); }
  /* A press works like a button press: the key moves down and its edge goes away. */
  .shortcut-key-button :global(.ui-keycap) { transition: transform 90ms ease-out, box-shadow 90ms ease-out; }
  .shortcut-key-button:active:not(:disabled) :global(.ui-keycap) { transform: translateY(4px); box-shadow: none; }
  @media (prefers-reduced-motion: reduce) { .shortcut-key-button :global(.ui-keycap) { transition: none; } }
  .shortcut-recording { display: inline-flex; outline: none; }
  /* Icon actions have no surface: they keep a transparent background and glow in their own color on mouse hover. */
  .ui-shortcut-editor :global(.ui-button.ui-button.ui-button:is(.shortcut-edit, .shortcut-remove, .shortcut-reset)), .ui-shortcut-editor :global(.ui-button.ui-button.ui-button:is(.shortcut-edit, .shortcut-remove, .shortcut-reset):disabled) { background: transparent; color: var(--ui-text-muted, var(--karatala-color-muted)); }
  /* The visible chip starts 4 px below the keys and has a larger bottom padding for the key edge, so the cross moves down to sit in the middle of the visible chip. */
  .ui-shortcut-editor :global(.ui-button.ui-button.ui-button:is(.shortcut-remove, .shortcut-reset)) { color: var(--ui-close, #ff3b36); }
  .ui-shortcut-editor :global(.ui-button.ui-button.ui-button.shortcut-remove) { position: relative; top: 5px; }
  .ui-shortcut-editor :global(.ui-button.ui-button.ui-button.shortcut-edit[aria-pressed="true"]) { color: var(--ui-accent, var(--karatala-color-focus)); }
  .ui-shortcut-editor :global(.ui-button.ui-button.ui-button:is(.shortcut-edit, .shortcut-remove, .shortcut-reset):hover:not(:disabled)) { background: transparent; filter: drop-shadow(0 0 4px color-mix(in srgb, currentColor 80%, transparent)); }
</style>
