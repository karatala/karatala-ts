<script lang="ts">
  // The one set of window button icons: Papirus icon theme, 16x16/actions/window-*.svg (GPL v3, see ICON-LICENSES.md). They do not follow the icon theme of the application.
  const paths = {
    minimize: "M5,10V12H11V10Z",
    maximize: "M7,4C7,4 7,6 9,6H9.5C9.777,6 10,6.223 10,6.5V7C10,9 12,9 12,9V5C12,4.446 11.554,4 11,4ZM4,7V11C4,11.554 4.446,12 5,12H9C9,12 9,10 7,10H6.5C6.223,10 6,9.777 6,9.5V9C5.9681,7.1377 4,7 4,7Z",
    restore: "M5,4C4.446,4 4,4.446 4,5V11C4,11.554 4.446,12 5,12H11C11.554,12 12,11.554 12,11V5C12,4.446 11.554,4 11,4ZM6.5,7H9.5C9.777,7 10,7.223 10,7.5V9.5C10,9.777 9.777,10 9.5,10H6.5C6.223,10 6,9.777 6,9.5V7.5C6,7.223 6.223,7 6.5,7Z",
    close: "M5,4C4.4477,4 4,4.4477 4,5C4,5.2652 4.1055,5.5195 4.293,5.707L10.293,11.707C10.48,11.895 10.735,12 11,12C11.552,12 12,11.552 12,11C12,10.735 11.895,10.48 11.707,10.293L5.707,4.293C5.5195,4.1055 5.2652,4 5,4ZM5,12C5.2652,12 5.5195,11.895 5.707,11.707L11.707,5.707C11.895,5.52 12,5.265 12,5C12,4.448 11.552,4 11,4C10.735,4 10.48,4.105 10.293,4.293L4.293,10.293C4.1055,10.48 4,10.735 4,11C4,11.552 4.4477,12 5,12Z",
  };
  let { name, size = 22 }: { name: keyof typeof paths; size?: number } = $props();
</script>

<svg class="ui-window-icon" viewBox="0 0 16 16" width={size} height={size} fill="currentColor" aria-hidden="true" focusable="false"><path d={paths[name]} /></svg>

<style>
  svg { display: block; flex: none; pointer-events: none; }
</style>
