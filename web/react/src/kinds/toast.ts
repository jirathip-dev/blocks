import { createElement } from "react";
import type { Toast } from "../../../src/core/index.ts";
import { Fallen } from "../block.ts";
import type { V } from "../draw.ts";
import { type Attrs, h } from "../h.ts";

const GLYPH = new Map([
  ["ok", "✓"],
  ["warn", "!"],
  ["bad", "×"],
  ["working", ""],
]);

function line(t: Toast, cls: string, attrs: Attrs | null) {
  const tone = t.tone && GLYPH.has(t.tone) ? t.tone : "";
  const dots = tone === "working" ? [h("b", "", null, "•"), h("b", "", null, "•"), h("b", "", null, "•")] : [GLYPH.get(tone) ?? ""];
  return h("div", ["tst", cls, tone].filter(Boolean).join(" "), attrs, h("i", "tsg", { "aria-hidden": "true" }, ...dots), h("span", "tsx", null, t.title));
}

export function toast({ b, hooks }: V<Toast>) {
  return b.title ? line(b, "inl", hooks) : createElement(Fallen, { b: { ...b, fallback: b.fallback ?? { title: "Done" } } });
}
