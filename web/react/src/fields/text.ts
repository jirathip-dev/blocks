import { createElement, useLayoutEffect, useRef } from "react";
import type { Field, TextField } from "../../../src/core/index.ts";
import { h } from "../h.ts";
import { input } from "./_input.ts";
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

export const text: FieldView<Extract<Field, { type: "text" }>> = { draw: (x, c, attrs) => (x.lines == null ? input(x, c, attrs, false, x.placeholder ?? "") : createElement(Box, { x, c, attrs, lines: x.lines })) };
