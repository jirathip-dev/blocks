import { createElement, useContext, useEffect, useRef, useState } from "react";
import { type Nav, type NavCrumb, crumbStep, crumbTrail } from "../../../../src/core/index.ts";
import { type Ctx, Cx } from "../../act.ts";
import { out, sends, urlOf, type V } from "../../draw.ts";
import { type Attrs, h } from "../../h.ts";
import { svgIcon } from "../../icon.ts";

function level(i: NavCrumb, cls: string, cx: Ctx, more: Attrs = {}) {
  const tap = i.tap;
  const url = urlOf(tap);
  const kids = [svgIcon(i.icon, "cri"), h("span", "crt", null, i.label)];
  more = { title: i.label, ...more };
  if (!tap) return h("span", cls, more, ...kids);
  if (url) return h("a", cls, { ...more, ...out(url) }, ...kids);
  return h("button", cls, { type: "button", "data-action": sends(tap), ...more, onClick: () => cx.tap(tap) }, ...kids);
}

const current = (i: NavCrumb) => h("span", "crc", { "aria-current": "page", title: i.label }, h("span", "crt", null, i.label));

function Menu({ items, folded }: { items: NavCrumb[]; folded: number[] }) {
  const cx = useContext(Cx);
  const [open, setOpen] = useState(false);
  const d = useRef<HTMLDetailsElement>(null);
  const sum = useRef<HTMLElement>(null);
  const shut = () => {
    if (d.current) d.current.open = false;
    sum.current?.focus();
  };
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => e.target instanceof Node && d.current && !d.current.contains(e.target) && (d.current.open = false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const keyed = (e: { key: string; preventDefault: () => void }) => {
    const all = Array.from(d.current?.querySelectorAll<HTMLElement>(".cro") ?? []);
    const at = all.findIndex((x) => x === document.activeElement);
    const to = crumbStep(e.key, at, all.length);
    if (e.key === "Escape" && open) shut();
    else if (to >= 0 && open) all[to]?.focus();
    else return;
    e.preventDefault();
  };
  const picked = (e: { target: EventTarget }) => e.target instanceof Element && e.target.closest(".cro") && shut();
  const list = folded.flatMap((n) => (items[n] ? [level(items[n], "cro", cx, { key: n, role: "menuitem" })] : []));
  return h(
    "details",
    "crm",
    { ref: d, onToggle: () => setOpen(d.current?.open === true), onKeyDown: keyed },
    h("summary", "crk", { ref: sum, "aria-label": `${folded.length} more levels`, "aria-haspopup": "menu", "aria-expanded": String(open) }, "…"),
    h("div", "crd", { role: "menu", onClick: picked }, ...list),
  );
}

export function trail({ b, hooks }: V<Nav>) {
  const cx = useContext(Cx);
  const items = b.items ?? [];
  const last = items[items.length - 1];
  if (!last) return h("nav", "crb", hooks);
  const before = items.slice(0, -1);
  const trail = crumbTrail(b);
  const menu = (folded: number[]) => createElement(Menu, { items, folded });
  const slot = (n: number | null) => {
    if (n == null) return menu(trail.folded);
    const i = before[n];
    return i ? level(i, "crk", cx) : current(last);
  };
  const shown = trail.shown.map((n, k) => h("li", "", { key: k }, slot(n)));
  const back = [...before].reverse().find((i) => i.tap != null);
  return h(
    "nav",
    "crb",
    hooks,
    h("ol", "crl", null, ...shown),
    h("div", "crp", null, back ? level(back, "crk crx", cx, { "aria-label": `Back to ${back.label}` }) : null, items.length >= 3 ? menu(before.map((_, n) => n)) : null, current(last)),
  );
}
