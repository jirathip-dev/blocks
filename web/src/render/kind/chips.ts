import type { Choice } from "../../gen/types.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el } from "../dom.ts";

export function chips(b: Choice, c: Ctx): HTMLElement {
  const s = el("div", "chips");
  const name = b.name ?? "choice";
  const sel = b.selected == null ? [] : Array.isArray(b.selected) ? b.selected : [b.selected];
  for (const o of b.options) {
    const x = btn(o.label, sel.includes(o.value) ? "on as-tint" : "", undefined, b.action);
    x.firstElementChild?.classList.add("as-chip-label");
    x.setAttribute("aria-pressed", String(sel.includes(o.value)));
    x.onclick = () => {
      const next = o.value === "all" ? [o.value] : sel.includes(o.value) ? sel.filter((v) => v !== o.value) : [...sel.filter((v) => v !== "all"), o.value];
      if (b.action) c.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [name]: b.multi ? next : o.value } }, x);
    };
    s.append(x);
  }
  return s;
}
