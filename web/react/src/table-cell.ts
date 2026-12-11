import type { ReactNode } from "react";
import type { Cell, Column } from "../../src/core/index.ts";
import { atEnd, type CellEdit, cellText } from "../../src/core/kind/table.ts";
import { pin } from "./columns.ts";
import { type Attrs, h } from "./h.ts";

/// A cell's place: its row and column ids.
export type Pos = { row: string; col: string };

const thai = () => document.documentElement.lang.startsWith("th");
export const shown = (c: Column, v: Cell | undefined) => cellText(c, v, thai());
export const pk = (p: Pos) => `${p.row}\n${p.col}`;
export const isIds = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
export const isEdit = (v: unknown): v is CellEdit => typeof v === "object" && v !== null && !Array.isArray(v) && "value" in v;

export function cell(tag: "td" | "th", c: Column, part: string, kids: ReactNode[], blank: boolean, attrs: Attrs = {}) {
  const cls = `${atEnd(c) ? "end" : "start"} k-${c.kind} p-${part}${c.width ? " w" : ""}${blank ? " nil" : ""}${pin(c)}`;
  return h(tag, cls, { "data-l": c.label, ...attrs, style: c.width ? { "--w": `${c.width}ch` } : undefined }, ...kids);
}
