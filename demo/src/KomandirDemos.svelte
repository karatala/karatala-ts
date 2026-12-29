<script lang="ts">
  import "@karatala/ui/controls.css";
  import { onMount } from "svelte";
  import { provideKomandirUiHost } from "@karatala/ui/host.ts";
  import { provideIconPickerHost } from "@karatala/ui/icon-picker-host.ts";
  import { createMemoryIconPickerHost } from "./icon-picker-memory";
  import palettes from "./palettes.json";
  import UiButton from "@karatala/ui/UiButton.svelte";
  import ButtonKinds from "./ButtonKinds.svelte";
  import UiCheckButton from "@karatala/ui/UiCheckButton.svelte";
  import UiCheckGlyph from "@karatala/ui/UiCheckGlyph.svelte";
  import UiTextEditMenu from "@karatala/ui/UiTextEditMenu.svelte";
  import { textEditTarget, type TextEditTarget } from "@karatala/karatala-ts/dom-input";
  import UiColorPicker from "@karatala/ui/UiColorPicker.svelte";
  import { browserColorSampler } from "@karatala/ui/color-sampler.ts";
  import UiColumnHeader from "@karatala/ui/UiColumnHeader.svelte";
  import UiConfirmPopover from "@karatala/ui/UiConfirmPopover.svelte";
  import UiContextAction from "@karatala/ui/UiContextAction.svelte";
  import UiContextMenu from "@karatala/ui/UiContextMenu.svelte";
  import UiContextSubmenu from "@karatala/ui/UiContextSubmenu.svelte";
  import UiDataTable from "@karatala/ui/UiDataTable.svelte";
  import UiDropdown from "@karatala/ui/UiDropdown.svelte";
  import UiFileDate from "@karatala/ui/UiFileDate.svelte";
  import UiHelpButton from "@karatala/ui/UiHelpButton.svelte";
  import UiIcon from "@karatala/ui/UiIcon.svelte";
  import UiIconPicker from "@karatala/ui/UiIconPicker.svelte";
  import UiKeycap from "@karatala/ui/UiKeycap.svelte";
