<script lang="ts">
  import { onMount } from "svelte";
  import { installHoverInput } from "@karatala/karatala-ts/dom-input";
  import { provideRachanaUiHost } from "@karatala/ui-rachana/host.ts";
  import { uiIcons } from "@karatala/ui-rachana/icons.ts";
  import { browserColorSampler } from "@karatala/ui/color-sampler.ts";
  import "@karatala/ui-rachana/styles.css";
  import "./rachana-shell.css";
  import "./rachana-palette.css";
  import UiModalDialog from "@karatala/ui-rachana/UiModalDialog.svelte";
  import UiTimelineFlag from "@karatala/ui-rachana/UiTimelineFlag.svelte";
  import UiTimelineMarkerName from "@karatala/ui-rachana/UiTimelineMarkerName.svelte";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import ButtonKinds from "./ButtonKinds.svelte";
  import UiColorPicker from "@karatala/ui-rachana/UiColorPicker.svelte";
  import UiCheckboxButton from "@karatala/ui-rachana/UiCheckboxButton.svelte";
  import UiComboButton from "@karatala/ui-rachana/UiComboButton.svelte";
  import UiContextMenu from "@karatala/ui-rachana/UiContextMenu.svelte";
  import UiFavoriteButton from "@karatala/ui-rachana/UiFavoriteButton.svelte";
  import UiDataFolderIntro from "@karatala/ui-rachana/UiDataFolderIntro.svelte";
  import UiDataFolderSettings from "@karatala/ui-rachana/UiDataFolderSettings.svelte";
  import UiField from "@karatala/ui-rachana/UiField.svelte";
  import UiFloatingToolbar from "@karatala/ui-rachana/UiFloatingToolbar.svelte";
  import UiHelp from "@karatala/ui-rachana/UiHelp.svelte";
  import UiIcon from "@karatala/ui-rachana/UiIcon.svelte";
  import UiKeycap from "@karatala/ui-rachana/UiKeycap.svelte";
  import UiLoading from "@karatala/ui-rachana/UiLoading.svelte";
  import UiMiniPopup from "@karatala/ui-rachana/UiMiniPopup.svelte";
  import UiNumberStepper from "@karatala/ui-rachana/UiNumberStepper.svelte";
  import UiParameterTile from "@karatala/ui-rachana/UiParameterTile.svelte";
  import UiPickerFilter from "@karatala/ui-rachana/UiPickerFilter.svelte";
  import UiPositionSlider from "@karatala/ui-rachana/UiPositionSlider.svelte";
  import UiResizeHandle from "@karatala/ui-rachana/UiResizeHandle.svelte";
  import UiSegmentedButton from "@karatala/ui-rachana/UiSegmentedButton.svelte";
  import UiSegmentedControl from "@karatala/ui-rachana/UiSegmentedControl.svelte";
  import UiSegmentedGroup from "@karatala/ui-rachana/UiSegmentedGroup.svelte";
  import UiSelect from "@karatala/ui-rachana/UiSelect.svelte";
  import UiHotkeyHint from "@karatala/ui-rachana/UiHotkeyHint.svelte";
  import UiHotkeyEditor from "@karatala/ui-rachana/UiHotkeyEditor.svelte";
  type DemoShortcut = { key: string; ctrl?: boolean; alt?: boolean; shift?: boolean; meta?: boolean; code?: string };
  let shortcutBindings = $state<DemoShortcut[]>([{ ctrl: true, key: "s" }, { meta: true, key: "s" }]);
  let emptyBindings = $state<DemoShortcut[]>([]);
  let dialogTitleAlign = $state<"start" | "center">("center");
  import UiStepControl from "@karatala/ui-rachana/UiStepControl.svelte";
  import UiSwitch from "@karatala/ui-rachana/UiSwitch.svelte";
  import UiSwipeAction from "@karatala/ui-rachana/UiSwipeAction.svelte";
  import UiTextArea from "@karatala/ui-rachana/UiTextArea.svelte";
  import UiTextInput from "@karatala/ui-rachana/UiTextInput.svelte";
  import UiTooltip from "@karatala/ui-rachana/UiTooltip.svelte";
  import UiValueControl from "@karatala/ui-rachana/UiValueControl.svelte";
  import UiWheelButton from "@karatala/ui-rachana/UiWheelButton.svelte";
  import UiZoomSelect from "@karatala/ui-rachana/UiZoomSelect.svelte";
  let { name }: { name: string } = $props();
  let value = $state(75); let choice = $state("all"); let checked = $state(false); let disabled = $state(false); let text = $state("Sample"); let open = $state(false); let status = $state("Ready");
  let keycapPulsing = $state(true);
  let foundFolders = $state(false);
  let customStepValue = $state(7.5); let dragValue = $state(75);
  let gestureInitial = 75;
  const options = [{value:"all",label:"All"},{value:"files",label:"Files"},{value:"folders",label:"Folders"}];
  provideRachanaUiHost({translate:(label,values)=>label.replace(/\{([^}]+)\}/g,(match,key:string)=>String(values?.[key]??match))});
  onMount(()=>installHoverInput(window));
  function number(next:number){value=next;status="Value: "+next;}
  function startGesture(initial:number){gestureInitial=initial;status="Started at: "+initial;}
  function commitGesture(next:number){value=next;status="Committed: "+next;}
  function cancelGesture(){value=gestureInitial;status="Cancelled: "+gestureInitial;}
  function select(next:string){choice=next;status="Selected: "+next;}
