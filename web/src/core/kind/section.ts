import type { Block, Card as CardBlock, List, Section } from "../../gen/types.ts";
import type { Nudge, Rules } from "../gesture.ts";

const STEP = 16;
const BIG = 64;
const STEPS: [string, Nudge][] = [
  ["Wider", { dir: "right" }],
  ["Narrower", { dir: "left" }],
];

const fit = (b: Section, w: number) => {
  const lo = b.column?.min ?? 0;
  const hi = Math.max(b.column?.max ?? Number.MAX_SAFE_INTEGER, lo);
  return Math.round(Math.min(Math.max(w, lo), hi));
};

/// A column's width rules, as the crate's `impl Rules for Section`: a grab is its own id, a reach the px its edge moved outward.
export const section: Rules<Section, string, number, number> = {
  word: (b, g) => (b.stretch != null && b.column?.width != null && b.id === g ? "stretch" : null),
  start: (b, g) => (section.word(b, g) ? (b.column?.width ?? null) : null),
  candidate: (b, g, r) => {
    const w = section.start(b, g);
    return w === null ? null : fit(b, w + r);
  },
  nudge: (b, g, from, by) => {
    if (!section.word(b, g) || by.dir === "up" || by.dir === "down") return null;
    const to = fit(b, from + (by.dir === "right" ? 1 : -1) * (by.big ? BIG : STEP));
    return to === from ? null : to;
  },
  steps: (b, g) => {
    const s = section.start(b, g);
    return s === null ? [] : STEPS.filter(([, n]) => section.nudge(b, g, s, n) !== null);
  },
  says: (b, g, c) => `${b.header ?? g}, ${c} px`,
};

const STAGES: [string, Nudge][] = [
  ["Move to previous stage", { dir: "left" }],
  ["Move to next stage", { dir: "right" }],
  ["Move to first stage", { dir: "left", big: true }],
  ["Move to last stage", { dir: "right", big: true }],
];

type Lane = Section & { id: string };
type Card = { id: string; title: string | null | undefined };

const isSection = (k: Block): k is { type: "section" } & Section => k.type === "section" && "blocks" in k && Array.isArray(k.blocks);
const isList = (k: Block): k is { type: "list" } & List => k.type === "list" && "rows" in k && Array.isArray(k.rows);
const isCard = (k: Block): k is { type: "card" } & CardBlock => k.type === "card";

/// A lane's card blocks, as the crate's `Section::cards`: its own card blocks and its lists' card rows, in order, each with an id.
export const cardBlocks = (l: Section): ({ type: "card" } & CardBlock)[] => l.blocks.flatMap((k) => (isList(k) ? k.rows : [k])).filter((k) => isCard(k) && typeof k.id === "string").filter(isCard);

/// A board's lanes, as the crate's `Section::lanes`: its sections that have an id.
export const lanes = (b: Section): Lane[] => b.blocks.filter(isSection).flatMap((k) => (typeof k.id === "string" ? [{ ...k, id: k.id }] : []));

/// A lane's cards, as the crate's `Section::cards`.
export const cards = (l: Section): Card[] => cardBlocks(l).map((k) => ({ id: String(k.id), title: k.title }));

/// The empty line a lane shows with no cards: its first list's, else "No cards".
export const laneEmpty = (l: Section): string => {
  const e = l.blocks.filter(isList).find((k) => k.empty)?.empty;
  if (!e) return "No cards";
  return typeof e === "string" ? e : e.title;
};

/// The CSS class list for a section container.
export function secClass(b: Section): string {
  let base = "sec";
  if (b.move) base = "sec board";
  else if (b.columns) base = "sec cl";
  return b.frame === "inset" ? `${base} inset` : base;
}

/// What a board's `move` sends, as the crate's `CardMove`.
export type CardMove = { card: string; lane: string };

const laneOf = (b: Section, g: string) => lanes(b).findIndex((l) => cards(l).some((k) => k.id === g));
const to = (b: Section, g: string, at: number): CardMove | null => {
  const l = lanes(b)[at];
  return l ? { card: g, lane: l.id } : null;
};

/// A board's move rules, as the crate's `impl Rules for Board`: a grab is a card id, a reach a number of lanes.
export const board: Rules<Section, string, number, CardMove> = {
  word: (b, g) => (b.move != null && laneOf(b, g) >= 0 ? "move" : null),
  start: (b, g) => (board.word(b, g) ? to(b, g, laneOf(b, g)) : null),
  candidate: (b, g, r) => (board.word(b, g) ? to(b, g, Math.min(Math.max(laneOf(b, g) + r, 0), lanes(b).length - 1)) : null),
  nudge: (b, g, from, by) => {
    const at = lanes(b).findIndex((l) => l.id === from.lane);
    const last = lanes(b).length - 1;
    if (!board.word(b, g) || at < 0 || by.dir === "up" || by.dir === "down") return null;
    if (by.dir === "left") return at === 0 ? null : to(b, g, by.big ? 0 : at - 1);
    return at === last ? null : to(b, g, by.big ? last : at + 1);
  },
  steps: (b, g) => {
    const s = board.start(b, g);
    return s ? STAGES.filter(([, n]) => board.nudge(b, g, s, n) !== null) : [];
  },
  says: (b, g, c) => {
    const all = lanes(b);
    const at = Math.max(all.findIndex((l) => l.id === c.lane), 0);
    const title = all.flatMap(cards).find((k) => k.id === g)?.title ?? g;
    return `${title}, ${all[at]?.header ?? c.lane}, ${at + 1} of ${all.length}`;
  },
};
/// A device's classes: its frame, `first` when it leads stacked columns and `end` when its scroll opens at the last block.
export const deviceClass = (b: Section): string => `dev ${b.frame ?? ""}${b.first ? " first" : ""}${b.anchor === "end" ? " end" : ""}`;

/// A missing or stale selection starts at the first pane. Invalid groups keep the stack.
export function phoneTabs(b: Section) {
  if (!b.id || b.columns !== "tabs" || b.blocks.length < 2) return [];
  const tabs = b.blocks.flatMap((child) => child.type === "section" && typeof child.id === "string" && child.id && typeof child.header === "string" && child.header ? [{ id: child.id, label: child.header }] : []);
  if (tabs.length !== b.blocks.length || new Set(tabs.map((t) => t.id)).size !== tabs.length) return [];
  const current = tabs.find((t) => t.id === b.pane) ?? tabs[0];
  return tabs.map((t) => ({ ...t, selected: t === current }));
}
