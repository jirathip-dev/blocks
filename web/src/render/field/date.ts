import { dayShown, dayStart } from "../../core/field/date.ts";
import type { Field } from "../../gen/types.ts";
import { draft } from "../ctx.ts";
import { el, h } from "../dom.ts";
import { word, type FieldView } from "./_view.ts";

export const date: FieldView<Extract<Field, { type: "date" }>> = {
  row: " dt",
  draw(x, c) {
    const i = Object.assign(el("input"), { type: "date", name: x.name, value: dayStart(x, c.locale) });
    if (x.min) i.min = x.min;
    if (x.max) i.max = x.max;
    if (x.error) i.setAttribute("aria-invalid", "true");
    i.dataset["was"] = i.value;
    draft(i, c.key + x.name, c.store);
    const face = h("span", "dtv");
    face.setAttribute("aria-hidden", "true");
    const paint = () => {
      face.textContent = i.value ? dayShown(i.value, c.locale) : word(c, "day");
      face.classList.toggle("none", !i.value);
    };
    i.addEventListener("input", paint);
    i.addEventListener("click", () => i.showPicker());
    i.onchange = () => {
      paint();
      if (c.set) c.set(i.value);
    };
    paint();
    return { el: h("span", "dtf", face, i), sent: () => i.value };
  },
};
