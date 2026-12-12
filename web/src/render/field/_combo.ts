import { fill } from "../../core/field/files.ts";
import { typing } from "../../core/field/match.ts";
import { shortlist } from "../../core/field/picker.ts";
import type { PickerField } from "../../gen/types.ts";
import { el, h } from "../dom.ts";
import { type FieldCtx, type FieldOut, word } from "./_view.ts";

type Box = { x: PickerField; c: FieldCtx; multi: boolean; id: string; was: string; picked: string[]; value: string; q: string; at: number; i: HTMLInputElement; held: HTMLInputElement; list: HTMLElement; chips: HTMLElement; root: HTMLElement };

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
const read = (s: string | null): unknown => {
  try {
    return s == null ? null : JSON.parse(s);
  } catch {
    return null;
  }
};
const now = (b: Box) => (b.multi ? b.picked : b.value);

function parts(x: PickerField, c: FieldCtx): Box {
  const multi = !!x.multi;
  const key = c.key + x.name;
  const id = `${key}:list`;
  const was = multi ? JSON.stringify(x.values ?? []) : JSON.stringify(String(x.value ?? ""));
  const kept = read(c.store.get(key) ?? was);
  const value = !multi && typeof kept === "string" ? kept : "";
  const held = Object.assign(el("input"), { type: "hidden", hidden: true, value: was });
  Object.assign(held.dataset, { draft: key, was });
  const i = Object.assign(el("input"), { name: `${x.name}:q`, value, placeholder: word(c, "pickFind"), autocomplete: "off" });
  const marks: [string, string][] = [["role", "combobox"], ["aria-label", x.label ?? x.name], ["aria-autocomplete", "list"], ["aria-expanded", "false"], ["aria-controls", id]];
  for (const [k, v] of marks) i.setAttribute(k, v);
  const list = Object.assign(el("div", "cbl"), { id, hidden: true });
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", x.label ?? x.name);
  const chips = el("span", "cbc");
  const root = h("span", "cb", ...(multi ? [chips] : []), i, held, list, ...(x.error ? [h("span", "fe", x.error)] : []));
  root.dataset["field"] = x.name;
  if (x.error) root.setAttribute("aria-invalid", "true");
  return { x, c, multi, id, was, picked: multi ? strings(kept) : [], value, q: "", at: -1, i, held, list, chips, root };
}

function tell(b: Box) {
  b.held.value = JSON.stringify(now(b));
  b.c.store.put(b.c.key + b.x.name, b.held.value === b.was ? null : b.held.value);
  b.root.dispatchEvent(new CustomEvent("field", { bubbles: true, detail: { name: b.x.name, value: now(b) } }));
  b.c.set?.(now(b));
}

function draw(b: Box) {
  const { hits, add } = shortlist(b.x, b.q, b.picked);
  const rows = [...hits, ...(add == null ? [] : [add])];
  if (b.at >= rows.length) b.at = rows.length - 1;
  const row = (o: string, n: number) => {
    const r = Object.assign(el("div", [n === hits.length ? "add" : "", n === b.at ? "on" : ""].filter(Boolean).join(" ")), { id: `${b.id}:${n}` });
    r.setAttribute("role", "option");
    r.setAttribute("aria-selected", String(n === b.at));
    r.textContent = n === hits.length ? fill(word(b.c, "pickAdd"), { q: o }) : o;
    r.addEventListener("mousedown", (e) => e.preventDefault());
    r.addEventListener("click", () => pick(b, o));
    return r;
  };
  b.list.replaceChildren(...rows.map(row));
  b.i.setAttribute("aria-expanded", String(!b.list.hidden));
  if (b.at >= 0 && !b.list.hidden) b.i.setAttribute("aria-activedescendant", `${b.id}:${b.at}`);
  else b.i.removeAttribute("aria-activedescendant");
}

function chipped(b: Box) {
  const chip = (o: string) => {
    const x = Object.assign(el("button", "cbx"), { type: "button" });
    x.setAttribute("aria-label", fill(word(b.c, "pickDrop"), { x: o }));
    x.addEventListener("click", () => drop(b, o));
    return h("span", "chip", h("span", "", o), x);
  };
  b.chips.replaceChildren(...b.picked.map(chip));
}

function open(b: Box, on: boolean) {
  b.list.hidden = !on;
  if (!on) b.at = -1;
  draw(b);
}

function pick(b: Box, o: string) {
  b.q = "";
  if (b.multi) [b.picked, b.i.value, b.at] = [[...b.picked, o], "", -1];
  else b.i.value = b.value = o;
  tell(b);
  chipped(b);
  open(b, b.multi);
}

function drop(b: Box, o: string) {
  b.picked = b.picked.filter((p) => p !== o);
  tell(b);
  chipped(b);
  draw(b);
  b.i.focus();
}

function keys(b: Box, e: KeyboardEvent) {
  const { hits, add } = shortlist(b.x, b.q, b.picked);
  const n = hits.length + (add == null ? 0 : 1);
  const k = e.key;
  if (k === "ArrowDown" || k === "ArrowUp") {
    e.preventDefault();
    b.list.hidden = false;
    b.at = n ? (b.at + (k === "ArrowDown" ? 1 : n - 1)) % n : -1;
    draw(b);
  } else if (k === "Enter") {
    e.preventDefault();
    e.stopImmediatePropagation();
    const o = b.at < hits.length ? hits[b.at] : add;
    if (!b.list.hidden && b.at >= 0 && o != null) pick(b, o);
  } else if (k === "Escape" && !b.list.hidden) {
    e.preventDefault();
    if (!b.multi) b.i.value = b.value;
    open(b, false);
  } else if (k === "Backspace" && b.multi && !b.i.value && b.picked.length) {
    drop(b, b.picked[b.picked.length - 1] ?? "");
  }
}

/// A searchable picker: a combobox box over the options its text keeps, the arrow keys and Return picking one; a multi picker draws its picks as chips and sends them as a list.
export function combo(x: PickerField, c: FieldCtx): FieldOut {
  const b = parts(x, c);
  const busy = (on: boolean) => (on ? b.root.setAttribute("aria-busy", "true") : b.root.removeAttribute("aria-busy"));
  const send = c.ask ? typing(c.ask, busy) : undefined;
  b.i.addEventListener("focus", () => ((b.q = b.multi || b.i.value !== b.value ? b.i.value : ""), open(b, true)));
  b.i.addEventListener("blur", () => (b.multi || (b.i.value = b.value), open(b, false)));
  b.i.addEventListener("input", () => ((b.q = b.i.value), (b.at = 0), open(b, true), send?.key(b.q)));
  b.i.addEventListener("keydown", (e) => keys(b, e));
  chipped(b);
  draw(b);
  return { el: b.root, sent: () => (b.multi ? b.picked : b.value || undefined) };
}
