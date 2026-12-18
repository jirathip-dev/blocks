import { choiceForm } from "../../core/kind/choice.ts";
import { toneVar } from "../../core/text.ts";
import type { Choice } from "../../gen/types.ts";
import { roam } from "../../prompt.ts";
import { linkable, sends, urlOf } from "../act.ts";
import { tag } from "../badge.ts";
import { type Ctx, draft, sent } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { iconMark } from "../icon.ts";
import { settled } from "../settled.ts";
import { ticked } from "../text.ts";
import { chips, followUp } from "./chips.ts";

export function choice(b: Choice, c: Ctx): HTMLElement {
  return settled(drawn(b, c), b.settled, c, b.id);
}

function drawn(b: Choice, c: Ctx): HTMLElement {
  const form = choiceForm(b);
  if (form === "follow_up") return followUp(b, c);
  if (form === "chips") return chips(b, c);
  const tiled = form === "tiles";
  const picked = Array.isArray(b.selected) ? b.selected[0] : b.selected;
  const s = el("div", tiled ? "choice as-surface tiles" : "choice as-surface");
  if (form === "answers" && b.across) s.classList.add("answers-across");
  if (form === "cards") s.append(cards(b, c));
  const opts = form === "cards" ? [] : [...b.options].sort((x, y) => Number(y.value === b.recommended) - Number(x.value === b.recommended));
  for (const o of opts) {
    const on = o.value === picked;
    const x = btn(`${o.label}${o.value === b.recommended ? " · recommended" : ""}`, on ? "pick on as-tint" : "pick", urlOf(o.tap), sends(o.tap, b.action), on ? "as-picked-label" : undefined);
    x.name = "choice";
    if (b.selected != null) x.setAttribute("aria-pressed", String(on));
    if (tiled) x.prepend(pic(o.src));
    x.onclick = () => (o.tap ? c.tap(o.tap) : b.action && c.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [b.name ?? "choice"]: o.value }, confirm: o.confirm }, x));
    s.append(x);
  }
  const dflt = b.default;
  const other = b.other;
  if (dflt) s.append(h("p", "m", ticked({ until: dflt.until, label: dflt.label })));
  if (other) s.append(otherAnswer(b, other, c, form === "answers" && Boolean(b.across) && b.options.length > 0));
  return s;
}

function otherAnswer(b: Choice, other: NonNullable<Choice["other"]>, c: Ctx, folded: boolean): HTMLElement {
  const f = el("form", "other");
  const i = el("input");
  Object.assign(i, { name: "other", placeholder: other.placeholder ?? "other…", autocomplete: "off" });
  draft(i, `draft:${c.screen}:${String(b.id)}:other`, c.store);
  const go = btn("send", "", undefined, b.action);
  go.type = "submit";
  f.append(i, go);
  f.onsubmit = (e) => {
    e.preventDefault();
    if (i.value.trim())
      c.act({ action: b.action, block: b.id, values: { ...b.values, choice: other.for ?? "", other: i.value } }, go).then((ok) => ok && sent(f, c.store));
  };
  if (!folded) return f;
  const more = h("details", "answer-other", h("summary", "", other.placeholder?.trim() || "Other…"), f);
  more.open = Boolean(i.value);
  return more;
}

const pic = (src: string | null | undefined): HTMLElement => {
  const p = src && linkable(src) ? Object.assign(el("img", "pic"), { src, alt: "", loading: "lazy" }) : el("span", "pic");
  p.setAttribute("aria-hidden", "true");
  return p;
};

function cards(b: Choice, c: Ctx): HTMLElement {
  const s = el("div", "oc");
  const key = b.name ?? "choice";
  const sel = [b.selected ?? []].flat();
  for (const o of b.options) {
    const on = sel.includes(o.value);
    const tv = toneVar(o.tone);
    const x = btn(o.label, ["pick oc-card", on ? "on" : "", o.tone ?? "", o.tone ? "toned" : ""].filter(Boolean).join(" "), urlOf(o.tap), sends(o.tap, b.action), on ? "as-picked-label" : "oc-l");
    if (tv) x.style.setProperty("--t", tv);
    if (b.selected != null || b.multi) x.setAttribute("aria-pressed", String(on));
    const mark = iconMark(o.icon, "oc-i");
    if (mark) x.prepend(mark);
    if (o.value === b.recommended) x.append(tag("oc-rec", { text: "Recommended" }));
    if (o.badge) x.append(tag("oc-b", o.badge));
    if (o.subtitle) x.append(h("small", "oc-s", o.subtitle));
    x.onclick = () => {
      if (o.tap) return c.tap(o.tap);
      const next = on ? sel.filter((v) => v !== o.value) : [...sel, o.value];
      if (b.action) c.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [key]: b.multi ? next : o.value }, confirm: o.confirm }, x);
    };
    s.append(x);
  }
  s.onkeydown = (e) => roam(e, s);
  return s;
}
