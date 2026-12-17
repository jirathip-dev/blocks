import { createElement, useState } from "react";
import { fill, type Field, numCan, numCommitted, numKeyed, numShown, numStepped } from "../../../src/core/index.ts";
import { h } from "../h.ts";
import { type FieldCx, type FieldView, word } from "./_view.ts";

type NumberOf = Extract<Field, { type: "number" }>;

function held(x: NumberOf, v: unknown): number | null {
  if (typeof v === "number") return v;
  return v === "" ? null : (x.value ?? null);
}

function Stepper({ x, c, attrs }: { x: NumberOf; c: FieldCx; attrs: Record<string, unknown> }) {
  const now = held(x, c.value);
  const [text, setText] = useState<string | null>(null);
  const label = x.label ?? x.name;
  const off = x.disabled === true || attrs["disabled"] === true;
  const still = off || x.read_only === true;
  const put = (n: number | null) => (setText(null), c.put(n ?? ""));
  const commit = () => {
    const n = text == null ? now : numCommitted(x, text, now);
    if (n === now) setText(null);
    else put(n);
  };
  const base = now ?? x.min ?? 0;
  const cap = (up: boolean) =>
    h("button", "nb", { type: "button", disabled: still || !numCan(x, base, up), "aria-label": fill(word(c, up ? "numInc" : "numDec"), { label }), onClick: () => put(numStepped(x, base, up ? 1 : -1)) }, up ? "+" : "−");
  const keys = (e: { key: string; shiftKey: boolean; preventDefault(): void }) => {
    const n = still ? null : numKeyed(x, e.key, e.shiftKey, base);
    if (n != null) {
      e.preventDefault();
      put(n);
    } else if (e.key === "Enter") commit();
  };
  const own = {
    type: "text",
    inputMode: x.precision === 0 ? "numeric" : "decimal",
    autoComplete: "off",
    role: "spinbutton",
    value: text ?? (now == null ? "" : numShown(x, now)),
    placeholder: x.placeholder ?? undefined,
    disabled: off,
    readOnly: x.read_only === true,
    required: x.required === true,
    "aria-label": label,
    "aria-valuemin": x.min ?? undefined,
    "aria-valuemax": x.max ?? undefined,
    "aria-valuenow": now ?? undefined,
    "aria-required": x.required ? "true" : undefined,
    "aria-readonly": x.read_only ? "true" : undefined,
    "data-was": x.value == null ? "" : numShown(x, x.value),
    "data-draft": c.key + x.name,
    onChange: (e: { target: { value: string } }) => setText(e.target.value),
    onBlur: commit,
    onKeyDown: keys,
  };
  const affix = (t: string | null | undefined) => (t ? h("span", "nx", null, t) : null);
  const well = h("span", "nw", null, affix(x.prefix), createElement("input", { ...attrs, ...own }), affix(x.suffix));
  return h("span", "nmf", { "data-field": x.name, "aria-invalid": attrs["aria-invalid"] }, h("span", off ? "num off" : "num", null, cap(false), well, cap(true)), x.error ? h("span", "fe", null, x.error) : null);
}

export const number: FieldView<NumberOf> = {
  row: " nm",
  group: () => true,
  draw: (x, c, attrs) => createElement(Stepper, { x, c, attrs }),
  sent: (x, v) => held(x, v) ?? undefined,
};
