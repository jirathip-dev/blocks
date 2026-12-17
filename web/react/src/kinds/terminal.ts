import { type ClipboardEvent, type FormEvent, type KeyboardEvent, useContext, useEffect, useLayoutEffect, useRef } from "react";
import type { TermEvent, TermRow, TermRun, TermSize, Terminal } from "../../../src/core/index.ts";
import { face, fit, outbox, pen, post, pressed, SETTLE_MS, type TermOutbox, typed, usedRows } from "../../../src/core/kind/terminal.ts";
import { type Ctx, Cx } from "../act.ts";
import { out, type V } from "../draw.ts";
import { h } from "../h.ts";

const run = (r: TermRun, i: number) => {
  const look = { key: i, className: face(r) || undefined, style: pen(r) };
  return r.link ? h("a", "", { ...look, ...out(r.link) }, r.text) : h("span", "", look, r.text);
};

const row = (r: TermRow, i: number) => h("div", "txr", { key: i }, ...r.runs.map(run));

type Live = { b: Terminal; cx: Ctx; box: TermOutbox; due: boolean; following: boolean; end: number; sent?: TermSize; settle: number; asked?: string };

const same = (a: TermSize | undefined, b: TermSize | undefined) => a?.cols === b?.cols && a?.rows === b?.rows;

export function terminal({ b, hooks }: V<Terminal>) {
  const cx = useContext(Cx);
  const view = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const live = useRef<Live>({ b, cx, box: outbox(), due: false, following: true, end: 0, settle: 0 });
  live.current.b = b;
  live.current.cx = cx;

  const send = (events: TermEvent[] | undefined): void => {
    const { b: t, cx: c, box: o } = live.current;
    if (!events || !t.input) return;
    const answer = (ok: boolean) => send(post(o, { answer: ok ? "ok" : "failed" }));
    c.act({ action: t.input, block: t.id ?? undefined, values: { events } }).then(answer, () => answer(false));
  };
  const push = (e: TermEvent): void => {
    const l = live.current;
    post(l.box, { event: e });
    if (l.due) return;
    l.due = true;
    queueMicrotask(() => {
      l.due = false;
      send(post(l.box, { frame: true }));
    });
  };
  const fitted = (): TermSize | undefined => {
    const [v, g] = [view.current, grid.current];
    const first = g?.querySelector(".txr");
    if (!v || !g || !first) return;
    return fit(v.clientWidth, v.clientHeight, g.getBoundingClientRect().width / live.current.b.cols, first.getBoundingClientRect().height);
  };
  const refit = (from: TermSize | undefined): void => {
    const f = fitted();
    if (!f || same(f, from)) return;
    live.current.sent = f;
    push({ on: "resize", ...f });
  };

  const scrolled = useFollow(view, live, refit);

  const all = [...(b.history ?? []), ...b.rows];
  const shape = b.cursor.shape && b.cursor.shape !== "block" ? b.cursor.shape : undefined;
  const caret = h("i", "txc", { key: "c", style: { "--row": (b.history?.length ?? 0) + b.cursor.row, "--col": b.cursor.col }, "data-shape": shape, "data-hidden": b.cursor.hidden === true ? "" : undefined });
  const focus = () => getSelection()?.isCollapsed !== false && box.current?.focus({ preventScroll: true });
  const scroller = h("div", "txv", { ref: view, style: { "--rows": b.rows.length }, onScroll: scrolled, onClick: b.input ? focus : undefined }, h("div", "txg", { ref: grid, style: { "--cols": b.cols, "--used-rows": usedRows(b) } }, ...all.map(row), caret));
  return h("div", b.input ? "term" : "term ro", hooks, scroller, b.input ? typing(b, box, push, refit) : h("div", "txo", null, "Read only"));
}

function useFollow(view: { current: HTMLDivElement | null }, live: { current: Live }, refit: (from: TermSize | undefined) => void) {
  useLayoutEffect(() => {
    const v = view.current;
    if (v) v.scrollTop = live.current.following ? v.scrollHeight : v.scrollHeight - live.current.end;
  });
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    const l = live.current;
    const watch = new ResizeObserver(() => {
      if (l.following) v.scrollTop = v.scrollHeight;
      if (!l.b.input) return;
      clearTimeout(l.settle);
      l.settle = window.setTimeout(() => refit(l.sent), SETTLE_MS);
    });
    watch.observe(v);
    return () => {
      watch.disconnect();
      clearTimeout(l.settle);
    };
  }, []);

  return () => {
    const [v, l] = [view.current, live.current];
    if (!v) return;
    l.following = v.scrollTop + v.clientHeight >= v.scrollHeight - 1;
    l.end = v.scrollHeight - v.scrollTop;
    const e = l.b.earlier;
    if (v.scrollTop > 0 || !e || l.asked === e.cursor) return;
    l.asked = e.cursor;
    void l.cx.act({ action: e.action, block: l.b.id ?? undefined, values: { cursor: e.cursor } }).then((ok) => void (ok || delete l.asked));
  };
}

function typing(b: Terminal, box: { current: HTMLTextAreaElement | null }, push: (e: TermEvent) => void, refit: (from: TermSize) => void) {
  const text = () => {
    const t = box.current?.value ?? "";
    if (box.current) box.current.value = "";
    if (t) push({ on: "text", text: t });
  };
  const focused = () => {
    push({ on: "focus" });
    refit({ cols: b.cols, rows: b.rows.length });
  };
  const key = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing || e.key === "Process" || e.key === "Dead") return;
    const t = typed(pressed(e, /Mac|iPhone|iPad/.test(navigator.platform)));
    if (t?.on !== "key") return;
    e.preventDefault();
    push(t);
  };
  const input = (e: FormEvent) => !(e.nativeEvent instanceof InputEvent && e.nativeEvent.isComposing) && text();
  const paste = (e: ClipboardEvent) => {
    e.preventDefault();
    const t = e.clipboardData.getData("text/plain");
    if (t) push({ on: "paste", text: t });
  };
  return h("textarea", "txk", {
    ref: box,
    "aria-label": `Type in ${b.title}`,
    autoCapitalize: "off",
    autoComplete: "off",
    autoCorrect: "off",
    spellCheck: false,
    onFocus: focused,
    onBlur: () => push({ on: "blur" }),
    onKeyDown: key,
    onInput: input,
    onCompositionEnd: text,
    onPaste: paste,
  });
}
