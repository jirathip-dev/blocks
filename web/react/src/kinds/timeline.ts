import { createElement, Fragment, type KeyboardEvent, type ReactNode, type RefObject, useContext, useId, useLayoutEffect, useRef, useState } from "react";
import { type DaySpan, type Gesture, type Locale, type Shown, type Tap, type TimeBar, type Timeline, type TimeRow, toneVar, value } from "../../../src/core/index.ts";
import { fitLabels, watchLabels } from "../../../src/bar-labels.ts";
import { anyActions, type BarGrab, barName, barSeries, collectOpen, day, firstFree, hasGestures, iso, lanes, MONTH_NAMES, openParent, parts, timeline as rules, todayDay, WEEKDAYS, words, ZOOM_STEPS } from "../../../src/core/kind/timeline.ts";
import { type Driven, gestured, type Held, held } from "../../../src/gesture.ts";
import { type Ctx, Cx } from "../act.ts";
import { kids } from "../block.ts";
import { badge, tag, type V } from "../draw.ts";
import { h } from "../h.ts";
import { menu } from "../menu.ts";
import { pressable } from "./row.ts";

type Axis = { f: number; t: number; n: number; z: 1 | 2 | 3; live: boolean; today: number | null; lane: () => number };
type Ref = RefObject<HTMLElement | null>;
type Wired = Driven & { tap: (t: Tap) => void; wired: WeakSet<HTMLElement> };
type Wire = (c: Wired) => void;
type FoldState = { key: string | null; menuScope: string | null; isOpen: (id: string, depth: number) => boolean; setOpen: (id: string, open: boolean, depth: number) => void };

const ref = (): Ref => ({ current: null });
const vars = (v: Record<string, number | string>) => ({ style: Object.fromEntries(Object.entries(v).map(([k, n]) => [`--${k}`, n])) });
const clip = (a: number, b: number, x: Axis) => ({ o: Math.max(a, x.f) - x.f, d: Math.min(b, x.t) - Math.max(a, x.f) + 1 });
const label = (month: number, year: number) => {
  const full = MONTH_NAMES[month] ?? "";
  const forms = [full.slice(0, 3), `${full.slice(0, 3)} ${year}`, `${full} ${year}`];
  return h("b", "", null, ...forms.map((t, i) => h("s", "", i < 2 ? { "aria-hidden": "true" } : null, h("i", "", null, t))));
};
const isSpan = (v: unknown): v is DaySpan => typeof v === "object" && v !== null && "start" in v && "end" in v;

function axis(x: Axis, off: Set<number>, aside: string | null): ReactNode {
  const mo: ReactNode[] = [];
  const dy: ReactNode[] = [];
  for (let d = x.f; d <= x.t; ) {
    const { month, year } = parts(d);
    let k = 0;
    while (d + k <= x.t && parts(d + k).month === month) k++;
    mo.push(h("span", "", vars({ k }), label(month, year)));
    d += k;
  }
  for (let d = x.f; d <= x.t; d++) {
    const isToday = x.today === d;
    const { date, weekday } = parts(d);
    const items = x.z === 1 ? [h("b", "", null, String(date)), h("i", "", null, WEEKDAYS[weekday] ?? "")] : x.z === 2 && (weekday === 1 || d === x.f) ? [h("b", "", null, String(date))] : [];
    const cls = [off.has(d) ? "off" : "", isToday ? "today" : ""].filter(Boolean).join(" ");
    dy.push(h("span", cls, isToday ? { "aria-current": "date" } : null, ...items));
  }
  const head = aside !== null ? h("div", "tmlead", null, h("div", "tmc", null), h("div", "tmca", null, aside)) : h("div", "tmc", null);
  return h("div", "tmhd", null, head, h("div", "tmx", null, h("div", "tmm", null, ...mo), h("div", "tmd", null, ...dy)));
}

