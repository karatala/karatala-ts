<script lang="ts">
  import UiTextInput from "./UiTextInput.svelte";
  import type { Snippet } from "svelte";
  import { useTranslation } from "./host";
  import UiSegmentedGroup from "./UiSegmentedGroup.svelte";
  import UiCheckboxButton from "./UiCheckboxButton.svelte";
  import { uiIcons } from "./icons";

  let { query = $bindable(""), favoritesOnly = $bindable(false), searchLabel, showSearch = true, searchInput = $bindable(), children, trailing, onchange }: {
    query?: string;
    favoritesOnly?: boolean;
    searchLabel: string;
    showSearch?: boolean;
    searchInput?: HTMLInputElement;
    children: Snippet;
    trailing?: Snippet;
    onchange?: () => void;
  } = $props();
  const language = useTranslation();
</script>

<div class="instrument-source-filter">
  <UiSegmentedGroup label={searchLabel}>
    {@render children()}
  </UiSegmentedGroup>
</div>
<div class="instrument-search">
  {#if showSearch}
    <UiTextInput bind:input={searchInput} type="search" bind:value={query} placeholder={searchLabel} aria-label={searchLabel} oninput={() => onchange?.()} />
  {/if}
  <UiCheckboxButton class="instrument-favorites-filter" compact path={uiIcons.star} text={language.translate("only")} label={language.translate("Favorites only")} title={language.translate("Favorites only")} checked={favoritesOnly} onchange={checked => { favoritesOnly = checked; onchange?.(); }} />
  {#if trailing}
    {@render trailing()}
  {/if}
</div>

<style>
  /* 2 px room above the source tabs, so a scroll area does not cut their rise on hover. */
  .instrument-source-filter { padding-top: 2px; }
</style>
