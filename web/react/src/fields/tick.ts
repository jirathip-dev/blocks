import { createElement, Fragment } from "react";
import { type Field, tickHeld } from "../../../src/core/index.ts";
import { h } from "../h.ts";
import { input } from "./_input.ts";
import type { FieldView } from "./_view.ts";

export const tick: FieldView<Extract<Field, { type: "tick" }>> = {
  row: " tk",
  whole: true,
  draw(x, c, attrs) {
    const label = x.label ?? x.name;
    const on = c.value !== false;
    const box = createElement("input", { type: "checkbox", checked: on, "aria-label": label, onChange: (e: { target: { checked: boolean } }) => c.put(e.target.checked ? (x.value ?? "") : false) });
    const amount = input(x, { ...c, value: on ? c.value : (x.value ?? null) }, { ...attrs, "aria-label": label, "data-off": on ? undefined : "", disabled: attrs["disabled"] ?? (on ? undefined : true) }, false, x.placeholder ?? "");
    const head = h("span", "fl", null, h("span", "fk", null, label), c.badge ? " " : null, c.badge, x.sub ? h("span", "fu", null, x.sub) : null);
    return createElement(Fragment, null, box, head, h("span", "ta", null, amount, c.note));
  },
  held: tickHeld,
};
