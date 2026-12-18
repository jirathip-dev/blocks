import { Editor, formatted } from "./_rich.ts";
import { word } from "./_view.ts";
import { type ClipboardEvent, createElement, useEffect, useLayoutEffect, useRef, useState } from "react";
import { caret, codeDigits, type Field, grouped, kept, type TextField, ungrouped } from "../../../src/core/index.ts";
import { h } from "../h.ts";
import { affixPair, edged, focusFrame, input } from "./_input.ts";
import type { FieldCx, FieldView } from "./_view.ts";

function Box({ x, c, attrs, lines }: { x: TextField; c: FieldCx; attrs: Record<string, unknown>; lines: number }) {
  const [preview, setPreview] = useState(false);
  const t = useRef<HTMLTextAreaElement | null>(null);
  const value = c.value == null ? "" : String(c.value);
  useLayoutEffect(() => {
    const e = t.current;
    if (!e) return;
    const grow = () => {
      e.style.height = "auto";
      if (!e.offsetHeight) return false;
      e.style.height = `${Math.min(e.scrollHeight + e.offsetHeight - e.clientHeight, e.offsetHeight * 2)}px`;
      return true;
    };
    if (grow() || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(() => {
      if (grow()) observer.disconnect();
    });
    observer.observe(e);
    return () => observer.disconnect();
  }, [value, lines]);
  const own = { ref: t, rows: Math.max(1, lines), maxLength: x.max ?? undefined, value, placeholder: x.placeholder ?? "", autoComplete: "off", "data-was": String(x.value ?? ""), "data-draft": c.key + x.name };
  if (x.rich || x.preview) {
    if (x.rich && x.enabled === false) return h("span", "ml rt", null, formatted(value, c.locale));
    const tabs = x.preview ? h("span", "sgt rtp", { role: "radiogroup", "aria-label": x.label ?? x.name },
      ...["write", "preview"].map((key) => h("label", "", { key }, h("input", "", { type: "radio", name: `${c.key}${x.name}~view`, value: key, checked: preview === (key === "preview"), onChange: () => setPreview(key === "preview") }), h("span", "", null, word(c, key))))) : null;
    return h("span", "ml rt", null, tabs, createElement(Editor, { locale: c.locale, attrs: { ...attrs, ...own, "aria-label": x.label ?? x.name }, value, put: c.put, rich: !!x.rich, hidden: preview }), preview ? formatted(value, c.locale) : null,
      x.max == null ? null : h("span", "mc", null, `${value.length}/${String(x.max)}`));
  }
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
  const pair = affixPair({ name: x.name, suffix: x.suffix }, c, own);
  const box = { ...pair.attrs, "aria-invalid": bad, ref: t, type: "text", inputMode: "decimal", value, placeholder: x.placeholder ?? "", autoComplete: "off", "data-was": grouped(String(x.value ?? "")), "data-draft": c.key + x.name, onChange: typed };
  if (!pair.suf) return h("span", "cur", { "aria-invalid": bad }, h("span", "cuc", null, code), h("input", "", box));
  return h("span", "fed cur", { "aria-invalid": bad, onMouseDown: focusFrame }, h("span", "cuc", null, code), h("input", "", box), pair.suf);
}

function Code({ x, c, attrs, count }: { x: TextField; c: FieldCx; attrs: Record<string, unknown>; count: number }) {
  const len = Math.max(1, count);
  const [focused, setFocused] = useState(false);
  const value = codeDigits(c.value == null ? "" : String(c.value), len);
  const prev = useRef(value);
  const pending = useRef<string | null>(null);
  useEffect(() => {
    prev.current = value;
    if (pending.current !== null && pending.current === value) {
      const to = pending.current;
      pending.current = null;
      if (c.submit) c.submit(to);
      else c.send?.(to);
    }
  }, [value]);
  const apply = (raw: string) => {
    const next = codeDigits(raw, len);
    c.put(next);
    const filled = next.length === len && next !== prev.current;
    prev.current = next;
    if (filled) pending.current = next;
  };
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData?.getData("text");
    if (pasted == null) return;
    e.preventDefault();
    const i = e.currentTarget;
    const digits = codeDigits(pasted, len);
    const start = i.selectionStart ?? value.length;
    const end = i.selectionEnd ?? value.length;
    apply(digits.length >= len ? digits : value.slice(0, start) + digits + value.slice(end));
  };
  const { "aria-invalid": bad, ...own } = attrs;
  const at = Math.min(value.length, len - 1);
  const cells = Array.from({ length: len }, (_, i) => h("span", focused && i === at ? "otc on" : "otc", { key: i }, value[i] ?? ""));
  const box = {
    ...own,
    type: "text",
    inputMode: "numeric",
    autoComplete: "one-time-code",
    pattern: "[0-9]*",
    value,
    "data-was": codeDigits(String(x.value ?? ""), len),
    "data-draft": c.key + x.name,
    onChange: (e: { target: { value: string } }) => apply(e.target.value),
    onPaste,
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
  };
  return h("span", "otp", { "data-code": String(len), "aria-invalid": bad }, h("span", "otb", { "aria-hidden": "true" }, ...cells), h("input", "", box));
}

export const text: FieldView<Extract<Field, { type: "text" }>> = {
  draw: (x, c, attrs) => {
    if (x.code != null && x.code > 0) return createElement(Code, { x, c, attrs, count: x.code });
    if (x.currency) return createElement(Money, { x, c, attrs, code: x.currency });
    if (x.lines != null) return createElement(Box, { x, c, attrs, lines: x.lines });
    const pair = affixPair(x, c, attrs);
    const one = input(x, c, pair.attrs, false, x.placeholder ?? "");
    const kept = String(x.value ?? "");
    const copy = x.enabled === false && kept ? kept : null;
    return copy !== null || pair.pre || pair.suf ? edged(one, copy, c, pair.pre, pair.suf, attrs["aria-invalid"]) : one;
  },
  sent: (x, v) => {
    if (x.code != null && x.code > 0) return codeDigits(v == null ? "" : String(v), Math.max(1, x.code));
    return x.currency ? (ungrouped(v == null ? "" : String(v)) ?? undefined) : v;
  },
};

