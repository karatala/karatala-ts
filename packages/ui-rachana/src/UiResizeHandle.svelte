<script lang="ts">
  // Rachana name for the shared @karatala/ui UiResizeHandle. Rachana legacy.css keeps its own size, cursor and highlight rules.
  import type { ComponentProps } from "svelte";
  import UiResizeHandle from "@karatala/ui/UiResizeHandle.svelte";
  let props: ComponentProps<typeof UiResizeHandle> = $props();
</script>

<UiResizeHandle {...props} />
