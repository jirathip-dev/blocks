import { keyrowKeys } from "../../core/kind/keyrow.ts";
import type { Keyrow } from "../../gen/types.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el } from "../dom.ts";

export function keyrow(b: Keyrow, c: Ctx): HTMLElement {
  const row = el("div", "keys");
  let ctrl = false;
  const keys = keyrowKeys.map(([label, key]) => {
    const k = btn(label, "key", undefined, key === "ctrl" ? null : b.action);
    k.setAttribute("aria-label", key);
    k.onclick = () => {
      if (key !== "ctrl") void c.act({ action: b.action, block: b.id, values: { key, ctrl } }, k);
      ctrl = key === "ctrl" && !ctrl;
      for (const x of keys) if (x.hasAttribute("aria-pressed")) x.setAttribute("aria-pressed", String(ctrl));
    };
    if (key === "ctrl") k.setAttribute("aria-pressed", "false");
    return k;
  });
  row.append(...keys);
  return row;
}