function shown(ghost: HTMLElement, tag: HTMLElement, home: { o: number; d: number }, to: { o: number; d: number } | null, px: number, text: string) {
  ghost.classList.toggle("on", to !== null);
  ghost.style.transform = to ? `translateX(${(to.o - home.o) * px}px) scaleX(${to.d / home.d})` : "";
  tag.textContent = text;
  tag.classList.toggle("on", text !== "");
  tag.style.transform = to ? `translateX(${(to.o - home.o) * px}px)` : "";
}

function bar(b: Timeline, row: TimeRow, x: TimeBar, y: number, gap: number, ax: Axis, wires: Wire[]): ReactNode[] {
  const [s, e] = [day(x.start) ?? 0, day(x.end) ?? 0];
  const home = clip(s, e, ax);
  const cats = barSeries(x.series);
  const kind = cats.length === 0 ? x.tone : cats.length === 1 ? "cat" : "cats";
  const cls = ["tmb", kind, x.fixed ? "fix" : "", s < ax.f ? "cs" : "", e > ax.t ? "ce" : "", home.d <= 1 && gap >= 2 && x.label ? "out" : ""];
  const [w, ghost, tip, body] = [ref(), ref(), ref(), ref()];
  const move = row.move ?? b.move;
  const stretch = row.stretch ?? b.stretch;
  const movable = ax.live && (move != null || stretch != null) && !x.fixed;
  const grips: ReactNode[] = [];
  const grip = (part: "start" | "end") => {
    const g = ref();
    grips.push(h("span", part === "start" ? "tmgs" : "tmge", { ref: g, role: "button", "aria-label": `${part === "start" ? "Start" : "End"} of ${x.label ?? "bar"}`, tabIndex: stretch ? -1 : undefined }));
    return g;
  };
  const all: [Ref | null, "body" | "start" | "end", Gesture | null | undefined][] = movable
    ? [
        [body, "body", move],
        [stretch != null && ax.z === 1 && s >= ax.f ? grip("start") : null, "start", stretch],
        [stretch != null && ax.z === 1 && e <= ax.t ? grip("end") : null, "end", stretch],
      ]
    : [];
  const own = { ref: body, "aria-label": barName(x), role: movable ? "button" : "listitem", "aria-roledescription": movable ? "bar" : undefined, tabIndex: x.tap || (movable && move) ? -1 : undefined };
  wires.push((c) => {
    const [we, gh, tg, bd] = [w.current, ghost.current, tip.current, body.current];
    if (!we || !gh || !tg || !bd || c.wired.has(bd)) return;
    c.wired.add(bd);
    const tap = x.tap;
    if (tap) {
      bd.addEventListener("click", () => c.tap(tap));
      bd.addEventListener("keydown", (k) => k.key === "Enter" && !k.defaultPrevented && bd.dataset["phase"] !== "previewing" && c.tap(tap));
    }
    for (const [r, part, gesture] of all) {
      const g = r?.current;
      if (!g || !gesture) continue;
      const grab: BarGrab = { bar: x.id, part };
      const item = `${x.id}${part === "body" ? "" : part === "start" ? "<" : ">"}`;
      const show = (span: DaySpan | null) => {
        const [a, z] = span ? [day(span.start) ?? s, day(span.end) ?? e] : [s, e];
        const px = ax.lane() / ax.n;
        const text = span ? words(span.start, span.end) : g.dataset["phase"] === "dragging" ? "no drop here" : "";
        if (part !== "body") return shown(gh, tg, home, span ? clip(a, z, ax) : null, px, text);
        we.style.transform = span ? `translate(${(a - s) * px}px, -3px)` : "";
        shown(gh, tg, home, null, px, text);
        gh.classList.toggle("on", span !== null);
        tg.style.transform = span ? `translateX(${(a - s) * px}px)` : "";
      };
      gestured(g, c, { block: b, gesture, rules, grab, item, reach: (dx) => ({ days: Math.round(dx / (ax.lane() / ax.n)) }), show });
      const heldOut = held(c, { block: b, rules, grab, item });
      if (isSpan(heldOut)) show(heldOut);
      if (ax.z > 1) g.addEventListener("pointerdown", (p) => p.stopImmediatePropagation(), { capture: true });
    }
  });
  const bg = cats.length > 1 ? h("div", "tmbg", { "aria-hidden": "true" }, ...cats.map((k) => h("i", "", vars({ k: `var(--cat-${k})` })))) : null;
  const items = [bg, x.progress != null ? h("i", "tmp", vars({ p: x.progress / 100 })) : null, h("span", "tmbx", null, x.label ?? ""), h("div", "tmbb", own), ...grips];
  const tv = cats.length === 0 ? toneVar(x.tone) : undefined;
  const style: Record<string, number | string> = cats.length === 1 ? { ...home, y, gap, k: `var(--cat-${cats[0]})` } : tv ? { ...home, y, gap, tt: tv } : { ...home, y, gap };
  return [h("div", "tmgh", { ref: ghost, ...vars({ ...home, y }) }), h("div", cls.filter(Boolean).join(" "), { ref: w, ...vars(style) }, ...items), h("span", "tmtag", { ref: tip, ...vars({ o: home.o, y }) })];
}

