import type { TableRow } from "../gen/types.ts";
import { drawn } from "../core/kind/table.ts";
import { windowed } from "../core/windowed.ts";
import { stick } from "../pin.ts";
import { offset, span, viewHeight } from "../virtual.ts";
import { el, h } from "./dom.ts";
import { body, cellAt, type Shown, type View } from "./kind/table.ts";

const lines = (d: Shown): number[] => {
  const seen = new Set(drawn(d.rows));
  return d.rows.flatMap((r, i) => (seen.has(r) ? [i] : []));
};

export const spanOf = (d: Shown) => (d.handles ? 1 : 0) + (d.pick ? 1 : 0) + d.cols.length + (d.ed ? 1 : 0);

function pad(d: Shown, px: number): HTMLElement {
  const td = el("td");
  td.colSpan = spanOf(d);
  td.style.blockSize = `${px}px`;
  const tr = h("tr", "tbv-pad", td);
  tr.setAttribute("aria-hidden", "true");
  return tr;
}

const heads = (v: View) => (v.b.bands?.length ? 2 : 1);

export function frame(v: View, d: Shown): void {
  const all = lines(d);
  if (!windowed(v.b.virtualize, v.b.rows.length)) return void (v.win = null);
  v.win = span(all.length, (k) => v.st.hs.of(d.rows[all[k] ?? 0]?.id ?? ""), v.st.top, viewHeight(v.st.view));
}

function mounted(v: View): void {
  const wrap = v.box.querySelector<HTMLElement>(".tbw"), t = wrap?.querySelector("table"), d = v.d, w = v.win;
  if (!wrap || !t || !d || !w) return;
  const rows = Array.from(t.querySelectorAll<HTMLElement>("tbody>tr[data-id]")).map((e) => ({ key: e.dataset["id"] ?? "", e }));
  const grew = v.st.hs.measure(rows, v.st.top, w.top);
  if (grew) wrap.scrollTop += grew;
  const all = lines(d), h = (k: number) => v.st.hs.of(d.rows[all[k] ?? 0]?.id ?? "");
  const [top, bottom] = [offset(w.start, h), offset(all.length, h) - offset(w.end, h)];
  const pads = t.querySelectorAll<HTMLElement>("tbody>tr.tbv-pad>td");
  if (w.top && pads[0]) pads[0].style.blockSize = `${top}px`;
  const last = pads[pads.length - 1];
  if (w.bottom && last) last.style.blockSize = `${bottom}px`;
  if (d.cols.some((x) => x.pin)) stick(t);
}

function scrolled(v: View, wrap: HTMLElement): void {
  const t = wrap.querySelector("table"), tb = t?.querySelector("tbody"), d = v.d;
  if (!t || !tb || !d) return;
  v.st.top = Math.max(0, wrap.getBoundingClientRect().top - tb.getBoundingClientRect().top);
  v.st.view = wrap.clientHeight;
  const was = v.win;
  frame(v, d);
  if (was && v.win && was.start === v.win.start && was.end === v.win.end) return;
  const focus = document.activeElement, nb = body(v, d);
  const mo = tb.querySelector("tr.tbmo");
  if (mo) nb.append(mo);
  tb.replaceWith(nb);
  mounted(v);
  if (!(focus instanceof HTMLElement) || focus.isConnected) return;
  const cell = v.st.cur && focus.tagName === "TD" ? cellAt(v, v.st.cur) : undefined;
  if (!cell) return wrap.focus({ preventScroll: true });
  cell.tabIndex = 0;
  cell.focus({ preventScroll: true });
}

export function reveal(v: View, row: string): void {
  const wrap = v.box.querySelector<HTMLElement>(".tbw"), d = v.d, w = v.win;
  if (!wrap || !d || !w) return;
  const all = lines(d), k = all.findIndex((i) => d.rows[i]?.id === row);
  if (k < 0 || (k >= w.start && k < w.end && cellRow(v, row))) return;
  const h = (n: number) => v.st.hs.of(d.rows[all[n] ?? 0]?.id ?? "");
  const head = wrap.querySelector("thead")?.offsetHeight ?? 0;
  wrap.scrollTop = Math.max(0, offset(k, h) + head - Math.max(0, (wrap.clientHeight - h(k)) / 2));
  scrolled(v, wrap);
}

const cellRow = (v: View, row: string) => Array.from(v.box.querySelectorAll<HTMLElement>("tbody>tr[data-id]")).some((tr) => tr.dataset["id"] === row);

export function windowPort(v: View, d: Shown, port: HTMLElement, t: HTMLTableElement): void {
  if (!v.win) return void delete v.box.dataset["virtual"];
  v.box.dataset["virtual"] = "true";
  t.setAttribute("aria-rowcount", String(lines(d).length + heads(v)));
  port.tabIndex = 0;
  port.setAttribute("aria-label", v.b.title ?? "Table");
  port.addEventListener("scroll", () => scrolled(v, port), { passive: true });
  if (typeof ResizeObserver === "function") new ResizeObserver(() => ((v.st.view = port.clientHeight), scrolled(v, port))).observe(port);
  port.scrollTop = v.st.top + (t.tHead?.offsetHeight ?? 0);
  mounted(v);
}

export function windowRows(v: View, d: Shown, out: HTMLElement, draw: (i: number, r: TableRow) => HTMLElement[]): void {
  const all = lines(d), win = v.win;
  const row = (k: number) => {
    const i = all[k] ?? 0, r = d.rows[i];
    if (!r) return;
    const trs = draw(i, r);
    if (win) trs[0]?.setAttribute("aria-rowindex", String(k + 1 + heads(v)));
    out.append(...trs);
  };
  if (win) {
    if (win.top) out.append(pad(d, win.top));
    for (let k = win.start; k < win.end; k++) row(k);
    if (win.bottom) out.append(pad(d, win.bottom));
  } else all.forEach((_, k) => row(k));
}
