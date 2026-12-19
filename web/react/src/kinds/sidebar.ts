import { createElement, type ReactNode, useContext, useLayoutEffect, useRef, useState } from "react";
import { actionOf, haptic, linkable, type Nav, type NavBadge, type NavFooter, type NavItem, type NavLink, type SideGo, sideCount, sideIcon, sideSheet, sideTabs, toneVar, word } from "../../../src/core/index.ts";
import { behave } from "../../../src/sidebar.ts";
import { Cx, type Ctx } from "../act.ts";
import { kids } from "../block.ts";
import { sends, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";
import { svgIcon } from "../icon.ts";
import { asDrawer, menu } from "../menu.ts";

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
  const tv = toneVar(b.tone);
  return h("span", b.tone ? `tag ${b.tone}` : "tag", tv ? { style: { "--tc": tv } } : null, h("span", "", { "aria-hidden": "true" }, shown), h("span", "b-sr", null, said));
};

const icon = (l: NavLink | NavItem | NavFooter) => {
  if (l.image) return h("img", "sdi", { src: l.image, alt: "", "aria-hidden": "true" });
  const line = svgIcon(l.icon, "sdi");
  if (line) return line;
  const [g, initials] = sideIcon(l);
  return h("i", initials ? "sdi av" : "sdi", { "aria-hidden": "true" }, g);
};

const muted = (l: NavLink | NavItem | NavFooter, cx: Ctx) => {
  const m = "muted" in l ? l.muted : null;
  if (!m) return null;
  const tap = m.tap;
  const url = urlOf(tap);
  const own = { "aria-label": word(cx.locale.lang, "unavailable", { label: l.label }), "data-action": sends(tap) || undefined };
  return url ? ["a", { ...own, href: url }] as const : ["button", { ...own, type: "button", onClick: tap ? () => cx.tap(tap) : undefined }] as const;
};

const link = (l: NavLink | NavItem | NavFooter, child: boolean, cx: Ctx, cls = "sdk") => {
  const m = muted(l, cx);
  const kids = [child ? null : icon(l), h("span", "sdl", null, l.label), badge(l.badge)];
  if (m) return h(m[0], `${cls} muted`, { ...m[1], "aria-current": l.current ? "page" : undefined, title: l.label }, ...kids);
  return h(
    linkable(l.href ?? "") ? "a" : "span",
    cls,
    { href: linkable(l.href ?? "") ? (l.href ?? undefined) : undefined, "aria-current": l.current ? "page" : undefined, title: l.label },
    ...kids,
  );
};

function parent(l: NavItem, id: string, cx: Ctx) {
  const kids = l.children ?? [];
  const inner = kids.some((k) => k.current);
  const open = l.open === true || inner;
  return [
    h("button", inner ? "sdk in" : "sdk", { key: "b", type: "button", "aria-controls": id, "aria-expanded": String(open), title: l.label }, icon(l), h("span", "sdl", null, l.label), badge(l.badge), h("i", "sdc", { "aria-hidden": "true" }, "▸")),
    h("ul", "sdsub", { key: "u", id, hidden: !open || undefined }, ...kids.map((k) => h("li", "", null, link(k, true, cx)))),
  ];
}

const button = (cls: string, name: string, ...text: string[]) => h("button", cls, { type: "button", "aria-label": name }, ...text.map((t) => h("span", "", null, t)));

const groupList = (b: Nav, id: string, cx: Ctx) =>
  b.groups.flatMap((g, gi) =>
    g.links.length
      ? [
          h(
            "section",
            "sdgr",
            { "aria-labelledby": g.title ? `${id}-t${gi}` : undefined },
            g.title ? h("h3", "sdgt", { id: `${id}-t${gi}` }, g.title) : null,
            h("ul", "", null, ...g.links.map((l, li) => h("li", "", null, ...(l.children ? parent(l, `${id}-g${gi}-${li}`, cx) : [link(l, false, cx)])))),
          ),
        ]
      : [],
  );

