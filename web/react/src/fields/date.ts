import { createElement, useState } from "react";
import { dayClicked, dayGrid, dayShown, dayStart, daySpan, type Field, fill, monthHeading, monthOf, presetLabel, presetSpan } from "../../../src/core/index.ts";
import { h } from "../h.ts";
import { type FieldCx, type FieldView, word } from "./_view.ts";

type DateOf = Extract<Field, { type: "date" }>;

const day = (x: DateOf, c: FieldCx, attrs: Record<string, unknown>, value: string, was: string, put: (v: string) => void) => {
  const face = h("span", value ? "dtv" : "dtv none", { "aria-hidden": "true" }, value ? dayShown(value, c.locale) : word(c, "day"));
  const at = { type: "date", min: x.min ?? undefined, max: x.max ?? undefined, value, "data-was": was, "data-draft": c.key + x.name };
  const i = createElement("input", { ...attrs, ...at, onClick: (e: { currentTarget: HTMLInputElement }) => e.currentTarget.showPicker(), onChange: (e: { target: { value: string } }) => put(e.target.value) });
  return h("span", "dtf", { "aria-invalid": attrs["aria-invalid"] }, face, i);
};

const ends = (v: string): [string, string] | null => {
  const [a = "", b = ""] = v.split("/");
  return a && b ? [a, b] : null;
};

function Range({ x, c, attrs }: { x: DateOf; c: FieldCx; attrs: Record<string, unknown> }) {
  const value = typeof c.value === "string" ? c.value : dayStart(x, c.locale);
  const [open, setOpen] = useState(false);
  const [first, setFirst] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const w = (k: string) => word(c, k);
  const e = ends(value);
  const span = (p: NonNullable<DateOf["presets"]>[number]) => presetSpan(p, c.locale.today, x.min, x.max)?.join("/");
  const commit = (v: string) => (c.put(v), setPending(null), setOpen(false));
  const toggle = () => {
    setPending(null);
    setFirst(monthOf(e?.[0] ?? c.locale.today ?? x.min ?? x.max ?? "", 0) ?? "");
    setOpen(!open);
  };
  const shown = e ? `${dayShown(e[0], c.locale)} – ${dayShown(e[1], c.locale)}` : w("day");
  const tag = (x.presets ?? []).find((p) => span(p) === value);
  const cell = (d: string | null, n: number) => {
    if (!d) return h("span", "", { key: `b${n}` });
    const cap = pending ? d === pending : !!e && (d === e[0] || d === e[1]);
    const inside = !pending && !!e && e[0] < d && d < e[1];
    const cls = ["dd", cap ? "cap" : "", inside ? "in" : "", d === c.locale.today ? "now" : ""].filter(Boolean).join(" ");
    const click = () => {
      const got = dayClicked(pending, d);
      if (got.range) commit(got.range);
      else setPending(got.pending);
    };
    return h("button", cls, { key: d, type: "button", "aria-label": dayShown(d, c.locale), "aria-pressed": String(cap || inside), disabled: (!!x.min && d < x.min) || (!!x.max && d > x.max), onClick: click }, String(Number(d.slice(8))));
  };
  const arrow = (on: boolean, glyph: string, k: string, by: number) => h("button", "dtn", { type: "button", hidden: !on, "aria-label": w(k), onClick: () => setFirst(monthOf(first, by) ?? first) }, glyph);
  const month = (start: string, prev: boolean, next: boolean) =>
    h(
      "div",
      "dtmo",
      { key: start },
      h("div", "dth", null, arrow(prev, "‹", "dtPrev", -1), h("span", "", null, monthHeading(start, c.locale)), arrow(next, "›", "dtNext", 1)),
      h("div", "dtw", { "aria-hidden": "true" }, ...w("dtWeek").split(" ").map((d, n) => h("span", "", { key: n }, d))),
      h("div", "dtd", null, ...dayGrid(start).map(cell)),
    );
  const rail = h("div", "dtps", { hidden: !x.presets?.length }, ...(x.presets ?? []).map((p, n) => h("button", "dtp", { key: n, type: "button", "aria-pressed": String(span(p) === value), disabled: span(p) == null, onClick: () => commit(span(p) ?? "") }, presetLabel(p, w))));
  const said = e ? `${shown} · ${fill(w("dtDays"), { n: daySpan(e[0], e[1]) })}` : "";
  const foot = h("div", "dtx", null, h("span", "dto", null, said), h("button", "dtk", { type: "button", disabled: !e, onClick: () => commit("") }, w("dtClear")), h("button", "dtk done", { type: "button", onClick: () => setOpen(false) }, w("dtDone")));
  const pop = open && first ? h("div", "dtm", { role: "dialog", "aria-label": x.label ?? x.name, onKeyDown: (k: { key: string }) => k.key === "Escape" && setOpen(false) }, rail, h("div", "dtb", null, h("div", "dtc", null, month(first, true, false), month(monthOf(first, 1) ?? first, false, true)), foot)) : h("div", "dtm", { role: "dialog", "aria-label": x.label ?? x.name, hidden: true });
  const face = h("button", "dtt", { type: "button", disabled: attrs["disabled"], "aria-haspopup": "dialog", "aria-expanded": String(open), "aria-label": x.label ?? x.name, "aria-invalid": attrs["aria-invalid"], "aria-description": attrs["aria-description"], onClick: toggle }, h("span", e ? "dtv" : "dtv none", null, shown), tag ? h("span", "dtg", null, presetLabel(tag, w)) : null, h("span", "csv", { "aria-hidden": "true" }, "▾"));
  const held = createElement("input", { type: "hidden", hidden: true, name: x.name, value, "data-was": dayStart(x, c.locale), "data-draft": c.key + x.name });
  return h("span", "dtq", { "data-field": x.name, "aria-invalid": attrs["aria-invalid"] }, face, held, pop, x.error ? h("span", "fe", null, x.error) : null);
}

export const date: FieldView<DateOf> = {
  row: " dt",
  group: (x) => !!x.range,
  draw(x, c, attrs) {
    if (x.range) return createElement(Range, { x, c, attrs });
    const start = dayStart(x, c.locale);
    const now = typeof c.value === "string" ? c.value : start;
    return day(x, c, attrs, now, start, (v) => c.put(v));
  },
  sent: (x, v, locale) => (typeof v === "string" ? v : dayStart(x, locale)),
};
