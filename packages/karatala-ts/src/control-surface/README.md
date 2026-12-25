# Control surface

The core for hardware control surfaces (faders, buttons, encoders). It reads the format 2 Surface and Zone files of the ReaControlSurface project and connects them to an application through one host interface. It opens no MIDI port and draws nothing: the application gives MIDI messages and receives MIDI feedback and the state of all widgets.

```ts
import { ControlSurfaceRuntime, parseSurfaceDocument, parseZoneDocument, type ControlSurfaceHost } from "@karatala/karatala-ts/control-surface";

const surface = parseSurfaceDocument(surfaceText);
const home = parseZoneDocument(homeZoneText, "Home");
// host: the application functions (track parameters, transport actions, commands by ID).
const runtime = new ControlSurfaceRuntime(surface, [home], host, (bytes) => midiOutput.send(bytes));

midiInput.onmessage = (event) => { if (runtime.handleMidi([...event.data])) runtime.refresh(); };
// Input without the device, for example from an on-screen picture or from another program.
runtime.pressWidget("Play", true);
runtime.pressWidget("Play", false);
runtime.refresh();
// The state for an on-screen picture: lights, colors, values, labels, active Zones and modifiers.
const view = runtime.view();
// The same state joined with the OSKLayout cells of the Surface. UiControlSurface.svelte of @karatala/ui draws it.
const screen = buildControlSurfaceScreen(surface, view);
runtime.dispose();
```

Read `diagnostics` of the Surface, of each Zone and of the runtime and show them to the person: a wrong line has an error with an example of the accepted form, and a binding that the application cannot do has one `unsupported` entry.

Source: Rachana `src/control-surface/`, made after the ReaControlSurface project. License: [LICENSE](../../LICENSE).
