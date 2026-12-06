import { colour, fit, isTerminal, outbox, post, type Press, type TermOutbox, typed } from "../../core/kind/terminal.ts";
import type { Block, TermColour, TermEvent, TermRow, TermRun, TermSize, Terminal } from "../../gen/types.ts";
import type { Ctx } from "../ctx.ts";
import { el, h, href } from "../dom.ts";

type Live = { b: Terminal; act: Ctx["act"]; box: TermOutbox; due: boolean; sent?: TermSize; settle?: number; asked?: string; following: boolean; rows: string[] };

const lives = new WeakMap<HTMLElement, Live>();
const NAMES: Record<string, string> = {
  Enter: "enter",
  Tab: "tab",
  Escape: "esc",
  Backspace: "backspace",
  Delete: "delete",
  Insert: "insert",
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  Home: "home",
  End: "end",
  PageUp: "page-up",
  PageDown: "page-down",
};
const SETTLE_MS = 300;

const paint = (c: TermColour | null | undefined, none: string) => {
  if (c == null) return none;
  const v = colour(c);
  return v.startsWith("--") ? `var(${v})` : v;
};

function pen(r: TermRun): string {
  const [fg, bg] = [paint(r.fg, "var(--fg)"), paint(r.bg, "")];
  const [color, back] = r.inverse ? [bg || "var(--bg)", fg] : [r.fg == null ? "" : fg, bg];
  return [color && `color:${color}`, back && `background:${back}`, r.cells != null && `--w:${r.cells}`].filter(Boolean).join(";");
}

const face = (r: TermRun) => [r.bold && "txb", r.italic && "txi", r.underline && "txu", r.cells != null && "txw"].filter(Boolean).join(" ");

function run(r: TermRun): HTMLElement {
  const e = r.link ? href(el("a"), r.link) : el("span");
  e.className = face(r);
  const s = pen(r);
  if (s) e.setAttribute("style", s);
  e.textContent = r.text;
  return e;
}

const row = (r: TermRow) => h("div", "txr", ...r.runs.map(run));

function cursor(e: HTMLElement, b: Terminal): void {
  e.style.setProperty("--row", String((b.history?.length ?? 0) + b.cursor.row));
  e.style.setProperty("--col", String(b.cursor.col));
  if (b.cursor.shape && b.cursor.shape !== "block") e.dataset["shape"] = b.cursor.shape;
  else delete e.dataset["shape"];
  e.toggleAttribute("data-hidden", b.cursor.hidden === true);
}

function rows(grid: HTMLElement, live: Live, b: Terminal): void {
  const all = [...(b.history ?? []), ...b.rows];
  const json = all.map((r) => JSON.stringify(r.runs));
  const cur = grid.querySelector<HTMLElement>(".txc") ?? grid.appendChild(el("i", "txc"));
  const els = Array.from(grid.querySelectorAll(":scope > .txr"));
  json.forEach((j, i) => {
    const r = all[i];
    const old = els[i];
    if (!r || (old && live.rows[i] === j)) return;
    if (old) old.replaceWith(row(r));
    else cur.before(row(r));
  });
  els.slice(all.length).forEach((e) => e.remove());
  live.rows = json;
  cursor(cur, b);
  grid.style.setProperty("--cols", String(b.cols));
  grid.parentElement?.style.setProperty("--rows", String(b.rows.length));
}

function send(live: Live, events: TermEvent[] | undefined): void {
  if (!events || !live.b.input) return;
  const answer = (ok: boolean) => send(live, post(live.box, { answer: ok ? "ok" : "failed" }));
  live.act({ action: live.b.input, block: live.b.id ?? undefined, values: { events } }).then(answer, () => answer(false));
}

function push(live: Live, e: TermEvent): void {
  post(live.box, { event: e });
  if (live.due) return;
  live.due = true;
  queueMicrotask(() => {
    live.due = false;
    send(live, post(live.box, { frame: true }));
  });
}

function fitted(view: HTMLElement): TermSize | undefined {
  const [grid, first] = [view.querySelector<HTMLElement>(".txg"), view.querySelector<HTMLElement>(".txr")];
  const cols = Number(grid?.style.getPropertyValue("--cols"));
  if (!grid || !first || !cols) return undefined;
  return fit(view.clientWidth, view.clientHeight, grid.getBoundingClientRect().width / cols, first.getBoundingClientRect().height);
}