function draw(b: Timeline, r: TimeRow, ax: Axis, gesture: Gesture, wires: Wire[]): ReactNode[] {
  const [hit, ghost, tip] = [ref(), ref(), ref()];
  const home = { o: 0, d: 1 };
  wires.push((c) => {
    const [ht, gh, tg, lane] = [hit.current, ghost.current, tip.current, hit.current?.parentElement];
    if (!ht || !gh || !tg || !lane || c.wired.has(ht)) return;
    c.wired.add(ht);
    let from: string | null = null;
    ht.addEventListener("pointerdown", (p) => {
      const at = Math.floor((p.clientX - lane.getBoundingClientRect().left) / (ax.lane() / ax.n));
      from = firstFree(b, r) === null ? null : iso(ax.f + at);
    });
    const grab: BarGrab = { row: r.id };
    const show = (span: DaySpan | null) => {
      const to = span ? clip(day(span.start) ?? ax.f, day(span.end) ?? ax.f, ax) : null;
      shown(gh, tg, home, to, ax.lane() / ax.n, span ? words(span.start, span.end) : "");
    };
    const n = lane.children.length;
    gestured(ht, c, { block: b, gesture, rules, grab, item: `row:${r.id}`, reach: (dx) => ({ days: Math.round(dx / (ax.lane() / ax.n)), from }), show });
    tg.after(...Array.from(lane.children).slice(n));
    const heldOut = held(c, { block: b, rules, grab, item: `row:${r.id}` });
    if (isSpan(heldOut)) show(heldOut);
    if (ax.z > 1) ht.addEventListener("pointerdown", (p) => p.stopImmediatePropagation(), { capture: true });
  });
  return [h("div", "tmbb", { ref: hit, "aria-label": `${r.title}, Add a bar`, role: "button", tabIndex: -1 }), h("div", "tmgh st as-surface", { ref: ghost, ...vars({ ...home, y: 0 }) }), h("span", "tmtag", { ref: tip, ...vars({ o: 0, y: 0 }) })];
}

const asideText = (v: Shown, cx: Ctx): string => (typeof v === "object" && "get" in v ? (cx.v.values[v.get] ?? "") : value(v));
const trackDetail = (r: TimeRow, aside: string | null): ReactNode[] =>
  aside !== null && r.fold?.open === true && r.detail?.length ? [h("div", "tmdet", { key: `${r.id}:det` }, ...kids(r.detail))] : [];

