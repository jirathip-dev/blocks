import type { Fallback, Op, TermColour, TermCursor, TermEvent, TermRow, TermRun, TermSize, Terminal } from "../../gen/types.ts";
import { termColours } from "../../gen/schemes.ts";

export type PaintOp = Extract<Op, { op: "paint" }>;
/// A key press as a view reads it, as the crate's `Press`.
export type Press = { key: string; ctrl?: boolean; alt?: boolean; shift?: boolean; meta?: boolean; apple?: boolean };
/// A place in a terminal's rows, as the crate's `TermAt`.
export type TermAt = { row: number; col: number };
/// What waits to go out of one terminal, as statechart 2 of the terminal ADR.
export type TermOutbox = { held: TermEvent[]; flying: boolean; waiting: TermEvent[] };
/// One thing an outbox hears: an event, the display frame's end, or the answer to the action in flight.
export type TermOutboxIn = { event: TermEvent } | { frame: true } | { answer: "ok" | "failed" };

/// Grid rows through the cursor or last painted cell, including scrollback.
export function usedRows(b: Terminal): number {
  let n = b.rows.length;
  while (n > b.cursor.row + 1) {
    if (b.rows[n - 1]?.runs.some((r) => r.bg != null || r.inverse || r.underline || /[^ ]/.test(r.text))) break;
    n--;
  }
  return (b.history?.length ?? 0) + n;
}

const HISTORY = 2000;
const MOST = 500;
const NAMED = ["enter", "tab", "esc", "backspace", "delete", "insert", "up", "down", "left", "right", "home", "end", "page-up", "page-down"];

const sized = (n: number): boolean => Number.isInteger(n) && n >= 1 && n <= MOST;
const off = (c: TermCursor, cols: number, rows: number): boolean => !(c.row >= 0 && c.row < rows && c.col >= 0 && c.col < cols);

/// Whether a JSON block is a terminal the rules can read.
export const isTerminal = (b: Record<string, unknown>): b is Record<string, unknown> & Terminal =>
  b["type"] === "terminal" && typeof b["cols"] === "number" && Array.isArray(b["rows"]) && typeof b["cursor"] === "object";

function fits(t: Terminal, p: PaintOp): boolean {
  const held = t.history?.length ?? 0;
  const drop = p.drop ?? 0;
  if (drop < 0 || drop > held || held - drop + (p.scrolled?.length ?? 0) > HISTORY) return false;
  if (p.size && !(sized(p.size.cols) && sized(p.size.rows))) return false;
  const [cols, rows] = p.size ? [p.size.cols, p.size.rows] : [t.cols, t.rows.length];
  return !(p.rows ?? []).some((r) => !(r.at >= 0 && r.at < rows)) && !off(p.cursor ?? t.cursor, cols, rows);
}

/// Applies a `paint` in place as the crate's `Terminal::paint` does; false, and unchanged, when it does not fit.
export function paint(t: Terminal, p: PaintOp): boolean {
  if (!fits(t, p)) return false;
  const drop = p.drop ?? 0;
  const scrolled = p.scrolled ?? [];
  if (drop > 0 || scrolled.length > 0) {
    const h = t.history ?? [];
    h.splice(0, drop);
    h.push(...structuredClone(scrolled));
    t.history = h;
  }
  if (p.size) {
    t.cols = p.size.cols;
    t.rows = Array.from({ length: p.size.rows }, () => ({ runs: [] }));
  }
  for (const r of p.rows ?? []) t.rows[r.at] = { runs: structuredClone(r.runs) };
  if (p.cursor) t.cursor = structuredClone(p.cursor);
  return true;
}

const line = (r: TermRow | undefined): string => (r?.runs ?? []).map((x) => x.text).join("").replace(/ +$/, "");

/// What a client with no terminal view draws, as the crate's `Terminal::fallback`: the title, and the cursor's row or the last row with text.
export function fallback(t: Terminal): Fallback {
  const sub = line(t.rows[t.cursor.row]) || [...t.rows].reverse().map(line).find((s) => s !== "");
  return sub ? { title: t.title, subtitle: sub } : { title: t.title };
}

