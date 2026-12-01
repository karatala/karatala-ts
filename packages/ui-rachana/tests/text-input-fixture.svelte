<script lang="ts">
  import UiTextInput from "../src/UiTextInput.svelte";
  let { report }: { report: (type: string) => void } = $props();
  let value = $state("Initial"), path = $state<string>(), disabled = $state(false), input = $state<HTMLInputElement>();
  export function setValue(next: string) { value = next; }
  export function setIcon(next?: string) { path = next; }
  export function disable() { disabled = true; }
  export function snapshot() { return { value, input }; }
</script>

<label for="sample-input">Recording search</label>
<UiTextInput id="sample-input" name="recording" type="search" placeholder="Search" aria-describedby="sample-hint" required maxlength={50} bind:value bind:input {path} {disabled} oninput={() => report("input")} onchange={() => report("change")} onkeydown={event => report(event.key)} />
<span id="sample-hint">Search the current library.</span>
