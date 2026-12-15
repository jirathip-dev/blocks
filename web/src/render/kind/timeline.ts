import { fitLabels, watchLabels } from "../../bar-labels.ts";
import { anyActions, type BarGrab, barName, barSeries, collectOpen, day, firstFree, hasGestures, iso, lanes, MONTH_NAMES, openParent, parts, timeline as rules, todayDay, WEEKDAYS, words, ZOOM_STEPS } from "../../core/kind/timeline.ts";
import { toneVar, value } from "../../core/text.ts";
import type { DaySpan, Gesture, Locale, Shown, TimeBar, Timeline, TimeRow } from "../../gen/types.ts";
import { gestured, held } from "../../gesture.ts";
import { acts } from "../act.ts";
import { badge, tag } from "../badge.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { el, h } from "../dom.ts";
import { menu } from "../menu.ts";
import { pressable } from "./row.ts";

type Axis = { f: number; t: number; n: number; z: 1 | 2 | 3; live: boolean; today: number | null; lane: () => number };
type FoldState = { one: boolean; key: string | null; menuScope: string | null; isOpen: (id: string, depth: number) => boolean; setOpen: (id: string, open: boolean, depth: number) => void };
let unnamedMenu = 0;

const vars = (e: HTMLElement, v: Record<string, number | string>) => {
  e.style.cssText += Object.entries(v)
    .map(([k, n]) => `--${k}:${n};`)
    .join("");
  return e;
};
const clip = (a: number, b: number, x: Axis) => ({ o: Math.max(a, x.f) - x.f, d: Math.min(b, x.t) - Math.max(a, x.f) + 1 });
const label = (month: number, year: number) => {
  const full = MONTH_NAMES[month] ?? "";
  const forms = [full.slice(0, 3), `${full.slice(0, 3)} ${year}`, `${full} ${year}`].map((t) => h("s", "", h("i", "", t)));
  for (const s of forms.slice(0, 2)) s.setAttribute("aria-hidden", "true");
  return h("b", "", ...forms);
};
const isSpan = (v: unknown): v is DaySpan => typeof v === "object" && v !== null && "start" in v && "end" in v;

function axis(x: Axis, off: Set<number>, aside: string | null): HTMLElement {
  const mo = el("div", "tmm");
  const dy = el("div", "tmd");
  for (let d = x.f; d <= x.t; ) {
    const { month, year } = parts(d);
    let k = 0;
    while (d + k <= x.t && parts(d + k).month === month) k++;
    mo.append(vars(h("span", "", label(month, year)), { k }));
    d += k;
  }
  for (let d = x.f; d <= x.t; d++) {
    const isToday = x.today === d;
    const c = el("span", [off.has(d) ? "off" : "", isToday ? "today" : ""].filter(Boolean).join(" "));
    if (isToday) c.setAttribute("aria-current", "date");
    const { date, weekday } = parts(d);
    if (x.z === 1) c.append(h("b", "", String(date)), h("i", "", WEEKDAYS[weekday] ?? ""));
    else if (x.z === 2 && (weekday === 1 || d === x.f)) c.append(h("b", "", String(date)));
    dy.append(c);
  }
  const head = aside !== null ? h("div", "tmlead", el("div", "tmc"), h("div", "tmca", aside)) : el("div", "tmc");
  return h("div", "tmhd", head, h("div", "tmx", mo, dy));
}

function shown(ghost: HTMLElement, tag: HTMLElement, home: { o: number; d: number }, to: { o: number; d: number } | null, px: number, text: string) {
  ghost.classList.toggle("on", to !== null);
  ghost.style.transform = to ? `translateX(${(to.o - home.o) * px}px) scaleX(${to.d / home.d})` : "";
  tag.textContent = text;
  tag.classList.toggle("on", text !== "");
  tag.style.transform = to ? `translateX(${(to.o - home.o) * px}px)` : "";
}

