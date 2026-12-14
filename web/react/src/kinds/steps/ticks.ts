import { type PointerEvent, type RefObject, useContext, useLayoutEffect, useRef, useState } from "react";
import { type Steps, type StepsTick, toneVar, ticksEmpty, ticksKey, ticksName, ticksReading, ticksShown, ticksTappable } from "../../../../src/core/index.ts";
import { type Ctx, Cx } from "../../act.ts";
import { out, sends, urlOf, type V } from "../../draw.ts";
import { h } from "../../h.ts";

const marks = (i: StepsTick) => {
  const tv = toneVar(i.tone);
  return { "data-tone": i.tone ?? undefined, style: tv ? { "--tc": tv } : undefined, "aria-current": i.current === true ? "step" : undefined };
};

function segment(i: StepsTick, n: number, cx: Ctx) {
  const tap = i.tap;
  if (!tap) return h("li", "", { key: n }, h("span", "tqi", marks(i)));
  const url = urlOf(tap);
  const own = { ...marks(i), title: ticksReading(i), "aria-label": ticksReading(i) };
  const x = url ? h("a", "tqi", { ...own, ...out(url) }) : h("button", "tqi", { type: "button", ...own, "data-action": sends(tap), onClick: () => cx.tap(tap) });
  return h("li", "", { key: n }, x);
}

function useTip(box: RefObject<HTMLDivElement | null>, strip: RefObject<HTMLOListElement | null>, tip: RefObject<HTMLElement | null>, at: number, hint: boolean) {
  useLayoutEffect(() => {
    const t = tip.current;
    const seg = strip.current?.children[at];
    const o = box.current;
    if (!t || !seg || !o) return;
    const r = o.getBoundingClientRect();
    const s = seg.getBoundingClientRect();
    t.style.left = `${Math.max(0, Math.min(o.clientWidth - t.offsetWidth, s.left - r.left - o.clientLeft + s.width / 2 - t.offsetWidth / 2))}px`;
    t.style.top = `${s.top - r.top - o.clientTop - t.offsetHeight}px`;
  }, [at, hint]);
}

function scrubbed(strip: RefObject<HTMLOListElement | null>, at: number, n: number, first: number, go: (n: number, on: boolean) => void) {
  const near = (x: number) => {
    const all = Array.from(strip.current?.children ?? []);
    const k = all.findIndex((s) => s.getBoundingClientRect().right >= x);
    return k < 0 ? all.length - 1 : k;
  };
  const focused = () => document.activeElement === strip.current;
  return {
    ref: strip,
    tabIndex: 0,
    onKeyDown: (e: { key: string; preventDefault: () => void }) => {
      const to = ticksKey(e.key, at, n);
      if (to == null) return;
      e.preventDefault();
      go(to, true);
    },
    onFocus: () => go(at, true),
    onBlur: () => go(at, false),
    onPointerDown: (e: PointerEvent<HTMLOListElement>) => go(near(e.clientX), true),
    onPointerMove: (e: PointerEvent<HTMLOListElement>) => go(near(e.clientX), true),
    onPointerLeave: () => go(focused() ? at : first, focused()),
    onPointerUp: (e: PointerEvent<HTMLOListElement>) => e.pointerType !== "mouse" && go(first, false),
  };
}

export function ticks({ b, hooks }: V<Steps>) {
  const cx = useContext(Cx);
  const first = ticksShown(b);
  const [at, setAt] = useState(first);
  const [hint, setHint] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLOListElement>(null);
  const tip = useRef<HTMLElement>(null);
  useTip(box, strip, tip, at, hint);
  const compact = b.compact === true;
  const head = b.title || b.summary ? h("div", "tqh", null, b.title ? h("span", "tqt", null, b.title) : null, b.summary ? h("span", "tqs", null, b.summary) : null) : null;
  const items = b.items ?? [];
  const cls = compact ? "tqk cmp" : "tqk as-surface";
  if (!items.length) return h("div", cls, hooks, head, compact ? null : h("p", "empty", null, ticksEmpty(b)));
  const shown = items[Math.min(at, items.length - 1)];
  const reading = shown ? ticksReading(shown) : "";
  const said = `${ticksName(b)}: ${items.length} segments`;
  const dense = items.length > 12 ? " dense" : "";
  const foot = b.from || b.to ? h("div", "tqf", null, h("span", "", null, b.from ?? ""), h("span", "", null, b.to ?? "")) : null;
  if (ticksTappable(b)) return h("div", cls, hooks, head, h("ol", `tqb tap${dense}`, { "aria-label": said }, ...items.map((i, n) => segment(i, n, cx))), foot);
  const own = { ...scrubbed(strip, at, items.length, first, (n, on) => (setAt(n), setHint(on))), "aria-label": `${said}, ${reading}` };
  const segs = items.map((i, n) => h("li", n === at && hint ? "tqi on" : "tqi", { key: n, ...marks(i) }));
  const tipped = hint ? h("small", "tqq", { ref: tip, "aria-hidden": "true" }, reading) : null;
  return h("div", cls, { ...hooks, ref: box }, head, h("ol", `tqb${dense}`, own, ...segs), compact ? null : h("p", "tqr", { "aria-live": "polite" }, reading), foot, tipped);
}
