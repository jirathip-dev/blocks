import { createElement } from "react";
import { linkable, type Nav, type NavFooter, type NavItem, type NavLink, sideCount, toneVar } from "../../../src/core/index.ts";
import type { V } from "../draw.ts";
import { h } from "../h.ts";
import { svgIcon } from "../icon.ts";
import { sidebar } from "./sidebar.ts";
import { trail } from "./nav/trail.ts";

const badge = (l: NavLink | NavItem | NavFooter) => {
  if (!l.badge) return null;
  const [shown, said] = sideCount(l.badge);
  const tv = toneVar(l.badge.tone);
  return h("span", l.badge.tone ? `tag ${l.badge.tone}` : "tag", tv ? { style: { "--tc": tv } } : null, h("span", "", { "aria-hidden": "true" }, shown), h("span", "b-sr", null, said));
};

const link = (l: NavLink | NavItem | NavFooter, cls = "") =>
  h(
    linkable(l.href ?? "") ? "a" : "span",
    cls,
    { href: linkable(l.href ?? "") ? (l.href ?? undefined) : undefined, "aria-current": l.current ? "page" : undefined },
    svgIcon(l.icon) ?? (l.icon ? h("i", "", { "aria-hidden": "true" }, l.icon) : null),
    l.label,
    badge(l),
  );

export function nav({ b, hooks }: V<Nav>) {
  if (b.variant === "trail") return createElement(trail, { b, hooks });
  if (b.variant !== "bar") return createElement(sidebar, { b, hooks });
  const links = [...b.groups.flatMap((g) => g.links), ...(b.footer ?? [])];
  return h("nav", "nav", hooks, b.brand ? link(b.brand, "brand") : null, ...links.map((l) => link(l)));
}
