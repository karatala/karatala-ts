<script lang="ts">
  import { useKomandirUiHost } from "./host";
  import UiButton from "./UiButton.svelte";
  import UiMiniPopup from "./UiMiniPopup.svelte";
  import ColorPickerCore from "./internal/ColorPickerCore.svelte";
  import type { ColorSampler } from "./color-sampler.ts";
  const { message } = useKomandirUiHost();
  let { value, label, class: className = "", draggable = false, colorSampler, onChange, onPreview }: { value: string; label: string; class?: string; draggable?: boolean; colorSampler?: ColorSampler; onChange(value: string): void; onPreview?: (value: string) => void } = $props();
</script>

<ColorPickerCore {value} {label} {onChange} {onPreview} {colorSampler} {draggable} translate={message}>
  {#snippet trigger(control)}
    <UiButton class={`ui-color-picker ${className}`} style={`--color-picker-value:${control.color}`} aria-label={`${label}: ${value}`} title={`${label}: ${value}`} aria-haspopup="dialog" aria-expanded={control.open} onclick={control.toggle}><span class="color-picker-swatch" aria-hidden="true"></span></UiButton>
  {/snippet}
  {#snippet popup(surface)}
    <UiMiniPopup title={surface.label} trigger={surface.trigger} initialFocus={surface.initialFocus} showHeader={false} pending={surface.busy} class="color-picker-popup" onClose={surface.close} onFocusReturn={surface.returnFocus}>
      {@render surface.content()}
    </UiMiniPopup>
  {/snippet}
</ColorPickerCore>
