<script lang="ts">
  import { untrack } from "svelte";
  import UiColorPicker from "../src/UiColorPicker.svelte";
  import UiColumnHeader from "../src/UiColumnHeader.svelte";
  import UiDropdown from "../src/UiDropdown.svelte";
  import UiHotkeyEditor from "../src/UiHotkeyEditor.svelte";
  import UiTooltip from "../src/UiTooltip.svelte";
  import { shortcutSignature, type KeyboardShortcut } from "../src/shortcut-codec.ts";

  let { kind, conflict = false, bindings: initial = [], report }: { kind: "color" | "column" | "dropdown" | "hotkey" | "tooltip"; conflict?: boolean; bindings?: KeyboardShortcut[]; report(name: string, value?: unknown): void } = $props();
  let color = $state("#112233");
  let letter = $state("alpha");
  let bindings = $state.raw(untrack(() => initial));
  const taken: KeyboardShortcut = { code: "KeyK", key: "k", ctrl: true };
</script>

<button id="page">Page</button>
{#if kind === "color"}
  <UiColorPicker label="Accent" value={color} onPreview={value => report("preview", value)} onChange={value => { color = value; report("change", value); }} />
{:else if kind === "column"}
  <UiColumnHeader label="Name" minimum={60} width={100} onSort={() => report("sort")} onResize={width => report("resize", width)} onReset={() => report("reset")} />
{:else if kind === "dropdown"}
  <UiDropdown label="Letter" value={letter} options={[{ value: "alpha", label: "Alpha" }, { value: "beta", label: "Beta", disabled: true }, { value: "gamma", label: "Gamma" }, { value: "garden", label: "Garden" }]} onChange={value => { letter = value; report("change", value); }} />
{:else if kind === "hotkey"}
  <UiHotkeyEditor label="Open" {bindings} {conflict} onchange={value => { bindings = value; report("change", value); }} />
{:else}
  <div data-shortcut-command="open"><button id="command" aria-label="Open file">Open</button></div>
  <UiTooltip ready commands={["open"]} bindings={{ open: bindings }} validate={(_command, shortcuts) => shortcuts.some(shortcut => shortcutSignature(shortcut) === shortcutSignature(taken)) ? "Already used" : ""} onAssign={async (command, value) => { bindings = value; report(command, value); }} />
{/if}
