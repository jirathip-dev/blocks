import { type BarGrab, barName, barSeries, day, firstFree, iso, lanes, parts, timeline as rules, words } from "../../core/kind/timeline.ts";
import { toneVar, value } from "../../core/text.ts";
import type { DaySpan, Gesture, Shown, TimeBar, Timeline, TimeRow } from "../../gen/types.ts";
import { gestured, held } from "../../gesture.ts";
import { acts } from "../act.ts";
import { badge, tag } from "../badge.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { el, h } from "../dom.ts";

const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const STEPS = [48, 32, 24, 16, 8, 4];
const WD = "SMTWTFS";

type Axis = { f: number; t: number; n: number; z: 1 | 2 | 3; live: boolean; lane: () => number };

const vars = (e: HTMLElement, v: Record<string, number | string>) => {
  e.style.cssText += Object.entries(v)
    .map(([k, n]) => `--${k}:${n};`)
    .join("");
  return e;
};
const clip = (a: number, b: number, x: Axis) => ({ o: Math.max(a, x.f) - x.f, d: Math.min(b, x.t) - Math.max(a, x.f) + 1 });
const label = (month: number, year: number) => {
  const full = MONTH[month] ?? "";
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
    const c = el("span", off.has(d) ? "off" : "");
    const { date, weekday } = parts(d);
    if (x.z === 1) c.append(h("b", "", String(date)), h("i", "", WD[weekday] ?? ""));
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

function bar(b: Timeline, x: TimeBar, y: number, gap: number, ax: Axis, c: Ctx, lane: HTMLElement) {
  const [s, e] = [day(x.start) ?? 0, day(x.end) ?? 0];
  const home = clip(s, e, ax);
  const w = barWrap(x, s, e, home, y, gap, ax);
  const ghost = vars(el("div", "tmgh"), { ...home, y });
  const tag = vars(el("span", "tmtag"), { o: home.o, y });
  const body = el("div", "tmbb");
  body.setAttribute("aria-label", barName(x));
  w.append(h("span", "tmbx", x.label ?? ""), body);
  lane.append(ghost, w, tag);
  const movable = ax.live && (b.move != null || b.stretch != null) && !x.fixed;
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
    [body, "body", b.move],
    [ax.z === 1 && s >= ax.f ? grip("start") : null, "start", b.stretch],
    [ax.z === 1 && e <= ax.t ? grip("end") : null, "end", b.stretch],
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

function track(b: Timeline, r: TimeRow, ax: Axis, off: Set<number>, aside: string | null, c: Ctx): HTMLElement[] {
  const label = h("div", "tml", h("b", "", r.title), ...(r.subtitle ? [h("span", "", r.subtitle)] : []));
  const lead = aside !== null ? h("div", "tmlead", label, asideCell(b, r, aside, c)) : label;
  const lane = el("div", "tmn");
  const L = lanes(r.bars);
  vars(lane, { rows: L.n });
  lane.setAttribute("role", "list");
  lane.setAttribute("aria-label", r.title);
  for (let d = ax.f; d <= ax.t; d++) {
    if (off.has(d)) lane.append(vars(el("div", "tmo"), { o: d - ax.f }));
    else if (ax.z > 1 && parts(d).weekday === 1) lane.append(vars(el("div", "tmk"), { o: d - ax.f }));
  }
  const row = h("div", "tmr", lead, lane);
  if (b.draw && ax.live) draw(b, r, ax, c, lane, b.draw);
  for (const x of r.bars) {
    const [s, e] = [day(x.start), day(x.end)];
    if (s === null || e === null || e < ax.f || s > ax.t) continue;
    const y = L.of.get(x.id) ?? 0;
    const next = r.bars.filter((q) => L.of.get(q.id) === y && (day(q.start) ?? 0) > e).map((q) => day(q.start) ?? 0);
    bar(b, x, y, Math.min(...next, ax.t + 1) - Math.min(e, ax.t) - 1, ax, c, lane);
  }
  return [row, ...trackDetail(b, r, c)];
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

function makeAxis(b: Timeline, px: number | null, grid: HTMLElement): { ax: Axis | null; live: boolean; z: 1 | 2 | 3 } {
  const [f, t] = [day(b.from), day(b.to)];
  const live = b.move != null || b.stretch != null || b.draw != null;
  const z: 1 | 2 | 3 = px === null || px >= 24 ? 1 : px >= 12 ? 2 : 3;
  const ax: Axis | null = f === null || t === null || t < f || b.tracks.length === 0 ? null : { f, t, n: t - f + 1, z, live, lane: () => grid.querySelector<HTMLElement>(".tmn")?.offsetWidth ?? 1 };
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
    zoom("zoom out", "−", () => STEPS.find((s) => s < now()) ?? 4, px === 4),
    zoom("fit to width", "fit", () => null, px === null),
    zoom("zoom in", "+", () => [...STEPS].reverse().find((s) => s > now()) ?? 48, px === 48),
  );
}

/// A timeline: a title column and a day axis with the rows' bars; `move`, `stretch` and `draw` run on the gesture driver.
export function timeline(b: Timeline, c: Ctx): HTMLElement {
  const root = el("div", "tm");
  const key = `zoom:${b.id ?? ""}`;
  const paint = () => {
    const saved = Number(c.store.get(key));
    const px = STEPS.includes(saved) ? saved : null;
    const grid = el("div", "tmg");
    const { ax, live, z } = makeAxis(b, px, grid);
    const head = h("div", "tmh", h("span", "tmt", b.title ?? ""));
    if (live && z > 1) head.append(h("span", "tmq", "zoom in to drag"));
    root.className = `tm z${z}`;
    root.replaceChildren(head);
    if (!ax) return void root.append(h("div", "tme", b.empty ?? "Nothing scheduled"));
    const aside = b.aside?.label ?? null;
    const wrap = vars(el("div", aside !== null ? "tmw tmas" : "tmw"), { n: ax.n });
    if (px !== null) wrap.style.cssText += `--day:${px}px;`;
    wrap.append(grid);
    root.append(wrap);
    const off = new Set((b.off ?? []).flatMap((d) => day(d) ?? []));
    grid.append(axis(ax, off, aside));
    for (const r of b.tracks) grid.append(...track(b, r, ax, off, aside, c));
    head.append(
      zoomBar(ax, px, wrap, grid, (next, name) => {
        c.store.put(key, next === null ? null : String(next));
        paint();
        root.querySelector<HTMLElement>(`.tmz>[aria-label="${name}"]`)?.focus();
      }),
    );
    const first = root.querySelector<HTMLElement>("[data-grab]");
    if (first) first.tabIndex = 0;
  };
  rove(root);
  paint();
  return root;
}
