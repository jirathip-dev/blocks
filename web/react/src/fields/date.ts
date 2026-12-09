import { createElement } from "react";
import { dayShown, dayStart, type Field } from "../../../src/core/index.ts";
import { h } from "../h.ts";
import { type FieldView, word } from "./_view.ts";

export const date: FieldView<Extract<Field, { type: "date" }>> = {
  row: " dt",
  draw(x, c, attrs) {
    const start = dayStart(x, c.locale);
    const day = typeof c.value === "string" ? c.value : start;
    const face = h("span", day ? "dtv" : "dtv none", { "aria-hidden": "true" }, day ? dayShown(day, c.locale) : word(c, "day"));
    const own = { type: "date", min: x.min ?? undefined, max: x.max ?? undefined, value: day, "data-was": start, "data-draft": c.key + x.name };
    const i = createElement("input", { ...attrs, ...own, onClick: (e: { currentTarget: HTMLInputElement }) => e.currentTarget.showPicker(), onChange: (e: { target: { value: string } }) => c.put(e.target.value) });
    return h("span", "dtf", { "aria-invalid": attrs["aria-invalid"] }, face, i);
  },
  sent: (x, v, locale) => (typeof v === "string" ? v : dayStart(x, locale)),
};
