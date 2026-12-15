<script lang="ts">
  // Rachana name for the shared @karatala/ui UiSwitch. text="" shows only the track, like UiSwitch compact.
  import UiSwitch from "@karatala/ui/UiSwitch.svelte";
  let { checked, label, text = label, title, disabled = false, onchange }: { checked: boolean; label: string; text?: string; title?: string; disabled?: boolean; onchange: (checked: boolean) => void } = $props();
</script>

<UiSwitch {checked} {label} {text} compact={!text} {title} {disabled} onChange={onchange} />