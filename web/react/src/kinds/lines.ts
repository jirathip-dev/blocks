import { type ReactNode, useContext, useLayoutEffect, useReducer, useRef } from "react";
import type { Field, LineItem, Lines } from "../../../src/core/index.ts";
import { balance, errors, fixed, hint, holds, label, minor, money, num, ro, rows, type Sheet, shown, total } from "../../../src/core/kind/lines.ts";
import { type Ctx, Cx } from "../act.ts";
import { btn, type V } from "../draw.ts";
import { h } from "../h.ts";

type Draft = { base: string; rows: LineItem[]; gen: number };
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
  return h("div", "lqt", null, h("span", "", null), ...each, fixed(k) ? null : h("span", "", null));
}


type Then = (e: HTMLElement) => HTMLElement | null | undefined;
type Live = K & { key: string; redraw: () => void; check: () => void; change: (then: Then) => void };

const text = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "");

function input(k: Live, r: LineItem, i: number, x: Field, bad: boolean) {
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
    "aria-invalid": bad ? "true" : undefined,
    onChange: put,
  };
  if (x.type !== "picker") return h("input", "", { ...own, type: "text", autoComplete: "off", placeholder: hint(x) ?? "", inputMode: num(k, x) ? "decimal" : "text" });
  const options = "options" in x && Array.isArray(x.options) ? x.options.map(String) : [];
  return h("select", "", own, ...["", ...options].map((o) => h("option", "", { key: o, value: o }, o || (hint(x) ?? "choose…"))));
}

function line(k: Live, r: LineItem, i: number): ReactNode[] {
  const mine = errors(k).filter((e) => e.row === r.id);
  const cols = k.b.columns.map((x) => {
    const bad = mine.some((e) => e.name === x.name);
    const v = ro(k, x) ? h("span", "lqv", { "data-row": r.id, "data-cell": x.name }, shown(k, r, x)) : input(k, r, i, x, bad);
    return h("label", `lqc${num(k, x) ? " num" : ""}${ro(k, x) ? " ro" : ""}${bad ? " err" : ""}`, null, h("span", "lqk", null, label(x)), v);
  });
  const drop = () => {
    k.d.rows.splice(i, 1);
    k.change((e) => e.querySelectorAll<HTMLElement>(".lqx")[i] ?? e.querySelector<HTMLElement>(".lqa button"));
  };
  const x = fixed(k) ? null : btn("×", "lqx", undefined, undefined, { "aria-label": `remove line ${i + 1}`, onClick: drop }, k.d.rows.length <= (k.b.min ?? 0));
  const row = h("div", mine.length ? "lqr err" : "lqr", { key: r.id, role: "group", "aria-label": `line ${i + 1}` }, h("i", "lqn", null, String(i + 1)), ...cols, x);
  return [row, ...mine.map((e, j) => h("p", "lqe", { key: `${r.id}:e${j}` }, e.message))];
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
  const d: Draft = was?.base === base ? was : { base, rows: b.items.map((r) => ({ id: r.id, values: { ...r.values } })), gen: 0 };
  drafts.set(key, d);
  useLayoutEffect(() => {
    const f = focus.current;
    focus.current = null;
    if (f && root.current) f(root.current)?.focus();
  });
  const check = () => {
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
  const head = h("div", "lqh", { "aria-hidden": "true" }, h("span", "", null), ...b.columns.map((x) => h("span", num(k, x) ? "num" : "", null, label(x))), fixed(k) ? null : h("span", "", null));
  const width = (x: Field) => {
    if (k.sums.has(x.name)) return "14ch";
    if (num(k, x)) return "10ch";
    return x.type === "picker" ? "minmax(0,1.4fr)" : "minmax(0,2fr)";
  };
  const cols = ["3ch", ...b.columns.map(width), ...(fixed(k) ? [] : ["32px"])];
  const adder = fixed(k) ? null : h("div", "lqa", null, btn(b.add ?? "", "", undefined, undefined, { onClick: add }, b.max != null && d.rows.length >= b.max));
  const loose = errors(k).filter((e) => e.row == null).map((e) => h("p", "lqe", null, e.message));
  const empty = d.rows.length ? null : h("p", "empty", null, b.empty ?? "no lines yet");
  return h("div", "lq", { ...hooks, ref: root, style: { "--lq-cols": cols.join(" ") } }, head, empty, ...d.rows.flatMap((r, i) => line(k, r, i)), ...loose, adder, foot(k));
}
