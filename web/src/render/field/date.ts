import { dayClicked, dayGrid, dayShown, dayStart, daySpan, monthHeading, monthOf, presetLabel, presetSpan } from "../../core/field/date.ts";
import { fill } from "../../core/field/files.ts";
import type { Field } from "../../gen/types.ts";
import { draft } from "../ctx.ts";
import { el, h } from "../dom.ts";
import { word, type FieldCtx, type FieldOut, type FieldView } from "./_view.ts";

type DateOf = Extract<Field, { type: "date" }>;
type Cal = { x: DateOf; c: FieldCtx; value: string; first: string; pending: string | null; face: HTMLButtonElement; held: HTMLInputElement; pop: HTMLElement };

function day(x: DateOf, c: FieldCtx, value: string, key: string, done: () => void): [HTMLElement, HTMLInputElement] {
  const i = Object.assign(el("input"), { type: "date", name: x.name, value });
  if (x.min) i.min = x.min;
  if (x.max) i.max = x.max;
  if (x.error) i.setAttribute("aria-invalid", "true");
  i.dataset["was"] = i.value;
  draft(i, key, c.store);
  const face = h("span", "dtv");
  face.setAttribute("aria-hidden", "true");
  const paint = () => {
    face.textContent = i.value ? dayShown(i.value, c.locale) : word(c, "day");
    face.classList.toggle("none", !i.value);
  };
  i.addEventListener("input", paint);
  i.addEventListener("click", () => i.showPicker());
  i.onchange = () => {
    paint();
    done();
  };
  paint();
  return [h("span", "dtf", face, i), i];
}

const btn = (cls: string, text: string, name?: string) => {
  const b = Object.assign(el("button", cls), { type: "button", textContent: text });
  if (name) b.setAttribute("aria-label", name);
  return b;
};

const ends = (v: string): [string, string] | null => {
  const [a = "", b = ""] = v.split("/");
  return a && b ? [a, b] : null;
};

function paint(k: Cal) {
  const e = ends(k.value);
  const tag = (k.x.presets ?? []).find((p) => presetSpan(p, k.c.locale.today, k.x.min, k.x.max)?.join("/") === k.value);
  const text = e ? `${dayShown(e[0], k.c.locale)} – ${dayShown(e[1], k.c.locale)}` : word(k.c, "day");
  k.face.replaceChildren(h("span", e ? "dtv" : "dtv none", text), ...(tag ? [h("span", "dtg", presetLabel(tag, (w) => word(k.c, w)))] : []), h("span", "csv", "▾"));
  k.face.lastElementChild?.setAttribute("aria-hidden", "true");
}

function commit(k: Cal, v: string) {
  k.value = k.held.value = v;
  k.pending = null;
  k.c.store.put(k.held.dataset["draft"] ?? "", v === k.held.dataset["was"] ? null : v);
  paint(k);
  k.held.dispatchEvent(new Event("input", { bubbles: true }));
  k.c.set?.(v);
  show(k, false);
}

function month(k: Cal, start: string, prev: boolean, next: boolean): HTMLElement {
  const e = ends(k.value);
  const arrow = (on: boolean, glyph: string, w: string, by: number) => {
    const b = btn("dtn", glyph, word(k.c, w));
    b.hidden = !on;
    b.addEventListener("click", () => ((k.first = monthOf(k.first, by) ?? k.first), draw(k)));
    return b;
  };
  const head = h("div", "dth", arrow(prev, "‹", "dtPrev", -1), h("span", "", monthHeading(start, k.c.locale)), arrow(next, "›", "dtNext", 1));
  const week = h("div", "dtw", ...word(k.c, "dtWeek").split(" ").map((w) => h("span", "", w)));
  week.setAttribute("aria-hidden", "true");
  const cell = (d: string | null) => {
    if (!d) return el("span");
    const cap = k.pending ? d === k.pending : !!e && (d === e[0] || d === e[1]);
    const inside = !k.pending && !!e && e[0] < d && d < e[1];
    const cls = ["dd", cap ? "cap" : "", inside ? "in" : "", d === k.c.locale.today ? "now" : ""].filter(Boolean).join(" ");
    const b = btn(cls, String(Number(d.slice(8))), dayShown(d, k.c.locale));
    b.setAttribute("aria-pressed", String(cap || inside));
    b.disabled = (!!k.x.min && d < k.x.min) || (!!k.x.max && d > k.x.max);
    b.addEventListener("click", () => {
      const got = dayClicked(k.pending, d);
      k.pending = got.pending;
      if (got.range) commit(k, got.range);
      else draw(k);
    });
    return b;
  };
  return h("div", "dtmo", head, week, h("div", "dtd", ...dayGrid(start).map(cell)));
}