function trackMeta(b: Timeline, r: TimeRow, menuScope: string | null, cx: Ctx): ReactNode {
  const flags = r.flags ?? [];
  const rowActs = r.actions ?? [];
  if (flags.length === 0 && rowActs.length === 0) return null;
  const fl = flags.length > 0 ? h("div", "tmfl", null, ...flags.map((f, i) => createElement(Fragment, { key: i }, badge("", f, cx)))) : null;
  const actBar =
    rowActs.length > 0
      ? h(
          "div",
          "tmact",
          null,
          ...rowActs.map((a, i) => {
            const name = menuScope ? `track-${menuScope}-${r.id}` : `track-${r.id}`;
            return a.menu?.length ? menu(name, "⋯", a.menu, "tmam", { block: b.id, said: a.label || "More" }) : pressable(a, i, b.id, cx);
          }),
        )
      : null;
  return h("div", "tmmt", null, fl, actBar);
}

function trackLabel(b: Timeline, r: TimeRow, hasKids: boolean, isOpen: boolean, fold: FoldState, depth: number, cx: Ctx): ReactNode {
  const meta = trackMeta(b, r, fold.menuScope, cx);
  if (!hasKids) return h("div", "tml", null, h("b", "", null, r.title), r.subtitle ? h("span", "", null, r.subtitle) : null, meta);
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowRight" && !isOpen) {
      e.preventDefault();
      fold.setOpen(r.id, true, depth);
    } else if (e.key === "ArrowLeft" && isOpen) {
      e.preventDefault();
      fold.setOpen(r.id, false, depth);
    }
  };
  const caret = h(
    "button",
    "tmcbt",
    {
      type: "button",
      "aria-expanded": String(isOpen),
      "aria-label": r.title,
      "data-fold": r.id,
      "data-fold-key": depth === 0 ? (fold.key ?? undefined) : undefined,
      onClick: () => fold.setOpen(r.id, !isOpen, depth),
      onKeyDown: onKey,
    },
    h("span", "tmcar", { "aria-hidden": "true" }, "▸"),
  );
  const txt = h("div", "tmtxt", null, h("b", "", null, r.title), r.subtitle ? h("span", "", null, r.subtitle) : null);
  return h("div", "tml", null, h("div", "tmtop", null, caret, txt), meta);
}

function asideCell(b: Timeline, r: TimeRow, col: string, cx: Ctx): ReactNode {
  if (!r.aside) return h("div", "tma", null);
  const detail = r.detail ?? [];
  if (detail.length === 0) return h("div", "tma", null, badge("", r.aside, cx));
  const open = r.fold?.open === true;
  const text = asideText(r.aside.text, cx);
  const name = text ? `${r.title}, ${col}, ${text}` : `${r.title}, ${col}`;
  const flip = () => void cx.act({ action: "fold", block: b.id, values: { row: r.id, open: !open } });
  return h("div", "tma", null, h("button", "tmaf", { type: "button", "data-action": "fold", "aria-expanded": String(open), "aria-label": name, onClick: flip }, tag("", r.aside, cx)));
}

function track(b: Timeline, r: TimeRow, ax: Axis, off: Set<number>, aside: string | null, fold: FoldState, cx: Ctx, wires: Wire[], depth: number): ReactNode[] {
  const hasKids = (r.children?.length ?? 0) > 0;
  const isOpen = hasKids && fold.isOpen(r.id, depth);
  const L = lanes(r.bars);
  const marks: ReactNode[] = [];
  for (let d = ax.f; d <= ax.t; d++) {
    if (off.has(d)) marks.push(h("div", "tmo", vars({ o: d - ax.f })));
    else if (ax.z > 1 && parts(d).weekday === 1) marks.push(h("div", "tmk", vars({ o: d - ax.f })));
  }
  const drawG = r.draw ?? b.draw;
  const drawn = drawG && ax.live ? draw(b, r, ax, drawG, wires) : [];
  const bars = r.bars.flatMap((x) => {
    const [s, e] = [day(x.start), day(x.end)];
    if (s === null || e === null || e < ax.f || s > ax.t) return [];
    const y = L.of.get(x.id) ?? 0;
    const next = r.bars.filter((q) => L.of.get(q.id) === y && (day(q.start) ?? 0) > e).map((q) => day(q.start) ?? 0);
    return bar(b, r, x, y, Math.min(...next, ax.t + 1) - Math.min(e, ax.t) - 1, ax, wires);
  });
  const lab = trackLabel(b, r, hasKids, isOpen, fold, depth, cx);
  const lead = aside !== null ? h("div", "tmlead", null, lab, asideCell(b, r, aside, cx)) : lab;
  const attrs = { key: r.id, "data-track": r.id, ...(depth > 0 ? vars({ depth }) : null) };
  const nowLine = ax.today !== null ? h("div", "tmnow", { ...vars({ o: ax.today - ax.f }), "aria-hidden": "true" }) : null;
  const row = h("div", depth > 0 ? "tmr tmch" : "tmr", attrs, lead, h("div", "tmn", { ...vars({ rows: L.n }), role: "list", "aria-label": r.title }, ...marks, ...drawn, ...bars, nowLine));
  const nested = hasKids && isOpen ? (r.children ?? []).flatMap((ch) => track(b, ch, ax, off, aside, fold, cx, wires, depth + 1)) : [];
  return [row, ...trackDetail(r, aside), ...nested];
}

