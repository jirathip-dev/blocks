import { actionOf } from "../../core/eval.ts";
import { word } from "../../core/text.ts";
import { type SideGo, sideCount, sideIcon, sideSheet, sideTabs } from "../../core/kind/sidebar.ts";
import { toneVar } from "../../core/text.ts";
import type { Muted, Nav, NavBadge, NavFooter, NavItem, NavLink } from "../../gen/types.ts";
import { acts, fire, linkable, sends, urlOf } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { el, h } from "../dom.ts";
import { asDrawer, menu } from "../menu.ts";
import { behave } from "../../sidebar.ts";
import { sheet } from "./sheet.ts";
import { svgIcon } from "../icon.ts";

const hidden = <E extends Element>(e: E) => (e.setAttribute("aria-hidden", "true"), e);

function badge(b: NavBadge | null | undefined): HTMLElement[] {
  if (!b) return [];
  const [shown, said] = sideCount(b);
  const s = h("span", b.tone ? `tag ${b.tone}` : "tag", hidden(h("span", "", shown)), h("span", "b-sr", said));
  const tv = toneVar(b.tone);
  if (tv) s.style.setProperty("--tc", tv);
  return [s];
}

const icon = (l: NavLink | NavItem | NavFooter): Element => {
  if (l.image) return hidden(Object.assign(el("img", "sdi"), { src: l.image, alt: "" }));
  const line = svgIcon(l.icon, "sdi");
  if (line) return line;
  const [g, initials] = sideIcon(l);
  return hidden(h("i", initials ? "sdi av" : "sdi", g));
};

function link(l: NavLink | NavItem | NavFooter, child: boolean, c: Ctx): HTMLElement {
  const m = "muted" in l ? l.muted : null;
  const a = m ? muted(m, c) : plain(l);
  if (m) a.setAttribute("aria-label", word(c.locale?.lang, "unavailable", { label: l.label }));
  if (l.current) a.setAttribute("aria-current", "page");
  a.title = l.label;
  a.append(...(child ? [] : [icon(l)]), h("span", "sdl", l.label), ...badge(l.badge));
  return a;
}

const plain = (l: NavLink | NavItem | NavFooter): HTMLElement => (linkable(l.href ?? "") ? Object.assign(el("a", "sdk"), { href: l.href ?? "" }) : el("span", "sdk"));

function muted(m: Muted, c: Ctx): HTMLElement {
  const tap = m.tap;
  const url = urlOf(tap);
  if (url) return Object.assign(el("a", "sdk muted"), { href: url });
  const b = Object.assign(el("button", "sdk muted"), { type: "button" as const });
  if (tap) b.onclick = () => c.tap(tap);
  return acts(b, sends(tap));
}

function button(cls: string, name: string, ...text: string[]): HTMLButtonElement {
  const b = Object.assign(h("button", cls, ...text.map((t) => h("span", "", t))), { type: "button" as const });
  b.setAttribute("aria-label", name);
  return b;
}

function groupList(b: Nav, id: string, c: Ctx): HTMLElement[] {
  return b.groups.flatMap((g, gi) => {
    if (!g.links.length) return [];
    const sec = el("section", "sdgr");
    if (g.wide) sec.setAttribute("data-wide", "");
    if (g.title) {
      const t = h("h3", "sdgt", g.title);
      t.id = `${id}-t${gi}`;
      sec.setAttribute("aria-labelledby", t.id);
      sec.append(t);
    }
    sec.append(h("ul", "", ...g.links.map((l, li) => h("li", "", ...(l.children ? parent(l, `${id}-g${gi}-${li}`, c) : [link(l, false, c)])))));
    return [sec];
  });
}