function draw(k: Cal) {
  const presets = k.x.presets ?? [];
  const rail = h(
    "div",
    "dtps",
    ...presets.map((p) => {
      const span = presetSpan(p, k.c.locale.today, k.x.min, k.x.max)?.join("/");
      const b = btn("dtp", presetLabel(p, (w) => word(k.c, w)));
      b.setAttribute("aria-pressed", String(span === k.value));
      b.disabled = span == null;
      b.addEventListener("click", () => span && commit(k, span));
      return b;
    }),
  );
  rail.hidden = !presets.length;
  const e = ends(k.value);
  const said = e ? `${dayShown(e[0], k.c.locale)} – ${dayShown(e[1], k.c.locale)} · ${fill(word(k.c, "dtDays"), { n: daySpan(e[0], e[1]) })}` : "";
  const clear = btn("dtk", word(k.c, "dtClear"));
  clear.disabled = !e;
  clear.addEventListener("click", () => commit(k, ""));
  const done = btn("dtk done", word(k.c, "dtDone"));
  done.addEventListener("click", () => show(k, false));
  const months = h("div", "dtc", month(k, k.first, true, false), month(k, monthOf(k.first, 1) ?? k.first, false, true));
  k.pop.replaceChildren(rail, h("div", "dtb", months, h("div", "dtx", h("span", "dto", said), clear, done)));
}

function show(k: Cal, on: boolean) {
  k.pop.hidden = !on;
  k.face.setAttribute("aria-expanded", String(on));
  if (!on) return;
  k.pending = null;
  k.first = monthOf(ends(k.value)?.[0] ?? k.c.locale.today ?? k.x.min ?? k.x.max ?? "", 0) ?? "";
  draw(k);
}

function range(x: DateOf, c: FieldCtx): FieldOut {
  const key = c.key + x.name;
  const was = dayStart(x, c.locale);
  const value = c.store.get(key) ?? was;
  const held = Object.assign(el("input"), { type: "hidden", hidden: true, name: x.name, value });
  Object.assign(held.dataset, { draft: key, was });
  const face = btn("dtt", "");
  const marks: [string, string][] = [["aria-haspopup", "dialog"], ["aria-expanded", "false"], ["aria-label", x.label ?? x.name]];
  for (const [n, v] of marks) face.setAttribute(n, v);
  if (x.error) face.setAttribute("aria-invalid", "true");
  const pop = Object.assign(el("div", "dtm"), { hidden: true });
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", x.label ?? x.name);
  const k: Cal = { x, c, value, first: "", pending: null, face, held, pop };
  face.addEventListener("click", () => show(k, pop.hidden !== false));
  pop.addEventListener("keydown", (e) => e.key === "Escape" && (show(k, false), face.focus()));
  held.addEventListener("draft-reset", () => ((k.value = held.value), paint(k)));
  paint(k);
  const root = h("span", "dtq", face, held, pop, ...(x.error ? [h("span", "fe", x.error)] : []));
  root.dataset["field"] = x.name;
  return { el: root, sent: () => k.value };
}

export const date: FieldView<DateOf> = {
  row: " dt",
  group: (x) => !!x.range,
  draw(x, c) {
    if (x.range) return range(x, c);
    const [f, i] = day(x, c, dayStart(x, c.locale), c.key + x.name, () => c.set?.(i.value));
    return { el: f, sent: () => i.value };
  },
};
