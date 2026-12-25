# Control Surface Core Contract

## Purpose

- Contains the application-independent core for hardware control surfaces (faders, buttons, encoders).
- Reads the format 2 Surface and Zone files of the ReaControlSurface project and connects them to an application through one host interface.
- An application connects it with its own host. Rachana does this in its `src/app/control-surface-controller.ts`, which owns the MIDI ports, the settings, the built-in device texts and the choice of user Surface and Zone texts.
- `index.ts` exports the readers, the runtime and all types as `@karatala/karatala-ts/control-surface`.

## Ownership

- `host.ts` owns `ControlSurfaceHost`, the only link to an application: normalized track parameters of the selected or the master track, actions without a track (transport, loop), commands by ID, track selection by offset and the optional table of commands of another application. `hasTrackParameter` (per kind of track, selected or master) and `hasAction` tell what the application has, so a binding to a missing function is reported one time when the files are read. The same file owns `ControlSurfaceClock`.
- `block-text.ts` owns the shared reader of brace blocks, `//` comments, `Key=Value` properties and `[ ... ]` number lists, and the diagnostic type. A diagnostic of a Zone carries the Zone name.
- `surface-document.ts` reads a MIDI Surface: `EncoderProfile`, `ColorCalibration`, and per Widget `Input Press/Touch` and `Feedback State` with `MIDIExact`, `Input/Feedback Value` with `MIDI7` or `MIDI14`, `Input Encoder` with `MIDI7` and a profile, `Feedback Color` with `MIDIRGB`. It also reads `OSKLayout { Row { Widget Name Shape= Width= Height= Top= Label= Color= PressTarget= ScrollTarget= ValueTarget= TouchTarget= } Spacer Width= }` into `layout`, the rows of the on-screen picture of the device. Sizes are button units. Shapes: Rect, Round, LeftArrow, RightArrow, UpArrow, DownArrow, Fader. A target without a value is the widget itself when it has that input. A widget is in the picture one time. `Group`, `Role` and `RotaryStyle` are not used.
- `surface-color.ts` owns the color calibration formula and the `#RRGGBB` reader.
- `zone-document.ts` reads one Zone: the header (`Role`, `Target`, `BankTarget`), `IncludedZones`, `ZoneLayers`, `On <Event>` blocks and bindings `[Modifier]+(Gesture)+Widget Action params Key=Value`. Gestures: Press, Release, Tap, Hold, LongHold, DoublePress, Increase, Decrease. An expression that ends with a modifier, for example `[Nudge] SendMIDIMessage "90 3c 7f"`, belongs to the button that declares this modifier.
- `runtime.ts` owns `ControlSurfaceRuntime`: one Surface with one Zone or a set of Zones, MIDI message to widget event, modifiers, gestures with timers, active Zones, host calls and feedback without repeated messages. It also owns input without the device (`pressWidget`, `turnWidget`, `setWidgetValue`, `touchWidget`) and `view()`, the state of all widgets for an on-screen picture.
- `screen.ts` owns the data of the on-screen picture: `buildControlSurfaceScreen` joins the `OSKLayout` cells of a Surface with the runtime view and gives each cell its kind (button, fader, rotary or spacer) and widget state. It returns null for a Surface without `OSKLayout`. `UiControlSurface.svelte` of `@karatala/ui` draws this data.

## Local Contracts

