import { dayShown, dayStart } from "../../core/field/date.ts";
import type { Field } from "../../gen/types.ts";
import { draft } from "../ctx.ts";
import { el, h } from "../dom.ts";
import { word, type FieldCtx, type FieldView } from "./_view.ts";

type DateOf = Extract<Field, { type: "date" }>;

function day(x: DateOf, c: FieldCtx, value: string, key: string, done: () => void): [HTMLElement, HTMLInputElement] {
  const i = Object.assign(el("input"), { type: "date", name: x.name, value });
  if (x.min) i.min = x.min;
  if (x.max) i.max = x.max;
  if (x.error) i.setAttribute("aria-invalid", "true");
  i.dataset["was"] = i.value;
  draft(i, key, c.store);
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
    done();
  };
  paint();
  return [h("span", "dtf", face, i), i];
}

export const date: FieldView<DateOf> = {
  row: " dt",
  draw(x, c) {
    const start = dayStart(x, c.locale);
    if (!x.range) {
      const [f, i] = day(x, c, start, c.key + x.name, () => c.set?.(i.value));
      return { el: f, sent: () => i.value };
    }
    const [a = "", b = ""] = start.split("/");
    const sent = () => (from.value || to.value ? `${from.value}/${to.value}` : "");
    const done = () => from.value && to.value && c.set?.(sent());
    const [first, from] = day(x, c, a, c.key + x.name, done);
    const [last, to] = day(x, c, b, `${c.key + x.name}:to`, done);
    to.setAttribute("aria-label", word(c, "to"));
    return { el: h("span", "dtr", first, h("span", "", "–"), last), sent };
  },
};
