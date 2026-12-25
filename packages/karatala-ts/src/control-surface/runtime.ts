import type { ControlSurfaceDiagnostic } from "./block-text";
import type { ControlSurfaceClock, ControlSurfaceHost, HostAction, HostTrackParameter, HostTrackRef } from "./host";
import { calibrateColor, parseHexColor } from "./surface-color";
import type { SurfaceDocument, SurfaceValueEncoding, SurfaceWidget } from "./surface-document";
import { ZONE_MODIFIER_BITS, type ZoneBinding, type ZoneDocument } from "./zone-document";

const SWITCH_ACTIONS: ReadonlySet<string> = new Set<HostTrackParameter>(["TrackMute", "TrackSolo", "TrackRecordArm", "TrackEffectsBypass", "TrackInvertPolarity"]);
const VALUE_ACTIONS: ReadonlySet<string> = new Set<HostTrackParameter>(["TrackVolume", "TrackPan", "TrackPanWidth"]);
const HOST_ACTIONS: ReadonlySet<string> = new Set<HostAction>(["Play", "Stop", "Record", "Rewind", "FastForward", "CycleTimeline", "ClearAllSolo"]);
const CORE_ACTIONS: ReadonlySet<string> = new Set(["NoAction", "Modifier", "GoZone", "GoHome", "EnterZoneLayer", "ExitZoneLayer", "LeaveSubZone", "FixedRGBColorDisplay", "SendMIDIMessage", "Bank", "SetHoldTime", "SetDoublePressTime", "SetBlinkTime"]);
/** Core actions whose button shows a state. */
const STATE_CORE_ACTIONS: ReadonlySet<string> = new Set(["Modifier", "GoZone", "GoHome", "LeaveSubZone"]);
/** Only one of these modifiers is on at a time. */
const EXCLUSIVE_MODIFIERS = ["Marker", "Nudge", "Zoom", "Scrub"];
const TRACK_TARGETS: ReadonlySet<string> = new Set(["SelectedTrack", "MasterTrack"]);
const MODIFIER_MODES: ReadonlySet<string> = new Set(["Latch", "Momentary", "Hybrid"]);
/** Default times of ReaControlSurface (Scripts/settings_schema.conf). */
const HOLD_DELAY_MS = 1000;
const LONG_HOLD_DELAY_MS = 2000;
/** Rewind and FastForward on a plain press run one time, then again at this interval after this delay while the button is held. */
const WIND_REPEAT_DELAY_MS = 400;
const WIND_REPEAT_MS = 150;
const WIND_ACTIONS: ReadonlySet<string> = new Set(["Rewind", "FastForward"]);
const DOUBLE_PRESS_WINDOW_MS = 400;
const MODIFIER_TAP_WINDOW_MS = 100;
const BLINK_INTERVAL_MS = 500;
const BLACK: Rgb = [0, 0, 0];

type Rgb = [number, number, number];

/** What one control does in the active Zones for one set of modifiers and one gesture. */
export interface SurfaceBindingView { gesture: string | null; label: string; modifiers: string[]; }

/** State of one widget for an on-screen picture of the device. */
export interface SurfaceWidgetView {
    /** All assignments of the widget in the first active Zone that has this widget. */
    bindings: SurfaceBindingView[];
    /** Color of the light as `#RRGGBB`, or null when the active Zones give no color. */
    color: string | null;
    /** False when the widget does nothing with the modifiers that are on now. */
    hasAction: boolean;
    isOn: boolean;
    /** Short text of the action with the modifiers that are on now. Empty when there is no action. */
    label: string;
    /** Value from 0 to 1 of a fader or an encoder with a value action. null when there is no value. */
    value: number | null;
}

export interface SurfaceView {
    /** Modifiers that are on. */
    modifiers: string[];
    widgets: Map<string, SurfaceWidgetView>;
    /** Names of the active Zones from the highest priority to the lowest. */
    zones: string[];
}
type BindingKind = "command" | "core" | "host" | "inert" | "switch" | "value";

interface RuntimeBinding {
    action: string;
    blink: { intervalMs: number | null; mode: "Active" | "Always" | "Inactive" } | null;
    /** Bytes of SendMIDIMessage. */
    bytes: number[];
    /** StateColors: entry 0 is for the off state, entry 1 for the on state. null is an entry that the core cannot show. */
    colors: (Rgb | null)[] | null;
    commandId: string;
    delayMs: number;
    gesture: ZoneBinding["gesture"];
    hasState: boolean;
    kind: BindingKind;
    line: number;
    params: string[];
    properties: Map<string, string>;
    repeatMs: number;
    runCount: number;
    writesFeedback: boolean;
    zone: LoadedZone;
}

interface LoadedZone {
    byWidget: Map<string, Map<number, RuntimeBinding[]>>;
    document: ZoneDocument;
    events: Map<string, RuntimeBinding[]>;
    included: LoadedZone[];
    track: HostTrackRef;
}

