<script lang="ts">
  import { useKomandirUiHost } from "./host";
  const { message } = useKomandirUiHost();
  import { runTextEdit, textEditActions, type TextEditAction, type TextEditTarget } from "@karatala/karatala-ts/dom-input";
  import UiButton from "./UiButton.svelte";
  import UiContextMenu from "./UiContextMenu.svelte";

  /** Cut, Copy, Paste and Select all for one text field, in the shared context menu. The application opens it from a contextmenu event with textEditTarget(event.target). */
  interface Props {
    target: TextEditTarget;
    left: number;
    top: number;
    onClose(): void;
    /** Receives a message for the person when the clipboard is refused. */
    onError?(text: string): void;
  }
  let { target, left, top, onClose, onError }: Props = $props();
  const available = $derived(textEditActions(target));
  const items: { action: TextEditAction; label: string }[] = [
    { action: "cut", label: "Cut" },
    { action: "copy", label: "Copy" },
    { action: "paste", label: "Paste" },
    { action: "select-all", label: "Select all" },
  ];

  function run(action: TextEditAction): void {
    onClose();
    runTextEdit(target, action).catch(error => onError?.(error instanceof Error ? message(error.message) : String(error)));
  }
</script>

<UiContextMenu label={message("Edit text")} {left} {top} {onClose} onFocusReturn={() => { if (target.element.isConnected) target.element.focus({ preventScroll: true }); }}>
  {#each items as item (item.action)}
    <UiButton role="menuitem" disabled={!available[item.action]} onclick={() => run(item.action)}>
      <span class="ui-menu-caption">{message(item.label)}</span>
    </UiButton>
  {/each}
</UiContextMenu>
