<script lang="ts">
  // The same controls with a state that is always on, next to the ordinary ones. matrix-frame.ts makes the real :hover, :active and :focus rules match inside these attributes.
  import type { Snippet } from "svelte";
  type SampleState = "hover" | "pressed" | "focus" | "disabled";
  let { controls, states = ["hover", "pressed", "focus", "disabled"], wide = false }: { controls: Snippet<[boolean]>; states?: SampleState[]; /** One state per line, for controls that fill the row. */ wide?: boolean } = $props();
  const labels: Record<SampleState, string> = { hover: "Hover", pressed: "Pressed", focus: "Focus", disabled: "Disabled" };
</script>

<div class="state-samples" class:is-wide={wide}>
  {#each states as state (state)}
    <div class="state-sample" role="group" aria-label={labels[state]}>
      <small>{labels[state]}</small>
      <div class="state-controls" data-demo-hover={state === "hover" || state === "pressed" ? "" : undefined} data-demo-pressed={state === "pressed" ? "" : undefined} data-demo-focus={state === "focus" ? "" : undefined} data-ui-hover={state === "hover" || state === "pressed" ? "true" : undefined}>{@render controls(state === "disabled")}</div>
    </div>
  {/each}
</div>

<style>
  .state-samples { display: flex; flex: 1 0 100%; flex-wrap: wrap; gap: 4px 10px; min-width: 0; }
  .state-samples.is-wide { display: grid; }
  .state-sample { display: grid; align-content: start; gap: 2px; min-width: 0; max-width: 100%; }
  .state-sample > small { color: var(--karatala-color-muted); font-size: var(--ui-font-small, 11px); line-height: 1.2; }
  .state-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
</style>
