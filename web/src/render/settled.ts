import { settledGlyph } from "../core/settled.ts";
import { toneVar } from "../core/text.ts";
import type { Settled } from "../gen/types.ts";
import type { Ctx } from "./ctx.ts";
import { h } from "./dom.ts";


/// The block `e` folded to its settled line `s`: mark, text and, under `reopen`, a disclosure holding what `e` drew; `e` as it is with no `s`.
export function settled(e: HTMLElement, s: Settled | null | undefined, c: Ctx, id: unknown): HTMLElement {
  if (!s) return e;
  const mark = h("i", "stm", settledGlyph(s.tone));
  mark.setAttribute("aria-hidden", "true");
  if (s.tone) mark.dataset["tone"] = s.tone;
  const tv = toneVar(s.tone);
  if (tv) mark.style.setProperty("--tc", tv);
  const line = [mark, h("span", "stt", s.text)];
  if (s.reopen == null) {
    e.replaceChildren(h("div", "stl", ...line));
    return e;
  }
  const key = `settled:${String(id)}`;
  const d = h("details", "stx", h("summary", "stl", ...line, h("span", "sto", s.reopen)), h("div", "stb", ...e.childNodes));
  d.open = c.open.has(key);
  d.addEventListener("toggle", () => (d.open ? c.open.add(key) : c.open.delete(key)));
  e.replaceChildren(d);
  return e;
}
