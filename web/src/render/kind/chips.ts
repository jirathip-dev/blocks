import { toneVar, word as said } from "../../core/text.ts";
import type { Act, Choice, Muted } from "../../gen/types.ts";
import { scrollFade } from "../../fade.ts";
import { fill, roam } from "../../prompt.ts";
import { imageUrl } from "../../core/check.ts";
import { fire, offable, sends, urlOf } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { iconMark, svgIcon } from "../icon.ts";

export function chips(b: Choice, c: Ctx): HTMLElement {
  const s = el("div", b.across ? "chips across" : "chips");
  const name = b.name ?? "choice";
  const sel = b.selected == null ? [] : Array.isArray(b.selected) ? b.selected : [b.selected];
  const all: HTMLElement[] = [];
  for (const o of b.options) {
    const mark = o.image && imageUrl(o.image) ? Object.assign(el("img", "chip-icon"), { src: o.image, alt: "" }) : iconMark(o.icon, "chip-icon");
    if (o.muted) {
      const m = muted(o.label, o.muted, c);
      if (mark) m.prepend(mark);
      s.append(m);
      continue;
    }
    const tv = toneVar(o.tone, "var(--l)");
    const x = btn(o.label, [sel.includes(o.value) ? "on as-tint" : "", o.tone ?? "", tv ? "toned" : ""].filter(Boolean).join(" "), undefined, b.action, "as-chip-label");
    if (mark) x.prepend(mark);
    if (tv) x.style.setProperty("--t", tv);
    x.setAttribute("aria-pressed", String(sel.includes(o.value)));
    x.onclick = () => {
      const next = o.value === "all" ? [o.value] : sel.includes(o.value) ? sel.filter((v) => v !== o.value) : [...sel.filter((v) => v !== "all"), o.value];
      if (b.action) c.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [name]: b.multi ? next : o.value } }, x);
      else press(x, all, b.multi === true);
    };
    all.push(x);
    s.append(o.acts?.length ? h("span", "tab", x, ...o.acts.map((a) => act(a, b, c))) : x);
  }
  if (b.across) scrollFade(s, "x");
  return b.question ? h("div", "chips-q", h("span", "chips-ql", b.question), s) : s;
}

function muted(label: string, m: Muted, c: Ctx): HTMLElement {
  const x = btn(label, "muted", urlOf(m.tap), sends(m.tap), "as-chip-label");
  x.setAttribute("aria-label", said(c.locale?.lang, "unavailable", { label }));
  const tap = m.tap;
  if (tap && !urlOf(tap)) x.onclick = () => c.tap(tap);
  return x;
}

/// Picks chip `x` of a choice with no action in the page: it alone, or toggled among `all` when `multi`.
export function press(x: HTMLElement, all: readonly HTMLElement[], multi: boolean) {
  const was = (o: HTMLElement) => o.getAttribute("aria-pressed") === "true";
  for (const o of all) {
    const on = o === x ? !multi || !was(o) : multi && was(o);
    o.setAttribute("aria-pressed", String(on));
    o.classList.toggle("on", on);
    o.classList.toggle("as-tint", on);
  }
}

const word = /^[\w-]+$/;

function act(a: Act, b: Choice, c: Ctx): HTMLElement {
  const glyph = a.icon && !word.test(a.icon) ? a.icon : undefined;
  const m = btn(glyph ?? a.label, "ia", urlOf(a.tap), sends(a.tap, a.action));
  const svg = svgIcon(a.icon);
  if (svg) m.replaceChildren(svg);
  Object.assign(m, { title: a.label });
  m.setAttribute("aria-label", a.label);
  m.onclick = () => fire(a, m, c, b.id);
  return offable(m, a);
}

/// A choice's `style: follow_up`: one pill per suggested prompt that sends it, or with `mode: fill` puts it in the composer.
export function followUp(b: Choice, c: Ctx): HTMLElement {
  const s = el("div", b.across ? "fup across" : "fup");
  const fills = b.mode === "fill";
  for (const o of b.options) {
    const tv = toneVar(o.tone);
    const x = btn(o.label, o.tone ? `${o.tone} toned` : "", undefined, fills ? undefined : b.action, "as-chip-label");
    if (tv) x.style.setProperty("--t", tv);
    const mark = iconMark(o.icon, "fup-i");
    if (mark) x.prepend(mark);
    x.onclick = () => {
      if (fills && fill(x, o.value)) return;
      if (b.action) c.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [b.name ?? "choice"]: o.value } }, x);
    };
    s.append(x);
  }
  s.onkeydown = (e) => roam(e, s);
  if (b.across) scrollFade(s, "x");
  return s;
}
