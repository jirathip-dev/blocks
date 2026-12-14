import { createContext, createElement, useContext, useEffect, useLayoutEffect, useRef } from "react";
import { type Block, fill, hits, type List, type Row, said } from "../../../src/core/index.ts";
import { list as rules } from "../../../src/core/kind/list.ts";
import { gestured } from "../../../src/gesture.ts";
import { scrollFade } from "../../../src/fade.ts";
import { Cx } from "../act.ts";
import { kids } from "../block.ts";
import { btn, emptyView, type V } from "../draw.ts";
import { word } from "../fields/_view.ts";
import { h } from "../h.ts";
import { drawn } from "../../../src/core/stack.ts";
import { feed } from "./row/feed.ts";

const rec = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
/// The rows a list draws as its own tiles: a row among them wears the surface finish.
export const Tiles = createContext<readonly unknown[]>([]);
/// Whether the rows drawn are a top row's tiles.
export const Across = createContext(false);

/// A list: its rows, or with `style: "feed"` its rows down one rail.
export function list(p: V<List>) {
  if (p.b.style === "feed" && p.b.rows.some((r) => r.type === "row")) return createElement(feed, { ...p, compact: p.b.density === "compact" });
  return createElement(rows, p);
}

function rows({ b, hooks }: V<List>) {
  const cx = useContext(Cx);
  const ref = useRef<HTMLDivElement>(null);
  const act = useRef(cx.act);
  act.current = cx.act;
  useEffect(() => (b.across && ref.current ? scrollFade(ref.current, "x") : undefined), [b.across]);
  useLayoutEffect(() => {
    const l = ref.current;
    const g = b.reorder;
    if (!l || !g) return;
    const drawn = () => Array.from(l.children).filter((e) => e instanceof HTMLElement);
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
  }, [b]);
  const s = cx.seek[b.id ?? ""];
  const rows = s?.q ? b.rows.filter((r) => hits(said(r), s.q)) : b.rows;
  const none = s?.q && !s.n ? h("div", "lsm sm", null, fill(word(cx, "nomatch"), { q: s.q }), " ", btn(word(cx, "clear"), "", undefined, undefined, { onClick: () => cx.put(s.name, "") })) : null;
  const empty = !b.rows.length && b.empty ? emptyView(b.empty, cx, b.id) : null;
  const wide = Math.max(0, ...b.rows.filter((r): r is Block & Row => r.type === "row").map((r) => drawn(r.figure)));
  const pairs = b.style === "pairs";
  const faces = wide > 1 ? { "--faces": String(wide) } : undefined;
  const style = pairs ? { "--cols": String(Math.min(3, Math.max(1, b.columns ?? 2))) } : faces;
  const across = b.across ? "list across" : "list";
  const tiles = createElement(Across.Provider, { value: !!b.across }, createElement(Tiles.Provider, { value: rows }, ...kids(rows)));
  return h("div", pairs ? "list prs" : across, { ...hooks, ref, style }, empty, tiles, none);
}
