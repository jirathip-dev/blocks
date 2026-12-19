import type { Act, Block, Modal, Nav, NavBadge, NavFooter, NavItem, NavLink } from "../../gen/types.ts";
import { linkable } from "../check.ts";
import { actionOf } from "../eval.ts";
import { lineIcon } from "../icon.ts";

/// A phone's tab bar: every top-level link outside a wide-only group and every footer link when there are 5 or fewer and nothing else goes behind More, else the first 4 and More, which `here` fills when the current page is behind it.
export const sideTabs = (b: Nav, extra = false): { tabs: (NavItem | NavFooter)[]; more: boolean; here: boolean } => {
  const all = [...b.groups.filter((g) => !g.wide).flatMap((g) => g.links), ...(b.footer ?? [])];
  const tabs = all.length <= 5 && !extra ? all : all.slice(0, 4);
  const rest = all.slice(tabs.length);
  return { tabs, more: rest.length > 0 || extra, here: rest.some((l) => l.current || ("children" in l && l.children?.some((k) => k.current))) };
};
/// A link's icon as its glyph and whether it is two capitals drawn as initials; no icon is the label's first letter.
export const sideIcon = (l: { label: string; icon?: string | null | undefined }): [string, boolean] => [l.icon || l.label.slice(0, 1).toUpperCase(), /^[A-Z]{2}$/.test(l.icon ?? "")];
/// A badge as drawn, capped at 99+, and as read, with the true count.
export const sideCount = (b: NavBadge): [string, string] => [b.count > 99 ? "99+" : String(b.count), `${b.count} ${b.tone === "bad" ? "need attention" : "new"}`];

/// Where a sheet row goes: a link's href, the index of a shell menu row, or a footer menu act.
export type SideGo = string | number | Act;
const isParent = (l: NavItem | NavFooter): l is NavItem & { children: NavLink[] } => "children" in l && !!l.children?.length;
const isMenu = (l: NavItem | NavFooter): l is NavFooter & { menu: Act[] } => "menu" in l && !!l.menu?.length;

/// A phone sheet as the `sheet` kind: `only`'s children or menu acts under its label, else what the bar leaves out by group, then the footer, then `extra` (the shell's menu); a row's tap carries its place in `to`, `off` disables matching acts, and `here` is the current row's id.
export function sideSheet(b: Nav, only: NavItem | NavFooter | null, extra: string[] = [], word = "More", off?: Set<string>): { sheet: Modal; to: SideGo[]; here: string | null } {
  const id = b.id ?? "side";
  const to: SideGo[] = [];
  let n = 0;
  let here: string | null = null;
  const row = (title: string, go: SideGo | null, current?: boolean | null, badge?: NavBadge | null, bad = false, muted = false): Block => {
    const rid = `${id}-r${n++}`;
    if (current) here = rid;
    const at = go === null ? null : { action: "side", values: { at: to.push(go) - 1 } };
    const own = at ? { tap: at } : {};
    const tap = muted ? { muted: own } : { ...own, ...(at ? { accessory: "chevron" as const } : {}) };
    return { type: "row", id: rid, title, ...(bad ? { style: "destructive" as const } : {}), ...(badge ? { badge: { text: sideCount(badge)[0], tone: badge.tone === "bad" ? "bad" : null } } : {}), ...tap };
  };
  const named = (l: NavLink | NavItem | NavFooter) => (l.icon && !sideIcon(l)[1] && !lineIcon(l.icon) ? `${l.icon}  ${l.label}` : l.label);
  const goes = (l: NavLink | NavItem | NavFooter): SideGo | null => {
    const m = "muted" in l ? l.muted : null;
    if (m) return m.tap ? { label: l.label, tap: m.tap } : null;
    return l.href && linkable(l.href) ? l.href : null;
  };
  const list = (k: string, ls: (NavLink | NavItem | NavFooter)[]): Block[] => (ls.length ? [{ type: "list", id: `${id}-${k}`, rows: ls.map((l) => row(named(l), goes(l), l.current, l.badge, false, "muted" in l && !!l.muted)) }] : []);
  const actList = (k: string, acts: Act[]): Block[] =>
    acts.length
      ? [{ type: "list", id: `${id}-${k}`, rows: acts.map((a) => row(a.label, actionOf(a) && off?.has(actionOf(a) ?? "") ? null : a, false, null, a.tone === "bad")) }]
      : [];
  if (only) return { sheet: { id: `${id}-sheet`, title: only.label, blocks: isMenu(only) ? actList("only", only.menu) : list("only", ("children" in only ? only.children : null) ?? []) }, to, here };
  const { tabs } = sideTabs(b, extra.length > 0);
  const blocks = b.groups.flatMap((g, gi): Block[] => {
    if (g.wide) return [];
    const left = g.links.filter((l) => !tabs.includes(l));
    const parents = left.filter(isParent).map((l, pi): Block => ({ type: "section", id: `${id}-g${gi}p${pi}`, header: l.label, blocks: list(`g${gi}p${pi}l`, l.children) }));
    const inner = [...list(`g${gi}`, left.filter((l) => !isParent(l))), ...parents];
    return g.title && inner.length ? [{ type: "section", id: `${id}-g${gi}s`, header: g.title, blocks: inner }] : inner;
  });
  const footLeft = (b.footer ?? []).filter((l) => !tabs.includes(l));
  const footMenus = footLeft.filter(isMenu).map((l, fi): Block => ({ type: "section", id: `${id}-fp${fi}`, header: l.label, blocks: actList(`fp${fi}l`, l.menu) }));
  const foot = [...list("foot", footLeft.filter((l) => !isMenu(l))), ...footMenus];
  const rows = extra.map((t, i) => row(t, i));
  const menu: Block[] = rows.length ? [{ type: "list", id: `${id}-menu`, rows }] : [];
  return { sheet: { id: `${id}-sheet`, title: word, blocks: [...blocks, ...foot, ...menu] }, to, here };
}
