import { useContext } from "react";
import type { Choice } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { btn, type V } from "../draw.ts";
import { h } from "../h.ts";
import { settled } from "../settled.ts";

export function chips({ b, hooks }: V<Choice>) {
  const cx = useContext(Cx);
  const sel = b.selected == null ? [] : Array.isArray(b.selected) ? b.selected : [b.selected];
  const pick = (o: Choice["options"][number]) => {
    const v = o.value;
    const next = v === "all" ? [v] : sel.includes(v) ? sel.filter((x) => x !== v) : [...sel.filter((x) => x !== "all"), v];
    if (b.action) void cx.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [b.name ?? "choice"]: b.multi ? next : v } });
  };
  const chip = (o: Choice["options"][number]) => btn(o.label, sel.includes(o.value) ? "on as-tint" : "", undefined, b.action, { key: o.value, "aria-pressed": String(sel.includes(o.value)), onClick: () => pick(o) }, false, "as-chip-label");
  return h("div", "chips", hooks, ...settled(b.settled, b.options.map(chip)));
}