function rove(root: HTMLElement) {
  const stops = () => Array.from(root.querySelectorAll<HTMLElement>("[data-grab]"));
  const focus = (e: FocusEvent) => {
    if (!(e.target instanceof HTMLElement) || !e.target.dataset["grab"]) return;
    const at = e.target;
    for (const s of stops()) s.tabIndex = s === at || (at.classList.contains("tmbb") && s.parentElement === at.parentElement) ? 0 : -1;
  };
  const key = (e: KeyboardEvent | globalThis.KeyboardEvent) => {
    const all = stops();
    const i = e.target instanceof HTMLElement ? all.indexOf(e.target) : -1;
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (e.defaultPrevented || i < 0 || by === undefined) return;
    all[Math.min(all.length - 1, Math.max(0, i + by))]?.focus();
    e.preventDefault();
  };
  root.addEventListener("focusin", focus);
  root.addEventListener("keydown", key);
  return () => {
    root.removeEventListener("focusin", focus);
    root.removeEventListener("keydown", key);
  };
}

function makeAxis(b: Timeline, px: number | null, grid: Ref, locale?: Locale | null): { ax: Axis | null; on: boolean; z: 1 | 2 | 3 } {
  const [f, t] = [day(b.from), day(b.to)];
  const on = hasGestures(b);
  const z: 1 | 2 | 3 = px === null || px >= 24 ? 1 : px >= 12 ? 2 : 3;
  const ax: Axis | null = f === null || t === null || t < f || b.tracks.length === 0 ? null : { f, t, n: t - f + 1, z, live: on, today: todayDay(b, locale), lane: () => grid.current?.querySelector<HTMLElement>(".tmn")?.offsetWidth ?? 1 };
  return { ax, on, z };
}

function gridWrap(b: Timeline, ax: Axis, px: number | null, k: string, wrap: Ref, grid: Ref, fold: FoldState, cx: Ctx, wires: Wire[]): ReactNode {
  const aside = b.aside?.label ?? null;
  const off = new Set((b.off ?? []).flatMap((d) => day(d) ?? []));
  const wcls = ["tmw", aside !== null ? "tmas" : "", anyActions(b.tracks) ? "tmacts" : ""].filter(Boolean).join(" ");
  const body = h("div", "tmg", { ref: grid }, axis(ax, off, aside), ...b.tracks.flatMap((r) => track(b, r, ax, off, aside, fold, cx, wires, 0)));
  return h("div", wcls, { key: k, ref: wrap, "data-fold-one": fold.key ?? undefined, style: { "--n": ax.n, ...(px === null ? null : { "--day": `${px}px` }) } }, body);
}

