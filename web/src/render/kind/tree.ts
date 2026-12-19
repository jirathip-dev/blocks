import { typing } from "../../core/field/match.ts";
import { isBranch, type Seen, toneWord, treeEmpty, treeSeen } from "../../core/kind/tree.ts";
import { value } from "../../core/text.ts";
import type { Act, More, Tap, Tree, TreeItem, TreeSearch } from "../../gen/types.ts";
import { acts, linkable, sends } from "../act.ts";
import { tag } from "../badge.ts";
import type { Ctx } from "../ctx.ts";
import { el, h, href } from "../dom.ts";
import { svgIcon } from "../icon.ts";
import { menu } from "../menu.ts";
import { ticked, tone } from "../text.ts";
import { pressable } from "./row.ts";

type Run = { node: TreeItem | null; run: () => void; flip: (open: boolean) => void };
type T = { b: Tree; c: Ctx; bid: string; key: string; list: HTMLElement; none: HTMLElement; runs: WeakMap<HTMLElement, Run>; order: HTMLElement[]; at: string; q: string };

const queries = new Map<string, string>();
const word = /^[\w-]+$/;
const hidden = <E extends Element>(e: E): E => (e.setAttribute("aria-hidden", "true"), e);
const withId = (n: TreeItem, a: Act): Act => ({ ...a, values: { id: n.id, ...a.values }, ...(a.menu ? { menu: a.menu.map((m) => withId(n, m)) } : {}) });
const tapOf = (n: TreeItem, t: Tap): Tap => (t.action != null ? { ...t, values: { id: n.id, ...t.values } } : t);

function lead(level: number, branch: boolean): HTMLElement {
  const chev = el("span", branch ? "trc" : "trc leaf");
  const svg = svgIcon("chevron-left");
  if (svg) chev.append(svg);
  return hidden(h("span", "trg", ...Array.from({ length: level - 1 }, () => el("i")), chev));
}

function mark(n: TreeItem): Element | null {
  const t = n.tone ?? "";
  const svg = svgIcon(n.icon, `tric ${t}`.trim());
  if (svg) return svg;
  if (n.icon && !word.test(n.icon)) return hidden(h("span", `tric ${t}`.trim(), n.icon));
  return n.tone ? hidden(el("i", `trd ${t}`)) : null;
}

function actions(n: TreeItem, b: Tree, c: Ctx): HTMLElement[] {
  const all = (n.actions ?? []).map((a) => withId(n, a));
  if (!all.length) return [];
  const plain = all.filter((a) => !a.menu?.length);
  const lists = all.filter((a) => a.menu?.length);
  const out: HTMLElement[] = plain.map((a) => {
    const x = pressable(a, b.id, c);
    x.classList.add("trab");
    return x;
  });
  for (const m of lists) out.push(...menu(`${n.id}-menu`, "⋯", m.menu ?? [], "tram", c, { block: b.id, said: `${m.label}: ${n.label}` }));
  if (plain.length) out.push(...menu(`${n.id}-fold`, "⋯", [...plain, ...lists.flatMap((m) => m.menu ?? [])], "traf", c, { block: b.id, said: `More: ${n.label}` }));
  const box = h("span", "tra", ...out);
  box.onclick = (e) => e.stopPropagation();
  box.onkeydown = (e) => e.stopPropagation();
  return [box];
}

function described(n: TreeItem): string {
  const sub = n.subtitle == null ? "" : value(tone(n.subtitle).text);
  return [sub, n.tone ? toneWord(n.tone) : "", n.badge ? value(n.badge.text) : ""].filter(Boolean).join(", ");
}

function placed(li: HTMLElement, level: number, pos: number, size: number): HTMLElement {
  li.setAttribute("role", "treeitem");
  li.setAttribute("aria-level", String(level));
  li.setAttribute("aria-posinset", String(pos));
  li.setAttribute("aria-setsize", String(size));
  li.tabIndex = -1;
  return li;
}

const shut = (t: T, n: TreeItem) => t.c.open.has(`tr+${t.bid}/${n.id}`) || (!t.c.open.has(`tr-${t.bid}/${n.id}`) && n.expanded === true);

function focus(t: T, li: HTMLElement | undefined) {
  if (!li) return;
  for (const x of t.order) x.tabIndex = x === li ? 0 : -1;
  t.at = li.dataset["key"] ?? "";
  li.focus();
}

