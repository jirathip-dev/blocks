import { createElement } from "react";
import { dayShown, dayStart, type Field } from "../../../src/core/index.ts";
import { h } from "../h.ts";
import { type FieldCx, type FieldView, word } from "./_view.ts";

type DateOf = Extract<Field, { type: "date" }>;

const day = (x: DateOf, c: FieldCx, attrs: Record<string, unknown>, value: string, was: string, put: (v: string) => void, own: Record<string, unknown> = {}) => {
  const face = h("span", value ? "dtv" : "dtv none", { "aria-hidden": "true" }, value ? dayShown(value, c.locale) : word(c, "day"));
  const at = { type: "date", min: x.min ?? undefined, max: x.max ?? undefined, value, "data-was": was, "data-draft": c.key + x.name, ...own };
  const i = createElement("input", { ...attrs, ...at, onClick: (e: { currentTarget: HTMLInputElement }) => e.currentTarget.showPicker(), onChange: (e: { target: { value: string } }) => put(e.target.value) });
  return h("span", "dtf", { "aria-invalid": x.range ? undefined : attrs["aria-invalid"] }, face, i);
};

export const date: FieldView<DateOf> = {
  row: " dt",
  draw(x, c, attrs) {
    const start = dayStart(x, c.locale);
    const now = typeof c.value === "string" ? c.value : start;
    if (!x.range) return day(x, c, attrs, now, start, (v) => c.put(v));
    const [a = "", b = ""] = now.split("/");
    const [wa = "", wb = ""] = start.split("/");
    const put = (p: string, q: string) => c.put(p || q ? `${p}/${q}` : "");
    return h("span", "dtr", { "aria-invalid": attrs["aria-invalid"] }, day(x, c, attrs, a, wa, (v) => put(v, b)), h("span", "", null, "–"), day(x, c, attrs, b, wb, (v) => put(a, v), { "aria-label": word(c, "to"), "data-draft": `${c.key + x.name}:to` }));
  },
  sent: (x, v, locale) => (typeof v === "string" ? v : dayStart(x, locale)),
};
