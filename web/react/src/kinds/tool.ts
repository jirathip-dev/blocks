import { useState } from "react";
import { glyph, type Tool } from "../../../src/core/index.ts";
import { kids } from "../block.ts";
import type { V } from "../draw.ts";
import { h } from "../h.ts";
import { settled } from "../settled.ts";

export function tool({ b, hooks }: V<Tool>) {
  const [open, setOpen] = useState(false);
  const attrs = { ...hooks, ...(b.state === "running" ? { "aria-busy": "true" } : null) };
  const parts = [h("i", "tog", { key: "g", "aria-hidden": "true" }, glyph(b.state)), h("span", "ton b-tool__name", { key: "n" }, b.name), h("span", "tos b-tool__summary", { key: "s" }, b.summary ?? "")];
  if (b.body == null && b.blocks == null) return h("div", "tol", attrs, ...settled(b.settled, [h("div", "toh", null, ...parts)]));
  const head = h("button", "toh", { type: "button", "aria-label": b.name, "aria-expanded": String(open), onClick: () => setOpen((o) => !o) }, ...parts, h("span", "toc", { key: "c" }, "›"));
  const body = b.body != null ? h("pre", "tob b-tool__body", { key: "b" }, b.body) : null;
  return h("div", "tol has", attrs, ...settled(b.settled, [head, open ? h("div", "tov", { key: "v" }, body, ...kids(b.blocks)) : null]));
}
