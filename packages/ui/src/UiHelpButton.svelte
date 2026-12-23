<script lang="ts">
  import { useKomandirUiHost } from "./host";
  const { message: localize } = useKomandirUiHost();
  import UiButton from "./UiButton.svelte";
  import UiIcon from "./UiIcon.svelte";

  /** message is one plain text; sections are titled parts of a longer help. Give one of them. */
  let { message, sections, label }: { message?: string; sections?: { title: string; text: string }[]; label?: string } = $props();
</script>

<UiButton variant="icon" filled={false} class="ui-help-button" label={label ?? localize("Help")} data-tooltip={message} data-tooltip-toggle={message ? "" : undefined} data-hold-context={message ? "" : undefined} data-ui-help={sections && JSON.stringify(sections)}>
  <UiIcon name="toolbar.properties" size={15} />
</UiButton>

<style>
  /* Help has no button surface in any state; hover and focus change only the icon color. */
  :global(.ui-button.ui-icon-button.ui-help-button), :global(.ui-button.ui-icon-button.ui-help-button:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *)), :global(.ui-button.ui-icon-button.ui-help-button:active) { background: transparent; }
  :global(.ui-button.ui-help-button) { color: var(--karatala-color-muted); }
  :global(.ui-button.ui-help-button:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *)), :global(.ui-button.ui-help-button:focus-visible), :global(.ui-button.ui-help-button[aria-expanded="true"]) { color: var(--karatala-color-text); }
  :global(.ui-button.ui-button.ui-button.ui-icon-button.ui-icon-button.ui-help-button:is(:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *), :focus-visible)) { filter: none; }
</style>
