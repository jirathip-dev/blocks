import { type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject, useContext, useLayoutEffect, useRef, useState } from "react";
import { type Act, linkable, type More, type Tap, type Tree, type TreeItem, type TreeSearch, typing, value } from "../../../src/core/index.ts";
import { isBranch, type Seen, toneWord, treeEmpty, treeSeen } from "../../../src/core/kind/tree.ts";
import { type Ctx, Cx } from "../act.ts";
import { out, sends, tag, ticked, type V } from "../draw.ts";
import { h } from "../h.ts";
import { svgIcon } from "../icon.ts";
import { menu } from "../menu.ts";
import { pressable } from "./row.ts";

type R = { b: Tree; cx: Ctx; cur: string | undefined; byKey: Map<string, Entry>; ref: (k: string) => (e: HTMLLIElement | null) => void; focus: (k: string | undefined) => void; flip: (n: TreeItem, open: boolean) => void };
type Entry = { key: string; parent: string | undefined; node: TreeItem | null; open: boolean | undefined; run: () => void; flip: (open: boolean) => void };

const word = /^[\w-]+$/;
function toned(v: TreeItem["subtitle"]) {
  if (v == null) return null;
  return typeof v === "string" ? { text: v } : v;
}
const withId = (n: TreeItem, a: Act): Act => ({ ...a, values: { id: n.id, ...a.values }, ...(a.menu ? { menu: a.menu.map((m) => withId(n, m)) } : {}) });
const tapOf = (n: TreeItem, t: Tap): Tap => (t.action != null ? { ...t, values: { id: n.id, ...t.values } } : t);
const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

function lead(level: number, branch: boolean) {
  const rails = Array.from({ length: level - 1 }, (_, i) => h("i", "", { key: i }));
  return h("span", "trg", { "aria-hidden": "true" }, ...rails, h("span", branch ? "trc" : "trc leaf", null, svgIcon("chevron-left")));
}

function mark(n: TreeItem) {
  const t = n.tone ?? "";
  const svg = svgIcon(n.icon, `tric ${t}`.trim());
  if (svg) return svg;
  if (n.icon && !word.test(n.icon)) return h("span", `tric ${t}`.trim(), { "aria-hidden": "true" }, n.icon);
  return n.tone ? h("i", `trd ${t}`, { "aria-hidden": "true" }) : null;
}

function actions(n: TreeItem, b: Tree, cx: Ctx) {
  const all = (n.actions ?? []).map((a) => withId(n, a));
  if (!all.length) return null;
  const plain = all.filter((a) => !a.menu?.length);
  const lists = all.filter((a) => a.menu?.length);
  const own = plain.map((a, i) => pressable(a, i, b.id, cx, "trab"));
  const menus = lists.map((m) => menu(`${n.id}-menu`, "⋯", m.menu ?? [], "tram", { block: b.id, said: `${m.label}: ${n.label}` }));
  const fold = plain.length ? menu(`${n.id}-fold`, "⋯", [...plain, ...lists.flatMap((m) => m.menu ?? [])], "traf", { block: b.id, said: `More: ${n.label}` }) : null;
  return h("span", "tra", { onClick: stop, onKeyDown: stop }, ...own, ...menus, fold);
}

function described(n: TreeItem): string {
  const sub = toned(n.subtitle);
  return [sub ? value(sub.text) : "", n.tone ? toneWord(n.tone) : "", n.badge ? value(n.badge.text) : ""].filter(Boolean).join(", ");
}

const placed = (level: number, pos: number, size: number, tab: boolean) => ({ role: "treeitem", "aria-level": String(level), "aria-posinset": String(pos), "aria-setsize": String(size), tabIndex: tab ? 0 : -1 });

function entries(seen: Seen[], cx: Ctx, flip: R["flip"], load: (n: TreeItem, more: More) => void): Entry[] {
  const order: Entry[] = [];
  const walk = (list: Seen[], parent?: string) => {
    for (const s of list) {
      const n = s.node;
      const branch = isBranch(n);
      const tap = n.tap ? tapOf(n, n.tap) : null;
      order.push({ key: n.id, parent, node: n, open: branch ? s.open : undefined, run: () => {
          if (tap) cx.tap(tap);
          else if (branch) flip(n, !s.open);
        },
        flip: (o) => flip(n, o) });
      walk(s.kids, n.id);
      const more = n.more;
      if (s.more && more != null) {
        const url = typeof more === "string" && linkable(more) ? more : undefined;
        order.push({ key: `more:${n.id}`, parent: n.id, node: null, open: undefined, run: () => (url ? cx.tap({ url }) : load(n, more)), flip: () => {} });
      }
    }
  };
  walk(seen);
  return order;
}