function barWrap(x: TimeBar, s: number, e: number, home: { o: number; d: number }, y: number, gap: number, ax: Axis): HTMLElement {
  const cats = barSeries(x.series);
  const kind = cats.length === 0 ? x.tone : cats.length === 1 ? "cat" : "cats";
  const cls = ["tmb", kind, x.fixed ? "fix" : "", s < ax.f ? "cs" : "", e > ax.t ? "ce" : "", home.d <= 1 && gap >= 2 && x.label ? "out" : ""];
  const tv = cats.length === 0 ? toneVar(x.tone) : undefined;
  const style: Record<string, number | string> = cats.length === 1 ? { ...home, y, gap, k: `var(--cat-${cats[0]})` } : tv ? { ...home, y, gap, tt: tv } : { ...home, y, gap };
  const w = vars(el("div", cls.filter(Boolean).join(" ")), style);
  if (cats.length > 1) {
    const bg = el("div", "tmbg");
    bg.setAttribute("aria-hidden", "true");
    for (const k of cats) bg.append(vars(el("i"), { k: `var(--cat-${k})` }));
    w.append(bg);
  }
  if (x.progress != null) w.append(vars(el("i", "tmp"), { p: x.progress / 100 }));
  return w;
}

function bar(b: Timeline, r: TimeRow, x: TimeBar, y: number, gap: number, ax: Axis, c: Ctx, lane: HTMLElement) {
  const [s, e] = [day(x.start) ?? 0, day(x.end) ?? 0];
  const home = clip(s, e, ax);
  const w = barWrap(x, s, e, home, y, gap, ax);
  const ghost = vars(el("div", "tmgh"), { ...home, y });
  const tag = vars(el("span", "tmtag"), { o: home.o, y });
  const body = el("div", "tmbb");
  body.setAttribute("aria-label", barName(x));
  w.append(h("span", "tmbx", x.label ?? ""), body);
  lane.append(ghost, w, tag);
  const move = r.move ?? b.move;
  const stretch = r.stretch ?? b.stretch;
  const movable = ax.live && (move != null || stretch != null) && !x.fixed;
  body.setAttribute("role", movable ? "button" : "listitem");
  if (movable) body.setAttribute("aria-roledescription", "bar");
  if (x.tap) {
    body.tabIndex = -1;
    body.addEventListener("click", () => c.tap(x.tap));
    body.addEventListener("keydown", (k) => k.key === "Enter" && !k.defaultPrevented && body.dataset["phase"] !== "previewing" && c.tap(x.tap));
  }
  if (!movable) return;
  const grip = (part: "start" | "end") => {
    const g = el("span", part === "start" ? "tmgs" : "tmge");
    g.setAttribute("role", "button");
    g.setAttribute("aria-label", `${part === "start" ? "Start" : "End"} of ${x.label ?? "bar"}`);
    w.append(g);
    return g;
  };
  const all: [HTMLElement | null, "body" | "start" | "end", Gesture | null | undefined][] = [
    [body, "body", move],
    [stretch != null && ax.z === 1 && s >= ax.f ? grip("start") : null, "start", stretch],
    [stretch != null && ax.z === 1 && e <= ax.t ? grip("end") : null, "end", stretch],
  ];
  for (const [g, part, gesture] of all) {
    if (!g || !gesture) continue;
    const grab: BarGrab = { bar: x.id, part };
    const item = `${x.id}${part === "body" ? "" : part === "start" ? "<" : ">"}`;
    const show = (span: DaySpan | null) => {
      const [a, z] = span ? [day(span.start) ?? s, day(span.end) ?? e] : [s, e];
      const px = ax.lane() / ax.n;
      const text = span ? words(span.start, span.end) : g.dataset["phase"] === "dragging" ? "no drop here" : "";
      if (part !== "body") return shown(ghost, tag, home, span ? clip(a, z, ax) : null, px, text);
      w.style.transform = span ? `translate(${(a - s) * px}px, -3px)` : "";
      shown(ghost, tag, home, null, px, text);
      ghost.classList.toggle("on", span !== null);
      tag.style.transform = span ? `translateX(${(a - s) * px}px)` : "";
    };
    g.tabIndex = -1;
    gestured(g, c, { block: b, gesture, rules, grab, item, reach: (dx) => ({ days: Math.round(dx / (ax.lane() / ax.n)) }), show });
    const out = held(c, { block: b, rules, grab, item });
    if (isSpan(out)) show(out);
    if (ax.z > 1) g.addEventListener("pointerdown", (p) => p.stopImmediatePropagation(), { capture: true });
  }
}

const asideText = (v: Shown): string => (typeof v === "object" && "get" in v ? "" : value(v));
const trackDetail = (b: Timeline, r: TimeRow, c: Ctx): HTMLElement[] =>
  b.aside && r.fold?.open === true && r.detail?.length ? [h("div", "tmdet", ...kids(r.detail, c))] : [];

