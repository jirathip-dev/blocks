import { icons } from "../gen/schemes.ts";

/// One SVG element of a line icon: its tag and attributes on the 16 × 16 grid.
export type IconPart = ["polyline" | "polygon" | "rect" | "circle", Record<string, string>];

const points = (p: readonly (readonly number[])[]) => p.map((xy) => xy.join(",")).join(" ");

/// The built-in line icon `name` as SVG parts, or null for a glyph or a name the set lacks.
export function lineIcon(name: string | null | undefined): IconPart[] | null {
  if (!name || !Object.prototype.hasOwnProperty.call(icons, name)) return null;
  return (icons[name] ?? []).map((m): IconPart => {
    if ("line" in m) return ["polyline", { points: points(m.line) }];
    if ("shape" in m) return ["polygon", { points: points(m.shape) }];
    if ("rect" in m) return ["rect", { x: String(m.rect.x), y: String(m.rect.y), width: String(m.rect.w), height: String(m.rect.h), rx: String(m.rect.r) }];
    return ["circle", { cx: String(m.circle.x), cy: String(m.circle.y), r: String(m.circle.r) }];
  });
}