const same = (a: TermSize | undefined, b: TermSize | undefined) => a?.cols === b?.cols && a?.rows === b?.rows;

function resized(live: Live, view: HTMLElement): void {
  clearTimeout(live.settle);
  live.settle = window.setTimeout(() => {
    const f = fitted(view);
    if (!f || same(f, live.sent)) return;
    live.sent = f;
    push(live, { on: "resize", ...f });
  }, SETTLE_MS);
}

const apple = () => /Mac|iPhone|iPad/.test(navigator.platform);

function pressed(e: KeyboardEvent): Press {
  const k = NAMES[e.key] ?? (/^F([1-9]|1[0-2])$/.test(e.key) ? e.key.toLowerCase() : e.key);
  return { key: k, ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, meta: e.metaKey, apple: apple() };
}

function typing(root: HTMLElement, view: HTMLElement, live: Live, b: Terminal): void {
  const box = el("textarea", "txk");
  box.setAttribute("aria-label", `Type in ${b.title}`);
  Object.assign(box, { autocapitalize: "off", autocomplete: "off", spellcheck: false });
  box.setAttribute("autocorrect", "off");
  box.addEventListener("focus", () => {
    push(live, { on: "focus" });
    const f = fitted(view);
    if (!f || same(f, { cols: live.b.cols, rows: live.b.rows.length })) return;
    live.sent = f;
    push(live, { on: "resize", ...f });
  });
  box.addEventListener("blur", () => push(live, { on: "blur" }));
  box.addEventListener("keydown", (e) => {
    if (e.isComposing || e.key === "Process" || e.key === "Dead") return;
    const t = typed(pressed(e));
    if (t?.on !== "key") return;
    e.preventDefault();
    push(live, t);
  });
  const text = () => {
    const t = box.value;
    box.value = "";
    if (t) push(live, { on: "text", text: t });
  };
  box.addEventListener("input", (e) => !(e instanceof InputEvent && e.isComposing) && text());
  box.addEventListener("compositionend", text);
  box.addEventListener("paste", (e) => {
    e.preventDefault();
    const t = e.clipboardData?.getData("text/plain") ?? "";
    if (t) push(live, { on: "paste", text: t });
  });
  view.addEventListener("click", () => getSelection()?.isCollapsed !== false && box.focus({ preventScroll: true }));
  root.append(box);
}

function earlier(live: Live, view: HTMLElement): void {
  live.following = view.scrollTop + view.clientHeight >= view.scrollHeight - 1;
  const e = live.b.earlier;
  if (view.scrollTop > 0 || !e || live.asked === e.cursor) return;
  live.asked = e.cursor;
  void live.act({ action: e.action, block: live.b.id ?? undefined, values: { cursor: e.cursor } }).then((ok) => void (ok || delete live.asked));
}

/// A terminal: its rows and history in one scroller, the cursor, and what is typed sent as its `input` action.
export function terminal(b: Terminal, c: Ctx): HTMLElement {
  const root = el("div", b.input ? "term" : "term ro");
  const grid = el("div", "txg");
  const view = h("div", "txv", grid);
  root.append(view);
  const live: Live = { b, act: c.act, box: outbox(), due: false, following: true, rows: [] };
  lives.set(root, live);
  rows(grid, live, b);
  if (!b.input) root.append(h("div", "txo", "Read only"));
  view.addEventListener("scroll", () => earlier(live, view));
  new ResizeObserver(() => {
    if (live.following) view.scrollTop = view.scrollHeight;
    if (live.b.input) resized(live, view);
  }).observe(view);
  if (b.input) typing(root, view, live, b);
  return root;
}

/// Draws terminal `block` into the element `terminal` drew, changed rows only; false when its title or input changed and it must be drawn again.
export function sync(root: HTMLElement, block: Block): boolean {
  const live = lives.get(root);
  const [view, grid] = [root.querySelector<HTMLElement>(".txv"), root.querySelector<HTMLElement>(".txg")];
  if (!live || !view || !grid || !isTerminal(block) || block.title !== live.b.title || block.input !== live.b.input) return false;
  const end = view.scrollHeight - view.scrollTop;
  live.b = block;
  rows(grid, live, block);
  view.scrollTop = live.following ? view.scrollHeight : view.scrollHeight - end;
  return true;
}
