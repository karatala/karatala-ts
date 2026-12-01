<script lang="ts">
  import UiSwipeAction from "../src/UiSwipeAction.svelte";
  import UiButton from "../src/UiButton.svelte";
  let { report }: { report: (action: string) => void } = $props();
  let disabled = $state(false);
  export function disable() { disabled = true; }
</script>

<UiSwipeAction label="Recording card" removeLabel="Remove recording" path="M3 3h18v18H3z" {disabled} onremove={() => report("remove")}>
  <article><span class="card-title">A complete recording title</span><UiButton label="Open recording" text="Open" onclick={() => report("open")} /></article>
</UiSwipeAction>