- Import nothing from outside this folder. No application, DOM, Svelte, Bun or Node imports, and nothing happens on import. Rachana and Haribol must use the same files without changes.
- The core does not open MIDI ports. The owner passes input to `handleMidi`, receives output through the `send` callback and calls `refresh` after application state changes. Hold, double press and blink use the clock option; the default uses Date.now and setTimeout. A timer calls `refresh` itself. The owner calls `dispose` before it drops a runtime and `clear` to turn all lights off.
- Follow the behavior of the ReaControlSurface source and its default settings (`Scripts/settings_schema.conf`): hold 1000 ms, long hold 2000 ms, double press 400 ms, blink 500 ms, modifier mode Latch. Known differences, made on purpose: `RunCount=N` runs N times on a press (the source runs N x N), and a widget does not keep a modifier binding after its modifier goes off.
- Input without the device uses the same private press, turn and value functions as a MIDI message, so hold, double press, modifiers and Zones work the same. `turnWidget` uses the slowest step of the encoder profile. The owner calls `refresh` after such input, as after `handleMidi`.
- `view()` gives the state after the last `refresh`: light state, `StateColors` color, value of a value action, a short label and all assignments of the widget in the first active Zone that has it, plus the active Zone names and the modifiers that are on. `onChange` runs after each `refresh`, also after a timer. A label is `KeyLabel` of the line, else `host.describeCommand` of a command, else the modifier or Zone name, else the action name in separate words without the word Track. A binding that does nothing has no label. A `SendMIDIMessage` that is equal to the `Feedback State` message of a widget sets the light of this widget in the view until the runtime sends another state to it, the same as on the device.
- All host values are 0 to 1. `TrackPan` center is 0.5. A switch is on at 0.5 or more. A press on a value action sets 1, as in the source; `Delta` on a press is not used.
- An application command uses the action name from `host.commandAction`, for example `Play Rachana transport.toggle`. This follows the existing `Reaper <id>` action. A command of another application runs only when `host.translateCommand` gives an own command ID for it.
- A binding that the application cannot do (unknown action, missing parameter, command without a translation, unsupported Target) gets one `unsupported` diagnostic and stays in its Zone as a control that does nothing. It still hides the bindings of the Zones below and shows its `StateColors` off color, so the device looks the same as in REAPER.
- Zone set: the Zone with `Role=Home` is always active with its `IncludedZones`. `GoZone Name` puts one Zone above Home and closes the previous one; it is not a toggle. `GoHome` closes it. `EnterZoneLayer` puts one `Role=Layer` Zone on top; `ExitZoneLayer` and `LeaveSubZone` close it. For one widget, the first active Zone that has a binding for the held modifiers hides the widget in all Zones below. In one Zone the held modifier sets are tried from the highest bit sum to the lowest, then the binding without modifiers.
- Modifier names are fixed: Shift, Option, Control, Alt, Flip, Global, Marker, Nudge, Zoom, Scrub. Only one of Marker, Nudge, Zoom, Scrub is on at a time. `Mode=Momentary|Latch|Hybrid`; without Mode it is Latch (a press toggles it).
- All bindings of the chosen set run in file order. A plain press binding runs at once also when the widget has a Hold binding. A plain press binding of `Rewind` or `FastForward` runs again after 400 ms and then each 150 ms while the button is held, because these are held actions in the source. A press that changed the active Zones does not run its Release and Tap bindings.
- Feedback: the last binding with a state gives the light state; a command lights its button through `isCommandActive`. `Feedback=No` removes a binding from feedback. A color light takes the `StateColors` entry 0 for off and entry 1 for on from each binding in file order; a binding without `StateColors` keeps the color; a widget without a binding is dark. A change of the active Zones starts with dark color lights. `Blink` changes the state with one common phase.
- When the host returns undefined for a value parameter, `refresh` sends no value feedback for that widget. A motor fader then stays in its place, for example when there is no track.
- A wrong value gets an `error` diagnostic with an example of the accepted form. Never guess a value.
- Keep the format equal to the ReaControlSurface format (`Scripts/surface_io_schema.conf` and `tools/config-editor/docs/FORMATS.md` in that repository). Do not add Rachana-only syntax. Zone files of the old format (`Zone ... ZoneEnd`) are not read.
- [ ] Not implemented: `On` events other than SurfaceInitialization, ZoneActivation and ZoneDeactivation; `Target` other than SelectedTrack and MasterTrack; `BankTarget`, sends, receives and FX actions; `TrackAutoMode`; `Role=LastTouchedFXParam` behavior (the Zone opens only through GoZone); the Exclusive double press delay of Tap; `StateColors=[ Track ]`; `Invert` gestures; `OSD`; `StepValues`, `Range` and binding `Delta`; Ring, Bar, Meter and Text feedback, `MIDIPalette` and SysEx colors, `ValueProfile`, `EchoGuardMs`, encoder `Mode`, OSC; `OSD` texts and track names as labels of the picture, the binding editor of the picture.

## Work Guidance

## Verification

- `tests/control-surface/runtime.test.ts` checks the readers and the runtime with an in-memory host and Surface/Zone texts. `tests/control-surface/zones.test.ts` checks colors, Zone sets, gestures with a test clock, modifiers and commands of another application. Run `bun test tests/control-surface` from packages/karatala-ts.
- Rachana `tests/app/control-surface-screen.test.ts` checks the layout reader, input without the device and the view with the built-in FaderPort texts of Rachana.

## Child DOX Index

- No child scopes.
