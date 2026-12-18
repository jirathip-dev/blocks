import { Editor, formatted } from "../fields/_rich.ts";
import { createElement, type ReactNode, useContext, useLayoutEffect, useReducer, useRef } from "react";
import type { Field, LineItem, Lines } from "../../../src/core/index.ts";
import { balance, drop, errors, fixed, folds, hint, holds, label, mark, minor, money, note, num, ro, rows, type Sheet, shown, tools, total, under } from "../../../src/core/kind/lines.ts";
import { type Ctx, Cx } from "../act.ts";
import { kids } from "../block.ts";
import { btn, type V } from "../draw.ts";
import { h } from "../h.ts";
import { useAutosave } from "../save.ts";
import { menu } from "../menu.ts";

type Draft = { base: string; rows: LineItem[]; gen: number; open: Set<string> };
type K = Sheet & { cx: Ctx; d: Draft };

const drafts = new Map<string, Draft>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function totals(k: K) {
  let named = false;
  const each = k.b.columns.map((x) => {
    if (k.sums.has(x.name)) return h("span", "num", null, h("span", "tk", null, label(x)), h("b", "", null, money(total(k, x.name), k.scale)));
    const first = !named;
    named = true;
    return first ? h("span", "tl", null, "total") : h("span", "", null);
  });
  return h("div", "lqt", null, h("span", "", null), ...each, tools(k) ? h("span", "", null) : null);
}


type Then = (e: HTMLElement) => HTMLElement | null | undefined;
type Live = K & { key: string; redraw: () => void; check: () => void; change: (then: Then) => void };

const text = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "");

function input(k: Live, r: LineItem, i: number, x: Field, bad: string) {
  const v = r.values[x.name];
  const m = k.sums.has(x.name) ? minor(v, k.scale) : null;
  const put = (e: { currentTarget: { value: string } }) => {
    r.values[x.name] = e.currentTarget.value;
    k.redraw();
    k.check();
  };
  const own = {
    key: `${k.d.gen}:${x.name}`,
    name: `${k.b.name}.${i}.${x.name}`,
    defaultValue: m === null ? text(v) : money(m, k.scale),
    "aria-label": `${label(x)}, line ${i + 1}`,
    "aria-invalid": bad === "err" ? "true" : undefined,
    onChange: put,
  };
  if (x.type !== "picker") return h("input", "", { ...own, type: "text", autoComplete: "off", placeholder: hint(x) ?? "", inputMode: num(k, x) ? "decimal" : "text" });
  const options = "options" in x && Array.isArray(x.options) ? x.options.map(String) : [];
  return h("select", "", own, ...["", ...options].map((o) => h("option", "", { key: o, value: o }, o || (hint(x) ?? "choose…"))));
}

function box(k: Live, r: LineItem, i: number, x: Field, bad: string) {
  const rich = x.type === "text" && x.rich;
  const second = under(x);
  const write = (name: string, value: string) => {
    r.values[name] = value;
    k.redraw();
    k.check();
  };
  const cell = () => {
    if (ro(k, x)) return h("span", "lqv", { "data-row": r.id, "data-cell": x.name }, rich ? formatted(shown(k, r, x), k.cx.locale) : shown(k, r, x));
    if (!rich) return input(k, r, i, x, bad);
    return createElement(Editor, { locale: k.cx.locale, attrs: { name: `${k.b.name}.${i}.${x.name}`, "aria-label": `${label(x)}, line ${i + 1}`, rows: x.type === "text" && typeof x.lines === "number" ? Math.max(1, x.lines) : 2, "aria-invalid": bad === "err" ? true : undefined, placeholder: hint(x) ?? "", autoComplete: "off" }, rich: true, value: text(r.values[x.name]), put: (s) => write(x.name, s) });
  };
  const v = cell();
  const more = second == null ? null : h("input", "", { type: "text", name: `${k.b.name}.${i}.${second}`, "aria-label": `${second}, line ${i + 1}`, readOnly: ro(k, x), value: text(r.values[second]), onChange: (e: { target: HTMLInputElement }) => write(second, e.target.value) });
  return h(rich || second ? "div" : "label", `lqc${num(k, x) ? " num" : ""}${ro(k, x) ? " ro" : ""}${bad ? ` ${bad}` : ""}`, { key: x.name }, h("span", "lqk", null, label(x)), v, more);
}

function noted(k: Live, r: LineItem, i: number) {
  const put = (e: { currentTarget: { value: string } }) => {
    r.values["note"] = e.currentTarget.value;
    k.check();
  };
  const f = h("input", "", { key: `${k.d.gen}:note`, type: "text", autoComplete: "off", name: `${k.b.name}.${i}.note`, defaultValue: text(r.values["note"]), "aria-label": `Note, line ${i + 1}`, onChange: put });
  return h("label", "lqc lqnote", null, h("span", "lqtag", null, "Note"), f);
}

function tail(k: Live, r: LineItem, i: number, fold: string) {
  const open = k.d.open.has(r.id);
  const flip = () => {
    if (open) k.d.open.delete(r.id);
    else k.d.open.add(r.id);
    k.redraw();
  };
  const chev = folds(k, r) ? btn(open ? "▾" : "▸", "lqch", undefined, undefined, { "aria-expanded": String(open), "aria-controls": fold, "aria-label": `details, line ${i + 1}`, onClick: flip }) : null;
  const acts = (r.menu ?? []).map((a) => ({ ...a, values: { ...a.values, row: r.id } }));
  const more = menu(`row-${r.id}`, "⋯", acts, "lqm", { block: k.b.id, said: `More, line ${i + 1}` });
  const gone = () => {
    k.d.rows = drop(k.d.rows, r.id);
    k.change((e) => e.querySelectorAll<HTMLElement>(".lqx")[i] ?? e.querySelector<HTMLElement>(".lqa button"));
  };
  const x = fixed(k) ? null : btn("×", "lqx", undefined, undefined, { "aria-label": `remove line ${i + 1}`, onClick: gone }, k.d.rows.length <= (k.b.min ?? 0));
  return h("span", "lqo", null, chev, more, x);
}