function trackMeta(b: Timeline, r: TimeRow, menuScope: string | null, c: Ctx): HTMLElement | null {
  const flags = r.flags ?? [];
  const rowActs = r.actions ?? [];
  if (flags.length === 0 && rowActs.length === 0) return null;
  const meta = el("div", "tmmt");
  if (flags.length > 0) meta.append(h("div", "tmfl", ...flags.map((f) => badge("", f))));
  if (rowActs.length > 0) {
    const bar = el("div", "tmact");
    for (const a of rowActs) {
      const name = menuScope ? `track-${menuScope}-${r.id}` : `track-${r.id}`;
      if (a.menu?.length) bar.append(...menu(name, "⋯", a.menu, "tmam", c, { block: b.id, said: a.label || "More" }));
      else bar.append(pressable(a, b.id, c));
    }
    meta.append(bar);
  }
  return meta;
}

function trackLabel(b: Timeline, r: TimeRow, hasKids: boolean, isOpen: boolean, fold: FoldState, depth: number, c: Ctx): HTMLElement {
  const lab = el("div", "tml");
  if (hasKids) {
    const caret = Object.assign(el("button", "tmcbt"), { type: "button" as const });
    caret.setAttribute("aria-expanded", String(isOpen));
    caret.setAttribute("aria-label", r.title);
    caret.dataset["fold"] = r.id;
    if (fold.key && depth === 0) caret.dataset["foldKey"] = fold.key;
    const car = h("span", "tmcar", "▸");
    car.setAttribute("aria-hidden", "true");
    caret.append(car);
    caret.onclick = () => fold.setOpen(r.id, !isOpen, depth);
    caret.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" && !isOpen) {
        e.preventDefault();
        fold.setOpen(r.id, true, depth);
      } else if (e.key === "ArrowLeft" && isOpen) {
        e.preventDefault();
        fold.setOpen(r.id, false, depth);
      }
    });
    const txt = h("div", "tmtxt", h("b", "", r.title), ...(r.subtitle ? [h("span", "", r.subtitle)] : []));
    lab.append(h("div", "tmtop", caret, txt));
  } else {
    lab.append(h("b", "", r.title), ...(r.subtitle ? [h("span", "", r.subtitle)] : []));
  }
  const meta = trackMeta(b, r, fold.menuScope, c);
  if (meta) lab.append(meta);
  return lab;
}

function asideCell(b: Timeline, r: TimeRow, col: string, c: Ctx): HTMLElement {
  const cell = el("div", "tma");
  if (!r.aside) return cell;
  const detail = r.detail ?? [];
  if (detail.length === 0) {
    cell.append(badge("", r.aside));
    return cell;
  }
  const open = r.fold?.open === true;
  const flip = acts(Object.assign(el("button", "tmaf"), { type: "button" }), "fold");
  const text = asideText(r.aside.text);
  flip.setAttribute("aria-expanded", String(open));
  flip.setAttribute("aria-label", text ? `${r.title}, ${col}, ${text}` : `${r.title}, ${col}`);
  flip.append(tag("", r.aside));
  flip.onclick = () => c.act({ action: "fold", block: b.id, values: { row: r.id, open: !open } }, flip);
  cell.append(flip);
  return cell;
}

function trackLane(b: Timeline, r: TimeRow, ax: Axis, off: Set<number>, c: Ctx): HTMLElement {
  const lane = el("div", "tmn");
  const L = lanes(r.bars);
  vars(lane, { rows: L.n });
  lane.setAttribute("role", "list");
  lane.setAttribute("aria-label", r.title);
  for (let d = ax.f; d <= ax.t; d++) {
    if (off.has(d)) lane.append(vars(el("div", "tmo"), { o: d - ax.f }));
    else if (ax.z > 1 && parts(d).weekday === 1) lane.append(vars(el("div", "tmk"), { o: d - ax.f }));
  }
  const drawG = r.draw ?? b.draw;
  if (drawG && ax.live) draw(b, r, ax, c, lane, drawG);
  for (const x of r.bars) {
    const [s, e] = [day(x.start), day(x.end)];
    if (s === null || e === null || e < ax.f || s > ax.t) continue;
    const y = L.of.get(x.id) ?? 0;
    const next = r.bars.filter((q) => L.of.get(q.id) === y && (day(q.start) ?? 0) > e).map((q) => day(q.start) ?? 0);
    bar(b, r, x, y, Math.min(...next, ax.t + 1) - Math.min(e, ax.t) - 1, ax, c, lane);
  }
  if (ax.today !== null) {
    const line = vars(el("div", "tmnow"), { o: ax.today - ax.f });
    line.setAttribute("aria-hidden", "true");
    lane.append(line);
  }
  return lane;
}

