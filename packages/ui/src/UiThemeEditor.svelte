<script lang="ts" generics="Mode extends string">
  import { onMount, untrack } from "svelte";
  import { THEME_TOKEN_GROUPS, formatThemeFile, ownThemeTokens, sameThemeName, themeNameProblem, MAX_THEME_FILE_LENGTH, MAX_THEME_NAME_LENGTH, type AppThemePalette, type AppThemeSelection, type ThemeColorGroup, type ThemeTokenColors } from "@karatala/karatala-ts/app-theme";
  import { provideKomandirUiHost, useKomandirUiHost } from "./host";
  import UiButton from "./UiButton.svelte";
  import UiConfirmPopover from "./UiConfirmPopover.svelte";
  import UiTextInput from "./UiTextInput.svelte";
  import UiThemeColorList from "./UiThemeColorList.svelte";
  import UiThemeSelect from "./UiThemeSelect.svelte";
  import UiWindowDialog from "./UiWindowDialog.svelte";
  import type { ThemeList } from "./theme-list.ts";
  import { themeChanged } from "./theme-selection.ts";

  // The theme editor of every application, in its own window over the application. A change shows in the application at once: onPreview shows colors that are not chosen yet, onPreview(null) shows the active theme again, onChange stores the active theme.
  let { selection, modes, paletteOf, modeFor, list, groups = THEME_TOKEN_GROUPS, colorsOf = ownThemeTokens, russian = false, stateKey, framed = true, canExport = true, onExport, onPreview, onChange, onClose }: {
    selection: AppThemeSelection<Mode>;
    modes: readonly { value: Mode; label: string }[];
    /** The theme that a mode shows now, also for Auto. */
    paletteOf(mode: Mode): AppThemePalette;
    modeFor(palette: AppThemePalette): Mode;
    list: ThemeList;
    groups?: readonly ThemeColorGroup[];
    /** All colors of a base theme with the changed colors over them, also the colors of the application's own groups. */
    colorsOf?(base: AppThemePalette, colors: Readonly<ThemeTokenColors>): ThemeTokenColors;
    russian?: boolean;
    stateKey?: string;
    /** False when the application shows the editor in a window of its own. */
    framed?: boolean;
    /** False where the application cannot save a downloaded file, for example in an Android web view. */
    canExport?: boolean;
    /** Saves the copy where the user chooses and returns the file name, or null after Cancel. Without it the browser downloads the file. */
    onExport?(fileName: string, text: string): Promise<string | null>;
    onPreview(selection: AppThemeSelection<Mode> | null): void;
    onChange(selection: AppThemeSelection<Mode>): void;
    onClose?(): void;
  } = $props();
  const translate = (english: string, russianText: string) => russian ? russianText : english;
  const windowTexts: Record<string, string> = { "Move window: drag or use arrow keys": "Переместить окно: тяните или используйте стрелки", "Resize window: drag or use arrow keys": "Изменить размер окна: тяните или используйте стрелки", "Restore window size": "Вернуть размер окна", Maximize: "Развернуть", Close: "Закрыть" };
  const host = useKomandirUiHost();
  provideKomandirUiHost({ ...host, message: (text, values) => russian && windowTexts[text] ? windowTexts[text] : host.message(text, values) });

  const base = $derived(paletteOf(selection.mode));
  const values = $derived(colorsOf(base, selection.colors));
  const own = $derived($list.themes.find(theme => theme.name === selection.name));
  const changed = $derived(themeChanged(selection, own, modeFor));
  let name = $state(untrack(() => selection.name ?? ""));
  let status = $state("");
  let failed = $state(false);
  let busy = $state(false);
  let removing = $state<{ left: number; top: number } | null>(null);
  let removeButton = $state<HTMLSpanElement>();
  let fileInput = $state<HTMLInputElement>();
  const trimmedName = $derived(name.trim());
  const sameName = $derived($list.themes.find(theme => sameThemeName(theme.name, trimmedName)));
  const canSave = $derived(!busy && !!trimmedName && (changed || !own || trimmedName !== own.name));
  const problem = $derived($list.problems.join("\n"));

  onMount(() => () => onPreview(null));
  /** The last draft of a color picker must not stay over the chosen theme. */
  function commit(next: AppThemeSelection<Mode>): void { onChange(next); onPreview(null); }
  function change(next: AppThemeSelection<Mode>): void { status = ""; failed = false; commit(next); }
  /** Own colors belong to one base theme, so Auto becomes the theme that it shows now. */
  function withColors(colors: ThemeTokenColors): AppThemeSelection<Mode> { return { ...selection, mode: modeFor(base), colors }; }
  function reset(colorName: string): void {
    const { [colorName]: _removed, ...colors } = selection.colors;
    change(withColors(colors));
  }
  function choose(next: AppThemeSelection<Mode>): void { name = next.name ?? ""; change(next); }
  function undo(): void { change(own ? { mode: modeFor(own.base), colors: { ...own.colors }, name: own.name } : { mode: selection.mode, colors: {} }); }
  async function run(action: () => Promise<string>): Promise<void> {
    if (busy) return;
    busy = true;
    status = "";
    try { status = await action(); failed = false; }
    catch (error) { status = error instanceof Error ? error.message : String(error); failed = true; }
    finally { busy = false; }
  }
  function save(): void {
    if (!canSave) return;
    const problemText = themeNameProblem(trimmedName);
    if (problemText) { failed = true; status = russian ? `Нельзя назвать тему «${trimmedName}». Нужно 1-${MAX_THEME_NAME_LENGTH} символов без \\ / : * ? " < > |, например «Моя тема».` : problemText; return; }
    const theme = { name: trimmedName, base, colors: { ...selection.colors } };
    void run(async () => {
      await list.save(theme);
      commit({ mode: modeFor(base), colors: theme.colors, name: theme.name });
      return translate(`Theme "${theme.name}" is saved.`, `Тема «${theme.name}» сохранена.`);
    });
  }
  function askRemove(): void {
    const bounds = removeButton?.getBoundingClientRect();
    if (bounds) removing = { left: bounds.left, top: bounds.bottom + 4 };
  }
  function remove(): void {
    const removed = own?.name;
    removing = null;
    if (removed) void run(async () => {
      await list.remove(removed);
      const { name: _name, ...rest } = selection;
      commit(rest);
      name = "";
      return translate(`Theme "${removed}" is deleted. Its colors stay until you choose another theme.`, `Тема «${removed}» удалена. Её цвета останутся, пока вы не выберете другую тему.`);
    });
  }
  function importFile(event: Event & { currentTarget: HTMLInputElement }): void {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) void run(async () => {
      const theme = await list.add(file.name.replace(/\.[^.]+$/, "").trim(), await file.slice(0, MAX_THEME_FILE_LENGTH * 4 + 1).text());
      choose({ mode: modeFor(theme.base), colors: { ...theme.colors }, name: theme.name });
      return translate(`Theme "${theme.name}" is added.`, `Тема «${theme.name}» добавлена.`);
    });
  }
  function exportFile(): void {
    const fileName = `${own?.name ?? translate("My theme", "Моя тема")}.ini`, text = formatThemeFile({ base, colors: selection.colors });
    if (onExport) {
      void run(async () => {
        const savedName = await onExport(fileName, text);
        return savedName === null ? "" : translate(`The copy is saved: ${savedName}`, `Копия сохранена: ${savedName}`);
      });
      return;
    }
    const link = document.createElement("a"), address = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    link.href = address;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(address), 60_000);
  }
