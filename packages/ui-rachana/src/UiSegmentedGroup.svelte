<script lang="ts">
  import type { ComponentProps } from "svelte";
  import SharedSegmentedGroup from "@karatala/ui/UiSegmentedGroup.svelte";

  // The Rachana name of the shared segment group.
  let props: ComponentProps<typeof SharedSegmentedGroup> = $props();
</script>

<SharedSegmentedGroup {...props} />
