export interface ColorSampler {
  sample?: (signal: AbortSignal) => Promise<string | null>;
  unavailableReason?: string;
}
type EyeDropperConstructor = new () => { open(options: { signal: AbortSignal }): Promise<{ sRGBHex: string }> };

// Create at the browser boundary. Sampling itself requires the user's button click.
export function browserColorSampler(): ColorSampler {
  const EyeDropper = typeof window === "undefined" ? undefined : (window as Window & { EyeDropper?: EyeDropperConstructor }).EyeDropper;
  if (!EyeDropper) return { unavailableReason: "Screen eyedropper is unavailable here. Enter a color such as #ffcc00." };
  return { async sample(signal) {
    try { return (await new EyeDropper().open({ signal })).sRGBHex; }
    catch (error) { if (signal.aborted || error instanceof DOMException && error.name === "AbortError") return null; throw error; }
  } };
}
