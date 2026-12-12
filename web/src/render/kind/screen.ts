import { type Blk, columns, navDrawer, sideColumn } from "../../core/tree.ts";
import type { Act, Block, Nav, Screen } from "../../gen/types.ts";
import { haptic, offable, sends, urlOf } from "../act.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h, labelled } from "../dom.ts";
import { asDrawer, drawerOpener, menu } from "../menu.ts";
import { avatars } from "../stack.ts";
import { ticked } from "../text.ts";
import { call, corner, find, pill } from "../chrome.ts";
import { openAt } from "../../opened.ts";

const widths = new Set(["narrow", "medium", "wide"]);

function navOpener(b: Screen): HTMLElement | null {
  const nav = (b.blocks ?? []).find((x): x is Block & Nav => navDrawer(x));
  return nav ? drawerOpener("sdo", `sd-${nav.id ?? "side"}`, nav.label, "\u2630") : null;
}

function crumbs(b: Screen, c: Ctx): HTMLElement[] {
  const out = b.mark ? [h("span", "sbm", b.mark)] : [];
  for (const t of b.trail ?? []) {
    const sl = h("span", "sbs", "/");
    sl.setAttribute("aria-hidden", "true");
    out.push(h("span", "sbc", t), sl);
  }
  if (b.figure?.avatars?.length) out.push(avatars(b.figure, `${c.screen}:${String(b.id)}`, c.locale?.lang === "th"));
  return out;
}

function bar(b: Screen, c: Ctx): HTMLElement[] {
  const title = el("span", "tw b-screen__title as-screen-label");
  title.append(c.theme.word(`tab-${b.id}`, b.title ?? ""));
  const head = el("p", "tabh");
  const button = (a: Act, cls: string) => {
    const x = btn(a.label, cls, urlOf(a.tap), sends(a.tap, a.action));
    x.onclick = () => (a.tap ? (haptic(a.haptic), c.tap(a.tap)) : c.act({ action: a.action, values: a.values, confirm: a.confirm, haptic: a.haptic }, x));
    return offable(x, a);
  };
  const ham = navOpener(b);
  if (ham) head.append(ham);
  if (b.back) head.append(button({ label: `‹ ${b.back}`, action: "back" }, "b-back"));
  head.append(...crumbs(b, c));
  head.append(title);
  if (b.aside) head.append(h("span", "sba", b.aside));
  for (const a of b.actions ?? []) head.append(...(a.menu ? menu(a.label, a.label, a.menu, "b-screen__actions", c, { part: "as-button-label" }) : [labelled(button(a, "b-screen__actions"))]));
  if (b.status) head.append(h("span", `sbl ${b.status.tone ?? ""}`.trim(), el("i", "sbd"), ticked(b.status.text)));
  return b.bar !== false && (b.title || b.back || b.actions?.length || ham) ? [head] : [];
}

function cols(b: Screen, [start, mains, end]: [Blk[], Blk[], Blk[]], c: Ctx): HTMLElement {
  const main = el("div", "scr-main");
  main.dataset["kids"] = "";
  main.append(...kids(mains, c));
  const opens: HTMLElement[] = [];
  const side = (bs: Blk[], at: boolean): HTMLElement[] => {
    if (!bs.length) return [];
    const k = sideColumn(bs, at, String(b.id ?? "screen"), at ? undefined : b.pill);
    const col = el("aside", k.cls);
    col.setAttribute("aria-label", k.label);
    col.append(...kids(bs, c));
    if (k.drawer === null) return [col];
    if (k.drawer) opens.push(drawerOpener("scr-open", k.id, null, k.drawer));
    return [asDrawer(col, k.id)];
  };
  const box = el("div", "scr-cols");
  const [left, right] = [side(start, true), side(end, false)];
  if (b.pill) main.prepend(pill(b.pill, right[0] ?? null));
  box.append(...opens, ...left, main, ...right);
  return box;
}

export function screen(b: Screen, c: Ctx): HTMLElement {
  const s = el("div", "scr");
  s.dataset["id"] = String(b.id);
  if (b.narrow) s.classList.add("narrow");
  if (b.width && widths.has(b.width)) s.dataset["width"] = b.width;
  const head = bar(b, c);
  if (b.chrome?.corner) head.push(corner(b.chrome.corner, c));
  if (b.call) head.push(call(b.call, c));
  const foot = b.chrome?.search ? [find(b.chrome.search, c)] : [];
  const split = columns(b);
  if (split) {
    const [rails, start, mains, end] = split;
    s.classList.add("split");
    s.append(...head, ...kids(rails, c), cols(b, [start, mains, end], c), ...foot);
    return opened(s, b);
  }
  if (b.pill) head.push(pill(b.pill, null));
  s.append(...head, ...kids(b.blocks, c), ...foot);
  if (b.focus) {
    const pinned = new Set<Element>(s.querySelector(":scope > .tkb") ? head : []);
    const m = el("div", "msgs");
    m.append(...Array.from(s.children).filter((e) => !pinned.has(e) && !e.matches(".row.sticky, .cmp, .tkb")));
    s.insertBefore(m, s.querySelector(":scope > .cmp"));
  }
  return opened(s, b);
}

const drawn = (b: Screen) => Array.from(document.querySelectorAll<HTMLElement>(".scr")).some((x) => x.dataset["id"] === String(b.id));

function opened(s: HTMLElement, b: Screen): HTMLElement {
  if (b.at && !drawn(b)) openAt(s, b.at);
  return s;
}
