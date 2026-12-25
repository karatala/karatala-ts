export type HostTrackParameter = "TrackVolume" | "TrackPan" | "TrackPanWidth" | "TrackMute" | "TrackSolo" | "TrackRecordArm" | "TrackEffectsBypass" | "TrackInvertPolarity";

/** Actions without a track. CycleTimeline is the repeat (loop) switch. */
export type HostAction = "Play" | "Stop" | "Record" | "Rewind" | "FastForward" | "CycleTimeline" | "ClearAllSolo";

export interface HostTrackRef {
    kind: "selected" | "master";
}

/**
 * The only link between the control surface core and an application.
 * All values are normalized from 0 to 1. For TrackPan, 0.5 is the center. A switch is on at 0.5 or more.
 */
export interface ControlSurfaceHost {
    /** Zone action name that runs an application command by ID, for example "Rachana" in `Play Rachana transport.toggle`. */
    readonly commandAction: string;
    /** False when the application does not have this parameter for this kind of track. A binding to it is then reported and does nothing. */
    hasTrackParameter(parameter: HostTrackParameter, track: HostTrackRef): boolean;
    /** Returns undefined when the track or the parameter does not exist. */
    getTrackParameter(track: HostTrackRef, parameter: HostTrackParameter): number | undefined;
    setTrackParameter(track: HostTrackRef, parameter: HostTrackParameter, value: number): void;
    /** False when the application does not have this action. A binding to it is then reported and does nothing. */
    hasAction(action: HostAction): boolean;
    isActionActive(action: HostAction): boolean;
    runAction(action: HostAction): void;
    /** Selects the track that is `offset` tracks after (positive) or before (negative) the selected track. Without it, `Bank` is reported and does nothing. */
    selectTrack?(offset: number): void;
    /**
     * Gives the own command ID for a command of another application, for example for `Reaper 40285`.
     * Returns undefined when there is no equal command. The binding is then reported and does nothing.
     */
    translateCommand?(action: string, commandId: string): string | undefined;
    /** Short English name of a command for an on-screen picture of the device, for example "Next bar". Without it the picture shows the command ID. */
    describeCommand?(commandId: string): string | undefined;
    /** Returns false when the application has no command with this ID. */
    runCommand(commandId: string): boolean;
    /** State of a command that is a switch, for example Loop. It lights the button of the command. Return false for other commands. */
    isCommandActive(commandId: string): boolean;
}

/** Time source of the runtime. The default uses Date.now and setTimeout. Tests supply their own. */
export interface ControlSurfaceClock {
    now(): number;
    /** Calls the callback one time after the delay. Returns a function that cancels the call. */
    setTimer(callback: () => void, delayMs: number): () => void;
}