import type { Button } from "../../gen/types.ts";
import { sends, urlOf } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { btn, hinted, labelled } from "../dom.ts";

export function button(b: Button, c: Ctx): HTMLElement {
  const x = hinted(labelled(btn(b.label, b.style ?? "", urlOf(b.tap), sends(b.tap, b.action))), b.hint);
  x.dataset["id"] = b.id ?? "";
  x.onclick = () => (b.tap ? c.tap(b.tap) : c.act({ action: b.action, block: b.id, values: b.values ?? {}, confirm: b.confirm }, x));
  return x;
}