interface PressState {
    cancels: (() => void)[];
    holdFired: boolean;
    list: RuntimeBinding[];
    pressedAt: number;
    revision: number;
    wasEngaged: boolean;
}

const defaultClock: ControlSurfaceClock = {
    now: () => Date.now(),
    setTimer: (callback, delayMs) => {
        const timer = setTimeout(callback, delayMs);
        return () => clearTimeout(timer);
    },
};

function sameBytes(data: readonly number[], expected: readonly number[] | undefined): boolean {
    return Boolean(expected) && data.length === expected!.length && expected!.every((byte, idx) => data[idx] === byte);
}

function decodeValue(data: readonly number[], encoding: SurfaceValueEncoding | undefined): number | null {
    if (!encoding || data.length !== 3) return null;
    if (encoding.encoding === "MIDI14") return data[0] === encoding.status ? ((data[2] << 7) | data[1]) / 16383 : null;
    return data[0] === encoding.message[0] && data[1] === encoding.message[1] ? data[2] / 127 : null;
}

function encodeValue(value: number, encoding: SurfaceValueEncoding): number[] {
    const clamped = Math.min(1, Math.max(0, value));
    if (encoding.encoding === "MIDI7") return [...encoding.message, Math.round(clamped * 127)];
    const raw = Math.round(clamped * 16383);
    return [encoding.status, raw & 127, raw >> 7];
}

/** Reads `"90 3D 7f"` as bytes. Returns null when a part is not a hexadecimal byte. */
function readHexBytes(text: string | undefined): number[] | null {
    const parts = (text ?? "").replace(/^"|"$/g, "").trim().split(/\s+/).filter(Boolean);
    return parts.length && parts.every((part) => /^[0-9a-f]{1,2}$/i.test(part)) ? parts.map((part) => parseInt(part, 16)) : null;
}

/**
 * Connects one Surface and its Zones to an application.
 * The owner passes each incoming MIDI message to handleMidi and calls refresh after application state changes.
 */
export class ControlSurfaceRuntime {
    readonly diagnostics: ControlSurfaceDiagnostic[];
    private readonly colors = new Map<string, Rgb>();
    private readonly engaged = new Set<string>();
    private readonly lastPressAt = new Map<string, number>();
    private readonly lastSent = new Map<string, string>();
    private readonly pressed = new Map<string, PressState>();
    /** Light state that a SendMIDIMessage line gave to a widget. It stays until the runtime sends another state to this widget, the same as on the device. */
    private readonly rawStates = new Map<string, boolean>();
    private readonly shown = new Map<string, { color: Rgb | null; isOn: boolean; value: number | null }>();
    private readonly touchedWidgets = new Set<string>();
    private readonly zones = new Map<string, LoadedZone>();
    private blinkCancel: (() => void) | null = null;
    private blinkMs = BLINK_INTERVAL_MS;
    private disposed = false;
    private doublePressMs = DOUBLE_PRESS_WINDOW_MS;
    private goZone: LoadedZone | null = null;
    private home: LoadedZone | null = null;
    private layer: LoadedZone | null = null;
    private layerTrack: HostTrackRef = { kind: "selected" };
    private stackRevision = 0;
    private started = false;
    /** Called after each refresh. The owner of an on-screen picture reads view() there. */
    onChange: (() => void) | null = null;

    constructor(private readonly surface: SurfaceDocument, zones: ZoneDocument | readonly ZoneDocument[], private readonly host: ControlSurfaceHost, private readonly send: (data: number[]) => void, private readonly clock: ControlSurfaceClock = defaultClock) {
        const documents = Array.isArray(zones) ? zones as readonly ZoneDocument[] : [zones as ZoneDocument];
        this.diagnostics = [...surface.diagnostics, ...documents.flatMap((document) => document.diagnostics.map((diagnostic) => ({ ...diagnostic, zone: document.name })))];
        const widgetNames = new Set(surface.widgets.map((widget) => widget.name));
        for (const document of documents) {
            if (this.zones.has(document.name)) this.report(document, 1, `The Zone folder has two Zones with the name "${document.name}". Give each Zone file its own name.`, "error");
            else this.zones.set(document.name, this.loadZone(document, widgetNames));
        }
        const homes = documents.filter((document) => document.role === "Home");
        const homeDocument = homes[0] ?? (documents.length === 1 ? documents[0] : undefined);
        if (!homeDocument) this.diagnostics.push({ line: 1, message: "The Zone folder has no Home Zone. One file must start with: @Zone { Version=2 Role=Home }", severity: "error", zone: documents[0]?.name ?? "Home" });
        for (const extra of homes.slice(1)) this.report(extra, 1, `Zone "${homes[0].name}" is also a Home Zone. Only one Zone can have Role=Home.`, "error");
        this.home = homeDocument ? this.zones.get(homeDocument.name) ?? null : null;
        for (const zone of this.zones.values()) {
            for (const name of zone.document.includedZones) {
                const included = this.zones.get(name);
                if (included) zone.included.push(included);
                else this.report(zone.document, 1, `IncludedZones names the Zone "${name}", but there is no Zone file with this name.`, "error");
            }
            for (const name of zone.document.zoneLayers) if (this.zones.get(name)?.document.role !== "Layer") this.report(zone.document, 1, `ZoneLayers names the Zone "${name}", but there is no Zone file with this name and Role=Layer.`, "error");
            for (const binding of [...zone.byWidget.values()].flatMap((byMask) => [...byMask.values()].flat()).concat([...zone.events.values()].flat())) {
                const target = this.zones.get(binding.params[0])?.document;
                const problem = binding.action === "GoZone" && (!target || target.role === "Home" || target.role === "Layer") ? "GoZone needs the name of a Zone file that is not the Home Zone and not a Layer, for example: Pan GoZone Pan"
                    : binding.action === "EnterZoneLayer" && target?.role !== "Layer" ? "EnterZoneLayer needs the name of a Zone file with Role=Layer"
                    : "";
                if (!problem) continue;
                binding.kind = "inert";
                this.diagnostics.push({ line: binding.line, message: `"${binding.action} ${binding.params[0] ?? ""}": ${problem}.`, severity: "error", zone: zone.document.name });
            }
        }
    }

