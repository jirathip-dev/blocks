import { swatches } from "../../core/field/colour.ts";
import type { Field } from "../../gen/types.ts";
import { el, h } from "../dom.ts";
import type { FieldView } from "./_view.ts";

export const colour: FieldView<Extract<Field, { type: "colour" }>> = {
  row: " co",
  group: () => true,
  draw(x, c) {
    const box = h("span", "sw");
    box.setAttribute("role", "radiogroup");
    box.setAttribute("aria-label", x.label ?? x.name);
    const radios = swatches(x).map(([k, n]) => {
      const r = Object.assign(el("input"), { type: "radio", name: x.name, value: n, checked: n === x.value });
      r.setAttribute("aria-label", n);
      if (c.set) r.onchange = () => c.set?.(r.value);
      const l = h("label", "", r);
      l.style.setProperty("--sw", `var(--cat-${k})`);
      box.append(l);
      return r;
    });
    return { el: h("span", "swb", box, ...(x.error ? [h("span", "fe", x.error)] : [])), sent: () => radios.find((r) => r.checked)?.value };
  },
};
