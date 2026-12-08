import type { Field, LineItem, Lines } from "../../gen/types.ts";
import { balance, errors, fixed, hint, holds, label, minor, money, num, ro, rows, shown, total } from "../../core/kind/lines.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";

type Draft = { base: string; rows: LineItem[] };
const drafts = new Map<string, Draft>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

const picker = (x: Field) => {
  const s = el("select");
  const options = "options" in x && Array.isArray(x.options) ? x.options.map(String) : [];
  for (const o of ["", ...options]) s.append(Object.assign(el("option"), { value: o, textContent: o || (hint(x) ?? "choose…") }));
  return s;
};

const off = (e: HTMLElement, on: boolean) => {
  if (on) e.setAttribute("disabled", "");
};

type K = { b: Lines; c: Ctx; d: Draft; key: string; scale: number; sums: Set<string>; root: HTMLElement; foot: HTMLElement };

function check(k: K) {
  const a = k.b.action;
  if (!a) return;
  clearTimeout(timers.get(k.key));
  timers.set(k.key, setTimeout(() => void k.c.act({ action: a, block: k.b.id, values: { [k.b.name]: rows(k) } }), 400));
}

function totals(k: K): HTMLElement {
  const t = h("div", "lqt", el("span"));
  let named = false;
  for (const x of k.b.columns) {
    if (k.sums.has(x.name)) t.append(h("span", "num", h("span", "tk", label(x)), h("b", "", money(total(k, x.name), k.scale))));
    else {
      t.append(named ? el("span") : h("span", "tl", "total"));
      named = true;
    }
  }
  if (!fixed(k)) t.append(el("span"));
  return t;
}

function balanced(k: K, cols: string[]): HTMLElement {
  const { off, say } = balance(k, cols);
  const p = h("p", off ? "lqb off" : "lqb ok", say);
  p.setAttribute("role", "status");
  return p;
}

function paint(k: K) {
  const { b, d, foot } = k;
  k.root.querySelectorAll<HTMLElement>(".lqv").forEach((v) => {
    const r = d.rows.find((x) => x.id === v.dataset["row"]);
    const x = b.columns.find((y) => y.name === v.dataset["cell"]);
    if (r && x) v.textContent = shown(k, r, x);
  });
  foot.replaceChildren(...(k.sums.size ? [totals(k)] : []), ...(b.balance ? [balanced(k, b.balance)] : []));
  const out = foot.querySelector(".lqb.off") !== null;
  const s = b.submit;
  if (!s) return;
  const note = holds(k, out);
  const go = btn(s.label, "", undefined, s.action);
  off(go, Boolean(note) || s.off === true);
  go.onclick = () =>
    void k.c.act({ action: s.action, block: b.id, values: { ...s.values, [b.name]: rows(k) } }, go).then((ok) => {
      if (ok) drafts.delete(k.key);
    });
  foot.append(h("div", "ra", ...(note ? [h("p", "m lqw", `${note} to ${s.label}`)] : []), go));
}

function input(k: K, r: LineItem, i: number, x: Field, bad: boolean): HTMLElement {
  const f = x.type === "picker" ? picker(x) : Object.assign(el("input"), { type: "text", autocomplete: "off", placeholder: hint(x) ?? "", inputMode: num(k, x) ? "decimal" : "text" });
  const v = r.values[x.name];
  const m = k.sums.has(x.name) ? minor(v, k.scale) : null;
  f.name = `${k.b.name}.${i}.${x.name}`;
  f.value = m !== null ? money(m, k.scale) : typeof v === "string" || typeof v === "number" ? String(v) : "";
  f.setAttribute("aria-label", `${label(x)}, line ${i + 1}`);
  if (bad) f.setAttribute("aria-invalid", "true");
  f.oninput = f.onchange = () => {
    r.values[x.name] = f.value;
    paint(k);
    check(k);
  };
  return f;
}

function line(k: K, r: LineItem, i: number): HTMLElement[] {
  const mine = errors(k).filter((e) => e.row === r.id);
  const row = h("div", mine.length ? "lqr err" : "lqr", h("i", "lqn", String(i + 1)));
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", `line ${i + 1}`);
  for (const x of k.b.columns) {
    const bad = mine.some((e) => e.name === x.name);
    const box = h("label", `lqc${num(k, x) ? " num" : ""}${ro(k, x) ? " ro" : ""}${bad ? " err" : ""}`, h("span", "lqk", label(x)));
    const v = h("span", "lqv");
    Object.assign(v.dataset, { row: r.id, cell: x.name });
    box.append(ro(k, x) ? v : input(k, r, i, x, bad));
    row.append(box);
  }
  if (!fixed(k)) {
    const x = btn("×", "lqx");
    x.setAttribute("aria-label", `remove line ${i + 1}`);
    off(x, k.d.rows.length <= (k.b.min ?? 0));
    x.onclick = () => {
      k.d.rows.splice(i, 1);
      draw(k, (e) => e.querySelectorAll<HTMLElement>(".lqx")[i] ?? e.querySelector<HTMLElement>(".lqa button"));
      check(k);
    };
    row.append(x);
  }
  return [row, ...mine.map((e) => h("p", "lqe", e.message))];
}

function draw(k: K, focus?: (e: HTMLElement) => HTMLElement | null) {
  const { b, d, root } = k;
  const head = h("div", "lqh", el("span"), ...b.columns.map((x) => h("span", num(k, x) ? "num" : "", label(x))), ...(fixed(k) ? [] : [el("span")]));
  head.setAttribute("aria-hidden", "true");
  root.replaceChildren(head);
  if (!d.rows.length) root.append(h("p", "empty", b.empty ?? "no lines yet"));
  d.rows.forEach((r, i) => root.append(...line(k, r, i)));
  root.append(...errors(k).filter((e) => e.row == null).map((e) => h("p", "lqe", e.message)));
  if (!fixed(k)) {
    const add = btn(b.add ?? "");
    off(add, b.max != null && d.rows.length >= b.max);
    add.onclick = () => {
      let n = d.rows.length + 1;
      while (d.rows.some((r) => r.id === `new-${n}`)) n++;
      d.rows.push({ id: `new-${n}`, values: {} });
      draw(k, (e) => [...e.querySelectorAll<HTMLElement>(".lqr")].pop()?.querySelector<HTMLElement>("input, select") ?? null);
      check(k);
    };
    root.append(h("div", "lqa", add));
  }
  root.append(k.foot);
  paint(k);
  focus?.(root)?.focus();
}

export function lines(b: Lines, c: Ctx): HTMLElement {
  const key = `${c.screen}:${String(b.id)}`;
  const base = JSON.stringify(b.items);
  const was = drafts.get(key);
  const d: Draft = was?.base === base ? was : { base, rows: b.items.map((r) => ({ id: r.id, values: { ...r.values } })) };
  drafts.set(key, d);
  const k: K = { b, c, d, key, scale: b.scale ?? 2, sums: new Set(b.sum ?? []), root: el("div", "lq"), foot: el("div", "lqf") };
  const width = (x: Field) => (k.sums.has(x.name) ? "14ch" : num(k, x) ? "10ch" : x.type === "picker" ? "minmax(0,1.4fr)" : "minmax(0,2fr)");
  const cols = ["3ch", ...b.columns.map(width), ...(fixed(k) ? [] : ["32px"])];
  k.root.setAttribute("style", `--lq-cols: ${cols.join(" ")};`);
  draw(k);
  return k.root;
}
