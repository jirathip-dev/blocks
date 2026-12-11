import { columns } from "../../core/tree.ts";
import type { Act, Screen } from "../../gen/types.ts";
import { haptic, offable, sends, urlOf } from "../act.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h, labelled } from "../dom.ts";
import { menu } from "../menu.ts";
import { ticked } from "../text.ts";

export function screen(b: Screen, c: Ctx): HTMLElement {
  const s = el("div", "scr");
  s.dataset["id"] = String(b.id);
  if (b.narrow) s.classList.add("narrow");
  const title = el("span", "tw b-screen__title as-screen-label");
  title.append(c.theme.word(`tab-${b.id}`, b.title ?? ""));
  const head = el("p", "tabh");
  const button = (a: Act, cls: string) => {
    const x = btn(a.label, cls, urlOf(a.tap), sends(a.tap, a.action));
    x.onclick = () => (a.tap ? (haptic(a.haptic), c.tap(a.tap)) : c.act({ action: a.action, values: a.values, confirm: a.confirm, haptic: a.haptic }, x));
    return offable(x, a);
  };
  if (b.back) head.append(button({ label: `‹ ${b.back}`, action: "back" }, "b-back"));
  if (b.mark) head.append(h("span", "sbm", b.mark));
  for (const t of b.trail ?? []) {
    const sl = h("span", "sbs", "/");
    sl.setAttribute("aria-hidden", "true");
    head.append(h("span", "sbc", t), sl);
  }
  head.append(title);
  if (b.aside) head.append(h("span", "sba", b.aside));
  for (const a of b.actions ?? []) head.append(...(a.menu ? menu(a.label, a.label, a.menu, "b-screen__actions", c, { part: "as-button-label" }) : [labelled(button(a, "b-screen__actions"))]));
  if (b.status) head.append(h("span", `sbl ${b.status.tone ?? ""}`.trim(), el("i", "sbd"), ticked(b.status.text)));
  const bar = b.title || b.back || b.actions?.length ? [head] : [];
  const split = columns(b);
  if (split) {
    const [rails, mains, side] = split;
    const main = el("div", "scr-main");
    main.dataset["kids"] = "";
    main.append(...kids(mains, c));
    const col = el("aside", "scr-side");
    col.setAttribute("aria-label", side.map((x) => String(x["header"] ?? "")).join(", "));
    col.append(...kids(side, c));
    const cols = el("div", "scr-cols");
    cols.append(main, col);
    s.classList.add("split");
    s.append(...bar, ...kids(rails, c), cols);
    return s;
  }
  s.append(...bar, ...kids(b.blocks, c));
  if (b.focus) {
    const m = el("div", "msgs");
    m.append(...Array.from(s.children).filter((e) => !e.matches(".row.sticky, .cmp")));
    s.insertBefore(m, s.querySelector(":scope > .cmp"));
  }
  return s;
}
