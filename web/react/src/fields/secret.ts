import { createElement, useState } from "react";
import type { Field } from "../../../src/core/index.ts";
import { h } from "../h.ts";
import { affixPair, edged, input } from "./_input.ts";
import { type FieldCx, type FieldView, word } from "./_view.ts";

type Secret = Extract<Field, { type: "secret" }>;

function Shown({ x, c, attrs }: { x: Secret; c: FieldCx; attrs: Record<string, unknown> }) {
  const [shown, show] = useState(false);
  const value = c.value == null ? "" : String(c.value);
  const pair = affixPair(x, c, attrs);
  const t = h("input", "", { ...pair.attrs, type: shown ? "text" : "password", value, placeholder: word(c, "set"), autoComplete: "off", "data-was": "", onChange: (e: { target: { value: string } }) => c.put(e.target.value) });
  const eye = h("button", "fet", { type: "button", "aria-pressed": String(shown), onClick: () => show(!shown) }, h("span", "as-button-label", null, word(c, shown ? "conceal" : "reveal")));
  return edged(t, value, c, pair.pre, pair.suf, attrs["aria-invalid"], eye);
}

export const secret: FieldView<Secret> = {
  draw: (x, c, attrs) => {
    if (x.set && x.reveal && x.value) return createElement(Shown, { x, c, attrs });
    const pair = affixPair(x, c, attrs);
    const t = input({ name: x.name }, c, pair.attrs, true, x.set ? word(c, "set") : (x.placeholder ?? word(c, "unset")));
    return pair.pre || pair.suf ? edged(t, null, c, pair.pre, pair.suf, attrs["aria-invalid"]) : t;
  },
  sent: (_x, v) => (v === "" || v == null ? undefined : v),
};

