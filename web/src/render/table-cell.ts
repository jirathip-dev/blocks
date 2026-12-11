import type { Cell, Column } from "../gen/types.ts";
import { h } from "./dom.ts";
import { pin } from "./columns.ts";
import { atEnd as end, type CellEdit, cellText, sparkPoints } from "../core/kind/table.ts";

/// A table cell's place: its row id and column id.
export type Pos = { row: string; col: string };

const thai = () => document.documentElement.lang.startsWith("th");
export const shown = (c: Column, v: Cell | undefined) => cellText(c, v, thai());
export const pk = (p: Pos) => `${p.row}\n${p.col}`;
export const isIds = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
const NS = "http://www.w3.org/2000/svg";

export function spark(x: Column, v: number[], said: string): SVGSVGElement {
  const svg = document.createElementNS(NS, "svg");
  const line = document.createElementNS(NS, "polyline");
  line.setAttribute("points", sparkPoints(v));
  svg.append(line);
  for (const [k, a] of Object.entries({ class: `tbsp ${x.tone ?? ""}`, viewBox: "0 0 100 24", preserveAspectRatio: "none", role: "img", "aria-label": said })) svg.setAttribute(k, a);
  return svg;
}
export const isEdit = (v: unknown): v is CellEdit => typeof v === "object" && v !== null && !Array.isArray(v) && "value" in v;

export function cell(tag: "td" | "th", c: Column, role: string, kids: (Node | string)[], blank: boolean) {
  const e = h(tag, `${end(c) ? "end" : "start"} k-${c.kind} p-${role}${c.width ? " w" : ""}${blank ? " nil" : ""}${pin(c)}`, ...kids);
  e.dataset["l"] = c.label;
  if (c.width) e.style.cssText = `--w:${c.width}ch`;
  return e;
}

export const press = <E extends HTMLElement>(e: E, go: () => void): E => {
  e.onclick = go;
  return e;
};
