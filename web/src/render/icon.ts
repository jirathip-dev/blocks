import { lineIcon } from "../core/icon.ts";

const NS = "http://www.w3.org/2000/svg";

/// The built-in line icon `name` as inline SVG with class `cls` and `b-ic`, stroked in the text colour; null for a name the set lacks.
export function svgIcon(name: string | null | undefined, cls = ""): SVGSVGElement | null {
  const parts = lineIcon(name);
  if (!parts) return null;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", cls ? `${cls} b-ic` : "b-ic");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  for (const [tag, at] of parts) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(at)) e.setAttribute(k, v);
    svg.append(e);
  }
  return svg;
}

/// `name` as the built-in line icon, else as its glyph, hidden from a screen reader; null with none.
export function iconMark(name: string | null | undefined, cls = ""): Element | null {
  if (!name) return null;
  const svg = svgIcon(name, cls);
  if (svg) return svg;
  const i = Object.assign(document.createElement("i"), { className: cls, textContent: name });
  i.setAttribute("aria-hidden", "true");
  return i;
}