/// The colour to paint, as the crate's `TermColour::shade`: a scheme token's name for 0 to 15, else `#rrggbb`.
export function colour(c: TermColour): string {
  if (typeof c === "number") return termColours[c] ?? "--fg";
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

const column = (r: TermRun): number => r.cells ?? [...r.text].length;

/// The size a box holds in cells, as the crate's `Terminal::fit`.
export function fit(width: number, height: number, cellW: number, cellH: number): TermSize {
  const count = (span: number, cell: number) => Math.min(MOST, Math.max(1, cell > 0 ? Math.floor(span / cell) || 0 : 0));
  return { cols: count(width, cellW), rows: count(height, cellH) };
}

const isNamed = (k: string): boolean => NAMED.includes(k) || /^f([1-9]|1[0-2])$/.test(k);

/// The event a key press is, as the crate's `TermEvent::typed`; undefined for the host's own.
export function typed(p: Press): TermEvent | undefined {
  const key = (k: string): TermEvent => ({ on: "key", key: k, ...(p.ctrl ? { ctrl: true } : {}), ...(p.alt ? { alt: true } : {}), ...(p.shift ? { shift: true } : {}) });
  if (p.meta || p.key === "") return undefined;
  if (isNamed(p.key)) return key(p.key);
  if ([...p.key].length !== 1) return undefined;
  if (p.ctrl || (p.alt && !p.apple)) return key(p.key.toLowerCase());
  return { on: "text", text: p.key };
}

/// The events with neighbours joined, as the crate's `TermEvent::batch`.
export function batch(events: TermEvent[]): TermEvent[] {
  const out: TermEvent[] = [];
  for (const e of events) {
    const last = out[out.length - 1];
    if (last?.on === "text" && e.on === "text") out[out.length - 1] = { on: "text", text: last.text + e.text };
    else if (last?.on === "resize" && e.on === "resize") out[out.length - 1] = e;
    else out.push(e);
  }
  return out;
}

/// What a copy holds, as the crate's `Terminal::copied`.
export function copied(rows: TermRow[], from: TermAt, to: TermAt): string {
  const before = from.row < to.row || (from.row === to.row && from.col <= to.col);
  const [a, b] = before ? [from, to] : [to, from];
  const out: string[] = [];
  for (let i = a.row; i <= b.row && i < rows.length; i++) {
    const [lo, hi] = [i === a.row ? a.col : 0, i === b.row ? b.col : Infinity];
    let [line, at] = ["", 0];
    for (const run of rows[i]?.runs ?? []) {
      const chars = [...run.text];
      const w = column(run);
      chars.forEach((ch, k) => {
        const col = at + Math.floor((k * w) / Math.max(1, chars.length));
        if (col >= lo && col < hi) line += ch;
      });
      at += w;
    }
    out.push(line.replace(/ +$/, ""));
  }
  return out.join("\n");
}

/// An outbox with nothing held and nothing in flight.
export const outbox = (): TermOutbox => ({ held: [], flying: false, waiting: [] });

/// Steps the outbox by one input; the events of the action to send now, if one goes out.
export function post(box: TermOutbox, input: TermOutboxIn): TermEvent[] | undefined {
  if ("event" in input) {
    (box.flying ? box.waiting : box.held).push(input.event);
    return undefined;
  }
  if ("frame" in input) {
    if (box.flying || box.held.length === 0) return undefined;
    box.flying = true;
    return batch(box.held.splice(0));
  }
  if (input.answer === "failed" || box.waiting.length === 0) {
    box.waiting = [];
    box.flying = false;
    return undefined;
  }
  return batch(box.waiting.splice(0));
}

const KEYS: Record<string, string> = {
  Enter: "enter",
  Tab: "tab",
  Escape: "esc",
  Backspace: "backspace",
  Delete: "delete",
  Insert: "insert",
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  Home: "home",
  End: "end",
  PageUp: "page-up",
  PageDown: "page-down",
};

/// How long a view waits for its box to stop changing size before it sends a resize.
export const SETTLE_MS = 300;

/// A DOM key press as a terminal view reads it; `apple` when Option types characters.
export function pressed(e: { key: string; ctrlKey: boolean; altKey: boolean; shiftKey: boolean; metaKey: boolean }, apple: boolean): Press {
  const key = KEYS[e.key] ?? (/^F([1-9]|1[0-2])$/.test(e.key) ? e.key.toLowerCase() : e.key);
  return { key, ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, meta: e.metaKey, apple };
}

const shade = (c: TermColour | null | undefined, none: string): string => {
  if (c == null) return none;
  const v = colour(c);
  return v.startsWith("--") ? `var(${v})` : v;
};

/// A run's inline style: its colours, swapped when inverse, and its cell width when it has one.
export function pen(r: TermRun): Record<string, string> {
  const [fg, bg] = [shade(r.fg, "var(--fg)"), shade(r.bg, "")];
  const [color, background] = r.inverse ? [bg || "var(--bg)", fg] : [r.fg == null ? "" : fg, bg];
  return Object.fromEntries(Object.entries({ color, background, "--w": r.cells == null ? "" : String(r.cells) }).filter(([, v]) => v));
}

/// A run's classes: bold, italic, underline and a fixed cell width.
export const face = (r: TermRun): string => [r.bold && "txb", r.italic && "txi", r.underline && "txu", r.cells != null && "txw"].filter(Boolean).join(" ");
