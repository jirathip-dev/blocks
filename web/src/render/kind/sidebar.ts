import { sideCount, sideIcon, sideSheet, sideTabs } from "../../core/kind/sidebar.ts";
import type { NavBadge, Nav, NavItem, NavLink } from "../../gen/types.ts";
import { linkable } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { el, h } from "../dom.ts";
import { asDrawer } from "../menu.ts";
import { behave } from "../../sidebar.ts";
import { sheet } from "./sheet.ts";
import { svgIcon } from "../icon.ts";

const hidden = <E extends Element>(e: E) => (e.setAttribute("aria-hidden", "true"), e);

function badge(b: NavBadge | null | undefined): HTMLElement[] {
  if (!b) return [];
  const [shown, said] = sideCount(b);
  return [h("span", b.tone === "bad" ? "tag bad" : "tag", hidden(h("span", "", shown)), h("span", "b-sr", said))];
}

const icon = (l: NavLink | NavItem): Element => {
  if (l.image) return hidden(Object.assign(el("img", "sdi"), { src: l.image, alt: "" }));
  const line = svgIcon(l.icon, "sdi");
  if (line) return line;
  const [g, initials] = sideIcon(l);
  return hidden(h("i", initials ? "sdi av" : "sdi", g));
};

function link(l: NavLink | NavItem, child: boolean): HTMLElement {
  const a = linkable(l.href ?? "") ? Object.assign(el("a", "sdk"), { href: l.href ?? "" }) : el("span", "sdk");
  if (l.current) a.setAttribute("aria-current", "page");
  a.title = l.label;
  a.append(...(child ? [] : [icon(l)]), h("span", "sdl", l.label), ...badge(l.badge));
  return a;
}

function button(cls: string, name: string, ...text: string[]): HTMLButtonElement {
  const b = Object.assign(h("button", cls, ...text.map((t) => h("span", "", t))), { type: "button" as const });
  b.setAttribute("aria-label", name);
  return b;
}

export function sidebar(b: Nav, c: Ctx): HTMLElement {
  const id = `sd-${b.id ?? "side"}`;
  const root = el("div", "sd");
  const panel = el("div", "sdp");
  panel.id = id;
  const shell = c.menu ?? [];
  const { tabs, more, here } = sideTabs(b, shell.length > 0);
  const opener = (cls: string, name: string, ...kids: Node[]) => {
    const o = Object.assign(h("button", cls, ...kids), { type: "button" as const, title: name });
    o.setAttribute("aria-label", name);
    o.setAttribute("aria-haspopup", "dialog");
    return o;
  };
  const owner = new Map<HTMLElement, NavItem>();
  const tab = (l: NavLink | NavItem) => {
    if (!("children" in l && l.children)) return link(l, false);
    const o = opener(l.children.some((k) => k.current) ? "sdk sdm in" : "sdk sdm", l.label, icon(l), h("span", "sdl", l.label), ...badge(l.badge));
    owner.set(o, l);
    return o;
  };
  const show = (by: HTMLElement | null) => {
    root.querySelector(":scope>dialog")?.remove();
    if (!by) return;
    const { sheet: s, to, here } = sideSheet(b, owner.get(by) ?? null, shell.map((m) => m.label));
    const go = (t: unknown) => {
      const at = typeof t === "object" && t && "values" in t && typeof t.values === "object" && t.values && "at" in t.values ? t.values.at : null;
      const where = typeof at === "number" ? to[at] : undefined;
      if (typeof where === "string") location.assign(where);
      else if (where !== undefined) shell[where]?.go();
    };
    const d = sheet(s, { ...c, tap: go });
    if (here) d.querySelector(`[data-id="${CSS.escape(here)}"]`)?.setAttribute("aria-current", "page");
    root.append(d);
  };
  const brand = b.brand ? [Object.assign(link(b.brand, false), { className: "sdk sdb" })] : [];
  const groups = b.groups.flatMap((g, gi) => {
    if (!g.links.length) return [];
    const sec = el("section", "sdgr");
    if (g.title) {
      const t = h("h3", "sdgt", g.title);
      t.id = `${id}-t${gi}`;
      sec.setAttribute("aria-labelledby", t.id);
      sec.append(t);
    }
    sec.append(h("ul", "", ...g.links.map((l, li) => h("li", "", ...(l.children ? parent(l, `${id}-g${gi}-${li}`, c) : [link(l, false)])))));
    return [sec];
  });
  panel.append(h("div", "sdh", ...brand, button("sdpin", "pin sidebar", "pin", "unpin")), h("div", "sdg", ...(groups.length ? groups : [h("p", "empty", b.empty ?? "No pages yet")])));
  if (b.footer?.length) panel.append(h("div", "sdf", h("ul", "", ...b.footer.map((l) => h("li", "", link(l, false))))));
  const phone = b.phone === "drawer";
  if (phone) {
    root.dataset["phone"] = "drawer";
    asDrawer(panel);
  } else if (b.phone === "labelled") root.dataset["phone"] = "labelled";
  const bar = h("ul", "sdtb", ...tabs.map((l) => h("li", "", tab(l))), ...(more ? [h("li", "", opener(here ? "sdk sdm in" : "sdk sdm", "More", hidden(h("i", "sdi", "•••")), h("span", "sdl", "More")))] : []));
  root.append(...(phone ? [] : [bar]), panel);
  behave(root, `sidebar-pin:${b.id ?? "side"}`, c.store, b.pinned === true, show, c.open);
  return root;
}

function parent(l: NavItem, id: string, c: Ctx): HTMLElement[] {
  const kids = l.children ?? [];
  const key = `sidebar:${id}`;
  const inner = kids.some((k) => k.current);
  const btn = Object.assign(h("button", inner ? "sdk in" : "sdk", icon(l), h("span", "sdl", l.label), ...badge(l.badge), hidden(h("i", "sdc", "▸"))), { type: "button" as const, title: l.label });
  btn.setAttribute("aria-controls", id);
  const sub = h("ul", "sdsub", ...kids.map((k) => h("li", "", link(k, true))));
  sub.id = id;
  const open = (l.open === true || inner) !== c.open.has(key);
  btn.setAttribute("aria-expanded", String(open));
  sub.hidden = !open;
  return [btn, sub];
}
