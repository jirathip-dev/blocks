import { createContext, createElement, type KeyboardEvent, type RefObject, useContext, useEffect, useLayoutEffect, useReducer, useRef } from "react";
import { type Block, fill, hits, type List, type Row, said } from "../../../src/core/index.ts";
import { list as rules } from "../../../src/core/kind/list.ts";
import { gestured } from "../../../src/gesture.ts";
import { scrollFade } from "../../../src/fade.ts";
import { Cx, type Ctx } from "../act.ts";
import { kids } from "../block.ts";
import { btn, emptyView, type V } from "../draw.ts";
import { word } from "../fields/_view.ts";
import { h } from "../h.ts";
import { drawn } from "../../../src/core/stack.ts";
import { focusRow, Heights, MOVES, offset, OVERSCAN, span, type Span, viewHeight } from "../../../src/virtual.ts";
import { windowed } from "../../../src/core/windowed.ts";
import { feed } from "./row/feed.ts";
import { sources } from "./row/sources.ts";

const rec = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
/// The rows a list draws as its own tiles: a row among them wears the surface finish.
export const Tiles = createContext<readonly unknown[]>([]);
/// Whether the rows drawn are a top row's tiles.
export const Across = createContext(false);

/// A list: its rows, windowed past 200 of them, or with `style: "feed"` its rows down one rail.
export function list(p: V<List>) {
  if (p.b.style === "feed" && p.b.rows.some((r) => r.type === "row")) return createElement(feed, { ...p, compact: p.b.density === "compact" });
  if (p.b.style === "sources" && p.b.rows.some((r) => r.type === "row")) return createElement(sources, p);
  return createElement(!p.b.across && windowed(p.b.virtualize, p.b.rows.length) ? windowedRows : rows, p);
}

function useReorder(ref: RefObject<HTMLDivElement | null>, b: List, on: readonly unknown[]): void {
  const cx = useContext(Cx);
  const act = useRef(cx.act);
  act.current = cx.act;
  useLayoutEffect(() => {
    const l = ref.current;
    const g = b.reorder;
    if (!l || !g) return;
    const drawn = () => Array.from(l.children).filter((e): e is HTMLElement => e instanceof HTMLElement && !e.classList.contains("vpad"));
    const at = (id: string) => drawn().find((e) => e.dataset["id"] === id);
    const show = (order: string[] | null) => {
      const d = drawn();
      const gap = d.length > 1 && d[0] && d[1] ? d[1].offsetTop - d[0].offsetTop - d[0].offsetHeight : 0;
      let y = d[0]?.offsetTop ?? 0;
      for (const e of (order ?? []).flatMap((id) => at(id) ?? [])) {
        e.style.transform = `translateY(${y - e.offsetTop}px)`;
        y += e.offsetHeight + gap;
      }
      if (!order) d.forEach((e) => (e.style.transform = ""));
    };
    const c = { act: (a: { values?: unknown }) => act.current({ action: g.action, block: b.id, values: rec(a.values) ? a.values : null }) };
    const added: Element[] = [];
    for (const r of b.rows) {
      const e = r.id ? at(r.id) : undefined;
      if (!e || !r.id || r.type !== "row" || !rules.word(b, r.id)) continue;
      const hd = Object.assign(document.createElement("button"), { className: "b-hd", type: "button", textContent: "≡" });
      hd.setAttribute("aria-label", `Move ${r.title}`);
      hd.dataset["act"] = g.action;
      e.append(hd);
      gestured(hd, c, { block: b, gesture: g, rules, grab: r.id, item: r.id, reach: (_, dy) => Math.round(dy / (e.offsetHeight || 1)), show });
      for (let n: Element | null = hd; n; n = n.nextElementSibling) added.push(n);
    }
    return () => {
      added.forEach((n) => n.remove());
      show(null);
    };
  }, [b, ...on]);
}

function shape(b: List, cx: Ctx) {
  const s = cx.seek[b.id ?? ""];
  const rows = s?.q ? b.rows.filter((r) => hits(said(r), s.q)) : b.rows;
  const none = s?.q && !s.n ? h("div", "lsm sm", null, fill(word(cx, "nomatch"), { q: s.q }), " ", btn(word(cx, "clear"), "", undefined, undefined, { onClick: () => cx.put(s.name, "") })) : null;
  const wide = Math.max(0, ...b.rows.filter((r): r is Block & Row => r.type === "row").map((r) => drawn(r.figure)));
  const pairs = b.style === "pairs";
  const faces = wide > 1 ? { "--faces": String(wide) } : undefined;
  const style = pairs ? { "--cols": String(Math.min(3, Math.max(1, b.columns ?? 2))) } : faces;
  return { rows, none, pairs, style };
}

