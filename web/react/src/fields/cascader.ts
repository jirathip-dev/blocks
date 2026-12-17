import { createElement, type KeyboardEvent, type ReactNode, useState } from "react";
import { type CascaderOption, casColumns, casEnds, casFound, casLabels, casOpens, casSearched, casSeparator, type Field, fill } from "../../../src/core/index.ts";
import { h } from "../h.ts";
import { type FieldCx, type FieldView, word } from "./_view.ts";

type CascaderOf = Extract<Field, { type: "cascader" }>;

type Box = { x: CascaderOf; c: FieldCx; value: string[]; trail: string[]; q: string; sep: string; commit: (path: string[], close: boolean) => void; setTrail: (t: string[]) => void; setOpen: (on: boolean) => void };

function row(b: Box, o: CascaderOption, at: string[], on: boolean, text: string) {
  const path = [...at, o.value];
  const pick = b.value.join("\u0000") === path.join("\u0000");
  const click = () => {
    if (o.disabled) return;
    if (!casOpens(o)) return b.commit(path, true);
    b.setTrail(path);
    if (casEnds(b.x, o)) b.commit(path, false);
  };
  const cls = ["cso", on ? "on" : "", pick ? "pick" : ""].filter(Boolean).join(" ");
  return h("div", cls, { key: path.join("/"), role: "option", tabIndex: -1, "aria-selected": String(on), "aria-disabled": o.disabled ? "true" : undefined, onClick: click }, h("span", "", null, text), casOpens(o) ? h("span", "csv", null, "›") : null);
}

function lists(b: Box) {
  const { x, c, q, sep, trail } = b;
  if (q.trim()) {
    const hits = casFound(x, q);
    if (!hits.length) return [h("p", "csz", { key: "none" }, word(c, "casNone"))];
    return [h("div", "csl wide", { key: "hits", role: "listbox" }, ...hits.map((p) => row(b, { value: p.values[p.values.length - 1] ?? "", label: "" }, p.values.slice(0, -1), false, p.labels.join(sep))))];
  }
  return casColumns(x, trail).map((level, n) => {
    const at = trail.slice(0, n);
    return h("div", "csl", { key: `c${n}`, role: "listbox", "aria-label": [x.label ?? x.name, ...casLabels(x, at)].join(sep) }, ...level.map((o) => row(b, o, at, trail[n] === o.value, o.label)));
  });
}

function keyed(b: Box, e: KeyboardEvent<HTMLElement>): boolean {
  const at = e.target instanceof HTMLElement && e.target.classList.contains("cso") ? e.target : null;
  const k = e.key;
  if (k === "Escape") b.setOpen(false);
  else if (at && (k === "ArrowDown" || k === "ArrowUp")) {
    const next = k === "ArrowDown" ? at.nextElementSibling : at.previousElementSibling;
    if (next instanceof HTMLElement) next.focus();
  } else if (at && (k === "Enter" || k === " " || (k === "ArrowRight" && at.querySelector(".csv")))) at.click();
  else if (k === "ArrowLeft" && b.trail.length && !b.q.trim()) b.setTrail(b.trail.slice(0, -1));
  else return false;
  return true;
}

function menu(b: Box, id: string, open: boolean, find: ReactNode) {
  const { x, c, q, sep, trail } = b;
  if (!open) return h("div", "csm", { id, role: "group", "aria-label": x.label ?? x.name, hidden: true }, h("div", "csh", null), find, h("div", "csc", null), h("div", "csf", null));
  const up = casLabels(x, trail);
  const back = h("button", "csb", { type: "button", hidden: !trail.length || !!q.trim(), "aria-label": word(c, "casBack"), onClick: () => b.setTrail(trail.slice(0, -1)) }, `‹ ${up[up.length - 2] ?? word(c, "casBack")}`);
  const pick = h("button", "csk", { type: "button", hidden: !x.change_on_select || !trail.length, onClick: () => b.commit(trail, true) }, fill(word(c, "casSelect"), { path: up.join(sep) }));
  return h("div", "csm", { id, role: "group", "aria-label": x.label ?? x.name, hidden: !open }, h("div", "csh", null, back, h("span", "csn", null, up[up.length - 1] ?? x.label ?? x.name)), find, h("div", "csc", null, ...lists(b)), h("div", "csf", null, pick));
}

function Cascade({ x, c, attrs }: { x: CascaderOf; c: FieldCx; attrs: Record<string, unknown> }) {
  const [value, setValue] = useState<string[]>(x.value ?? []);
  const [trail, setTrail] = useState<string[]>(value);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const commit = (path: string[], close: boolean) => {
    setValue(path);
    c.hold(path, { up: 0, failed: 0 });
    if (close) setOpen(false);
  };
  const b: Box = { x, c, value, trail, q, sep: casSeparator(x), commit, setTrail, setOpen };
  const id = `${c.key + x.name}:menu`;
  const labels = casLabels(x, value);
  const shown = labels.length ? labels.flatMap((l, n) => [n ? h("span", "css", { key: `s${n}` }, b.sep) : null, h("span", n === labels.length - 1 ? "csn" : "csa", { key: `l${n}` }, l)]) : [h("span", "csa", { key: "e" }, x.placeholder ?? word(c, "casPick"))];
  const find = casSearched(x) ? h("input", "csq", { type: "search", value: q, placeholder: word(c, "casFind"), "aria-label": word(c, "casFind"), autoComplete: "off", onChange: (e: { target: { value: string } }) => setQ(e.target.value) }) : null;
  const keys = (e: KeyboardEvent<HTMLElement>) => keyed(b, e) && (e.preventDefault(), e.stopPropagation());
  const face = h("button", "cst", { type: "button", disabled: attrs["disabled"], role: "combobox", "aria-haspopup": "listbox", "aria-expanded": String(open), "aria-controls": id, "aria-label": x.label ?? x.name, "aria-description": attrs["aria-description"], onClick: () => (setTrail(value), setQ(""), setOpen(!open)) }, h("span", "csp", null, ...shown), h("span", "csv", { "aria-hidden": "true" }, "▾"));
  const clear = x.clear && value.length ? h("button", "csx", { type: "button", "aria-label": word(c, "clear"), onClick: () => commit([], true) }, "✕") : null;
  const held = createElement("input", { type: "hidden", hidden: true, value: JSON.stringify(value), "data-draft": c.key + x.name, "data-was": JSON.stringify(x.value ?? []) });
  return h("span", "cs", { "data-field": x.name, "aria-invalid": attrs["aria-invalid"], onKeyDown: keys }, face, clear, held, menu(b, id, open, find), x.error ? h("span", "fe", null, x.error) : null);
}

export const cascader: FieldView<CascaderOf> = {
  row: " cd",
  group: () => true,
  draw: (x, c, attrs) => createElement(Cascade, { x, c, attrs }),
  sent: (x) => x.value ?? [],
};
