import { createElement, isValidElement, type KeyboardEvent, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { defaultNote, type Field, fill, type Form, formColumns, formFields, groupKey, haptic, isChanged, type Lit, lit } from "../../../src/core/index.ts";
import { type Ctx, Cx } from "../act.ts";
import { act, badge, btn, urlOf, type V } from "../draw.ts";
import { type FieldView, word } from "../fields/_view.ts";
import { text } from "../fields/text.ts";
import { views } from "../gen/fields.ts";
import { h } from "../h.ts";
import { useAutosave } from "../save.ts";
import { FieldGroupView } from "../group.ts";
import { numpad } from "../numpad.ts";

const viewOf = (x: Field): FieldView => views[x.type] ?? text;
const note = (x: Field, def: string | null, was: string): [string, string] =>
  x.error ? ["fn err", x.error] : def != null ? ["fn def", def] : x.was != null ? ["fn was", `${was} ${x.was}`] : ["fn", x.doc ?? ""];

type Wait = { up: number; failed: number };
/// Where a form's fields put what they send and the files they wait on.
export type Held = { sent: Record<string, unknown>; wait(name: string, w: Wait): void; form: string; block?: string | undefined; send?: ((name: string, v: unknown) => unknown) | undefined; submit?: ((name: string, v: unknown) => void) | undefined; solo?: boolean };

function controlCx(x: Field, key: string, cx: Ctx, held: Held) {
  const hold = (sent: unknown, w: Wait) => {
    held.sent[x.name] = sent;
    held.wait(x.name, w);
    cx.put(x.name, lit(x, sent), held.form);
  };
  return { locale: cx.locale, key, value: cx.held(x.name, held.form), put: (to: Lit) => cx.put(x.name, to, held.form), screen: cx.screen, block: held.block, file: cx.file, hold, send: held.send && ((v: unknown) => held.send?.(x.name, v)), submit: held.submit && ((v: unknown) => held.submit?.(x.name, v)), found: "filters" in x && typeof x.filters === "string" ? cx.seek[x.filters] : undefined };
}

const rowClass = (x: Field, row: string | undefined, solo: boolean | undefined, chg: boolean) =>
  `fd${row ?? ""}${solo ? " solo" : ""}${x.error ? " err" : ""}${chg ? " chg" : ""}${x.open ? " open" : ""}${x.divider ? " dv" : ""}`;

function fieldHead(x: Field, cx: Ctx, label: string, chg: boolean, changedWord: string, cls: string, say: string, whole?: boolean): [ReactNode, boolean, ReactNode] {
  const tag = x.badge ? badge("b-field__badge", x.badge, cx) : null;
  const pop = isValidElement(tag) && tag.type !== "span";
  if (whole) return [tag, pop, null];
  const dot = x.type === "toggle" && chg ? h("span", "b-changed", { role: "img", "aria-label": changedWord, title: changedWord }) : null;
  return [tag, pop, h("span", "fl", null, h("span", "fk", null, label, dot), tag ? " " : null, tag, h("span", cls, null, say))];
}

const fieldAttrs = (x: Field, cx: Ctx, label: string, nameIt: boolean, desc: string | undefined) => ({
  name: x.name,
  disabled: cx.v.disabled.has(x.name) || undefined,
  "aria-invalid": x.error ? "true" : undefined,
  "aria-label": nameIt ? label : undefined,
  "aria-description": desc,
});

/// A field as a `.fd` label: its name and note (`shown` over it), then the control its type's view draws.
export function field(x: Field, key: string, cx: Ctx, held: Held, shown?: [string, string]) {
  const v = viewOf(x);
  const w = (k: string) => word(cx, k);
  const now = cx.held(x.name, held.form);
  const chg = isChanged(x, now);
  const def = defaultNote(x, now, w);
  const group = Boolean(v.group?.(x));
  const label = x.label ?? x.name;
  const [cls, say] = shown ?? note(group ? { ...x, error: null } : x, def, w("was"));
  const said = Object.prototype.hasOwnProperty.call(cx.edits[held.form] ?? {}, x.name) ? cx.v.says[x.name] : undefined;
  const [tag, pop, head] = fieldHead(x, cx, label, chg, w("changed"), cls, say, v.whole);
  const desc = chg ? (def ?? w("changed")) : undefined;
  const attrs = fieldAttrs(x, cx, label, !group && pop, desc);
  const control = v.draw(x, { ...controlCx(x, key, cx, held), note: h("span", cls, null, say), badge: tag }, attrs);
  return h(group || v.whole || pop ? "div" : "label", rowClass(x, v.row, held.solo, chg), { key: x.name, hidden: cx.v.hidden.has(x.name) || undefined }, head, control, said ? h("span", "fe", null, said) : null);
}

/// Whether a field's view holds the submit at its value in local state.
export const holding = (fields: Field[], cx: Ctx, form: string): boolean => fields.some((x) => viewOf(x).held?.(x, cx.held(x.name, form)) === true);

/// The values the fields send, as an action's `values` (a toggle is a bool, an upload its ids, an empty secret is left out).
export function values(fields: Field[], sent: Record<string, unknown>, cx: Ctx, form: string): Record<string, unknown> {
  const v: Record<string, unknown> = {};
  for (const x of fields) {
    const own = viewOf(x).sent;
    const now = cx.held(x.name, form);
    const got = Object.prototype.hasOwnProperty.call(sent, x.name) ? sent[x.name] : own ? own(x, now, cx.locale) : now;
    if (typeof got === "string" || typeof got === "boolean" || typeof got === "number" || Array.isArray(got)) v[x.name] = got;
  }
  return v;
}

/// Registers a mounted form under `id` so a button or act naming it reads the same values its submit sends.
export function useFormRef(id: string | null | undefined, read: () => Record<string, unknown> | null, clear: () => void) {
  const cx = useContext(Cx);
  const now = useRef({ read, clear });
  now.current = { read, clear };
  useEffect(() => {
    if (!id) return;
    const ref = { read: () => now.current.read(), clear: () => now.current.clear() };
    cx.forms.set(id, ref);
    return () => {
      if (cx.forms.get(id) === ref) cx.forms.delete(id);
    };
  }, [cx.forms, id]);
}

const liveAction = (b: Form): string | undefined => (b.submit || b.autosave ? undefined : (b.action ?? undefined));
const isSolo = (b: Form): boolean => !b.submit && (b.fields?.length ?? 0) === 1 && !(b.groups?.length);

const onEnter = (send: () => void) => (e: KeyboardEvent) => {
  if (e.key !== "Enter" || !(e.target instanceof HTMLInputElement) || e.target.type === "checkbox") return;
  e.preventDefault();
  send();
};

function formRows(b: Form, cx: Ctx, held: Held, live: string | undefined): ReactNode[] {
  const top = (b.fields ?? []).map((x) => field(x, `draft:${cx.screen}:${String(b.id)}:`, cx, held));
  const groups = (b.groups ?? []).map((g, i) => createElement(FieldGroupView, { key: `${groupKey(g)}:${i}`, b, g, cx, held, live }));
  return [...top, ...groups];
}

function submitButton(b: Form, s: NonNullable<Form["submit"]>, cx: Ctx, off: boolean, send: () => void) {
  const busy = cx.busy.has(b.id ?? s.action);
  return btn(busy ? "sending…" : s.label, "", undefined, s.action, { "data-submit": "", onClick: send }, off);
}

export function form({ b, hooks }: V<Form>) {
  const cx = useContext(Cx);
  const s = b.submit;
  const sent = useRef<Record<string, unknown>>({});
  const [waits, setWaits] = useState<Record<string, Wait>>({});
  const all = formFields(b);
  const live = liveAction(b);
  const formId = b.id ?? "";
  const [stop, wait] = waiting(b, all, cx, waits);
  useFormRef(b.id, () => (stop ? null : values(all, sent.current, cx, formId)), () => all.forEach((x) => cx.put(x.name, undefined, formId)));
  const [saved, edited] = useAutosave(b.autosave, cx, b.id, () => values(all, sent.current, cx, formId));
  const heard = b.autosave ? { onInput: edited, onChange: edited } : null;
  const out = live ? (name: string, v: unknown) => cx.act({ action: live, block: b.id, values: { [name]: v } }) : undefined;
  const off = (b.id != null && cx.v.disabled.has(b.id)) || stop;
  const send = (extra?: Record<string, unknown>) => {
    if (!s || off || s.off || holding(all, cx, formId)) return;
    const v = { ...values(all, sent.current, cx, formId), ...extra };
    if (!s.empty && Object.values(v).every((x) => !String(x || "").trim())) return;
    void cx.act({ action: s.action, block: b.id, values: { ...s.values, ...v } }).then((ok) => ok && all.forEach((x) => cx.put(x.name, undefined, formId)));
  };
  const held: Held = {
    sent: sent.current,
    wait: (n, w) => setWaits((o) => ({ ...o, [n]: w })),
    form: formId,
    block: b.id ?? undefined,
    send: out,
    submit: s ? (n, v) => send({ [n]: v }) : undefined,
    solo: isSolo(b),
  };
  const rows = [...formRows(b, cx, held, live), numpad(b)];
  const [cls, grid] = cols(b);
  const wide = `${cls}${b.inline ? " inline" : ""}`;
  if (!s) return h("div", `form as-surface${wide}`, { ...hooks, ...heard, "data-id": formId, style: grid }, ...rows, saved);
  const go = submitButton(b, s, cx, off, () => send());
  return h("div", wide || b.numpad ? `form as-surface${wide}` : "form say", { ...hooks, ...heard, "data-id": formId, style: grid, "data-busy": stop ? "" : undefined, onKeyDown: onEnter(() => send()) }, ...rows, wait, saved, footer(b, cx, go));
}

function waiting(b: Form, allFields: Field[], cx: Ctx, waits: Record<string, Wait>): [boolean, ReactNode] {
  const all = Object.values(waits), up = all.reduce((n, w) => n + w.up, 0), bad = all.some((w) => w.failed > 0);
  const line = bad ? word(cx, "stuck") : up ? fill(word(cx, up > 1 ? "waitN" : "wait1"), { n: up }) : "";
  const wait = allFields.some((x) => viewOf(x).waits) ? h("span", `say-busy${bad ? " bad" : ""}`, null, line) : null;
  return [up > 0 || bad || holding(allFields, cx, b.id ?? ""), wait];
}

/// The class and style that draw a form's `columns` fields to a line, or none.
export const cols = (b: Form): [string, { "--cols": number } | undefined] => {
  const n = formColumns(b);
  return n ? [" cols", { "--cols": n }] : ["", undefined];
};

/// The submit button, or a `.foot` of the form's `beside` act then the submit, side by side at equal width.
export function footer(b: Form, cx: Ctx, go: ReactNode, cls = "") {
  const a = b.beside;
  if (!a) return cls ? h("div", cls, null, go) : go;
  const url = urlOf(a.tap);
  const run = () => (a.tap ? (haptic(a.haptic), cx.tap(a.tap)) : void cx.act({ action: a.action ?? "", values: a.values, confirm: a.confirm, haptic: a.haptic, form: a.form }));
  return h("div", `${cls} foot`.trim(), null, act(a, a.tone === "bad" ? "bad" : "", cx, url, url ? undefined : run), go);
}
