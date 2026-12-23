<script lang="ts">
  import catalog from "./catalog.json";
  import Preview from "./Preview.svelte";
  import ThemePreview from "./ThemePreview.svelte";
  import { onMount, type Component } from "svelte";
  import StyleGuide from "./StyleGuide.svelte";
  import Decisions from "./Decisions.svelte";
  const pathname = window.location.pathname;
  const preview = pathname.startsWith("/preview/");
  const themePreview = pathname.startsWith("/theme-preview/");
  const themeMatrix = pathname === "/theme-matrix";
  const themeTokens = pathname === "/theme-tokens";
  const toolbarEditor = pathname === "/toolbar-editor";
  const matrixFrame = pathname.startsWith("/theme-matrix-frame/");
  let ThemeMatrix = $state<Component>();
  let ThemeMatrixFrame = $state<Component<{ variant: string; palette: string }>>();
  let ThemeTokens = $state<Component>();
  let ToolbarEditor = $state<Component>();
  onMount(() => {
    if (themeMatrix) void import("./ThemeMatrix.svelte").then(module => ThemeMatrix = module.default);
    if (themeTokens) void import("./ThemeTokens.svelte").then(module => ThemeTokens = module.default);
    if (toolbarEditor) void import("./ToolbarEditor.svelte").then(module => ToolbarEditor = module.default);
    if (matrixFrame) void import("./ThemeMatrixFrame.svelte").then(module => ThemeMatrixFrame = module.default);
  });
  const guide = pathname === "/guide";
  const decisionsPage = pathname === "/decisions";
  const buttonKinds = pathname === "/button-kinds";
  const route = pathname.replace(/^\/(?:preview\/)?/, "");
  const families: Record<string, string> = { buttons: "Buttons", colors: "Colors", checks: "Checkboxes & switches", numbers: "Numbers & sliders", selection: "Selection & dropdowns", windows: "Windows & overlays", menus: "Menus", help: "Help & shortcuts", tables: "Tables & rows", icons: "Icons", layout: "Fields & layout", startup: "Startup & recovery" };
  const variantLabels: Record<string, string> = { rachana: "Rachana", komandir: "KoMandir", bootstrap: "Independent DOM" };
  const previewUrl = (item: typeof catalog[number]) => item.variant === "bootstrap" ? "/startup-preview.html?state=error" : `/preview/${item.id}`;
  const family = route.startsWith("compare/") ? route.slice(8) : undefined;
  const selected = catalog.find(item => item.id === route);
  const examples = family ? groupVariants(catalog.filter(item => item.family === family)) : selected ? [[selected]] : [];
  function groupVariants(items: typeof catalog): (typeof catalog)[] {
    const aliases: Record<string, string> = { UiCheckboxButton: "CheckButton", UiSelect: "Dropdown", UiModalDialog: "WindowDialog", UiHelp: "HelpButton" };
    const groups = new Map<string, typeof catalog>();
    for (const item of items) {
      const key = aliases[item.name] ?? item.name.replace(/^Ui/, "");
      const group = groups.get(key) ?? [];
      group.push(item);
      groups.set(key, group);
    }
    return [...groups.values()];
  }
  let search = $state("");
  const visible = $derived(catalog.filter(item => `${item.name} ${item.variant}`.toLowerCase().includes(search.toLowerCase())));
  const title = buttonKinds ? "Button kinds" : decisionsPage ? "Решения по karatala-ts" : themeMatrix ? "All themes, all controls" : themeTokens ? "Theme tokens" : toolbarEditor ? "Toolbar editor (trial)" : guide ? "Component guide" : family ? families[family] : selected?.name ?? "Components";
</script>

<svelte:head><title>{themePreview || matrixFrame ? "Theme preview" : preview ? "Preview" : title} · Karatala</title></svelte:head>

