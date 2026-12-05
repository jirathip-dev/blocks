import { choices, segments } from "../../core/field/picker.ts";
import type { Field } from "../../gen/types.ts";
import { el, h } from "../dom.ts";
import type { FieldView } from "./_view.ts";

export const picker: FieldView<Extract<Field, { type: "picker" }>> = {
  group: (x) => segments(x) != null,
  draw(x, c) {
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
    for (const o of choices(x)) s.append(Object.assign(el("option"), { value: o, textContent: o, selected: o === String(x.value) }));
    if (c.set) s.onchange = () => c.set?.(s.value);
    return { el: s, sent: () => s.value };
  },
};