import UiLoading from "@karatala/ui/UiLoading.svelte";
import UiResizeHandle from "@karatala/ui/UiResizeHandle.svelte";
  import UiMessageBar from "@karatala/ui/UiMessageBar.svelte";
  import UiMiniPopup from "@karatala/ui/UiMiniPopup.svelte";
  import UiNotification from "@karatala/ui/UiNotification.svelte";
  import UiNumberStepper from "@karatala/ui/UiNumberStepper.svelte";
  import UiPathLabel from "@karatala/ui/UiPathLabel.svelte";
  import UiRowSweepHandle from "@karatala/ui/UiRowSweepHandle.svelte";
  import UiSegmentedButton from "@karatala/ui/UiSegmentedButton.svelte";
  import UiSegmentedControl from "@karatala/ui/UiSegmentedControl.svelte";
  import UiSegmentedGroup from "@karatala/ui/UiSegmentedGroup.svelte";
  import UiHotkeyHint from "@karatala/ui/UiHotkeyHint.svelte";
  import UiHotkeyEditor from "@karatala/ui/UiHotkeyEditor.svelte";
  import UiSplitButton from "@karatala/ui/UiSplitButton.svelte";
  import UiSvgIcon from "@karatala/ui/UiSvgIcon.svelte";
  import UiSwitch from "@karatala/ui/UiSwitch.svelte";
  import UiCommandAppearance from "@karatala/ui/UiCommandAppearance.svelte";
  import UiCommandDisplay, { type CommandDisplay } from "@karatala/ui/UiCommandDisplay.svelte";
  import UiPresetPicker, { type NamedPreset } from "@karatala/ui/UiPresetPicker.svelte";
  import ThemeEditorDemo from "./ThemeEditorDemo.svelte";
  import UiTextInput from "@karatala/ui/UiTextInput.svelte";
  import UiTableRow from "@karatala/ui/UiTableRow.svelte";
  import UiTabSurface from "@karatala/ui/UiTabSurface.svelte";
  import UiTextEditor from "@karatala/ui/UiTextEditor.svelte";
  import UiTooltip from "@karatala/ui/UiTooltip.svelte";
  import UiWindowDialog from "@karatala/ui/UiWindowDialog.svelte";
  import UiWindowIcon from "@karatala/ui/UiWindowIcon.svelte";
  import UiWindowTitleBar from "@karatala/ui/UiWindowTitleBar.svelte";
  let { name }: { name: string } = $props();
  let value=$state("all"); let color=$state("#4e7aff"); let checked=$state(false); const demoTabs=["Documents","Downloads","Projects"]; let demoTab=$state("Documents"); let disabled=$state(false); let open=$state(false); let status=$state("Ready"); let width=$state(180); let ascending=$state(true); let trigger=$state<HTMLElement|null>(null);
  let bindings=$state({"sample.save":[{ctrl:true,key:"s"}]});
  let saveShortcuts=$state<{ctrl?:boolean;meta?:boolean;key:string}[]>([{ctrl:true,key:"s"}]);
  let iconValue=$state<string>(); let keycapPulsing=$state(true); let stepperValue=$state(75);
  let editorText=$state("A local, editable document.\nNo files or network are used by this example.");
  let editorReadOnly=$state(false);
  let editMenu=$state<{target:TextEditTarget;left:number;top:number}>();
  let textEditor: ReturnType<typeof UiTextEditor> | undefined = $state();
  const loadEditor = () => import("./text-editor-runtime").then(module => module.engine);
  const defaults={"sample.save":[{ctrl:true,key:"s"}]};
  const options=[{value:"all",label:"All"},{value:"files",label:"Files"},{value:"folders",label:"Folders"},{value:"unavailable",label:"Unavailable",disabled:true}];
  const date={parts:[{text:"2026-11-26",muted:false},{text:" 12:30",muted:true}],visible:"2026-11-26 12:30",full:"2026-11-26 12:30:00"};
  const iconPickerHost = createMemoryIconPickerHost();
  provideKomandirUiHost({ ...iconPickerHost.icons, themedIcon: (_name, _value, key) => key === "extension:.exe" ? { url: "/sample-icon.svg" } : undefined });
  provideIconPickerHost(iconPickerHost.picker);
  onMount(()=>{for(const [key,colorValue]of Object.entries(palettes.komandir))document.documentElement.style.setProperty(key,colorValue);});
  function launch(event:MouseEvent){trigger=event.currentTarget as HTMLElement;open=true;}
  function close(){open=false;}
  function focusReturn(){trigger?.focus();}
  function select(next:string){value=next;status="Selected: "+next;}
  type DemoNote={id:number;text:string;tone:"neutral"|"info"|"success"|"warning"|"danger";timeout?:number};
  const noteSamples:Omit<DemoNote,"id">[]=[{text:"The sample action is complete.",tone:"neutral"},{text:"Settings saved. The new layout is used in all open windows.",tone:"success",timeout:6000},{text:"Information: the folder scan runs in the background. Results appear in the table while the scan continues, and you can keep working in other folders.",tone:"info"},{text:"Low disk space on drive D. Free at least 2 GB before you copy more files.",tone:"warning"},{text:"Could not copy 3 files to “D:\\Backup”. The target folder is read-only. Change the folder permissions or select another target, then try again.",tone:"danger"}];
  let notes=$state<DemoNote[]>([]);
  let noteId=0;
  let appearance=$state<{label?:string;tooltip?:string;display?:CommandDisplay}>({});
  let presetLayout=$state<{display:CommandDisplay}>({display:"icons"}); let presets=$state<NamedPreset<{display:CommandDisplay}>[]>([]);
  function addNote(tone:DemoNote["tone"]){const sample=noteSamples.find(item=>item.tone===tone)!;notes.push({...sample,id:++noteId,text:notes.some(item=>item.tone===tone)?sample.text+" ("+(noteId)+")":sample.text});}
  function closeNote(id:number){notes=notes.filter(item=>item.id!==id);}
