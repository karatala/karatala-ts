<script lang="ts">
  import { formatShortcut, type KeyboardShortcut } from "./shortcut-codec.ts";
  import UiKeycap from "./UiKeycap.svelte";
  // bindings: the shortcuts of one command. value: the Rachana text form, "Label: Ctrl+Up / Alt+Up | Other label: Down", with groups, optional labels and alternatives.
  let { bindings = [], value, tone = "light" }: { bindings?: readonly KeyboardShortcut[]; value?: string; tone?: "light" | "red" } = $props();
  const names: Record<string, string> = { ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", Left: "←", Right: "→", Up: "↑", Down: "↓", Escape: "Esc", Backspace: "⌫", Delete: "Del", Insert: "Ins", PageUp: "PgUp", PageDown: "PgDn", Minus: "−", Equal: "=", Period: ".", Comma: ",", NumpadAdd: "Num +", NumpadSubtract: "Num −", NumpadDecimal: "Num ." };
  const arrowPaths: Record<string, string> = { "←": "M20,9V15H12V19.84L4.16,12L12,4.16V9H20Z", "→": "M4,15V9H12V4.16L19.84,12L12,19.84V15H4Z", "↑": "M15,20H9V12H4.16L12,4.16L19.84,12H15V20Z", "↓": "M9,4H15V12H19.84L12,19.84L4.16,12H9V4Z" };
  function keys(binding: KeyboardShortcut): string[] {
    return [...(binding.ctrl ? ["Ctrl"] : []), ...(binding.alt ? ["Alt"] : []), ...(binding.shift ? ["Shift"] : []), ...(binding.meta ? ["Meta"] : []), names[binding.key] ?? formatShortcut({ key: binding.key, code: binding.code })];
  }
  function parse(text: string) {
    return text.split(" | ").filter(Boolean).map(group => {
      const separator = group.indexOf(": ");
      return { label: separator < 0 ? "" : group.slice(0, separator), alternatives: (separator < 0 ? group : group.slice(separator + 2)).split(" / ").map(binding => binding.split("+").map(key => names[key] ?? key.replace(/^Numpad/, "Num "))) };
    });
  }
  const groups = $derived(value === undefined ? [{ label: "", alternatives: bindings.map(keys) }] : parse(value));
</script>

<span class="shortcut-hint" aria-label={value ?? bindings.map(formatShortcut).join(" / ")}>
  {#each groups as group}
    <span class="shortcut-group" aria-hidden="true">
      {#if group.label}<span class="shortcut-label">{group.label}</span>{/if}
      <span class="shortcut-alternatives">
        {#each group.alternatives as chord, idx}
          {#if idx}<span class="shortcut-separator">/</span>{/if}
          <span class="shortcut-chord">{#each chord as key, keyIdx}{#if keyIdx}<span class="shortcut-separator">+</span>{/if}<UiKeycap text={key} path={arrowPaths[key]} {tone} />{/each}</span>
        {/each}
      </span>
    </span>
  {/each}
</span>

<style>
  .shortcut-hint { display: inline-grid; gap: 6px; min-width: 0; max-width: 100%; padding-bottom: 4px; font-size: var(--ui-font-small, 11px); }
  .shortcut-group { display: grid; gap: 3px; min-width: 0; }
  .shortcut-label { color: var(--ui-text-muted, var(--karatala-color-muted)); line-height: 1.35; }
  .shortcut-alternatives { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 5px; }
  .shortcut-chord { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 7px 2px; max-width: 100%; }
  .shortcut-separator { color: var(--ui-text-muted, var(--karatala-color-muted)); }
</style>
