import type { Block, Modal } from "../../gen/types.ts";
import { rec, type State, view } from "../eval.ts";
import type { Nudge, Rules } from "../gesture.ts";

/// Where a modal is: its offset from the viewport's centre and its size.
export type Place = { x: number; y: number; w: number; h: number };
/// The part grabbed: the header moves it, a tool window's corner or right edge resizes it, the phone handle swipes it away, a full modal's end column edge resizes that column (its width the place's `w`).
export type ModalGrab = "head" | "corner" | "edge" | "handle" | "column";
/// What a modal's rules read: the block, its place now and the viewport.
export type Framed = { b: Modal; at: Place; vw: number; vh: number };
/// How far the pointer went since the press.
export type ModalReach = { dx: number; dy: number };

const MIN = { w: 280, h: 200, margin: 16 };
/// A tool window's size until it is resized, when its `size` says nothing.
export const TOOL = { w: 360, h: 440 };
const STEP = 16;
const COLUMN = 200;
const BIG = 64;

/// A modal's variant as drawn.
export type Variant = "dialog" | "alert" | "tool" | "side" | "full";
type Scale = "standard" | "wide" | "full";
const VARIANTS: Variant[] = ["dialog", "alert", "tool", "side", "full"];
const SCALES: Scale[] = ["standard", "wide", "full"];
const CLS: Record<Variant, string> = { dialog: "dlg", alert: "alert", tool: "tool", side: "side", full: "fill" };

const scale = (b: Modal): Scale => (typeof b.size === "string" ? SCALES.find((s) => s === b.size) : undefined) ?? "standard";
/// Explicit opening bounds when `size` is an object; null when unset or a named size.
export const bounds = (b: Modal) => (b.size && typeof b.size === "object" ? b.size : null);
/// The modal's variant: a dialog unless it says one this client draws, so an older client draws a new one as a dialog; a dialog with `size: "full"` draws as `full`.
export const variant = (b: Modal): Variant => {
  const v = VARIANTS.find((v) => v === b.variant) ?? "dialog";
  return v === "dialog" && scale(b) === "full" ? "full" : v;
};
const wide = (b: Modal) => variant(b) === "dialog" && scale(b) === "wide";
/// The classes a modal's box wears: its variant's, `wide` for a wide dialog, and `sheet` for a side drawer drawn as a phone sheet.
export const boxed = (b: Modal) => `md ${CLS[variant(b)]}${wide(b) ? " wide" : ""}${sheeted(b) ? " sheet" : ""}`;
/// Whether it floats over the screen as a box: a standard dialog or a tool window, a bottom sheet on a phone.
export const floats = (b: Modal) => (variant(b) === "dialog" && !wide(b)) || variant(b) === "tool";
/// Whether its header moves it: a tool window, or a dialog that opts in with `drag`.
export const moves = (b: Modal) => variant(b) === "tool" || (variant(b) === "dialog" && b.drag === true);
const sheeted = (b: Modal) => variant(b) === "side" && b.phone === "sheet";
/// Whether a phone handle swipes it away: a floating modal, or a side drawer drawn as a phone sheet.
export const swipes = (b: Modal) => floats(b) || sheeted(b);

/// Whether its done is off: `done.off`, or a field check failing under `s` in a form inside it.
export const doneOff = (b: unknown, s: State): boolean => rec(b) && ((rec(b["done"]) && b["done"]["off"] === true) || Object.keys(view(b, s).says).length > 0);

/// Its edge tab's classes, label and flag chip; null when it has no tab.
export const tabOf = (b: Modal) => (b.tab ? { cls: `mdtab ${b.tab.tone ?? ""}`.trim(), label: b.tab.label, flag: b.tab.flag ?? null, tone: b.tab.tone ?? null } : null);

const aside = (x: Block) => x.type === "section" && x.side === true;
/// Its blocks as columns: the `side` sections before the first other block, the other blocks, the later `side` sections; null with no side section or nothing else.
export function split(b: Modal): [Block[], Block[], Block[]] | null {
  if (variant(b) === "alert") return null;
  const n = b.blocks.findIndex((x) => !aside(x));
  if (n < 0) return null;
  const rest = b.blocks.slice(n);
  const [start, end] = [b.blocks.slice(0, n), rest.filter(aside)];
  return start.length || end.length ? [start, rest.filter((x) => !aside(x)), end] : null;
}

const fit = (v: number, lo: number, hi: number) => Math.round(Math.min(Math.max(v, lo), Math.max(lo, hi)));

/// The place kept inside the viewport with the margin: a size no bigger than it, an offset that keeps every edge on screen.
export function clamp(p: Place, vw: number, vh: number): Place {
  const w = Math.min(p.w, vw - 2 * MIN.margin);
  const h = Math.min(p.h, vh - 2 * MIN.margin);
  const mx = Math.max(0, (vw - w) / 2 - MIN.margin);
  const my = Math.max(0, (vh - h) / 2 - MIN.margin);
  return { x: fit(p.x, -mx, mx), y: fit(p.y, -my, my), w: Math.round(w), h: Math.round(h) };
}

