<script lang="ts">
  // Rachana name for the shared @karatala/ui ResizeHandle. Rachana legacy.css keeps its own size, cursor and highlight rules.
  import type { ComponentProps } from "svelte";
  import ResizeHandle from "@karatala/ui/ResizeHandle.svelte";
  let props: ComponentProps<typeof ResizeHandle> = $props();
</script>

<ResizeHandle {...props} />