    /** Returns true when the message belongs to a widget of the Surface. */
    handleMidi(data: readonly number[]): boolean {
        if (this.disposed) return false;
        for (const widget of this.surface.widgets) {
            if (sameBytes(data, widget.press?.on)) return this.press(widget.name, true);
            if (sameBytes(data, widget.press?.off)) return this.press(widget.name, false);
            if (sameBytes(data, widget.touch?.on)) { this.touchedWidgets.add(widget.name); return true; }
            if (sameBytes(data, widget.touch?.off)) { this.touchedWidgets.delete(widget.name); return true; }
            const value = decodeValue(data, widget.value);
            if (value !== null) {
                this.setValue(widget.name, value);
                return true;
            }
            if (widget.encoder && data.length === 3 && data[0] === widget.encoder.message[0] && data[1] === widget.encoder.message[1]) {
                const profile = widget.encoder.profile;
                const increaseIdx = profile.increase.indexOf(data[2]);
                const stepIdx = increaseIdx >= 0 ? increaseIdx : profile.decrease.indexOf(data[2]);
                if (stepIdx >= 0) this.turn(widget, increaseIdx >= 0, stepIdx);
                return true;
            }
        }
        return false;
    }

    /** Input without the device, for example a mouse press on the on-screen picture. It uses the same path as a MIDI message. The owner calls refresh after it. */
    pressWidget(widgetName: string, isDown: boolean): void {
        if (!this.disposed && this.widget(widgetName)?.press) this.press(widgetName, isDown);
    }

    /** Turns an encoder by a number of slowest steps. A positive number turns it to the right. */
    turnWidget(widgetName: string, steps: number): void {
        const widget = this.widget(widgetName);
        if (this.disposed || !widget?.encoder) return;
        for (let step = 0; step < Math.min(64, Math.abs(Math.trunc(steps))); step++) this.turn(widget, steps > 0, 0);
    }

    /** Sets the value from 0 to 1 of a fader. */
    setWidgetValue(widgetName: string, value: number): void {
        if (!this.disposed && this.widget(widgetName)?.value && Number.isFinite(value)) this.setValue(widgetName, Math.min(1, Math.max(0, value)));
    }

    /** While a widget is touched, the runtime does not send value feedback to a motor fader that has SuppressWhileTouched. */
    touchWidget(widgetName: string, isTouched: boolean): void {
        if (this.disposed || !this.widget(widgetName)?.touch) return;
        if (isTouched) this.touchedWidgets.add(widgetName);
        else this.touchedWidgets.delete(widgetName);
    }

    /** State of all widgets after the last refresh, for an on-screen picture of the device. */
    view(): SurfaceView {
        const stack = this.stack();
        const widgets = new Map<string, SurfaceWidgetView>();
        for (const widget of this.surface.widgets) {
            const list = this.resolve(widget.name).filter((binding) => binding.kind !== "inert");
            const main = list.find((binding) => binding.gesture === null) ?? list.find((binding) => binding.gesture === "Increase") ?? list[0];
            const byMask = stack.find((zone) => zone.byWidget.has(widget.name))?.byWidget.get(widget.name);
            const bindings = [...byMask ?? []].flatMap(([mask, items]) => items.filter((binding) => binding.kind !== "inert").map((binding) => ({ gesture: binding.gesture, label: this.labelOf(binding), modifiers: Object.keys(ZONE_MODIFIER_BITS).filter((modifier) => mask & ZONE_MODIFIER_BITS[modifier]) })));
            const state = this.shown.get(widget.name);
            widgets.set(widget.name, { bindings, color: state?.color ? `#${state.color.map((channel) => channel.toString(16).padStart(2, "0")).join("")}` : null, hasAction: list.length > 0, isOn: state?.isOn ?? false, label: main ? this.labelOf(main) : "", value: state?.value ?? null });
        }
        return { modifiers: Object.keys(ZONE_MODIFIER_BITS).filter((modifier) => this.engaged.has(modifier)), widgets, zones: [...new Set(stack.map((zone) => zone.document.name))] };
    }

