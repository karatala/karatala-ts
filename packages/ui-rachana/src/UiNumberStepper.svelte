<script lang="ts">
  import type { ComponentProps } from "svelte";
  import UiNumberStepper from "@karatala/ui/UiNumberStepper.svelte";
  import { useTranslation } from "./host";
  type Props = Omit<ComponentProps<typeof UiNumberStepper>, "translate">;
  let { value = $bindable(), ...props }: Props = $props();
  const language = useTranslation();
</script>

<!-- Rachana name and translation over the shared KoMandir number field. -->
<UiNumberStepper bind:value {...props} translate={(text, values) => language.translate(text, values)} />