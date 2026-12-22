<script lang="ts">
  // Rachana name for the shared @karatala/ui UiHotkeyHint with the Rachana text form of the shortcuts.
  import UiHotkeyHint from "@karatala/ui/UiHotkeyHint.svelte";
  let { value }: { value: string } = $props();
</script>

<UiHotkeyHint {value} />
