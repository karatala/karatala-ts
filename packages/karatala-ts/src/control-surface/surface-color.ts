/** Values of the Surface block ColorCalibration. Scales are per channel in the order red, green, blue. */
export interface ColorCalibration {
    inputMax: number;
    neutralCurve: number;
    neutralScales: [number, number, number];
    neutralTolerancePercent: number;
    outputMax: number;
    scales: [number, number, number];
}

export function defaultColorCalibration(outputMax: number): ColorCalibration {
    return { inputMax: 255, neutralCurve: 1, neutralScales: [1, 1, 1], neutralTolerancePercent: 0, outputMax, scales: [1, 1, 1] };
}

/** Reads `#RRGGBB`. Returns null for other text. */
export function parseHexColor(text: string): [number, number, number] | null {
    const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(text.trim());
    return match ? [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)] : null;
}

/**
 * Changes an 8-bit color to the device levels, the same as ReaControlSurface.
 * A gray color (all channels within the tolerance) also gets the neutral scales, which correct the tint of the device lights.
 */
export function calibrateColor(color: readonly [number, number, number], calibration: ColorCalibration, brightness = 1): [number, number, number] {
    const highest = Math.max(...color);
    const tolerance = Math.max(2, Math.round(highest * calibration.neutralTolerancePercent / 100));
    const isNeutral = calibration.neutralTolerancePercent > 0 && highest > 0 && highest - Math.min(...color) <= tolerance;
    return color.map((channel, idx) => {
        const level = Math.min(Math.max(channel, 0), calibration.inputMax) / calibration.inputMax;
        let scale = calibration.scales[idx];
        if (isNeutral) scale *= calibration.neutralScales[idx] + (1 - calibration.neutralScales[idx]) * Math.pow(level, calibration.neutralCurve);
        return Math.min(Math.max(Math.round(level * Math.max(brightness, 0) * scale * calibration.outputMax), 0), calibration.outputMax);
    }) as [number, number, number];
}
