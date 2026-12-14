import { imageUrl } from "../check.ts";

/// A hero's `logo` or `wordmark` trimmed, when it is an image URL, as the crate's site renderer reads it.
export const heroArt = (url?: string | null): string | undefined => {
  const s = url?.trim();
  return s && imageUrl(s) ? s : undefined;
};

const masked = (c: string): string => {
  const n = c.charCodeAt(0);
  return c === '"' || c === "\\" || n < 32 || (n >= 127 && n <= 159) ? `%${n.toString(16).toUpperCase().padStart(2, "0")}` : c;
};

/// The `--wm` mask a hero's wordmark is drawn through: its URL quoted, a quote, backslash or control character escaped.
export const heroMask = (url: string): string => `url("${[...url].map(masked).join("")}")`;
