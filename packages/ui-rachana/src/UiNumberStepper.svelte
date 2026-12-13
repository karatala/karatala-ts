<script lang="ts">
  import type { ComponentProps } from "svelte";
  import NumberStepper from "@karatala/ui-komandir/NumberStepper.svelte";
  import { useTranslation } from "./host";
  type Props = Omit<ComponentProps<typeof NumberStepper>, "translate">;
  let { value = $bindable(), ...props }: Props = $props();
  const language = useTranslation();
</script>

<!-- Rachana name and translation over the shared KoMandir number field. -->
<NumberStepper bind:value {...props} translate={(text, values) => language.translate(text, values)} />