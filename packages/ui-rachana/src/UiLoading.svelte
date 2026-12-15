<script lang="ts">
  // Rachana name for the shared @karatala/ui UiLoading indicator. See that component for the options.
  import type { ComponentProps } from "svelte";
  import UiLoading from "@karatala/ui/UiLoading.svelte";
  let props: ComponentProps<typeof UiLoading> = $props();
</script>

<UiLoading {...props} />
