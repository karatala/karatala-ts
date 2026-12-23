<script lang="ts" generics="Mode extends string">
  import { onMount } from "svelte";
  import type { AppThemePalette, AppThemeSelection } from "@karatala/karatala-ts/app-theme";
  import UiConfirmPopover from "./UiConfirmPopover.svelte";
  import UiDropdown from "./UiDropdown.svelte";
  import type { ThemeList } from "./theme-list.ts";
  import { themeChanged } from "./theme-selection.ts";

  // The theme choice of an application: its built-in themes, then the user's own themes. Colors that are not saved as a theme are the entry "Own colors".
  let { label, selection, modes, modeFor, list, russian = false, onChange }: { label: string; selection: AppThemeSelection<Mode>; modes: readonly { value: Mode; label: string }[]; modeFor(palette: AppThemePalette): Mode; list: ThemeList; russian?: boolean; onChange(selection: AppThemeSelection<Mode>): void } = $props();
  const translate = (english: string, russianText: string) => russian ? russianText : english;
  const own = $derived($list.themes.find(theme => theme.name === selection.name));
  const changed = $derived(themeChanged(selection, own, modeFor));
  const value = $derived(own ? `own:${own.name}` : Object.keys(selection.colors).length ? "colors" : `mode:${selection.mode}`);
  let root = $state<HTMLSpanElement>();
  let waiting = $state<{ value: string; left: number; top: number } | null>(null);
  onMount(() => { void list.reload().catch(error => console.warn(error)); });

  function apply(choice: string): void {
    waiting = null;
    const theme = $list.themes.find(candidate => `own:${candidate.name}` === choice);
    const mode = modes.find(candidate => `mode:${candidate.value}` === choice);
    if (theme) onChange({ mode: modeFor(theme.base), colors: { ...theme.colors }, name: theme.name });
    else if (mode) onChange({ mode: mode.value, colors: {} });
  }
  function choose(choice: string): void {
    if (choice === value) return;
    const bounds = root?.getBoundingClientRect();
    if (changed && bounds) waiting = { value: choice, left: bounds.left, top: bounds.bottom + 4 };
    else apply(choice);
  }
  function focusTrigger(): void { root?.querySelector("button")?.focus({ preventScroll: true }); }
</script>

<span class="ui-theme-select" bind:this={root}>
  <UiDropdown {label} {value} options={[
    ...modes.map(mode => ({ value: `mode:${mode.value}`, label: mode.label })),
    ...$list.themes.map(theme => ({ value: `own:${theme.name}`, label: theme === own && changed ? `${theme.name} (${translate("changed", "изменена")})` : theme.name })),
    ...(value === "colors" ? [{ value: "colors", label: translate("Own colors, not saved", "Свои цвета, не сохранены") }] : []),
  ]} onChange={choose} />
</span>
{#if waiting}
  <UiConfirmPopover label={translate("Colors are not saved", "Цвета не сохранены")} message={translate("Your color changes will be lost. To keep them, save them in the theme editor first.", "Изменения цветов пропадут. Чтобы их оставить, сначала сохраните тему в редакторе тем.")} confirmLabel={translate("Change theme", "Сменить тему")} cancelLabel={translate("Cancel", "Отмена")} left={waiting.left} top={waiting.top} trigger={root ?? null} pending={false} error="" onConfirm={() => apply(waiting!.value)} onClose={() => { waiting = null; }} onFocusReturn={focusTrigger} />
{/if}

<style>
  .ui-theme-select { display: grid; min-width: 0; }
</style>
