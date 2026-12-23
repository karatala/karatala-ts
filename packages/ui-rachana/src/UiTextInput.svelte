<script lang="ts">
  import type { ComponentProps } from "svelte";
  import SharedTextInput from "@karatala/ui/UiTextInput.svelte";

  // A thin wrapper over the shared UiTextInput that keeps the Rachana import path.
  let { value = $bindable(""), input = $bindable(), ...props }: ComponentProps<typeof SharedTextInput> = $props();
</script>

<SharedTextInput {...props} bind:value bind:input />