function moreRow(r: R, n: TreeItem, more: More, level: number, pos: number, size: number): ReactNode {
  const k = `more:${n.id}`;
  const url = typeof more === "string" && linkable(more) ? more : undefined;
  const label = url ? h("a", "trml", { ...out(url), tabIndex: -1 }, "+ Load more…") : h("span", "trml", null, "+ Load more…");
  const click = (e: MouseEvent) => {
    r.focus(k);
    if (!url || !(e.target instanceof Element && e.target.closest(".trml"))) r.byKey.get(k)?.run();
  };
  const own = { ...placed(level, pos, size, k === r.cur), key: k, ref: r.ref(k), "data-key": k, "aria-label": `Load more in ${n.label}`, "data-action": typeof more === "string" ? undefined : more.action || undefined };
  return h("li", "tri trm", own, h("div", "trr", { onClick: click }, lead(level, false), label));
}

function item(r: R, s: Seen, level: number, pos: number, size: number): ReactNode {
  const n = s.node;
  const branch = isBranch(n);
  const tap = n.tap ? tapOf(n, n.tap) : null;
  const sub = toned(n.subtitle);
  const body = h("span", "trb", null, h("span", "trt", null, n.label), sub ? h("span", `trs ${sub.tone ?? ""}`.trim(), null, ticked(sub.text, r.cx)) : null);
  const click = (e: MouseEvent) => {
    r.focus(n.id);
    if (branch && e.target instanceof Element && e.target.closest(".trc")) r.flip(n, !s.open);
    else r.byKey.get(n.id)?.run();
  };
  const row = h("div", "trr", { onClick: click }, lead(level, branch), mark(n), body, n.badge ? tag("trbd", n.badge, r.cx) : null, actions(n, r.b, r.cx));
  const count = s.kids.length + (s.more && n.more != null ? 1 : 0);
  const group = count
    ? h("ul", "trk", { role: "group" }, ...s.kids.map((k, i) => item(r, k, level + 1, i + 1, count)), s.more && n.more != null ? moreRow(r, n, n.more, level + 1, count, count) : null)
    : null;
  const own = {
    ...placed(level, pos, size, n.id === r.cur),
    key: n.id,
    ref: r.ref(n.id),
    "data-key": n.id,
    "aria-label": n.label,
    "aria-description": described(n) || undefined,
    "aria-selected": String(n.selected === true),
    "aria-expanded": branch ? String(s.open) : undefined,
    "data-action": tap ? sends(tap) : undefined,
  };
  return h("li", branch ? "tri br" : "tri", own, row, group);
}

function step(order: Entry[], i: number, key: string): Entry | undefined | null {
  if (key === "ArrowDown") return order[i + 1];
  if (key === "ArrowUp") return order[i - 1];
  if (key === "Home") return order[0];
  if (key === "End") return order[order.length - 1];
  return null;
}

function typed(order: Entry[], i: number, e: KeyboardEvent): Entry | undefined {
  if (e.key.length !== 1 || !e.key.trim() || e.ctrlKey || e.metaKey || e.altKey) return;
  const c = e.key.toLowerCase();
  return [...order.slice(i + 1), ...order.slice(0, i)].find((x) => x.node?.label.toLowerCase().startsWith(c));
}

function flipOf(key: string, open: boolean | undefined): boolean | null {
  if (key === "ArrowRight" && open === false) return true;
  if (key === "ArrowLeft" && open === true) return false;
  return null;
}

function target(order: Entry[], byKey: Map<string, Entry>, r: Entry, e: KeyboardEvent): Entry | undefined | null {
  const i = order.indexOf(r);
  const moved = step(order, i, e.key);
  if (moved !== null) return moved;
  const next = order[i + 1];
  if (e.key === "ArrowRight") return r.open === true && next?.parent === r.key ? next : undefined;
  if (e.key === "ArrowLeft") return r.parent == null ? undefined : byKey.get(r.parent);
  return typed(order, i, e) ?? null;
}

