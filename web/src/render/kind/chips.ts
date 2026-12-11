import type { Act, Choice } from "../../gen/types.ts";
import { haptic, offable, sends, urlOf } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { svgIcon } from "../icon.ts";

export function chips(b: Choice, c: Ctx): HTMLElement {
  const s = el("div", "chips");
  const name = b.name ?? "choice";
  const sel = b.selected == null ? [] : Array.isArray(b.selected) ? b.selected : [b.selected];
  for (const o of b.options) {
    const x = btn(o.label, [sel.includes(o.value) ? "on as-tint" : "", o.tone ?? ""].join(" ").trim(), undefined, b.action);
    x.firstElementChild?.classList.add("as-chip-label");
    x.setAttribute("aria-pressed", String(sel.includes(o.value)));
    x.onclick = () => {
      const next = o.value === "all" ? [o.value] : sel.includes(o.value) ? sel.filter((v) => v !== o.value) : [...sel.filter((v) => v !== "all"), o.value];
      if (b.action) c.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [name]: b.multi ? next : o.value } }, x);
    };
    s.append(o.acts?.length ? h("span", "tab", x, ...o.acts.map((a) => act(a, b, c))) : x);
  }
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
  m.onclick = () => (a.tap ? (haptic(a.haptic), c.tap(a.tap)) : c.act({ action: a.action, block: b.id, values: a.values ?? {}, confirm: a.confirm, haptic: a.haptic }, m));
  return offable(m, a);
}