    /** Sends feedback for every widget whose state changed after the last call. The first call also runs the `On SurfaceInitialization` and `On ZoneActivation` lines of the Home Zone. */
    refresh(): void {
        if (this.disposed) return;
        if (!this.started) {
            this.started = true;
            if (this.home) for (const zone of [this.home, ...this.home.included]) this.runEvent(zone, "SurfaceInitialization");
            this.activate(this.home);
        }
        const now = this.clock.now();
        let nextBlinkAt = Infinity;
        for (const widget of this.surface.widgets) {
            const writers = this.resolve(widget.name).filter((binding) => binding.writesFeedback);
            const stateful = writers.filter((binding) => binding.hasState);
            const source = stateful[stateful.length - 1] ?? writers.find((binding) => binding.blink);
            let value = stateful.length ? this.valueOf(source!) : writers.some((binding) => this.valueOf(binding) > 0) ? 1 : 0;
            const blink = source?.blink;
            if (blink && (blink.mode === "Always" || (blink.mode === "Active") === (value > 0))) {
                const interval = blink.intervalMs ?? this.blinkMs;
                value = Math.floor(now / interval) % 2 === 0 ? 1 : 0;
                nextBlinkAt = Math.min(nextBlinkAt, (Math.floor(now / interval) + 1) * interval);
            }
            if (widget.stateFeedback && this.sendChanged(`${widget.name}:state`, value > 0 ? widget.stateFeedback.on : widget.stateFeedback.off)) this.rawStates.delete(widget.name);
            let color = writers.length ? this.colors.get(widget.name) ?? BLACK : BLACK;
            let hasColor = false;
            for (const writer of writers) {
                const isOn = (writer === source ? value : this.valueOf(writer)) > 0;
                const entry = writer.colors ? writer.colors[isOn ? 1 : 0] : writer.action === "NoAction" ? BLACK : undefined;
                if (entry) color = entry;
                hasColor ||= Boolean(writer.colors);
            }
            this.colors.set(widget.name, color);
            if (widget.colorFeedback) this.sendColor(widget, color, value > 0);
            const valueBinding = writers.find((candidate) => candidate.gesture === null && candidate.kind === "value");
            const level = valueBinding ? this.host.getTrackParameter(this.trackOf(valueBinding), valueBinding.action as HostTrackParameter) : undefined;
            if (widget.valueFeedback && level !== undefined && !(widget.valueFeedback.suppressWhileTouched && this.touchedWidgets.has(widget.name))) this.sendChanged(`${widget.name}:value`, encodeValue(level, widget.valueFeedback));
            this.shown.set(widget.name, { color: hasColor || color !== BLACK ? color : null, isOn: this.rawStates.get(widget.name) ?? value > 0, value: level ?? null });
        }
        if (nextBlinkAt < Infinity && !this.blinkCancel) this.blinkCancel = this.clock.setTimer(() => {
            this.blinkCancel = null;
            this.refresh();
        }, Math.max(1, nextBlinkAt - now));
        this.onChange?.();
    }

    /** Turns every light off. A motor fader stays in its place. */
    clear(): void {
        for (const widget of this.surface.widgets) {
            this.lastSent.delete(`${widget.name}:state`);
            this.lastSent.delete(`${widget.name}:color`);
            if (widget.stateFeedback) this.sendChanged(`${widget.name}:state`, widget.stateFeedback.off);
            if (widget.colorFeedback) this.sendColor(widget, BLACK, false);
        }
    }

    /** Stops all timers. Call it before the runtime is dropped. */
    dispose(): void {
        this.disposed = true;
        this.blinkCancel?.();
        this.blinkCancel = null;
        for (const state of this.pressed.values()) for (const cancel of state.cancels) cancel();
        this.pressed.clear();
    }

    private report(document: ZoneDocument, line: number, message: string, severity: ControlSurfaceDiagnostic["severity"]): void {
        this.diagnostics.push({ line, message, severity, zone: document.name });
    }

