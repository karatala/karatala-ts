<script lang="ts">
  import UiNumberStepper from "../src/UiNumberStepper.svelte";
  let { initial = 4, accept = true, placeholder, min = 1, max = 20, normalize, oninput, report }: { initial?: number; accept?: boolean; placeholder?: string; min?: number; max?: number; normalize?: (value: number, previous: number) => number; oninput?: (value: number) => void; report: (value: number) => void } = $props();
  // svelte-ignore state_referenced_locally
  let value = $state(initial);
</script>

<UiNumberStepper label="Bar" {min} {max} {value} {placeholder} {normalize} translate={text => text}
  field={oninput ? { oninput: event => oninput(event.currentTarget.valueAsNumber) } : undefined}
  onchange={next => { report(next); if (accept) value = next; }} />
<output>{value}</output>
