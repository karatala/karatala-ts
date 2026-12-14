<script lang="ts">
  import { useKomandirUiHost } from "./host";
  const { message: localize } = useKomandirUiHost();
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";

  let { message }: { message: string } = $props();
</script>

<Button variant="icon" filled={false} class="ui-help-button" label={localize("Help")} data-tooltip={message} data-tooltip-toggle data-hold-context>
  <Icon name="toolbar.properties" size={15} />
</Button>
