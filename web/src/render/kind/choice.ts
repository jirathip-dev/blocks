import type { Choice } from "../../gen/types.ts";
import { linkable, sends, urlOf } from "../act.ts";
import { type Ctx, draft, sent } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { settled } from "../settled.ts";
import { ticked } from "../text.ts";
import { chips } from "./chips.ts";

export function choice(b: Choice, c: Ctx): HTMLElement {
  return settled(drawn(b, c), b.settled, c, b.id);
}

function drawn(b: Choice, c: Ctx): HTMLElement {
  const tiled = b.options.some((o) => o.src != null);
  if (b.name && !tiled) return chips(b, c);
  const picked = Array.isArray(b.selected) ? b.selected[0] : b.selected;
  const s = el("div", tiled ? "choice as-surface tiles" : "choice as-surface");
  const opts = [...b.options].sort((x, y) => Number(y.value === b.recommended) - Number(x.value === b.recommended));
  for (const o of opts) {
    const on = o.value === picked;
    const x = btn(`${o.label}${o.value === b.recommended ? " · recommended" : ""}`, on ? "pick on as-tint" : "pick", urlOf(o.tap), sends(o.tap, b.action));
    x.name = "choice";
    if (b.selected != null) x.setAttribute("aria-pressed", String(on));
    if (on) x.firstElementChild?.classList.add("as-picked-label");
    if (tiled) x.prepend(pic(o.src));
    x.onclick = () => (o.tap ? c.tap(o.tap) : b.action && c.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [b.name ?? "choice"]: o.value }, confirm: o.confirm }, x));
    s.append(x);
  }
  const dflt = b.default;
  const other = b.other;
  if (dflt) s.append(h("p", "m", ticked({ until: dflt.until, label: dflt.label })));
  if (other) {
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
    s.append(f);
  }
  return s;
}

const pic = (src: string | null | undefined): HTMLElement => {
  const p = src && linkable(src) ? Object.assign(el("img", "pic"), { src, alt: "", loading: "lazy" }) : el("span", "pic");
  p.setAttribute("aria-hidden", "true");
  return p;
};