const load = (t: T, n: TreeItem, more: More, from?: HTMLElement) =>
  typeof more === "string" ? undefined : void t.c.act({ action: more.action, block: t.b.id, values: { cursor: more.cursor, parent: n.id } }, from);

function flip(t: T, n: TreeItem, open: boolean) {
  t.c.open.delete(`tr+${t.bid}/${n.id}`);
  t.c.open.delete(`tr-${t.bid}/${n.id}`);
  t.c.open.add(`${open ? "tr+" : "tr-"}${t.bid}/${n.id}`);
  t.at = n.id;
  const had = t.order.some((x) => x === document.activeElement);
  draw(t);
  if (had) focus(t, t.order.find((x) => x.dataset["key"] === t.at));
  if (t.b.toggle) void t.c.act({ action: t.b.toggle, block: t.b.id, values: { id: n.id, open } });
  if (open && !n.children?.length && n.more != null) load(t, n, n.more);
}

function moreRow(t: T, n: TreeItem, more: More, level: number, pos: number, size: number): HTMLElement {
  const li = placed(el("li", "tri trm"), level, pos, size);
  li.dataset["key"] = `more:${n.id}`;
  li.setAttribute("aria-label", `Load more in ${n.label}`);
  const url = typeof more === "string" && linkable(more) ? more : undefined;
  const label = url ? href(el("a", "trml"), url) : el("span", "trml");
  label.append("+ Load more…");
  if (url) label.tabIndex = -1;
  else if (typeof more !== "string") acts(li, more.action);
  const run = () => (url ? label.click() : load(t, n, more, li));
  t.runs.set(li, { node: null, run, flip: () => {} });
  const row = h("div", "trr", lead(level, false), label);
  row.onclick = (e) => {
    focus(t, li);
    if (!url || e.target !== label) run();
  };
  li.append(row);
  t.order.push(li);
  return li;
}

function nodeRow(t: T, s: Seen, li: HTMLElement, level: number): HTMLElement {
  const n = s.node;
  const branch = isBranch(n);
  const tap = n.tap ? tapOf(n, n.tap) : null;
  if (tap) acts(li, sends(tap));
  const body = h("span", "trb", h("span", "trt", n.label));
  if (n.subtitle != null) {
    const l = tone(n.subtitle);
    body.append(h("span", `trs ${l.tone ?? ""}`.trim(), ticked(l.text)));
  }
  const icon = mark(n);
  const row = h(branch ? "summary" : "div", "trr", lead(level, branch), ...(icon ? [icon] : []), body, ...(n.badge ? [tag("trbd", n.badge)] : []), ...actions(n, t.b, t.c));
  const run = () => {
    if (tap) t.c.tap(tap);
    else if (branch) flip(t, n, !s.open);
  };
  t.runs.set(li, { node: n, run, flip: (open) => flip(t, n, open) });
  if (branch) row.tabIndex = -1;
  row.onclick = (e) => {
    if (branch) e.preventDefault();
    focus(t, li);
    if (branch && e.target instanceof Element && e.target.closest(".trc")) flip(t, n, !s.open);
    else run();
  };
  return row;
}

function item(t: T, s: Seen, level: number, pos: number, size: number): HTMLElement {
  const n = s.node;
  const branch = isBranch(n);
  const li = placed(el("li", branch ? "tri br" : "tri"), level, pos, size);
  li.dataset["key"] = n.id;
  li.setAttribute("aria-label", n.label);
  const more = described(n);
  if (more) li.setAttribute("aria-description", more);
  li.setAttribute("aria-selected", String(n.selected === true));
  if (branch) li.setAttribute("aria-expanded", String(s.open));
  const box = branch ? Object.assign(el("details"), { open: s.open }) : li;
  box.append(nodeRow(t, s, li, level));
  t.order.push(li);
  const kids = s.kids.length + (s.more && n.more != null ? 1 : 0);
  if (kids) {
    const g = el("ul", "trk");
    g.setAttribute("role", "group");
    g.append(...s.kids.map((k, i) => item(t, k, level + 1, i + 1, kids)));
    if (s.more && n.more != null) g.append(moreRow(t, n, n.more, level + 1, kids, kids));
    box.append(g);
  }
  if (box !== li) li.append(box);
  return li;
}