</script>

{#snippet content()}
  <div class="ui-theme-editor">
    <div class="ui-theme-editor-controls">
      <UiThemeSelect label={translate("Theme", "Тема")} {selection} {modes} {modeFor} {list} {russian} onChange={choose} />
      <UiButton disabled={!changed || busy} onclick={undo}>{translate("Undo changes", "Отменить изменения")}</UiButton>
      <UiTextInput bind:value={name} maxlength={MAX_THEME_NAME_LENGTH} aria-label={translate("Theme name", "Название темы")} placeholder={translate("Theme name, for example My theme", "Название темы, например Моя тема")} onkeydown={(event: KeyboardEvent) => { if (event.key === "Enter") { event.preventDefault(); save(); } }} />
      <UiButton tone="primary" disabled={!canSave} onclick={save}>{sameName && sameName !== own ? translate("Replace theme", "Заменить тему") : translate("Save theme", "Сохранить тему")}</UiButton>
    </div>
    <div class="ui-theme-editor-files">
      <UiButton disabled={busy} onclick={() => fileInput?.click()}>{translate("Add from file…", "Добавить из файла…")}</UiButton>
      {#if canExport}<UiButton disabled={busy} onclick={exportFile}>{translate("Save a copy…", "Сохранить копию…")}</UiButton>{/if}
      <span bind:this={removeButton}><UiButton disabled={!own || busy} onclick={askRemove}>{translate("Delete theme", "Удалить тему")}</UiButton></span>
      <input bind:this={fileInput} type="file" accept=".ini,text/plain" hidden onchange={importFile} />
    </div>
    <p class="ui-theme-editor-status" class:is-error={failed || (!status && problem)} role="status" title={status || problem}>{status || problem || (changed ? translate("The changes are not saved in a theme.", "Изменения не сохранены в тему.") : "")}</p>
    <div class="ui-theme-editor-colors">
      <UiThemeColorList {groups} {values} changed={selection.colors} {russian} onPreview={(colorName, color) => onPreview(withColors({ ...selection.colors, [colorName]: color }))} onChange={(colorName, color) => change(withColors({ ...selection.colors, [colorName]: color.toLowerCase() }))} onReset={reset} onHighlight={colorName => onPreview(colorName ? withColors({ ...selection.colors, [colorName]: "#ff00ff" }) : null)} />
    </div>
  </div>
{/snippet}
{#if framed}
  <UiWindowDialog title={translate("Theme editor", "Редактор тем")} {stateKey} initialSize={{ width: 480, height: 640 }} nonModal onClose={() => onClose?.()}>{@render content()}</UiWindowDialog>
{:else}
  {@render content()}
{/if}
{#if removing && own}
  <UiConfirmPopover label={translate("Delete theme", "Удалить тему")} message={translate(`The file of the theme "${own.name}" will be deleted. This cannot be undone.`, `Файл темы «${own.name}» будет удалён. Это нельзя отменить.`)} confirmLabel={translate("Delete", "Удалить")} cancelLabel={translate("Cancel", "Отмена")} left={removing.left} top={removing.top} trigger={removeButton ?? null} pending={false} error="" onConfirm={remove} onClose={() => { removing = null; }} onFocusReturn={() => removeButton?.querySelector("button")?.focus({ preventScroll: true })} />
{/if}

<style>
  .ui-theme-editor { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto auto minmax(0, 1fr); gap: 8px; box-sizing: border-box; height: 100%; padding: 8px 10px; }
  .ui-theme-editor-controls { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 6px; }
  .ui-theme-editor-files { display: flex; flex-wrap: wrap; gap: 6px; }
  .ui-theme-editor-status { height: 3em; margin: 0; overflow: auto; line-height: 1.5; white-space: pre-line; color: var(--karatala-color-muted); }
  .ui-theme-editor-status.is-error { color: var(--karatala-color-danger-text); }
  .ui-theme-editor-colors { overflow: auto; overscroll-behavior: contain; }
</style>
