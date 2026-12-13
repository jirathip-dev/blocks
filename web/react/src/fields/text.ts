import { createElement, useLayoutEffect, useRef } from "react";
import { caret, type Field, grouped, kept, type TextField, ungrouped } from "../../../src/core/index.ts";
import { h } from "../h.ts";
import { edged, input } from "./_input.ts";
import type { FieldCx, FieldView } from "./_view.ts";

function Box({ x, c, attrs, lines }: { x: TextField; c: FieldCx; attrs: Record<string, unknown>; lines: number }) {
  const t = useRef<HTMLTextAreaElement | null>(null);
  const value = c.value == null ? "" : String(c.value);
  useLayoutEffect(() => {
    const e = t.current;
    if (!e) return;
    e.style.height = "auto";
    e.style.height = `${Math.min(e.scrollHeight + e.offsetHeight - e.clientHeight, e.offsetHeight * 2)}px`;
  }, [value]);
  const own = { ref: t, rows: Math.max(1, lines), maxLength: x.max ?? undefined, value, placeholder: x.placeholder ?? "", autoComplete: "off", "data-was": String(x.value ?? ""), "data-draft": c.key + x.name };
  const typed = (e: { target: { value: string } }) => c.put(e.target.value);
  return h(
    "span",
    "ml",
    { "aria-invalid": attrs["aria-invalid"] },
    h("textarea", "", { ...attrs, ...own, onChange: typed, onInput: () => t.current?.scrollIntoView({ block: "nearest" }) }),
    x.max == null ? null : h("span", "mc", null, `${value.length}/${String(x.max)}`),
  );
}

function Money({ x, c, attrs, code }: { x: TextField; c: FieldCx; attrs: Record<string, unknown>; code: string }) {
  const t = useRef<HTMLInputElement | null>(null);
  const at = useRef<number | null>(null);
  const value = grouped(c.value == null ? "" : String(c.value));
  useLayoutEffect(() => {
    if (at.current != null) t.current?.setSelectionRange(at.current, at.current);
    at.current = null;
  }, [value]);
  const typed = (e: { target: HTMLInputElement }) => {
    const i = e.target;
    const shown = grouped(i.value);
    at.current = caret(shown, kept(i.value, i.selectionStart ?? i.value.length));
    c.put(shown);
  };
  const { "aria-invalid": bad, ...own } = attrs;
  const box = { ...own, ref: t, type: "text", inputMode: "decimal", value, placeholder: x.placeholder ?? "", autoComplete: "off", "data-was": grouped(String(x.value ?? "")), "data-draft": c.key + x.name, onChange: typed };
  return h("span", "cur", { "aria-invalid": bad }, h("span", "cuc", null, code), h("input", "", box));
}

export const text: FieldView<Extract<Field, { type: "text" }>> = {
  draw: (x, c, attrs) => {
    if (x.currency) return createElement(Money, { x, c, attrs, code: x.currency });
    if (x.lines != null) return createElement(Box, { x, c, attrs, lines: x.lines });
    const one = input(x, c, attrs, false, x.placeholder ?? "");
    const kept = String(x.value ?? "");
    return x.enabled === false && kept ? edged(one, kept, c) : one;
  },
  sent: (x, v) => (x.currency ? (ungrouped(v == null ? "" : String(v)) ?? undefined) : v),
};
