import type { Field, LineItem, Lines } from "../../gen/types.ts";
import { balance, drop, errors, fixed, folds, hint, holds, label, mark, minor, money, note, num, ro, rows, shown, tools, total, under as underOf } from "../../core/kind/lines.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h, nodes } from "../dom.ts";
import { toolbar } from "../field/text.ts";
import { rich } from "../text.ts";
import { words } from "../../gen/words.ts";
import { menu } from "../menu.ts";
import { autosave } from "../autosave.ts";

type Draft = { base: string; rows: LineItem[]; open: Set<string> };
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

type K = { b: Lines; c: Ctx; d: Draft; key: string; scale: number; sums: Set<string>; root: HTMLElement; foot: HTMLElement; save?: ReturnType<typeof autosave> };

function check(k: K) {
  k.save?.edited();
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
  if (tools(k)) t.append(el("span"));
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
    if (r && x?.type === "text" && x.rich) v.replaceChildren(...nodes(rich(shown(k, r, x), k.c.locale?.lang === "th")));
    else if (r && x) v.textContent = shown(k, r, x);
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

const area = (x: Field) => Object.assign(el("textarea"), { rows: "lines" in x && typeof x.lines === "number" ? Math.max(1, x.lines) : 2, placeholder: hint(x) ?? "" });

function input(k: K, r: LineItem, i: number, x: Field, bad: string): HTMLElement {
  const rt = x.type === "text" && x.rich === true;
  const line = () => Object.assign(el("input"), { type: "text", autocomplete: "off", placeholder: hint(x) ?? "", inputMode: num(k, x) ? "decimal" : "text" });
  const f = x.type === "picker" ? picker(x) : (rt && area(x)) || line();
  const v = r.values[x.name];
  const m = k.sums.has(x.name) ? minor(v, k.scale) : null;
  f.name = `${k.b.name}.${i}.${x.name}`;
  f.value = m !== null ? money(m, k.scale) : typeof v === "string" || typeof v === "number" ? String(v) : "";
  f.setAttribute("aria-label", `${label(x)}, line ${i + 1}`);
  if (bad === "err") f.setAttribute("aria-invalid", "true");
  f.oninput = f.onchange = () => {
    r.values[x.name] = f.value;
    paint(k);
    check(k);
  };
  if (!rt || !(f instanceof HTMLTextAreaElement)) return f;
  const lang = k.c.locale?.lang === "th" ? 1 : 0;
  return h("span", "ml rt", toolbar(f, (key) => words[key]?.[lang] ?? ""), f);
}

function under(k: K, r: LineItem, i: number, name: string, on: boolean): HTMLElement {
  const v = r.values[name];
  const f = Object.assign(el("input"), { type: "text", autocomplete: "off", name: `${k.b.name}.${i}.${name}`, value: typeof v === "string" ? v : "", readOnly: !on });
  f.setAttribute("aria-label", `${name}, line ${i + 1}`);
  f.oninput = () => {
    r.values[name] = f.value;
    check(k);
  };
  return f;
}

function box(k: K, r: LineItem, i: number, x: Field, bad: string): HTMLElement {
  const second = underOf(x);
  const two = (x.type === "text" && x.rich === true) || second !== null;
  const b = h(two ? "div" : "label", `lqc${num(k, x) ? " num" : ""}${ro(k, x) ? " ro" : ""}${bad ? ` ${bad}` : ""}`, h("span", "lqk", label(x)));
  const v = h("span", "lqv");
  Object.assign(v.dataset, { row: r.id, cell: x.name });
  b.append(ro(k, x) ? v : input(k, r, i, x, bad));
  if (second !== null) b.append(under(k, r, i, second, !ro(k, x)));
  return b;
}

function noted(k: K, r: LineItem, i: number): HTMLElement {
  const f = Object.assign(el("input"), { type: "text", autocomplete: "off", name: `${k.b.name}.${i}.note`, value: typeof r.values["note"] === "string" ? r.values["note"] : "" });
  f.setAttribute("aria-label", `Note, line ${i + 1}`);
  f.oninput = () => {
    r.values["note"] = f.value;
    check(k);
  };
  return h("label", "lqc lqnote", h("span", "lqtag", "Note"), f);
}

function tail(k: K, r: LineItem, i: number, fold: string): HTMLElement {
  const t = h("span", "lqo");
  if (folds(k, r)) {
    const open = k.d.open.has(r.id);
    const c = btn(open ? "▾" : "▸", "lqch");
    c.setAttribute("aria-expanded", String(open));
    c.setAttribute("aria-controls", fold);
    c.setAttribute("aria-label", `details, line ${i + 1}`);
    c.onclick = () => {
      if (open) k.d.open.delete(r.id);
      else k.d.open.add(r.id);
      draw(k, (e) => e.querySelectorAll<HTMLElement>(".lqch")[[...k.d.rows].filter((x) => folds(k, x)).indexOf(r)] ?? null);
    };
    t.append(c);
  }
  const acts = (r.menu ?? []).map((a) => ({ ...a, values: { ...a.values, row: r.id } }));
  t.append(...menu(`row-${r.id}`, "⋯", acts, "lqm", k.c, { block: k.b.id, said: `More, line ${i + 1}` }));
  if (!fixed(k)) {
    const x = btn("×", "lqx");
    x.setAttribute("aria-label", `remove line ${i + 1}`);
    off(x, k.d.rows.length <= (k.b.min ?? 0));
    x.onclick = () => {
      k.d.rows = drop(k.d.rows, r.id);
      draw(k, (e) => e.querySelectorAll<HTMLElement>(".lqx")[i] ?? e.querySelector<HTMLElement>(".lqa button"));
      check(k);
    };
    t.append(x);
  }
  return t;
}

function detail(k: K, r: LineItem, i: number, id: string): HTMLElement {
  const d = h("div", "lqd", ...(k.b.detail ?? []).map((x) => box(k, r, i, x, "")), ...kids(r.blocks ?? [], k.c));
  Object.assign(d, { id, hidden: !k.d.open.has(r.id) });
  d.setAttribute("role", "group");
  d.setAttribute("aria-label", `details, line ${i + 1}`);
  return d;
}

function line(k: K, r: LineItem, i: number): HTMLElement[] {
  const mine = errors(k).filter((e) => e.row === r.id);
  const fold = `${k.c.screen}-${String(k.b.id)}-${r.id}-detail`.replace(/[^\w-]/g, "-");
  const cls = ["lqr", mark(mine), note(r) ? "note" : "", r.parent == null ? "" : "sub"].filter(Boolean).join(" ");
  const row = h("div", cls, h("i", "lqn", String(i + 1)));
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", `line ${i + 1}`);
  if (note(r)) row.append(noted(k, r, i));
  else for (const x of k.b.columns) row.append(box(k, r, i, x, mark(mine, x.name)));
  if (tools(k)) row.append(tail(k, r, i, fold));
  const said = mine.filter((e) => e.message).map((e) => h("p", e.tone === "warn" ? "lqe warn" : "lqe", e.message ?? ""));
  return [row, ...said, ...(folds(k, r) ? [detail(k, r, i, fold)] : [])];
}

function draw(k: K, focus?: (e: HTMLElement) => HTMLElement | null) {
  const { b, d, root } = k;
  const head = h("div", "lqh", el("span"), ...b.columns.map((x) => h("span", num(k, x) ? "num" : "", label(x))), ...(tools(k) ? [el("span")] : []));
  head.setAttribute("aria-hidden", "true");
  root.replaceChildren(head);
  if (!d.rows.length) root.append(h("p", "empty", b.empty ?? "no lines yet"));
  d.rows.forEach((r, i) => root.append(...line(k, r, i)));
  root.append(...errors(k).filter((e) => e.row == null && e.message).map((e) => h("p", e.tone === "warn" ? "lqe warn" : "lqe", e.message ?? "")));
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
  root.append(k.foot, ...(k.save ? [k.save.status] : []));
  paint(k);
  focus?.(root)?.focus();
}

export function lines(b: Lines, c: Ctx): HTMLElement {
  const key = `${c.screen}:${String(b.id)}`;
  const base = JSON.stringify(b.items);
  const was = drafts.get(key);
  const d: Draft = was?.base === base ? was : { base, rows: b.items.map((r) => ({ ...r, values: { ...r.values } })), open: new Set(b.items.filter((r) => r.open).map((r) => r.id)) };
  drafts.set(key, d);
  const k: K = { b, c, d, key, scale: b.scale ?? 2, sums: new Set(b.sum ?? []), root: el("div", "lq"), foot: el("div", "lqf") };
  if (b.autosave) k.save = autosave(b.autosave, c, b.id, () => ({ [b.name]: rows(k) }));
  const width = (x: Field) => (k.sums.has(x.name) ? "14ch" : num(k, x) ? "10ch" : x.type === "picker" ? "minmax(0,1.4fr)" : "minmax(0,2fr)");
  const cols = ["3ch", ...b.columns.map(width), ...(tools(k) ? [d.rows.some((r) => folds(k, r) || r.menu?.length) ? "auto" : "32px"] : [])];
  k.root.setAttribute("style", `--lq-cols: ${cols.join(" ")};`);
  draw(k);
  return k.root;
}
