import { expect, test } from "bun:test";
import type { ControlSurfaceClock, ControlSurfaceHost } from "../../src/control-surface/host.ts";
import { ControlSurfaceRuntime } from "../../src/control-surface/runtime.ts";
import { calibrateColor } from "../../src/control-surface/surface-color.ts";
import { parseSurfaceDocument } from "../../src/control-surface/surface-document.ts";
import { parseZoneDocument } from "../../src/control-surface/zone-document.ts";

const button = (name: string, note: number) => `Widget ${name} {
  Input Press { Encoding=MIDIExact On=[ 0x90, ${note}, 0x7F ] Off=[ 0x90, ${note}, 0x00 ] }
  Feedback State { Encoding=MIDIExact On=[ 0x90, ${note}, 0x7F ] Off=[ 0x90, ${note}, 0x00 ] }
}
`;
const colorButton = (name: string, note: number) => `Widget ${name} {
  Input Press { Encoding=MIDIExact On=[ 0x90, ${note}, 0x7F ] Off=[ 0x90, ${note}, 0x00 ] }
  Feedback Color { Encoding=MIDIRGB Enable=[ 0x90, ${note}, 0x7F ] Red=[ 0x91, ${note} ] Green=[ 0x92, ${note} ] Blue=[ 0x93, ${note} ] }
}
`;
const SURFACE = `@Surface { Version=2 Protocol=MIDI Channels=1 }
ColorCalibration {
  OutputMax=127
  NeutralTolerancePercent=5
  NeutralRedScale=0.80
  NeutralCurve=2.0
}
${button("Prev", 1)}${button("Next", 2)}${button("Shift", 3)}${button("Stop", 4)}${button("Section", 5)}${colorButton("Pan", 6)}${colorButton("Link", 7)}`;
const [PREV, NEXT, SHIFT, STOP, SECTION, PAN, LINK] = [1, 2, 3, 4, 5, 6, 7];

function createClock() {
    const timers: { at: number; callback: () => void }[] = [];
    let time = 1000;
    const clock: ControlSurfaceClock = {
        now: () => time,
        setTimer: (callback, delayMs) => {
            const timer = { at: time + delayMs, callback };
            timers.push(timer);
            return () => { const idx = timers.indexOf(timer); if (idx >= 0) timers.splice(idx, 1); };
        },
    };
    const advance = (ms: number): void => {
        const end = time + ms;
        for (;;) {
            const due = timers.filter((timer) => timer.at <= end).sort((first, second) => first.at - second.at)[0];
            if (!due) break;
            timers.splice(timers.indexOf(due), 1);
            time = due.at;
            due.callback();
        }
        time = end;
    };
    return { advance, clock, timers };
}

function setup(zones: Record<string, string>) {
    const commands: string[] = [], actions: string[] = [], selected: number[] = [], sent: number[][] = [];
    const active = new Set<string>();
    const host: ControlSurfaceHost = {
        commandAction: "Rachana",
        hasTrackParameter: (parameter) => parameter === "TrackMute",
        getTrackParameter: () => undefined,
        setTrackParameter: () => {},
        hasAction: (action) => action === "Stop" || action === "Rewind",
        isActionActive: () => false,
        runAction: (action) => { actions.push(action); },
        selectTrack: (offset) => { selected.push(offset); },
        translateCommand: (action, id) => action === "Reaper" && id === "40285" ? "track-next" : undefined,
        runCommand: (id) => { commands.push(id); return true; },
        isCommandActive: (id) => active.has(id),
    };
    const { advance, clock, timers } = createClock();
    const runtime = new ControlSurfaceRuntime(parseSurfaceDocument(SURFACE), Object.entries(zones).map(([name, text]) => parseZoneDocument(text, name)), host, (data) => { sent.push(data); }, clock);
    const down = (note: number): void => { runtime.handleMidi([0x90, note, 0x7f]); runtime.refresh(); };
    const up = (note: number): void => { runtime.handleMidi([0x90, note, 0x00]); runtime.refresh(); };
    const tap = (note: number): void => { down(note); up(note); };
    return { actions, active, advance, commands, down, runtime, selected, sent, tap, timers, up };
}

test("color calibration gives the device levels of the source project", () => {
    expect(calibrateColor([0x96, 0x96, 0x96], parseSurfaceDocument(SURFACE).calibration)).toEqual([65, 75, 75]);
    expect(calibrateColor([255, 0, 0], parseSurfaceDocument(SURFACE).calibration)).toEqual([127, 0, 0]);
});

test("a color light shows the StateColors entry of the binding state", () => {
    const { active, runtime, sent } = setup({ Home: "@Zone { Version=2 Role=Home }\nPan Rachana pan.mode StateColors=[ #000000, #FF0000 ]\n" });
    runtime.refresh();
    expect(sent.filter((data) => data[1] === PAN)).toEqual([[0x90, PAN, 0x7f], [0x91, PAN, 0], [0x92, PAN, 0], [0x93, PAN, 0]]);
    expect(sent.filter((data) => data[1] === LINK)).toHaveLength(4);
    sent.length = 0;
    active.add("pan.mode");
    runtime.refresh();
    runtime.refresh();
    expect(sent).toEqual([[0x90, PAN, 0x7f], [0x91, PAN, 127], [0x92, PAN, 0], [0x93, PAN, 0]]);
    sent.length = 0;
    runtime.clear();
    expect(sent.filter((data) => data[1] === PAN)).toEqual([[0x90, PAN, 0x7f], [0x91, PAN, 0], [0x92, PAN, 0], [0x93, PAN, 0]]);
    expect(sent).toContainEqual([0x90, PREV, 0x00]);
});

