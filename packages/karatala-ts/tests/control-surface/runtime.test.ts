import { describe, expect, test } from "bun:test";
import type { ControlSurfaceHost, HostAction, HostTrackParameter } from "../../src/control-surface/host.ts";
import { ControlSurfaceRuntime } from "../../src/control-surface/runtime.ts";
import { parseSurfaceDocument } from "../../src/control-surface/surface-document.ts";
import { parseZoneDocument } from "../../src/control-surface/zone-document.ts";

const SURFACE = `@Surface { Version=2 Protocol=MIDI Channels=1 Name="Test" }
// A comment line
EncoderProfile Wheel {
  Delta=0.003
  Increase=[ 0x01, 0x02 ]
  Decrease=[ 0x41, 0x42 ]
  AccelerationDeltas=[ 0.1, 0.2 ]
}
ColorCalibration {
  OutputMax=127
}
Widget Fader {
  Input Value { Encoding=MIDI14 Status=0xE0 }
  Feedback Value { Encoding=MIDI14 Status=0xE0 SuppressWhileTouched=true }
  Input Touch { Encoding=MIDIExact On=[ 0x90, 0x68, 0x7F ] Off=[ 0x90, 0x68, 0x00 ] }
}
Widget Mute {
  Input Press { Encoding=MIDIExact On=[ 0x90, 0x10, 0x7F ] Off=[ 0x90, 0x10, 0x00 ] }
  Feedback State { Encoding=MIDIExact On=[ 0x90, 0x10, 0x7F ] Off=[ 0x90, 0x10, 0x00 ] }
}
Widget Shift {
  Input Press { Encoding=MIDIExact On=[ 0x90, 0x46, 0x7F ] Off=[ 0x90, 0x46, 0x00 ] }
  Feedback State { Encoding=MIDIExact On=[ 0x90, 0x46, 0x7F ] Off=[ 0x90, 0x46, 0x00 ] }
}
Widget Play {
  Input Press { Encoding=MIDIExact On=[ 0x90, 0x5E, 0x7F ] Off=[ 0x90, 0x5E, 0x00 ] }
  Feedback State { Encoding=MIDIExact On=[ 0x90, 0x5E, 0x7F ] Off=[ 0x90, 0x5E, 0x00 ] }
}
Widget Touch {
  Input Press { Encoding=MIDIExact On=[ 0x90, 0x4D, 0x7F ] Off=[ 0x90, 0x4D, 0x00 ] }
  Feedback Color { Encoding=MIDIRGB Enable=[ 0x90, 0x4D, 0x7F ] Red=[ 0x91, 0x4D ] Green=[ 0x92, 0x4D ] Blue=[ 0x93, 0x4D ] }
}
Widget Wheel {
  Input Encoder { Encoding=MIDI7 Message=[ 0xB0, 0x10 ] Profile=Wheel }
}
OSKLayout {
  Row {
    Widget Mute Color=#FF2222
  }
}
`;

const ZONE = `@Zone { Version=2 Role=Home }

On SurfaceInitialization {
  EnableOSD
}

Fader TrackVolume
Mute TrackMute // toggles the selected track
[Shift]+Mute Rachana track.unmute-all
(Hold)+Mute NoAction Feedback=No DelayMs=400
Shift Modifier Shift Mode=Momentary
Play Play
(Release)+Play Rachana transport.released
Touch Reaper 40044
Wheel TrackPan
[Shift]+(Decrease)+Wheel Rachana cursor.previous
[Shift]+(Increase)+Wheel Rachana cursor.next
`;

function createHost() {
    const parameters = new Map<HostTrackParameter, number>([["TrackVolume", 0.5], ["TrackPan", 0.5], ["TrackMute", 0]]);
    const commands: string[] = [];
    const transport: HostAction[] = [];
    let playing = false;
    const host: ControlSurfaceHost = {
        commandAction: "Rachana",
        hasTrackParameter: () => true,
        getTrackParameter: (_track, parameter) => parameters.get(parameter),
        setTrackParameter: (_track, parameter, value) => { parameters.set(parameter, value); },
        hasAction: () => true,
        isActionActive: (action) => action === "Play" && playing,
        runAction: (action) => { transport.push(action); if (action === "Play") playing = !playing; },
        runCommand: (commandId) => { commands.push(commandId); return true; },
        isCommandActive: (commandId) => commandId === "track.unmute-all",
    };
    return { commands, host, parameters, transport };
}

function createRuntime() {
    const fixture = createHost();
    const sent: number[][] = [];
    const runtime = new ControlSurfaceRuntime(parseSurfaceDocument(SURFACE), parseZoneDocument(ZONE), fixture.host, (data) => { sent.push(data); });
    return { ...fixture, runtime, sent };
}

