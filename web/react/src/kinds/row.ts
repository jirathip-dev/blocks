import { type ChangeEvent, createElement, Fragment, type MouseEvent, type TouchEvent, useContext, useEffect, useRef, useState } from "react";
import { type Act, actionOf, haptic, hitRuns, kbdAriaShortcuts, type Label, type Round, type Row, toneVar, value as badgeValue } from "../../../src/core/index.ts";
import { words } from "../../../src/gen/words.ts";
import { svgIcon } from "../icon.ts";
import { type Ctx, Cx } from "../act.ts";
import { kids } from "../block.ts";
import { unread } from "../../../src/core/stack.ts";
import { held } from "../../../src/held.ts";
import { fold } from "../../../src/fold.ts";
import { act, avatars, badge as tagged, btn, chips, figure, out, press, sends, ticked, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";
import { menu } from "../menu.ts";
import { Across, Tiles } from "./list.ts";
import { Peek } from "../peek.ts";
import { meter, percent } from "./steps.ts";
import { word as fieldWord } from "../fields/_view.ts";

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

const word = /^[\w-]+$/;

const go = (x: Act, block: string | null | undefined, cx: Ctx) => () => (x.tap ? (haptic(x.haptic), cx.tap(x.tap)) : void cx.act({ action: x.action ?? "", block, values: x.values ?? {}, confirm: x.confirm, haptic: x.haptic, form: x.form }));

export function pressable(a: Act, i: number, block: string | null | undefined, cx: Ctx, more = "") {
  const url = urlOf(a.tap);
  const bad = [a.tone === "bad" ? "bad" : "", more].filter(Boolean).join(" ");
  if (!a.icon) return createElement(Fragment, { key: i }, act(a, bad, cx, url, url ? undefined : go(a, block, cx)));
  const k = actionOf(a);
  const face = svgIcon(a.icon) ?? h("span", "as-button-label", null, word.test(a.icon) ? a.label : a.icon);
  const own = {
    key: i,
    "aria-label": a.label,
    "aria-pressed": a.pressed != null ? String(a.pressed) : undefined,
    "aria-keyshortcuts": a.kbd?.length ? kbdAriaShortcuts(a.kbd) : undefined,
    title: a.label,
    "data-action": sends(a.tap, a.action),
    "data-act": k || undefined,
  };
  const cls = `ia ${bad}`.trim();
  if (url) return h("a", `btn ${cls}`, { ...own, ...out(url) }, face);
  return h("button", cls, { ...own, type: "button", disabled: (k !== undefined && cx.v.acts.has(k)) || undefined, onClick: go(a, block, cx) }, face);
}

function buttons(b: Row, cx: Ctx) {
  if (!b.buttons?.length) return null;
  const joined = Boolean(b.buttons_joined) && b.buttons.length >= 2;
  return h(
    "span",
    joined ? "rbs b-row__buttons b-btng" : "rbs b-row__buttons",
    { ...(joined ? { role: "group", "aria-label": b.title || "Actions" } : null), onClick: (e: MouseEvent) => e.stopPropagation() },
    ...b.buttons.map((a, i) => pressable(a, i, b.id, cx)),
  );
}

function trail(b: Row, cx: Ctx) {
  const on = { block: b.id, said: `More ${b.title ?? ""}`.trim() };
  const own = b.menu ?? [];
  const all = b.buttons ?? [];
  const more = menu("menu", "⋯", own, all.length ? "rbm" : "", on);
  const folded = all.length ? menu("fold", "⋯", [...all, ...own], "rbf", on) : null;
  const a = b.button;
  if (!a && !more && !folded) return null;
  const url = a ? urlOf(a.tap) : undefined;
  return h("span", "rb b-row__trail", { onClick: (e: MouseEvent) => e.stopPropagation() }, a ? act(a, a.tone === "bad" ? "bad" : "", cx, url, url ? undefined : go(a, b.id, cx)) : null, more, folded);
}

const dot = (b: Row, cx: Ctx) => (b.unread ? h("i", "rud b-row__unread", { role: "img", "aria-label": words["dot"]?.[cx.locale.lang === "th" ? 1 : 0] ?? "" }) : null);

function useFold(me: { current: HTMLElement | null }, on: boolean) {
  useEffect(() => {
    const r = me.current;
    if (!on || !r || typeof ResizeObserver !== "function") return;
    const o = new ResizeObserver(() => fold(r));
    o.observe(r);
    return () => o.disconnect();
  }, [me, on]);
}

function tick(b: Row, cx: Ctx) {
  const t = b.tick;
  if (!t) return null;
  const live = t.action != null && !t.disabled;
  const change = (e: ChangeEvent<HTMLInputElement>) => void cx.act({ action: t.action ?? "", block: b.id, values: { ...t.values, checked: e.target.checked } });
  const box = h("input", "", { type: "checkbox", checked: !!t.checked, disabled: !live || undefined, "aria-label": b.title ?? "", "data-action": live ? (t.action ?? undefined) : undefined, onChange: live ? change : undefined, readOnly: !live || undefined });
  return h("label", "rtk b-row__tick", { onClick: (e: MouseEvent) => e.stopPropagation() }, box);
}

const rail = (b: Row) => (b.rail ? h("span", "rrl b-row__rail", null, h("span", "rrn", null, b.rail.label), b.rail.sub ? h("span", "rrs", null, b.rail.sub) : null) : null);

export function row({ b, hooks }: V<Row>) {
  const cx = useContext(Cx);
  const tile = useContext(Tiles).includes(b) ? " as-surface" : "";
  const [flip, setFlip] = useState(false);
  const x0 = useRef(0);
  const across = useContext(Across);
  const me = useRef<HTMLElement>(null);
  const [peeking, setPeeking] = useState(false);
  const peeks = !b.rounds?.length && !b.cells?.length && (!!b.peek?.length || (across && !!b.menu?.length));
  useEffect(() => (peeks && me.current ? held(me.current, () => setPeeking(true)) : undefined), [peeks]);
  useFold(me, !!b.buttons?.length);
  const lifted = peeking ? createElement(Peek, { key: "peek", b, from: () => me.current, done: () => setPeeking(false) }) : null;
  const toggle = () => setFlip((f) => !f);
  const cls = `row${b.style === "link" ? " link" : ""}${b.sticky ? " sticky" : ""}${b.indent ? " in" + Math.min(b.indent, 3) : ""}${b.muted ? " muted" : ""}`;
  const rounds = b.rounds ?? [];
  const last = rounds[rounds.length - 1];
  const open = last !== undefined && (last.state === "needs") !== flip;
  const sub = b.subtitle == null || open ? null : typeof b.subtitle === "string" ? { text: b.subtitle } : b.subtitle;
  const stv = toneVar(sub?.tone);
  const badge = b.badge ? [" ", tagged("b-row__badge", b.badge, cx)] : [];
  const changed = fieldWord(cx, "changed");
  const changedDot = b.changed ? h("span", "b-changed", { role: "img", "aria-label": changed, title: changed }) : null;
  const barStyle = b.bar ? (() => {
    const v = percent(b.bar);
    const btv = v !== 0 ? toneVar(b.bar.tone) : undefined;
    return { "--v": v, ...(btv ? { "--tk": btv } : undefined) };
  })() : undefined;
  const main = h("span", "rm", null, b.key == null ? null : h("span", "rk b-row__key", null, b.key), h("span", "rt b-row__title as-title-label", null, b.title ?? "", changedDot), ...badge, sub ? h("span", `rs b-row__subtitle ${sub.tone ?? ""}${stv ? " toned" : ""}${sub.hits?.length ? " hit" : ""}`, stv ? { style: { "--tc": stv } } : null, ...marked(sub, cx)) : null, ...(open ? [] : (b.meta ?? []).map((m) => (typeof m === "string" ? { text: m } : m)).map((m, i) => {
    const mtv = toneVar(m.tone);
    return h("span", `rs b-row__meta ${m.tone ?? ""}${mtv ? " toned" : ""}`, { key: `m${i}`, style: mtv ? { "--tc": mtv } : undefined }, ticked(m.text, cx));
  })), chips("span", "rcp b-row__badges", "b-row__chip", b.badges, cx), b.bar ? meter("span", "rpg", b.bar, { style: barStyle }, h("b", "", null)) : null);
  const parts = [rail(b), tick(b, cx), b.figure?.avatars?.length ? avatars(b.figure, `${cx.screen}:${String(b.id)}`, cx.locale.lang === "th", " b-row__figure") : b.figure ? figure(b.figure, "b-row__figure") : null, main, b.value != null ? h("span", "rv b-row__value", null, ticked(b.value, cx)) : null, buttons(b, cx), trail(b, cx), dot(b, cx)];
  const told = across && b.id ? unread(b, cx.locale.lang === "th") : "";
  const id = { "data-id": b.id ?? "", "aria-current": b.current ? "page" : undefined, "aria-description": told || undefined, "data-dot": told && [...badgeValue(b.badge?.text ?? "")].length < 2 ? "" : undefined };
  if (b.cells?.length) {
    return h("div", `${cls} paired${tile}`, { ...hooks, ...id }, rail(b), h("div", "rcs b-row__cells", null, ...kids(b.cells)));
  }
  if (last) {
    const r = h("div", `${cls} tap`, { ...id, ref: me, "aria-expanded": String(open), ...press(toggle) }, ...parts, h("span", "rc", null, "›"));
    return h("div", `rr${open ? " open" : ""}`, hooks, r, open ? h("ol", "rds", null, ...rounds.map((d) => round(d, d === last, cx))) : null);
  }
  const tap = b.muted ? b.muted.tap : b.tap;
  const url = urlOf(tap);
  const swipe = b.swipe ?? [];
  const tapped = !url && (tap != null || swipe.length > 0);
  const own = { ...id, ref: me, ...(tapped ? { "data-action": sends(tap), ...press(() => (tap ? cx.tap(tap) : toggle())) } : null) };
  const rc = url || tapped ? `${cls} tap` : cls;
  if (!swipe.length) return url ? h("a", `${rc}${tile}`, { ...hooks, ...own, ...out(url) }, ...parts, lifted) : h("div", `${rc}${tile}`, { ...hooks, ...own }, ...parts, lifted);
  const touch = { onTouchStart: (e: TouchEvent) => (x0.current = e.touches[0]?.clientX ?? x0.current), onTouchEnd: (e: TouchEvent) => x0.current - (e.changedTouches[0]?.clientX ?? x0.current) > 40 && !flip && toggle() };
  const go = (s: (typeof swipe)[number]) => () => void cx.act({ action: s.action ?? "", block: b.id, values: s.values ?? {}, confirm: s.confirm, haptic: s.haptic });
  const bar = h("div", "ra b-row__actions", { hidden: !flip }, ...swipe.map((s) => act(s, s.tone === "bad" ? "bad" : "", cx, undefined, go(s))));
  return h("div", `rw${tile}`, hooks, h("div", rc, { ...own, ...touch }, ...parts, lifted), bar);
}
