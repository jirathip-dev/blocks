import { deviceClass, type Section } from "../../src/core/index.ts";
import { kids } from "./block.ts";
import type { V } from "./draw.ts";
import { h } from "./h.ts";

const off = { "aria-hidden": "true" };

export function device({ b, hooks }: V<Section>) {
  const title = h("span", "dev-t", null, b.header ?? "");
  const chrome =
    b.frame === "window"
      ? [h("div", "dev-h", null, h("span", "dev-d", off, h("i", "", null), h("i", "", null), h("i", "", null)), title)]
      : [h("i", "dev-n", off), h("div", "dev-h", null, title)];
  return h("div", deviceClass(b), hooks, ...chrome, h("div", "dev-s", null, h("div", "dev-k", null, ...kids(b.blocks))));
}