function runGo(where: SideGo | undefined, b: Nav, cx: Ctx) {
  if (typeof where === "string") location.assign(where);
  else if (where && typeof where === "object") {
    const k = actionOf(where);
    if (k !== undefined && cx.v.acts.has(k)) return;
    const url = urlOf(where.tap);
    if (url) location.assign(url);
    else if (where.tap) {
      haptic(where.haptic);
      cx.tap(where.tap);
    } else void cx.act({ action: where.action ?? "", block: b.id, values: where.values, confirm: where.confirm, haptic: where.haptic, form: where.form });
  }
}

export function sidebar({ b, hooks }: V<Nav>) {
  const cx = useContext(Cx);
  const lang = cx.locale.lang;
  const ref = useRef<HTMLDivElement>(null);
  const [only, setOnly] = useState<NavItem | NavFooter | null>();
  const id = `sd-${b.id ?? "side"}`;
  const { tabs, more, here } = sideTabs(b);
  const parents = useRef(new Map<string, NavItem | NavFooter>());
  const show = useRef((by: HTMLElement | null) => setOnly(by ? (parents.current.get(by.title) ?? null) : undefined));
  useLayoutEffect(() => (ref.current ? behave(ref.current, `sidebar-pin:${b.id ?? "side"}`, kept, b.pinned === true, show.current, undefined, lang) : undefined), [b, lang]);
  const open = only === undefined ? null : sideSheet(b, only, [], "More", cx.v.acts);
  useLayoutEffect(() => {
    if (open?.here) ref.current?.querySelector(`dialog [data-id="${CSS.escape(open.here)}"]`)?.setAttribute("aria-current", "page");
  });
  const go = (t: { values?: Record<string, unknown> | null }) => {
    const at = t.values?.["at"];
    runGo(typeof at === "number" ? open?.to[at] : undefined, b, cx);
  };
  const opener = (cls: string, name: string, ...inner: ReactNode[]) => h("button", cls, { type: "button", title: name, "aria-label": name, "aria-haspopup": "dialog", "aria-expanded": "false" }, ...inner);
  parents.current.clear();
  const tab = (l: NavItem | NavFooter) => {
    const has = ("children" in l && !!l.children) || ("menu" in l && !!l.menu?.length);
    if (!has) return link(l, false, cx);
    const inner = "children" in l && l.children?.some((k) => k.current);
    parents.current.set(l.label, l);
    return opener(inner ? "sdk sdm in" : "sdk sdm", l.label, icon(l), h("span", "sdl", null, l.label), badge(l.badge));
  };
  const groups = groupList(b, id, cx);
  const phone = b.phone === "drawer";
  const foot = b.footer?.length
    ? h("div", "sdf", null, h("ul", "", null, ...b.footer.map((l, fi) => h("li", "", null, l.menu?.length ? menu(`foot-${fi}`, l.label, l.menu, "sdk", { block: b.id, title: l.label, kids: [icon(l), h("span", "sdl", null, l.label), badge(l.badge)] }) : link(l, false, cx)))))
    : null;
  return h(
    "div",
    "sd",
    { ...hooks, ref, "data-phone": b.phone === "tabs" ? undefined : (b.phone ?? undefined) },
    phone ? null : h("ul", "sdtb", null, ...tabs.map((l) => h("li", "", null, tab(l))), more ? h("li", "", null, opener(here ? "sdk sdm in" : "sdk sdm", "More", h("i", "sdi", { "aria-hidden": "true" }, "•••"), h("span", "sdl", null, "More"))) : null),
    h(
      "div",
      "sdp",
      { id, ...asDrawer(phone, id) },
      h("div", "sdh", null, b.brand ? link(b.brand, false, cx, "sdk sdb") : null, button("sdpin", word(lang, "pinSide"), word(lang, "pin"), word(lang, "unpin"))),
      h("div", "sdg", null, ...(groups.length ? groups : [h("p", "empty", null, b.empty ?? "No pages yet")])),
      foot,
    ),
    open ? createElement(Cx.Provider, { value: { ...cx, tap: go } }, ...kids([{ type: "sheet", ...open.sheet }])) : null,
  );
}
