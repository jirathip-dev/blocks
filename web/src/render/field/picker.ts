import { choices, searched, segments } from "../../core/field/picker.ts";
import type { Field } from "../../gen/types.ts";
import { el, h } from "../dom.ts";
import { combo } from "./_combo.ts";
import { type FieldView, word } from "./_view.ts";

export const picker: FieldView<Extract<Field, { type: "picker" }>> = {
  group: (x) => segments(x) != null || searched(x),
  draw(x, c) {
    if (searched(x)) return combo(x, c);
    const segs = segments(x);
    if (segs) {
      const track = h("span", "sgt");
      track.setAttribute("role", "radiogroup");
      track.setAttribute("aria-label", x.label ?? x.name);
      const radios = segs.map((o) => Object.assign(el("input"), { type: "radio", name: x.name, value: o, checked: o === String(x.value) }));
      for (const r of radios) {
        if (c.set) r.onchange = () => c.set?.(r.value);
        track.append(h("label", "", r, h("span", "", r.value)));
      }
      const box = h("span", "sg", track, ...(x.error ? [h("span", "fe", x.error)] : []));
      return { el: box, sent: () => radios.find((r) => r.checked)?.value };
    }
    const s = el("select");
    for (const o of [...(x.clear ? [""] : []), ...choices(x)]) s.append(Object.assign(el("option"), { value: o, textContent: o, selected: o === String(x.value ?? "") }));
    if (c.set) s.onchange = () => c.set?.(s.value);
    if (!x.clear) return { el: s, sent: () => s.value };
    s.name = x.name;
    if (x.error) s.setAttribute("aria-invalid", "true");
    const clr = Object.assign(el("button", "fx"), { type: "button" });
    clr.setAttribute("aria-label", word(c, "clear"));
    clr.onclick = () => {
      s.value = "";
      s.dispatchEvent(new CustomEvent("field", { bubbles: true, detail: { name: x.name, value: "" } }));
      c.set?.("");
    };
    return { el: h("span", "pk", s, clr), sent: () => s.value };
  },
};
