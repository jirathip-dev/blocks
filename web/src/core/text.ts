import type { Figure, Tone } from "../gen/types.ts";
import { words } from "../gen/words.ts";
import { now } from "./clock.ts";
import { isBlk } from "./tree.ts";

/// A Blocks word in `lang` (`"th"` for Thai, else English), filling `{name}` placeholders from `vars`.
export const word = (lang: string | null | undefined, key: string, vars?: Record<string, string | number>): string => {
  const s = words[key]?.[lang === "th" ? 1 : 0] ?? "";
  return vars ? s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? "")) : s;
};

/// The glyph a toast or badge in `ok`, `warn` or `bad` draws before its text.
export const toneGlyph = new Map([
  ["ok", "✓"],
  ["warn", "!"],
  ["bad", "×"],
]);

const BUILTIN_TONES = new Set(["ok", "warn", "bad", "info", "mute", "accent", "working", "needs", "done", "fail", "idle", "ink", "merged"]);
const TONE_NAME = /^[a-z][a-z0-9-]{0,31}$/;

/// Whether `tone` is a custom theme tone role name (neither built in nor malformed).
export const isCustomTone = (tone: string | null | undefined): tone is string => typeof tone === "string" && TONE_NAME.test(tone) && !BUILTIN_TONES.has(tone);

/// A CSS variable reference for a custom tone (`var(--tone-<name>)`, with optional fallback), else undefined.
export const toneVar = (tone: string | null | undefined, fallback?: string): string | undefined =>
  isCustomTone(tone) ? (fallback ? `var(--tone-${tone},${fallback})` : `var(--tone-${tone})`) : undefined;

const GLYPH: Record<string, string> = { ok: "●", warn: "●", bad: "●", mute: "●", working: "●", needs: "!", fail: "✗", done: "✓", merged: "✓", idle: "○" };
const WORD: Record<string, string> = { working: "working", needs: "needs you", fail: "failed", done: "done", merged: "merged", idle: "idle" };
const TONE: Record<string, string> = { ok: "g", warn: "a", bad: "r", mute: "mute", working: "g", needs: "r", fail: "r", done: "mute", idle: "mute", merged: "g" };

/// A figure's state as the plain theme draws it: its glyph, its word and its tone.
export const figured = (s: string) => ({ glyph: GLYPH[s] ?? "·", word: WORD[s] ?? s, tone: TONE[s] ?? "mute" });

/// `{since}` as an age, `{since, label}` its label with `{}` the age, `{until, label}` with `{rel}` the minutes left, else the value.
export function value(v: unknown): string {
  if (isBlk(v) && "until" in v) return String(v["label"] ?? "").replace("{rel}", `${Math.max(0, Math.round((Date.parse(String(v["until"])) - now()) / 60000))}m`);
  if (isBlk(v) && "since" in v) {
    const s = Math.max(0, (now() - Date.parse(String(v["since"]))) / 1000);
    if (v["label"] != null) return String(v["label"]).replace("{}", s < 120 ? `${Math.floor(s)}s` : s < 7200 ? `${Math.floor(s / 60)}m` : s < 172800 ? `${Math.floor(s / 3600)}h` : `${Math.floor(s / 86400)}d`);
    return s < 60 ? "now" : s < 3600 ? `${Math.floor(s / 60)}m` : s < 86400 ? `${Math.floor(s / 3600)}h ${Math.floor(s / 60) % 60}m` : `${Math.floor(s / 86400)}d`;
  }
  return String(v ?? "");
}

/// A subtitle cut into runs at its hits: ranges in Unicode characters, sorted, merged when they overlap or touch, and widened to whole letters.
export function hitRuns(text: string, hits: readonly (readonly number[])[]): { text: string; hit: boolean }[] {
  const cps = Array.from(text);
  const edges = [0];
  for (const g of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)) edges.push((edges[edges.length - 1] ?? 0) + Array.from(g.segment).length);
  const down = (i: number) => [...edges].reverse().find((e) => e <= i) ?? 0;
  const up = (i: number) => edges.find((e) => e >= i) ?? cps.length;
  const spans = hits.map(([from = 0, to = 0]) => [down(Math.max(0, from)), up(Math.min(cps.length, to))] as const).filter(([a, b]) => a < b);
  spans.sort((x, y) => x[0] - y[0]);
  const out: { text: string; hit: boolean }[] = [];
  let at = 0;
  let open: [number, number] | null = null;
  const flush = () => {
    if (!open) return;
    if (open[0] > at) out.push({ text: cps.slice(at, open[0]).join(""), hit: false });
    out.push({ text: cps.slice(open[0], open[1]).join(""), hit: true });
    at = open[1];
  };
  for (const [a, b] of spans) {
    if (open && a <= open[1]) open[1] = Math.max(open[1], b);
    else {
      flush();
      open = [a, b];
    }
  }
  flush();
  if (at < cps.length) out.push({ text: cps.slice(at).join(""), hit: false });
  return out;
}

/// Splits a fenced markdown code slice into its optional language tag and code body.
export function splitFence(part: string): [string, string] {
  const nl = part.indexOf("\n");
  const head = nl >= 0 ? part.slice(0, nl) : "";
  const lang = /^[a-z0-9_+-]+$/i.test(head) ? head : "";
  const rest = lang ? part.slice(nl + 1) : part.startsWith("\n") ? part.slice(1) : part;
  return [lang, rest.endsWith("\n") ? rest.slice(0, -1) : rest];
}

/// The `.itile` tone class for `tone`, or empty for untoned neutral.
export function tileTone(tone: string | null | undefined): string {
  switch (tone) {
    case "ok":
    case "working":
      return "it-ok";
    case "warn":
    case "needs":
      return "it-warn";
    case "bad":
    case "fail":
      return "it-bad";
    case "info":
      return "it-info";
    case "accent":
    case "done":
      return "it-accent";
    default:
      return "";
  }
}

const ICON_WORD = /^[A-Za-z0-9_-]{2,}$/;

/// Safe fallback glyph when an icon string is neither a built-in line icon nor an image URL.
export const iconFallback = (icon: string): string => (ICON_WORD.test(icon) ? "•" : icon);

/// Resolved icon tile spec for a figure, or null when the figure has an avatar or no icon.
export function figureTile(f: Figure | null | undefined): { icon: string; tone: Tone | string | null; bare: boolean } | null {
  if (f?.avatar?.trim() || f?.avatars?.length) return null;
  const icon = f?.icon?.trim();
  if (!icon) return null;
  if (f?.tile === false) return { icon, tone: f.state ?? null, bare: true };
  const tone: Tone | string | null = typeof f?.tile === "string" ? f.tile : (f?.state ?? null);
  return { icon, tone, bare: false };
}

const HEX = /^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const TOKEN = /^--[a-z][a-z0-9-]*$/;

/// A figure's colour sample as the crate's `Swatch::fill` and `Swatch::said`: the chip's CSS fill and its accessible name, or null.
export function swatchOf(f: Figure | null | undefined): { fill: string; said: string } | null {
  const c = f?.swatch?.colour.trim() ?? "";
  const token = TOKEN.test(c);
  if (!token && !HEX.test(c)) return null;
  const v = f?.swatch?.value?.trim();
  return { fill: token ? `var(${c})` : c.toLowerCase(), said: token && v ? `${c}, ${v}` : c };
}
