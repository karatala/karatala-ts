<script lang="ts">
  import Icon from "../src/Icon.svelte";
  import { provideKomandirUiHost } from "../src/host.ts";
  let { value }: { value?: string } = $props();
  provideKomandirUiHost({ themedIcon: () => ({ url: "/theme-extension.png" }), commandIconUrl: () => "/custom-icon.png" });
</script>

<Icon name="fileEntries.file" themeKey="extension:.exe" applicationUrl="/application.png" {value} />
