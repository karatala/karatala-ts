<script lang="ts">
  import { untrack } from "svelte";
  import UiPositionSlider from "../src/UiPositionSlider.svelte";
  import UiValueControl from "../src/UiValueControl.svelte";
  import UiParameterTile from "../src/UiParameterTile.svelte";
  import UiContextMenu from "../src/UiContextMenu.svelte";
  import type { PositionPrecisionMarker } from "../src/position-precision";

  let { kind = "position", initial = 0.5, minimum = 0, maximum = 1, step = 0.1, lifecycle = true, follow = false, precise = false, openOnPress = false, overlay = false, orientation, markers, report }: {
    kind?: "position" | "dial" | "tile" | "menu"; initial?: number; minimum?: number; maximum?: number; step?: number; lifecycle?: boolean; follow?: boolean; precise?: boolean; openOnPress?: boolean; overlay?: boolean; orientation?: "horizontal" | "vertical"; markers?: PositionPrecisionMarker[]; report: (phase: string, value?: number) => void;
  } = $props();
  let value = $state(untrack(() => initial)), disabled = $state(false);
  let menu: UiContextMenu;
  export function disable() { disabled = true; }
  function change(next: number) { report("change", next); if (follow) value = next; }
  function commit(next: number) { report("commit", next); }
  function start(next: number) { report("start", next); }
  function cancel() { report("cancel"); }
</script>

{#if kind === "position"}
  <UiPositionSlider label="Value" min={minimum} max={maximum} {step} {value} {disabled} precision={precise ? { label: "Fine position", cancelLabel: "Cancel seek", formatValue: next => next.toFixed(1), span: 30, openOnPress, presentation: overlay ? "overlay" : undefined, markers, rulerUnits: markers ? "seconds" : undefined } : undefined} resetValue={0.25} onchange={change} oncommit={commit} ongesturestart={lifecycle ? start : undefined} ongesturecancel={lifecycle ? cancel : undefined} />
{:else if kind === "dial"}
  <UiValueControl label="Value" min={minimum} max={maximum} {step} {value} {disabled} {orientation} dial resetValue={0.25} onchange={change} oncommit={lifecycle ? commit : undefined} ongesturestart={lifecycle ? start : undefined} ongesturecancel={lifecycle ? cancel : undefined} />
{:else if kind === "tile"}
  <UiParameterTile label="Value" caption="Pitch" valueText="440 Hz" min={minimum} max={maximum} {step} {value} {disabled} resetValue={0.25} onchange={change} oncommit={lifecycle ? commit : undefined} ongesturestart={lifecycle ? start : undefined} ongesturecancel={lifecycle ? cancel : undefined} />
{:else}
  <UiContextMenu bind:this={menu} label="Recording actions" holdOnControls={false} onopen={() => report("opened")} actionsFor={target => [{ label: target.textContent ?? "", run: () => report("selected") }]}>
    {#each ["First", "Second"] as title}
      <button onclick={event => menu.openFromTrigger(event.currentTarget, event.detail === 0)}><span>{title}</span></button>
    {/each}
  </UiContextMenu>
{/if}