function track(b: Timeline, r: TimeRow, ax: Axis, off: Set<number>, aside: string | null, fold: FoldState, c: Ctx, depth: number): HTMLElement[] {
  const children = r.children ?? [];
  const hasKids = children.length > 0;
  const isOpen = hasKids && fold.isOpen(r.id, depth);
  const labelEl = trackLabel(b, r, hasKids, isOpen, fold, depth, c);
  const lead = aside !== null ? h("div", "tmlead", labelEl, asideCell(b, r, aside, c)) : labelEl;
  const row = h("div", depth > 0 ? "tmr tmch" : "tmr", lead, trackLane(b, r, ax, off, c));
  row.dataset["track"] = r.id;
  if (depth > 0) vars(row, { depth });
  const nested = isOpen ? children.flatMap((ch) => track(b, ch, ax, off, aside, fold, c, depth + 1)) : [];
  return [row, ...trackDetail(b, r, c), ...nested];
}

function draw(b: Timeline, r: TimeRow, ax: Axis, c: Ctx, lane: HTMLElement, gesture: Gesture) {
  const hit = el("div", "tmbb");
  hit.setAttribute("aria-label", `${r.title}, Add a bar`);
  hit.setAttribute("role", "button");
  const home = { o: 0, d: 1 };
  const ghost = vars(el("div", "tmgh st as-surface"), { ...home, y: 0 });
  const tag = vars(el("span", "tmtag"), { o: 0, y: 0 });
  lane.append(hit, ghost, tag);
  let from: string | null = null;
  hit.addEventListener("pointerdown", (p) => {
    const free = firstFree(b, r);
    const at = Math.floor((p.clientX - lane.getBoundingClientRect().left) / (ax.lane() / ax.n));
    from = free === null ? null : iso(ax.f + at);
  });
  hit.tabIndex = -1;
  const grab: BarGrab = { row: r.id };
  const show = (span: DaySpan | null) => {
    const to = span ? clip(day(span.start) ?? ax.f, day(span.end) ?? ax.f, ax) : null;
    shown(ghost, tag, home, to, ax.lane() / ax.n, span ? words(span.start, span.end) : "");
  };
  gestured(hit, c, { block: b, gesture, rules, grab, item: `row:${r.id}`, reach: (dx) => ({ days: Math.round(dx / (ax.lane() / ax.n)), from }), show });
  const out = held(c, { block: b, rules, grab, item: `row:${r.id}` });
  if (isSpan(out)) show(out);
  if (ax.z > 1) hit.addEventListener("pointerdown", (p) => p.stopImmediatePropagation(), { capture: true });
}

function rove(root: HTMLElement) {
  const stops = () => Array.from(root.querySelectorAll<HTMLElement>("[data-grab]"));
  root.addEventListener("focusin", (e) => {
    if (!(e.target instanceof HTMLElement) || !e.target.dataset["grab"]) return;
    const at = e.target;
    for (const s of stops()) s.tabIndex = s === at || (at.classList.contains("tmbb") && s.parentElement === at.parentElement) ? 0 : -1;
  });
  root.addEventListener("keydown", (e) => {
    const all = stops();
    const i = e.target instanceof HTMLElement ? all.indexOf(e.target) : -1;
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (e.defaultPrevented || i < 0 || by === undefined) return;
    all[Math.min(all.length - 1, Math.max(0, i + by))]?.focus();
    e.preventDefault();
  });
}

function makeAxis(b: Timeline, px: number | null, grid: HTMLElement, locale?: Locale | null): { ax: Axis | null; live: boolean; z: 1 | 2 | 3 } {
  const [f, t] = [day(b.from), day(b.to)];
  const live = hasGestures(b);
  const z: 1 | 2 | 3 = px === null || px >= 24 ? 1 : px >= 12 ? 2 : 3;
  const ax: Axis | null = f === null || t === null || t < f || b.tracks.length === 0 ? null : { f, t, n: t - f + 1, z, live, today: todayDay(b, locale), lane: () => grid.querySelector<HTMLElement>(".tmn")?.offsetWidth ?? 1 };
  return { ax, live, z };
}

