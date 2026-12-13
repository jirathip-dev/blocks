import { createElement, type ReactNode, useState } from "react";
import type { TextField } from "../../../src/core/index.ts";
import { h } from "../h.ts";
import { type FieldCx, word } from "./_view.ts";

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

/// `t` with `tools`, its buttons, then a Copy button for `text` inside its trailing edge.
export const edged = (t: ReactNode, text: string, c: FieldCx, ...tools: ReactNode[]) => h("span", "fed", null, t, ...tools, createElement(Copy, { text, c }));
