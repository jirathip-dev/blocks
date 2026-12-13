import { createElement } from "react";
import { type Field, swatches } from "../../../src/core/index.ts";
import { h } from "../h.ts";
import type { FieldView } from "./_view.ts";

export const colour: FieldView<Extract<Field, { type: "colour" }>> = {
  row: " co",
  group: () => true,
  draw(x, c, attrs) {
    const now = typeof c.value === "string" ? c.value : (x.value ?? "");
    const { "aria-invalid": bad, ...each } = attrs;
    const sw = ([k, n]: [number, string]) => h("label", "", { key: n, style: { "--sw": `var(--cat-${k})` } }, createElement("input", { ...each, type: "radio", value: n, checked: n === now, "aria-label": n, onChange: () => c.put(n) }));
    return h("span", "swb", { "aria-invalid": bad }, h("span", "sw", { role: "radiogroup", "aria-label": x.label ?? x.name }, ...swatches(x).map(sw)), x.error ? h("span", "fe", null, x.error) : null);
  },
  sent: (x, v) => (typeof v === "string" && v ? v : (x.value ?? undefined)),
};
