import type { Section } from "../../gen/types.ts";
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
