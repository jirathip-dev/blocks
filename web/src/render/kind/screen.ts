import { columns } from "../../core/tree.ts";
import type { Screen } from "../../gen/types.ts";
import { offable, sends, urlOf } from "../act.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el } from "../dom.ts";
import { menu } from "../menu.ts";

export function screen(b: Screen, c: Ctx): HTMLElement {
  const s = el("div", "scr");
  s.dataset["id"] = String(b.id);
  const title = el("span", "tw b-screen__title as-screen-label");
  title.append(c.theme.word(`tab-${b.id}`, b.title ?? ""));
  const head = el("p", "tabh");
  head.append(title);
  for (const a of b.actions ?? []) {
    if (a.menu) {
      head.append(...menu(a.label, a.label, a.menu, "b-screen__actions", c));
      continue;
    }
    const x = btn(a.label, "b-screen__actions", urlOf(a.tap), sends(a.tap, a.action));
    x.onclick = () => (a.tap ? c.tap(a.tap) : c.act({ action: a.action, values: a.values, confirm: a.confirm }, x));
    head.append(offable(x, a));
  }
  const split = columns(b);
  if (split) {
    const [mains, side] = split;
    const main = el("div", "scr-main");
    main.dataset["kids"] = "";
    main.append(...kids(mains, c));
    const col = el("aside", "scr-side");
    col.setAttribute("aria-label", side.map((x) => String(x["header"] ?? "")).join(", "));
    col.append(...kids(side, c));
    const cols = el("div", "scr-cols");
    cols.append(main, col);
    s.classList.add("split");
    s.append(head, cols);
    return s;
  }
  s.append(head, ...kids(b.blocks, c));
  if (b.focus) {
    const m = el("div", "msgs");
    m.append(...Array.from(s.children).filter((e) => !e.matches(".row.sticky, .cmp")));
    s.insertBefore(m, s.querySelector(":scope > .cmp"));
  }
  return s;
}
