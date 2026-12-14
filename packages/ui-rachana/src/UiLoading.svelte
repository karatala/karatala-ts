<script lang="ts">
  // Rachana name for the shared @karatala/ui Loading indicator. See that component for the options.
  import type { ComponentProps } from "svelte";
  import Loading from "@karatala/ui/Loading.svelte";
  let props: ComponentProps<typeof Loading> = $props();
</script>

<Loading {...props} />