function line(k: Live, r: LineItem, i: number): ReactNode[] {
  const mine = errors(k).filter((e) => e.row === r.id);
  const fold = `${k.cx.screen}-${String(k.b.id)}-${r.id}-detail`.replace(/[^\w-]/g, "-");
  const cls = ["lqr", mark(mine), note(r) ? "note" : "", r.parent == null ? "" : "sub"].filter(Boolean).join(" ");
  const cols = note(r) ? [noted(k, r, i)] : k.b.columns.map((x) => box(k, r, i, x, mark(mine, x.name)));
  const row = h("div", cls, { key: r.id, role: "group", "aria-label": `line ${i + 1}` }, h("i", "lqn", null, String(i + 1)), ...cols, tools(k) ? tail(k, r, i, fold) : null);
  const said = mine.filter((e) => e.message).map((e, j) => h("p", e.tone === "warn" ? "lqe warn" : "lqe", { key: `${r.id}:e${j}` }, e.message));
  if (!folds(k, r)) return [row, ...said];
  const more = h("div", "lqd", { key: `${r.id}:d`, id: fold, hidden: !k.d.open.has(r.id), role: "group", "aria-label": `details, line ${i + 1}` }, ...(k.b.detail ?? []).map((x) => box(k, r, i, x, "")), ...kids(r.blocks ?? []));
  return [row, ...said, more];
}

function foot(k: Live) {
  const { b, cx } = k;
  const bal = b.balance ? balance(k, b.balance) : null;
  const s = b.submit;
  const note = holds(k, bal?.off === true);
  const send = () => {
    if (s) void cx.act({ action: s.action, block: b.id, values: { ...s.values, [b.name]: rows(k) } }).then((ok) => ok && drafts.delete(k.key));
  };
  const go = s ? h("div", "ra", null, note ? h("p", "m lqw", null, `${note} to ${s.label}`) : null, btn(s.label, "", undefined, s.action, { onClick: send }, Boolean(note) || s.off === true)) : null;
  const said = bal ? h("p", bal.off ? "lqb off" : "lqb ok", { role: "status" }, bal.say) : null;
  return h("div", "lqf", null, k.sums.size ? totals(k) : null, said, go);
}

export function lines({ b, hooks }: V<Lines>) {
  const cx = useContext(Cx);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const focus = useRef<Then | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  const key = `${cx.screen}:${String(b.id)}`;
  const base = JSON.stringify(b.items);
  const was = drafts.get(key);
  const d: Draft = was?.base === base ? was : { base, rows: b.items.map((r) => ({ ...r, values: { ...r.values } })), gen: 0, open: new Set(b.items.filter((r) => r.open).map((r) => r.id)) };
  drafts.set(key, d);
  useLayoutEffect(() => {
    const f = focus.current;
    focus.current = null;
    if (f && root.current) f(root.current)?.focus();
  });
  const [saved, edited] = useAutosave(b.autosave, cx, b.id, () => ({ [b.name]: rows(k) }));
  const check = () => {
    edited();
    const a = b.action;
    if (!a) return;
    clearTimeout(timers.get(key));
    timers.set(key, setTimeout(() => void cx.act({ action: a, block: b.id, values: { [b.name]: rows(k) } }), 400));
  };
  const change = (then: Then) => {
    d.gen += 1;
    focus.current = then;
    redraw();
    check();
  };
  const k: Live = { b, cx, d, scale: b.scale ?? 2, sums: new Set(b.sum ?? []), key, redraw, check, change };
  const add = () => {
    let n = d.rows.length + 1;
    while (d.rows.some((r) => r.id === `new-${n}`)) n++;
    d.rows.push({ id: `new-${n}`, values: {} });
    change((e) => [...e.querySelectorAll<HTMLElement>(".lqr")].pop()?.querySelector<HTMLElement>("input, select"));
  };
  const head = h("div", "lqh", { "aria-hidden": "true" }, h("span", "", null), ...b.columns.map((x) => h("span", num(k, x) ? "num" : "", null, label(x))), tools(k) ? h("span", "", null) : null);
  const width = (x: Field) => {
    if (k.sums.has(x.name)) return "14ch";
    if (num(k, x)) return "10ch";
    return x.type === "picker" ? "minmax(0,1.4fr)" : "minmax(0,2fr)";
  };
  const cols = ["3ch", ...b.columns.map(width), ...(tools(k) ? [d.rows.some((r) => folds(k, r) || r.menu?.length) ? "auto" : "32px"] : [])];
  const adder = fixed(k) ? null : h("div", "lqa", null, btn(b.add ?? "", "", undefined, undefined, { onClick: add }, b.max != null && d.rows.length >= b.max));
  const loose = errors(k).filter((e) => e.row == null && e.message).map((e, j) => h("p", e.tone === "warn" ? "lqe warn" : "lqe", { key: `e${j}` }, e.message));
  const empty = d.rows.length ? null : h("p", "empty", null, b.empty ?? "no lines yet");
  return h("div", "lq", { ...hooks, ref: root, style: { "--lq-cols": cols.join(" ") } }, head, empty, ...d.rows.flatMap((r, i) => line(k, r, i)), ...loose, adder, foot(k), saved);
}
