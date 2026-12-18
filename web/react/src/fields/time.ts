import { createElement } from "react";
import type { Field } from "../../../src/core/index.ts";
import { h } from "../h.ts";
import { type FieldView, word } from "./_view.ts";

type TimeOf = Extract<Field, { type: "time" }>;

export const time: FieldView<TimeOf> = {
  row: " time-field",
  draw(x, c, attrs) {
    const start = x.value ?? "";
    const now = typeof c.value === "string" ? c.value : start;
    const face = h("span", now ? "dtv" : "dtv none", { "aria-hidden": "true" }, now || word(c, "time"));
    const at = {
      type: "time",
      min: x.min ?? undefined,
      max: x.max ?? undefined,
      step: x.step != null && x.step > 0 ? x.step * 60 : undefined,
      value: now,
      "data-was": start,
      "data-draft": c.key + x.name,
    };
    const i = createElement("input", {
      ...attrs,
      ...at,
      onClick: (e: { currentTarget: HTMLInputElement }) => e.currentTarget.showPicker(),
      onChange: (e: { target: { value: string } }) => c.put(e.target.value),
    });
    return h("span", "dtf", { "aria-invalid": attrs["aria-invalid"] }, face, i);
  },
  sent: (x, v) => (typeof v === "string" ? v : (x.value ?? "")),
};
