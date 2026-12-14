<script lang="ts">
  // Rachana name for the shared @karatala/ui Switch. text="" shows only the track, like Switch compact.
  import Switch from "@karatala/ui/Switch.svelte";
  let { checked, label, text = label, title, disabled = false, onchange }: { checked: boolean; label: string; text?: string; title?: string; disabled?: boolean; onchange: (checked: boolean) => void } = $props();
</script>

<Switch {checked} {label} {text} compact={!text} {title} {disabled} onChange={onchange} />