import { parseBlockText, type BlockStatement, type ControlSurfaceDiagnostic } from "./block-text";

export type ZoneGesture = "Decrease" | "DoublePress" | "Hold" | "Increase" | "LongHold" | "Release" | "Tap";
export type ZoneRole = "Home" | "Layer" | "LastTouchedFXParam";

export interface ZoneBinding {
    action: string;
    /** null is the main input of the widget: a press, a fader move or an encoder turn. */
    gesture: ZoneGesture | null;
    line: number;
    /** Set for an expression that ends with a modifier, for example `[Nudge] SendMIDIMessage "90 3c 7f"`. The binding belongs to the button that declares `Modifier Nudge` in the same Zone. */
    modifierButton: string | null;
    modifiers: string[];
    params: string[];
    properties: Map<string, string>;
    /** Empty for a modifier button expression and for a line of an `On` block. */
    widget: string;
}

export interface ZoneEvent {
    actions: ZoneBinding[];
    event: string;
    line: number;
}

export interface ZoneDocument {
    bankTarget: string | null;
    bindings: ZoneBinding[];
    diagnostics: ControlSurfaceDiagnostic[];
    events: ZoneEvent[];
    includedZones: string[];
    /** Name for GoZone and IncludedZones. For a Zone folder, the file name without extension. */
    name: string;
    role: ZoneRole | null;
    target: string | null;
    zoneLayers: string[];
}

/** Modifier names of the format and their priority bits. A binding with a higher sum is tried first. */
export const ZONE_MODIFIER_BITS: Readonly<Record<string, number>> = { Shift: 4, Option: 8, Control: 16, Alt: 32, Flip: 64, Global: 128, Marker: 256, Nudge: 512, Zoom: 1024, Scrub: 2048 };

const GESTURES: ReadonlySet<string> = new Set<ZoneGesture | "Press">(["Press", "Release", "Tap", "Hold", "LongHold", "DoublePress", "Increase", "Decrease"]);
const ROLES: ReadonlySet<string> = new Set<ZoneRole>(["Home", "Layer", "LastTouchedFXParam"]);

function readWords(words: string[]): { params: string[]; properties: Map<string, string> } {
    const properties = new Map<string, string>();
    const params: string[] = [];
    for (const word of words) {
        const match = word.match(/^([A-Za-z][A-Za-z0-9]*)=(.*)$/s);
        if (match) properties.set(match[1], match[2]);
        else params.push(word);
    }
    return { params, properties };
}

/** Reads one format 2 Zone. Parts that this core cannot use are reported as "unsupported" and skipped. */
export function parseZoneDocument(source: string, name = "Home"): ZoneDocument {
    const diagnostics: ControlSurfaceDiagnostic[] = [];
    const statements = parseBlockText(source, diagnostics);
    const document: ZoneDocument = { bankTarget: null, bindings: [], diagnostics, events: [], includedZones: [], name, role: null, target: null, zoneLayers: [] };
    const header = statements[0];
    const headerWords = header ? [...header.words, ...header.children.flatMap((child) => child.words)] : [];
    if (header?.words[0] !== "@Zone" || !headerWords.includes("Version=2")) {
        diagnostics.push({ line: header?.line ?? 1, message: "The Zone file must start with a format 2 header, for example: @Zone { Version=2 Role=Home }. A file of the old format (Zone ... ZoneEnd) is not read.", severity: "error" });
        return document;
    }
    const headerProperties = readWords(headerWords).properties;
    const role = headerProperties.get("Role");
    if (role !== undefined && !ROLES.has(role)) diagnostics.push({ line: header.line, message: `Role=${role} is not known. Use Role=Home, Role=Layer or Role=LastTouchedFXParam.`, severity: "error" });
    else document.role = (role as ZoneRole | undefined) ?? null;
    document.target = headerProperties.get("Target") ?? null;
    document.bankTarget = headerProperties.get("BankTarget") ?? null;

    const readNames = (statement: BlockStatement): string[] => statement.children.flatMap((child) => child.words);
    for (const statement of statements.slice(1)) {
        const [expression, action, ...rest] = statement.words;
        if (statement.isBlock) {
            if (expression === "IncludedZones") document.includedZones.push(...readNames(statement));
            else if (expression === "ZoneLayers") document.zoneLayers.push(...readNames(statement));
            else if (expression === "On" && action) document.events.push({ actions: statement.children.filter((child) => !child.isBlock && child.words.length).map((child) => ({ action: child.words[0], gesture: null, line: child.line, modifierButton: null, modifiers: [], ...readWords(child.words.slice(1)), widget: "" })), event: action, line: statement.line });
            else diagnostics.push({ line: statement.line, message: `Block "${statement.words.join(" ")}" is not supported and is skipped.`, severity: "unsupported" });
            continue;
        }
        if (!action) {
            diagnostics.push({ line: statement.line, message: `"${expression}" has no action. Write a widget and an action, for example: Mute TrackMute`, severity: "error" });
            continue;
        }
        const parts = expression.split("+");
        const last = parts.pop() ?? "";
        const modifierButton = /^\[[^\]]+\]$/.test(last) ? last.slice(1, -1) : null;
        const modifiers = parts.filter((part) => /^\[[^\]]+\]$/.test(part)).map((part) => part.slice(1, -1));
        const gestures = parts.filter((part) => /^\([^)]+\)$/.test(part)).map((part) => part.slice(1, -1));
        if (!modifierButton && !/^[A-Za-z][A-Za-z0-9_-]*$/.test(last) || modifiers.length + gestures.length !== parts.length) {
            diagnostics.push({ line: statement.line, message: `"${expression}" is not a correct widget expression. Example: [Shift]+(Hold)+Play, where the last part is the widget name.`, severity: "error" });
            continue;
        }
        const unknownModifier = [...modifiers, ...modifierButton ? [modifierButton] : []].find((modifier) => !(modifier in ZONE_MODIFIER_BITS));
        if (unknownModifier) {
            diagnostics.push({ line: statement.line, message: `Modifier "${unknownModifier}" in "${expression}" is not known. Use one of: ${Object.keys(ZONE_MODIFIER_BITS).join(", ")}.`, severity: "error" });
            continue;
        }
        if (gestures.length > 1 || gestures.some((gesture) => !GESTURES.has(gesture))) {
            diagnostics.push({ line: statement.line, message: `Gesture "(${gestures.join(")+(")})" in "${expression}" is not supported and the line is skipped. Supported: (Press), (Release), (Tap), (Hold), (LongHold), (DoublePress), (Increase), (Decrease).`, severity: "unsupported" });
            continue;
        }
        const gesture = gestures[0] && gestures[0] !== "Press" ? gestures[0] as ZoneGesture : null;
        document.bindings.push({ action, gesture, line: statement.line, modifierButton, modifiers, ...readWords(rest), widget: modifierButton ? "" : last });
    }
    return document;
}