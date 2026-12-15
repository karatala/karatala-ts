<script lang="ts">
  import ColorPickerCore from "@karatala/ui/color-picker-core.svelte";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiMiniPopup from "./UiMiniPopup.svelte";
  import { useLanguage } from "./host";
  import type { ColorSampler } from "@karatala/ui/color-sampler.ts";
  let { value, label, class: className = "", draggable = false, colorSampler, onchange, onpreview }: { value: string; label: string; class?: string; draggable?: boolean; colorSampler?: ColorSampler; onchange(value: string): void; onpreview?: (value: string) => void } = $props();
  const language = useLanguage();
  let openingTrigger: HTMLElement | null = null;
  let keyboardOpened = $state(false);
  function open(event: MouseEvent, toggle: (event: MouseEvent) => void) { openingTrigger = event.currentTarget as HTMLElement; keyboardOpened = event.detail === 0; toggle(event); }
  function retainFocus(node: HTMLElement) {
    const origin = openingTrigger;
    const restore = keyboardOpened;
    return { destroy() { if (restore) requestAnimationFrame(() => { if (origin?.isConnected && node.ownerDocument.activeElement === node.ownerDocument.body) origin.focus({ preventScroll: true }); }); } };
  }
</script>

<ColorPickerCore {value} {label} {colorSampler} {draggable} onChange={onchange} onPreview={onpreview} translate={(text, values) => language.translate(text, values)}>
  {#snippet trigger(control)}
    <UiButton
      variant="icon"
      filled
      class={`ui-color-picker ${className}`}
      label={`${label}: ${value}`}
      title={`${label}: ${value}`}
      style={`--color-picker-value:${control.color}`}
      aria-haspopup="dialog"
      aria-expanded={control.open}
      onclick={event => open(event, control.toggle)}>
      <span class="color-picker-swatch" aria-hidden="true"></span>
    </UiButton>
  {/snippet}
  {#snippet popup(surface)}
    <UiMiniPopup
      open
      anchorElement={surface.trigger ?? undefined}
      label={surface.label}
      initialFocus={surface.initialFocus}
      restoreFocus={keyboardOpened}
      pending={surface.busy}
      width={320}
      class="color-picker-popup rachana-color-picker"
      onbeforeclose={surface.close}>
      <div class="picker-content" use:retainFocus>{@render surface.content()}</div>
    </UiMiniPopup>
  {/snippet}
</ColorPickerCore>

<style>
  .picker-content { display: flex; flex-direction: column; min-height: 0; }
  :global(.rachana-color-picker) {
    --karatala-color-background: var(--ui-surface);
    --karatala-color-surface: var(--ui-menu-surface);
    --karatala-color-text: var(--ui-text);
    --karatala-color-muted: var(--ui-text-muted);
    --karatala-color-control: var(--ui-segment-surface);
    --karatala-color-control-hover: var(--ui-segment-hover);
    --karatala-color-accent: var(--ui-accent-fill);
    --ui-font-normal: 12px;
    --ui-font-small: 11px;
  }
</style>
