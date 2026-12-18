import type { Button } from "../../gen/types.ts";
import { fire, sends, urlOf } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { btn, decorate, h, hinted } from "../dom.ts";
import { svgIcon } from "../icon.ts";
import { menu, pairMenu } from "../menu.ts";

export function button(b: Button, c: Ctx): HTMLElement {
  const cls = b.style ?? "";
  const acts = b.menu ?? [];
  const main = Boolean(b.action || b.tap);
  if (acts.length && !main) {
    const [trigger, pop] = menu("menu", b.label, acts, cls, c, { block: b.id, kbd: b.kbd, pressed: b.pressed, icon: b.icon });
    if (trigger && pop) {
      const chev = svgIcon("chevron-down", "b-ic-end");
      if (chev) trigger.append(chev);
      hinted(trigger, b.hint);
      trigger.dataset["id"] = b.id ?? "";
      return pairMenu(trigger, pop);
    }
  }
  const x = hinted(decorate(btn(b.label, cls, urlOf(b.tap), sends(b.tap, b.action)), { kbd: b.kbd, pressed: b.pressed, icon: b.icon }), b.hint);
  if (b.icon_only && !acts.length && x.querySelector(".b-ic-btn")) {
    x.classList.add("b-round");
    x.setAttribute("aria-label", b.label);
    x.title = b.label;
  }
  x.dataset["id"] = b.id ?? "";
  x.onclick = () => fire({ action: b.action, tap: b.tap, values: b.values, confirm: b.confirm, form: b.form }, x, c, b.id);
  if (!acts.length) return x;
  const chev = svgIcon("chevron-down");
  const split = menu("menu", "", acts, `${cls} b-split__menu`.trim(), c, {
    block: b.id,
    said: `More ${b.label}`.trim(),
    expanded: true,
    kids: [chev ?? h("span", "", "▾")],
  });
  const wrap = h("div", "b-btng b-split", x, ...split);
  wrap.setAttribute("role", "group");
  return wrap;
}

