/** Mixes two #rrggbb colors like CSS color-mix(in srgb, base, other percent%) and gives #rrggbb, so the roles can also be shown and edited as plain colors. */
export function mixThemeColors(base: string, other: string, percent: number): string {
  const channels = (color: string) => { if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error(`Theme color "${color}" is not a 6-digit hex color. Use the form #rrggbb, for example #262626.`); return [1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16)); };
  const from = channels(base), to = channels(other);
  return `#${from.map((channel, idx) => Math.round(channel + ((to[idx] ?? channel) - channel) * percent / 100).toString(16).padStart(2, "0")).join("")}`;
}