function runGo(where: SideGo | undefined, root: HTMLElement, b: Nav, c: Ctx, off: Set<string>) {
  if (typeof where === "string") location.assign(where);
  else if (typeof where === "number") c.menu?.[where]?.go();
  else if (where) {
    const k = actionOf(where);
    if (k !== undefined && off.has(k)) return;
    const url = urlOf(where.tap);
    if (url) location.assign(url);
    else fire(where, root, c, b.id);
  }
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
  const owner = new Map<HTMLElement, NavItem | NavFooter>();
  const tab = (l: NavItem | NavFooter) => {
    const has = ("children" in l && !!l.children) || ("menu" in l && !!l.menu?.length);
    if (!has) return link(l, false, c);
    const inner = "children" in l && l.children?.some((k) => k.current);
    const o = opener(inner ? "sdk sdm in" : "sdk sdm", l.label, icon(l), h("span", "sdl", l.label), ...badge(l.badge));
    owner.set(o, l);
    return o;
  };
  const show = (by: HTMLElement | null) => {
    root.querySelector(":scope>dialog")?.remove();
    if (!by) return;
    const off = new Set(Array.from(panel.querySelectorAll<HTMLButtonElement>(".sdf .mnu button[data-act]:disabled"), (x) => x.dataset["act"]).filter((k): k is string => !!k));
    const { sheet: s, to, here } = sideSheet(b, owner.get(by) ?? null, shell.map((m) => m.label), "More", off);
    const go = (t: unknown) => {
      const at = typeof t === "object" && t && "values" in t && typeof t.values === "object" && t.values && "at" in t.values ? t.values.at : null;
      runGo(typeof at === "number" ? to[at] : undefined, root, b, c, off);
    };
    const d = sheet(s, { ...c, tap: go });
    if (here) d.querySelector(`[data-id="${CSS.escape(here)}"]`)?.setAttribute("aria-current", "page");
    root.append(d);
  };
  const brand = b.brand ? [Object.assign(link(b.brand, false, c), { className: "sdk sdb" })] : [];
  const groups = groupList(b, id, c);
  const lang = c.locale?.lang;
  panel.append(h("div", "sdh", ...brand, button("sdpin", word(lang, "pinSide"), word(lang, "pin"), word(lang, "unpin"))), h("div", "sdg", ...(groups.length ? groups : [h("p", "empty", b.empty ?? "No pages yet")])));
  if (b.footer?.length)
    panel.append(h("div", "sdf", h("ul", "", ...b.footer.map((l, fi) => h("li", "", ...(l.menu?.length ? menu(`foot-${fi}`, l.label, l.menu, "sdk", c, { block: b.id, title: l.label, kids: [icon(l), h("span", "sdl", l.label), ...badge(l.badge)] }) : [link(l, false, c)]))))));
  const phone = b.phone === "drawer";
  if (phone) {
    root.dataset["phone"] = "drawer";
    asDrawer(panel);
  } else if (b.phone === "labelled") root.dataset["phone"] = "labelled";
  const bar = h("ul", "sdtb", ...tabs.map((l) => h("li", "", tab(l))), ...(more ? [h("li", "", opener(here ? "sdk sdm in" : "sdk sdm", "More", hidden(h("i", "sdi", "•••")), h("span", "sdl", "More")))] : []));
  root.append(...(phone ? [] : [bar]), panel);
  behave(root, `sidebar-pin:${b.id ?? "side"}`, c.store, b.pinned === true, show, c.open, lang);
  return root;
}

function parent(l: NavItem, id: string, c: Ctx): HTMLElement[] {
  const kids = l.children ?? [];
  const key = `sidebar:${id}`;
  const inner = kids.some((k) => k.current);
  const btn = Object.assign(h("button", inner ? "sdk in" : "sdk", icon(l), h("span", "sdl", l.label), ...badge(l.badge), hidden(h("i", "sdc", "▸"))), { type: "button" as const, title: l.label });
  btn.setAttribute("aria-controls", id);
  const sub = h("ul", "sdsub", ...kids.map((k) => h("li", "", link(k, true, c))));
  sub.id = id;
  const open = (l.open === true || inner) !== c.open.has(key);
  btn.setAttribute("aria-expanded", String(open));
  sub.hidden = !open;
  return [btn, sub];
}
