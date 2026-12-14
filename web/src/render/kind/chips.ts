import { toneVar } from "../../core/text.ts";
import type { Act, Choice } from "../../gen/types.ts";
import { scrollFade } from "../../fade.ts";
import { fire, offable, sends, urlOf } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { svgIcon } from "../icon.ts";

export function chips(b: Choice, c: Ctx): HTMLElement {
  const s = el("div", b.across ? "chips across" : "chips");
  const name = b.name ?? "choice";
  const sel = b.selected == null ? [] : Array.isArray(b.selected) ? b.selected : [b.selected];
  for (const o of b.options) {
    const tv = toneVar(o.tone, "var(--l)");
    const x = btn(o.label, [sel.includes(o.value) ? "on as-tint" : "", o.tone ?? "", tv ? "toned" : ""].filter(Boolean).join(" "), undefined, b.action, "as-chip-label");
    if (tv) x.style.setProperty("--t", tv);
    x.setAttribute("aria-pressed", String(sel.includes(o.value)));
    x.onclick = () => {
      const next = o.value === "all" ? [o.value] : sel.includes(o.value) ? sel.filter((v) => v !== o.value) : [...sel.filter((v) => v !== "all"), o.value];
      if (b.action) c.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [name]: b.multi ? next : o.value } }, x);
    };
    s.append(o.acts?.length ? h("span", "tab", x, ...o.acts.map((a) => act(a, b, c))) : x);
  }
  if (b.across) scrollFade(s, "x");
  return s;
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
