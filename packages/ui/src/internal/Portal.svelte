<script lang="ts">
  import type { Snippet } from "svelte";
  import { portal } from "../portal.ts";
  import { provideButtonSurface } from "../button-surface.ts";

  let { children, to = "body" }: { children: Snippet; to?: string } = $props();
  // A popup is not part of the surface of the group that opened it.
  provideButtonSurface(false);
</script>

<div use:portal={to} data-ui-portal style="display:contents">
  {@render children()}
</div>
