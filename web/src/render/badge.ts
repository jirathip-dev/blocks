import type { Label } from "../gen/types.ts";
import { toneGlyph } from "../core/text.ts";
import { h } from "./dom.ts";
import { peeked } from "./menu.ts";
import { ticked } from "./text.ts";

const marked = <E extends HTMLElement>(e: E, l: Label): E => {
  const g = l.glyph || toneGlyph.get(l.tone ?? "");
  e.append(ticked(l.text));
  if (g) {
    const mark = h("i", "tgg", g);
    mark.setAttribute("aria-hidden", "true");
    e.prepend(mark);
  }
  return e;
};

/// A row's or card's badge: its glyph (explicit or its tone's), hidden from a screen reader, then its text; with a preview, a button that opens it anchored beside it.
export function badge(cls: string, l: Label): HTMLElement | DocumentFragment {
  const all = ["tag", cls, l.tone ?? "", l.mono ? "mono" : ""].filter(Boolean).join(" ");
  return peeked(all, l, marked) ?? marked(h("span", all), l);
}
