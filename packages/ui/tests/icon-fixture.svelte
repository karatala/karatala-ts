<script lang="ts">
  import UiIcon from "../src/UiIcon.svelte";
  import { provideKomandirUiHost } from "../src/host.ts";
  let { value }: { value?: string } = $props();
  provideKomandirUiHost({ themedIcon: () => ({ url: "/theme-extension.png" }), commandIconUrl: () => "/custom-icon.png" });
</script>

<UiIcon name="fileEntries.file" themeKey="extension:.exe" applicationUrl="/application.png" {value} />
