import type { Reaction, SeriesColour } from "../../gen/types.ts";
import { emojiName } from "./emoji.ts";
import { barSeries } from "./timeline.ts";

/// A tool's state as its glyph: ↻ running, ✓ done, ✕ failed.
export const glyph = (state: string): string => ({ running: "↻", done: "✓", failed: "✕" })[state] ?? "•";
/// The word drawn after a speaker's name: its role, or `agent` for a role this client does not know.
export const roleWord = (role: string): string => (["agent", "owner", "system"].includes(role) ? role : "agent");
/// A file name as its extension and the rest: `plan.pdf` is `["pdf", "plan"]`.
export const ext = (name: string): [string, string] => {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? [name.slice(dot + 1), name.slice(0, dot)] : ["", name];
};
/// The letter that stands for a speaker with no avatar.
export const initial = (name: string): string => [...name.trim()][0] ?? "";
/// A sender's palette slot from 0 to 11: `color`'s, else the sum over the name's code points of each one mod 12, mod 12, as the crate's `slot`.
export const hue = (name: string, color?: SeriesColour | null): number => barSeries(color)[0] ?? [...name].reduce((a, ch) => (a + ((ch.codePointAt(0) ?? 0) % 12)) % 12, 0);
/// A reaction count as its chip shows it: up to 999, then 1.2k, then 12k.
export function counted(n: number): string {
  if (n < 1000) return String(n);
  return n < 10000 ? `${Math.floor(n / 100) / 10}k` : `${Math.floor(n / 1000)}k`;
}
/// A reaction chip's name: the emoji and its CLDR name, the count, and whether I reacted.
export const reactionName = (r: Reaction): string => [`${r.emoji} ${emojiName(r.emoji)}`.trim(), String(r.count), ...(r.mine ? ["you reacted"] : [])].join(", ");
/// The chips drawn: those with a count above 0.
export const shownReactions = (rs: Reaction[] | null | undefined): Reaction[] => (rs ?? []).filter((r) => r.count > 0);
/// The reactions once mine on `emoji` is `on`: its count moves by one, a chip at 0 goes, a new emoji is added last.
export function reacted(rs: Reaction[], emoji: string, on: boolean): Reaction[] {
  const was = rs.find((r) => r.emoji === emoji);
  if (!was) return on ? [...rs, { emoji, count: 1, mine: true }] : rs;
  if (!!was.mine === on) return rs;
  return rs.map((r) => (r === was ? { ...r, count: r.count + (on ? 1 : -1), mine: on } : r)).filter((r) => r.count > 0);
}
