<script lang="ts">
  // Rachana name and defaults for the shared @karatala/ui UiCheckButton: the caption is centered and the button fills the width.
  import type { ComponentProps } from "svelte";
  import UiCheckButton from "@karatala/ui/UiCheckButton.svelte";
  type Props = { onchange: (checked: boolean, event: MouseEvent) => void } & Omit<ComponentProps<typeof UiCheckButton>, "onChange" | "onchange">;
  let { compact = false, fill = !compact, onchange, ...buttonProps }: Props = $props();
</script>

<UiCheckButton {...buttonProps} {compact} {fill} onChange={onchange} />
