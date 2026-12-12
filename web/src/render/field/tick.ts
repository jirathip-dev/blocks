import { tickHeld } from "../../core/field/tick.ts";
import type { Field } from "../../gen/types.ts";
import { badge } from "../badge.ts";
import { el, h } from "../dom.ts";
import { input } from "./_input.ts";
import type { FieldView } from "./_view.ts";

export const tick: FieldView<Extract<Field, { type: "tick" }>> = {
  row: " tk",
  whole: true,
  draw(x, c) {
    const label = x.label ?? x.name;
    const box = Object.assign(el("input"), { type: "checkbox", checked: x.on === true });
    box.setAttribute("aria-label", label);
    const { el: t } = input(x, c, false, x.placeholder ?? "");
    t.name = x.name;
    t.setAttribute("aria-label", label);
    if (x.error) t.setAttribute("aria-invalid", "true");
    const sent = () => (box.checked ? t.value : false);
    const off = () => {
      t.toggleAttribute("data-off", !box.checked);
      t.disabled = !box.checked;
    };
    box.onchange = () => {
      off();
      c.set?.(sent());
    };
    if (c.set) t.onchange = () => c.set?.(sent());
    off();
    const head = h("span", "fl", h("span", "fk", label), ...(x.badge ? [" ", badge("b-field__badge", x.badge)] : []), ...(x.sub ? [h("span", "fu", x.sub)] : []));
    const row = h("div", `fd${tick.row ?? ""}${x.error ? " err" : ""}`, box, head, h("span", "ta", t, c.note ?? ""));
    return { el: row, sent, held: () => tickHeld(x, sent()) };
  },
};
