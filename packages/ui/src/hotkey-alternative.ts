/** A binding of another input type in UiHotkeyEditor, for example a MIDI note. key is the host's stable id, text the key caption and title the source (for example a device and channel). */
export interface UiHotkeyAlternative { key: string; text: string; title?: string }
