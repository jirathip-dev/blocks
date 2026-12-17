import { cloneElement, isValidElement, type ReactNode, type UIEvent, useLayoutEffect } from "react";
import type { TableRow } from "../../src/core/index.ts";
import { drawn } from "../../src/core/kind/table.ts";
import { windowed } from "../../src/core/windowed.ts";
import { offset, span, type Span, viewHeight } from "../../src/virtual.ts";
import { type Attrs, h } from "./h.ts";
import type { Shown, View } from "./kinds/table.ts";

export function reveal(v: View, d: Shown, row: string): void {
  const win = v.win, k = v.lines.findIndex((i) => d.rows[i]?.id === row);
  if (!win || k < 0 || (k >= win.start && k < win.end)) return;
  const h = tall(v, d);
  v.st.top = Math.max(0, offset(k, h) - Math.max(0, (viewHeight(v.st.view) - h(k)) / 2));
  v.st.jump = true;
  v.win = span(v.lines.length, h, v.st.top, viewHeight(v.st.view));
}

const lines = (d: Shown): number[] => {
  const seen = new Set(drawn(d.rows));
  return d.rows.flatMap((r, i) => (seen.has(r) ? [i] : []));
};

const heads = (v: View) => (v.b.bands?.length ? 2 : 1);

const tall = (v: View, d: Shown) => (k: number) => v.st.hs.of(d.rows[v.lines[k] ?? 0]?.id ?? "");

function pad(d: Shown, key: string, px: number): ReactNode {
  const span = (d.handles ? 1 : 0) + (d.pick ? 1 : 0) + d.cols.length + (d.ed ? 1 : 0);
  return h("tr", "tbv-pad", { key, "aria-hidden": "true" }, h("td", "", { colSpan: span, style: { blockSize: `${px}px` } }));
}

export function useWindow(v: View, d: Shown): { port: { tabIndex: number; "aria-label": string; onScroll: (e: UIEvent<HTMLDivElement>) => void } | null; count: number | undefined } {
  const { b, st } = v;
  v.lines = lines(d);
  if (windowed(b.virtualize, b.rows.length)) v.win = span(v.lines.length, tall(v, d), st.top, viewHeight(st.view));
  const moved = (win: Span, top: number) => {
    const now = span(v.lines.length, tall(v, d), top, st.view);
    return now.start !== win.start || now.end !== win.end || Math.abs(now.top - win.top) > 1 || Math.abs(now.bottom - win.bottom) > 1;
  };
  useLayoutEffect(() => {
    const port = v.box.current?.querySelector<HTMLElement>(".tbw"), win = v.win;
    if (!port || !win) return;
    if (st.jump) {
      st.jump = false;
      port.scrollTop = st.top + (port.querySelector("thead")?.offsetHeight ?? 0);
    }
    const rows = Array.from(port.querySelectorAll<HTMLElement>("tbody>tr[data-id]"), (e) => ({ key: e.dataset["id"] ?? "", e }));
    const grew = st.hs.measure(rows, st.top, win.top);
    if (grew) port.scrollTop += grew;
    st.view = port.clientHeight;
    if (moved(win, st.top)) v.draw();
  });
  const win = v.win;
  if (!win) return { port: null, count: undefined };
  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    const port = e.currentTarget, tb = port.querySelector("tbody");
    if (!tb) return;
    st.top = Math.max(0, port.getBoundingClientRect().top - tb.getBoundingClientRect().top);
    st.view = port.clientHeight;
    if (moved(win, st.top)) v.draw();
  };
  return { port: { tabIndex: 0, "aria-label": b.title ?? "Table", onScroll }, count: v.lines.length + heads(v) };
}

export function windowRows(v: View, d: Shown, draw: (i: number, r: TableRow) => ReactNode[]): ReactNode[] {
  const win = v.win;
  const row = (k: number) => {
    const i = v.lines[k] ?? 0, r = d.rows[i];
    if (!r) return [];
    const [tr, ...rest] = draw(i, r);
    return [win && isValidElement<Attrs>(tr) ? cloneElement(tr, { "aria-rowindex": k + 1 + heads(v) }) : tr, ...rest];
  };
  return win ? [win.top ? pad(d, "~top", win.top) : null, ...Array.from({ length: win.end - win.start }, (_, n) => row(win.start + n)).flat(), win.bottom ? pad(d, "~bottom", win.bottom) : null] : v.lines.flatMap((_, k) => row(k));
}
