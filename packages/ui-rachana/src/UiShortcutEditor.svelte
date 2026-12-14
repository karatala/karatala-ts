<script lang="ts">
  // Rachana name for the shared @karatala/ui ShortcutEditor, with the Rachana translation. See that component for the behavior.
  import type { ComponentProps } from "svelte";
  import ShortcutEditor from "@karatala/ui/ShortcutEditor.svelte";
  import { useTranslation } from "./host";
  let props: Omit<ComponentProps<typeof ShortcutEditor>, "translate"> = $props();
  const { translate } = useTranslation();
</script>

<ShortcutEditor {...props} {translate} />