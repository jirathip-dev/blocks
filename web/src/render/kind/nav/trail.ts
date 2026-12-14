import { crumbStep, crumbTrail } from "../../../core/kind/nav/trail.ts";
import type { Nav, NavCrumb, Tap } from "../../../gen/types.ts";
import { acts, sends, urlOf } from "../../act.ts";
import type { Ctx } from "../../ctx.ts";
import { el, h, href } from "../../dom.ts";
import { svgIcon } from "../../icon.ts";

function level(i: NavCrumb, cls: string, c: Ctx): HTMLElement {
  const tap = i.tap;
  const url = urlOf(tap);
  const press = (t: Tap) => {
    const b = acts(Object.assign(el("button", cls), { type: "button" }), sends(t));
    b.onclick = () => c.tap(t);
    return b;
  };
  const go = (t: Tap) => (url ? href(el("a", cls), url) : press(t));
  const x = tap ? go(tap) : el("span", cls);
  x.title = i.label;
  const svg = svgIcon(i.icon, "cri");
  if (svg) x.append(svg);
  x.append(h("span", "crt", i.label));
  return x;
}

function current(i: NavCrumb): HTMLElement {
  const x = h("span", "crc", h("span", "crt", i.label));
  x.setAttribute("aria-current", "page");
  x.title = i.label;
  return x;
}

function menu(items: NavCrumb[], folded: number[], c: Ctx): HTMLElement {
  const sum = h("summary", "crk", "…");
  sum.setAttribute("aria-label", `${folded.length} more levels`);
  sum.setAttribute("aria-haspopup", "menu");
  sum.setAttribute("aria-expanded", "false");
  const list = h("div", "crd", ...folded.flatMap((n) => (items[n] ? [level(items[n], "cro", c)] : [])));
  list.setAttribute("role", "menu");
  for (const x of list.children) x.setAttribute("role", "menuitem");
  const d = h("details", "crm", sum, list);
  const out = (e: Event) => e.target instanceof Node && !d.contains(e.target) && (d.open = false);
  const shut = () => {
    d.open = false;
    sum.focus();
  };
  d.addEventListener("toggle", () => {
    sum.setAttribute("aria-expanded", String(d.open));
    if (d.open) document.addEventListener("pointerdown", out);
    else document.removeEventListener("pointerdown", out);
  });
  d.addEventListener("keydown", (e) => {
    const all = Array.from(list.querySelectorAll<HTMLElement>(".cro"));
    const at = all.findIndex((x) => x === document.activeElement);
    const to = crumbStep(e.key, at, all.length);
    if (e.key === "Escape" && d.open) shut();
    else if (to >= 0 && d.open) all[to]?.focus();
    else return;
    e.preventDefault();
  });
  list.addEventListener("click", (e) => e.target instanceof Element && e.target.closest(".cro") && shut());
  return d;
}

export function trail(b: Nav, c: Ctx): HTMLElement {
  const nav = el("nav", "crb");
  const items = b.items ?? [];
  const last = items[items.length - 1];
  if (!last) return nav;
  const before = items.slice(0, -1);
  const trail = crumbTrail(b);
  const slot = (n: number | null): HTMLElement => {
    if (n == null) return menu(items, trail.folded, c);
    const i = before[n];
    return i ? level(i, "crk", c) : current(last);
  };
  const shown = trail.shown.map((n) => h("li", "", slot(n)));
  nav.append(h("ol", "crl", ...shown));
  const bar = h("div", "crp");
  const back = [...before].reverse().find((i) => i.tap != null);
  if (back) {
    const x = level(back, "crk crx", c);
    x.setAttribute("aria-label", `Back to ${back.label}`);
    bar.append(x);
  }
  if (items.length >= 3) bar.append(menu(items, before.map((_, n) => n), c));
  bar.append(current(last));
  nav.append(bar);
  return nav;
}
