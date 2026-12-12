import { counted, handles, laid } from "../board.ts";
import type { Gesture, Section } from "../gen/types.ts";
import { kids } from "./block.ts";
import type { Ctx } from "./ctx.ts";
import { el, h } from "./dom.ts";

/// A section with `move` as a board: its lanes side by side, each with its header, its count and its cards; a card's handle drags it to another lane, and its keys and named actions step it there.
export function board(b: Section, g: Gesture, s: HTMLElement, c: Ctx): HTMLElement {
  const row = el("div", "lanes");
  for (const l of laid(b, c)) {
    const n = h("span", "ln", String(l.cards.length));
    n.setAttribute("aria-label", counted(l.cards.length));
    const body = h("div", "lc", ...(l.cards.length ? kids(l.cards, c) : [h("p", "empty", l.empty)]));
    if (l.list) Object.assign(body.dataset, { block: "list", id: l.list });
    if (l.list) body.setAttribute("role", "group");
    if (l.list) body.setAttribute("aria-label", l.list);
    const lane = h("div", "lane", h("h4", "lh", h("span", "", l.header), n), body);
    Object.assign(lane.dataset, { lane: l.id, block: "section", id: l.id });
    lane.setAttribute("role", "region");
    lane.setAttribute("aria-label", l.header);
    row.append(lane);
  }
  s.append(row);
  handles(row, b, g, c);
  return s;
}
