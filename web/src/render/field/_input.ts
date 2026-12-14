import type { Affix, TextField } from "../../gen/types.ts";
import { draft } from "../ctx.ts";
import { affixEl, btn, el, h } from "../dom.ts";
import { word, type FieldCtx, type FieldOut } from "./_view.ts";

/// A safe DOM id for a field adornment span.
export const affixId = (key: string, name: string, side: "pre" | "suf"): string =>
  `fda-${`${key}${name}`.replace(/[^A-Za-z0-9_-]/g, "-")}-${side}`;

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

/// Focuses `t` when clicking non-button chrome inside an input group wrapper.
export function focusBox(box: HTMLElement, t: HTMLInputElement): void {
  box.addEventListener("mousedown", (e) => {
    if (e.target !== t && !(e.target instanceof Element && e.target.closest("button"))) {
      e.preventDefault();
      t.focus();
    }
  });
}

/// The input `t` of the field `x`, named and marked invalid as its form would, with optional prefix/suffix adornments and trailing `tools`.
export function edged(
  x: { name: string; error?: string | null | undefined; prefix?: Affix | null | undefined; suffix?: Affix | null | undefined },
  t: HTMLInputElement,
  c: FieldCtx,
  ...tools: HTMLElement[]
): HTMLElement {
  t.name = x.name;
  if (x.error) t.setAttribute("aria-invalid", "true");
  const pre = affixEl(x.prefix, "pre", affixId(c.key, x.name, "pre"), t);
  const suf = affixEl(x.suffix, "suf", affixId(c.key, x.name, "suf"), t);
  const box = h("span", "fed", ...(pre ? [pre] : []), t, ...(suf ? [suf] : []), ...tools);
  focusBox(box, t);
  return box;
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