</script>
<div class="app-shell preview-host" data-appearance="rachana-dark">
  {#if ["UiHotkeyEditor","UiButton","UiTextInput","UiTextArea","UiField","UiCheckboxButton","UiSwitch","UiSwipeAction","UiNumberStepper","UiParameterTile","UiStepControl","UiValueControl","UiPositionSlider","UiSelect","UiComboButton","UiWheelButton","UiZoomSelect","UiSegmentedControl","UiSegmentedButton","UiSegmentedGroup","UiContextMenu","UiMiniPopup","UiModalDialog"].includes(name)}<div class="preview-tools"><UiCheckboxButton compact label="Disabled" checked={disabled} onchange={next=>disabled=next} /></div>{/if}
  <div class="sample">
  {#if name === "ButtonKinds"}<ButtonKinds />
  {:else if name === "UiButton"}
    <UiButton label="Default action" text="Default" {disabled} onclick={()=>status="Default clicked"} /><UiButton label="Save" text="Save" tone="primary" {disabled} onclick={()=>status="Saved"} /><UiButton label="Remove" text="Remove" tone="danger" {disabled} onclick={()=>status="Removed"} /><UiButton label="Flat" text="Flat" flat {disabled} /><UiButton label="Close" variant="icon" tone="close" path={uiIcons.close} {disabled} />
  {:else if name === "UiTextInput"}<UiTextInput aria-label="Sample text" bind:value={text} {disabled} /><UiTextInput aria-label="Text with a leading icon" path={uiIcons.star} bind:value={text} {disabled} /><UiTextInput aria-label="Schedule time" type="time" value="22:30" {disabled} />
  {:else if name === "UiColorPicker"}<UiColorPicker label="Item color" value={text.startsWith("#") ? text : "#4e7aff"} colorSampler={browserColorSampler()} draggable onchange={next => { text = next; status = "Committed color: " + next; }} />
  {:else if name === "UiTextArea"}<UiTextArea aria-label="Sample multiline text" bind:value={text} rows={4} maxlength={1000} {disabled} />
  {:else if name === "UiField"}<div class="field-variants"><UiField label="Label left"><UiTextInput aria-label="Label left" bind:value={text} {disabled} /></UiField><UiField label="Label above" stacked><UiTextInput aria-label="Label above" bind:value={text} {disabled} /></UiField><UiField><UiTextInput aria-label="No visible label" bind:value={text} {disabled} /></UiField></div>
  {:else if name === "UiLoading"}<div class="loading-variants"><UiLoading label="Loading sample" /><UiLoading label="Loading dots" kind="dots" /><span>Inline <UiLoading label="Loading inline" size={14} inline /> current <UiLoading label="Loading current color" size={14} inline tone="current" /> muted <UiLoading label="Loading muted" size={14} inline tone="muted" kind="dots" /></span></div>
  {:else if name === "UiFloatingToolbar"}<div class="toolbar-stage"><UiFloatingToolbar label="Sample tools"><UiButton label="Add" variant="icon" path="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" data-ui-tooltip-detail={JSON.stringify({ text: "Adds a new item after the selected one. Right-click any tool to read what it does." })} /><UiButton label="Close tool" path={uiIcons.close} variant="icon" data-ui-tooltip-detail={JSON.stringify({ text: "Hides this toolbar until you open the tool again." })} /></UiFloatingToolbar><p>Content area</p></div>
  {:else if name === "UiIcon"}<UiIcon path={uiIcons.star} label="Star" /><UiIcon path={uiIcons.close} label="Close" />
  {:else if name === "UiCheckboxButton"}<UiCheckboxButton label="Enabled option" {checked} {disabled} onchange={next=>checked=next} /><UiCheckboxButton compact label="Icon-only option" text="" {checked} {disabled} onchange={next=>checked=next} /><UiCheckboxButton compact label="Mixed state" checked={false} mixed {disabled} onchange={next=>checked=next} /><UiCheckboxButton compact dense label="Dense option" {checked} {disabled} onchange={next=>checked=next} /><UiCheckboxButton dense fill={false} label="Dense, not full width" {checked} {disabled} onchange={next=>checked=next} /><UiCheckboxButton appearance="table" label="Table selection" text="" {checked} {disabled} onchange={next=>checked=next} /><UiCheckboxButton appearance="table" label="Mixed table selection" text="" checked={false} mixed {disabled} onchange={next=>checked=next} />
  {:else if name === "UiSwitch"}<UiSwitch label="Automatic mode" {checked} {disabled} onchange={next=>checked=next} /><UiSwitch label="Automatic mode without text" text="" {checked} {disabled} onchange={next=>checked=next} />
  {:else if name === "UiSwipeAction"}<div class="swipe-stage"><UiSwipeAction label="Sample card" removeLabel="Remove sample" path={uiIcons.close} {disabled} onremove={()=>{status="Removal requested";}}><article class="swipe-card"><span>A complete sample title that wraps to the available card width</span><UiButton label="Open sample" text="Open" {disabled} onclick={()=>status="Open requested"} /></article></UiSwipeAction></div>
  {:else if name === "UiFavoriteButton"}<div data-favorite-item class="favorite-stage"><UiFavoriteButton label="Saved favorite" active={true} onclick={()=>status="Favorite selected"} /><span>Hover to reveal another favorite:</span><UiFavoriteButton label="Toggle favorite" active={checked} onclick={()=>checked=!checked} /></div>
  {:else if name === "UiNumberStepper"}<div class="sample"><UiNumberStepper label="Amount" {value} min={0} max={100} suffix="%" {disabled} onchange={number} /><UiNumberStepper label="Custom steps" value={customStepValue} min={0} max={100} step={0.5} largeStep={5} decimalPlaces={1} {disabled} onchange={next => { customStepValue = next; status = "Custom value: " + next; }} /><UiNumberStepper label="Drag value" value={dragValue} min={0} max={100} editable={false} {disabled} onchange={next => { dragValue = next; status = "Drag value: " + next; }} /></div>
  {:else if name === "UiStepControl"}<UiStepControl label="Step value" caption={String(value)} upLabel="Increase" downLabel="Decrease" {disabled} onup={()=>number(value+1)} ondown={()=>number(value-1)} /><UiStepControl label="Horizontal step value" orientation="horizontal" caption={String(value)} upLabel="Increase" downLabel="Decrease" {disabled} onup={()=>number(value+1)} ondown={()=>number(value-1)} /><UiStepControl label="Horizontal actions" orientation="horizontal" caption="Actions" equal><UiButton label="First action" text="First" {disabled} onclick={()=>status="First action"} /><UiButton label="Second action" text="Second" {disabled} onclick={()=>status="Second action"} /></UiStepControl>
  {:else if name === "UiValueControl"}<UiValueControl label="Volume" {value} max={100} resetValue={75} {disabled} onchange={number} /><UiValueControl label="Dial" {value} max={100} resetValue={75} dial {disabled} onchange={number} />
  {:else if name === "UiParameterTile"}
    <div class="parameter-tile-stage"><UiParameterTile label="Level" valueText={`${value.toFixed(1)} %`} {value} max={100} step={0.1} resetValue={75} {disabled} onchange={number} ongesturestart={startGesture} oncommit={commitGesture} ongesturecancel={cancelGesture} /></div>
    <div class="parameter-tile-stage is-wide"><UiParameterTile label="Wide level" caption="Output level" valueText={`${value.toFixed(1)} %`} {value} max={100} step={0.1} resetValue={75} {disabled} onchange={number} ongesturestart={startGesture} oncommit={commitGesture} ongesturecancel={cancelGesture} /></div>
  {:else if name === "UiPositionSlider"}<UiPositionSlider label="Position" {value} max={100} resetValue={75} {disabled} onchange={number} /><UiPositionSlider label="Commit position on release" {value} max={100} step={0.1} {disabled} precision={{label:"Fine position",cancelLabel:"Cancel seek",formatValue:next=>next.toFixed(1),span:10}} oncommit={next=>{number(next);status="Committed position: "+next;}} />
  {:else if name === "UiResizeHandle"}<div class="resize-stage" style:width={value+80+"px"}><span>Resizable panel</span><UiResizeHandle label="Resize panel" {value} minimum={0} maximum={150} onchange={number} onreset={()=>number(75)} /></div><div class="resize-stage" style:width={value+80+"px"}><span>With grip</span><UiResizeHandle label="Resize panel with grip" grip {value} minimum={0} maximum={150} onchange={number} onreset={()=>number(75)} /></div>
  {:else if name === "UiSelect"}<UiSelect label="File scope" bind:value={choice} {disabled} onchange={()=>status="Selected: "+choice}>{#each options as option}<option value={option.value}>{option.label}</option>{/each}<option disabled>Unavailable</option></UiSelect>
  {:else if name === "UiComboButton"}<UiComboButton label="Scope grid" value={choice} {options} {disabled} onchange={select} /><UiComboButton label="Scope in one row" value={choice} {options} columns={options.length} {disabled} onchange={select} /><UiComboButton label="Scope in one column" value={choice} {options} columns={1} {disabled} onchange={select} /><UiComboButton label="Scope as a list" value={choice} {options} menuStyle="list" {disabled} onchange={select} />
  {:else if name === "UiWheelButton"}<UiWheelButton label="Scope wheel" value={choice} {options} wheel {disabled} onchange={select} /><UiContextMenu label="Wheel command card" actionsFor={()=>[{label:"Command details",run:()=>status="Command details"}]}><UiWheelButton label="Wheel with command actions" value={choice} {options} wheel {disabled} actions={{closeLabel:"Close",helpLabel:"Help",favoriteLabel:"Favorite",favorite:checked,toggleFavorite:()=>{checked=!checked;},closeHelp:()=>{status="Help requested";}}} onchange={select} /></UiContextMenu>
  {:else if name === "UiZoomSelect"}<UiZoomSelect label="Zoom" {value} {disabled} onchange={number} />
  {:else if name === "UiSegmentedControl"}<UiSegmentedControl label="Scope" value={choice} {options} {disabled} labelMode="all" onchange={select} /><UiSegmentedControl flat label="Flat palette choices" value={choice} {options} {disabled} labelMode="all" onchange={select} />
  {:else if name === "UiSegmentedButton"}<UiSegmentedGroup label="Pages">{#each options as option}<UiSegmentedButton label={option.label} text={option.label} active={choice===option.value} {disabled} onclick={()=>select(option.value)} />{/each}</UiSegmentedGroup>
  {:else if name === "UiSegmentedGroup"}<UiSegmentedGroup label="Actions"><UiButton label="Add" text="Add" {disabled} /><UiButton label="Remove" text="Remove" {disabled} /></UiSegmentedGroup><UiSegmentedGroup label="Plain pages" appearance="plain">{#each options as option}<UiSegmentedButton label={option.label} text={option.label} active={choice===option.value} {disabled} onclick={()=>select(option.value)} />{/each}</UiSegmentedGroup><UiSegmentedGroup label="Primary action and options" appearance="primary"><UiButton label="Primary action" text="Action" tone="primary" size={40} width={112} {disabled} onclick={()=>status="Primary action"} /><UiButton label="Primary options" variant="icon" path={uiIcons.arrowDown} tone="primary" size={40} {disabled} onclick={()=>status="Primary options"} /></UiSegmentedGroup>
  {:else if name === "UiPickerFilter"}<UiPickerFilter searchLabel="Search samples" bind:query={text} bind:favoritesOnly={checked}><UiSegmentedButton label="All" text="All" active /></UiPickerFilter>
  {:else if name === "UiHelp"}<UiHelp label="Example help" sections={[{title:"Help",text:"This example changes memory only. Escape closes pinned help."}]} />
  {:else if name === "UiTooltip"}<UiButton label="Tooltip example" text="Hover or focus" title="A real delayed tooltip" />
  {:else if name === "UiKeycap"}<UiKeycap text="Ctrl" pulsing={keycapPulsing} /><UiKeycap text="Enter" tone="gray" /><UiKeycap text="Esc" tone="red" /><UiKeycap text="Ctrl" large pulsing={keycapPulsing} /><UiKeycap text="F5" tone="red" large /><UiSwitch label="Animate" checked={keycapPulsing} onchange={(next) => keycapPulsing = next} />
  {:else if name === "UiHotkeyHint"}<UiHotkeyHint value="Save: Ctrl+S / Meta+S" />
  {:else if name === "UiHotkeyEditor"}<div style="display:grid;gap:12px"><UiHotkeyEditor label="Save" bindings={shortcutBindings} defaults={[{ ctrl: true, key: "s" }, { meta: true, key: "s" }]} {disabled} onchange={next => { shortcutBindings = next; status = "Save: " + next.length + " shortcut(s)"; }} /><UiHotkeyEditor label="Unassigned command" bindings={emptyBindings} {disabled} onchange={next => { emptyBindings = next; status = "Unassigned: " + next.length + " shortcut(s)"; }} /></div>
  {:else if name === "UiDataFolderIntro"}<UiButton label="Open first start choice" text="First start" onclick={()=>{foundFolders=false;open=true;}} /><UiButton label="Open saved data choice" text="Saved data found" onclick={()=>{foundFolders=true;open=true;}} />{#if open}<UiDataFolderIntro reason="An external folder keeps your data if the app is removed." profiles={foundFolders ? [{ folder: "1", name: "Example-Phone", modified: 1766100000000 }] : []} onchoose={location => { open = false; status = "Selected: " + JSON.stringify(location); }} />{/if}
  {:else if name === "UiDataFolderSettings"}<div style="width:min(420px, 100%)"><UiDataFolderSettings storage={{ internal: false, name: "Documents/Example", prepare: async mode => ({ name: "Documents", conflicts: mode === "merge" ? [{ id: "1", name: "Song", setting: false }] : [], complete: async () => { status = "Finished: " + mode; return "Example-backup"; }, cancel: async () => { status = "Cancelled"; } }) }} /></div>
  {:else if name === "UiContextMenu"}<UiContextMenu label="Sample actions" actionsFor={()=>[{label:"Open",path:uiIcons.arrowRight,run:()=>status="Open requested"},{label:"Copy",run:()=>status="Copy requested"},{label:"Disabled action",disabled:true,run:()=>{}},{label:"Delete",path:uiIcons.close,danger:true,run:()=>status="Delete requested"}]}><UiButton label="Context menu target" text="Right-click or Shift+F10" {disabled} /></UiContextMenu><UiContextMenu label="Grouped actions" actionsFor={()=>[{heading:"Track 1"},{label:"Rename",run:()=>status="Rename requested"},{label:"Move to",children:[{label:"Top",run:()=>status="Move to top"},{label:"Bottom",run:()=>status="Move to bottom"}]},{separator:true},{label:"Delete",path:uiIcons.close,danger:true,run:()=>status="Delete requested"}]}><UiButton label="Grouped menu target" text="Heading, separator and submenu" {disabled} /></UiContextMenu>
  {:else if name === "UiMiniPopup"}<UiMiniPopup bind:open label="Memory popup">{#snippet trigger(attributes)}<UiButton {...attributes} label="Open popup" text="Open popup" {disabled} />{/snippet}<UiTextInput aria-label="Popup text" bind:value={text} /><UiColorPicker label="Popup item color" value={text.startsWith("#") ? text : "#4e7aff"} onchange={next => { text = next; status = "Committed color: " + next; }} /></UiMiniPopup><UiMiniPopup title="Popup with title" width={240}>{#snippet trigger(attributes)}<UiButton {...attributes} label="Open titled popup" text="Open titled popup" {disabled} />{/snippet}<UiTextInput aria-label="Titled popup text" bind:value={text} /></UiMiniPopup>
  {:else if name === "UiModalDialog"}<UiButton label="Open window" text="Open window" {disabled} onclick={()=>{dialogTitleAlign="center";open=true;}} /><UiButton label="Open window with the title at the start" text="Title at the start" {disabled} onclick={()=>{dialogTitleAlign="start";open=true;}} />{#if open}<UiModalDialog title="Memory window" layoutKey="demo" titleAlign={dialogTitleAlign} onclose={()=>open=false}>{#snippet titleStart()}<UiButton label="Back" variant="icon" path={uiIcons.arrowLeft} onclick={()=>status="Back"} />{/snippet}{#snippet titleEnd()}<UiHelp label="Window help" sections={[{title:"Help",text:"First Escape closes help, second closes this window."}]} />{/snippet}<UiTextInput aria-label="Window text" bind:value={text} />{#snippet actions()}<UiButton label="Save window" text="Save" onclick={()=>{status="Saved: "+text;open=false;}} /><UiButton label="Cancel window" text="Cancel" onclick={()=>open=false} />{/snippet}</UiModalDialog>{/if}
  {:else if name === "UiTimelineFlag"}<UiTimelineFlag label="Section marker" text="Verse" color="#e08040" onclick={()=>status="Marker selected"} />
  {:else if name === "UiTimelineMarkerName"}<UiTimelineMarkerName label="Section" bind:value={text} />
  {/if}
  </div>
  <output class="demo-status" aria-label="Example result">{status}</output>
  <UiTooltip delayMs={350} />
</div>
<style>
  .preview-host { display:block; min-height:100vh; padding:18px; font:12px Tahoma,"Segoe UI",sans-serif; color:var(--karatala-color-text); background:var(--karatala-color-background); }
  .preview-tools { margin-bottom:18px; }
  .sample { display:flex; align-items:center; flex-wrap:wrap; gap:10px; min-height:40px; }
  .sample :global(.ui-select),.sample :global(.ui-text-input) { max-width:260px; }
  .demo-status { display:block; block-size:3em; overflow:auto; margin-top:22px; color:var(--karatala-color-muted); }
  .favorite-stage { display:flex; align-items:center; gap:10px; }
  .toolbar-stage { position:relative; width:100%; min-height:100px; }
  .resize-stage { display:flex; min-height:50px; justify-content:space-between; background:var(--karatala-color-neutral); padding:8px; }
  .loading-variants { display:flex; flex-wrap:wrap; align-items:center; gap:16px; }
  .field-variants { display:grid; gap:12px; width:min(320px, 100%); }
  .parameter-tile-stage { width:48px; height:30px; margin:40px 0 0 40px; }
  .parameter-tile-stage.is-wide { width:96px; }
  .swipe-stage { width: min(100%, 320px); }
  .swipe-card { display: flex; align-items: center; gap: 8px; padding: 12px; background: var(--karatala-color-neutral); }
  .swipe-card span { min-width: 0; }
</style>
