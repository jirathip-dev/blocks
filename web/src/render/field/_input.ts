import type { TextField } from "../../gen/types.ts";
import { draft } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { word, type FieldCtx, type FieldOut } from "./_view.ts";

/// A one-line input; a secret and any type this renderer has no view for draw one too.
export function input(x: TextField, c: FieldCtx, password: boolean, placeholder: string): FieldOut & { el: HTMLInputElement } {
  const kb = x.keyboard ?? "default";
  const t = Object.assign(el("input"), {
    type: password ? "password" : kb === "url" ? "url" : "text",
    value: password ? "" : String(x.value ?? ""),
    placeholder,
    autocomplete: "off",
  });
  if (kb !== "default") t.inputMode = kb === "number" ? "decimal" : "url";
  t.dataset["was"] = t.value;
  if (!password) draft(t, c.key + x.name, c.store);
  if (c.set) t.onchange = () => c.set?.(t.value);
  return { el: t, sent: () => (password && !t.value ? undefined : t.value) };
}

/// The input `t` of the field `x`, named and marked invalid as its form would, with `tools`, its buttons, inside its trailing edge.
export function edged(x: { name: string; error?: string | null | undefined }, t: HTMLInputElement, ...tools: HTMLElement[]): HTMLElement {
  t.name = x.name;
  if (x.error) t.setAttribute("aria-invalid", "true");
  return h("span", "fed", t, ...tools);
}

/// A Copy button that writes `text()` to the clipboard and says Copied for a moment.
export function copier(text: () => string, c: FieldCtx): HTMLElement {
  const b = btn(word(c, "copy"), "fet");
  const say = b.firstElementChild ?? b;
  b.onclick = () =>
    void navigator.clipboard?.writeText(text()).then(() => {
      say.textContent = word(c, "copied");
      setTimeout(() => (say.textContent = word(c, "copy")), 1500);
    });
  return b;
}
