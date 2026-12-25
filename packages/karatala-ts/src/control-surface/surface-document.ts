import { parseBlockText, readNumberList, readProperties, type BlockStatement, type ControlSurfaceDiagnostic } from "./block-text";
import { defaultColorCalibration, type ColorCalibration } from "./surface-color";

export interface EncoderProfile {
    accelerationDeltas: number[];
    decrease: number[];
    delta: number;
    increase: number[];
}

export type SurfaceValueEncoding = { encoding: "MIDI7"; message: number[] } | { encoding: "MIDI14"; status: number };

/** RGB light with one MIDI message per channel. brightness is [inactive, active] and is used only when the file has both values. */
export interface SurfaceColorFeedback { blue: number[]; brightness?: [number, number]; enable?: number[]; green: number[]; red: number[]; }

export interface SurfaceWidget {
    colorFeedback?: SurfaceColorFeedback;
    encoder?: { message: number[]; profile: EncoderProfile };
    line: number;
    name: string;
    press?: { off?: number[]; on: number[] };
    stateFeedback?: { off: number[]; on: number[] };
    touch?: { off: number[]; on: number[] };
    value?: SurfaceValueEncoding;
    valueFeedback?: SurfaceValueEncoding & { suppressWhileTouched: boolean };
}

export const SURFACE_LAYOUT_SHAPES = ["Rect", "Round", "LeftArrow", "RightArrow", "UpArrow", "DownArrow", "Fader"] as const;
export type SurfaceLayoutShape = typeof SURFACE_LAYOUT_SHAPES[number];

/**
 * One cell of the on-screen picture of the device. Sizes are in button units.
 * A Spacer has an empty widget name. A target is the widget that receives this kind of mouse input; empty text means that the cell does not have this input.
 */
export interface SurfaceLayoutCell {
    color: string | null;
    height: number;
    label: string;
    line: number;
    pressTarget: string;
    scrollTarget: string;
    shape: SurfaceLayoutShape;
    top: number;
    touchTarget: string;
    valueTarget: string;
    widget: string;
    width: number;
}

export interface SurfaceDocument {
    calibration: ColorCalibration;
    diagnostics: ControlSurfaceDiagnostic[];
    /** Rows of the `OSKLayout` block. Empty when the Surface has no such block. */
    layout: SurfaceLayoutCell[][];
    widgets: SurfaceWidget[];
}

/** Step of one encoder tick when its profile has no Delta and no AccelerationDeltas. */
const DEFAULT_ENCODER_DELTA = 0.01;
const DEFAULT_SPACER_WIDTH = 0.5;
/** Highest level of one channel of a MIDIRGB light. */
const MIDI_RGB_OUTPUT_MAX = 127;

function readMessage(properties: Map<string, string>, key: string, length: number): number[] | null {
    const bytes = readNumberList(properties.get(key));
    return bytes && bytes.length === length && bytes.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255) ? bytes : null;
}

function readValueEncoding(properties: Map<string, string>): SurfaceValueEncoding | null {
    const encoding = properties.get("Encoding");
    if (encoding === "MIDI14") {
        const status = Number(properties.get("Status"));
        return Number.isInteger(status) && status >= 0xe0 && status <= 0xef ? { encoding, status } : null;
    }
    if (encoding === "MIDI7") {
        const message = readMessage(properties, "Message", 2);
        return message ? { encoding, message } : null;
    }
    return null;
}