</script>
<div class="preview-host">
  {#if ["UiButton","UiIconPicker","UiCheckButton","UiSwitch","UiDropdown","UiSegmentedControl","UiSegmentedGroup","UiSegmentedButton","UiTabSurface","UiSplitButton","UiTooltip","UiNotification","UiWindowDialog","UiMiniPopup","UiConfirmPopover","UiContextMenu","UiContextSubmenu","UiContextAction"].includes(name)}<div class="preview-tools"><UiCheckButton label="Disabled" checked={disabled} onChange={next=>disabled=next} /></div>{/if}
  <div class="sample">
  {#if name==="ButtonKinds"}<ButtonKinds />
  {:else if name==="UiTextEditor"}<div class="preview-tools"><UiButton disabled={editorReadOnly} onclick={()=>textEditor?.applyEdit((source,selection)=>{const content=source.slice(selection.start,selection.end)||"text";return{start:selection.start,end:selection.end,text:`**${content}**`,selectionStart:selection.start+2,selectionEnd:selection.start+2+content.length};})}>Bold selection</UiButton><UiCheckButton label="Read only" checked={editorReadOnly} onChange={next=>editorReadOnly=next} /></div><div style="width:100%;height:320px"><UiTextEditor bind:this={textEditor} label="Example document" language="markdown" bind:value={editorText} readOnly={editorReadOnly} loadEngine={loadEditor} fill oninput={value=>status=`${value.length} characters`} onerror={()=>status="Cannot start the local editor"} /></div>
  {:else if name==="UiButton"}<UiButton {disabled} onclick={()=>status="Default clicked"}>Default</UiButton><UiButton tone="primary" {disabled} onclick={()=>status="Saved"}>Save</UiButton><UiButton tone="danger" {disabled}>Remove</UiButton><UiButton flat {disabled}>Flat</UiButton><UiButton variant="icon" filled label="Close example" {disabled} onclick={()=>status="Close requested"}><UiIcon name="sharedControls.remove" /></UiButton><UiButton variant="icon" filled={false} label="Ghost close example" {disabled}><UiIcon name="sharedControls.remove" /></UiButton>
    {:else if name==="UiCheckButton"}<UiCheckButton label="Include folders" {checked} {disabled} onChange={next=>checked=next} /><UiCheckButton label="Mixed state" checked={false} mixed {disabled} onChange={next=>checked=next} /><UiCheckButton dense label="Dense option" {checked} {disabled} onChange={next=>checked=next} /><UiCheckButton label="Icon-only option" text="" {checked} {disabled} onChange={next=>checked=next} /><UiCheckButton appearance="table" label="Table selection" text="" {checked} {disabled} onChange={next=>checked=next} /><UiCheckButton compact={false} fill label="Centered caption, full width" {checked} {disabled} onChange={next=>checked=next} />
  {:else if name==="UiTextEditMenu"}<input aria-label="Text with an edit menu" value="Right-click this text" oncontextmenu={event=>{const target=textEditTarget(event.target);if(!target)return;event.preventDefault();editMenu={target,left:event.clientX,top:event.clientY};}} />{#if editMenu}<UiTextEditMenu {...editMenu} onClose={()=>editMenu=undefined} />{/if}
  {:else if name==="UiCheckGlyph"}<UiCheckGlyph size={16} /><UiCheckGlyph size={16} mixed />
  
  {:else if name==="UiSwitch"}<UiSwitch label="Automatic mode" {checked} {disabled} onChange={next=>checked=next} /><UiSwitch label="Automatic mode without text" compact {checked} {disabled} onChange={next=>checked=next} />
  {:else if name==="UiColorPicker"}<UiColorPicker label="Item color" value={color} colorSampler={browserColorSampler()} draggable onChange={next=>{color=next;status="Committed color: "+next;}} />
  {:else if name==="UiDropdown"}<div style="width:240px;max-width:100%"><UiDropdown label="File scope" {value} {options} {disabled} onChange={select} /></div>
  {:else if name==="UiSegmentedControl"}<UiSegmentedControl label="File scope" {value} {options} {disabled} onChange={select} /><UiSegmentedControl label="File scope, joined" split={false} {value} {options} {disabled} onChange={select} /><UiSegmentedControl label="File scope, color hover" hover="color" {value} {options} {disabled} onChange={select} />
  {:else if name==="UiSegmentedGroup"}<UiSegmentedGroup label="Actions"><UiSegmentedButton label="Add" text="Add" {disabled} /><UiSegmentedButton label="Remove" text="Remove" {disabled} /></UiSegmentedGroup>
  {:else if name==="UiSegmentedButton"}<UiSegmentedGroup label="Pages" split>{#each options as option}<UiSegmentedButton label={option.label} text={option.label} active={value===option.value} {disabled} onclick={()=>select(option.value)} />{/each}</UiSegmentedGroup>
  {:else if name==="UiTabSurface"}<div class="tab-stage"><span class="tab-note">Folder tabs above a file panel. The selected tab has the accent line only in the active panel.</span><div class="ui-tab-row tab-row" role="tablist" aria-label="Folder tabs">{#each demoTabs as tab}<UiTabSurface selected={demoTab===tab} accented={!checked}><button type="button" class="tab-label" role="tab" aria-selected={demoTab===tab} onclick={()=>{demoTab=tab;status="Opened tab "+tab;}}><UiIcon name="fileEntries.file" value="theme:memory/icons/folder.svg" size={13} /><span>{tab}</span></button><UiButton variant="unstyled" filled label={"Close "+tab} {disabled} onclick={()=>status="Close requested: "+tab}><UiIcon name="sharedControls.remove" size={11} /></UiButton></UiTabSurface>{/each}</div><div class="tab-panel ui-tab-content-header" style={checked ? "--ui-tab-edge:transparent" : undefined}>C:\Users\{demoTab}</div><label class="tab-toggle"><input type="checkbox" bind:checked /> Show as inactive panel</label></div>
  {:else if name==="UiTextInput"}<div style="width:240px;max-width:100%"><UiTextInput aria-label="File name" placeholder="For example report.txt" oninput={(event: Event)=>status="Text: "+(event.currentTarget as HTMLInputElement).value} /></div>
  {:else if name==="UiThemeEditor"}<ThemeEditorDemo part="UiThemeEditor" />
  {:else if name==="UiThemeSelect"}<ThemeEditorDemo part="UiThemeSelect" />
  {:else if name==="UiThemeColorList"}<ThemeEditorDemo part="UiThemeColorList" />
  {:else if name==="UiCommandDisplay"}<UiCommandDisplay value={appearance.display} onChange={display=>{appearance={...appearance,display};status="Format: "+(display??"default");}} /><UiCommandDisplay required value={appearance.display} onChange={display=>appearance={...appearance,display}} />
  {:else if name==="UiCommandAppearance"}<div style="display:grid;gap:8px;width:300px;max-width:100%"><UiCommandAppearance value={appearance} fallbackLabel="Copy" onChange={change=>{appearance={...appearance,...change};status=JSON.stringify(appearance);}} /></div>
  {:else if name==="UiPresetPicker"}<div style="display:grid;gap:8px;width:520px;max-width:100%"><UiCommandDisplay required value={presetLayout.display} onChange={display=>presetLayout={display:display??"icons"}} /><UiPresetPicker current={presetLayout} builtIn={[{name:"Icons only",layout:{display:"icons" as CommandDisplay}}]} {presets} onChange={(next,list)=>{presetLayout=next;presets=list;status=list.length+" own presets";}} /></div>
  {:else if name==="UiSplitButton"}<UiSplitButton label="Save" menuLabel="More save actions" expanded={open} {disabled} onAction={()=>status="Saved"} onMenu={element=>{trigger=element;open=!open;}}>Save</UiSplitButton>{#if open}<UiContextMenu label="Save actions" {trigger} anchor={trigger} onClose={close} onFocusReturn={focusReturn}><UiButton role="menuitem" onclick={()=>{status="Save as requested";close();}}>Save as</UiButton></UiContextMenu>{/if}
  {:else if name==="UiHelpButton"}<UiHelpButton message="A real pinned help tooltip. First Escape closes help." /><UiHelpButton label="Help with sections" sections={[{ title: "First part", text: "Each part has a title." }, { title: "Second part", text: "Escape closes pinned help." }]} />
  {:else if name==="UiTooltip"}<UiButton title="Save the memory sample" data-shortcut-command="sample.save" {disabled} onclick={()=>status="Save clicked"}>Hover or focus to assign shortcut</UiButton>
  {:else if name==="UiNumberStepper"}<UiNumberStepper label="Size" min={0} max={100} suffix="%" {disabled} value={stepperValue} onchange={next=>{stepperValue=next; status=`Size ${next}%`;}} /><UiNumberStepper label="Opacity" min={0} max={1} step={0.05} allowFractionalInput decimalPlaces={2} {disabled} value={0.5} />
  
{:else if name==="UiLoading"}<UiLoading label="UiLoading sample" /><span>Inline <UiLoading label="UiLoading inline" size={14} inline /> dots <UiLoading label="UiLoading dots" size={14} inline tone="muted" kind="dots" /></span>
{:else if name==="UiResizeHandle"}<div style="display:flex;height:80px"><div style:width={width+"px"} style="background:var(--karatala-color-neutral)">Panel {width}px</div><UiResizeHandle label="Resize panel" value={width} minimum={80} maximum={320} onchange={(next)=>width=next} onreset={()=>width=180} /><div style="flex:1"></div></div><div style="display:flex;height:80px"><div style:width={width+"px"}>With grip</div><UiResizeHandle label="Resize panel with grip" grip value={width} minimum={80} maximum={320} onchange={(next)=>width=next} /></div>
{:else if name==="UiHotkeyEditor"}<UiHotkeyEditor label="Save" bindings={saveShortcuts} defaults={[{ctrl:true,key:"s"}]} {disabled} onchange={next=>{saveShortcuts=next;status="Save: "+next.length+" shortcut(s)";}} /><span class="status">{status}</span>
  {:else if name==="UiKeycap"}<UiKeycap text="Ctrl" pulsing={keycapPulsing} /><UiKeycap text="Enter" tone="gray" /><UiKeycap text="Esc" tone="red" /><UiKeycap text="Ctrl" large pulsing={keycapPulsing} /><UiKeycap text="F5" tone="red" large /><UiSwitch label="Animate" checked={keycapPulsing} onChange={next => keycapPulsing = next} />
  {:else if name==="UiHotkeyHint"}<UiHotkeyHint bindings={[{ctrl:true,key:"s"},{meta:true,key:"s"}]} />
  {:else if name==="UiIcon"}
    <UiIcon name="sharedControls.check" />
    <UiIcon name="sharedControls.remove" />
    <UiIcon name="sharedControls.dropdown" />
    <UiIcon path="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z" label="Star from path" size={20} />
    <span title="Application icon, with an extension-theme fallback">
      <UiIcon name="fileEntries.file" themeKey="extension:.exe" applicationUrl="/sample-icon.svg?application=1" />
    </span>
    <span title="Unavailable application icon, retaining its extension-theme fallback">
      <UiIcon name="fileEntries.file" themeKey="extension:.exe" applicationUrl="/missing-application-icon.png" />
    </span>
    <span title="Explicit icon takes priority over the application icon">
      <UiIcon name="fileEntries.file" value="sharedControls.check" themeKey="extension:.exe" applicationUrl="/sample-icon.svg?application=1" />
    </span>
  {:else if name==="UiIconPicker"}<UiIconPicker value={iconValue} fallbackName="fileEntries.file" {disabled} onChange={next=>{iconValue=next;status="Assigned icon: "+(next??"Inherit");}} />
  {:else if name==="UiSvgIcon"}<div style="width:36px;height:36px"><UiSvgIcon url="/sample-icon.svg" viewBox="0 0 24 24" onError={()=>status="Could not load the sample icon. Reload this example."} /></div>
  {:else if name==="UiMessageBar"}<UiMessageBar role="status" message="The memory sample is ready." />
  {:else if name==="UiPathLabel"}<div style="width:240px;max-width:100%"><UiPathLabel value="/Documents/Projects/Archive/Long folder/recording.wav" /></div>
  {:else if name==="UiFileDate"}<UiFileDate {date} />
  {:else if name==="UiRowSweepHandle"}<UiRowSweepHandle label="Mark sample row" pressed={checked} onclick={()=>checked=!checked} />
  {:else if name==="UiDataTable"||name==="UiTableRow"||name==="UiColumnHeader"}<UiDataTable role="table" aria-label="Sample records" style={"--table-columns:"+width+"px 70px;--table-min-width:220px"}><div class="ui-table-header" role="row"><UiColumnHeader label="Name" sorted={ascending?"ascending":"descending"} {width} onSort={()=>ascending=!ascending} onResize={next=>width=next} onReset={()=>width=180} /><UiColumnHeader label="Size" onSort={()=>status="Sort by size"} /></div>{#each [{name:"Alpha.txt",size:10},{name:"Beta.txt",size:20}] as row,idx}<UiTableRow active={idx===1} selected={idx===0}><span role="cell">{row.name}</span><span role="cell">{row.size}</span></UiTableRow>{/each}</UiDataTable>
  {:else if name==="UiNotification"}<UiButton {disabled} onclick={()=>{for(const sample of noteSamples)addNote(sample.tone);}}>Show one of each</UiButton><UiButton {disabled} onclick={()=>{addNote("danger");addNote("danger");addNote("danger");}}>Add 3 errors</UiButton><UiButton {disabled} onclick={()=>addNote("success")}>Add success (closes after 6 s)</UiButton>{#each notes as note (note.id)}<UiNotification text={note.text} role={note.tone==="danger"||note.tone==="warning"?"alert":"status"} tone={note.tone} timeout={note.timeout} action={note.tone==="neutral"?{label:"Undo",run:()=>status="Undo requested"}:note.tone==="warning"?{label:"Open drive",run:()=>status="Open drive"}:note.tone==="success"?{label:"Undo",run:()=>status="Undo requested"}:note.tone==="info"?{label:"Details",run:()=>status="Details"}:note.tone==="danger"?{label:"Show files",run:()=>status="Show files"}:undefined} onRetry={note.tone==="danger"?()=>status="Retry requested":undefined} onClose={()=>closeNote(note.id)} />{/each}
  {:else if name==="UiWindowIcon"}<UiWindowIcon name="minimize" /><UiWindowIcon name="maximize" /><UiWindowIcon name="restore" /><UiWindowIcon name="close" />
  {:else if name==="UiWindowTitleBar"}<div class="title-stage"><UiWindowTitleBar onclose={()=>status="Close requested"}>{#snippet heading()}<strong>Title at the start</strong>{/snippet}</UiWindowTitleBar></div><div class="title-stage"><UiWindowTitleBar titleAlign="center" onclose={()=>status="Close requested"}>{#snippet start()}<UiButton variant="icon" filled={false} label="Back" onclick={()=>status="Back"}><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z" /></svg></UiButton>{/snippet}{#snippet heading()}<strong>Centered title</strong>{/snippet}<UiButton variant="icon" filled={false} label="Help" onclick={()=>status="Help"}><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z" /></svg></UiButton></UiWindowTitleBar></div>
  {:else if name==="UiWindowDialog"}<UiButton {disabled} onclick={launch}>Open window</UiButton>{#if open}<UiWindowDialog title="Memory window" initialSize={{width:480,height:300}} onClose={close} onFocusReturn={focusReturn}>{#snippet titleButtons()}<UiHelpButton message="Help inside the window. Escape closes help first." />{/snippet}<div class="demo-window-content"><label>Name<input aria-label="Window name" value="Sample" /></label><UiColorPicker label="Window color" value={color} onChange={next=>color=next} /><div class="window-actions"><UiButton onclick={()=>{status="Saved";close();}}>Save</UiButton><UiButton onclick={close}>Cancel</UiButton></div></div></UiWindowDialog>{/if}
  {:else if name==="UiMiniPopup"}<UiButton {disabled} onclick={launch}>Open popup</UiButton>{#if open}<UiMiniPopup title="Memory popup" {trigger} onClose={close} onFocusReturn={focusReturn}><input aria-label="Popup name" value="Sample" /><UiButton onclick={close}>Close</UiButton></UiMiniPopup>{/if}
  {:else if name==="UiConfirmPopover"}<UiButton {disabled} onclick={launch}>Confirm action</UiButton>{#if open}<UiConfirmPopover label="Confirm sample" message="Apply this memory-only action?" confirmLabel="Apply" cancelLabel="Cancel" left={20} top={75} {trigger} pending={false} error="" onConfirm={()=>{status="Applied";close();}} onClose={close} onFocusReturn={focusReturn} />{/if}
  {:else if name==="UiContextMenu"||name==="UiContextSubmenu"||name==="UiContextAction"}<span>Right-click menu of a file in the file table: commands, a submenu and rows of compact actions.</span><UiButton {disabled} onclick={launch}>Open file menu</UiButton>{#if open}<UiContextMenu label="report.pdf" {trigger} anchor={trigger} onClose={close} onFocusReturn={focusReturn}><div class="ui-context-heading">report.pdf</div><UiButton role="menuitem" onclick={()=>{status="Open requested";close();}}><UiIcon name="fileEntries.file" size={16} /><span class="ui-menu-caption">Open</span></UiButton><UiContextSubmenu label="Open with…"><UiButton role="menuitem" onclick={()=>{status="Open with Viewer";close();}}><span class="ui-menu-caption">Viewer</span></UiButton><UiButton role="menuitem" onclick={()=>{status="Open with Editor";close();}}><span class="ui-menu-caption">Editor</span></UiButton></UiContextSubmenu><div class="ui-context-separator" role="separator"></div><div class="ui-context-action-group" role="group" aria-label="Clipboard actions"><UiContextAction label="Copy file" caption="Copy" onclick={()=>{status="Copy requested";close();}}><UiIcon name="fileEntries.file" size={16} /></UiContextAction><UiContextAction label="Reload folder" caption="Reload" onclick={()=>{status="Reload requested";close();}}><UiIcon name="navigation.reload" size={16} /></UiContextAction></div><div class="ui-context-action-group" role="group" aria-label="File operations"><UiContextAction label="Properties" caption="Properties" onclick={()=>{status="Properties requested";close();}}><UiIcon name="toolbar.properties" size={16} /></UiContextAction><UiContextAction label="Delete file" caption="Delete" tone="danger" onclick={()=>{status="Delete requested";close();}}><UiIcon name="sharedControls.remove" size={16} /></UiContextAction></div></UiContextMenu>{/if}
  {/if}
  </div>
  <output class="demo-status" aria-label="Example result">{status}</output>
  <UiTooltip {bindings} {defaults} commands={["sample.save"]} ready={true} validate={()=>""} onAssign={async(command,shortcuts)=>{bindings={...bindings,[command]:shortcuts};status="Shortcut assigned";}} />
</div>
<style>
  .preview-host { min-height:100vh; padding:18px; font:var(--ui-font-normal) var(--ui-font-family); color:var(--karatala-color-text); background:var(--karatala-color-background); }
  .preview-tools { margin-bottom:18px; }
  .sample { display:flex; flex-wrap:wrap; align-items:center; gap:10px; min-height:40px; }
  .demo-status { display:block; block-size:3em; margin-top:22px; color:var(--karatala-color-muted); overflow:auto; }
  /* KoMandir draws menu separators with a faint border color. */
  :global(:root) { --chrome-border: color-mix(in srgb, var(--theme-workbench-border) 45%, transparent); }
  .title-stage { width:100%; }
  .tab-stage { display:flex; flex-direction:column; gap:0; width:100%; }
  .tab-row { padding:0 3px; }
  .tab-panel { padding:6px 10px; --ui-tab-content-background:var(--theme-tabs-background); }
  .tab-note { margin-bottom:8px; }
  .tab-toggle { display:flex; align-items:center; gap:6px; margin-top:10px; }
  .demo-window-content { display:flex; flex-direction:column; align-items:start; height:100%; padding:12px; gap:12px; }
  .window-actions { display:flex; justify-content:end; gap:8px; align-self:stretch; margin-top:auto; }
  :global(.demo-overlay) { position:fixed; z-index:2000; inset:40px 20px auto; padding:18px; background:var(--karatala-color-neutral); color:var(--karatala-color-text); border-radius:6px; display:flex; flex-direction:column; align-items:start; gap:12px; }
</style>
