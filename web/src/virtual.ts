/// The rows drawn past each edge of the view, so a fast scroll never shows a gap.
export const OVERSCAN = 8;

/// The rows mounted, `start` to before `end`, with the space the rows above and below them take.
export type Span = { start: number; end: number; top: number; bottom: number };

/// The span of `n` rows, row `i` `height(i)` tall, to mount for a view `view` tall scrolled to `at`: the rows in view and `OVERSCAN` either side.
export function span(n: number, height: (i: number) => number, at: number, view: number): Span {
  let y = 0, i = 0;
  while (i < n && y + height(i) <= at) y += height(i++);
  const first = i;
  while (i < n && y < at + view) y += height(i++);
  const start = Math.max(0, first - OVERSCAN), end = Math.min(n, i + OVERSCAN);
  let top = 0, bottom = 0;
  for (let k = 0; k < start; k++) top += height(k);
  for (let k = end; k < n; k++) bottom += height(k);
  return { start, end, top, bottom };
}

/// `px` when measured, else the window's height, 0 where there is no window (a server render).
export const viewHeight = (px: number): number => px || (typeof innerHeight === "number" ? innerHeight : 0);

/// The offset of row `i` from the first row's top.
export function offset(i: number, height: (i: number) => number): number {
  let y = 0;
  for (let k = 0; k < i; k++) y += height(k);
  return y;
}

/// Each row's measured height by key, `guess` for a row not yet drawn.
export class Heights {
  private readonly seen = new Map<string, number>();
  private readonly guess: number;
  constructor(guess: number) {
    this.guess = guess;
  }

  of(key: string): number {
    return this.seen.get(key) ?? this.guess;
  }

  measure(rows: readonly { key: string; e: HTMLElement }[], at: number, top: number): number {
    let y = top, grew = 0;
    for (const { key, e } of rows) {
      const h = e.offsetHeight;
      if (!h) continue;
      const was = this.of(key);
      if (y + was <= at) grew += h - was;
      this.seen.set(key, h);
      y += was;
    }
    return grew;
  }
}

/// A list's rows drawn windowed in their own scroll: what draws again on a scroll or a resize and moves the focus to a row.
export type Window = { draw: () => void; go: (i: number) => void };

export const MOVES: Record<string, (at: number, last: number, page: number) => number> = {
  ArrowDown: (at, last) => Math.min(last, at + 1),
  ArrowUp: (at) => Math.max(0, at - 1),
  PageDown: (at, last, page) => Math.min(last, at + page),
  PageUp: (at, _, page) => Math.max(0, at - page),
  Home: () => 0,
  End: (_, last) => last,
};

const FOCUSABLE = "a[href],button,input,select,textarea,[tabindex]";

/// Focuses row `e`, or the first control in it.
export const focusRow = (e: HTMLElement | null | undefined) => (e?.matches(FOCUSABLE) ? e : (e?.querySelector<HTMLElement>(FOCUSABLE) ?? e))?.focus({ preventScroll: true });

function order(head: HTMLElement, rows: readonly { e: HTMLElement }[]): void {
  let at: HTMLElement = head;
  for (const { e } of rows) {
    if (at.nextSibling !== e) at.after(e);
    at = e;
  }
}

function steer(box: HTMLElement, count: () => number, guess: number, go: (i: number) => void): void {
  box.addEventListener("keydown", (e) => {
    const move = MOVES[e.key];
    const row = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-vi]") : null;
    if (!move || !row || row.parentElement !== box) return;
    e.preventDefault();
    go(move(Number(row.dataset["vi"]), count() - 1, Math.max(1, Math.floor(box.clientHeight / guess))));
  });
}

/// Draws only the rows of `box` in its view between two spacers: `keys()` names every row, `make(i)` draws row `i` (a row drawn and still in view is kept), `spacer()` and `size()` make and size the space for the rest; the arrow, Page and Home/End keys move the focus from row to row, scrolling the one they reach into view.
export function windowing(box: HTMLElement, o: { keys: () => readonly string[]; make: (i: number) => HTMLElement; spacer: () => HTMLElement; size: (e: HTMLElement, px: number) => void; guess: number }): Window {
  const hs = new Heights(o.guess);
  const [head, tail] = [o.spacer(), o.spacer()];
  box.prepend(head);
  head.after(tail);
  let drawn = new Map<string, HTMLElement>();
  let last = "";
  const tall = (keys: readonly string[]) => (i: number) => hs.of(keys[i] ?? "");
  const draw = (force = false) => {
    const keys = o.keys();
    const s = span(keys.length, tall(keys), box.scrollTop, viewHeight(box.clientHeight));
    const mark = `${s.start}:${s.end}:${keys.length}`;
    if (!force && mark === last) return;
    last = mark;
    const now = new Map<string, HTMLElement>();
    const rows: { key: string; e: HTMLElement }[] = [];
    for (let i = s.start; i < s.end; i++) {
      const key = keys[i] ?? `#${i}`;
      const e = drawn.get(key) ?? o.make(i);
      e.dataset["vi"] = String(i);
      now.set(key, e);
      rows.push({ key, e });
    }
    const focus = document.activeElement;
    for (const [k, e] of drawn) if (!now.has(k)) e.remove();
    drawn = now;
    order(head, rows);
    if (focus instanceof HTMLElement && !focus.isConnected) box.focus({ preventScroll: true });
    const grew = hs.measure(rows, box.scrollTop, s.top);
    if (grew) box.scrollTop += grew;
    o.size(head, offset(s.start, tall(keys)));
    o.size(tail, offset(keys.length, tall(keys)) - offset(s.end, tall(keys)));
  };
  const go = (i: number) => {
    const keys = o.keys(), h = tall(keys), y = offset(i, h);
    if (y < box.scrollTop) box.scrollTop = y;
    else if (y + h(i) > box.scrollTop + box.clientHeight) box.scrollTop = y + h(i) - box.clientHeight;
    draw(true);
    focusRow(drawn.get(keys[i] ?? ""));
  };
  box.tabIndex = -1;
  box.addEventListener("scroll", () => draw(), { passive: true });
  steer(box, () => o.keys().length, o.guess, go);
  if (typeof ResizeObserver === "function") new ResizeObserver(() => draw(true)).observe(box);
  draw(true);
  return { draw: () => draw(true), go };
}