function zoomBar(ax: Axis, px: number | null, wrap: HTMLElement, grid: HTMLElement, set: (next: number | null, name: string) => void): HTMLElement {
  const fit = () => Math.min(48, Math.max(24, (wrap.clientWidth - (grid.querySelector<HTMLElement>(".tmlead,.tml")?.offsetWidth ?? 200)) / ax.n));
  const now = () => px ?? fit();
  const zoom = (name: string, text: string, to: () => number | null, end: boolean) => {
    const btn = Object.assign(el("button"), { type: "button", textContent: text, disabled: end });
    btn.setAttribute("aria-label", name);
    btn.addEventListener("click", () => set(to(), name));
    return btn;
  };
  return h(
    "div",
    "tmz",
    zoom("zoom out", "−", () => ZOOM_STEPS.find((s) => s < now()) ?? 4, px === 4),
    zoom("fit to width", "fit", () => null, px === null),
    zoom("zoom in", "+", () => [...ZOOM_STEPS].reverse().find((s) => s > now()) ?? 48, px === 48),
  );
}

type FoldCtrl = FoldState & { attach: (wrap: HTMLElement) => void };

function makeFold(b: Timeline, root: HTMLElement, repaint: () => void): FoldCtrl {
  const one = b.fold === "one";
  const key = one && b.id ? b.id : null;
  const menuScope = b.id ? null : `u${++unnamedMenu}`;
  let openOne: string | null = one ? openParent(b.tracks) : null;
  const openMany = collectOpen(b.tracks);
  return {
    one,
    key,
    menuScope,
    isOpen: (id, depth) => (one && depth === 0 ? openOne === id : openMany.has(id)),
    setOpen: (id, open, depth) => {
      if (one && depth === 0) openOne = open ? id : null;
      else if (open) openMany.add(id);
      else openMany.delete(id);
      repaint();
      root.querySelector<HTMLElement>(`.tmcbt[data-fold="${CSS.escape(id)}"]`)?.focus();
      if (key && depth === 0) root.dispatchEvent(new CustomEvent("field", { bubbles: true, detail: { name: key, value: openOne } }));
      else root.dispatchEvent(new CustomEvent("behave-sync", { bubbles: true }));
    },
    attach: (wrap) => {
      if (!key) return;
      wrap.dataset["foldOne"] = key;
      wrap.addEventListener("tm-fold", (e) => {
        const next = e instanceof CustomEvent && typeof e.detail?.open === "string" ? e.detail.open : null;
        if (next !== openOne) {
          openOne = next;
          repaint();
        }
      });
    },
  };
}

/// A timeline: a title column and a day axis with the rows' bars; `move`, `stretch` and `draw` run on the gesture driver.
export function timeline(b: Timeline, c: Ctx): HTMLElement {
  const root = el("div", "tm");
  const key = `zoom:${b.id ?? ""}`;
  const fold = makeFold(b, root, () => paint());
  const paint = () => {
    const saved = Number(c.store.get(key));
    const px = ZOOM_STEPS.includes(saved) ? saved : null;
    const grid = el("div", "tmg");
    const { ax, live, z } = makeAxis(b, px, grid, c.locale);
    const head = h("div", "tmh", h("span", "tmt", b.title ?? ""));
    if (live && z > 1) head.append(h("span", "tmq", "zoom in to drag"));
    root.className = `tm z${z}`;
    root.replaceChildren(head);
    if (!ax) return void root.append(h("div", "tme", b.empty ?? "Nothing scheduled"));
    const aside = b.aside?.label ?? null;
    const wcls = ["tmw", aside !== null ? "tmas" : "", anyActions(b.tracks) ? "tmacts" : ""].filter(Boolean).join(" ");
    const wrap = vars(el("div", wcls), { n: ax.n });
    fold.attach(wrap);
    if (px !== null) wrap.style.cssText += `--day:${px}px;`;
    wrap.append(grid);
    root.append(wrap);
    const off = new Set((b.off ?? []).flatMap((d) => day(d) ?? []));
    grid.append(axis(ax, off, aside));
    for (const r of b.tracks) grid.append(...track(b, r, ax, off, aside, fold, c, 0));
    head.append(
      zoomBar(ax, px, wrap, grid, (next, name) => {
        c.store.put(key, next === null ? null : String(next));
        paint();
        root.querySelector<HTMLElement>(`.tmz>[aria-label="${name}"]`)?.focus();
        root.dispatchEvent(new CustomEvent("behave-sync", { bubbles: true }));
      }),
    );
    const first = root.querySelector<HTMLElement>("[data-grab]");
    if (first) first.tabIndex = 0;
    fitLabels(root);
  };
  rove(root);
  paint();
  watchLabels(root);
  return root;
}
