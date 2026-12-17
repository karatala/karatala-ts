<script lang="ts">
  import UiSwipeAction from "../src/UiSwipeAction.svelte";
  import UiButton from "@karatala/ui/UiButton.svelte";
  let { report, multi = false, primary = "enabled" }: { report: (action: string) => void; multi?: boolean; primary?: "enabled" | "disabled" | "button" } = $props();
  const path = "M3 3h18v18H3z";
  const rightActions = $derived(multi ? [
    { label: "Append", path, run: () => report("append"), disabled: primary === "disabled", fullSwipe: primary !== "button" },
    { label: "Play next", path, run: () => report("next") },
  ] : []);
  let disabled = $state(false);
  export function disable() { disabled = true; }
</script>

<UiSwipeAction label="Recording card" removeLabel="Remove recording" {path} {rightActions} {disabled} onremove={() => report("remove")}>
  <article><span class="card-title">A complete recording title</span><UiButton label="Open recording" text="Open" onclick={() => report("open")} /></article>
</UiSwipeAction>