    private loadZone(document: ZoneDocument, widgetNames: ReadonlySet<string>): LoadedZone {
        const zone: LoadedZone = { byWidget: new Map(), document, events: new Map(), included: [], track: { kind: document.target === "MasterTrack" ? "master" : "selected" } };
        const hasTrack = document.target === null || TRACK_TARGETS.has(document.target);
        if (!hasTrack) this.report(document, 1, `Target=${document.target} is not supported. The track actions of this Zone do nothing. Supported: Target=SelectedTrack and Target=MasterTrack.`, "unsupported");
        if (document.bankTarget) this.report(document, 1, `BankTarget=${document.bankTarget} is not supported. The Bank action of this Zone does nothing.`, "unsupported");
        const build = (source: ZoneBinding, widget: string): RuntimeBinding => {
            const params = source.params.filter((param) => param !== "Blink");
            const label = `${source.action}${params[0] ? ` ${params[0]}` : ""}`;
            const where = widget ? ` on widget "${widget}"` : "";
            const binding: RuntimeBinding = { action: source.action, blink: null, bytes: [], colors: null, commandId: "", delayMs: source.gesture === "LongHold" ? LONG_HOLD_DELAY_MS : HOLD_DELAY_MS, gesture: source.gesture, hasState: false, kind: "inert", line: source.line, params, properties: source.properties, repeatMs: 0, runCount: 1, writesFeedback: !["No", "None"].includes(source.properties.get("Feedback") ?? ""), zone };
            const unsupported = (reason: string): void => this.report(document, source.line, `Action "${label}"${where} ${reason} The control does nothing.`, "unsupported");
            const invalid = (example: string): void => this.report(document, source.line, `Action "${label}"${where} has a missing or wrong value. Example: ${example}`, "error");
            const number = (key: string, fallback: number, lowest: number): number => {
                if (!source.properties.has(key)) return fallback;
                const value = Number(source.properties.get(key));
                if (Number.isInteger(value) && value >= lowest) return value;
                this.report(document, source.line, `${key}=${source.properties.get(key)}${where} is not a correct value. Use a whole number, for example: ${key}=${Math.max(lowest, 100)}`, "error");
                return fallback;
            };
            binding.delayMs = number("DelayMs", binding.delayMs, 0);
            binding.repeatMs = number("RepeatIntervalMs", 0, 0);
            binding.runCount = number("RunCount", 1, 1);
            const isTrackAction = SWITCH_ACTIONS.has(source.action) || VALUE_ACTIONS.has(source.action);
            if (isTrackAction && !hasTrack) binding.kind = "inert";
            else if (isTrackAction && !this.host.hasTrackParameter(source.action as HostTrackParameter, zone.track)) unsupported("is not available in this application.");
            else if (isTrackAction) binding.kind = SWITCH_ACTIONS.has(source.action) ? "switch" : "value";
            else if (HOST_ACTIONS.has(source.action)) {
                if (this.host.hasAction(source.action as HostAction)) binding.kind = "host";
                else unsupported("is not available in this application.");
            } else if (source.action === this.host.commandAction) {
                if (params[0]) { binding.kind = "command"; binding.commandId = params[0]; }
                else invalid(`${widget || "Play"} ${source.action} command.id`);
            } else if (!CORE_ACTIONS.has(source.action)) {
                const translated = params[0] ? this.host.translateCommand?.(source.action, params[0]) : undefined;
                if (translated) { binding.kind = "command"; binding.commandId = translated; }
                else unsupported("is not available in this application.");
            } else if (source.action === "Modifier") {
                const mode = source.properties.get("Mode") ?? "Latch";
                if (!(params[0] in ZONE_MODIFIER_BITS) || !MODIFIER_MODES.has(mode)) invalid(`${widget} Modifier Shift Mode=Momentary. Modifiers: ${Object.keys(ZONE_MODIFIER_BITS).join(", ")}. Modes: Latch, Momentary, Hybrid.`);
                else binding.kind = "core";
            } else if (source.action === "SendMIDIMessage") {
                const bytes = readHexBytes(params[0]);
                if (bytes) { binding.kind = "core"; binding.bytes = bytes; }
                else invalid('SendMIDIMessage "90 3D 7F"');
            } else if (source.action === "Bank") {
                if (!Number.isInteger(Number(params[0])) || !params[0]) invalid(`${widget || "Next"} Bank 1`);
                else if (document.bankTarget) binding.kind = "inert";
                else if (!this.host.selectTrack) unsupported("is not available in this application.");
                else binding.kind = "core";
            } else if (["SetHoldTime", "SetDoublePressTime", "SetBlinkTime"].includes(source.action) && !(Number(params[0]) > 0)) invalid(`${source.action} 400`);
            else binding.kind = "core";
            binding.hasState = binding.kind === "switch" || binding.kind === "value" || binding.kind === "host" || binding.kind === "core" && STATE_CORE_ACTIONS.has(source.action);
            const colorList = source.properties.get("StateColors")?.match(/^\[(.*)\]$/s)?.[1].split(",").map((item) => item.trim()).filter(Boolean);
            if (source.properties.has("StateColors")) {
                if (!colorList?.length || colorList.some((item) => item !== "Track" && !parseHexColor(item))) this.report(document, source.line, `StateColors=${source.properties.get("StateColors")}${where} is not a correct value. Example: StateColors=[ #101000, #FFFF00 ], first the color of the off state, then the color of the on state.`, "error");
                else binding.colors = colorList.map((item) => parseHexColor(item));
            }
            const blinkText = source.properties.get("Blink") ?? (source.params.includes("Blink") ? "" : undefined);
            if (blinkText !== undefined) {
                const interval = Number(blinkText);
                if (blinkText === "") binding.blink = { intervalMs: null, mode: binding.hasState ? "Active" : "Always" };
                else if (blinkText === "Active" || blinkText === "Always" || blinkText === "Inactive") binding.blink = { intervalMs: null, mode: blinkText };
                else if (Number.isInteger(interval) && interval >= 50) binding.blink = { intervalMs: interval, mode: "Active" };
                else this.report(document, source.line, `Blink=${blinkText}${where} is not a correct value. Use Blink, Blink=Always, Blink=Inactive or a time in milliseconds, for example: Blink=1000`, "error");
            }
            return binding;
        };
        for (const source of document.bindings) {
            const declaration = source.modifierButton ? document.bindings.find((candidate) => candidate.action === "Modifier" && candidate.widget && candidate.params[0] === source.modifierButton) : undefined;
            const widget = source.modifierButton ? declaration?.widget ?? "" : source.widget;
            if (source.modifierButton && !widget) this.report(document, source.line, `"[${source.modifierButton}]" at the end means the button of this modifier, but this Zone has no line that declares it. Example: Shift Modifier ${source.modifierButton}`, "error");
            else if (!widgetNames.has(widget)) this.report(document, source.line, `The Zone uses widget "${widget}", but the Surface has no widget with this name. Check the name or add the widget to the Surface.`, "error");
            else {
                const mask = source.modifiers.reduce((sum, modifier) => sum | ZONE_MODIFIER_BITS[modifier], 0);
                const byMask = zone.byWidget.get(widget) ?? new Map<number, RuntimeBinding[]>();
                zone.byWidget.set(widget, byMask.set(mask, [...byMask.get(mask) ?? [], build(source, widget)]));
            }
        }
        for (const event of document.events) {
            if (!["SurfaceInitialization", "ZoneActivation", "ZoneDeactivation"].includes(event.event)) this.report(document, event.line, `Block "On ${event.event}" is not supported and is skipped. Supported: On SurfaceInitialization, On ZoneActivation, On ZoneDeactivation.`, "unsupported");
            else zone.events.set(event.event, [...zone.events.get(event.event) ?? [], ...event.actions.map((action) => build(action, ""))]);
        }
        return zone;
    }

