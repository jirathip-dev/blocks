import type { ReactNode } from "react";
import { type Settled, settledGlyph, toneVar } from "../../src/core/index.ts";
import { h } from "./h.ts";

/// A block's children folded to its settled line `s`: mark, text and, under `reopen`, a disclosure holding `kids`; `kids` as they are with no `s`.
export function settled(s: Settled | null | undefined, kids: ReactNode[]): ReactNode[] {
  if (!s) return kids;
  const tv = toneVar(s.tone);
  const line = [h("i", "stm", { key: "m", "aria-hidden": "true", "data-tone": s.tone ?? undefined, style: tv ? { "--tc": tv } : undefined }, settledGlyph(s.tone)), h("span", "stt", { key: "t" }, s.text)];
  if (s.reopen == null) return [h("div", "stl", { key: "stl" }, ...line)];
  return [h("details", "stx", { key: "stx" }, h("summary", "stl", null, ...line, h("span", "sto", { key: "o" }, s.reopen)), h("div", "stb", null, ...kids))];
}