function rows({ b, hooks }: V<List>) {
  const cx = useContext(Cx);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (b.across && ref.current ? scrollFade(ref.current, "x") : undefined), [b.across]);
  useReorder(ref, b, []);
  const { rows, none, pairs, style } = shape(b, cx);
  const empty = !b.rows.length && b.empty ? emptyView(b.empty, cx, b.id) : null;
  const across = b.across ? "list across" : "list";
  const tiles = createElement(Across.Provider, { value: !!b.across }, createElement(Tiles.Provider, { value: rows }, ...kids(rows)));
  return h("div", pairs ? "list prs" : across, { ...hooks, ref, style }, empty, tiles, none);
}

type Win = { top: number; view: number; hs: Heights; go: number };

function settle(l: HTMLElement, w: Win, win: Span, n: number, key: (i: number) => string, tall: (i: number) => number): boolean {
  const mounted = Array.from(l.children).filter((e): e is HTMLElement => e instanceof HTMLElement && !e.classList.contains("vpad") && !e.classList.contains("lsm"));
  mounted.forEach((e, k) => {
    e.dataset["vi"] = String(win.start + k);
    e.setAttribute("aria-posinset", String(win.start + k + 1));
    e.setAttribute("aria-setsize", String(n));
  });
  const grew = w.hs.measure(mounted.map((e, k) => ({ key: key(win.start + k), e })), l.scrollTop, win.top);
  if (grew) l.scrollTop += grew;
  w.top = l.scrollTop;
  w.view = l.clientHeight;
  if (w.go >= 0) {
    focusRow(mounted[w.go - win.start]);
    w.go = -1;
  }
  const now = span(n, tall, l.scrollTop, w.view);
  return now.start !== win.start || now.end !== win.end || Math.abs(now.top - win.top) > 1;
}

function reach(l: HTMLElement, w: Win, win: Span, i: number, tall: (i: number) => number): boolean {
  const y = offset(i, tall);
  if (y < l.scrollTop) l.scrollTop = y;
  else if (y + tall(i) > l.scrollTop + l.clientHeight) l.scrollTop = y + tall(i) - l.clientHeight;
  w.top = l.scrollTop;
  w.go = i;
  if (i < win.start + OVERSCAN || i >= win.end - OVERSCAN) return false;
  w.go = -1;
  focusRow(l.querySelector<HTMLElement>(`:scope > [data-vi="${i}"]`));
  return true;
}

function windowedRows({ b, hooks }: V<List>) {
  const cx = useContext(Cx);
  const ref = useRef<HTMLDivElement>(null);
  const w = useRef<Win>({ top: 0, view: 0, hs: new Heights(56), go: -1 }).current;
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const { rows, none, pairs, style } = shape(b, cx);
  const key = (i: number) => rows[i]?.id ?? `#${i}`;
  const tall = (i: number) => w.hs.of(key(i));
  const win = span(rows.length, tall, w.top, viewHeight(w.view));
  useReorder(ref, b, [win.start, win.end]);
  useLayoutEffect(() => void (ref.current && settle(ref.current, w, win, rows.length, key, tall) && draw()));
  const scroll = () => {
    const l = ref.current;
    if (!l) return;
    w.top = l.scrollTop;
    w.view = l.clientHeight;
    const now = span(rows.length, tall, w.top, w.view);
    if (now.start !== win.start || now.end !== win.end) draw();
  };
  const keyed = (e: KeyboardEvent<HTMLDivElement>) => {
    const l = ref.current, move = MOVES[e.key];
    const row = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-vi]") : null;
    if (!l || !move || !row || row.parentElement !== l) return;
    e.preventDefault();
    if (!reach(l, w, win, move(Number(row.dataset["vi"]), rows.length - 1, Math.max(1, Math.floor(l.clientHeight / 56))), tall)) draw();
  };
  const pad = (k: string, px: number) => h("div", "vpad", { key: k, "aria-hidden": "true", style: { blockSize: `${px}px` } });
  const shown = rows.slice(win.start, win.end);
  const body = createElement(Across.Provider, { value: false }, createElement(Tiles.Provider, { value: shown }, ...kids(shown)));
  return h("div", pairs ? "list prs" : "list", { ...hooks, ref, style, tabIndex: -1, "data-virtual": "true", onScroll: scroll, onKeyDown: keyed }, pad("~top", win.top), body, pad("~bottom", win.bottom), none);
}
