import type { Column, Table, TableDensity } from "./gen/types.ts";
import { chunks, clampWidth, WIDTH_MAX, WIDTH_MIN } from "./core/kind/table.ts";
import { word } from "./core/text.ts";

/// Innermost start and end pinned column ids.
export type PinEdges = { start: string | null; end: string | null };

const pinClass = { start: " pin-s", end: " pin-e" } as const;

/// A pinned column's classes: ` pin-s` / ` pin-e`, plus ` pin-s-edge` / ` pin-e-edge` on the innermost pin.
export function pin(c: Column, edges?: PinEdges): string {
  if (!c.pin) return "";
  const edge = c.pin === "start" ? edges?.start === c.id && " pin-s-edge" : edges?.end === c.id && " pin-e-edge";
  return `${pinClass[c.pin]}${edge || ""}`;
}

/// Pinned classes for a header band spanning `run` against `edges`.
export function bandPin(run: Column[], edges: PinEdges): string {
  const side = run[0]?.pin;
  if (!side || !run.every((c) => c.pin === side)) return "";
  if (side === "start" && run.some((c) => c.id === edges.start)) return `${pinClass.start} pin-s-edge`;
  if (side === "end" && run.some((c) => c.id === edges.end)) return `${pinClass.end} pin-e-edge`;
  return pinClass[side];
}

/// The density toolbar button label for `d`.
export const densityLabel = (d: TableDensity, lang: string | null | undefined) => (d === "default" ? word(lang, "density") : word(lang, "densityAt", { d: word(lang, d).toLowerCase() }));

/// CSS width string from an explicit pixel width or fallback character width.
export function colWidthCss(px: number | null | undefined, fallbackCh?: number | null): string | undefined {
  if (px != null) return `${px}px`;
  return fallbackCh ? `${fallbackCh}ch` : undefined;
}

/// Slides table rows smoothly into `order` during a drag-reorder preview.
export function slideRows(b: Table, box: Element | null, order: string[] | null, g: string): void {
  const trs = Array.from(box?.querySelectorAll<HTMLElement>("tbody>tr") ?? []);
  const [, all] = chunks(order ?? [], (i) => b.rows.some((r) => r.id === i && r.group));
  const lifted = order ? (all.find((c) => c[0] === g) ?? [g]) : [];
  let y = trs[0]?.offsetTop ?? 0;
  for (const e of trs) {
    e.style.transform = "";
    e.classList.toggle("lift", lifted.includes(e.dataset["id"] ?? ""));
  }
  for (const e of (order ?? []).flatMap((id) => trs.find((t) => t.dataset["id"] === id) ?? [])) {
    e.style.transform = `translateY(${y - e.offsetTop}px)`;
    y += e.offsetHeight;
  }
}

type EdgeSet = { off: Set<number>; startEdge: number | null; endEdge: number | null };

function colIndexOf(tr: HTMLTableRowElement, target: HTMLTableCellElement): number {
  let at = 0;
  for (const c of Array.from(tr.cells)) {
    if (c === target) return at;
    at += c.colSpan;
  }
  return -1;
}

function pinState(wrap: HTMLElement | null, t: HTMLTableElement): EdgeSet {
  const off = new Set<number>();
  const rows = t.tHead?.rows;
  const head = rows && rows.length ? rows[rows.length - 1] : null;
  if (!head) return { off, startEdge: null, endEdge: null };
  const cells = Array.from(head.cells);
  const starts: { idx: number; w: number }[] = [];
  const ends: { idx: number; w: number }[] = [];
  let idx = 0;
  for (const c of cells) {
    if (c.classList.contains("pin-s")) starts.push({ idx, w: c.offsetWidth });
    if (c.classList.contains("pin-e")) ends.push({ idx, w: c.offsetWidth });
    idx += c.colSpan;
  }
  const endsRev = [...ends].reverse();
  const wide = wrap ? wrap.clientWidth : 0;
  const overflows = wide > 0 && t.scrollWidth > wide + 1;
  if (overflows && starts.length + ends.length > 0) {
    const budget = wide * 0.5;
    let used = 0;
    const kept = new Set<number>();
    const order = [starts[0], endsRev[0], ...starts.slice(1), ...endsRev.slice(1)].filter((x): x is { idx: number; w: number } => x !== undefined);
    for (const item of order) {
      if (used + item.w <= budget) {
        kept.add(item.idx);
        used += item.w;
      } else {
        off.add(item.idx);
      }
    }
  }
  const activeStart = starts.filter((s) => !off.has(s.idx));
  const activeEnd = ends.filter((e) => !off.has(e.idx));
  return {
    off,
    startEdge: activeStart.length ? (activeStart[activeStart.length - 1]?.idx ?? null) : null,
    endEdge: activeEnd[0]?.idx ?? null,
  };
}

