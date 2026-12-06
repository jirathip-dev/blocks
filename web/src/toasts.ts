import type { Toast } from "./gen/types.ts";
import { btn, el, h } from "./render/dom.ts";
import { line } from "./render/kind/toast.ts";

/// Sends a toast's undo from its button; false: it was not sent (a confirm said no) or failed.
export type Undo = (b: HTMLElement) => Promise<boolean>;
/// A pending toast's answer: its toast (none: the pending one just goes) and that toast's undo.
export type Settle = (t: Toast | null, undo?: Undo) => void;
type Item = { t: Toast; undo?: Undo | undefined; pending?: boolean };
type Timer = ReturnType<typeof setTimeout>;
type Shown = { e: HTMLElement; more: HTMLElement; item: Item; timer?: Timer | undefined; hover: boolean; focus: boolean; drag: boolean; min?: Timer | undefined; next?: Item | null | undefined };

const WAIT = 3;
const GAP = 160;
const TICK = 1000;
const PEND = 400;
const HOLD = 600;
const FLING = 0.5;
const SWIPE = 0.4;
const LIFT = 8;
const life = (i: Item) => (i.pending || i.t.tone === "bad" ? 0 : i.t.undo ? 8000 : i.t.tone === "warn" ? 6000 : 4000);

function undoing(b: HTMLElement, send: Undo, sent: () => void) {
  const label = b.textContent ?? "";
  b.onclick = async () => {
    if (b.hasAttribute("aria-busy")) return;
    b.replaceChildren(h("span", "", `${label}…`));
    if (await send(b)) return sent();
    b.replaceChildren(h("span", "", label));
  };
}

function clock(s: Shown, ms: number, end: () => void): Timer {
  const fill = el("b");
  const k = h("span", "tsk", fill);
  k.setAttribute("aria-hidden", "true");
  s.e.append(k);
  let left = ms;
  return setInterval(() => {
    if (s.hover || s.focus || s.drag) return;
    left -= TICK;
    fill.setAttribute("style", `--left:${Math.max(0, left / ms)}`);
    if (left <= 0) end();
  }, TICK);
}

function dress(s: Shown, item: Item, done: (e: HTMLElement) => void) {
  clearInterval(s.timer);
  s.item = item;
  const { e, more } = s;
  const { t, undo } = item;
  const f = line(t, "");
  e.className = f.className;
  e.setAttribute("role", t.tone === "bad" ? "alert" : "status");
  e.setAttribute("aria-label", t.title);
  const parts = [...Array.from(f.childNodes), more];
  if (!item.pending) {
    const u = t.undo && undo ? btn(t.undo.label || "undo") : el("span");
    if (t.undo && undo) undoing(u, undo, () => done(e));
    const x = btn("×", "tsc");
    x.setAttribute("aria-label", "dismiss");
    x.onclick = () => done(e);
    parts.push(u, x);
  }
  e.replaceChildren(...parts);
  const ms = life(item);
  s.timer = ms ? clock(s, ms, () => done(e)) : undefined;
}

function swipe(s: Shown, done: (e: HTMLElement) => void) {
  const { e } = s;
  let at: number | undefined;
  let y0 = 0;
  let dy = 0;
  let speed = 0;
  let last = { y: 0, t: 0 };
  const back = () => {
    at = undefined;
    s.drag = false;
    e.classList.remove("drag");
    e.removeAttribute("style");
  };
  e.onpointerdown = (ev) => {
    if (s.item.pending || (ev.target instanceof Element && ev.target.closest("button"))) return;
    at = ev.pointerId;
    y0 = ev.clientY;
    dy = 0;
    speed = 0;
    last = { y: 0, t: ev.timeStamp };
    s.drag = true;
    e.classList.add("drag");
    e.setPointerCapture(ev.pointerId);
  };
  e.onpointermove = (ev) => {
    if (ev.pointerId !== at) return;
    const d = ev.clientY - y0;
    dy = d >= 0 ? d : Math.max(d / 3, -LIFT);
    speed = (d - last.y) / Math.max(1, ev.timeStamp - last.t);
    last = { y: d, t: ev.timeStamp };
    e.setAttribute("style", `transform:translateY(${dy}px);opacity:${1 - Math.max(0, dy) / (e.offsetHeight || 1) / 2}`);
  };
  e.onpointerup = (ev) => {
    if (ev.pointerId !== at) return;
    const height = e.offsetHeight || 1;
    const out = dy > height * SWIPE || speed > FLING;
    back();
    if (!out) return;
    e.setAttribute("style", `transform:translateY(${height}px);opacity:0`);
    setTimeout(() => done(e), GAP);
  };
  e.onpointercancel = (ev) => ev.pointerId === at && back();
}

