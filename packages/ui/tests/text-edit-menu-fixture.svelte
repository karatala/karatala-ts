<script lang="ts">
  import { textEditTarget, type TextEditTarget } from "@karatala/karatala-ts/dom-input";
  import UiTextEditMenu from "../src/UiTextEditMenu.svelte";
  // The usual application code: the state of the menu is cleared when the menu closes.
  let menu = $state.raw<{ target: TextEditTarget }>();
</script>

<input value="one two" oncontextmenu={event => { const target = textEditTarget(event.target); if (target) menu = { target }; }} />
{#if menu}
  <UiTextEditMenu target={menu.target} left={0} top={0} onClose={() => menu = undefined} />
{/if}
