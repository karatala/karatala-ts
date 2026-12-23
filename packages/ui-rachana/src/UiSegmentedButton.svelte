<script lang="ts">
  import type { ComponentProps } from "svelte";
  import SharedSegmentedButton from "@karatala/ui/UiSegmentedButton.svelte";

  // The Rachana name of the shared segment button.
  let props: ComponentProps<typeof SharedSegmentedButton> = $props();
</script>

<SharedSegmentedButton {...props} />
