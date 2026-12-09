import type { Field, TextField } from "../../gen/types.ts";
import { draft } from "../ctx.ts";
import { el, h } from "../dom.ts";
import { input } from "./_input.ts";
import type { FieldCtx, FieldOut, FieldView } from "./_view.ts";

function box(x: TextField, c: FieldCtx, lines: number): FieldOut {
  const t = Object.assign(el("textarea"), { name: x.name, rows: Math.max(1, lines), placeholder: x.placeholder ?? "", autocomplete: "off" });
  t.defaultValue = t.value = String(x.value ?? "");
  t.dataset["was"] = t.value;
  if (x.max != null) t.maxLength = x.max;
  if (x.error) t.setAttribute("aria-invalid", "true");
  draft(t, c.key + x.name, c.store);
  const n = x.max == null ? null : el("span", "mc");
  const grow = () => {
    if (n) n.textContent = `${t.value.length}/${String(x.max)}`;
    if (!t.isConnected) return;
    t.style.height = "auto";
    t.style.height = `${Math.min(t.scrollHeight + t.offsetHeight - t.clientHeight, t.offsetHeight * 2)}px`;
  };
  grow();
  t.addEventListener("focus", grow);
  t.addEventListener("input", () => {
    grow();
    t.scrollIntoView({ block: "nearest" });
  });
  if (c.set) t.onchange = () => c.set?.(t.value);
  return { el: h("span", "ml", t, ...(n ? [n] : [])), sent: () => t.value };
}

export const text: FieldView<Extract<Field, { type: "text" }>> = { draw: (x, c) => (x.lines == null ? input(x, c, false, x.placeholder ?? "") : box(x, c, x.lines)) };
