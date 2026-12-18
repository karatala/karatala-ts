/** Unit captions from bytes to terabytes. Applications pass translated captions. */
export type ByteUnits = readonly [string, string, string, string, string];

export const DEFAULT_BYTE_UNITS: ByteUnits = ["B", "KB", "MB", "GB", "TB"];

export interface FormatBytesOptions {
  /** Locale for Intl.NumberFormat, for example "en" or "ru". The default is the runtime locale. */
  locale?: string;
  units?: ByteUnits;
  /** Fraction digits for KB and larger, or a function of the scaled value. Bytes never have fraction digits. Default 2. */
  maximumFractionDigits?: number | ((value: number) => number);
}

/** Formats a byte count with 1024-based units, for example 1536 -> "1.5 KB". Invalid or negative values format as 0 B. */
export function formatBytes(bytes: number, options: FormatBytesOptions = {}): string {
  const units = options.units ?? DEFAULT_BYTE_UNITS;
  let value = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  let idx = 0;
  while (value >= 1024 && idx < units.length - 1) { value /= 1024; idx += 1; }
  const digits = options.maximumFractionDigits ?? 2;
  const maximumFractionDigits = idx === 0 ? 0 : typeof digits === "function" ? digits(value) : digits;
  return `${new Intl.NumberFormat(options.locale, { maximumFractionDigits }).format(value)} ${units[idx]}`;
}

export interface FormatDurationOptions {
  /** 2 gives "01:05", 1 gives "1:05". Default 2. */
  minuteDigits?: 1 | 2;
  /** 1 adds tenths of a second, for example "01:05.3". Default 0. */
  fractionDigits?: 0 | 1;
}

/** Formats seconds as M:SS, MM:SS or H:MM:SS. Hours show only when the duration has hours. Invalid or negative values format as zero. */
export function formatDuration(seconds: number, options: FormatDurationOptions = {}): string {
  const tenths = options.fractionDigits === 1;
  const scaled = Math.max(0, Number.isFinite(seconds) ? seconds : 0) * (tenths ? 10 : 1);
  const steps = tenths ? Math.round(scaled) : Math.floor(scaled);
  const total = tenths ? Math.floor(steps / 10) : steps;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const minuteText = String(minutes).padStart(hours ? 2 : options.minuteDigits ?? 2, "0");
  const text = `${hours ? `${hours}:` : ""}${minuteText}:${String(total % 60).padStart(2, "0")}`;
  return tenths ? `${text}.${steps % 10}` : text;
}

/** Puts a release tag into a file name pattern, for example "app-{tag}-linux.zip" and "v1.2/rc 1" give "app-v1.2-rc-1-linux.zip". Characters other than letters, digits, dot, underscore and hyphen become a hyphen. */
export function releaseAssetName(pattern: string, tag: string): string {
  return pattern.replaceAll("{tag}", tag.replace(/[^a-zA-Z0-9._-]+/g, "-"));
}