    /** Active Zones from the highest priority to the lowest. */
    private stack(): LoadedZone[] {
        const result: LoadedZone[] = this.layer ? [this.layer] : [];
        for (const zone of [this.goZone, this.home]) if (zone) result.push(zone, ...zone.included);
        return result;
    }

    /**
     * Bindings of the widget in the first active Zone that has a binding for the held modifiers.
     * In one Zone the held modifier sets are tried from the highest to the lowest and the set without modifiers is last. A Zone with a match hides the widget in the Zones below it.
     */
    private resolve(widgetName: string): RuntimeBinding[] {
        let held = 0;
        for (const modifier of this.engaged) held |= ZONE_MODIFIER_BITS[modifier];
        for (const zone of this.stack()) {
            const byMask = zone.byWidget.get(widgetName);
            if (!byMask) continue;
            for (let mask = held; ; mask = (mask - 1) & held) {
                const list = byMask.get(mask);
                if (list) return list;
                if (mask === 0) break;
            }
        }
        return [];
    }

    private trackOf(binding: RuntimeBinding): HostTrackRef {
        return binding.zone === this.layer ? this.layerTrack : binding.zone.track;
    }

    private press(widgetName: string, isDown: boolean): true {
        const now = this.clock.now();
        if (isDown) {
            const list = this.resolve(widgetName);
            const previous = this.lastPressAt.get(widgetName);
            this.lastPressAt.set(widgetName, now);
            const state: PressState = { cancels: [], holdFired: false, list, pressedAt: now, revision: this.stackRevision, wasEngaged: false };
            this.pressed.get(widgetName)?.cancels.forEach((cancel) => cancel());
            this.pressed.set(widgetName, state);
            if (previous !== undefined && now - previous < this.doublePressMs) for (const binding of list) if (binding.gesture === "DoublePress") this.execute(binding);
            for (const binding of list) {
                if (binding.gesture === null && binding.action === "Modifier" && binding.kind === "core") {
                    state.wasEngaged = this.engaged.has(binding.params[0]);
                    if ((binding.properties.get("Mode") ?? "Latch") !== "Latch") this.engage(binding.params[0], true);
                } else if (binding.gesture === null) {
                    this.execute(binding);
                    if (binding.kind !== "host" || !WIND_ACTIONS.has(binding.action)) continue;
                    const wind = (): void => {
                        if (this.pressed.get(widgetName) !== state || this.disposed) return;
                        this.execute(binding);
                        state.cancels.push(this.clock.setTimer(wind, WIND_REPEAT_MS));
                        this.refresh();
                    };
                    state.cancels.push(this.clock.setTimer(wind, WIND_REPEAT_DELAY_MS));
                }
            }
            for (const binding of [...list].filter((candidate) => candidate.gesture === "Hold" || candidate.gesture === "LongHold").sort((first, second) => first.delayMs - second.delayMs)) {
                const fire = (): void => {
                    if (this.pressed.get(widgetName) !== state || this.disposed) return;
                    state.holdFired = true;
                    this.execute(binding);
                    if (binding.repeatMs > 0) state.cancels.push(this.clock.setTimer(fire, binding.repeatMs));
                    this.refresh();
                };
                state.cancels.push(this.clock.setTimer(fire, binding.delayMs));
            }
            return true;
        }
        const state = this.pressed.get(widgetName);
        if (!state) return true;
        this.pressed.delete(widgetName);
        for (const cancel of state.cancels) cancel();
        for (const binding of state.list) {
            if (binding.gesture !== null || binding.action !== "Modifier" || binding.kind !== "core") continue;
            const mode = binding.properties.get("Mode") ?? "Latch";
            if (mode === "Momentary") this.engage(binding.params[0], false);
            else if (mode === "Latch") { if (!state.holdFired) this.engage(binding.params[0], !state.wasEngaged); }
            else this.engage(binding.params[0], now - state.pressedAt <= MODIFIER_TAP_WINDOW_MS && !state.wasEngaged);
        }
        // A press that changed the active Zones ends there: the new Zones did not see this press.
        if (state.revision !== this.stackRevision) return true;
        for (const binding of state.list) if (binding.gesture === "Release" || binding.gesture === "Tap" && !state.holdFired) this.execute(binding);
        return true;
    }