/// A tool window's place before the person moves or resizes it: its `size` (`tall` the viewport's height) at its `at` edge, else 360 × 440 in the centre.
export function opening(b: Modal, vw: number, vh: number): Place {
  const s = bounds(b);
  const p = clamp({ x: 0, y: 0, w: s?.w ?? TOOL.w, h: s?.tall ? vh : (s?.h ?? TOOL.h) }, vw, vh);
  const edge = Math.max(0, Math.round((vw - p.w) / 2 - MIN.margin));
  if (s?.at === "start") return { ...p, x: -edge };
  return { ...p, x: s?.at === "end" ? edge : 0 };
}

const sized = (f: Framed, dw: number, dh: number): Place => {
  const w = fit(f.at.w + dw, MIN.w, f.vw - 2 * MIN.margin);
  const h = fit(f.at.h + dh, MIN.h, f.vh - 2 * MIN.margin);
  return clamp({ x: f.at.x + (w - f.at.w) / 2, y: f.at.y + (h - f.at.h) / 2, w, h }, f.vw, f.vh);
};

const widened = (f: Framed, dw: number): Place => ({ ...f.at, w: fit(f.at.w + dw, COLUMN, f.vw / 2) });

/// How far down a swipe on the handle must go to close the sheet: a third of its height, at most 120 px.
export const gone = (f: Framed) => Math.min(f.at.h / 3, 120);

const MOVES: [string, Nudge][] = [
  ["move left", { dir: "left" }],
  ["move right", { dir: "right" }],
  ["move up", { dir: "up" }],
  ["move down", { dir: "down" }],
];
const WIDTHS: [string, Nudge][] = [
  ["wider", { dir: "left" }],
  ["narrower", { dir: "right" }],
];
const SIZES: [string, Nudge][] = [
  ["narrower", { dir: "left" }],
  ["wider", { dir: "right" }],
  ["shorter", { dir: "up" }],
  ["taller", { dir: "down" }],
];

const BY: Record<Nudge["dir"], [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
const toward = (n: Nudge) => {
  const d = n.big ? BIG : STEP;
  const [x, y] = BY[n.dir];
  return { dx: x * d, dy: y * d };
};

const said = (d: number, less: string, more: string) => {
  if (d === 0) return "";
  return d < 0 ? less : more;
};

/// A modal's gesture rules over `gesture::step`: a header drag is `move`, a tool window's corner or edge is `stretch`, the phone handle is `remove`.
export const modal: Rules<Framed, ModalGrab, ModalReach, Place> = {
  word: (f, g) => {
    if (g === "head") return moves(f.b) ? "move" : null;
    if (g === "handle") return swipes(f.b) ? "remove" : null;
    if (g === "column") return variant(f.b) === "full" ? "stretch" : null;
    return variant(f.b) === "tool" ? "stretch" : null;
  },
  start: (f, g) => {
    if (!modal.word(f, g)) return null;
    return g === "handle" ? { ...f.at, x: 0, y: 0 } : f.at;
  },
  candidate: (f, g, r) => {
    if (!modal.word(f, g)) return null;
    if (g === "head") return clamp({ ...f.at, x: f.at.x + r.dx, y: f.at.y + r.dy }, f.vw, f.vh);
    if (g === "handle") return { ...f.at, x: 0, y: Math.max(0, Math.round(r.dy)) };
    if (g === "column") return widened(f, -r.dx);
    return sized(f, r.dx, g === "corner" ? r.dy : 0);
  },
  nudge: (f, g, from, by) => {
    if (!modal.word(f, g) || g === "handle") return null;
    const { dx, dy } = toward(by);
    if (g === "column") return dy === 0 ? widened({ ...f, at: from }, -dx) : null;
    if (g === "edge" && dy !== 0) return null;
    return g === "head" ? clamp({ ...from, x: from.x + dx, y: from.y + dy }, f.vw, f.vh) : sized({ ...f, at: from }, dx, dy);
  },
  steps: (f, g) => {
    if (!modal.word(f, g)) return [];
    if (g === "head") return MOVES;
    if (g === "column") return WIDTHS;
    return g === "corner" ? SIZES : [];
  },
  says: (f, g, c) => {
    if (g === "handle") return c.y >= gone(f) ? "closes" : "springs back";
    if (g === "column") return `${c.w} wide`;
    if (g !== "head") return `${c.w} by ${c.h}`;
    const where = [said(c.x - f.at.x, "left", "right"), said(c.y - f.at.y, "up", "down")].filter(Boolean).join(" and ");
    return where ? `moved ${where}` : "in place";
  },
};
