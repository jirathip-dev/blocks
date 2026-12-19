import { defaultNote, isChanged } from "../../core/field/changed.ts";
import { fill } from "../../core/field/files.ts";
import { lit, view } from "../../core/eval.ts";
import { formColumns } from "../../core/kind/form.ts";
import { views } from "../../gen/fields.ts";
import type { Field, Form } from "../../gen/types.ts";
import { type FieldView, word } from "../field/_view.ts";
import { text } from "../field/text.ts";
import { fire, offable, readable, sends, urlOf } from "../act.ts";
import { type Ctx, sent } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { autosave } from "../autosave.ts";
import { badge } from "../badge.ts";
import { groups } from "../group.ts";
import { numpad } from "../numpad.ts";

/// A drawn field: its `.fd` row, its name, the value it sends and the files it waits on.
export type Drawn = { row: HTMLElement; name: string; sent(): unknown; busy?: (() => { up: number; failed: number }) | undefined; held?: (() => boolean) | undefined };

/// Whether any field in `all` is still uploading, failed or held.
export const blocked = (all: Drawn[]): boolean => all.some((d) => (d.busy?.().up ?? 0) > 0 || (d.busy?.().failed ?? 0) > 0 || d.held?.());

function wireSubmit(f: HTMLElement, b: Form, s: NonNullable<Form["submit"]>, c: Ctx, all: Drawn[]): () => void {
  const go = btn(s.label, "", undefined, s.action);
  go.dataset["submit"] = "";
  const face = go.firstElementChild ?? go;
  const fc0 = { locale: c.locale ?? {}, store: c.store, key: "", screen: c.screen };
  const wait = el("span", "say-busy");
  const hold = () => {
    const up = all.reduce((n, d) => n + (d.busy?.().up ?? 0), 0), bad = all.some((d) => (d.busy?.().failed ?? 0) > 0);
    f.toggleAttribute("data-busy", up > 0 || bad || all.some((d) => d.held?.()));
    go.toggleAttribute("disabled", f.hasAttribute("data-busy"));
    wait.className = `say-busy${bad ? " bad" : ""}`;
    wait.textContent = bad ? word(fc0, "stuck") : up ? fill(word(fc0, up > 1 ? "waitN" : "wait1"), { n: up }) : "";
  };
  const send = () => {
    const v = values(all);
    if (f.hasAttribute("data-busy") || go.hasAttribute("disabled")) return;
    const state = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, lit(null, x)]));
    if ((!s.empty && Object.values(v).every((x) => !String(x || "").trim())) || Object.keys(view(b, state).says).length) return;
    face.textContent = "sending…";
    c.act({ action: s.action, block: b.id, values: { ...s.values, ...v } }, go)
      .then((ok) => ok && sent(f, c.store))
      .finally(() => (face.textContent = s.label));
  };
  go.onclick = send;
  if (all.some((d) => d.busy)) f.addEventListener("field", hold);
  if (all.some((d) => d.held)) {
    for (const e of ["input", "change"]) f.addEventListener(e, hold);
    hold();
  }
  f.querySelector("input")?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    send();
  });
  f.append(...(all.some((d) => d.busy) ? [wait] : []), footer(b, c, go));
  return send;
}

export function form(b: Form, c: Ctx): HTMLElement {
  const f = columns(b, el("div", `form${b.submit && !formColumns(b) && !b.inline && !b.numpad ? " say" : " as-surface"}${b.inline ? " inline" : ""}`));
  f.dataset["id"] = b.id ?? "";
  const s = b.submit;
  const live = s || b.autosave ? undefined : (b.action ?? undefined);
  let send = () => {};
  const drawField = (x: Field) =>
    field(x, `draft:${c.screen}:${String(b.id)}:`, c, live ? (v) => c.act({ action: live, block: b.id, values: { [x.name]: v } }) : undefined, b.id ?? undefined, s ? () => send() : undefined);
  const top = (b.fields ?? []).map(drawField);
  const all: Drawn[] = [...top];
  const groupEls = groups(b, c, drawField, all, live);
  f.append(...top.map((d) => d.row), ...groupEls);
  numpad(f, b, c);
  readable(f, () => (blocked(all) ? null : values(all)));
  if (!s && top.length === 1 && !groupEls.length) top[0]?.row.classList.add("solo");
  saving(f, b, c, all);
  if (!s) return f;
  send = wireSubmit(f, b, s, c, all);
  return f;
}

/// Appends the form's autosave status to `f` and saves on each edit in it, when it asks for autosave.
export function saving(f: HTMLElement, b: Form, c: Ctx, all: Drawn[]) {
  if (!b.autosave) return;
  const a = autosave(b.autosave, c, b.id, () => values(all));
  for (const e of ["input", "change"]) f.addEventListener(e, a.edited);
  f.append(a.status);
}

/// The form's element set to draw `columns` fields to a line, when it asks for two or more.
export function columns(b: Form, f: HTMLElement): HTMLElement {
  const n = formColumns(b);
  if (!n) return f;
  f.classList.add("cols");
  f.style.setProperty("--cols", String(n));
  return f;
}

/// The submit button, or a `.foot` of the form's `beside` act then the submit, side by side at equal width.
export function footer(b: Form, c: Ctx, go: HTMLElement, cls = ""): HTMLElement {
  const a = b.beside;
  if (!a) return cls ? h("div", cls, go) : go;
  const x = btn(a.label, a.tone === "bad" ? "bad" : "", urlOf(a.tap), sends(a.tap, a.action));
  x.onclick = () => fire(a, x, c);
  return h("div", `${cls} foot`.trim(), offable(x, a), go);
}