type Queue = { box: HTMLElement; waiting: Item[]; cur?: Shown | undefined; gap?: Timer | undefined; made: number };

function count(q: Queue) {
  if (!q.cur) return;
  const n = q.waiting.length;
  q.cur.more.textContent = n ? `+${n}` : "";
  if (n) q.cur.more.setAttribute("aria-label", `${n} more`);
  else q.cur.more.removeAttribute("aria-label");
}

function drop(q: Queue) {
  clearInterval(q.cur?.timer);
  clearTimeout(q.cur?.min);
  q.cur?.e.remove();
  q.cur = undefined;
}

function done(q: Queue, e: HTMLElement) {
  if (q.cur?.e !== e) return;
  drop(q);
  if (q.waiting.length) q.gap = setTimeout(() => next(q), GAP);
}

function next(q: Queue) {
  q.gap = undefined;
  const item = q.waiting.shift();
  if (item) show(q, item);
}

function show(q: Queue, item: Item) {
  const e = el("div");
  const s: Shown = { e, more: el("span", "tsn"), item, hover: false, focus: false, drag: false };
  const close = (x: HTMLElement) => done(q, x);
  e.onpointerenter = () => (s.hover = true);
  e.onpointerleave = () => (s.hover = false);
  e.addEventListener("focusin", () => (s.focus = true));
  e.addEventListener("focusout", () => (s.focus = false));
  e.onkeydown = (ev) => ev.key === "Escape" && !s.item.pending && close(e);
  swipe(s, close);
  dress(s, item, close);
  q.cur = s;
  q.box.replaceChildren(e);
  count(q);
  if (item.pending)
    s.min = setTimeout(() => {
      s.min = undefined;
      if (s.next !== undefined) settle(q, s, s.next);
    }, HOLD);
}

function settle(q: Queue, s: Shown, item: Item | null) {
  s.next = undefined;
  if (!item) return done(q, s.e);
  const [w, ht] = [s.e.offsetWidth || 1, s.e.offsetHeight || 1];
  dress(s, item, (x) => done(q, x));
  s.e.setAttribute("style", `--sx:${w / (s.e.offsetWidth || 1)};--sy:${ht / (s.e.offsetHeight || 1)}`);
  s.e.classList.remove("tsm");
  void s.e.offsetWidth;
  s.e.classList.add("tsm");
  count(q);
}

function put(q: Queue, id: string | null | undefined, item: Item | null): boolean {
  if (!id) return false;
  if (q.cur?.item.t.id === id) {
    if (q.cur.min) q.cur.next = item;
    else settle(q, q.cur, item);
    return true;
  }
  const at = q.waiting.findIndex((w) => w.t.id === id);
  if (at < 0) return false;
  q.waiting.splice(at, 1, ...(item ? [item] : []));
  count(q);
  return true;
}

function add(q: Queue, item: Item, first = false) {
  if (first || (!q.cur && q.gap === undefined)) {
    drop(q);
    clearTimeout(q.gap);
    q.gap = undefined;
    return show(q, item);
  }
  if (put(q, item.t.id, item)) return;
  q.waiting.push(item);
  if (q.waiting.length > WAIT) {
    const old = q.waiting.findIndex((w) => w.t.tone !== "bad");
    q.waiting.splice(Math.max(0, old), 1);
  }
  count(q);
}

const titled = (t: Toast, undo?: Undo): Item => ({ t: t.title ? t : { ...t, title: "Done" }, undo });

/// The answers' toasts: one shown at a time over the screen, at most `WAIT` waiting, each gone after its tone's time; a toast whose id is shown or waiting replaces it in place.
export function toasts(): { box: HTMLElement; say(t: Toast, undo?: Undo, first?: boolean): void; pend(title?: string): Settle; close(): void } {
  const q: Queue = { box: el("div", "tsts"), waiting: [], made: 0 };
  q.box.setAttribute("aria-live", "polite");
  return {
    box: q.box,
    say(t, undo, first = false) {
      add(q, titled(t, undo), first);
    },
    pend(title = "Working…") {
      const id = `\u0000${++q.made}`;
      let up = false;
      const wait = setTimeout(() => {
        up = true;
        add(q, { t: { id, title, tone: "working" }, pending: true });
      }, PEND);
      return (t, undo) => {
        clearTimeout(wait);
        const item = t && titled(t, undo);
        if (up && put(q, id, item)) return;
        if (item) add(q, item);
      };
    },
    close() {
      drop(q);
      clearTimeout(q.gap);
      q.box.remove();
    },
  };
}
