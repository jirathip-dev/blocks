import { createElement, type MouseEvent, type ReactNode, useState } from "react";
import type { Affix, TextField } from "../../../src/core/index.ts";
import { affixMeta } from "../draw.ts";
import { h } from "../h.ts";
import { type FieldCx, word } from "./_view.ts";

const affixId = (key: string, name: string, side: "pre" | "suf"): string =>
  `fda-${`${key}${name}`.replace(/[^A-Za-z0-9_-]/g, "-")}-${side}`;

/// Focuses the inner input when clicking an adornment inside `.fed` or `.sb`.
export function focusFrame(e: MouseEvent<HTMLElement>) {
  const target = e.target;
  if (!(target instanceof Element) || target.tagName === "INPUT" || target.closest("button")) return;
  const i = e.currentTarget.querySelector<HTMLInputElement>("input");
  if (!i) return;
  e.preventDefault();
  i.focus();
}

/// Computes rendered prefix/suffix nodes and the merged ARIA attributes for the paired input.
export function affixPair(
  x: { name: string; prefix?: Affix | null | undefined; suffix?: Affix | null | undefined },
  c: FieldCx,
  attrs: Record<string, unknown>,
  hideSuf = false,
): { pre: ReactNode; suf: ReactNode; attrs: Record<string, unknown> } {
  const pre = affixMeta(x.prefix, "pre", affixId(c.key, x.name, "pre"));
  const suf = affixMeta(x.suffix, "suf", affixId(c.key, x.name, "suf"), hideSuf);
  const ids = [typeof attrs["aria-describedby"] === "string" ? attrs["aria-describedby"] : "", pre.describedBy ?? "", suf.describedBy ?? ""].filter(Boolean).join(" ");
  const kbd = suf.keyShortcuts ?? pre.keyShortcuts;
  return {
    pre: pre.node,
    suf: suf.node,
    attrs: {
      ...attrs,
      ...(ids ? { "aria-describedby": ids } : null),
      ...(kbd ? { "aria-keyshortcuts": kbd } : null),
    },
  };
}

/// A one-line input; a secret and any type this adapter has no view for draw one too.
export function input(x: TextField, c: FieldCx, attrs: Record<string, unknown>, password: boolean, placeholder: string) {
  const kb = x.keyboard ?? "default";
  const was = password ? "" : String(x.value ?? "");
  const own = { type: password ? "password" : kb === "url" ? "url" : "text", inputMode: kb === "default" ? undefined : kb === "number" ? "decimal" : "url" };
  const draft = password ? undefined : c.key + x.name;
  const value = c.value == null ? "" : String(c.value);
  return createElement("input", { ...attrs, ...own, value, placeholder, autoComplete: "off", "data-was": was, "data-draft": draft, onChange: (e: { target: { value: string } }) => c.put(e.target.value) });
}

function Copy({ text, c }: { text: string; c: FieldCx }) {
  const [said, say] = useState(false);
  const copy = () =>
    void navigator.clipboard?.writeText(text).then(() => {
      say(true);
      setTimeout(() => say(false), 1500);
    });
  return h("button", "fet", { type: "button", onClick: copy }, h("span", "as-button-label", null, word(c, said ? "copied" : "copy")));
}

/// `t` inside `.fed` with optional prefix/suffix nodes, `tools`, and an optional Copy button for `text`.
export const edged = (t: ReactNode, text: string | null, c: FieldCx, pre: ReactNode, suf: ReactNode, invalid: unknown, ...tools: ReactNode[]) =>
  h("span", "fed", { "aria-invalid": invalid, onMouseDown: focusFrame }, pre, t, suf, ...tools, text !== null ? createElement(Copy, { text, c }) : null);

