<script lang="ts">
  import UiButton from "@karatala/ui/UiButton.svelte";
  import UiSegmentedControl from "@karatala/ui-rachana/UiSegmentedControl.svelte";
  import UiWheelButton from "@karatala/ui-rachana/UiWheelButton.svelte";

  // Memory-only samples of the button kinds from docs/BUTTON_KINDS_PLAN.md, with the Rachana places that use each kind.
  const icons = {
    play: "M8 5.14v14l11-7z",
    rewind: "M11.5 12l8.5 6V6m-9 12V6l-8.5 6z",
    undo: "M12.5 8c-2.65 0-5.05 1-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8",
    eye: "M12 9a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3m0 8a5 5 0 0 1-5-5 5 5 0 0 1 5-5 5 5 0 0 1 5 5 5 5 0 0 1-5 5m0-12.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5",
    up: "M13 20h-2V8l-5.5 5.5-1.42-1.42L12 4.16l7.92 7.92-1.42 1.42L13 8z",
    down: "M11 4h2v12l5.5-5.5 1.42 1.42L12 19.84l-7.92-7.92L5.5 10.5 11 16z",
    left: "M20 11v2H8l5.5 5.5-1.42 1.42L4.16 12l7.92-7.92L13.5 5.5 8 11z",
    right: "M4 11v2h12l-5.5 5.5 1.42 1.42L19.84 12l-7.92-7.92L10.5 5.5 16 11z",
    file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm4 18H6V4h7v5h5z",
    home: "M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z",
  };
  let tab = $state("notation");
  let toolActive = $state(true);
  let mute = $state(false);
  let solo = $state(true);
  let rockerOne = $state<string | null>("up");
  let rockerTwo = $state<string | null>(null);
  let rockerThree = $state<string | null>("before");
  let row = $state("draft");
  let velocity = $state("81");
  let duration = $state("quarter");
  let transpose = $state("0");
  let transposeOn = $state(false);
  const velocities = ["49", "64", "78", "81", "84", "96", "112"].map(item => ({ value: item, label: item }));
  const durations = ["whole", "half", "quarter", "eighth", "16th"].map(item => ({ value: item, label: item }));
  const transpositions = ["-2", "-1", "0", "+1", "+2"].map(item => ({ value: item, label: item }));
</script>

