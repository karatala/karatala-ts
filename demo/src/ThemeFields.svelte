<script lang="ts">
  import UiTextInput from "@karatala/ui-rachana/UiTextInput.svelte";
  import UiTextArea from "@karatala/ui-rachana/UiTextArea.svelte";
  import UiNumberStepper from "@karatala/ui-rachana/UiNumberStepper.svelte";
  import UiPositionSlider from "@karatala/ui-rachana/UiPositionSlider.svelte";
  let { text = $bindable("Sample"), amount = $bindable(75) }: { text?: string; amount?: number } = $props();
  let note = $state("Multiline sample");
  let position = $state(35);
</script>

<div class="theme-fields" data-appearance="shared-fields" style="--ui-accent-fill:var(--theme-editor-accent-background)">
<div class="theme-row"><UiTextInput aria-label="Sample name" bind:value={text} /><UiNumberStepper label="Amount" value={amount} min={0} max={100} suffix="%" onchange={value => amount = value} /></div>
<UiTextArea aria-label="Sample note" rows={2} bind:value={note} />
<div class="theme-row"><span>Position</span><UiPositionSlider label="Position" value={position} max={100} onchange={value => position = value} /></div>
</div>
