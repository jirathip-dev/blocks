import { sideCount } from "../../core/kind/sidebar.ts";
import { toneVar } from "../../core/text.ts";
import type { Nav, NavFooter, NavItem, NavLink } from "../../gen/types.ts";
import { linkable } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { el, h } from "../dom.ts";
import { sidebar } from "./sidebar.ts";
import { trail } from "./nav/trail.ts";
import { svgIcon } from "../icon.ts";

const hidden = <E extends HTMLElement>(e: E) => (e.setAttribute("aria-hidden", "true"), e);

function link(l: NavLink | NavItem | NavFooter, cls = ""): HTMLElement {
  const href = l.href ?? "";
  const a = linkable(href) ? Object.assign(el("a", cls), { href }) : el("span", cls);
  if (l.current) a.setAttribute("aria-current", "page");
  const line = svgIcon(l.icon);
  if (line) a.append(line);
  else if (l.icon) a.append(hidden(h("i", "", l.icon)));
  a.append(l.label);
  if (l.badge) {
    const [shown, said] = sideCount(l.badge);
    const b = h("span", l.badge.tone ? `tag ${l.badge.tone}` : "tag", hidden(h("span", "", shown)), h("span", "b-sr", said));
    const tv = toneVar(l.badge.tone);
    if (tv) b.style.setProperty("--tc", tv);
    a.append(b);
  }
  return a;
}

export function nav(b: Nav, c: Ctx): HTMLElement {
  if (b.variant === "trail") return trail(b, c);
  if (b.variant !== "bar") return sidebar(b, c);
  const n = el("nav", "nav");
  if (b.brand) n.append(link(b.brand, "brand"));
  n.append(...[...b.groups.flatMap((g) => g.links), ...(b.footer ?? [])].map((l) => link(l)));
  return n;
}
