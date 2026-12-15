import type { Act, HoverCard } from "../../gen/types.ts";
import { hovering, inert, named, navigates, panel } from "../../hover.ts";
import { fire, offable, sends, urlOf } from "../act.ts";
import { badge } from "../badge.ts";
import { kids, render } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { avatars } from "../stack.ts";
import { tone } from "../text.ts";
import { value } from "../../core/text.ts";

export function hoverCard(b: HoverCard, c: Ctx): HTMLElement {
  const box = el("div", "hva");
  const said = named(b);
  const trigger = h("div", "hvt", ...[render(b.trigger, c) ?? []].flat());
  if (inert(b.trigger)) {
    trigger.tabIndex = 0;
    trigger.setAttribute("role", "button");
    trigger.setAttribute("aria-label", said);
  }
  const pop = el("div", "hvc as-surface");
  for (const [k, v] of Object.entries(panel(c.screen, b.id ?? said, said))) pop.setAttribute(k, v);
  const grab = el("span", "hvg");
  grab.setAttribute("aria-hidden", "true");
  pop.append(grab);
  const head = el("div", "hvh");
  if (b.figure) head.append(avatars(b.figure, b.id ?? said, c.locale?.lang === "th"));
  if (b.title) head.append(h("b", "hvn", b.title));
  if (b.badge) head.append(badge("hvb", b.badge));
  const close = btn("×", "hvx");
  close.setAttribute("aria-label", "Close");
  close.onclick = () => pop.hidePopover();
  head.append(close);
  pop.append(head);
  if (b.subtitle) {
    const s = tone(b.subtitle);
    pop.append(h("p", `hvs ${s.tone ?? ""}`.trimEnd(), value(s.text)));
  }
  pop.append(...kids(b.blocks, c));
  const acts = (b.actions ?? []).map((a: Act) => {
    const x = btn(a.label, "", urlOf(a.tap), sends(a.tap, a.action));
    x.onclick = () => (fire(a, x, c, b.id), pop.hidePopover());
    return offable(x, a);
  });
  if (acts.length) pop.append(h("div", "bar hvf", ...acts));
  const nav = navigates(b.trigger);
  const preview = nav ? btn("⋯", "hvp") : null;
  preview?.setAttribute("aria-label", `Preview ${said}`);
  box.append(trigger, ...(preview ? [preview] : []), pop);
  hovering(trigger, pop, { side: b.side, navigates: nav, preview });
  return box;
}
