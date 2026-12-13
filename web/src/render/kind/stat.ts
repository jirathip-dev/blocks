import { toneVar } from "../../core/text.ts";
import type { Stat } from "../../gen/types.ts";
import { figureTileNode } from "../../theme.ts";
import { el, h, nodes } from "../dom.ts";
import { ticked } from "../text.ts";

export function stat(b: Stat): HTMLElement {
  const s = el("div", "stats");
  const pick = b.items && b.pick?.name ? b.pick : undefined;
  for (const i of b.items ?? [b]) {
    const sp = i.spark ?? [];
    const hi = Math.max(1, ...sp);
    const id = pick && "id" in i && i.id ? i.id : undefined;
    const fig = figureTileNode(i.figure, " st-it");
    const cls = `st as-surface${fig ? " has-fig" : ""} ${i.tone ?? ""}`;
    let tile: HTMLElement;
    if (pick && id) {
      const btn = el("button", cls);
      btn.type = "button";
      btn.dataset["pick"] = pick.name;
      btn.dataset["tile"] = id;
      btn.setAttribute("aria-pressed", pick.default === id ? "true" : "false");
      tile = btn;
    } else {
      tile = el("div", cls);
    }
    const tv = toneVar(i.tone);
    if (tv) tile.style.setProperty("--st-c", tv);
    if (fig) tile.append(fig);
    tile.append(h("b", "b-stat__value", ticked(i.value)));
    if (i.unit) tile.append(" ", h("small", "", i.unit));
    tile.append(h("span", "m", i.label ?? ""));
    const points = sp.map((v, x) => `${x},${10 - (v / hi) * 10}`).join(" ");
    if (sp.length > 1) tile.append(...nodes(`<svg class=spark viewBox="0 0 ${sp.length - 1} 10" preserveAspectRatio=none aria-hidden=true><polyline points="${points}"/></svg>`));
    s.append(tile);
  }
  return s;
}
