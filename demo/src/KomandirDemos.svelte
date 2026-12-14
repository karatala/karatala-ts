<script lang="ts">
  import { onMount } from "svelte";
  import { provideKomandirUiHost } from "@karatala/ui-komandir/host.ts";
  import { provideIconPickerHost } from "@karatala/ui-komandir/icon-picker-host.ts";
  import { createMemoryIconPickerHost } from "./icon-picker-memory";
  import palettes from "./palettes.json";
  import Button from "@karatala/ui-komandir/Button.svelte";
  import CheckButton from "@karatala/ui-komandir/CheckButton.svelte";
  import CheckMark from "@karatala/ui-komandir/CheckMark.svelte";
  import ColorPicker from "@karatala/ui-komandir/ColorPicker.svelte";
  import { browserColorSampler } from "@karatala/ui-komandir/color-sampler.ts";
  import ColumnHeader from "@karatala/ui-komandir/ColumnHeader.svelte";
  import ConfirmPopover from "@karatala/ui-komandir/ConfirmPopover.svelte";
  import ContextAction from "@karatala/ui-komandir/ContextAction.svelte";
  import ContextMenu from "@karatala/ui-komandir/ContextMenu.svelte";
  import ContextSubmenu from "@karatala/ui-komandir/ContextSubmenu.svelte";
  import DataTable from "@karatala/ui-komandir/DataTable.svelte";
  import Dropdown from "@karatala/ui-komandir/Dropdown.svelte";
  import FileDate from "@karatala/ui-komandir/FileDate.svelte";
  import HelpButton from "@karatala/ui-komandir/HelpButton.svelte";
  import Icon from "@karatala/ui-komandir/Icon.svelte";
  import IconPicker from "@karatala/ui-komandir/IconPicker.svelte";
  import Keycap from "@karatala/ui-komandir/Keycap.svelte";
import Loading from "@karatala/ui-komandir/Loading.svelte";
import ResizeHandle from "@karatala/ui-komandir/ResizeHandle.svelte";
  import MessageBar from "@karatala/ui-komandir/MessageBar.svelte";
  import MiniPopup from "@karatala/ui-komandir/MiniPopup.svelte";
  import Notification from "@karatala/ui-komandir/Notification.svelte";
  import NumberStepper from "@karatala/ui-komandir/NumberStepper.svelte";
  import PathLabel from "@karatala/ui-komandir/PathLabel.svelte";
  import RowSweepHandle from "@karatala/ui-komandir/RowSweepHandle.svelte";
  import SegmentedControl from "@karatala/ui-komandir/SegmentedControl.svelte";
  import ShortcutHint from "@karatala/ui-komandir/ShortcutHint.svelte";
  import SplitButton from "@karatala/ui-komandir/SplitButton.svelte";
  import SvgIcon from "@karatala/ui-komandir/SvgIcon.svelte";
  import Switch from "@karatala/ui-komandir/Switch.svelte";
  import TableRow from "@karatala/ui-komandir/TableRow.svelte";
  import TabSurface from "@karatala/ui-komandir/TabSurface.svelte";
  import TextEditor from "@karatala/ui-komandir/TextEditor.svelte";
  import Tooltip from "@karatala/ui-komandir/Tooltip.svelte";
  import WindowDialog from "@karatala/ui-komandir/WindowDialog.svelte";
  import WindowTitleBar from "@karatala/ui-komandir/WindowTitleBar.svelte";
  let { name }: { name: string } = $props();
  let value=$state("all"); let color=$state("#4e7aff"); let checked=$state(false); const demoTabs=["Documents","Downloads","Projects"]; let demoTab=$state("Documents"); let disabled=$state(false); let open=$state(false); let status=$state("Ready"); let width=$state(180); let ascending=$state(true); let trigger=$state<HTMLElement|null>(null);
  let bindings=$state({"sample.save":[{ctrl:true,key:"s"}]});
  let iconValue=$state<string>(); let keycapPulsing=$state(true); let stepperValue=$state(75);
  let editorText=$state("A local, editable document.\nNo files or network are used by this example.");
  let editorReadOnly=$state(false);
  let textEditor: ReturnType<typeof TextEditor> | undefined = $state();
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
  function addNote(tone:DemoNote["tone"]){const sample=noteSamples.find(item=>item.tone===tone)!;notes.push({...sample,id:++noteId,text:notes.some(item=>item.tone===tone)?sample.text+" ("+(noteId)+")":sample.text});}
  function closeNote(id:number){notes=notes.filter(item=>item.id!==id);}
