import type { Button } from "../../gen/types.ts";
import { fire, sends, urlOf } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { btn, hinted } from "../dom.ts";

export function button(b: Button, c: Ctx): HTMLElement {
  const x = hinted(btn(b.label, b.style ?? "", urlOf(b.tap), sends(b.tap, b.action)), b.hint);
  x.dataset["id"] = b.id ?? "";
  x.onclick = () => fire({ action: b.action, tap: b.tap, values: b.values, confirm: b.confirm, form: b.form }, x, c, b.id);
  return x;
}
