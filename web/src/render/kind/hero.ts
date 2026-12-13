import type { Hero } from "../../gen/types.ts";
import { fire, offable, sends, urlOf } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { btn, h } from "../dom.ts";
import { figure } from "./media.ts";

export function hero(b: Hero, c: Ctx): HTMLElement {
  const x = h("header", "hero", h("h1", "b-hero__title", b.title));
  if (b.subtitle) x.append(h("p", "b-hero__subtitle", b.subtitle));
  if (b.media) x.append(figure(b.media));
  const acts = (b.actions ?? []).map((a) => {
    const m = btn(a.label, "primary", urlOf(a.tap), sends(a.tap, a.action));
    m.onclick = () => fire(a, m, c, b.id);
    return offable(m, a);
  });
  if (acts.length) x.append(h("div", "bar b-hero__actions", ...acts));
  return x;
}
