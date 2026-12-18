import type { Field } from "../../gen/types.ts";
import { draft } from "../ctx.ts";
import { el, h } from "../dom.ts";
import { word, type FieldView } from "./_view.ts";

type TimeOf = Extract<Field, { type: "time" }>;

export const time: FieldView<TimeOf> = {
  row: " time-field",
  draw(x, c) {
    const i = Object.assign(el("input"), { type: "time", name: x.name, value: x.value ?? "" });
    if (x.min) i.min = x.min;
    if (x.max) i.max = x.max;
    if (x.step != null && x.step > 0) i.step = String(x.step * 60);
    if (x.error) i.setAttribute("aria-invalid", "true");
    i.dataset["was"] = i.value;
    draft(i, c.key + x.name, c.store);
    const face = h("span", "dtv");
    face.setAttribute("aria-hidden", "true");
    const paint = () => {
      face.textContent = i.value || word(c, "time");
      face.classList.toggle("none", !i.value);
    };
    i.addEventListener("input", paint);
    i.addEventListener("click", () => i.showPicker());
    i.onchange = () => {
      paint();
      c.set?.(i.value);
    };
    paint();
    return { el: h("span", "dtf", face, i), sent: () => i.value };
  },
};