<div class="kinds">
  <section>
    <h3>1. Key</h3>
    <p>Has a surface. Rises 2 px with an edge on hover. Use for actions in dialogs and forms, Play and Record.</p>
    <div class="samples">
      <UiButton text="Save" />
      <UiButton text="Apply" tone="primary" />
      <UiButton text="Delete" tone="danger" />
      <UiButton text="Disabled" disabled />
      <UiButton variant="icon" filled shape="circle" size={40} iconSize={24} path={icons.play} label="Play" />
    </div>
  </section>

  <section>
    <h3>2. Tool</h3>
    <p>Inside a <code>.ui-tool-grid</code> container. Light surface, no rise and no glow. Hover: lighter. Pressed state: accent fill, also lighter on hover. Use for the palette, tool rows and the status toolbar.</p>
    <div class="samples ui-tool-grid">
      <UiButton text="B" label="Barre" active={toolActive} onclick={() => toolActive = !toolActive} />
      <UiButton variant="icon" path={icons.rewind} label="Tool icon" />
      <UiButton text="PM." label="Palm mute" />
      <UiButton text="Disabled" disabled />
    </div>
  </section>

  <section>
    <h3>3. Tab</h3>
    <p>Segments of a <code>UiSegmentedControl</code> that is not compact, also with <code>flat</code>. Light surface. Hover: lighter and rises 2 px with an edge below, like a key. The active tab has the accent fill and also gets lighter on hover. Use for mode tabs, panel tabs and settings tabs.</p>
    <div class="samples">
      <UiSegmentedControl label="Editor mode" value={tab} options={[{ value: "home", label: "Home" }, { value: "notation", label: "Notation" }, { value: "piano", label: "Piano Roll" }, { value: "arranger", label: "Arranger" }]} icons={{ home: icons.home }} labelMode="icons" onchange={next => tab = next} />
      <UiSegmentedControl flat label="Panel" value="tracks" options={[{ value: "tracks", label: "Tracks" }, { value: "fx", label: "FX rack" }]} onchange={() => {}} />
    </div>
  </section>

  <section>
    <h3>4. Icon</h3>
    <p>No surface. The icon glows on hover. Use for header icons, Undo and Redo, the track eye and the close cross.</p>
    <div class="samples">
      <UiButton variant="icon" filled={false} path={icons.undo} label="Undo" />
      <UiButton variant="icon" filled={false} path={icons.eye} label="Show track" active />
      <UiButton variant="icon" tone="close" path="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" label="Close" />
    </div>
  </section>

  <section>
    <h3>5. Text toggle</h3>
    <p>Text without a surface. Hover changes only the text color: no box and no glow. The pressed state has accent text. Use for M, S and A in track rows and for the input panels.</p>
    <div class="samples">
      <UiButton variant="text" filled={false} text="M" label="Mute" active={mute} onclick={() => mute = !mute} />
      <UiButton variant="text" filled={false} text="S" label="Solo" active={solo} onclick={() => solo = !solo} />
      <UiButton variant="text" filled={false} text="A" label="Automation" />
      <UiButton variant="text" filled={false} text="Fretboard" />
    </div>
  </section>

  <section>
    <h3>6. Row</h3>
    <p><code>variant="row"</code>. No button look: no rise, no glow, no fixed height. Hover tints the row. Use for file rows and timeline clips.</p>
    <div class="rows">
      {#each [{ id: "draft", name: "2026_12_06_Magical_Time.draft.rcn" }, { id: "score", name: "2026_12_06_Magical_Time.gp" }] as file (file.id)}
        <UiButton variant="row" class="sample-row" active={row === file.id} label={`Open ${file.name}`} onclick={() => row = file.id}>
          <span class="row-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d={icons.file} /></svg></span>
          <span class="row-text"><strong>{file.name}</strong><small>Dec 15 21:55</small></span>
        </UiButton>
      {/each}
      <div class="clip-lane">
        <UiButton variant="row" class="sample-clip" label="LD1, bars 1 to 9">LD1</UiButton>
        <UiButton variant="row" class="sample-clip is-red" label="LD2, bars 1 to 9">LD2</UiButton>
      </div>
    </div>
  </section>

  <section>
    <h3>7. Rocker</h3>
    <p>A pair of opposite commands in a tool grid. The pressed half gets an accent line on its outer edge and an accent gradient that fades to the middle, like the lowered side of a rocker switch. A second click on the pressed half releases it.</p>
    <div class="samples ui-tool-grid">
      <UiSegmentedControl compact vertical label="Brush" value={rockerOne} clearValue="none" options={[{ value: "up", label: "Brush up" }, { value: "down", label: "Brush down" }, { value: "none", label: "None" }]} icons={{ up: icons.up, down: icons.down }} onchange={next => rockerOne = next === "none" ? null : next} />
      <UiSegmentedControl compact vertical label="Pick stroke" value={rockerTwo} clearValue="none" options={[{ value: "up", label: "Upstroke" }, { value: "down", label: "Downstroke" }, { value: "none", label: "None" }]} icons={{ up: icons.up, down: icons.down }} onchange={next => rockerTwo = next === "none" ? null : next} />
      <UiSegmentedControl compact label="Grace notes" value={rockerThree} clearValue="none" options={[{ value: "before", label: "Before beat" }, { value: "on", label: "On beat" }, { value: "none", label: "None" }]} icons={{ before: icons.left, on: icons.right }} onchange={next => rockerThree = next === "none" ? null : next} />
    </div>
  </section>

  <section>
    <h3>Wheel</h3>
    <p>Keeps the tool look. When the value changes (scroll, drag or the popup), the strip rolls to the new value. <code>direction="horizontal"</code> drags sideways and opens the strip above the trigger, <code>icon</code> stays at the start, <code>neighbors={false}</code> shows only the current value, and with <code>onpress</code> and <code>active</code> a plain click switches it on or off while drag and hold still change the value.</p>
    <div class="samples ui-tool-grid">
      <UiWheelButton label="Note velocity" wheel value={velocity} options={velocities} onchange={next => velocity = next} />
      <UiWheelButton label="Duration" wheel value={duration} options={durations} onchange={next => duration = next} />
      <UiWheelButton label="Playback transposition" wheel direction="horizontal" icon={icons.up} neighbors={false} active={transposeOn} onpress={() => transposeOn = !transposeOn} value={transpose} options={transpositions} onchange={next => transpose = next} />
      <UiButton text="Next value" onclick={() => { const idx = velocities.findIndex(item => item.value === velocity); velocity = velocities[(idx + 1) % velocities.length]!.value; }} />
    </div>
  </section>
</div>

<style>
  .kinds { display: grid; gap: 14px; padding: 12px; }
  section { display: grid; gap: 6px; }
  h3 { margin: 0; font-size: var(--ui-font-normal, 12px); }
  p { margin: 0; max-width: 70ch; color: var(--karatala-color-muted, inherit); font-size: var(--ui-font-small, 11px); }
  .samples { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .rows { display: grid; gap: 4px; max-width: 420px; }
  .rows :global(.sample-row) { width: 100%; padding: 4px 8px; }
  .row-text { display: grid; min-width: 0; }
  .row-text small { color: var(--karatala-color-muted, inherit); font-size: var(--ui-font-small, 11px); }
  .clip-lane { display: flex; gap: 4px; padding: 3px; background: color-mix(in srgb, var(--karatala-color-text) 4%, transparent); }
  .clip-lane :global(.sample-clip) { width: 160px; height: 44px; padding: 4px 9px; align-items: start; color: white; background: #4e7aff; }
  .clip-lane :global(.sample-clip.is-red) { background: #6b2a2f; }
  .clip-lane :global(.sample-clip:hover) { filter: brightness(1.15); }
</style>
