import { createElement, type ReactNode, useEffect, useState } from "react";
import { type Act, actionOf, haptic, type ScreenCall, type ScreenPill, type SearchField } from "../../src/core/index.ts";
import type { Ctx } from "./act.ts";
import { out, sends, urlOf } from "./draw.ts";
import { h } from "./h.ts";
import { svgIcon } from "./icon.ts";
import { field } from "./kinds/form.ts";
import { drawerShown } from "./menu.ts";

/// A button doing `a`: its line icon before its label, or the icon alone in a round glass circle named by the label when `round`; `inner` and `name` replace what it shows and its name.
export function pressed(a: Act, cls: string, cx: Ctx, round = false, inner?: ReactNode[], name?: string) {
  const k = actionOf(a);
  const url = urlOf(a.tap);
  const go = () => (a.tap ? (haptic(a.haptic), cx.tap(a.tap)) : void cx.act({ action: a.action ?? "", values: a.values, confirm: a.confirm, haptic: a.haptic, form: a.form }));
  const svg = svgIcon(a.icon);
  const kids = inner ?? (svg && round ? [svg] : [svg, h("span", "", null, a.label)]);
  const attrs = { "data-action": sends(a.tap, a.action), "data-act": k || undefined, "aria-label": name ?? (svg && round ? a.label : undefined) };
  if (url) return h("a", `btn ${cls}`, { ...attrs, ...out(url) }, ...kids);
  return h("button", cls, { ...attrs, type: "button", onClick: go, disabled: (k !== undefined && cx.v.acts.has(k)) || undefined }, ...kids);
}

/// The corner button floating at the screen's top end.
export const corner = (a: Act, cx: Ctx) => h("div", "scr-corner", null, pressed(a, "scr-rnd", cx, true));

/// The search pill pinned to the screen's bottom, the blocks scrolling under it with a fade.
export const find = (s: SearchField, cx: Ctx) => h("div", "scr-find", null, field({ ...s, type: "search" }, `draft:${cx.screen}:find:`, cx, { sent: {}, wait: () => {}, form: `${cx.screen}:find`, solo: true }));

/// The centred header pill: it shows and hides the end column `side`, or opens it as a sheet where that column has left the page.
export function pill(p: ScreenPill, side: string | null) {
  return createElement(Pill, { p, side });
}

function Pill({ p, side }: { p: ScreenPill; side: string | null }) {
  const [open, setOpen] = useState(p.open === true);
  useEffect(() => setOpen(p.open === true), [p.open]);
  const col = () => (side ? document.getElementById(side) : null);
  useEffect(() => {
    const c = col();
    if (!c) return;
    c.classList.toggle("shut", !open);
    const sync = () => (setOpen(drawerShown(c)), drawerShown(c) && c.focus());
    c.addEventListener("toggle", sync);
    return () => c.removeEventListener("toggle", sync);
  });
  const click = () => {
    const c = col();
    if (!c) return;
    if (getComputedStyle(c).position !== "static") return void c.togglePopover();
    setOpen(!open);
    if (!open) queueMicrotask(() => c.focus());
  };
  const avs = (p.avatars ?? []).filter(Boolean).map((a, i) => h("span", "scr-av", { key: i }, a));
  const attrs = { type: "button", "aria-label": p.title, "aria-expanded": String(open), "aria-controls": side ?? undefined, onClick: click };
  return h("div", "scr-pill-at", null, h("button", "scr-pill", attrs, ...avs, h("span", "as-button-label", null, p.title)));
}

const clock = (n: number) => [Math.floor(n / 60), n % 60].map((v) => String(v).padStart(2, "0")).join(":");

/// The voice call pill: avatar, waveform or steady dot, the counting time, and End; the pill and End act apart.
export function call(k: ScreenCall, cx: Ctx) {
  return createElement(Call, { k, cx });
}

function Call({ k, cx }: { k: ScreenCall; cx: Ctx }) {
  const [n, setN] = useState(k.since);
  useEffect(() => {
    setN(k.since);
    const t = setInterval(() => setN((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [k.since]);
  const wave = h("span", "scr-wave", { "aria-hidden": "true" }, h("i", "", null), h("i", "", null), h("i", "", null), h("i", "", null));
  const inner = [k.avatar ? h("span", "scr-av", null, k.avatar) : null, wave, h("i", "scr-dot", null), h("span", "scr-time", null, clock(n))];
  const tap = pressed(k.tap, "scr-ctap", cx, false, inner, `${k.title}, ${clock(n)}, ${k.tap.label}`);
  return h("div", "scr-call-at", null, h("div", "scr-call", null, tap, pressed(k.end, "scr-end", cx)));
}
