<script module lang="ts">
  /** Sort key of a #rrggbb color: greys first by lightness, then colors by hue and lightness. */
  function colorKey(color: string): [number, number, number] {
    const [red, green, blue] = [1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16) / 255) as [number, number, number];
    const high = Math.max(red, green, blue), low = Math.min(red, green, blue), lightness = (high + low) / 2, delta = high - low;
    if (delta < 0.08) return [0, lightness, 0];
    return [1, high === red ? ((green - blue) / delta + 6) % 6 : high === green ? (blue - red) / delta + 2 : (red - green) / delta + 4, lightness];
  }
</script>

<script lang="ts">
  import type { ThemeColorGroup, ThemeColorItem } from "@karatala/karatala-ts/app-theme";
  import UiButton from "./UiButton.svelte";
  import UiColorPicker from "./UiColorPicker.svelte";
  import UiSegmentedControl from "./UiSegmentedControl.svelte";

  // The colors of a theme, one row each. While the pointer is on a swatch, onHighlight tells the owner to show that color as #ff00ff, so the elements that use it are easy to find.
  let { groups, values, changed, russian = false, onPreview, onChange, onReset, onHighlight }: { groups: readonly ThemeColorGroup[]; values: Readonly<Record<string, string>>; changed: Readonly<Record<string, string>>; russian?: boolean; onPreview(name: string, color: string): void; onChange(name: string, color: string): void; onReset(name: string): void; onHighlight(name: string | null): void } = $props();
  type Sort = "groups" | "color" | "group-color";
  let sort = $state<Sort>("groups");
  const pick = (text: readonly [string, string]) => text[russian ? 1 : 0];
  const sections = $derived.by(() => {
    if (sort === "groups") return groups.map(group => ({ title: pick(group.title), colors: group.colors }));
    if (sort === "color") return [{ title: russian ? "Все цвета" : "All colors", colors: byColor(groups.flatMap(group => group.colors)) }];
    return groups.map(group => ({ title: pick(group.title), colors: byColor(group.colors) }));
  });
  function byColor(colors: readonly ThemeColorItem[]): ThemeColorItem[] {
    const keys = new Map(colors.map(item => [item, colorKey(values[item.name] ?? "#000000")]));
    return [...colors].sort((left, right) => { const leftKey = keys.get(left)!, rightKey = keys.get(right)!; return leftKey[0] - rightKey[0] || leftKey[1] - rightKey[1] || leftKey[2] - rightKey[2]; });
  }
  /** Not while a picker is open: its own draft is on the screen then. */
  function highlight(name: string | null): void { if (!document.querySelector(".ui-color-picker[aria-expanded='true']")) onHighlight(name); }
</script>

<div class="ui-theme-colors">
  <UiSegmentedControl label={russian ? "Порядок цветов" : "Order of colors"} value={sort} options={[{ value: "groups", label: russian ? "Группы" : "Groups" }, { value: "color", label: russian ? "Цвет" : "Color" }, { value: "group-color", label: russian ? "Группа + цвет" : "Group + color" }]} onChange={next => { sort = next; }} />
  {#each sections as section (section.title)}
    <h4>{section.title}</h4>
    {#each section.colors as item (item.name)}
      {@const title = item.text ? pick(item.text) : item.name}
      <div class="ui-theme-color" class:is-changed={item.name in changed} title={`${item.name}: ${pick(item.note)}`}>
        <span class="ui-theme-swatch" role="presentation" onpointerdown={() => highlight(null)} onpointerenter={event => { if (event.pointerType === "mouse") highlight(item.name); }} onpointerleave={event => { if (event.pointerType === "mouse") highlight(null); }}><UiColorPicker label={`${title}: ${pick(item.note)}`} value={values[item.name] ?? "#000000"} onPreview={color => onPreview(item.name, color)} onChange={color => onChange(item.name, color)} /></span>
        <span class="ui-theme-color-name">{title}</span>
        <span class="ui-theme-color-note">{pick(item.note)}</span>
        <UiButton label={russian ? `Вернуть цвет: ${title}` : `Reset color: ${title}`} disabled={!(item.name in changed)} onclick={() => onReset(item.name)}>↺</UiButton>
      </div>
    {/each}
  {/each}
</div>

<style>
  .ui-theme-colors { display: grid; align-content: start; gap: 2px; min-width: 0; container-type: inline-size; }
  h4 { margin: 12px 0 4px; font: inherit; font-weight: var(--ui-weight-strong); }
  .ui-theme-color { display: grid; grid-template-columns: auto minmax(90px, 150px) minmax(0, 1fr) auto; align-items: center; gap: 6px; padding: 1px 2px; border-radius: 4px; }
  .ui-theme-color.is-changed { background: color-mix(in srgb, currentColor 8%, transparent); }
  .ui-theme-swatch { display: inline-flex; padding: 1px; border-radius: 5px; background: color-mix(in srgb, currentColor 30%, transparent); }
  .ui-theme-color-name, .ui-theme-color-note { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .ui-theme-color-note { color: var(--karatala-color-muted); font-size: var(--ui-font-small, 12px); }
  @container (max-width: 300px) { .ui-theme-color { grid-template-columns: auto minmax(0, 1fr) auto; } .ui-theme-color-note { display: none; } }
</style>
