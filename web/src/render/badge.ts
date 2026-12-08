import type { Label } from "../gen/types.ts";
import { toneGlyph } from "../core/text.ts";
import { h } from "./dom.ts";
import { ticked } from "./text.ts";

/// A row's or card's badge: its tone's glyph, hidden from a screen reader, then its text.
export function badge(cls: string, l: Label): HTMLElement {
  const g = toneGlyph.get(l.tone ?? "");
  const e = h("span", `tag ${cls} ${l.tone ?? ""}`, ticked(l.text));
  if (g) {
    const mark = h("i", "tgg", g);
    mark.setAttribute("aria-hidden", "true");
    e.prepend(mark);
  }
  return e;
}
