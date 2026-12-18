import { cloneElement, type ReactNode, type RefObject, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type Act, apple, type Block, columns, faceName, type Figure, haptic, initial, linkable, type Nav, navDrawer, phoneTabs, pressed, type Screen, screenFollows, type ScreenSearch, sideColumn, toneVar, typing } from "../../../src/core/index.ts";
import { Cx, type Ctx } from "../act.ts";
import { kids } from "../block.ts";
import { act, avatars, ticked, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";
import { svgIcon } from "../icon.ts";
import { asDrawer, drawerOpener, menu } from "../menu.ts";
import { call, corner, find, footer, pill } from "../chrome.ts";
import { openAt } from "../../../src/opened.ts";
import { isPinning, scrollFade, scrollFollow } from "../../../src/fade.ts";

const widths = new Set(["narrow", "medium", "wide"]);
const PULL = 36;
const IDLE = 240;

function face(f: Figure, i: number) {
  const a = f.avatar ?? "";
  return /[/.]/.test(a) && linkable(a) ? h("img", "mav", { key: i, src: a, alt: "" }) : h("span", "mav ini", { key: i, "data-face": faceName(null, a) }, initial(a));
}

function faces(b: Screen) {
  const fs = (b.header?.figures ?? []).slice(0, 3);
  return fs.length ? h("span", fs.length > 1 ? "shf grp" : "shf", { "aria-hidden": "true" }, ...fs.map(face)) : null;
}

type Find = { open: boolean; show: (focus: boolean) => void; shut: () => void; input: RefObject<HTMLInputElement | null> };
type Typed = { q: string; setQ: (q: string) => void; send: ReturnType<typeof typing> };

function finder(f: ScreenSearch, find: Find, { q, setQ, send }: Typed) {
  const said = f.placeholder ?? "Search";
  const shut = () => (q && send.now(""), setQ(""), find.shut());
  const input = h("input", "", {
    ref: find.input,
    type: "search",
    name: "q",
    value: q,
    placeholder: said,
    "aria-label": said,
    autoComplete: "off",
    onChange: (e: { target: HTMLInputElement }) => (setQ(e.target.value), send.key(e.target.value)),
    onKeyDown: (e: { key: string; preventDefault: () => void }) => e.key === "Escape" && (e.preventDefault(), shut()),
  });
  const clear = h("button", "sbx", { type: "button", hidden: !q, onClick: () => (send.now(""), setQ(""), find.input.current?.focus()) }, h("span", "as-button-label", null, "Clear"));
  const cancel = h("button", "sfc", { type: "button", onClick: shut }, h("span", "as-button-label", null, "Cancel"));
  const submit = (e: { preventDefault: () => void }) => (e.preventDefault(), send.now(q));
  return h("form", "sfind", { role: "search", "data-open": find.open || q ? "" : undefined, onSubmit: submit }, h("span", "sb", null, svgIcon("search"), input, clear), cancel);
}

function dismiss(s: HTMLElement, at: number, find: Find) {
  const box = s.querySelector<HTMLElement>(".sfind");
  if (box && at > box.offsetHeight && box.hasAttribute("data-open") && !find.input.current?.value) find.shut();
}

function useMoves(root: RefObject<HTMLDivElement | null>, b: Screen, find: Find, setMoving: (on: boolean) => void) {
  const float = b.header?.look === "floating";
  const searching = !!b.search;
  useEffect(() => {
    const s = root.current;
    if (!s || !(float || searching)) return;
    const m = s.querySelector<HTMLElement>(":scope > .msgs");
    const y = () => Math.max(m?.scrollTop ?? 0, scrollY);
    let wait: ReturnType<typeof setTimeout> | undefined;
    let [from, pulled] = [0, 0];
    const scroll = (e: Event) => {
      if (e.target !== m && e.target !== document) return;
      if (e.target === m && isPinning(m)) return;
      const at = y();
      if (searching) dismiss(s, at, find);
      if (!float) return;
      clearTimeout(wait);
      if (at <= 8) return setMoving(false);
      if (at > 16) setMoving(true);
      wait = setTimeout(() => setMoving(false), IDLE);
    };
    const touch = (e: TouchEvent) => (from = y() <= 0 ? (e.touches[0]?.clientY ?? 0) : Infinity);
    const drag = (e: TouchEvent) => searching && (e.touches[0]?.clientY ?? 0) - from >= PULL && find.show(false);
    const wheel = (e: WheelEvent) => {
      pulled = y() <= 0 && e.deltaY < 0 ? pulled - e.deltaY : 0;
      if (searching && pulled >= PULL) find.show(false);
    };
    const key = (e: KeyboardEvent) => {
      if (!searching || e.defaultPrevented || !["mod+f", "mod+k"].some((k) => pressed(k, e, apple()))) return;
      e.preventDefault();
      find.show(true);
    };
    document.addEventListener("scroll", scroll, { capture: true, passive: true });
    s.addEventListener("touchstart", touch, { passive: true });
    s.addEventListener("touchmove", drag, { passive: true });
    s.addEventListener("wheel", wheel, { passive: true });
    document.addEventListener("keydown", key);
    return () => {
      clearTimeout(wait);
      document.removeEventListener("scroll", scroll, true);
      s.removeEventListener("touchstart", touch);
      s.removeEventListener("touchmove", drag);
      s.removeEventListener("wheel", wheel);
      document.removeEventListener("keydown", key);
    };
  }, [root, float, searching, find, setMoving]);
}

const stays = (x: Block) => (x.type === "row" && x.sticky === true) || x.type === "composer";

function controls(b: Screen, cx: Ctx, float: boolean) {
  const go = (m: Act) => () => (m.tap ? (haptic(m.haptic), cx.tap(m.tap)) : void cx.act({ action: m.action ?? "", values: m.values, confirm: m.confirm, haptic: m.haptic, form: m.form }));
  const button = (a: Act, cls: string) => act(a, cls, cx, urlOf(a.tap), urlOf(a.tap) ? undefined : go(a));
  const iconic = (a: Act) => {
    const x = button(a, "b-screen__actions");
    const svg = float ? svgIcon(a.icon) : null;
    return svg ? cloneElement<Record<string, unknown>>(x, { "aria-label": a.label }, svg) : x;
  };
  const acts = (b.actions ?? []).map((a) => (a.menu ? menu(a.label, a.label, a.menu, "b-screen__actions", { kbd: a.kbd, pressed: a.pressed, icon: a.icon }) : iconic(a)));
  if (b.done) acts.push(cloneElement<Record<string, unknown>>(button(b.done, "primary b-screen__done"), { disabled: b.done.off === true }));
  const t = b.toggle;
  const tv = toneVar(t?.tone);
  const flip: Act | null = t ? { label: t.pressed === true ? t.on : t.off, action: t.action, values: { on: t.pressed !== true }, pressed: t.pressed === true } : null;
  const chip = t && flip ? cloneElement<Record<string, unknown>>(button(flip, `sbt ${t.tone ?? ""}`.trim()), tv ? { style: { "--t": tv } } : {}) : null;
  const said = b.back?.startsWith("/") ? "Back" : (b.back ?? "");
  const back = said ? button({ label: float ? said : `‹ ${said}`, action: "back" }, "b-back") : null;
  const chevron = float ? svgIcon("chevron-left") : null;
  return { chip, back: back && chevron ? cloneElement<Record<string, unknown>>(back, { "aria-label": said }, chevron) : back, acts: float && acts.length ? [h("span", "sha", null, ...acts)] : acts };
}

function words(b: Screen, cx: Ctx) {
  const mark = b.mark ? h("span", "sbm", null, b.mark) : null;
  const trail = (b.trail ?? []).flatMap((t) => [h("span", "sbc", null, t), h("span", "sbs", { "aria-hidden": "true" }, "/")]);
  const aside = b.aside ? h("span", "sba", null, b.aside) : null;
  const stv = toneVar(b.status?.tone);
  const status = b.status ? h("span", `sbl ${b.status.tone ?? ""}`.trim(), null, h("i", "sbd", stv ? { style: { "--tc": stv } } : null), ticked(b.status.text, cx)) : null;
  const stack = b.figure?.avatars?.length ? avatars(b.figure, `${cx.screen}:${String(b.id)}`, cx.locale.lang === "th") : null;
  return { mark, trail, stack, aside, status };
}

function top(b: Screen, cx: Ctx, find: Find) {
  const float = b.header?.look === "floating";
  const { chip, back, acts } = controls(b, cx, float);
  const { mark, trail, stack, aside, status } = words(b, cx);
  const title = h("span", float ? "tw b-screen__title as-screen-label as-surface" : "tw b-screen__title as-screen-label", null, b.title ?? "");
  const nav = (b.blocks ?? []).find((x): x is Block & Nav => navDrawer(x));
  const ham = nav ? drawerOpener("sdo", `sd-${nav.id ?? "side"}`, nav.label, "\u2630") : null;
  const opener = b.search ? h("button", "sfo", { type: "button", title: "Search (⌘K / ⌘F)", "aria-label": "Search", onClick: () => find.show(true) }, svgIcon("search")) : null;
  return b.bar !== false && (b.title || back || acts.length || nav || b.search) ? h("p", float ? "tabh float" : "tabh", null, ham, back, mark, ...trail, faces(b), stack, title, aside, chip, ...acts, status, opener) : null;
}

function useSearch(b: Screen, cx: Ctx, find: Find) {
  const val = b.search?.value ?? "";
  const [seen, setSeen] = useState(val);
  const [q, setQ] = useState(val);
  if (seen !== val) {
    setSeen(val);
    setQ(val);
  }
  const action = b.search?.action ?? "";
  const send = useMemo(() => typing((v) => cx.act({ action, values: { q: v } }), () => {}), [action, cx]);
  const box = b.search ? finder(b.search, find, { q, setQ, send }) : null;
  const hits = b.search?.value ? (b.search.results ?? []) : null;
  const none = hits && !hits.length ? h("p", "sfn", null, `No chats or messages match “${b.search?.value ?? ""}”.`) : null;
  return { box, hits, none };
}

function tabRow(b: Screen, labels: string[], cx: Ctx) {
  const name = `scr-${String(b.id ?? "screen")}-tab`;
  const key = `tab:${cx.screen}:${name}`;
  const kept = Number(cx.store.get(key));
  const at = kept > 0 && kept < labels.length ? kept : 0;
  const tab = (label: string, i: number) => h("label", "scr-tab", { key: i }, h("input", "", { type: "radio", name, value: String(i), defaultChecked: i === at, onChange: () => cx.store.put(key, i ? String(i) : null) }), label);
  return h("div", "scr-tabs", { role: "radiogroup", "aria-label": b.title || "Sections" }, ...labels.map(tab));
}

function split(b: Screen, split: NonNullable<ReturnType<typeof columns>>, cls: string, attrs: Record<string, unknown>, lead: ReactNode[], barFoot: ReactNode, foot: ReactNode, cx: Ctx) {
  const at = String(b.id ?? "screen");
  const cols = ([[split[1], true], [split[3], false]] as const).map(([bs, start]) => (bs.length ? { bs, k: sideColumn(bs, start, at, start ? undefined : b.pill) } : null));
  const open = cols.map((c) => (c?.k.drawer ? drawerOpener("scr-open", c.k.id, null, c.k.drawer) : null));
  const side = cols.map((c) => (c ? h("aside", c.k.cls, { "aria-label": c.k.label, tabIndex: b.pill && !c.k.cls.includes("start") ? -1 : undefined, ...asDrawer(c.k.drawer !== null, c.k.id) }, ...kids(c.bs)) : null));
  const lid = b.pill ? pill(b.pill, cols[1]?.k.id ?? null) : null;
  const tabs = phoneTabs(b, split[2], split[3]);
  return h("div", `${cls} split`, attrs, ...lead, ...kids(split[0]), h("div", "scr-cols", null, tabs ? tabRow(b, tabs, cx) : null, ...open, side[0], h("div", "scr-main", { "data-kids": "" }, lid, ...kids(split[2]), barFoot), side[1]), foot);
}

function useScroll(root: RefObject<HTMLDivElement | null>, follow: boolean, at: string | null | undefined, hasMsgs: boolean) {
  const [jump, setJump] = useState({ show: false, unread: false });
  const go = useRef<() => void>(() => {});
  useEffect(() => {
    const s = root.current;
    const m = s?.querySelector<HTMLElement>(":scope > .msgs");
    if (!s || !m || !hasMsgs) return setJump({ show: false, unread: false });
    const stopFade = scrollFade(m, "y");
    if (!follow) {
      setJump({ show: false, unread: false });
      return stopFade;
    }
    const ctrl = scrollFollow(s, m, { at, onChange: setJump });
    go.current = ctrl.jump;
    return () => {
      stopFade();
      ctrl.stop();
    };
  }, [root, follow, at, hasMsgs]);
  return { jump, onJump: () => go.current() };
}

export function screen({ b, hooks }: V<Screen>) {
  const cx = useContext(Cx);
  const root = useRef<HTMLDivElement>(null);
  const opens = b.at;
  useLayoutEffect(() => void (root.current && opens && openAt(root.current, opens)), []);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [moving, setMoving] = useState(false);
  const seek = useMemo<Find>(() => ({ open, input, show: (focus) => (setOpen(true), focus && queueMicrotask(() => input.current?.focus())), shut: () => setOpen(false) }), [open]);
  useMoves(root, b, seek, setMoving);
  const head = [top(b, cx, seek), b.chrome?.corner ? corner(b.chrome.corner, cx) : null, b.call ? call(b.call, cx) : null];
  const barFoot = b.footer ? footer(b.footer, cx) : null;
  const foot = b.chrome?.search ? find(b.chrome.search, cx) : null;
  const float = b.header?.look === "floating";
  const follow = b.follow ?? screenFollows(b);
  const search = useSearch(b, cx, seek);
  const hasMsgs = (!!search.hits || !columns(b)) && (!!b.focus || float || follow);
  const { jump, onJump } = useScroll(root, follow, b.at, hasMsgs);
  const attrs = { ...hooks, ref: root, "data-id": String(b.id), "data-width": b.width && widths.has(b.width) ? b.width : undefined };
  const cls = ["scr", b.narrow && "narrow", float && "float", follow && "follow", moving && "moving"].filter(Boolean).join(" ");
  return body(b, search, { cls, attrs, head, barFoot, foot, float, follow, jump, onJump, cx });
}

type Frame = { cls: string; attrs: Record<string, unknown>; head: ReactNode[]; barFoot: ReactNode; foot: ReactNode; float: boolean; follow: boolean; jump: { show: boolean; unread: boolean }; onJump: () => void; cx: Ctx };

function body(b: Screen, { box, hits, none }: ReturnType<typeof useSearch>, { cls, attrs, head, barFoot, foot, float, follow, jump, onJump, cx }: Frame) {
  const bs = hits ?? b.blocks ?? [];
  const cols = hits ? null : columns(b);
  if (cols) return split(b, cols, cls, attrs, [box, ...head], barFoot, foot, cx);
  const lead = b.pill ? pill(b.pill, null) : null;
  if (!b.focus && !float && !follow) return h("div", cls, attrs, box, ...head, lead, none, ...kids(bs), barFoot, foot);
  const kept = bs.filter(stays);
  const at = kept.findIndex((x) => x.type === "composer");
  const cut = at < 0 ? kept.length : at;
  const jumpPill = jump.show
    ? h("div", "scr-jump-at", null, h("button", "scr-jump as-surface", { type: "button", "data-unread": jump.unread ? "" : undefined, "aria-label": jump.unread ? "Jump to latest, new messages" : "Jump to latest", onClick: onJump }, svgIcon("arrow-down"), h("span", "", null, "Jump to latest"), h("i", "scr-jump-dot", { "aria-hidden": "true" })))
    : null;
  return h("div", cls, attrs, ...kids(kept.slice(0, cut)), ...(float ? head : []), h("div", "msgs", null, box, ...(float ? [] : head), lead, none, ...kids(bs.filter((x) => !stays(x)))), jumpPill, ...kids(kept.slice(cut)), barFoot, foot);
}