test("GoZone puts a Zone above Home and GoHome removes it", () => {
    const { commands, runtime, sent, tap } = setup({
        Home: "@Zone { Version=2 Role=Home }\nPan GoZone Pan StateColors=[ #000108, #0000FF ]\nPrev Rachana home.prev\nNext Rachana home.next\n",
        Pan: "@Zone { Version=2 Target=SelectedTrack }\nOn ZoneActivation {\n  SendMIDIMessage \"90 3D 7f\"\n}\nOn ZoneDeactivation {\n  SendMIDIMessage \"90 3D 00\"\n}\nPan FixedRGBColorDisplay StateColors=[ #FF0000 ]\nPrev Rachana pan.prev\nPan GoHome\n",
    });
    expect(runtime.diagnostics).toEqual([]);
    runtime.refresh();
    sent.length = 0;
    tap(PAN);
    expect(sent).toContainEqual([0x90, 0x3d, 0x7f]);
    expect(sent).toContainEqual([0x91, PAN, 127]);
    tap(PREV);
    tap(NEXT);
    expect(commands).toEqual(["pan.prev", "home.next"]);
    sent.length = 0;
    tap(PAN);
    expect(sent).toContainEqual([0x90, 0x3d, 0x00]);
    expect(sent).toContainEqual([0x93, PAN, 4]);
    tap(PREV);
    expect(commands).toEqual(["pan.prev", "home.next", "home.prev"]);
});

test("Rewind runs on the press and repeats while the button is held", () => {
    const { actions, advance, down, timers, up } = setup({ Home: "@Zone { Version=2 Role=Home }\nPrev Rewind\n" });
    down(PREV);
    advance(300);
    up(PREV);
    advance(1000);
    expect(actions).toEqual(["Rewind"]);
    down(PREV);
    advance(720);
    expect(actions).toEqual(["Rewind", "Rewind", "Rewind", "Rewind", "Rewind"]);
    up(PREV);
    advance(1000);
    expect([actions.length, timers.length]).toEqual([5, 0]);
});

test("a hold binding runs after its delay and repeats, a short press runs only the press binding", () => {
    const { actions, advance, commands, down, timers, up } = setup({ Home: "@Zone { Version=2 Role=Home }\nStop Stop\n(Hold)+Stop Rachana go.start Feedback=No DelayMs=300\n(Hold)+Next Rachana step DelayMs=500 RepeatIntervalMs=100\n(Tap)+Next Rachana tap\n" });
    down(STOP);
    advance(200);
    up(STOP);
    advance(500);
    expect([actions, commands]).toEqual([["Stop"], []]);
    down(STOP);
    advance(300);
    up(STOP);
    expect([actions, commands]).toEqual([["Stop", "Stop"], ["go.start"]]);
    commands.length = 0;
    down(NEXT);
    advance(720);
    up(NEXT);
    advance(1000);
    expect(commands).toEqual(["step", "step", "step"]);
    expect(timers).toEqual([]);
    down(NEXT);
    up(NEXT);
    expect(commands).toEqual(["step", "step", "step", "tap"]);
});

test("a double press binding runs on the second press inside the time window", () => {
    const { advance, commands, tap } = setup({ Home: "@Zone { Version=2 Role=Home }\nOn SurfaceInitialization {\n  SetDoublePressTime 200\n}\nStop Rachana one\n(DoublePress)+Stop Rachana two\n" });
    tap(STOP);
    advance(300);
    tap(STOP);
    advance(100);
    tap(STOP);
    expect(commands).toEqual(["one", "one", "two", "one"]);
});

test("a modifier is a switch by default and the highest held modifier set wins", () => {
    const { advance, commands, sent, tap } = setup({ Home: "@Zone { Version=2 Role=Home }\nShift Modifier Shift Blink\nSection Modifier Nudge\n[Nudge] SendMIDIMessage \"90 3c 7f\"\nPrev Rachana plain\n[Shift]+Prev Rachana shift\n[Nudge]+[Shift]+Prev Rachana both\n[Shift]+Next Rachana shift.next\n" });
    tap(PREV);
    tap(SHIFT);
    expect(sent.at(-1)).toEqual([0x90, SHIFT, 0x7f]);
    advance(500);
    expect(sent.at(-1)).toEqual([0x90, SHIFT, 0x00]);
    tap(PREV);
    sent.length = 0;
    tap(SECTION);
    expect(sent).toContainEqual([0x90, 0x3c, 0x7f]);
    tap(PREV);
    tap(SHIFT);
    tap(PREV);
    tap(NEXT);
    expect(commands).toEqual(["plain", "shift", "both", "plain"]);
});

test("a command of another application runs through the table of the host, Bank selects a track", () => {
    const { commands, runtime, selected, tap } = setup({ Home: "@Zone { Version=2 Role=Home }\nNext Reaper 40285\nPrev Bank -1\nStop Reaper 40042\nShift TrackAutoMode 2\nLink TrackSolo\n" });
    tap(NEXT);
    tap(PREV);
    tap(STOP);
    expect([commands, selected]).toEqual([["track-next"], [-1]]);
    expect(runtime.diagnostics.map((diagnostic) => [diagnostic.line, diagnostic.severity, diagnostic.zone])).toEqual([[4, "unsupported", "Home"], [5, "unsupported", "Home"], [6, "unsupported", "Home"]]);
});

test("a Zone folder needs one Home Zone and known Zone names", () => {
    const { runtime } = setup({ Pan: "@Zone { Version=2 }\nPan GoZone Missing\n", Old: "Zone Old\nZoneEnd\n" });
    expect(runtime.diagnostics.map((diagnostic) => [diagnostic.zone, diagnostic.severity])).toEqual([["Old", "error"], ["Pan", "error"], ["Pan", "error"]]);
});