function syncRowPins(tr: HTMLTableRowElement, st: EdgeSet) {
  let at = 0;
  for (const c of Array.from(tr.cells)) {
    const span = c.colSpan;
    const indices: number[] = [];
    for (let k = 0; k < span; k += 1) indices.push(at + k);
    at += span;
    const isStart = c.classList.contains("pin-s");
    const isEnd = c.classList.contains("pin-e");
    if (!isStart && !isEnd) continue;
    const released = indices.every((i) => st.off.has(i));
    c.classList.toggle("pin-off", released);
    c.classList.toggle("pin-s-edge", isStart && !released && st.startEdge !== null && indices.includes(st.startEdge));
    c.classList.toggle("pin-e-edge", isEnd && !released && st.endEdge !== null && indices.includes(st.endEdge));
  }
}

function scrollEdges(wrap: HTMLElement) {
  wrap.dataset["scroll"] = "live";
  const max = Math.max(0, (wrap.scrollWidth || 0) - (wrap.clientWidth || 0));
  if (max <= 1) {
    delete wrap.dataset["scrollStart"];
    delete wrap.dataset["scrollEnd"];
    return;
  }
  const rtl = typeof getComputedStyle === "function" && getComputedStyle(wrap).direction === "rtl";
  const fromStart = rtl ? Math.abs(wrap.scrollLeft) : wrap.scrollLeft;
  const fromEnd = max - fromStart;
  if (fromStart > 1) wrap.dataset["scrollStart"] = "true";
  else delete wrap.dataset["scrollStart"];
  if (fromEnd > 1) wrap.dataset["scrollEnd"] = "true";
  else delete wrap.dataset["scrollEnd"];
}

export function stick(t: HTMLTableElement) {
  if (!("rows" in t)) return;
  const wrap = t.closest(".tbw");
  const holder = wrap instanceof HTMLElement ? wrap : null;
  const st = pinState(holder, t);
  for (const tr of Array.from(t.rows)) {
    syncRowPins(tr, st);
    const lay = (all: HTMLTableCellElement[], cls: string) =>
      all.reduce((x, e) => {
        if (e.classList.contains(cls) && !e.classList.contains("pin-off")) e.style.setProperty("--at", `${x}px`);
        return x + e.offsetWidth;
      }, 0);
    lay(Array.from(tr.cells), "pin-s");
    lay(Array.from(tr.cells).reverse(), "pin-e");
  }
  if (holder) scrollEdges(holder);
}

/// Observes resize and horizontal scroll on a table wrapper and returns a cleanup callback.
export function observePins(wrap: HTMLElement, t: HTMLTableElement): () => void {
  if (!("rows" in t)) return () => {};
  const onScroll = () => scrollEdges(wrap);
  const onResize = () => stick(t);
  stick(t);
  wrap.addEventListener("scroll", onScroll, { passive: true });
  const ro = new ResizeObserver(onResize);
  ro.observe(t);
  ro.observe(wrap);
  return () => {
    wrap.removeEventListener("scroll", onScroll);
    ro.disconnect();
  };
}

/// Deterministic `aria-valuenow` estimate for a column resize handle.
export const colWidthValue = (c: Column, px?: number) => px ?? (c.width ? clampWidth(c.width * 8) : 120);

function applyColWidth(t: HTMLTableElement, colIdx: number, px: number | null, fallbackCh?: number) {
  const cols = t.querySelectorAll("colgroup > col");
  const colEl = cols[colIdx];
  if (colEl instanceof HTMLElement) colEl.style.width = colWidthCss(px, fallbackCh) ?? "";
  for (const tr of Array.from(t.rows)) {
    if (tr.classList.contains("tbbd") || tr.classList.contains("tbmo")) continue;
    let at = 0;
    for (const c of Array.from(tr.cells)) {
      if (at === colIdx && c.colSpan === 1) {
        if (px !== null) {
          c.classList.add("w", "rw");
          c.style.setProperty("--w", `${px}px`);
        } else if (fallbackCh) {
          c.classList.add("w");
          c.classList.remove("rw");
          c.style.setProperty("--w", `${fallbackCh}ch`);
        } else {
          c.classList.remove("w", "rw");
          c.style.removeProperty("--w");
        }
        break;
      }
      at += c.colSpan;
    }
  }
  stick(t);
}

function contentWidth(cell: HTMLTableCellElement): number {
  const cs = getComputedStyle(cell);
  const pad = (Number.parseFloat(cs.paddingLeft) || 0) + (Number.parseFloat(cs.paddingRight) || 0);
  const range = document.createRange();
  let inner = 0;
  for (const node of Array.from(cell.childNodes)) {
    if (node instanceof HTMLElement && node.classList.contains("tbrs")) continue;
    if (node instanceof HTMLElement) {
      if (node.scrollWidth > node.clientWidth + 1) inner += node.scrollWidth;
      else if (getComputedStyle(node).display === "block") {
        range.selectNodeContents(node);
        inner += range.getBoundingClientRect().width;
      } else inner += Math.max(node.scrollWidth, node.getBoundingClientRect().width);
    } else if (node.textContent && node.textContent.trim()) {
      range.selectNodeContents(node);
      inner += range.getBoundingClientRect().width;
    }
  }
  return Math.ceil(inner + pad + 8);
}

