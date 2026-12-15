import { heroArt, heroMask } from "../../core/kind/hero.ts";
import type { Hero } from "../../gen/types.ts";
import { fire, offable, sends, urlOf } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { figure } from "./media.ts";
import { behind } from "../backdrop.ts";

const art = (src: string, cls = "") => {
  const i = Object.assign(el("img", cls), { src, alt: "" });
  i.setAttribute("aria-hidden", "true");
  return i;
};

function title(b: Hero): HTMLElement {
  const mark = heroArt(b.wordmark);
  if (!mark) return h("h1", "b-hero__title", b.title);
  const pic = art(mark);
  const wm = h("span", "b-hero__wordmark", pic);
  wm.setAttribute("aria-hidden", "true");
  wm.style.setProperty("--wm", heroMask(mark));
  const x = h("h1", "b-hero__title has-wordmark", h("span", "b-sr", b.title), wm);
  pic.onerror = () => ((x.className = "b-hero__title"), x.replaceChildren(b.title));
  return x;
}

export function hero(b: Hero, c: Ctx): HTMLElement {
  const logo = heroArt(b.logo);
  const x = h("header", "hero", ...(logo ? [art(logo, "b-hero__logo")] : []), title(b));
  if (b.subtitle) x.append(h("p", "b-hero__subtitle", b.subtitle));
  if (b.media) x.append(figure(b.media));
  const acts = (b.actions ?? []).map((a, i) => {
    const m = btn(a.label, i === 0 ? "primary" : "", urlOf(a.tap), sends(a.tap, a.action));
    m.onclick = () => fire(a, m, c, b.id);
    return offable(m, a);
  });
  if (acts.length) x.append(h("div", "bar b-hero__actions", ...acts));
  if (b.backdrop) behind(x, b.backdrop);
  return x;
}
