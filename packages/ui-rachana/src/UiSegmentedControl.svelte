<script lang="ts">
  import type { ComponentProps } from "svelte";
  import SharedSegmentedControl from "@karatala/ui/UiSegmentedControl.svelte";

  // A thin wrapper over the shared UiSegmentedControl. It keeps the Rachana props: icons and texts by value, showLabels and onchange. The segments are toggle buttons, because Rachana and Shravanam use the arrow keys as editor shortcuts, and they keep the gap of their container unless split is given.
  let { options, icons = {}, iconUrls = {}, texts = {}, showLabels = false, labelMode, split, onchange, ...props }: Omit<ComponentProps<typeof SharedSegmentedControl<string>>, "options" | "split" | "arrowKeys" | "scrollable" | "onChange"> & {
    options: readonly { label: string; value: string }[];
    icons?: Readonly<Record<string, string>>;
    iconUrls?: Readonly<Record<string, string>>;
    texts?: Readonly<Record<string, string>>;
    showLabels?: boolean;
    split?: boolean;
    onchange: (value: string) => void;
  } = $props();
  const segments = $derived(options.map(option => ({ value: option.value, label: option.label, path: icons[option.value], iconUrl: iconUrls[option.value], text: texts[option.value] })));
</script>

<SharedSegmentedControl {...props} options={segments} labelMode={labelMode ?? (showLabels ? "all" : "icons")} split={split ?? null} arrowKeys={false} scrollable={false} onChange={onchange} />
