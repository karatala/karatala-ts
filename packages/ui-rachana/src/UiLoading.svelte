<script lang="ts">
  // Rachana name for the shared @karatala/ui-komandir Loading indicator. See that component for the options.
  import type { ComponentProps } from "svelte";
  import Loading from "@karatala/ui-komandir/Loading.svelte";
  let props: ComponentProps<typeof Loading> = $props();
</script>

<Loading {...props} />
