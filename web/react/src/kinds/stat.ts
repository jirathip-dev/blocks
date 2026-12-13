import { useContext } from "react";
import { type Stat, type Tile, toneVar } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { figureTileView, ticked, type V } from "../draw.ts";
import { h } from "../h.ts";

export function stat({ b, hooks }: V<Stat>) {
  const cx = useContext(Cx);
  const pick = b.items && b.pick?.name ? b.pick : undefined;
  let picked: unknown = null;
  if (pick) {
    if (Object.prototype.hasOwnProperty.call(cx.state, pick.name)) picked = cx.state[pick.name];
    else picked = pick.default ?? null;
  }
  const tile = (i: Stat | Tile) => {
    const sp = i.spark ?? [];
    const hi = Math.max(1, ...sp);
    const points = sp.map((v, x) => `${x},${10 - (v / hi) * 10}`).join(" ");
    const spark = h("svg", "spark", { viewBox: `0 0 ${sp.length - 1} 10`, preserveAspectRatio: "none", "aria-hidden": "true" }, h("polyline", "", { points }));
    const unit = i.unit ? [" ", h("small", "", null, i.unit)] : [];
    const id = pick && "id" in i && i.id ? i.id : undefined;
    const fig = figureTileView(i.figure, " st-it");
    const cls = `st as-surface${fig ? " has-fig" : ""} ${i.tone ?? ""}`;
    const tv = toneVar(i.tone);
    const style = tv ? { "--st-c": tv } : undefined;
    if (pick && id) {
      const on = picked === id;
      const props = {
        type: "button",
        "data-pick": pick.name,
        "data-tile": id,
        "aria-pressed": on ? "true" : "false",
        style,
        onClick: () => cx.put(pick.name, on ? null : id),
      };
      return h("button", cls, props, fig, h("b", "b-stat__value", null, ticked(i.value, cx)), ...unit, h("span", "m", null, i.label ?? ""), sp.length > 1 ? spark : null);
    }
    return h("div", cls, style ? { style } : null, fig, h("b", "b-stat__value", null, ticked(i.value, cx)), ...unit, h("span", "m", null, i.label ?? ""), sp.length > 1 ? spark : null);
  };
  return h("div", "stats", hooks, ...(b.items ?? [b]).map(tile));
}