const note = (x: Field, def: string | null, was: string): [string, string] =>
  x.error ? ["fn err", x.error] : def != null ? ["fn def", def] : x.was != null ? ["fn was", `${was} ${x.was}`] : ["fn", x.doc ?? ""];

function changedDot(label: string): HTMLElement {
  const d = el("span", "b-changed");
  d.setAttribute("role", "img");
  d.setAttribute("aria-label", label);
  d.title = label;
  return d;
}

function ariaTarget(control: HTMLElement): HTMLElement {
  return control.matches("input, select, textarea")
    ? control
    : (control.querySelector<HTMLElement>("[role=radiogroup], input[name], select[name], input, select, textarea") ?? control);
}

function syncDot(x: Field, fk: HTMLElement | null, chg: boolean, dot: HTMLElement | null, label: string): HTMLElement | null {
  if (x.type !== "toggle" || !fk) return dot;
  if (chg && !dot) {
    const d = changedDot(label);
    fk.append(d);
    return d;
  }
  if (!chg && dot) dot.remove();
  return chg ? dot : null;
}

function makeSync(
  x: Field,
  shown: Field,
  row: HTMLElement,
  fk: HTMLElement | null,
  noteEl: HTMLElement,
  target: HTMLElement,
  read: () => unknown,
  w: (k: string) => string,
): () => void {
  let dot: HTMLElement | null = null;
  return () => {
    const now = read() ?? "";
    const chg = isChanged(x, now);
    const def = defaultNote(x, now, w);
    const [cls, say] = note(shown, def, w("was"));
    noteEl.className = cls;
    noteEl.textContent = say;
    row.classList.toggle("chg", chg);
    dot = syncDot(x, fk, chg, dot, w("changed"));
    const desc = chg ? (def ?? w("changed")) : null;
    if (desc) target.setAttribute("aria-description", desc);
    else target.removeAttribute("aria-description");
  };
}

function rowShell(v: FieldView, x: Field, grp: boolean, out: HTMLElement, noteEl: HTMLElement, head?: HTMLElement): [HTMLElement, HTMLElement | null] {
  if (v.whole) return [out, null];
  const label = x.label ?? x.name;
  const [tag, pop] = fieldBadge(x);
  const fk = h("span", "fk", label);
  const row = h(grp || pop || out.classList.contains("rt") ? "div" : "label", rowClass(x, v.row), h("span", "fl", fk, ...tag, ...(head ? [head] : []), noteEl));
  wireControl(x, out, label, !grp && pop);
  row.append(out);
  return [row, fk];
}

const fieldBadge = (x: Field): [Array<string | HTMLElement | DocumentFragment>, boolean] => {
  const b = x.badge ? badge("b-field__badge", x.badge) : null;
  const pop = b !== null && (b instanceof HTMLElement ? b.tagName === "BUTTON" : Boolean(b.querySelector("button")));
  return [b ? [" ", b] : [], pop];
};

const rowClass = (x: Field, row?: string) => `fd${row ?? ""}${x.error ? " err" : ""}${x.open ? " open" : ""}${x.divider ? " dv" : ""}`;

function wireControl(x: Field, node: HTMLElement, label: string, nameIt: boolean) {
  if (node instanceof HTMLInputElement || node instanceof HTMLSelectElement) node.name = x.name;
  if (nameIt) {
    const ctrl = node instanceof HTMLInputElement || node instanceof HTMLSelectElement || node instanceof HTMLTextAreaElement ? node : node.querySelector("input, select, textarea");
    if (ctrl && !ctrl.hasAttribute("aria-label")) ctrl.setAttribute("aria-label", label);
  }
  if (x.error) node.setAttribute("aria-invalid", "true");
}

/// A field as a `.fd` label: its name and note, then the control its type's view draws; `set` hears each committed value.
export function field(x: Field, key: string, c: Ctx, set?: (v: unknown) => unknown, block?: string, submit?: () => void): Drawn {
  const query = x.type === "picker" ? x.query : undefined;
  const ask = query ? (q: string) => c.act({ action: query, values: { [x.name]: q } }) : undefined;
  let sync = () => {};
  const fc = { locale: c.locale ?? {}, store: c.store, key, set: set ? (val: unknown) => (sync(), set(val)) : undefined, ask, screen: c.screen, block, file: c.file, warned: c.warned, submit };
  const w = (k: string) => word(fc, k);
  const v: FieldView = views[x.type] ?? text;
  const grp = v.group?.(x) === true;
  const noteEl = h("span", "fn", "");
  const out = v.whole ? v.draw(x, { ...fc, note: noteEl }) : v.draw(x, fc);
  const [row, fk] = rowShell(v, x, grp, out.el, noteEl, out.head);
  sync = makeSync(x, grp ? { ...x, error: null } : x, row, fk, noteEl, ariaTarget(out.el), out.sent, w);
  sync();
  if (x.default != null && x.changed == null) {
    for (const e of ["input", "change", "field"]) row.addEventListener(e, sync);
  }
  return v.whole ? { row, name: x.name, sent: out.sent, held: out.held } : { row, name: x.name, sent: out.sent, busy: out.busy };
}

/// The values the fields send, as an action's `values` (a toggle is a bool, an upload its ids, an empty secret is left out).
export function values(all: Drawn[]): Record<string, unknown> {
  const v: Record<string, unknown> = {};
  for (const d of all) {
    const s = d.sent();
    if (typeof s === "string" || typeof s === "boolean" || typeof s === "number" || Array.isArray(s)) v[d.name] = s;
  }
  return v;
}
