<script lang="ts">
  import "./controls.css";
  import ButtonBody from "./internal/Button.svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";

  interface Props extends HTMLButtonAttributes {
    plain?: boolean;
    tone?: "default" | "primary" | "danger";
    /** Accessible name; required for a button without visible text. */
    label?: string;
    /** Square icon-only shape with centered contents. */
    icon?: boolean;
    /** Transparent icon button surface. */
    ghost?: boolean;
  }
  let { type = "button", children, class: className = "", plain = false, tone = "default", label, icon = false, ghost = false, ...attributes }: Props = $props();
  const classes = $derived(`${icon ? "ui-icon-button" : ""}${icon && ghost ? " ui-icon-button-ghost" : ""} ${className}`.trim());
</script>

<ButtonBody {...attributes} aria-label={label ?? attributes["aria-label"]} {type} {plain} {tone} class={classes}>
  {@render children?.()}
</ButtonBody>
