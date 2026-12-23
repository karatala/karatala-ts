# ✅ COMPLETED: Button kinds plan (Rachana first)

Problem (user review 2026-12-15): in Rachana many elements that are not buttons became UiButton and now rise or glow on hover. In one toolbar some buttons rise, some glow and some only change the background. The glow of a text button without a surface draws a glowing box around an invisible background.

Cause: three layers set hover styles for the same buttons: `packages/ui/src/button.css` (rise and glow), `packages/ui-theme/buttons.css` (colors), and Rachana `src/themes/rachana-dark.css` and the Rachana look of this package (`packages/ui-rachana/src/button-base.css`, more hover colors, text glow and icon glow). The kind of hover depends on props that callers set by chance (variant, filled, flat), not on the place of the button.

## Target: six kinds, chosen by place

| Kind | Look at rest | Hover | Active (pressed state) | Where |
| --- | --- | --- | --- | --- |
| Key | surface | rises 2 px with an edge (as now) | accent fill | dialog and form actions, Play, Record |
| Tool | surface | lighter surface, no rise, no glow | accent fill | palette grid, tool rows, workspace tabs (Notation, Piano Roll...), panel tabs (Tracks, FX rack), status toolbar segments |
| Icon | no surface | icon glows (as now) | accent icon | header icons, Undo/Redo, track row icons, popup close cross |
| Text toggle | no surface | text gets the normal text color, no glow, no box | accent text | M, S, A in tracks, Fretboard/Keyboard/Drum kit |
| Row | not a button look | row background tint | selected row tint | library file rows, timeline clips and markers |
| Rocker | two halves of one tool | lighter half | the pressed half gets an accent line on its outer edge and an accent gradient that fades to the center, like a physical rocker switch | paired up/down, left/right, less/more and before/after commands in the palette; two buttons that are not opposites are plain tools (2026-12-22) |

Wheel triggers (velocity, duration and other combo values) keep the tool look and animate the value strip: when the value changes, the strip rolls to the new value, like the list in its popup.

## Steps

- ✅ 1. Demo page "Button inventory" (`/button-kinds`): one row per kind with real UiButton samples (rest, hover, active, disabled, keyboard focus) in the Rachana and KoMandir themes, plus the list of Rachana places for each kind. The user checks the samples there.
- ✅ 2. Shared: add the Tool kind as a container opt-in (`.ui-tool-grid` or `data-ui-buttons="tool"`): every button inside is a tool button without per-button props. Add the Rocker look to UiSegmentedControl (`orientation="vertical"` pairs) and the Row kind (`variant="row"`: no rise, no glow, row tint).
- ✅ 3. Shared: a text button without a surface never glows; hover changes only its text color.
- ✅ 4. Shared: UiWheelButton strip rolls on value change (respects reduced motion).
- ✅ 5. Rachana: mark the palette, tool rows, workspace tabs, panel tabs and status toolbar as tool containers; change library rows and timeline clips to rows; remove the duplicate hover rules in rachana-dark.css that the kinds now own.
- ✅ 6. User review of the samples and Rachana, then commit. Browser check of the seven places from the review and a hover sweep of every visible button in Notation, Arranger, Home and Settings.

## Places found in Rachana (live scan of the Notation page, 2026-12-15)

- Rise now, should be Tool: workspace tabs Notation/Piano Roll/Editor/Arranger (4), panel tabs Tracks/FX rack/1/2 (6), Barre and other text items in the palette, Playback speed, Playback transposition.
- Glow now, should be Tool: 24 palette segment icons (grace notes, ornaments), 20 duration actions, 12 compact action icons, 18 palette icons (Fermata, Trill, Bend, Rest, Slur...), Home and Settings workspace tabs, palette mode segments.
- Glow with a box now, should be Text toggle: M, S, A in 11 tracks and the heading, Fretboard/Keyboard/Drum kit, Hide tracks.
- Should be Row: Home library file rows, arranger timeline clips.
- Stay Key: Play, Record new MIDI take, dialog actions.
- Stay Icon: Undo, Redo, Save, Hide sidebar, Add track, track visibility eyes, Display settings, Rewind. Metronome and Loop are in the playback settings toolbar, which is a tool container.

## Done 2026-12-15 (not committed, waiting for the user's review)

- Shared: button.css has the Tool (.ui-tool-grid), Text toggle, Rocker and Row (UiButton variant="row") rules; buttons.css skips tool buttons; UiSegmentedControl lays out vertical groups as a column; UiWheelButton rolls its strip on a value change (not with reduced motion).
- Rachana: tool containers are the command palette, workspace tabs, bottom panel tabs, playback settings toolbar and playback transposition. Library file rows, arranger clips and lane hit areas are rows. The status input panels lost their text glow. The shared changes are applied to the Rachana shared copy as an uncommitted patch.
- Hover sweep in the live Notation page: no tool, row or text toggle button rises or glows; Play and Record still rise; icon buttons still glow.
- Review round 2: Rocker applies to compact segment pairs and step pairs in a tool grid (hover lights the half from its outer edge; pressed or held half gets the accent line and gradient). Mode tabs (segments that are not compact) keep the full accent fill. Every Rachana UiSegmentedControl and default UiSegmentedGroup is a tool container (segments are tabs). Tool buttons keep primary, danger, close, switch and help looks. UiWheelButton accepts an `icon` shown at the start of a wheel. A UiResizeHandle grip has no hover background. UiTimelineFlag is a row. UiHelp has no glow.
- Rachana round 2: bottom panel header grip resizes and collapses the panel; the FX rack takes the track list height; the status Hide tracks button is removed; playback transposition is a horizontal wheel with an icon; the status transport, panel action modes, library sort, arranger sidebar toolbar and FX rack toolbar are tool containers; FX rack stage and route labels are removed and the mock notice is a red warning icon with a tooltip; arranger M/S and the browser copies count are text toggles; Auto-open last is flat.
- Hover sweep of Notation, Arranger, Home and Settings after round 2: only icon buttons glow and only key buttons rise. The theme color swatches and the experimental features menu trigger rise and the UiNumberStepper +/- have a text glow; the user keeps them as they are.
- Review round 3: a horizontal UiWheelButton drags sideways and opens a horizontal value strip above the trigger. New options: `neighbors={false}` shows only the current value, `onpress` makes a plain click run an action (drag and hold still change the value), `active` shows the pressed state. Playback transposition uses them: a click turns it on or off with the accent background and keeps the value.
- Review round 4: tabs (UiSegmentedControl segments that are not compact) now rise like keys: light surface, on hover lighter with a 2 px rise and an edge below; the active tab keeps the accent fill and gets lighter on hover. An active tool also gets lighter on hover. With `neighbors={false}` the current wheel value takes the full strip width.