    private engage(modifier: string, isOn: boolean): void {
        if (!isOn) this.engaged.delete(modifier);
        else {
            if (EXCLUSIVE_MODIFIERS.includes(modifier)) for (const other of EXCLUSIVE_MODIFIERS) this.engaged.delete(other);
            this.engaged.add(modifier);
        }
    }

    private widget(widgetName: string): SurfaceWidget | undefined {
        return this.surface.widgets.find((widget) => widget.name === widgetName);
    }

    private setValue(widgetName: string, value: number): void {
        const binding = this.resolve(widgetName).find((candidate) => candidate.gesture === null && candidate.kind === "value");
        if (binding) this.host.setTrackParameter(this.trackOf(binding), binding.action as HostTrackParameter, value);
    }

    /** Short text of a binding for an on-screen picture: KeyLabel of the line, the application name of a command, or the action name in separate words. */
    private labelOf(binding: RuntimeBinding): string {
        const keyLabel = binding.properties.get("KeyLabel")?.replace(/^"|"$/g, "");
        if (keyLabel) return keyLabel;
        if (binding.kind === "command") return this.host.describeCommand?.(binding.commandId) ?? binding.commandId;
        if (["Modifier", "GoZone", "EnterZoneLayer"].includes(binding.action)) return binding.params[0];
        if (["GoHome", "LeaveSubZone", "ExitZoneLayer"].includes(binding.action)) return "Back";
        return binding.action.replace(/^Track(?=[A-Z])/, "").replace(/([a-z])([A-Z])/g, "$1 $2");
    }

    private turn(widget: SurfaceWidget, isIncrease: boolean, stepIdx: number): void {
        const profile = widget.encoder!.profile;
        const increaseIdx = isIncrease ? stepIdx : -1;
        const step = profile.accelerationDeltas[stepIdx] ?? profile.delta;
        const list = this.resolve(widget.name);
        const directed = list.filter((binding) => binding.gesture === (increaseIdx >= 0 ? "Increase" : "Decrease"));
        for (const binding of directed) this.execute(binding);
        const binding = directed.length ? undefined : list.find((candidate) => candidate.gesture === null && candidate.kind === "value");
        if (!binding) return;
        const current = this.host.getTrackParameter(this.trackOf(binding), binding.action as HostTrackParameter);
        if (current !== undefined) this.host.setTrackParameter(this.trackOf(binding), binding.action as HostTrackParameter, Math.min(1, Math.max(0, current + (increaseIdx >= 0 ? step : -step))));
    }

