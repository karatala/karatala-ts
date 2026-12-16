<script lang="ts">
  import type { Snippet } from "svelte";
  import SharedTooltip, { type TooltipShortcutTarget } from "@karatala/ui/UiTooltip.svelte";
  import UiHotkeyHint from "./UiHotkeyHint.svelte";

  // A thin wrapper over the shared @karatala/ui UiTooltip (2026-12-16). It keeps the Rachana props, the .app-shell portal and the Rachana hotkey hint text format.
  let { delayMs, touchButtonHints = false, onTouchHintChange, resolveShortcuts, shortcutEditor }: { delayMs?: number; touchButtonHints?: boolean; onTouchHintChange?: (active: boolean) => void; resolveShortcuts?: (element: Element) => TooltipShortcutTarget[]; shortcutEditor?: Snippet<[TooltipShortcutTarget[], string]> } = $props();
</script>

<SharedTooltip {delayMs} {touchButtonHints} {onTouchHintChange} {resolveShortcuts} {shortcutEditor} portalTarget=".app-shell">
  {#snippet shortcutHint(value)}<UiHotkeyHint {value} />{/snippet}
</SharedTooltip>
