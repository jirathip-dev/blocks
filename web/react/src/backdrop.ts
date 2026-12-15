import { type RefObject, useLayoutEffect } from "react";
import { backdrop } from "../../src/backdrop.ts";
import { frames, itemAttrs } from "../../src/core/backdrop.ts";
import type { BackdropLayer } from "../../src/gen/types.ts";
import { h } from "./h.ts";

const data = (d: Record<string, string>) => Object.fromEntries(Object.entries(d).map(([k, v]) => [`data-${k}`, v]));

/// The layer a section or hero draws first: each item at rest, a landing one an empty slot the motion loop fills, so React never holds a node the loop moves.
export function layer(b: BackdropLayer | null | undefined) {
  if (!b) return null;
  const items = b.items.map((it, i) => {
    const { vars, data: d } = itemAttrs(it);
    const at = { key: i, style: vars, ...data(d) };
    const all = frames(it.image);
    if (it.land) return h("div", "bd-i", { ...at, "data-slot": "", "data-frames": JSON.stringify(all) });
    return h("div", "bd-i", at, ...all.map(([n, src]) => h("img", "", { key: n, src, alt: "", "aria-hidden": "true", "data-frame": n, hidden: n !== "rest" })));
  });
  return h("div", "bd", { role: "img", "aria-label": b.label }, ...items);
}

/// The holder's classes: `cls`, and `has-bd` while it holds a backdrop.
export const holder = (cls: string, b: BackdropLayer | null | undefined) => (b ? `${cls} has-bd` : cls);

/// Runs the backdrop's motion on the holder `ref` draws while it has one; a holder that draws no layer (shut, a board) leaves it idle.
export function useBackdrop(ref: RefObject<HTMLElement | null>, b: BackdropLayer | null | undefined) {
  useLayoutEffect(() => (ref.current && b ? backdrop(ref.current) : undefined), [ref, b]);
}
