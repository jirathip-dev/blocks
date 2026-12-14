import { numCan, numCommitted, numKeyed, numShown, numStepped } from "../../core/field/number.ts";
import { fill } from "../../core/field/files.ts";
import type { Field } from "../../gen/types.ts";
import { draft } from "../ctx.ts";
import { el, h } from "../dom.ts";
import { word, type FieldView } from "./_view.ts";

type NumberOf = Extract<Field, { type: "number" }>;

export const number: FieldView<NumberOf> = {
  row: " nm",
  group: () => true,
  draw(x, c) {
    const label = x.label ?? x.name;
    const i = Object.assign(el("input"), { type: "text", name: x.name, value: x.value == null ? "" : numShown(x, x.value), autocomplete: "off" });
    i.inputMode = x.precision === 0 ? "numeric" : "decimal";
    if (x.placeholder) i.placeholder = x.placeholder;
    i.disabled = x.disabled === true;
    i.readOnly = x.read_only === true;
    i.required = x.required === true;
    const marks: [string, string | null][] = [["role", "spinbutton"], ["aria-label", label], ["aria-valuemin", x.min == null ? null : String(x.min)], ["aria-valuemax", x.max == null ? null : String(x.max)], ["aria-required", x.required ? "true" : null], ["aria-readonly", x.read_only ? "true" : null], ["aria-invalid", x.error ? "true" : null]];
    for (const [k, v] of marks) if (v != null) i.setAttribute(k, v);
    i.dataset["was"] = i.value;
    draft(i, c.key + x.name, c.store);
    let last: number | null = i.value.trim() ? Number(i.value) : null;
    const cap = (glyph: string, k: string) => {
      const b = Object.assign(el("button", "nb"), { type: "button", textContent: glyph });
      b.setAttribute("aria-label", fill(word(c, k), { label }));
      return b;
    };
    const [dec, inc] = [cap("−", "numDec"), cap("+", "numInc")];
    const still = () => i.disabled || i.readOnly;
    const paint = () => {
      const n = last ?? x.min ?? 0;
      dec.disabled = still() || !numCan(x, n, false);
      inc.disabled = still() || !numCan(x, n, true);
      if (last == null) i.removeAttribute("aria-valuenow");
      else i.setAttribute("aria-valuenow", String(last));
    };
    const put = (n: number | null) => {
      last = n;
      i.value = n == null ? "" : numShown(x, n);
      c.store.put(c.key + x.name, i.value === i.dataset["was"] ? null : i.value);
      paint();
      i.dispatchEvent(new Event("input", { bubbles: true }));
      c.set?.(n);
    };
    const press = (times: number) => () => !still() && put(numStepped(x, last ?? x.min ?? 0, times));
    dec.addEventListener("click", press(-1));
    inc.addEventListener("click", press(1));
    const commit = () => {
      const n = numCommitted(x, i.value, last);
      if (still()) return;
      if (n !== last) put(n);
      else i.value = n == null ? "" : numShown(x, n);
    };
    i.addEventListener("keydown", (e) => {
      const n = still() ? null : numKeyed(x, e.key, e.shiftKey, last ?? x.min ?? 0);
      if (n != null) {
        e.preventDefault();
        put(n);
      } else if (e.key === "Enter") commit();
    });
    i.addEventListener("blur", commit);
    paint();
    const affix = (t: string | null | undefined) => (t ? [h("span", "nx", t)] : []);
    const well = h("span", "nw", ...affix(x.prefix), i, ...affix(x.suffix));
    const frame = h("span", `num${x.disabled ? " off" : ""}`, dec, well, inc);
    const box = h("span", "nmf", frame, ...(x.error ? [h("span", "fe", x.error)] : []));
    box.dataset["field"] = x.name;
    return { el: box, sent: () => (i.value.trim() ? (numCommitted(x, i.value, last) ?? undefined) : undefined) };
  },
};
