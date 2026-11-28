<script lang="ts">
  import UiButton from "./UiButton.svelte";
  let { label, sections, path, size, iconSize }: { label: string; sections: { title: string; text: string }[]; path?: string; size?: number; iconSize?: number } = $props();
</script>

<UiButton class="settings-control" variant="icon" text={path ? undefined : "?"} {path} {size} {iconSize} {label} data-ui-help={JSON.stringify(sections)} />