/** Reads a format 2 MIDI Surface. Parts that this core cannot use yet are reported as "unsupported" and skipped. */
export function parseSurfaceDocument(source: string): SurfaceDocument {
    const diagnostics: ControlSurfaceDiagnostic[] = [];
    const statements = parseBlockText(source, diagnostics);
    const widgets: SurfaceWidget[] = [];
    const profiles = new Map<string, EncoderProfile>();
    const calibration = defaultColorCalibration(MIDI_RGB_OUTPUT_MAX);
    const header = statements[0];
    const headerProperties = header ? readProperties(header) : new Map<string, string>();
    if (header?.words[0] !== "@Surface" || headerProperties.get("Version") !== "2") diagnostics.push({ line: header?.line ?? 1, message: "The Surface file must start with a format 2 header, for example: @Surface { Version=2 Protocol=MIDI Channels=1 }", severity: "error" });
    else if (headerProperties.get("Protocol") !== "MIDI") diagnostics.push({ line: header.line, message: `Protocol "${headerProperties.get("Protocol") ?? ""}" is not supported yet. Use a MIDI Surface: Protocol=MIDI`, severity: "unsupported" });

    const unsupported = (statement: BlockStatement, widgetName: string): void => {
        diagnostics.push({ line: statement.line, message: `Widget ${widgetName}: "${statement.words.slice(0, 2).join(" ")}" with Encoding=${readProperties(statement).get("Encoding") ?? "(none)"} is not supported yet and is skipped.`, severity: "unsupported" });
    };
    const invalid = (statement: BlockStatement, widgetName: string, example: string): void => {
        diagnostics.push({ line: statement.line, message: `Widget ${widgetName}: "${statement.words.slice(0, 2).join(" ")}" has missing or wrong values. Example: ${example}`, severity: "error" });
    };

    const layoutBlocks: BlockStatement[] = [];
    for (const statement of statements.slice(1)) {
        const [keyword, name] = statement.words;
        if (keyword === "OSKLayout") {
            layoutBlocks.push(statement);
            continue;
        }
        if (keyword === "ColorCalibration") {
            const properties = readProperties(statement);
            const read = (key: string, fallback: number, lowest: number, highest: number): number => {
                if (!properties.has(key)) return fallback;
                const value = Number(properties.get(key));
                if (Number.isFinite(value) && value >= lowest && value <= highest) return value;
                diagnostics.push({ line: statement.line, message: `ColorCalibration: ${key}=${properties.get(key)} is not a correct value. Example: OutputMax=127 NeutralTolerancePercent=5 NeutralRedScale=0.80 NeutralCurve=2.0`, severity: "error" });
                return fallback;
            };
            const positive = (key: string): number => read(key, 1, Number.MIN_VALUE, Number.MAX_VALUE);
            calibration.inputMax = read("InputMax", 255, 1, 255);
            calibration.outputMax = read("OutputMax", MIDI_RGB_OUTPUT_MAX, 1, 255);
            calibration.neutralTolerancePercent = read("NeutralTolerancePercent", 0, 0, 100);
            calibration.scales = [positive("RedScale"), positive("GreenScale"), positive("BlueScale")];
            calibration.neutralScales = [positive("NeutralRedScale"), positive("NeutralGreenScale"), positive("NeutralBlueScale")];
            calibration.neutralCurve = positive("NeutralCurve");
            continue;
        }
        if (keyword === "EncoderProfile" && name) {
            const properties = readProperties(statement);
            const increase = readNumberList(properties.get("Increase"));
            const decrease = readNumberList(properties.get("Decrease"));
            const delta = properties.has("Delta") ? Number(properties.get("Delta")) : DEFAULT_ENCODER_DELTA;
            const accelerationDeltas = properties.has("AccelerationDeltas") ? readNumberList(properties.get("AccelerationDeltas")) : [];
            if (!increase || !decrease || !accelerationDeltas || !(delta > 0)) diagnostics.push({ line: statement.line, message: `EncoderProfile ${name} has missing or wrong values. Example: Increase=[ 0x01, 0x02 ] Decrease=[ 0x41, 0x42 ] Delta=0.003`, severity: "error" });
            else profiles.set(name, { accelerationDeltas, decrease, delta, increase });
        } else if (keyword === "Widget" && name && statement.isBlock) {
            const widget: SurfaceWidget = { line: statement.line, name };
            widgets.push(widget);
            for (const part of statement.children.filter((child) => child.isBlock)) {
                const kind = part.words.slice(0, 2).join(" ");
                const properties = readProperties(part);
                const encoding = properties.get("Encoding");
                if ((kind === "Input Press" || kind === "Input Touch" || kind === "Feedback State") && encoding === "MIDIExact") {
                    const on = readMessage(properties, "On", 3);
                    const off = properties.has("Off") ? readMessage(properties, "Off", 3) : undefined;
                    if (!on || off === null || (kind !== "Input Press" && !off)) invalid(part, name, `${kind} { Encoding=MIDIExact On=[ 0x90, 0x08, 0x7F ] Off=[ 0x90, 0x08, 0x00 ] }`);
                    else if (kind === "Input Press") widget.press = { off, on };
                    else if (kind === "Input Touch") widget.touch = { off: off!, on };
                    else widget.stateFeedback = { off: off!, on };
                } else if ((kind === "Input Value" || kind === "Feedback Value") && (encoding === "MIDI7" || encoding === "MIDI14") && !properties.has("ValueProfile")) {
                    const value = readValueEncoding(properties);
                    if (!value) invalid(part, name, `${kind} { Encoding=MIDI14 Status=0xE0 }`);
                    else if (kind === "Input Value") widget.value = value;
                    else widget.valueFeedback = { ...value, suppressWhileTouched: properties.get("SuppressWhileTouched") === "true" };
                } else if (kind === "Feedback Color" && encoding === "MIDIRGB" && properties.get("TrackColor") !== "true") {
                    const red = readMessage(properties, "Red", 2), green = readMessage(properties, "Green", 2), blue = readMessage(properties, "Blue", 2);
                    const enable = properties.has("Enable") ? readMessage(properties, "Enable", 3) : undefined;
                    const inactive = Number(properties.get("InactiveBrightness")), active = Number(properties.get("ActiveBrightness"));
                    const hasBrightness = properties.has("InactiveBrightness") || properties.has("ActiveBrightness");
                    if (!red || !green || !blue || enable === null || hasBrightness && !(inactive >= 0 && inactive <= 1 && active >= 0 && active <= 1)) invalid(part, name, "Feedback Color { Encoding=MIDIRGB Enable=[ 0x90, 0x4D, 0x7F ] Red=[ 0x91, 0x4D ] Green=[ 0x92, 0x4D ] Blue=[ 0x93, 0x4D ] }");
                    else widget.colorFeedback = { blue, brightness: hasBrightness ? [inactive, active] : undefined, enable, green, red };
                } else if (kind === "Input Encoder" && encoding === "MIDI7" && properties.has("Profile")) {
                    const message = readMessage(properties, "Message", 2);
                    const profile = profiles.get(properties.get("Profile")!);
                    if (!message || !profile) invalid(part, name, "Input Encoder { Encoding=MIDI7 Message=[ 0xB0, 0x10 ] Profile=MyProfile }, with an EncoderProfile MyProfile block above the Widget");
                    else widget.encoder = { message, profile };
                } else unsupported(part, name);
            }
        } else diagnostics.push({ line: statement.line, message: `"${statement.words.slice(0, 2).join(" ")}" is not supported yet and is skipped.`, severity: "unsupported" });
    }
    return { calibration, diagnostics, layout: readLayout(layoutBlocks, widgets, diagnostics), widgets };
}

