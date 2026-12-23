<script lang="ts">
  import UiHelpButton from "@karatala/ui/UiHelpButton.svelte";

  // A thin wrapper over the shared UiHelpButton. It keeps only the Rachana name. It has no settings-control class, because that class would override the muted color.
  let { label, sections }: { label: string; sections: { title: string; text: string }[] } = $props();
</script>

<UiHelpButton {label} {sections} />
