import { lineIcon } from "../../src/core/index.ts";
import { h } from "./h.ts";

/// The built-in line icon `name` as inline SVG with class `cls` and `b-ic`, as the HTML renderer draws it; null for a name the set lacks.
export function svgIcon(name: string | null | undefined, cls = "") {
  const parts = lineIcon(name);
  if (!parts) return null;
  return h("svg", cls ? `${cls} b-ic` : "b-ic", { viewBox: "0 0 16 16", "aria-hidden": "true" }, ...parts.map(([tag, at], i) => h(tag, "", { key: i, ...at })));
}

/// `name` as the built-in line icon, else as its glyph, hidden from a screen reader; null with none.
export function iconMark(name: string | null | undefined, cls = "") {
  if (!name) return null;
  return svgIcon(name, cls) ?? h("i", cls, { "aria-hidden": "true" }, name);
}
