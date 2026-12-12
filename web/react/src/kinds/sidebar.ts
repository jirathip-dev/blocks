import { createElement, type ReactNode, useContext, useLayoutEffect, useRef, useState } from "react";
import { linkable, type NavBadge, type Nav, type NavItem, type NavLink, sideCount, sideIcon, sideSheet, sideTabs } from "../../../src/core/index.ts";
import { behave } from "../../../src/sidebar.ts";
import { Cx } from "../act.ts";
import { kids } from "../block.ts";
import type { V } from "../draw.ts";
import { h } from "../h.ts";
import { svgIcon } from "../icon.ts";
import { asDrawer } from "../menu.ts";

const shelf = (): Storage | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};
const kept = {
  get: (k: string) => shelf()?.getItem(k) ?? null,
  put: (k: string, v: string | null) => {
    if (v === null) shelf()?.removeItem(k);
    else shelf()?.setItem(k, v);
  },
};

const badge = (b: NavBadge | null | undefined) => {
  if (!b) return null;
  const [shown, said] = sideCount(b);
  return h("span", b.tone === "bad" ? "tag bad" : "tag", null, h("span", "", { "aria-hidden": "true" }, shown), h("span", "b-sr", null, said));
};

const icon = (l: NavLink | NavItem) => {
  if (l.image) return h("img", "sdi", { src: l.image, alt: "", "aria-hidden": "true" });
  const line = svgIcon(l.icon, "sdi");
  if (line) return line;
  const [g, initials] = sideIcon(l);
  return h("i", initials ? "sdi av" : "sdi", { "aria-hidden": "true" }, g);
};

const link = (l: NavLink | NavItem, child: boolean, cls = "sdk") =>
  h(
    linkable(l.href ?? "") ? "a" : "span",
    cls,
    { href: linkable(l.href ?? "") ? (l.href ?? undefined) : undefined, "aria-current": l.current ? "page" : undefined, title: l.label },
    child ? null : icon(l),
    h("span", "sdl", null, l.label),
    badge(l.badge),
  );

function parent(l: NavItem, id: string) {
  const kids = l.children ?? [];
  const inner = kids.some((k) => k.current);
  const open = l.open === true || inner;
  return [
    h("button", inner ? "sdk in" : "sdk", { key: "b", type: "button", "aria-controls": id, "aria-expanded": String(open), title: l.label }, icon(l), h("span", "sdl", null, l.label), badge(l.badge), h("i", "sdc", { "aria-hidden": "true" }, "▸")),
    h("ul", "sdsub", { key: "u", id, hidden: !open || undefined }, ...kids.map((k) => h("li", "", null, link(k, true)))),
  ];
}

const button = (cls: string, name: string, ...text: string[]) => h("button", cls, { type: "button", "aria-label": name }, ...text.map((t) => h("span", "", null, t)));

export function sidebar({ b, hooks }: V<Nav>) {
  const cx = useContext(Cx);
  const ref = useRef<HTMLDivElement>(null);
  const [only, setOnly] = useState<NavItem | null>();
  const id = `sd-${b.id ?? "side"}`;
  const { tabs, more, here } = sideTabs(b);
  const parents = useRef(new Map<string, NavItem>());
  const show = useRef((by: HTMLElement | null) => setOnly(by ? (parents.current.get(by.title) ?? null) : undefined));
  useLayoutEffect(() => (ref.current ? behave(ref.current, `sidebar-pin:${b.id ?? "side"}`, kept, b.pinned === true, show.current) : undefined), [b]);
  const open = only === undefined ? null : sideSheet(b, only);
  useLayoutEffect(() => {
    if (open?.here) ref.current?.querySelector(`dialog [data-id="${CSS.escape(open.here)}"]`)?.setAttribute("aria-current", "page");
  });
  const go = (t: { values?: Record<string, unknown> | null }) => {
    const at = t.values?.["at"];
    const where = typeof at === "number" ? open?.to[at] : undefined;
    if (typeof where === "string") location.assign(where);
  };
  const opener = (cls: string, name: string, ...inner: ReactNode[]) => h("button", cls, { type: "button", title: name, "aria-label": name, "aria-haspopup": "dialog", "aria-expanded": "false" }, ...inner);
  const tab = (l: NavLink | NavItem) => {
    if (!("children" in l && l.children)) return link(l, false);
    parents.current.set(l.label, l);
    return opener(l.children.some((k) => k.current) ? "sdk sdm in" : "sdk sdm", l.label, icon(l), h("span", "sdl", null, l.label), badge(l.badge));
  };
  const groups = b.groups.flatMap((g, gi) =>
    g.links.length
      ? [
          h(
            "section",
            "sdgr",
            { "aria-labelledby": g.title ? `${id}-t${gi}` : undefined },
            g.title ? h("h3", "sdgt", { id: `${id}-t${gi}` }, g.title) : null,
            h("ul", "", null, ...g.links.map((l, li) => h("li", "", null, ...(l.children ? parent(l, `${id}-g${gi}-${li}`) : [link(l, false)])))),
          ),
        ]
      : [],
  );
  const phone = b.phone === "drawer";
  const foot = b.footer?.length ? h("div", "sdf", null, h("ul", "", null, ...b.footer.map((l) => h("li", "", null, link(l, false))))) : null;
  return h(
    "div",
    "sd",
    { ...hooks, ref, "data-phone": b.phone === "tabs" ? undefined : (b.phone ?? undefined) },
    phone ? null : h("ul", "sdtb", null, ...tabs.map((l) => h("li", "", null, tab(l))), more ? h("li", "", null, opener(here ? "sdk sdm in" : "sdk sdm", "More", h("i", "sdi", { "aria-hidden": "true" }, "•••"), h("span", "sdl", null, "More"))) : null),
    h(
      "div",
      "sdp",
      { id, ...asDrawer(phone) },
      h("div", "sdh", null, b.brand ? link(b.brand, false, "sdk sdb") : null, button("sdpin", "pin sidebar", "pin", "unpin")),
      h("div", "sdg", null, ...(groups.length ? groups : [h("p", "empty", null, b.empty ?? "No pages yet")])),
      foot,
    ),
    open ? createElement(Cx.Provider, { value: { ...cx, tap: go } }, ...kids([{ type: "sheet", ...open.sheet }])) : null,
  );
}