describe("control surface documents", () => {
    test("reads widgets and reports the parts that are not supported yet", () => {
        const surface = parseSurfaceDocument(SURFACE);
        expect(surface.widgets.map((widget) => widget.name)).toEqual(["Fader", "Mute", "Shift", "Play", "Touch", "Wheel"]);
        expect(surface.widgets[0].value).toEqual({ encoding: "MIDI14", status: 0xe0 });
        expect(surface.widgets[0].valueFeedback?.suppressWhileTouched).toBe(true);
        expect(surface.widgets[5].encoder?.profile).toEqual({ accelerationDeltas: [0.1, 0.2], decrease: [0x41, 0x42], delta: 0.003, increase: [1, 2] });
        expect(surface.widgets[4].colorFeedback).toEqual({ blue: [0x93, 0x4d], brightness: undefined, enable: [0x90, 0x4d, 0x7f], green: [0x92, 0x4d], red: [0x91, 0x4d] });
        expect(surface.calibration.outputMax).toBe(127);
        expect(surface.diagnostics).toEqual([]);
    });

    test("reads bindings, modifiers, gestures and properties", () => {
        const zone = parseZoneDocument(ZONE);
        expect(zone.bindings.find((binding) => binding.line === 9)).toMatchObject({ action: "Rachana", modifiers: ["Shift"], params: ["track.unmute-all"], gesture: null, widget: "Mute" });
        expect(zone.bindings.find((binding) => binding.line === 16)).toMatchObject({ modifiers: ["Shift"], gesture: "Decrease", widget: "Wheel" });
        expect(zone.bindings.find((binding) => binding.line === 10)).toMatchObject({ action: "NoAction", gesture: "Hold", widget: "Mute" });
        expect(zone.events).toMatchObject([{ event: "SurfaceInitialization", actions: [{ action: "EnableOSD" }] }]);
        expect(zone.diagnostics).toEqual([]);
    });

    test("rejects a file without a format 2 header", () => {
        expect(parseSurfaceDocument("Widget Play\nWidgetEnd\n").diagnostics[0].severity).toBe("error");
        expect(parseZoneDocument("Zone Home\nZoneEnd\n").diagnostics[0].severity).toBe("error");
        expect(parseSurfaceDocument("@Surface { Version=2 Protocol=MIDI Channels=1 }\nWidget Play {\n").diagnostics[0]).toMatchObject({ line: 2, severity: "error" });
    });
});

describe("control surface runtime", () => {
    test("reports an action that this application does not have", () => {
        const { runtime } = createRuntime();
        expect(runtime.diagnostics.some((diagnostic) => diagnostic.line === 14 && diagnostic.message.includes("Reaper"))).toBe(true);
    });

    test("moves the fader value to the application and back", () => {
        const { parameters, runtime, sent } = createRuntime();
        expect(runtime.handleMidi([0xe0, 0x7f, 0x7f])).toBe(true);
        expect(parameters.get("TrackVolume")).toBe(1);
        runtime.refresh();
        expect(sent).toContainEqual([0xe0, 0x7f, 0x7f]);
        parameters.set("TrackVolume", 0);
        runtime.refresh();
        expect(sent.at(-1)).toEqual([0xe0, 0, 0]);
    });

    test("does not move a touched fader", () => {
        const { parameters, runtime, sent } = createRuntime();
        runtime.refresh();
        sent.length = 0;
        runtime.handleMidi([0x90, 0x68, 0x7f]);
        parameters.set("TrackVolume", 0.25);
        runtime.refresh();
        expect(sent).toEqual([]);
        runtime.handleMidi([0x90, 0x68, 0x00]);
        runtime.refresh();
        expect(sent).toEqual([[0xe0, 0x00, 0x20]]);
    });

    test("toggles a switch and lights its button", () => {
        const { parameters, runtime, sent } = createRuntime();
        runtime.refresh();
        expect(sent).toContainEqual([0x90, 0x10, 0x00]);
        sent.length = 0;
        runtime.handleMidi([0x90, 0x10, 0x7f]);
        runtime.handleMidi([0x90, 0x10, 0x00]);
        expect(parameters.get("TrackMute")).toBe(1);
        runtime.refresh();
        runtime.refresh();
        expect(sent).toEqual([[0x90, 0x10, 0x7f]]);
    });

    test("uses the modifier binding while the modifier is held", () => {
        const { commands, parameters, runtime, sent } = createRuntime();
        runtime.handleMidi([0x90, 0x46, 0x7f]);
        runtime.refresh();
        expect(sent).toContainEqual([0x90, 0x46, 0x7f]);
        runtime.handleMidi([0x90, 0x10, 0x7f]);
        expect(commands).toEqual(["track.unmute-all"]);
        expect(parameters.get("TrackMute")).toBe(0);
        runtime.handleMidi([0x90, 0x46, 0x00]);
        runtime.handleMidi([0x90, 0x10, 0x7f]);
        expect(parameters.get("TrackMute")).toBe(1);
    });

    test("runs transport on press and a command on release", () => {
        const { commands, runtime, sent, transport } = createRuntime();
        runtime.handleMidi([0x90, 0x5e, 0x7f]);
        expect(transport).toEqual(["Play"]);
        expect(commands).toEqual([]);
        runtime.handleMidi([0x90, 0x5e, 0x00]);
        expect(commands).toEqual(["transport.released"]);
        runtime.refresh();
        expect(sent).toContainEqual([0x90, 0x5e, 0x7f]);
    });

    test("turns an encoder with acceleration and with direction commands", () => {
        const { commands, parameters, runtime } = createRuntime();
        runtime.handleMidi([0xb0, 0x10, 0x02]);
        expect(parameters.get("TrackPan")).toBeCloseTo(0.7);
        runtime.handleMidi([0xb0, 0x10, 0x41]);
        expect(parameters.get("TrackPan")).toBeCloseTo(0.6);
        runtime.handleMidi([0x90, 0x46, 0x7f]);
        runtime.handleMidi([0xb0, 0x10, 0x01]);
        runtime.handleMidi([0xb0, 0x10, 0x42]);
        expect(commands).toEqual(["cursor.next", "cursor.previous"]);
        expect(parameters.get("TrackPan")).toBeCloseTo(0.6);
    });

    test("ignores a message that no widget owns", () => {
        const { runtime } = createRuntime();
        expect(runtime.handleMidi([0x90, 0x01, 0x7f])).toBe(false);
    });
});
