import { type ReactNode, useContext } from "react";
import { type Toolbar, type ToolbarItem, toolbarFolded, toolbarSlots } from "../../../src/core/index.ts";
import { Cx, type Ctx } from "../act.ts";
import { btn, sends, ticked, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";
import { menu } from "../menu.ts";

const low = (i: ToolbarItem) => (i.priority === "low" ? " low" : "");

function status(i: ToolbarItem, k: number, cx: Ctx) {
  const dot = i.tone ? h("i", `tsd ${i.tone}`, { "aria-hidden": "true" }) : null;
  const parts = [dot, h("span", "tsl", null, i.label), i.value != null ? h("span", "tsv", null, ticked(i.value, cx)) : null];
  const tap = i.tap;
  if (!tap) return h("span", `tsi${low(i)}`, { key: k }, ...parts);
  const url = urlOf(tap);
  if (url) return h("a", `tsi tap${low(i)}`, { key: k, href: url, target: "_blank", rel: "noopener" }, ...parts);
  return h("button", `tsi tap${low(i)}`, { key: k, type: "button", "data-action": sends(tap) ?? undefined, onClick: () => cx.tap(tap) }, ...parts);
}

function item(i: ToolbarItem, k: number, block: string | null | undefined, cx: Ctx): ReactNode {
  const cls = `tli ${i.style ?? ""}${i.icon ? " ic" : ""}${low(i)}`.replace(/\s+/g, " ").trim();
  if (i.group?.length) return h("div", `b-btng tlg${low(i)}`, { key: k, role: "group", "aria-label": i.label }, ...i.group.map((x, n) => item(x, n, block, cx)));
  if (i.menu?.length && !i.tap) return menu(`tb-${i.id ?? i.label}`, i.label, i.menu, cls, { block, icon: i.icon, pressed: i.pressed, said: i.label });
  const tap = i.tap;
  const url = urlOf(tap);
  const go = tap && !url ? () => void (i.confirm ? cx.act({ action: tap.action ?? "", block, values: tap.values ?? {}, confirm: i.confirm }) : cx.tap(tap)) : undefined;
  const count = i.value != null ? h("span", "tlv", null, ticked(i.value, cx)) : null;
  return btn(i.label, cls, url, sends(tap), { key: k, onClick: go, "aria-label": i.icon ? i.label : undefined }, false, undefined, undefined, { icon: i.icon, pressed: i.pressed, tail: count });
}

/// A toolbar: its start, center and end slots, then one ⋯ menu of `overflow` (on a phone with its `low` items folded in); `style: "status"` a quiet strip of values.
export function toolbar({ b, hooks }: V<Toolbar>) {
  const cx = useContext(Cx);
  const quiet = b.style === "status";
  const more = b.overflow ?? [];
  const fold = quiet ? [] : toolbarFolded(b);
  const said = `More: ${b.label}`;
  const slots = toolbarSlots(b).map(([name, items]) =>
    h(
      "div",
      `tls ${name}`,
      { key: name },
      ...items.map((i, k) => (quiet ? status(i, k, cx) : item(i, k, b.id, cx))),
      ...(name === "end" && !quiet ? [menu("more", "⋯", more, fold.length ? "tlo wide" : "tlo", { block: b.id, said }), fold.length ? menu("fold", "⋯", [...fold, ...more], "tlo fold", { block: b.id, said }) : null] : []),
    ),
  );
  return h("div", quiet ? "tlb st" : "tlb", hooks, ...slots);
}
