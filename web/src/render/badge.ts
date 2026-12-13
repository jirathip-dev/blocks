import type { Chip, Label } from "../gen/types.ts";
import { fill, hueClass } from "../core/chip.ts";
import { toneGlyph, toneVar } from "../core/text.ts";
import { acts, sends, urlOf } from "./act.ts";
import type { Ctx } from "./ctx.ts";
import { el, h, href } from "./dom.ts";
import { peeked } from "./menu.ts";
import { ticked } from "./text.ts";

const marked = <E extends HTMLElement>(e: E, l: Label): E => {
  const tv = toneVar(l.tone);
  if (tv) e.style.setProperty("--tc", tv);
  const g = l.glyph || toneGlyph.get(l.tone ?? "");
  e.append(ticked(l.text));
  if (g) {
    const mark = h("i", "tgg", g);
    mark.setAttribute("aria-hidden", "true");
    e.prepend(mark);
  }
  return e;
};

/// A plain badge span without popover button wrapping, for use inside an interactive button.
export function tag(cls: string, l: Label): HTMLElement {
  const all = ["tag", cls, l.tone ?? "", l.mono ? "mono" : ""].filter(Boolean).join(" ");
  return marked(h("span", all), l);
}

/// A row's or card's badge: its glyph (explicit or its tone's), hidden from a screen reader, then its text; with a preview, a button that opens it anchored beside it.
export function badge(cls: string, l: Label): HTMLElement | DocumentFragment {
  const all = ["tag", cls, l.tone ?? "", l.mono ? "mono" : ""].filter(Boolean).join(" ");
  return peeked(all, l, marked) ?? marked(h("span", all), l);
}

function chip(cls: string, b: Chip, c: Ctx): HTMLElement | DocumentFragment {
  const f = fill(b.color);
  const hued = [cls, hueClass(f)].filter(Boolean).join(" ");
  const tap = b.tap;
  let out: HTMLElement | DocumentFragment;
  if (tap) {
    const url = urlOf(tap);
    const all = ["tag", hued, b.tone ?? "", b.mono ? "mono" : "", "tgp"].filter(Boolean).join(" ");
    const x = url ? href(el("a", all), url) : acts(Object.assign(el("button", all), { type: "button" }), sends(tap));
    if (!url) x.onclick = () => c.tap(tap);
    out = marked(x, b);
  } else out = badge(hued, b);
  const e = out instanceof HTMLElement ? out : out.firstElementChild;
  if (!(e instanceof HTMLElement)) return out;
  if (f) e.style.setProperty("--hue", f.hue);
  if (e.tagName === "BUTTON" || e.tagName === "A") e.addEventListener("click", (ev) => ev.stopPropagation());
  return out;
}

/// A wrapping line of chips in `tag`: each a badge filled with its valid `color`, its text kept readable, and a button or link of its own when it has a `tap`.
export function chips(tag: "div" | "span", wrap: string, cls: string, items: Chip[] | null | undefined, c: Ctx): HTMLElement[] {
  const all = items ?? [];
  return all.length ? [h(tag, wrap, ...all.map((b) => chip(cls, b, c)))] : [];
}
