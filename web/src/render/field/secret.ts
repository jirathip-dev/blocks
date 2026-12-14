import type { Field } from "../../gen/types.ts";
import { btn } from "../dom.ts";
import { word, type FieldView } from "./_view.ts";
import { copier, edged, input } from "./_input.ts";

export const secret: FieldView<Extract<Field, { type: "secret" }>> = {
  draw: (x, c) => {
    const out = input({ name: x.name }, c, true, x.set ? word(c, "set") : (x.placeholder ?? word(c, "unset")));
    if (!x.set || !x.reveal || !x.value) {
      return x.prefix != null || x.suffix != null ? { ...out, el: edged(x, out.el, c) } : out;
    }
    const t = out.el;
    t.value = t.dataset["was"] = x.value;
    const eye = btn(word(c, "reveal"), "fet");
    eye.setAttribute("aria-pressed", "false");
    eye.onclick = () => {
      const shown = t.type === "password";
      t.type = shown ? "text" : "password";
      eye.setAttribute("aria-pressed", String(shown));
      (eye.firstElementChild ?? eye).textContent = word(c, shown ? "conceal" : "reveal");
    };
    return { ...out, el: edged(x, t, c, eye, copier(() => t.value, c)) };
  },
};

