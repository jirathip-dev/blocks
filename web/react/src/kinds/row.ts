import { type ChangeEvent, createElement, type MouseEvent, type TouchEvent, useContext, useEffect, useRef, useState } from "react";
import { type Act, haptic, hitRuns, type Label, type Round, type Row } from "../../../src/core/index.ts";
import { type Ctx, Cx } from "../act.ts";
import { kids } from "../block.ts";
import { unread } from "../../../src/core/stack.ts";
import { held } from "../../../src/held.ts";
import { act, avatars, badge as tagged, btn, chips, figure, out, press, sends, ticked, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";
import { menu } from "../menu.ts";
import { Across, Tiles } from "./list.ts";
import { Peek } from "../peek.ts";
import { meter, percent } from "./steps.ts";

function marked(l: Label, cx: Ctx) {
  return typeof l.text === "string" && l.hits?.length ? hitRuns(l.text, l.hits).map((r) => (r.hit ? h("b", "", null, r.text) : r.text)) : [ticked(l.text, cx)];
}

function round(d: Round, now: boolean, cx: Ctx) {
  const tap = now ? null : (d.tap ?? null);
  const url = urlOf(tap);
  const parts = [h("span", "rdn", null, d.name), h("span", "rdu", null, d.summary ?? ""), d.since ? h("span", "rdt", null, ticked({ since: d.since }, cx)) : null, tap ? h("span", "rc", null, "›") : null];
  const pressed = tap && { "data-action": sends(tap), ...press(() => cx.tap(tap)) };
  const l = url ? h("a", "rdl tap", out(url), ...parts) : h("div", tap ? "rdl tap" : "rdl", pressed || null, ...parts);
  const links = d.links ?? [];
  const lines = d.lane?.lines ?? [];
  const line = (t: string, i: number) => (d.state === "working" && i === lines.length - 1 ? h("div", "live", null, `▍ ${t}`) : h("div", "", null, t));
  const lane = d.lane ? [h("div", "rdh", null, [d.lane.name, d.lane.harness, d.lane.model, d.lane.host].filter(Boolean).join(" · ")), h("div", "rdo", null, ...lines.map(line))] : [];
  const link = links.map((k) => btn(k.label, "", urlOf(k.tap), sends(k.tap), { onClick: urlOf(k.tap) ? undefined : () => cx.tap(k.tap) }));
  const body = now && (d.lane || d.blocks?.length || links.length) ? h("div", "rdb", null, ...lane, ...kids(d.blocks), links.length ? h("div", "rdk", null, ...link) : null) : null;
  return h("li", `rd ${d.state}${now ? " now" : ""}`, null, h("i", "rdm", { "aria-label": d.state }), h("div", "rdx", null, l, body));
}

function trail(b: Row, cx: Ctx) {
  const more = menu("menu", "⋯", b.menu ?? [], "", { block: b.id, said: `More ${b.title ?? ""}`.trim() });
  const a = b.button;
  if (!a && !more) return null;
  const url = a ? urlOf(a.tap) : undefined;
  const go = (x: Act) => () => (x.tap ? (haptic(x.haptic), cx.tap(x.tap)) : void cx.act({ action: x.action ?? "", block: b.id, values: x.values ?? {}, confirm: x.confirm, haptic: x.haptic }));
  return h("span", "rb b-row__trail", { onClick: (e: MouseEvent) => e.stopPropagation() }, a ? act(a, a.tone === "bad" ? "bad" : "", cx, url, url ? undefined : go(a), "as-button-label") : null, more);
}

function tick(b: Row, cx: Ctx) {
  const t = b.tick;
  if (!t) return null;
  const live = t.action != null && !t.disabled;
  const change = (e: ChangeEvent<HTMLInputElement>) => void cx.act({ action: t.action ?? "", block: b.id, values: { ...t.values, checked: e.target.checked } });
  const box = h("input", "", { type: "checkbox", checked: !!t.checked, disabled: !live || undefined, "aria-label": b.title ?? "", "data-action": live ? (t.action ?? undefined) : undefined, onChange: live ? change : undefined, readOnly: !live || undefined });
  return h("label", "rtk b-row__tick", { onClick: (e: MouseEvent) => e.stopPropagation() }, box);
}

export function row({ b, hooks }: V<Row>) {
  const cx = useContext(Cx);
  const tile = useContext(Tiles).includes(b) ? " as-surface" : "";
  const [flip, setFlip] = useState(false);
  const x0 = useRef(0);
  const across = useContext(Across);
  const me = useRef<HTMLElement>(null);
  const [peeking, setPeeking] = useState(false);
  const peeks = !b.rounds?.length && (!!b.peek?.length || (across && !!b.menu?.length));
  useEffect(() => (peeks && me.current ? held(me.current, () => setPeeking(true)) : undefined), [peeks]);
  const lifted = peeking ? createElement(Peek, { key: "peek", b, from: () => me.current, done: () => setPeeking(false) }) : null;
  const toggle = () => setFlip((f) => !f);
  const cls = `row${b.style === "link" ? " link" : ""}${b.sticky ? " sticky" : ""}${b.indent ? " in" + Math.min(b.indent, 3) : ""}`;
  const rounds = b.rounds ?? [];
  const last = rounds[rounds.length - 1];
  const open = last !== undefined && (last.state === "needs") !== flip;
  const sub = b.subtitle == null || open ? null : typeof b.subtitle === "string" ? { text: b.subtitle } : b.subtitle;
  const badge = b.badge ? [" ", tagged("b-row__badge", b.badge, cx)] : [];
  const main = h("span", "rm", null, b.key == null ? null : h("span", "rk b-row__key", null, b.key), h("span", "rt b-row__title as-title-label", null, b.title ?? ""), ...badge, sub ? h("span", `rs b-row__subtitle ${sub.tone ?? ""}${sub.hits?.length ? " hit" : ""}`, null, ...marked(sub, cx)) : null, chips("span", "rcp b-row__badges", "b-row__chip", b.badges, cx), b.bar ? meter("span", "rpg", b.bar, { style: { "--v": percent(b.bar) } }, h("b", "", null)) : null);
  const parts = [tick(b, cx), b.figure?.avatars?.length ? avatars(b.figure, `${cx.screen}:${String(b.id)}`, cx.locale.lang === "th", " b-row__figure") : b.figure ? figure(b.figure, "b-row__figure") : null, main, b.value != null ? h("span", "rv b-row__value", null, ticked(b.value, cx)) : null, trail(b, cx)];
  const told = across && b.id ? unread(b, cx.locale.lang === "th") : "";
  const id = { "data-id": b.id ?? "", "aria-current": b.current ? "page" : undefined, "aria-description": told || undefined };
  if (last) {
    const r = h("div", `${cls} tap`, { ...id, "aria-expanded": String(open), ...press(toggle) }, ...parts, h("span", "rc", null, "›"));
    return h("div", `rr${open ? " open" : ""}`, hooks, r, open ? h("ol", "rds", null, ...rounds.map((d) => round(d, d === last, cx))) : null);
  }
  const url = urlOf(b.tap);
  const swipe = b.swipe ?? [];
  const tapped = !url && (b.tap != null || swipe.length > 0);
  const own = { ...id, ref: me, ...(tapped ? { "data-action": sends(b.tap), ...press(() => (b.tap ? cx.tap(b.tap) : toggle())) } : null) };
  const rc = url || tapped ? `${cls} tap` : cls;
  if (!swipe.length) return url ? h("a", `${rc}${tile}`, { ...hooks, ...own, ...out(url) }, ...parts, lifted) : h("div", `${rc}${tile}`, { ...hooks, ...own }, ...parts, lifted);
  const touch = { onTouchStart: (e: TouchEvent) => (x0.current = e.touches[0]?.clientX ?? x0.current), onTouchEnd: (e: TouchEvent) => x0.current - (e.changedTouches[0]?.clientX ?? x0.current) > 40 && !flip && toggle() };
  const go = (s: (typeof swipe)[number]) => () => void cx.act({ action: s.action ?? "", block: b.id, values: s.values ?? {}, confirm: s.confirm, haptic: s.haptic });
  const bar = h("div", "ra b-row__actions", { hidden: !flip }, ...swipe.map((s) => act(s, s.tone === "bad" ? "bad" : "", cx, undefined, go(s))));
  return h("div", `rw${tile}`, hooks, h("div", rc, { ...own, ...touch }, ...parts, lifted), bar);
}
