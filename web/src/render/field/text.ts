import { codeDigits } from "../../core/field/code.ts";
import { caret, grouped, kept, ungrouped } from "../../core/field/currency.ts";
import { listed, marked, plain, type Typed } from "../../core/field/rich.ts";
import type { Field, TextField } from "../../gen/types.ts";
import { draft } from "../ctx.ts";
import { affixEl, el, h, nodes } from "../dom.ts";
import { rich } from "../text.ts";
import { affixId, copier, edged, input } from "./_input.ts";
import { word, type FieldCtx, type FieldOut, type FieldView } from "./_view.ts";

const TOOLS: [string, string, (t: Typed) => Typed][] = [
  ["bold", "B", (t) => marked(t, "**")],
  ["italic", "I", (t) => marked(t, "*")],
  ["underline", "U", (t) => marked(t, "<ins>", "</ins>")],
  ["bullets", "•", (t) => listed(t, false)],
  ["numbers", "1.", (t) => listed(t, true)],
  ["plain", "⌫", plain],
];

const formatted = (value: string, c: FieldCtx) => el("div", "rtv", rich(value, c.locale.lang === "th"));

/// The rich text toolbar over `t`: each button rewrites the selected text's Markdown, then hands the caret back.
export function toolbar(t: HTMLTextAreaElement, say: (key: string) => string): HTMLElement {
  const bar = h(
    "span",
    "rtb",
    ...TOOLS.map(([key, face, edit]) => {
      const b = Object.assign(el("button", `rtk rt-${key}`), { type: "button", textContent: face });
      b.setAttribute("aria-label", say(key));
      b.addEventListener("mousedown", (e) => e.preventDefault());
      b.onclick = () => {
        const out = edit({ value: t.value, start: t.selectionStart, end: t.selectionEnd });
        t.value = out.value;
        t.focus();
        t.setSelectionRange(out.start, out.end);
        t.dispatchEvent(new Event("input", { bubbles: true }));
        t.dispatchEvent(new Event("change", { bubbles: true }));
      };
      return b;
    }),
  );
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", say("format"));
  return bar;
}

function switcher(t: HTMLTextAreaElement, bar: HTMLElement | null, c: FieldCtx, at: string): [HTMLElement, HTMLElement] {
  const view = el("div", "rtv");
  view.hidden = true;
  let caret: [number, number] = [0, 0];
  const track = h("span", "sgt rtp");
  track.setAttribute("role", "radiogroup");
  const show = (preview: boolean) => {
    if (preview) {
      caret = [t.selectionStart, t.selectionEnd];
      view.replaceChildren(...nodes(rich(t.value, c.locale.lang === "th")));
    }
    view.hidden = !preview;
    t.hidden = preview;
    if (bar) bar.hidden = preview;
    if (preview) return;
    t.focus();
    t.setSelectionRange(...caret);
  };
  for (const key of ["write", "preview"]) {
    const r = Object.assign(el("input"), { type: "radio", name: at, value: key, checked: key === "write" });
    r.onchange = () => show(r.value === "preview");
    track.append(h("label", "", r, h("span", "", word(c, key))));
  }
  return [track, view];
}

function box(x: TextField, c: FieldCtx, lines: number): FieldOut {
  const kept = String(x.value ?? "");
  if (x.rich && x.enabled === false) return { el: h("span", "ml rt", formatted(kept, c)), sent: () => kept };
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
    if (!t.offsetHeight) return;
    t.style.height = `${Math.min(t.scrollHeight + t.offsetHeight - t.clientHeight, t.offsetHeight * 2)}px`;
  };
  grow();
  t.addEventListener("focus", grow);
  t.addEventListener("input", () => {
    grow();
    t.scrollIntoView({ block: "nearest" });
  });
  if (c.set) t.onchange = () => c.set?.(t.value);
  const bar = x.rich ? toolbar(t, (key) => word(c, key)) : null;
  const [head, view] = x.preview ? switcher(t, bar, c, `${c.key}${x.name}~view`) : [undefined, null];
  if (bar || head) for (const e of [t, head]) e?.setAttribute("aria-label", x.label ?? x.name);
  const own = [bar, t, view, n].filter((e): e is HTMLElement => e !== null);
  return { el: h("span", bar || view ? "ml rt" : "ml", ...own), sent: () => t.value, head };
}