function draw(t: T) {
  t.order = [];
  const seen = treeSeen(t.b.nodes, t.q, (n) => shut(t, n));
  t.list.replaceChildren(...seen.map((s, i) => item(t, s, 1, i + 1, seen.length)));
  t.list.hidden = !seen.length;
  t.none.hidden = !!seen.length;
  const cur = t.order.find((x) => x.dataset["key"] === t.at) ?? t.order.find((x) => x.getAttribute("aria-selected") === "true") ?? t.order[0];
  if (cur) cur.tabIndex = 0;
}

function step(order: HTMLElement[], i: number, key: string): HTMLElement | undefined | null {
  if (key === "ArrowDown") return order[i + 1];
  if (key === "ArrowUp") return order[i - 1];
  if (key === "Home") return order[0];
  if (key === "End") return order[order.length - 1];
  return null;
}

function typed(t: T, i: number, e: KeyboardEvent): HTMLElement | undefined {
  if (e.key.length !== 1 || !e.key.trim() || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  return [...t.order.slice(i + 1), ...t.order.slice(0, i)].find((x) => t.runs.get(x)?.node?.label.toLowerCase().startsWith(k));
}

function flipOf(key: string, open: string | null): boolean | null {
  if (key === "ArrowRight" && open === "false") return true;
  if (key === "ArrowLeft" && open === "true") return false;
  return null;
}

function target(t: T, li: HTMLElement, i: number, e: KeyboardEvent): HTMLElement | undefined | null {
  const moved = step(t.order, i, e.key);
  if (moved !== null) return moved;
  const open = li.getAttribute("aria-expanded");
  const next = t.order[i + 1];
  if (e.key === "ArrowRight") return open === "true" && next?.parentElement?.closest(".tri") === li ? next : undefined;
  if (e.key === "ArrowLeft") return li.parentElement?.closest<HTMLElement>(".tri") ?? undefined;
  return typed(t, i, e) ?? null;
}

function keys(t: T, e: KeyboardEvent) {
  const li = e.target instanceof HTMLElement ? e.target : null;
  const r = li ? t.runs.get(li) : undefined;
  if (!li || !r) return;
  const flip = flipOf(e.key, li.getAttribute("aria-expanded"));
  const to = target(t, li, t.order.indexOf(li), e);
  if (flip !== null) r.flip(flip);
  else if (e.key === "Enter" || e.key === " ") r.run();
  else if (to === null) return;
  else focus(t, to);
  e.preventDefault();
}

function searchBox(t: T, s: TreeSearch): HTMLElement {
  const input = Object.assign(el("input", "trq"), { type: "search", value: t.q, placeholder: s.placeholder ?? "" });
  input.setAttribute("aria-label", s.placeholder || "Filter");
  const clear = Object.assign(h("button", "trx", "×"), { type: "button" as const });
  clear.setAttribute("aria-label", "Clear filter");
  clear.hidden = !t.q;
  const action = s.action;
  const send = action ? typing((v) => t.c.act({ action, block: t.b.id, values: { q: v } }), (on) => t.list.setAttribute("aria-busy", String(on))) : undefined;
  const set = (v: string) => {
    t.q = v;
    queries.set(t.key, v);
    clear.hidden = !v;
    draw(t);
  };
  input.addEventListener("input", () => (set(input.value), send?.key(input.value)));
  clear.onclick = () => {
    input.value = "";
    set("");
    send?.now("");
    input.focus();
  };
  const glass = svgIcon("search", "trsi");
  return h("div", "trf", ...(glass ? [glass] : []), input, clear);
}

/// A tree of nodes: guide rails, chevrons that open and close at once, roving focus with the arrow keys, a filter box and a load-more row per branch.
export function tree_(b: Tree, c: Ctx): HTMLElement {
  const bid = String(b.id ?? "");
  const key = `${c.screen}/${bid}`;
  const root = el("div", b.density === "compact" ? "trw compact" : "trw");
  if (b.title) root.append(h("div", "trh b-tree__title as-title-label", b.title));
  const list = el("ul", "trl");
  list.setAttribute("role", "tree");
  list.setAttribute("aria-label", b.title || "Tree");
  const none = h("p", "empty tre", treeEmpty(b));
  none.setAttribute("role", "status");
  const t: T = { b, c, bid, key, list, none, runs: new WeakMap(), order: [], at: "", q: queries.get(key) ?? b.search?.value ?? "" };
  list.addEventListener("keydown", (e) => keys(t, e));
  if (b.search) root.append(searchBox(t, b.search));
  draw(t);
  root.append(list, none);
  return root;
}
