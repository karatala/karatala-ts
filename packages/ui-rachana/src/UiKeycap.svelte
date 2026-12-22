<script lang="ts">
  // Rachana name for the shared @karatala/ui UiKeycap. The Rachana key tones come from --ui-keycap-* of its theme.
  import type { ComponentProps } from "svelte";
  import UiKeycap from "@karatala/ui/UiKeycap.svelte";
  let props: ComponentProps<typeof UiKeycap> = $props();
</script>

<UiKeycap {...props} />