    private execute(binding: RuntimeBinding): void {
        for (let run = 0; run < binding.runCount; run++) {
            if (binding.kind === "switch") {
                const current = this.host.getTrackParameter(this.trackOf(binding), binding.action as HostTrackParameter);
                if (current !== undefined) this.host.setTrackParameter(this.trackOf(binding), binding.action as HostTrackParameter, current >= 0.5 ? 0 : 1);
            } else if (binding.kind === "value") this.host.setTrackParameter(this.trackOf(binding), binding.action as HostTrackParameter, 1);
            else if (binding.kind === "host") this.host.runAction(binding.action as HostAction);
            else if (binding.kind === "command") this.host.runCommand(binding.commandId);
            else if (binding.kind !== "core") return;
            else if (binding.action === "SendMIDIMessage") {
                for (const widget of this.surface.widgets) {
                    if (sameBytes(binding.bytes, widget.stateFeedback?.on)) this.rawStates.set(widget.name, true);
                    else if (sameBytes(binding.bytes, widget.stateFeedback?.off)) this.rawStates.set(widget.name, false);
                }
                this.send([...binding.bytes]);
            }
            else if (binding.action === "Bank") this.host.selectTrack?.(Number(binding.params[0]));
            else if (binding.action === "SetDoublePressTime") this.doublePressMs = Number(binding.params[0]);
            else if (binding.action === "SetBlinkTime") this.blinkMs = Math.max(50, Number(binding.params[0]));
            else if (binding.action === "GoZone") this.openZone(this.zones.get(binding.params[0]) ?? null);
            else if (binding.action === "GoHome") {
                this.openZone(null);
                this.activate(this.home);
            } else if (binding.action === "EnterZoneLayer") {
                const track = this.trackOf(binding);
                this.closeLayer();
                this.layer = this.zones.get(binding.params[0]) ?? null;
                this.layerTrack = track;
                this.activate(this.layer);
                this.stackChanged();
            } else if (binding.action === "ExitZoneLayer" || binding.action === "LeaveSubZone" && binding.zone === this.layer) this.closeLayer();
            else if (binding.action === "LeaveSubZone" && this.goZone && [this.goZone, ...this.goZone.included].includes(binding.zone)) this.openZone(null);
        }
    }

    private valueOf(binding: RuntimeBinding): number {
        if (binding.kind === "switch") return (this.host.getTrackParameter(this.trackOf(binding), binding.action as HostTrackParameter) ?? 0) >= 0.5 ? 1 : 0;
        if (binding.kind === "value") return this.host.getTrackParameter(this.trackOf(binding), binding.action as HostTrackParameter) ?? 0;
        if (binding.kind === "host") return this.host.isActionActive(binding.action as HostAction) ? 1 : 0;
        if (binding.kind === "command") return this.host.isCommandActive(binding.commandId) ? 1 : 0;
        if (binding.kind !== "core") return 0;
        if (binding.action === "Modifier") return this.engaged.has(binding.params[0]) ? 1 : 0;
        if (binding.action === "GoZone") return this.goZone?.document.name === binding.params[0] ? 1 : 0;
        if (binding.action === "GoHome") return this.goZone ? 1 : 0;
        return binding.action === "LeaveSubZone" ? 1 : 0;
    }

    /** Opens the Zone above Home and closes the Zone that was there. null goes back to Home. */
    private openZone(next: LoadedZone | null): void {
        if (next === this.goZone && next) return;
        this.closeLayer();
        this.deactivate(this.goZone);
        this.goZone = next;
        this.activate(next);
        this.stackChanged();
    }

    private closeLayer(): void {
        if (!this.layer) return;
        this.deactivate(this.layer);
        this.layer = null;
        this.stackChanged();
    }

    private activate(zone: LoadedZone | null): void {
        if (zone) for (const active of [zone, ...zone.included]) this.runEvent(active, "ZoneActivation");
    }

    private deactivate(zone: LoadedZone | null): void {
        if (zone) for (const active of [zone, ...zone.included]) this.runEvent(active, "ZoneDeactivation");
    }

    private runEvent(zone: LoadedZone, event: string): void {
        for (const binding of zone.events.get(event) ?? []) this.execute(binding);
    }

    /** A new set of active Zones starts with dark color lights. A binding without StateColors then does not keep the color of the previous Zone. */
    private stackChanged(): void {
        this.stackRevision++;
        this.colors.clear();
    }

    private sendColor(widget: SurfaceWidget, color: Rgb, isActive: boolean): void {
        const feedback = widget.colorFeedback!;
        const levels = calibrateColor(color, this.surface.calibration, feedback.brightness ? feedback.brightness[isActive ? 1 : 0] : 1);
        const text = levels.join(",");
        if (this.lastSent.get(`${widget.name}:color`) === text) return;
        this.lastSent.set(`${widget.name}:color`, text);
        if (feedback.enable) this.send([...feedback.enable]);
        this.send([...feedback.red, levels[0]]);
        this.send([...feedback.green, levels[1]]);
        this.send([...feedback.blue, levels[2]]);
    }

    /** Returns true when the message was sent. */
    private sendChanged(key: string, data: number[]): boolean {
        const text = data.join(",");
        if (this.lastSent.get(key) === text) return false;
        this.lastSent.set(key, text);
        this.send(data);
        return true;
    }
}