{#if matrixFrame}
  {#if ThemeMatrixFrame}<ThemeMatrixFrame variant={pathname.split("/")[2]} palette={pathname.split("/")[3]} />{/if}
{:else if themePreview}
  <ThemePreview variant={pathname.split("/")[2]} />
{:else if preview}
  <Preview id={route} />
{:else}
  <div class="docs" class:is-theme-page={themeMatrix || themeTokens || toolbarEditor}>
    <aside class="sidebar">
      <a class="brand" href="/">karatala<span>Component library</span></a>
      <nav aria-label="Library guides"><a href="/guide" aria-current={guide ? "page" : undefined}>Component guide</a><a href="/theme-matrix" aria-current={themeMatrix ? "page" : undefined}>All themes, all controls</a><a href="/theme-tokens" aria-current={themeTokens ? "page" : undefined}>Theme tokens</a><a href="/toolbar-editor" aria-current={toolbarEditor ? "page" : undefined}>Toolbar editor (trial)</a><a href="/decisions" aria-current={decisionsPage ? "page" : undefined}>Решения</a><a href="/button-kinds" aria-current={buttonKinds ? "page" : undefined}>Button kinds</a></nav>
      <label class="search">Find a component<input type="search" bind:value={search} placeholder="Button, select, window…" /></label>
      <nav aria-label="Compare component families">
        <h2>Compare variants</h2>
        {#each Object.entries(families) as [key, label]}
          <a href={`/compare/${key}`} aria-current={family === key ? "page" : undefined}>{label}</a>
        {/each}
      </nav>
      {#each ["rachana", "komandir", "bootstrap"] as variant}
        <nav aria-label={`${variant} components`}>
          <h2>{variantLabels[variant]}</h2>
          {#each visible.filter(item => item.variant === variant) as item}
            <a href={`/${item.id}`} aria-current={selected?.id === item.id ? "page" : undefined}>{item.name}</a>
          {/each}
        </nav>
      {/each}
    </aside>
    <main class="content">
      <header class="page-title"><p>KARATALA / UI CATALOG</p><h1>{title}</h1>
        <p>{decisionsPage ? "Выбор компонентов, поведения и стилей для общих пакетов." : guide ? "Use the prepared controls for new features and keep application behavior with its owner." : family ? "Existing variants, side by side. Each example keeps its own styles and behavior." : selected ? `${variantLabels[selected.variant]} variant · preserved source component` : "Ready components from Rachana and KoMandir. Pick a component or compare a family."}</p>
      </header>
      {#if selected}<p><a href={`/compare/${selected.family}`}>Compare all {families[selected.family].toLowerCase()} →</a></p>{/if}
      {#if themeTokens}{#if ThemeTokens}<ThemeTokens />{:else}<p class="preview-loading" role="status">Loading theme tokens…</p>{/if}{:else if themeMatrix}{#if ThemeMatrix}<ThemeMatrix />{:else}<p class="preview-loading" role="status">Loading theme columns…</p>{/if}
      {:else if toolbarEditor}{#if ToolbarEditor}<ToolbarEditor />{:else}<p class="preview-loading" role="status">Loading the toolbar editor...</p>{/if}
      {:else if decisionsPage}<Decisions />
      {:else if buttonKinds}
        <p class="note">Button kinds chosen by place: key, tool, tab, icon, text toggle, row and rocker, plus the wheel (docs/BUTTON_KINDS_PLAN.md). Hover, press and Tab through the samples. Both frames use the real package components; the Rachana frame also loads the Rachana stylesheet.</p>
        <div class="examples"><div class="example-group is-comparison">
          {#each ["rachana", "komandir"] as variant}
            <article class="example"><div class="example-heading"><div><span class="badge">{variantLabels[variant]}</span><h2>Button kinds</h2></div><a href={`/preview/${variant}/ButtonKinds`} target="_blank" rel="noopener">Open example ↗</a></div><iframe title={`${variant} button kinds`} src={`/preview/${variant}/ButtonKinds`} style:height="900px"></iframe></article>
          {/each}
        </div></div>
      {:else if !examples.length}
        <div class="family-grid">
          {#each Object.entries(families) as [key, label]}
            <a class="family-link" href={`/compare/${key}`}><strong>{label}</strong><span>{catalog.filter(item => item.family === key).length} components · compare variants →</span></a>
          {/each}
        </div>
        <p class="note">Examples change memory only. No application files, settings, devices or services are used. Application icon themes and window persistence are supplied through host adapters.</p>
      {:else}
        <div class="examples">
          {#each examples as group}
          <div class="example-group" class:is-comparison={!!family && group.length > 1}>
          {#each group as item (item.id)}
            <article class="example">
              <div class="example-heading"><div><span class="badge">{variantLabels[item.variant]}</span><h2><a href={`/${item.id}`}>{item.name}</a></h2></div><a href={previewUrl(item)} target="_blank" rel="noopener">Open example ↗</a></div>
              <iframe title={`${item.variant} ${item.name} live example`} src={previewUrl(item)} loading="lazy" style:height={item.family === "colors" ? "620px" : item.family === "startup" || item.family === "windows" || item.name === "IconPicker" ? "540px" : item.family === "selection" || item.family === "menus" || item.family === "help" ? "350px" : "220px"}></iframe>
              <details open={!family}><summary>Usage</summary><pre><code>{item.variant === "bootstrap" ? item.usage : `import ${item.name} from "${item.importPath}";\n\n${item.usage ?? ""}`}</code></pre><p>Use the props below. Markup from the live example. Its values and callbacks are local demo state; application actions and persistence remain with the caller.</p></details>
              {#if item.variant === "bootstrap"}<p class="note">Standalone scenarios: <a href="/startup-preview.html?state=loading" target="_blank" rel="noopener">Loading</a> · <a href="/startup-preview.html?state=late-error" target="_blank" rel="noopener">Failure after startup</a> · <a href="/startup-preview.html?state=error&clipboard=denied" target="_blank" rel="noopener">Clipboard denied</a>. This preview has no Svelte import. Window, copy and reload actions change memory only.</p>{/if}
              <details><summary>Props and defaults</summary><pre><code>{item.props}</code></pre></details>
              <details><summary>Source and integration</summary><p>{item.source}</p><p>{#if item.variant === "bootstrap"}Render static markup and inline this package CSS and a separate classic connection script before loading the application. The application owns labels, fatal-error policy and action callbacks. No Svelte runtime is required.{:else}Import from this package, compile with one Svelte 5 peer, and supply the existing theme roles. See the package README for host setup. Each preview runs in its own document so the two legacy style systems cannot overwrite each other.{/if}</p></details>
            </article>
          {/each}
          </div>
          {/each}
        </div>
      {/if}

<style>
  .is-theme-page .content { padding: 16px 20px; max-width: none; }
  .is-theme-page .page-title h1 { margin-block: 4px; font-size: 24px; }
  .is-theme-page .page-title > p:first-child { margin-block: 0 4px; }
  .is-theme-page .page-title > p:last-child { display: none; }
  .is-theme-page :global(.docs-footer) { margin-top: 16px; }
</style>
      <footer class="docs-footer">{catalog.length} components · separate variants · memory-only examples</footer>
    </main>
  </div>
{/if}
