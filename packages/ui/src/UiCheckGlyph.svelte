<script lang="ts">
  // The one check symbol for check buttons and for the current item of a dropdown list: a stroked line, the same as in the Rachana checkbox button.
  let { size = 14, mixed = false }: { size?: number; mixed?: boolean } = $props();
</script>

<svg class="ui-check-glyph" aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" focusable="false"><path style="fill: none; stroke: currentColor; stroke-width: 2.75; stroke-linecap: round; stroke-linejoin: round" d={mixed ? "M6 12H18" : "M5 12.5L9.75 17.25L19 7"} /></svg>

<style>
  svg { display: block; flex: none; }
</style>
