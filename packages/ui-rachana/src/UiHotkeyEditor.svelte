<script lang="ts">
  // Rachana name for the shared @karatala/ui UiHotkeyEditor, with the Rachana translation. See that component for the behavior.
  import type { ComponentProps } from "svelte";
  import UiHotkeyEditor from "@karatala/ui/UiHotkeyEditor.svelte";
  import { useTranslation } from "./host";
  let props: Omit<ComponentProps<typeof UiHotkeyEditor>, "translate"> = $props();
  const { translate } = useTranslation();
</script>

<UiHotkeyEditor {...props} {translate} />