/** Reads the `OSKLayout { Row { Widget Name Shape=Round ... } }` blocks. A cell with a wrong value is reported and skipped. */
function readLayout(blocks: readonly BlockStatement[], widgets: readonly SurfaceWidget[], diagnostics: ControlSurfaceDiagnostic[]): SurfaceLayoutCell[][] {
    const byName = new Map(widgets.map((widget) => [widget.name, widget]));
    const shown = new Set<string>();
    const rows: SurfaceLayoutCell[][] = [];
    const example = "Widget Play Shape=Round Width=1.5 Height=1.5 Color=#55FF55";
    for (const row of blocks.flatMap((block) => block.children)) {
        if (row.words[0] !== "Row" || !row.isBlock) {
            diagnostics.push({ line: row.line, message: `OSKLayout: "${row.words.slice(0, 2).join(" ")}" is not a row. Put the cells in rows, for example: Row { ${example} }`, severity: "error" });
            continue;
        }
        const cells: SurfaceLayoutCell[] = [];
        for (const statement of row.children) {
            const [keyword, name] = statement.words;
            const properties = readProperties(statement);
            let isCorrect = true;
            const fail = (text: string): void => {
                isCorrect = false;
                diagnostics.push({ line: statement.line, message: `OSKLayout: ${text}`, severity: "error" });
            };
            const size = (key: string, fallback: number, lowest: number): number => {
                if (!properties.has(key)) return fallback;
                const value = Number(properties.get(key));
                if (Number.isFinite(value) && value >= lowest && value <= 64) return value;
                fail(`${key}=${properties.get(key)} is not a correct size. Use a number of button units, for example: ${key}=1.5`);
                return fallback;
            };
            const cell: SurfaceLayoutCell = { color: null, height: 1, label: "", line: statement.line, pressTarget: "", scrollTarget: "", shape: "Rect", top: 0, touchTarget: "", valueTarget: "", widget: "", width: 1 };
            if (keyword === "Spacer") cell.width = size("Width", DEFAULT_SPACER_WIDTH, 0.01);
            else if (keyword !== "Widget" || !name) fail(`"${statement.words.slice(0, 2).join(" ")}" is not a cell. A row has only Widget and Spacer lines, for example: ${example}`);
            else if (!byName.has(name)) fail(`the Surface has no widget with the name "${name}". Check the name or add a Widget ${name} block above.`);
            else if (shown.has(name)) fail(`widget "${name}" is in the layout two times. Keep one "Widget ${name}" line.`);
            else {
                cell.widget = name;
                cell.width = size("Width", 1, 0.01);
                cell.height = size("Height", 1, 0.01);
                cell.top = size("Top", 0, 0);
                cell.label = (properties.get("Label") ?? "").replace(/^"|"$/g, "");
                const shape = SURFACE_LAYOUT_SHAPES.find((candidate) => candidate.toLowerCase() === (properties.get("Shape") ?? "Rect").toLowerCase());
                if (shape) cell.shape = shape;
                else fail(`Shape=${properties.get("Shape")} is not a known shape. Use one of: ${SURFACE_LAYOUT_SHAPES.join(", ")}. Example: ${example}`);
                const color = properties.get("Color");
                if (color !== undefined && !/^#[0-9a-f]{6}$/i.test(color)) fail(`Color=${color} is not a correct color. Use six hexadecimal digits, for example: Color=#55FF55`);
                else cell.color = color ?? null;
                const target = (key: string, has: (widget: SurfaceWidget) => boolean, input: string): string => {
                    const targetName = properties.get(key) ?? name;
                    const widget = byName.get(targetName);
                    if (widget && has(widget)) return targetName;
                    if (properties.has(key)) fail(`${key}=${targetName} must name a widget of this Surface that has "${input}". Check the name or remove ${key}.`);
                    return "";
                };
                cell.pressTarget = target("PressTarget", (widget) => widget.press !== undefined, "Input Press");
                cell.scrollTarget = target("ScrollTarget", (widget) => widget.encoder !== undefined, "Input Encoder");
                cell.valueTarget = target("ValueTarget", (widget) => widget.value !== undefined, "Input Value");
                cell.touchTarget = target("TouchTarget", (widget) => widget.touch !== undefined, "Input Touch");
            }
            if (!isCorrect) continue;
            cells.push(cell);
            if (cell.widget) shown.add(cell.widget);
        }
        rows.push(cells);
    }
    return rows;
}