</script>
<div class="preview-host">
  {#if ["Button","IconPicker","CheckButton","Switch","Dropdown","SegmentedControl","TabSurface","SplitButton","Tooltip","Notification","WindowDialog","MiniPopup","ConfirmPopover","ContextMenu","ContextSubmenu","ContextAction"].includes(name)}<div class="preview-tools"><CheckButton label="Disabled" checked={disabled} onChange={next=>disabled=next} /></div>{/if}
  <div class="sample">
  {#if name==="TextEditor"}<div class="preview-tools"><Button disabled={editorReadOnly} onclick={()=>textEditor?.applyEdit((source,selection)=>{const content=source.slice(selection.start,selection.end)||"text";return{start:selection.start,end:selection.end,text:`**${content}**`,selectionStart:selection.start+2,selectionEnd:selection.start+2+content.length};})}>Bold selection</Button><CheckButton label="Read only" checked={editorReadOnly} onChange={next=>editorReadOnly=next} /></div><div style="width:100%;height:320px"><TextEditor bind:this={textEditor} label="Example document" language="markdown" bind:value={editorText} readOnly={editorReadOnly} loadEngine={loadEditor} fill oninput={value=>status=`${value.length} characters`} onerror={()=>status="Cannot start the local editor"} /></div>
  {:else if name==="Button"}<Button {disabled} onclick={()=>status="Default clicked"}>Default</Button><Button tone="primary" {disabled} onclick={()=>status="Saved"}>Save</Button><Button tone="danger" {disabled}>Remove</Button><Button flat {disabled}>Flat</Button><Button icon label="Close example" {disabled} onclick={()=>status="Close requested"}><Icon name="sharedControls.remove" /></Button><Button icon ghost label="Ghost close example" {disabled}><Icon name="sharedControls.remove" /></Button>
    {:else if name==="CheckButton"}<CheckButton label="Include folders" {checked} {disabled} onChange={next=>checked=next} />
  {:else if name==="CheckMark"}<CheckMark checked={false} /><CheckMark checked /><CheckMark checked size={14} />
  {:else if name==="Switch"}<Switch label="Automatic mode" {checked} {disabled} onChange={next=>checked=next} /><Switch label="Automatic mode without text" compact {checked} {disabled} onChange={next=>checked=next} />
  {:else if name==="ColorPicker"}<ColorPicker label="Item color" value={color} colorSampler={browserColorSampler()} draggable onChange={next=>{color=next;status="Committed color: "+next;}} />
  {:else if name==="Dropdown"}<div style="width:240px;max-width:100%"><Dropdown label="File scope" {value} {options} {disabled} onChange={select} /></div>
  {:else if name==="SegmentedControl"}<SegmentedControl label="File scope" {value} {options} {disabled} onChange={select} />
  {:else if name==="TabSurface"}<div class="tab-stage"><span class="tab-note">Folder tabs above a file panel. The selected tab has the accent line only in the active panel.</span><div class="ui-tab-row tab-row" role="tablist" aria-label="Folder tabs">{#each demoTabs as tab}<TabSurface selected={demoTab===tab} accented={!checked}><button type="button" class="tab-label" role="tab" aria-selected={demoTab===tab} onclick={()=>{demoTab=tab;status="Opened tab "+tab;}}><Icon name="fileEntries.file" value="theme:memory/icons/folder.svg" size={13} /><span>{tab}</span></button><Button icon plain label={"Close "+tab} {disabled} onclick={()=>status="Close requested: "+tab}><Icon name="sharedControls.remove" size={12} /></Button></TabSurface>{/each}</div><div class="tab-panel ui-tab-content-header" style={checked ? "--ui-tab-edge:transparent" : undefined}>C:\Users\{demoTab}</div><label class="tab-toggle"><input type="checkbox" bind:checked /> Show as inactive panel</label></div>
  {:else if name==="SplitButton"}<SplitButton label="Save" menuLabel="More save actions" expanded={open} {disabled} onAction={()=>status="Saved"} onMenu={element=>{trigger=element;open=!open;}}>Save</SplitButton>{#if open}<ContextMenu label="Save actions" {trigger} anchor={trigger} onClose={close} onFocusReturn={focusReturn}><Button role="menuitem" onclick={()=>{status="Save as requested";close();}}>Save as</Button></ContextMenu>{/if}
  {:else if name==="HelpButton"}<HelpButton message="A real pinned help tooltip. First Escape closes help." />
  {:else if name==="Tooltip"}<Button title="Save the memory sample" data-shortcut-command="sample.save" {disabled} onclick={()=>status="Save clicked"}>Hover or focus to assign shortcut</Button>
  {:else if name==="NumberStepper"}<NumberStepper label="Size" min={0} max={100} suffix="%" {disabled} value={stepperValue} onchange={next=>{stepperValue=next; status=`Size ${next}%`;}} /><NumberStepper label="Opacity" min={0} max={1} step={0.05} allowFractionalInput decimalPlaces={2} {disabled} value={0.5} />
  
{:else if name==="Loading"}<Loading label="Loading sample" /><span>Inline <Loading label="Loading inline" size={14} inline /> dots <Loading label="Loading dots" size={14} inline tone="muted" kind="dots" /></span>
{:else if name==="ResizeHandle"}<div style="display:flex;height:80px"><div style:width={width+"px"} style="background:var(--karatala-color-control,#333)">Panel {width}px</div><ResizeHandle label="Resize panel" value={width} minimum={80} maximum={320} onchange={(next)=>width=next} onreset={()=>width=180} /><div style="flex:1"></div></div><div style="display:flex;height:80px"><div style:width={width+"px"}>With grip</div><ResizeHandle label="Resize panel with grip" grip value={width} minimum={80} maximum={320} onchange={(next)=>width=next} /></div>
{:else if name==="Keycap"}<Keycap text="Ctrl" pulsing={keycapPulsing} /><Keycap text="Enter" tone="gray" /><Keycap text="Esc" tone="red" /><Keycap text="Ctrl" large pulsing={keycapPulsing} /><Keycap text="F5" tone="red" large /><Switch label="Animate" checked={keycapPulsing} onChange={next => keycapPulsing = next} />
  {:else if name==="ShortcutHint"}<ShortcutHint bindings={[{ctrl:true,key:"s"},{meta:true,key:"s"}]} />
  {:else if name==="Icon"}
    <Icon name="sharedControls.check" />
    <Icon name="sharedControls.remove" />
    <Icon name="sharedControls.dropdown" />
    <Icon path="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z" label="Star from path" size={20} />
    <span title="Application icon, with an extension-theme fallback">
      <Icon name="fileEntries.file" themeKey="extension:.exe" applicationUrl="/sample-icon.svg?application=1" />
    </span>
    <span title="Unavailable application icon, retaining its extension-theme fallback">
      <Icon name="fileEntries.file" themeKey="extension:.exe" applicationUrl="/missing-application-icon.png" />
    </span>
    <span title="Explicit icon takes priority over the application icon">
      <Icon name="fileEntries.file" value="sharedControls.check" themeKey="extension:.exe" applicationUrl="/sample-icon.svg?application=1" />
    </span>
  {:else if name==="IconPicker"}<IconPicker value={iconValue} fallbackName="fileEntries.file" {disabled} onChange={next=>{iconValue=next;status="Assigned icon: "+(next??"Inherit");}} />
  {:else if name==="SvgIcon"}<div style="width:36px;height:36px"><SvgIcon url="/sample-icon.svg" viewBox="0 0 24 24" onError={()=>status="Could not load the sample icon. Reload this example."} /></div>
  {:else if name==="MessageBar"}<MessageBar role="status" message="The memory sample is ready." />
  {:else if name==="PathLabel"}<div style="width:240px;max-width:100%"><PathLabel value="/Documents/Projects/Archive/Long folder/recording.wav" /></div>
  {:else if name==="FileDate"}<FileDate {date} />
  {:else if name==="RowSweepHandle"}<RowSweepHandle label="Mark sample row" pressed={checked} onclick={()=>checked=!checked} />
  {:else if name==="DataTable"||name==="TableRow"||name==="ColumnHeader"}<DataTable role="table" aria-label="Sample records" style={"--table-columns:"+width+"px 70px;--table-min-width:220px"}><div class="ui-table-header" role="row"><ColumnHeader label="Name" sorted={ascending?"ascending":"descending"} {width} onSort={()=>ascending=!ascending} onResize={next=>width=next} onReset={()=>width=180} /><ColumnHeader label="Size" onSort={()=>status="Sort by size"} /></div>{#each [{name:"Alpha.txt",size:10},{name:"Beta.txt",size:20}] as row,idx}<TableRow active={idx===1} selected={idx===0}><span role="cell">{row.name}</span><span role="cell">{row.size}</span></TableRow>{/each}</DataTable>
  {:else if name==="Notification"}<Button {disabled} onclick={()=>{for(const sample of noteSamples)addNote(sample.tone);}}>Show one of each</Button><Button {disabled} onclick={()=>{addNote("danger");addNote("danger");addNote("danger");}}>Add 3 errors</Button><Button {disabled} onclick={()=>addNote("success")}>Add success (closes after 6 s)</Button>{#each notes as note (note.id)}<Notification text={note.text} role={note.tone==="danger"||note.tone==="warning"?"alert":"status"} tone={note.tone} timeout={note.timeout} action={note.tone==="neutral"?{label:"Undo",run:()=>status="Undo requested"}:note.tone==="warning"?{label:"Open drive",run:()=>status="Open drive"}:note.tone==="success"?{label:"Undo",run:()=>status="Undo requested"}:note.tone==="info"?{label:"Details",run:()=>status="Details"}:note.tone==="danger"?{label:"Show files",run:()=>status="Show files"}:undefined} onRetry={note.tone==="danger"?()=>status="Retry requested":undefined} onClose={()=>closeNote(note.id)} />{/each}
  {:else if name==="WindowTitleBar"}<div class="title-stage"><WindowTitleBar onclose={()=>status="Close requested"}>{#snippet heading()}<strong>Title at the start</strong>{/snippet}</WindowTitleBar></div><div class="title-stage"><WindowTitleBar titleAlign="center" onclose={()=>status="Close requested"}>{#snippet start()}<Button icon ghost label="Back" onclick={()=>status="Back"}><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z" /></svg></Button>{/snippet}{#snippet heading()}<strong>Centered title</strong>{/snippet}<Button icon ghost label="Help" onclick={()=>status="Help"}><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z" /></svg></Button></WindowTitleBar></div>
  {:else if name==="WindowDialog"}<Button {disabled} onclick={launch}>Open window</Button>{#if open}<WindowDialog title="Memory window" initialSize={{width:480,height:300}} onClose={close} onFocusReturn={focusReturn}>{#snippet titleButtons()}<HelpButton message="Help inside the window. Escape closes help first." />{/snippet}<div class="demo-window-content"><label>Name<input aria-label="Window name" value="Sample" /></label><ColorPicker label="Window color" value={color} onChange={next=>color=next} /><div class="window-actions"><Button onclick={()=>{status="Saved";close();}}>Save</Button><Button onclick={close}>Cancel</Button></div></div></WindowDialog>{/if}
  {:else if name==="MiniPopup"}<Button {disabled} onclick={launch}>Open popup</Button>{#if open}<MiniPopup title="Memory popup" {trigger} onClose={close} onFocusReturn={focusReturn}><input aria-label="Popup name" value="Sample" /><Button onclick={close}>Close</Button></MiniPopup>{/if}
  {:else if name==="ConfirmPopover"}<Button {disabled} onclick={launch}>Confirm action</Button>{#if open}<ConfirmPopover label="Confirm sample" message="Apply this memory-only action?" confirmLabel="Apply" cancelLabel="Cancel" left={20} top={75} {trigger} pending={false} error="" onConfirm={()=>{status="Applied";close();}} onClose={close} onFocusReturn={focusReturn} />{/if}
  {:else if name==="ContextMenu"||name==="ContextSubmenu"||name==="ContextAction"}<span>Right-click menu of a file in the file table: commands, a submenu and rows of compact actions.</span><Button {disabled} onclick={launch}>Open file menu</Button>{#if open}<ContextMenu label="report.pdf" {trigger} anchor={trigger} onClose={close} onFocusReturn={focusReturn}><div class="ui-context-heading">report.pdf</div><Button role="menuitem" onclick={()=>{status="Open requested";close();}}><Icon name="fileEntries.file" size={16} /><span class="ui-menu-caption">Open</span></Button><ContextSubmenu label="Open with…"><Button role="menuitem" onclick={()=>{status="Open with Viewer";close();}}><span class="ui-menu-caption">Viewer</span></Button><Button role="menuitem" onclick={()=>{status="Open with Editor";close();}}><span class="ui-menu-caption">Editor</span></Button></ContextSubmenu><div class="ui-context-separator" role="separator"></div><div class="ui-context-action-group" role="group" aria-label="Clipboard actions"><ContextAction label="Copy file" caption="Copy" onclick={()=>{status="Copy requested";close();}}><Icon name="fileEntries.file" size={16} /></ContextAction><ContextAction label="Reload folder" caption="Reload" onclick={()=>{status="Reload requested";close();}}><Icon name="navigation.reload" size={16} /></ContextAction></div><div class="ui-context-action-group" role="group" aria-label="File operations"><ContextAction label="Properties" caption="Properties" onclick={()=>{status="Properties requested";close();}}><Icon name="toolbar.properties" size={16} /></ContextAction><ContextAction label="Delete file" caption="Delete" tone="danger" onclick={()=>{status="Delete requested";close();}}><Icon name="sharedControls.remove" size={16} /></ContextAction></div></ContextMenu>{/if}
  {/if}
  </div>
  <output class="demo-status" aria-label="Example result">{status}</output>
  <Tooltip {bindings} {defaults} commands={["sample.save"]} ready={true} validate={()=>""} onAssign={async(command,shortcuts)=>{bindings={...bindings,[command]:shortcuts};status="Shortcut assigned";}} />
</div>
<style>
  .preview-host { min-height:100vh; padding:18px; font:var(--ui-font-normal) var(--ui-font-family); color:var(--theme-workbench-foreground); background:var(--theme-workbench-background); }
  .preview-tools { margin-bottom:18px; }
  .sample { display:flex; flex-wrap:wrap; align-items:center; gap:10px; min-height:40px; }
  .demo-status { display:block; block-size:3em; margin-top:22px; color:var(--theme-workbench-muted); overflow:auto; }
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
  :global(.demo-overlay) { position:fixed; z-index:2000; inset:40px 20px auto; padding:18px; background:var(--theme-workbench-raised); color:var(--theme-workbench-foreground); border-radius:6px; display:flex; flex-direction:column; align-items:start; gap:12px; }
</style>
