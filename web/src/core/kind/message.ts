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

type Rec = { [k: string]: unknown };
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null;

/// Derived summary and status for a trace rail header.
export type TraceSummary = {
  state: "running" | "done" | "failed";
  glyph: string;
  lead: string;
  meta: string | null;
  full: string;
  live: boolean;
};

/// Format a duration in milliseconds as `320ms`, `4s`, or `1m 12s`.
export function formatDurationMs(ms: number): string {
  const n = Math.max(0, Math.floor(ms));
  if (n < 1000) return `${n}ms`;
  const secs = Math.floor(n / 1000);
  if (secs < 60) return `${secs}s`;
  return `${Math.floor(secs / 60)}m ${secs % 60}s`;
}

/// Glyph for a tool or trace status.
export function traceStateGlyph(state: string): string {
  if (state === "running") return "↻";
  if (state === "failed") return "✕";
  return "✓";
}

/// Glyph for a plan checklist item state.
export function traceItemGlyph(state: string): string {
  if (state === "running") return "↻";
  if (state === "done") return "✓";
  if (state === "failed") return "✕";
  return "○";
}

/// Whether a block value is a settled standard `Tool` eligible for auto-grouping.
export function isSettledTool(b: unknown): boolean {
  if (!isRec(b)) return false;
  if (b["type"] !== "tool" || b["state"] !== "done") return false;
  return b["kind"] == null || b["kind"] === "tool";
}

/// Partition items into `[start, end, grouped]` runs; `grouped` is true for consecutive runs of length >= 2.
export function messageRuns<T>(items: readonly T[], settled: (item: T) => boolean): Array<[number, number, boolean]> {
  const out: Array<[number, number, boolean]> = [];
  let i = 0;
  while (i < items.length) {
    const start = i;
    while (i < items.length) {
      const cur = items[i];
      if (cur === undefined || !settled(cur)) break;
      i += 1;
    }
    const len = i - start;
    if (len >= 2) out.push([start, i, true]);
    else if (len === 1) out.push([start, i, false]);
    else {
      out.push([i, i + 1, false]);
      i += 1;
    }
  }
  return out;
}

/// Build the `[lead, meta]` summary pair for an auto-grouped run of settled tools.
export function autoGroupSummary(names: readonly (string | null | undefined)[], count: number): [string, string] {
  const uniq: string[] = [];
  let overflow = false;
  for (const raw of names) {
    const name = (raw ?? "").trim();
    if (!name || uniq.includes(name)) continue;
    if (uniq.length < 3) uniq.push(name);
    else {
      overflow = true;
      break;
    }
  }
  const countText = `${count} tools`;
  if (!uniq.length) return [countText, ""];
  const lead = uniq.join(", ") + (overflow ? "…" : "");
  return [lead, ` · ${countText}`];
}

/// Split a trace header on its first `" · "` separator into lead and muted metadata.
export function splitTraceSummary(text: string): [string, string | null] {
  const at = text.indexOf(" · ");
  if (at === -1) return [text, null];
  return [text.slice(0, at), text.slice(at)];
}

/// 1-based highlighted line set, ignoring non-positive and duplicate entries.
export function highlightSet(lines?: readonly number[] | null): Set<number> {
  const out = new Set<number>();
  if (!lines) return out;
  for (const n of lines) if (Number.isInteger(n) && n >= 1) out.add(n);
  return out;
}

/// Map each `kind === "source"` tool step in `blocks` to its 1-based citation index.
export function sourceIndexMap(blocks: readonly Rec[]): Map<Rec, number> {
  const map = new Map<Rec, number>();
  let idx = 0;
  for (const b of blocks) {
    if (b["type"] === "tool" && b["kind"] === "source") {
      idx += 1;
      map.set(b, idx);
    }
  }
  return map;
}

/// Derive a `TraceSummary` from the steps inside a trace section.
export function traceSummary(
  blocks: readonly Rec[],
  header?: string | null,
  elapsedMs?: (since: string) => number | null,
): TraceSummary {
  const steps = blocks.filter((b) => b["type"] === "tool");
  let state: "running" | "done" | "failed" = "done";
  if (steps.some((s) => s["state"] === "failed")) state = "failed";
  else if (steps.some((s) => s["state"] === "running")) state = "running";
  const live = steps.some((s) => s["state"] === "running" && typeof s["since"] === "string" && s["since"] !== "");
  const glyph = traceStateGlyph(state);
  if (header && header.length > 0) {
    const [lead, meta] = splitTraceSummary(header);
    return { state, glyph, lead, meta, full: header, live };
  }
  const full = deriveTraceParts(steps, elapsedMs);
  const [lead, meta] = splitTraceSummary(full);
  return { state, glyph, lead, meta, full, live };
}

type TraceCounts = {
  hasThought: boolean;
  thoughtRunning: boolean;
  thoughtMs: number;
  tools: number;
  sources: number;
  planDone: number;
  planTotal: number;
};

function thoughtDurationMs(s: Rec, elapsedMs?: (since: string) => number | null): number {
  if (typeof s["duration_ms"] === "number") return s["duration_ms"];
  if (s["state"] === "running" && typeof s["since"] === "string" && elapsedMs) return elapsedMs(s["since"]) ?? 0;
  return 0;
}

function planProgress(s: Rec): [number, number] {
  const items = Array.isArray(s["items"]) ? s["items"] : [];
  let done = 0;
  for (const item of items) if (isRec(item) && item["state"] === "done") done += 1;
  return [done, items.length];
}

function formatTraceParts(c: TraceCounts): string {
  const parts: string[] = [];
  if (c.hasThought) {
    const word = c.thoughtRunning ? "Thinking" : "Thought";
    parts.push(c.thoughtMs > 0 ? `${word} ${formatDurationMs(c.thoughtMs)}` : word);
  }
  if (c.tools > 0) parts.push(c.tools === 1 ? "1 tool" : `${c.tools} tools`);
  if (c.sources > 0) parts.push(c.sources === 1 ? "1 source" : `${c.sources} sources`);
  if (c.planTotal > 0) parts.push(`Plan ${c.planDone}/${c.planTotal}`);
  return parts.length ? parts.join(" · ") : "Trace";
}

function deriveTraceParts(steps: readonly Rec[], elapsedMs?: (since: string) => number | null): string {
  const c: TraceCounts = { hasThought: false, thoughtRunning: false, thoughtMs: 0, tools: 0, sources: 0, planDone: 0, planTotal: 0 };
  for (const s of steps) {
    const kind = typeof s["kind"] === "string" ? s["kind"] : "tool";
    if (kind === "thought") {
      c.hasThought = true;
      if (s["state"] === "running") c.thoughtRunning = true;
      c.thoughtMs += thoughtDurationMs(s, elapsedMs);
    } else if (kind === "source") {
      c.sources += 1;
    } else if (kind === "plan") {
      const [done, total] = planProgress(s);
      c.planDone += done;
      c.planTotal += total;
    } else {
      c.tools += 1;
    }
  }
  return formatTraceParts(c);
}
