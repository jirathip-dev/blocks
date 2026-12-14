import type { Act, EmptyState, ScreenCall, ScreenFooter, ScreenPill, SearchField } from "../gen/types.ts";
import { iconTileNode } from "../theme.ts";
import { fire, offable, sends, urlOf } from "./act.ts";
import type { Ctx } from "./ctx.ts";
import { btn, el, h } from "./dom.ts";
import { svgIcon } from "./icon.ts";
import { field } from "./kind/form.ts";
import { drawerShown, menu } from "./menu.ts";

/// A button doing `a`: its line icon before its label, or the icon alone in a round glass circle named by the label when `round`.
export function pressed(a: Act, cls: string, c: Ctx, round = false): HTMLElement {
  const x = btn(a.label, cls, urlOf(a.tap), sends(a.tap, a.action));
  const svg = svgIcon(a.icon);
  if (svg && round) x.replaceChildren(svg);
  else if (svg) x.prepend(svg);
  if (svg && round) x.setAttribute("aria-label", a.label);
  x.onclick = () => fire(a, x, c);
  return offable(x, a);
}

/// The corner button floating at the screen's top end.
export const corner = (a: Act, c: Ctx): HTMLElement => h("div", "scr-corner", pressed(a, "scr-rnd", c, true));

/// The search pill pinned to the screen's bottom, the blocks scrolling under it with a fade.
export function find(s: SearchField, c: Ctx): HTMLElement {
  const d = field({ ...s, type: "search" }, `draft:${c.screen}:find:`, c);
  d.row.classList.add("solo");
  return h("div", "scr-find", d.row);
}

/// The sticky action bar at the bottom of the screen's main column: summary text on the start side and buttons (secondary, then primary) on the end side.
export function footer(f: ScreenFooter, c: Ctx): HTMLElement {
  const title = f.title || "";
  const sub = f.subtitle || "";
  const acts = f.actions ?? [];
  const one = (a: Act, primary: boolean) => {
    const cls = [primary && "primary", a.tone === "bad" && "bad"].filter(Boolean).join(" ");
    return a.menu ? menu(a.label, a.label, a.menu, cls, c, { kbd: a.kbd, pressed: a.pressed, icon: a.icon }) : [pressed(a, cls, c)];
  };
  const parts: HTMLElement[] = [];
  if (title || sub) parts.push(h("div", "scr-fs", ...(title ? [h("span", "scr-ft", title)] : []), ...(sub ? [h("span", "scr-fu", sub)] : [])));
  const buttons = [...acts.flatMap((a) => one(a, false)), ...(f.primary ? one(f.primary, true) : [])];
  if (buttons.length) parts.push(h("div", "scr-fa", ...buttons));
  const box = h("div", "scr-foot", ...parts);
  box.setAttribute("role", "region");
  box.setAttribute("aria-label", title || "Actions");
  return box;
}

/// The centred header pill: `side` is the end column it shows and hides, a sheet where that column has left the page.
export function pill(p: ScreenPill, side: HTMLElement | null): HTMLElement {
  const x = btn(p.title, "scr-pill");
  x.prepend(...(p.avatars ?? []).filter(Boolean).map((a) => h("span", "scr-av", a)));
  x.setAttribute("aria-label", p.title);
  const shown = () => (side ? (drawerShown(side) || !side.classList.contains("shut")) && side.isConnected && side.checkVisibility() : false);
  const mark = () => x.setAttribute("aria-expanded", String(shown()));
  x.setAttribute("aria-expanded", String(p.open === true));
  queueMicrotask(mark);
  if (side) {
    x.setAttribute("aria-controls", side.id);
    side.tabIndex = -1;
    side.addEventListener("toggle", () => (mark(), drawerShown(side) ? side.focus() : x.focus()));
  }
  x.onclick = () => {
    if (!side) return;
    if (getComputedStyle(side).position !== "static") return side.togglePopover();
    side.classList.toggle("shut");
    mark();
    if (shown()) side.focus();
  };
  return h("div", "scr-pill-at", x);
}

const clock = (n: number) => [Math.floor(n / 60), n % 60].map((v) => String(v).padStart(2, "0")).join(":");

/// The voice call pill: avatar, waveform or steady dot, the counting time, and End; the pill and End act apart.
export function call(k: ScreenCall, c: Ctx): HTMLElement {
  const time = h("span", "scr-time", clock(k.since));
  const wave = h("span", "scr-wave", el("i"), el("i"), el("i"), el("i"));
  wave.setAttribute("aria-hidden", "true");
  const tap = pressed(k.tap, "scr-ctap", c);
  const name = (n: number) => tap.setAttribute("aria-label", `${k.title}, ${clock(n)}, ${k.tap.label}`);
  tap.replaceChildren(...(k.avatar ? [h("span", "scr-av", k.avatar)] : []), wave, el("i", "scr-dot"), time);
  name(k.since);
  const box = h("div", "scr-call", tap, pressed(k.end, "scr-end", c));
  let n = k.since;
  const t = setInterval(() => {
    if (!box.isConnected) return clearInterval(t);
    n += 1;
    time.textContent = clock(n);
    name(n);
  }, 1000);
  return h("div", "scr-call-at", box);
}

/// Renders a plain or structured empty state for a list or table.
export function emptyNode(e: EmptyState, c: Ctx, blockId?: string | null): HTMLElement {
  if (typeof e === "string") return h("p", "empty", e);
  const box = h("div", "empty empty-rich");
  const ic = e.icon?.trim();
  if (ic) box.append(iconTileNode(ic, e.tone ?? null, false, " em-it"));
  if (e.title) box.append(h("p", "empty-t", e.title));
  if (e.detail) box.append(h("p", "empty-d", e.detail));
  if (e.action) {
    const a = e.action;
    let style = "primary";
    if (a.style === "plain") style = "";
    else if (a.style === "destructive") style = "destructive";
    const url = urlOf(a.tap);
    const b = btn(a.label, style, url, sends(a.tap, a.action));
    if (!url) b.onclick = () => fire(a, b, c, blockId);
    box.append(h("div", "empty-a", offable(b, a)));
  }
  return box;
}