function measureAutoFit(t: HTMLTableElement, th: HTMLTableCellElement): number {
  const tr = th.parentElement;
  if (!(tr instanceof HTMLTableRowElement)) return 120;
  const colIdx = colIndexOf(tr, th);
  if (colIdx < 0) return 120;
  let best = WIDTH_MIN;
  for (const row of Array.from(t.rows)) {
    if (row.classList.contains("tbbd") || row.classList.contains("tbmo")) continue;
    let at = 0;
    for (const c of Array.from(row.cells)) {
      if (at === colIdx && c.colSpan === 1) {
        best = Math.max(best, contentWidth(c));
        break;
      }
      at += c.colSpan;
    }
  }
  return clampWidth(best);
}

/// Auto-fits a column on double-click or Enter, resetting to schema/auto width if already fitted.
export function autoFitResize(t: HTMLTableElement, th: HTMLTableCellElement, currentPx: number | null, onCommit: (px: number | null) => void) {
  const fit = measureAutoFit(t, th);
  if (currentPx !== null && Math.abs(currentPx - fit) <= 2) onCommit(null);
  else onCommit(fit);
}

/// Runs an interactive pointer drag to resize a column header, with Escape cancel and live `stick()` sync.
export function startResize(e: PointerEvent, handle: HTMLElement, startPx: number | null, fallbackCh: number | undefined, onCommit: (px: number | null) => void) {
  if (e.button !== 0) return;
  const th = handle.closest("th");
  const tr = th?.parentElement;
  const t = th?.closest("table");
  if (!(th instanceof HTMLTableCellElement) || !(tr instanceof HTMLTableRowElement) || !(t instanceof HTMLTableElement)) return;
  const colIdx = colIndexOf(tr, th);
  if (colIdx < 0) return;
  e.preventDefault();
  e.stopPropagation();
  const initial = startPx ?? Math.round(th.getBoundingClientRect().width || 120);
  const dir = getComputedStyle(t).direction === "rtl" ? -1 : 1;
  const wrap = t.closest(".tbw");
  const guideH = Math.min(t.offsetHeight, wrap instanceof HTMLElement ? wrap.clientHeight : t.offsetHeight);
  handle.dataset["resizing"] = "true";
  handle.style.setProperty("--guide-h", `${guideH}px`);
  let live = initial;
  let moved = false;
  const done = (save: boolean) => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    window.removeEventListener("keydown", onKey);
    delete handle.dataset["resizing"];
    handle.style.removeProperty("--guide-h");
    if (save && moved) onCommit(live);
    else if (!save) applyColWidth(t, colIdx, startPx, fallbackCh);
  };
  const onMove = (ev: PointerEvent) => {
    moved = true;
    live = clampWidth(initial + (ev.clientX - e.clientX) * dir);
    handle.setAttribute("aria-valuenow", String(live));
    handle.setAttribute("aria-valuetext", `${live} px`);
    applyColWidth(t, colIdx, live, fallbackCh);
  };
  const onUp = () => done(true);
  const onCancel = () => done(false);
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      done(false);
    }
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  window.addEventListener("keydown", onKey);
}

/// Handles keyboard resizing (`ArrowLeft`/`ArrowRight`, `Shift`, `Enter`, `Home`) on a column resize separator.
export function keyResize(e: KeyboardEvent, handle: HTMLElement, currentPx: number | null, onCommit: (px: number | null) => void) {
  const th = handle.closest("th");
  const t = th?.closest("table");
  if (!(th instanceof HTMLTableCellElement) || !(t instanceof HTMLTableElement)) return;
  const base = currentPx ?? Math.round(th.getBoundingClientRect().width || 120);
  const rtl = getComputedStyle(t).direction === "rtl";
  const step = e.shiftKey ? 48 : 16;
  if (e.key === "ArrowRight") {
    e.preventDefault();
    onCommit(clampWidth(base + (rtl ? -step : step)));
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    onCommit(clampWidth(base + (rtl ? step : -step)));
  } else if (e.key === "Enter") {
    e.preventDefault();
    autoFitResize(t, th, currentPx, onCommit);
  } else if (e.key === "Home") {
    e.preventDefault();
    onCommit(null);
  }
}

/// Resize separator ARIA bounds (`min`, `max`).
export const RESIZE_BOUNDS = { min: String(WIDTH_MIN), max: String(WIDTH_MAX) } as const;
