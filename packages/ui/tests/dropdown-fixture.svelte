<script lang="ts">
  import UiDropdown from "../src/UiDropdown.svelte";
  let value = $state("alpha");
</script>

<button id="page">Page</button>
<UiDropdown label="Letter" {value} options={[{ value: "alpha", label: "Alpha" }, { value: "beta", label: "Beta" }]} onChange={next => value = next} />