function keys(order: Entry[], byKey: Map<string, Entry>, focus: R["focus"], e: KeyboardEvent) {
  const k = e.target instanceof HTMLElement ? e.target.dataset["key"] : undefined;
  const r = k != null && e.target instanceof HTMLLIElement ? byKey.get(k) : undefined;
  if (!r) return;
  const flip = flipOf(e.key, r.open);
  const to = target(order, byKey, r, e);
  if (flip !== null) r.flip(flip);
  else if (e.key === "Enter" || e.key === " ") r.run();
  else if (to === null) return;
  else focus(to?.key);
  e.preventDefault();
}

function filterBox(search: TreeSearch, q: string, input: RefObject<HTMLInputElement | null>, set: (v: string) => void, clear: () => void) {
  return h(
    "div",
    "trf",
    null,
    svgIcon("search", "trsi"),
    h("input", "trq", { ref: input, type: "search", value: q, placeholder: search.placeholder ?? "", "aria-label": search.placeholder || "Filter", onChange: (e: { target: { value: string } }) => set(e.target.value) }),
    h("button", "trx", { type: "button", "aria-label": "Clear filter", hidden: !q, onClick: clear }, "×"),
  );
}

/// A tree of nodes: guide rails, chevrons that open and close at once, roving focus with the arrow keys, a filter box and a load-more row per branch.
export function tree_({ b, hooks }: V<Tree>) {
  const cx = useContext(Cx);
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [q, setQ] = useState(b.search?.value ?? "");
  const [at, setAt] = useState("");
  const [busy, setBusy] = useState<boolean | undefined>();
  const lis = useRef(new Map<string, HTMLLIElement>());
  const want = useRef<string | null>(null);
  const live = useRef({ cx, b });
  live.current = { cx, b };
  const sender = useRef<ReturnType<typeof typing> | null>(null);
  const send = (sender.current ??= typing((v) => {
    const { cx, b } = live.current;
    return b.search?.action ? cx.act({ action: b.search.action, block: b.id, values: { q: v } }) : undefined;
  }, setBusy));
  const input = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    const k = want.current;
    want.current = null;
    if (k != null) lis.current.get(k)?.focus();
  });

  const focus = (k: string | undefined) => {
    if (k == null) return;
    setAt(k);
    lis.current.get(k)?.focus();
  };
  const load = (n: TreeItem, more: More) => (typeof more === "string" ? undefined : void cx.act({ action: more.action, block: b.id, values: { cursor: more.cursor, parent: n.id } }));
  const flip = (n: TreeItem, open: boolean) => {
    setOpened((o) => ({ ...o, [n.id]: open }));
    setAt(n.id);
    if ([...lis.current.values()].some((x) => x === document.activeElement)) want.current = n.id;
    if (b.toggle) void cx.act({ action: b.toggle, block: b.id, values: { id: n.id, open } });
    if (open && !n.children?.length && n.more != null) load(n, n.more);
  };

  const seen = treeSeen(b.nodes, q, (n) => opened[n.id] ?? n.expanded === true);
  const order = entries(seen, cx, flip, load);
  const cur = (order.find((x) => x.key === at) ?? order.find((x) => x.node?.selected === true) ?? order[0])?.key;
  const byKey = new Map(order.map((x) => [x.key, x]));
  const ref = (k: string) => (e: HTMLLIElement | null) => void (e ? lis.current.set(k, e) : lis.current.delete(k));
  const r: R = { b, cx, cur, byKey, ref, focus, flip };

  const search = b.search;
  const set = (v: string) => (setQ(v), search?.action ? send.key(v) : undefined);
  const clear = () => {
    setQ("");
    if (search?.action) send.now("");
    input.current?.focus();
  };
  const filter = search ? filterBox(search, q, input, set, clear) : null;
  const title = b.title ? h("div", "trh b-tree__title as-title-label", null, b.title) : null;
  const onKeyDown = (e: KeyboardEvent) => keys(order, byKey, focus, e);
  const list = h("ul", "trl", { role: "tree", "aria-label": b.title || "Tree", "aria-busy": busy == null ? undefined : String(busy), hidden: !seen.length, onKeyDown }, ...seen.map((s, i) => item(r, s, 1, i + 1, seen.length)));
  const none = h("p", "empty tre", { role: "status", hidden: !!seen.length }, treeEmpty(b));
  return h("div", b.density === "compact" ? "trw compact" : "trw", hooks, title, filter, list, none);
}