function money(x: TextField, c: FieldCtx, code: string): FieldOut {
  const { el: t } = input(x, c, false, x.placeholder ?? "");
  t.inputMode = "decimal";
  t.name = x.name;
  if (x.error) t.setAttribute("aria-invalid", "true");
  t.value = grouped(t.value);
  t.dataset["was"] = grouped(t.dataset["was"] ?? "");
  t.addEventListener("input", () => {
    const count = kept(t.value, t.selectionStart ?? t.value.length);
    t.value = grouped(t.value);
    const at = caret(t.value, count);
    t.setSelectionRange(at, at);
    c.store.put(c.key + x.name, t.value || null);
  });
  if (c.set) t.onchange = () => c.set?.(ungrouped(t.value));
  const sent = () => ungrouped(t.value) ?? undefined;
  const suf = affixEl(x.suffix, "suf", affixId(c.key, x.name, "suf"), t);
  if (!suf) return { el: h("span", "cur", h("span", "cuc", code), t), sent };
  const wrap = h("span", "fed cur", h("span", "cuc", code), t, suf);
  wrap.addEventListener("mousedown", (e) => {
    if (e.target !== t && !(e.target instanceof Element && e.target.closest("button"))) {
      e.preventDefault();
      t.focus();
    }
  });
  return { el: wrap, sent };
}

function code(x: TextField, c: FieldCtx, count: number): FieldOut {
  const len = Math.max(1, count);
  const t = Object.assign(el("input"), { type: "text", name: x.name, inputMode: "numeric", autocomplete: "one-time-code", pattern: "[0-9]*" });
  t.value = codeDigits(String(x.value ?? ""), len);
  t.dataset["was"] = t.value;
  draft(t, c.key + x.name, c.store);
  t.value = codeDigits(t.value, len);
  const cells = Array.from({ length: len }, () => el("span", "otc"));
  const boxes = h("span", "otb", ...cells);
  boxes.setAttribute("aria-hidden", "true");
  let prev = t.value;
  let focused = false;
  const paint = () => {
    const at = Math.min(t.value.length, len - 1);
    cells.forEach((cell, i) => {
      cell.textContent = t.value[i] ?? "";
      cell.classList.toggle("on", focused && i === at);
    });
  };
  const apply = (raw: string) => {
    const next = codeDigits(raw, len);
    t.value = next;
    c.store.put(c.key + x.name, next || null);
    paint();
    const filled = next.length === len && next !== prev;
    prev = next;
    if (filled) {
      if (c.submit) setTimeout(() => t.value === next && c.submit?.(), 0);
      else c.set?.(next);
    }
  };
  t.addEventListener("input", () => apply(t.value));
  t.addEventListener("paste", (e) => {
    const pasted = e.clipboardData?.getData("text");
    if (pasted == null) return;
    e.preventDefault();
    const digits = codeDigits(pasted, len);
    const start = t.selectionStart ?? t.value.length;
    const end = t.selectionEnd ?? t.value.length;
    t.value = digits.length >= len ? digits : codeDigits(t.value.slice(0, start) + digits + t.value.slice(end), len);
    t.dispatchEvent(new Event("input", { bubbles: true }));
  });
  t.addEventListener("focus", () => ((focused = true), paint()));
  t.addEventListener("blur", () => ((focused = false), paint()));
  t.addEventListener("draft-reset", () => ((t.value = codeDigits(t.value, len)), (prev = t.value), paint()));
  paint();
  const wrap = h("span", "otp", boxes, t);
  wrap.dataset["code"] = String(len);
  return { el: wrap, sent: () => t.value };
}

export const text: FieldView<Extract<Field, { type: "text" }>> = {
  draw: (x, c) => {
    if (x.code != null && x.code > 0) return code(x, c, x.code);
    if (x.currency) return money(x, c, x.currency);
    if (x.lines != null) return box(x, c, x.lines);
    const one = input(x, c, false, x.placeholder ?? "");
    const kept = String(x.value ?? "");
    const tools = x.enabled === false && kept ? [copier(() => kept, c)] : [];
    return tools.length || x.prefix != null || x.suffix != null ? { ...one, el: edged(x, one.el, c, ...tools) } : one;
  },
};

