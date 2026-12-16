import { deviceClass } from "../core/kind/section.ts";
import type { Section } from "../gen/types.ts";
import { kids } from "./block.ts";
import type { Ctx } from "./ctx.ts";
import { el, h } from "./dom.ts";

const hidden = <E extends HTMLElement>(e: E): E => (e.setAttribute("aria-hidden", "true"), e);

export function device(b: Section, c: Ctx): HTMLElement {
  const title = h("span", "dev-t", b.header ?? "");
  const chrome =
    b.frame === "window"
      ? [h("div", "dev-h", hidden(h("span", "dev-d", el("i"), el("i"), el("i"))), title)]
      : [hidden(el("i", "dev-n")), h("div", "dev-h", title)];
  return h("div", deviceClass(b), ...chrome, h("div", "dev-s", h("div", "dev-k", ...kids(b.blocks, c))));
}
