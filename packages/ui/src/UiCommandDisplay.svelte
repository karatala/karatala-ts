<script module lang="ts">
  /** What a toolbar button shows. */
  export type CommandDisplay = "icons" | "text" | "both";
  // 24 x 24 icons: a picture, the letter T, and a picture with lines.
  const paths = { icons: "M3 4v16h18V4zm2 2h14v9l-4-4-4 5-3-3-3 3z", text: "M5 5h14v4h-2V7h-4v10h2v2H9v-2h2V7H7v2H5z", both: "M2 6v12h10V6zm2 2h6v4l-2-2-4 4zM14 7h8v2h-8zM14 11h8v2h-8zM14 15h6v2h-6z" };
</script>

<script lang="ts">
  import { useKomandirUiHost } from "./host";
  import UiSegmentedControl from "./UiSegmentedControl.svelte";

  // Without a value the Default segment is active; it means the format of the whole toolbar. required hides that segment.
  let { value, required = false, disabled = false, arrowKeys = true, onChange }: { value?: CommandDisplay; required?: boolean; disabled?: boolean; arrowKeys?: boolean; onChange(value?: CommandDisplay): void } = $props();
  const { message } = useKomandirUiHost();
  const options = $derived([
    ...(required ? [] : [{ value: "default" as const, label: message("Default") }]),
    { value: "icons" as const, label: message("Icons"), path: paths.icons },
    { value: "text" as const, label: message("Text"), path: paths.text },
    { value: "both" as const, label: message("Icons and text"), path: paths.both },
  ]);
</script>

<UiSegmentedControl label={message("Toolbar button format")} {disabled} {arrowKeys} value={value ?? (required ? "icons" : "default")} {options} onChange={next => onChange(next === "default" ? undefined : next)} />
