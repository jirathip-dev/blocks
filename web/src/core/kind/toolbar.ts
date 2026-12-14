import type { Act, Toolbar, ToolbarItem } from "../../gen/types.ts";

/// The toolbar's slots in order, `start` and `end` always and `center` when it holds an item.
export const slots = (b: Toolbar): [string, ToolbarItem[]][] => {
  const all: [string, ToolbarItem[]][] = [
    ["start", b.start ?? []],
    ["center", b.center ?? []],
    ["end", b.end ?? []],
  ];
  return all.filter(([name, items]) => name !== "center" || items.length);
};

const sent = (i: ToolbarItem): Pick<Act, "tap" | "action" | "values" | "confirm"> =>
  i.confirm && i.tap?.action ? { tap: null, action: i.tap.action, values: i.tap.values ?? null, confirm: i.confirm } : { tap: i.tap ?? null, confirm: i.confirm ?? null };

const act = (i: ToolbarItem): Act[] =>
  i.group?.length ? i.group.flatMap(act) : [{ label: i.label, icon: i.icon ?? null, ...sent(i), menu: i.menu ?? null, style: i.style ?? null, pressed: i.pressed ?? null }];

/// The toolbar's `low` items as acts, folded into its ⋯ menu on a phone.
export const folded = (b: Toolbar): Act[] => slots(b).flatMap(([, items]) => items.filter((i) => i.priority === "low").flatMap(act));
