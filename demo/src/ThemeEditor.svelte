<script lang="ts">
  import { onMount } from "svelte";
  import { swatchDrag } from "./swatch-drag";
  import ColorPicker from "@karatala/ui-komandir/ColorPicker.svelte";
  import { browserColorSampler } from "@karatala/ui-komandir/color-sampler.ts";
  import UiNumberStepper from "@karatala/ui-rachana/UiNumberStepper.svelte";
  import { colorRoles, colorParts, radiusRoles, type ThemeSettings } from "./theme-editing";
  let { variant, palette, label }: { variant: string; palette: string; label: string } = $props();
  let preview = $state<HTMLIFrameElement>();
  let settings = $state<ThemeSettings>({ colors: {}, radii: {} });
  let height = $state(620);
  const colorSampler = browserColorSampler();
  function send(next = settings) { preview?.contentWindow?.postMessage({ type: "karatala-theme-edit", ...$state.snapshot(next) }, window.location.origin); }
  function color(key: string, value: string) { settings = { ...settings, colors: { ...settings.colors, [key]: value } }; send(); }
  function radius(key: string, value: number) { settings = { ...settings, radii: { ...settings.radii, [key]: value } }; send(); }
  function read() { preview?.contentWindow?.postMessage({ type: "karatala-theme-read" }, window.location.origin); }
  onMount(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== preview?.contentWindow || !event.data || typeof event.data !== "object") return;
      if (event.data.type === "karatala-theme-height" && Number.isFinite(event.data.height)) height = Math.max(200, Math.min(2000, event.data.height));
      if (event.data.type === "karatala-theme-settings" && event.data.colors && event.data.radii && colorRoles.every(role => colorParts.every(part => /^#[\da-f]{6}$/i.test(event.data.colors[`${role.key}-${part}`]))) && radiusRoles.every(role => Number.isFinite(event.data.radii[role]))) settings = { colors: event.data.colors, radii: event.data.radii };
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  });
</script>

<article class="theme-example" aria-label={`${label} experiment`}>
  <div class="theme-heading"><h3>{label}</h3><a href={`/theme-preview/${variant}?palette=${palette}`} target="_blank" rel="noopener">Open for comments ↗</a></div>
  <div class="theme-editing-controls" data-appearance="shared-fields" class:ready={Object.keys(settings.colors).length === 12}>
    <table aria-label={`${label} colors`}><thead><tr><th></th>{#each colorRoles as role}<th scope="col">{role.label}</th>{/each}</tr></thead><tbody>
      {#each colorParts as part}<tr><th scope="row">{part === "text" ? "Text" : "Fill"}</th>{#each colorRoles as role}<td><div class="theme-swatch" use:swatchDrag={{ value: settings.colors[`${role.key}-${part}`] ?? "#000000", copy: value => color(`${role.key}-${part}`, value) }} role="group" aria-label={`${label} ${role.label} ${part} copy target`}><ColorPicker label={`${label} ${role.label} ${part}`} value={settings.colors[`${role.key}-${part}`] ?? "#000000"} draggable {colorSampler} onPreview={value => color(`${role.key}-${part}`, value)} onChange={value => color(`${role.key}-${part}`, value)} /></div></td>{/each}</tr>{/each}
    </tbody></table>
    <div class="radius-grid" aria-label={`${label} corners`}>{#each radiusRoles as role}<label><span>{role}</span><UiNumberStepper label={`${label} ${role} radius`} value={settings.radii[role] ?? 0} min={0} max={24} suffix="px" field={{ oninput: event => { const input = event.currentTarget; if (input.validity.valid && Number.isFinite(input.valueAsNumber)) radius(role, input.valueAsNumber); } }} onchange={value => radius(role, value)} /></label>{/each}</div>
  </div>
  <iframe bind:this={preview} title={`${variant} ${palette} theme example`} src={`/theme-preview/${variant}?palette=${palette}&compact=1`} style:height={`${height}px`} onload={read}></iframe>
</article>

<style>
  .theme-example { min-width: 0; margin-bottom: 14px; padding: 10px; border-radius: var(--ui-corner-radius, 6px); background: #303743; }
  .theme-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 26px; font-size: 11px; }
  h3 { margin: 0; font-size: 13px; font-weight: 600; }
  .theme-editing-controls { display: flex; flex-wrap: wrap; align-items: start; gap: 8px 16px; padding-block: 4px 10px; font: 12px/1.35 Tahoma, "Segoe UI", sans-serif; }
  .theme-editing-controls:not(.ready) { visibility: hidden; }
  .theme-editing-controls :global(.ui-number-stepper .ui-button) { background: transparent; }
  .radius-grid :global(.ui-number-stepper) { width: 100%; min-width: 0; }
  .radius-grid :global(.ui-number-stepper .ui-button) { display: none; }
  .radius-grid :global(.ui-number-stepper input) { --theme-workbench-input: transparent; background: transparent; }
  table { border-collapse: separate; border-spacing: 3px; font-size: 10px; }
  th { padding: 0 2px; font-weight: 400; text-align: center; color: #aab3c3; }
  td { padding: 0; text-align: center; }
  .theme-swatch { display: flex; border-radius: 4px; touch-action: none; }
  .theme-swatch:global(.is-color-dragging) { opacity: .6; }
  .theme-swatch :global(button) { cursor: copy; }
  .theme-swatch:global(.is-drop-target) { outline: 2px solid var(--theme-workbench-accent); outline-offset: 2px; }
  .radius-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 4px; width: 100%; }
  label { display: grid; gap: 2px; min-width: 0; font-size: 10px; color: #c6ccd6; }
  iframe { display: block; width: 100%; border: 0; }
</style>
