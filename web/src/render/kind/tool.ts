import { glyph as glyphOf } from "../../core/kind/message.ts";
import type { Tool } from "../../gen/types.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { el, h } from "../dom.ts";
import { settled } from "../settled.ts";

export function tool(b: Tool, c: Ctx): HTMLElement {
  const opens = b.body != null || b.blocks != null;
  const t = el("div", `tol${opens ? " has" : ""}`);
  if (b.state === "running") t.setAttribute("aria-busy", "true");
  const glyph = h("i", "tog", glyphOf(b.state));
  glyph.setAttribute("aria-hidden", "true");
  const parts = [glyph, h("span", "ton b-tool__name", b.name), h("span", "tos b-tool__summary", b.summary ?? "")];
  if (!opens) {
    t.append(h("div", "toh", ...parts));
    return settled(t, b.settled, c, b.id);
  }
  const key = `tool:${b.id ?? b.name}`;
  const head = h("button", "toh", ...parts, h("span", "toc", "›"));
  head.type = "button";
  head.setAttribute("aria-label", b.name);
  let shown: HTMLElement | null = null;
  const show = () => {
    const open = c.open.has(key);
    head.setAttribute("aria-expanded", String(open));
    shown?.remove();
    shown = open ? h("div", "tov", ...(b.body != null ? [h("pre", "tob b-tool__body", b.body)] : []), ...kids(b.blocks, c)) : null;
    if (shown) head.after(shown);
  };
  head.onclick = () => (c.open.has(key) ? c.open.delete(key) : c.open.add(key), show());
  t.append(head);
  show();
  return settled(t, b.settled, c, b.id);
}
