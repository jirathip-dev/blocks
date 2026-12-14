import { folded, slots } from "../../core/kind/toolbar.ts";
import type { Toolbar, ToolbarItem } from "../../gen/types.ts";
import { fire, sends, urlOf } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { btn, decorate, el, h, href } from "../dom.ts";
import { menu } from "../menu.ts";
import { ticked } from "../text.ts";

const low = (i: ToolbarItem) => (i.priority === "low" ? " low" : "");

function dot(i: ToolbarItem): HTMLElement[] {
  if (!i.tone) return [];
  const d = el("i", `tsd ${i.tone}`);
  d.setAttribute("aria-hidden", "true");
  return [d];
}

function status(i: ToolbarItem, c: Ctx): HTMLElement {
  const parts = [...dot(i), h("span", "tsl", i.label), ...(i.value != null ? [h("span", "tsv", ticked(i.value))] : [])];
  const tap = i.tap;
  if (!tap) return h("span", `tsi${low(i)}`, ...parts);
  const url = urlOf(tap);
  const x = url ? href(h("a", `tsi tap${low(i)}`, ...parts), url) : Object.assign(h("button", `tsi tap${low(i)}`, ...parts), { type: "button" as const });
  if (!url) x.onclick = () => c.tap(tap);
  return x;
}

function item(i: ToolbarItem, block: string | null | undefined, c: Ctx): HTMLElement[] {
  const cls = `tli ${i.style ?? ""}${i.icon ? " ic" : ""}${low(i)}`.replace(/\s+/g, " ").trim();
  if (i.group?.length) {
    const g = h("div", `b-btng tlg${low(i)}`, ...i.group.flatMap((x) => item(x, block, c)));
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", i.label);
    return [g];
  }
  if (i.menu?.length && !i.tap) return menu(`tb-${i.id ?? i.label}`, i.label, i.menu, cls, c, { block, icon: i.icon, pressed: i.pressed, said: i.label });
  const x = decorate(btn(i.label, cls, urlOf(i.tap), sends(i.tap)), { icon: i.icon, pressed: i.pressed });
  if (i.value != null) x.append(h("span", "tlv", ticked(i.value)));
  if (i.icon) x.setAttribute("aria-label", i.label);
  const tap = i.tap;
  x.onclick = () => fire(i.confirm && tap?.action ? { action: tap.action, values: tap.values, confirm: i.confirm } : { tap }, x, c, block);
  return [x];
}

/// A toolbar: its start, center and end slots, then one ⋯ menu of `overflow` (on a phone with its `low` items folded in); `style: "status"` a quiet strip of values.
export function toolbar(b: Toolbar, c: Ctx): HTMLElement {
  const quiet = b.style === "status";
  const bar = el("div", quiet ? "tlb st" : "tlb");
  if (quiet) bar.setAttribute("role", "status");
  for (const [name, items] of slots(b)) {
    const s = h("div", `tls ${name}`, ...items.flatMap((i) => (quiet ? [status(i, c)] : item(i, b.id, c))));
    bar.append(s);
  }
  if (quiet) return bar;
  const more = b.overflow ?? [];
  const fold = folded(b);
  const end = bar.querySelector(".tls.end") ?? bar.appendChild(el("div", "tls end"));
  const said = `More: ${b.label}`;
  end.append(...menu("more", "⋯", more, fold.length ? "tlo wide" : "tlo", c, { block: b.id, said }));
  if (fold.length) end.append(...menu("fold", "⋯", [...fold, ...more], "tlo fold", c, { block: b.id, said }));
  return bar;
}