/// A timeline as the HTML renderer draws one; `move`, `stretch` and `draw` run on the same gesture driver, wired from refs.
export function timeline({ b, hooks }: V<Timeline>) {
  const cx = useContext(Cx);
  const live = useRef(cx);
  live.current = cx;
  const keep = useRef(new Map<string, Held>());
  const wired = useRef(new WeakSet<HTMLElement>());
  const done = useRef(new WeakSet<Wire[]>());
  const [root, wrap, grid] = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const [px, setPx] = useState<number | null>(null);
  const one = b.fold === "one";
  const foldKey = one && b.id ? b.id : null;
  const uid = useId();
  const menuScope = b.id ? null : uid;
  const [localOne, setLocalOne] = useState<string | null>(() => (one ? openParent(b.tracks) : null));
  const [openMany, setOpenMany] = useState<Set<string>>(() => collectOpen(b.tracks));
  const openOne = foldKey && Object.prototype.hasOwnProperty.call(cx.state, foldKey) ? (typeof cx.state[foldKey] === "string" ? cx.state[foldKey] : null) : localOne;
  const fold: FoldState = {
    key: foldKey,
    menuScope,
    isOpen: (id, depth) => (one && depth === 0 ? openOne === id : openMany.has(id)),
    setOpen: (id, open, depth) => {
      if (one && depth === 0) {
        const next = open ? id : null;
        setLocalOne(next);
        if (foldKey) cx.put(foldKey, next);
      } else {
        setOpenMany((prev) => {
          const next = new Set(prev);
          if (open) next.add(id);
          else next.delete(id);
          return next;
        });
      }
    },
  };
  const { ax, on, z } = makeAxis(b, px, grid, cx.locale);
  const foldSig = `${openOne ?? ""}|${[...openMany].sort().join(",")}`;
  const k = JSON.stringify([b, px, cx.locale.today ?? null]);
  const wires: Wire[] = [];
  useLayoutEffect(() => (root.current ? rove(root.current) : undefined), []);
  useLayoutEffect(() => (root.current ? watchLabels(root.current) : undefined), []);
  useLayoutEffect(() => {
    if (done.current.has(wires)) return;
    done.current.add(wires);
    const c: Wired = { act: (a) => live.current.act(a), tap: (x) => live.current.tap(x), held: keep.current, wired: wired.current };
    for (const w of wires) w(c);
    const first = root.current?.querySelector<HTMLElement>("[data-grab]");
    if (first && !root.current?.querySelector<HTMLElement>('[data-grab][tabindex="0"]')) first.tabIndex = 0;
    if (root.current) fitLabels(root.current);
  }, [k, foldSig]);
  const head = h("div", "tmh", null, h("span", "tmt", null, b.title ?? ""), on && z > 1 ? h("span", "tmq", null, "zoom in to drag") : null, ax ? zooms(ax, px, setPx, wrap, grid) : null);
  const inner = ax ? gridWrap(b, ax, px, k, wrap, grid, fold, cx, wires) : h("div", "tme", null, b.empty ?? "Nothing scheduled");
  return h("div", `tm z${z}`, { ...hooks, ref: root }, head, inner);
}

function zooms(ax: Axis, px: number | null, set: (p: number | null) => void, wrap: Ref, grid: Ref): ReactNode {
  const fit = () => Math.min(48, Math.max(24, ((wrap.current?.clientWidth ?? 0) - (grid.current?.querySelector<HTMLElement>(".tmlead,.tml")?.offsetWidth ?? 200)) / ax.n));
  const now = () => px ?? fit();
  const zoom = (name: string, label: string, to: () => number | null, end: boolean) => h("button", "", { type: "button", "aria-label": name, disabled: end || undefined, onClick: () => set(to()) }, label);
  return h(
    "div",
    "tmz",
    null,
    zoom("zoom out", "−", () => ZOOM_STEPS.find((s) => s < now()) ?? 4, px === 4),
    zoom("fit to width", "fit", () => null, px === null),
    zoom("zoom in", "+", () => [...ZOOM_STEPS].reverse().find((s) => s > now()) ?? 48, px === 48),
  );
}
