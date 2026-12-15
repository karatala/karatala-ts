<script lang="ts">
  import { useKomandirUiHost } from "./host";
  const { message: localize } = useKomandirUiHost();
  import UiButton from "./UiButton.svelte";
  import UiIcon from "./UiIcon.svelte";

  let { message }: { message: string } = $props();
</script>

<UiButton variant="icon" filled={false} class="ui-help-button" label={localize("Help")} data-tooltip={message} data-tooltip-toggle data-hold-context>
  <UiIcon name="toolbar.properties" size={15} />
</UiButton>
