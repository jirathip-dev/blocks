import { createElement } from "react";
import { choices, type Field, searched, segments } from "../../../src/core/index.ts";
import { h } from "../h.ts";
import { Combo } from "./_combo.ts";
import { type FieldView, word } from "./_view.ts";

const empty = (v: unknown) => v == null || v === "";

export const picker: FieldView<Extract<Field, { type: "picker" }>> = {
  group: (x) => segments(x) != null || searched(x),
  draw(x, c, attrs) {
    if (searched(x)) return createElement(Combo, { x, c, attrs });
    const segs = segments(x);
    if (!segs && x.clear) {
      const now = c.value == null ? String(x.value ?? "") : String(c.value);
      const s = createElement("select", { ...attrs, value: now, onChange: (e: { target: { value: string } }) => c.put(e.target.value) }, ...["", ...choices(x)].map((o) => createElement("option", { key: o, value: o }, o)));
      return h("span", "pk", { "aria-invalid": attrs["aria-invalid"] }, s, createElement("button", { type: "button", className: "fx", "aria-label": word(c, "clear"), onClick: () => c.put("") }));
    }
    if (!segs) return createElement("select", { ...attrs, value: empty(c.value) ? choices(x)[0] : String(c.value), onChange: (e: { target: { value: string } }) => c.put(e.target.value) }, ...choices(x).map((o) => createElement("option", { key: o, value: o }, o)));
    const now = empty(c.value) ? String(x.value ?? "") : String(c.value);
    const { "aria-invalid": bad, ...each } = attrs;
    const seg = (o: string) => h("label", "", { key: o }, createElement("input", { ...each, type: "radio", value: o, checked: o === now, onChange: () => c.put(o) }), h("span", "", null, o));
    return h("span", "sg", { "aria-invalid": bad }, h("span", "sgt", { role: "radiogroup", "aria-label": x.label ?? x.name }, ...segs.map(seg)), x.error ? h("span", "fe", null, x.error) : null);
  },
  sent(x, v) {
    if (x.multi) return x.values ?? [];
    if (searched(x) && !empty(v)) return String(v);
    if (searched(x)) return empty(x.value) ? undefined : String(x.value);
    if (!empty(v)) return v;
    if (x.clear && !segments(x)) return v === "" ? "" : String(x.value ?? "");
    if (!segments(x)) return choices(x)[0] ?? "";
    return empty(x.value) ? undefined : x.value;
  },
};
