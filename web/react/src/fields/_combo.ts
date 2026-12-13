import { type KeyboardEvent, useContext, useRef, useState } from "react";
import { fill, type PickerField, shortlist, typing } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { h } from "../h.ts";
import { type FieldCx, word } from "./_view.ts";

function useCombo(x: PickerField, c: FieldCx) {
  const cx = useContext(Cx);
  const multi = !!x.multi;
  const value = c.value == null ? String(x.value ?? "") : String(c.value);
  const [picked, setPicked] = useState<string[]>(x.values ?? []);
  const [text, setText] = useState(multi ? "" : value);
  const [q, setQ] = useState("");
  const [at, setAt] = useState(-1);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ask = useRef(x.query);
  ask.current = x.query;
  const sender = useRef<ReturnType<typeof typing> | null>(null);
  const send = (sender.current ??= typing((s) => ask.current && cx.act({ action: ask.current, values: { [x.name]: s } }), setBusy));
  const { hits, add } = shortlist(x, q, picked);
  const rows = [...hits, ...(add == null ? [] : [add])];
  const on = Math.min(at, rows.length - 1);
  const keep = (next: string[]) => (setPicked(next), c.hold(next, { up: 0, failed: 0 }));
  const pick = (o: string) => {
    setQ("");
    setAt(-1);
    if (multi) return (keep([...picked, o]), setText(""));
    c.put(o);
    setText(o);
    setOpen(false);
  };
  const drop = (o: string) => keep(picked.filter((p) => p !== o));
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    const k = e.key;
    if (k === "ArrowDown" || k === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setAt(rows.length ? (on + (k === "ArrowDown" ? 1 : rows.length - 1)) % rows.length : -1);
    } else if (k === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      const o = rows[on];
      if (open && on >= 0 && o != null) pick(o);
    } else if (k === "Escape" && open) {
      e.preventDefault();
      if (!multi) setText(value);
      setOpen(false);
      setAt(-1);
    } else if (k === "Backspace" && multi && !text && picked.length) drop(picked[picked.length - 1] ?? "");
  };
  const typed = (t: string) => (setText(t), setQ(t), setAt(0), setOpen(true), send.key(t));
  const focus = () => (setQ(multi || text !== value ? text : ""), setOpen(true));
  const blur = () => (multi || setText(value), setOpen(false), setAt(-1));
  return { multi, value, picked, text, open, busy, hits, rows, on, pick, drop, keys, typed, focus, blur };
}

/// A searchable picker: a combobox box over the options its text keeps, the arrow keys and Return picking one; a multi picker draws its picks as chips and sends them as a list.
export function Combo({ x, c, attrs }: { x: PickerField; c: FieldCx; attrs: Record<string, unknown> }) {
  const s = useCombo(x, c);
  const w = (k: string) => word(c, k);
  const id = `${c.key + x.name}:list`;
  const chip = (o: string) => h("span", "chip", { key: o }, h("span", "", null, o), h("button", "cbx", { type: "button", "aria-label": fill(w("pickDrop"), { x: o }), onClick: () => s.drop(o) }));
  const add = (n: number) => n === s.hits.length;
  const row = (o: string, n: number) =>
    h("div", [add(n) ? "add" : "", n === s.on ? "on" : ""].filter(Boolean).join(" "), { key: `${n}:${o}`, id: `${id}:${n}`, role: "option", "aria-selected": String(n === s.on), onMouseDown: (e: { preventDefault(): void }) => e.preventDefault(), onClick: () => s.pick(o) }, add(n) ? fill(w("pickAdd"), { q: o }) : o);
  const own = { name: `${x.name}:q`, value: s.text, placeholder: w("pickFind"), autoComplete: "off", disabled: attrs["disabled"], role: "combobox", "aria-label": x.label ?? x.name, "aria-autocomplete": "list", "aria-description": attrs["aria-description"] };
  const live = { "aria-expanded": String(s.open), "aria-controls": id, "aria-activedescendant": s.open && s.on >= 0 ? `${id}:${s.on}` : undefined };
  const on = { onFocus: s.focus, onBlur: s.blur, onChange: (e: { target: { value: string } }) => s.typed(e.target.value), onKeyDown: s.keys };
  const held = { type: "hidden", hidden: true, value: JSON.stringify(s.multi ? s.picked : s.value), "data-draft": c.key + x.name, "data-was": s.multi ? JSON.stringify(x.values ?? []) : JSON.stringify(String(x.value ?? "")) };
  return h(
    "span",
    "cb",
    { "data-field": x.name, "aria-invalid": attrs["aria-invalid"], "aria-busy": s.busy ? "true" : undefined },
    s.multi ? h("span", "cbc", null, ...s.picked.map(chip)) : null,
    h("input", "", { ...own, ...live, ...on }),
    h("input", "", held),
    h("div", "cbl", { id, role: "listbox", "aria-label": x.label ?? x.name, hidden: !s.open }, ...s.rows.map(row)),
    x.error ? h("span", "fe", null, x.error) : null,
  );
}
