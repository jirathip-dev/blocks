import { typing } from "../../core/field/match.ts";
import { faceName } from "../../core/kind/face.ts";
import { initial } from "../../core/kind/message.ts";
import { apple, pressed } from "../../core/keys.ts";
import { toneVar } from "../../core/text.ts";
import { type Blk, columns, navDrawer, phoneTabs, screenFollows, sideColumn } from "../../core/tree.ts";
import type { Act, Block, Figure, Nav, Screen, ScreenSearch, ScreenToggle } from "../../gen/types.ts";
import { fire, linkable, offable, sends, urlOf } from "../act.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { svgIcon } from "../icon.ts";
import { asDrawer, drawerOpener, menu } from "../menu.ts";
import { avatars } from "../stack.ts";
import { ticked } from "../text.ts";
import { call, corner, find, footer, pill } from "../chrome.ts";
import { openAt } from "../../opened.ts";
import { isPinning, scrollFade, scrollFollow } from "../../fade.ts";

const PULL = 36;
const IDLE = 240;
const widths = new Set(["narrow", "medium", "wide"]);

function navOpener(b: Screen): HTMLElement | null {
  const nav = (b.blocks ?? []).find((x): x is Block & Nav => navDrawer(x));
  return nav ? drawerOpener("sdo", `sd-${nav.id ?? "side"}`, nav.label, "\u2630") : null;
}

function face(f: Figure): HTMLElement {
  const a = f.avatar ?? "";
  if (/[/.]/.test(a) && linkable(a)) return Object.assign(el("img", "mav"), { src: a, alt: "" });
  const i = h("span", "mav ini", initial(a));
  i.dataset["face"] = faceName(null, a);
  return i;
}

function faces(b: Screen): HTMLElement[] {
  const fs = (b.header?.figures ?? []).slice(0, 3);
  if (!fs.length) return [];
  const box = h("span", fs.length > 1 ? "shf grp" : "shf", ...fs.map(face));
  box.setAttribute("aria-hidden", "true");
  return [box];
}

function buttons(b: Screen, c: Ctx, float: boolean): { back: HTMLElement[]; acts: HTMLElement[] } {
  const button = (a: Act, cls: string) => {
    const x = btn(a.label, cls, urlOf(a.tap), sends(a.tap, a.action));
    x.onclick = () => fire(a, x, c);
    return offable(x, a);
  };
  const iconic = (x: HTMLElement, a: Act) => {
    const svg = float ? svgIcon(a.icon) : null;
    if (svg) {
      x.replaceChildren(svg);
      x.setAttribute("aria-label", a.label);
    }
    return x;
  };
  const said = b.back?.startsWith("/") ? "Back" : (b.back ?? "");
  const prev: Act = float ? { label: said, action: "back", icon: "chevron-left" } : { label: `‹ ${said}`, action: "back" };
  const back = said ? [iconic(button(prev, "b-back"), prev)] : [];
  const acts = (b.actions ?? []).flatMap((a) =>
    a.menu ? menu(a.label, a.label, a.menu, "b-screen__actions", c, { kbd: a.kbd, pressed: a.pressed, icon: a.icon }) : [iconic(button(a, "b-screen__actions"), a)],
  );
  if (b.done) acts.push(Object.assign(button(b.done, "primary b-screen__done"), { disabled: b.done.off === true }));
  return { back, acts: float && acts.length ? [h("span", "sha", ...acts)] : acts };
}

function trail(b: Screen, c: Ctx): HTMLElement[] {
  const out = (b.trail ?? []).flatMap((t) => {
    const sl = h("span", "sbs", "/");
    sl.setAttribute("aria-hidden", "true");
    return [h("span", "sbc", t), sl];
  });
  if (b.figure?.avatars?.length) out.push(avatars(b.figure, `${c.screen}:${String(b.id)}`, c.locale?.lang === "th"));
  return out;
}

function toggle(t: ScreenToggle, c: Ctx): HTMLElement {
  const on = t.pressed === true;
  const a: Act = { label: on ? t.on : t.off, action: t.action, values: { on: !on } };
  const x = btn(a.label, `sbt ${t.tone ?? ""}`.trim(), undefined, a.action);
  x.setAttribute("aria-pressed", String(on));
  const tv = toneVar(t.tone);
  if (tv) x.style.setProperty("--t", tv);
  x.onclick = () => fire(a, x, c);
  return x;
}

function bar(b: Screen, c: Ctx): HTMLElement[] {
  const float = b.header?.look === "floating";
  const title = el("span", float ? "tw b-screen__title as-screen-label as-surface" : "tw b-screen__title as-screen-label");
  title.append(c.theme.word(`tab-${b.id}`, b.title ?? ""));
  const head = el("p", float ? "tabh float" : "tabh");
  const { back, acts } = buttons(b, c, float);
  const ham = navOpener(b);
  const mark = b.mark ? [h("span", "sbm", b.mark)] : [];
  const aside = b.aside ? [h("span", "sba", b.aside)] : [];
  const chip = b.toggle ? [toggle(b.toggle, c)] : [];
  const status = b.status
    ? [
        (() => {
          const dot = el("i", "sbd");
          const tv = toneVar(b.status.tone);
          if (tv) dot.style.setProperty("--tc", tv);
          return h("span", `sbl ${b.status.tone ?? ""}`.trim(), dot, ticked(b.status.text));
        })(),
      ]
    : [];
  head.append(...(ham ? [ham] : []), ...back, ...mark, ...trail(b, c), ...faces(b), title, ...aside, ...chip, ...acts, ...status, ...(b.search ? [opener()] : []));
  return b.bar !== false && (b.title || b.back || b.actions?.length || b.done || ham || b.search) ? [head] : [];
}

function opener(): HTMLElement {
  const o = Object.assign(el("button", "sfo"), { type: "button", title: "Search (⌘K / ⌘F)" });
  o.setAttribute("aria-label", "Search");
  const i = svgIcon("search");
  if (i) o.append(i);
  return o;
}

function finder(f: ScreenSearch, c: Ctx): { box: HTMLFormElement; open: (focus: boolean) => void; shut: () => void; empty: () => boolean } {
  const said = f.placeholder ?? "Search";
  const i = Object.assign(el("input"), { type: "search", name: "q", value: f.value ?? "", placeholder: said, autocomplete: "off" });
  i.setAttribute("aria-label", said);
  const clear = btn("Clear", "sbx");
  const cancel = btn("Cancel", "sfc");
  const box = h("form", "sfind", h("span", "sb", ...[svgIcon("search")].filter((x) => x !== null), i, clear), cancel);
  box.setAttribute("role", "search");
  const send = typing((q) => c.act({ action: f.action, values: { q } }), (on) => box.toggleAttribute("aria-busy", on));
  const shown = () => (clear.hidden = !i.value);
  const open = (focus: boolean) => {
    box.toggleAttribute("data-open", true);
    if (focus) i.focus();
  };
  const shut = () => {
    box.toggleAttribute("data-open", false);
    if (i.value) send.now((i.value = ""));
    shown();
  };
  i.addEventListener("input", () => (shown(), send.key(i.value)));
  i.addEventListener("keydown", (e) => e.key === "Escape" && (e.preventDefault(), shut()));
  box.addEventListener("submit", (e) => (e.preventDefault(), send.now(i.value)));
  clear.addEventListener("click", () => (send.now((i.value = "")), shown(), i.focus()));
  cancel.addEventListener("click", shut);
  shown();
  box.toggleAttribute("data-open", !!i.value);
  return { box, open, shut, empty: () => !i.value };
}

function found(f: ScreenSearch, c: Ctx): HTMLElement[] {
  const hits = kids(f.results, c);
  return hits.length ? hits : [h("p", "sfn", `No chats or messages match “${f.value ?? ""}”.`)];
}

function scrolled(s: HTMLElement, m: HTMLElement | null, on: (y: number) => void) {
  const go = (e: Event) => {
    if (!s.isConnected) return document.removeEventListener("scroll", go, true);
    if (m && e.target === m) {
      if (isPinning(m)) return;
      on(m.scrollTop);
    } else if (e.target === document) on(scrollY);
  };
  document.addEventListener("scroll", go, { capture: true, passive: true });
}

function settles(s: HTMLElement, m: HTMLElement | null) {
  let wait: ReturnType<typeof setTimeout> | undefined;
  scrolled(s, m, (y) => {
    clearTimeout(wait);
    if (y <= 8) return void s.classList.remove("moving");
    if (y > 16) s.classList.add("moving");
    wait = setTimeout(() => s.classList.remove("moving"), IDLE);
  });
}

function pulls(s: HTMLElement, m: HTMLElement | null, find: ReturnType<typeof finder>) {
  const top = () => (m?.scrollTop ?? 0) <= 0 && scrollY <= 0;
  let [from, pulled] = [0, 0];
  s.addEventListener("touchstart", (e) => (from = top() ? (e.touches[0]?.clientY ?? 0) : Infinity), { passive: true });
  s.addEventListener("touchmove", (e) => (e.touches[0]?.clientY ?? 0) - from >= PULL && find.open(false), { passive: true });
  s.addEventListener("wheel", (e) => {
    pulled = top() && e.deltaY < 0 ? pulled - e.deltaY : 0;
    if (pulled >= PULL) find.open(false);
  }, { passive: true });
  scrolled(s, m, (y) => y > find.box.offsetHeight && find.box.hasAttribute("data-open") && find.empty() && find.shut());
  const key = (e: KeyboardEvent) => {
    if (!s.isConnected) return document.removeEventListener("keydown", key);
    if (e.defaultPrevented || !["mod+f", "mod+k"].some((k) => pressed(k, e, apple()))) return;
    e.preventDefault();
    find.open(true);
  };
  document.addEventListener("keydown", key);
  s.querySelector(":scope > .tabh > .sfo")?.addEventListener("click", () => find.open(true));
}

function cols(b: Screen, [start, mains, end]: [Blk[], Blk[], Blk[]], c: Ctx, foot: HTMLElement | null): HTMLElement {
  const main = el("div", "scr-main");
  main.dataset["kids"] = "";
  main.append(...kids(mains, c));
  if (foot) main.append(foot);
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
  const tabs = phoneTabs(b, mains, end);
  box.append(...(tabs ? [tabRow(b, tabs, c)] : []), ...opens, ...left, main, ...right);
  return box;
}

function tabRow(b: Screen, labels: string[], c: Ctx): HTMLElement {
  const name = `scr-${String(b.id ?? "screen")}-tab`;
  const key = `tab:${c.screen}:${name}`;
  const kept = Number(c.store.get(key));
  const row = el("div", "scr-tabs");
  row.setAttribute("role", "radiogroup");
  row.setAttribute("aria-label", b.title || "Sections");
  row.append(
    ...labels.map((label, i) => {
      const r = Object.assign(el("input"), { type: "radio", name, value: String(i), checked: i === (kept > 0 && kept < labels.length ? kept : 0) });
      r.onchange = () => c.store.put(key, i ? String(i) : null);
      return h("label", "scr-tab", r, label);
    }),
  );
  return row;
}

function drawn(b: Screen, s: HTMLElement, c: Ctx, follow: boolean): HTMLElement | null {
  const head = bar(b, c);
  if (b.chrome?.corner) head.push(corner(b.chrome.corner, c));
  if (b.call) head.push(call(b.call, c));
  const barFoot = b.footer ? footer(b.footer, c) : null;
  const foot = b.chrome?.search ? [find(b.chrome.search, c)] : [];
  const hit = b.search?.value ? b.search : null;
  const split = hit ? null : columns(b);
  if (split) {
    const [rails, start, mains, end] = split;
    s.classList.add("split");
    s.append(...head, ...kids(rails, c), cols(b, [start, mains, end], c, barFoot), ...foot);
    return null;
  }
  if (b.pill) head.push(pill(b.pill, null));
  s.append(...head, ...(hit ? found(hit, c) : kids(b.blocks, c)), ...(barFoot ? [barFoot] : []), ...foot);
  if (!b.focus && b.header?.look !== "floating" && !follow) return null;
  const pinned = new Set<Element>(s.querySelector(":scope > .tkb") ? head : []);
  const m = el("div", "msgs");
  m.append(...Array.from(s.children).filter((e) => !pinned.has(e) && !e.matches(".row.sticky, .cmp, .tabh.float, .tkb, .scr-foot, .scr-find")));
  s.insertBefore(m, s.querySelector(":scope > .cmp, :scope > .scr-foot, :scope > .scr-find"));
  return m;
}

function jumpControl(s: HTMLElement, m: HTMLElement, at: string | null | undefined, was: HTMLElement | undefined): void {
  const dot = el("i", "scr-jump-dot");
  dot.setAttribute("aria-hidden", "true");
  const icon = svgIcon("arrow-down");
  const pillBtn = Object.assign(h("button", "scr-jump as-surface", ...(icon ? [icon] : []), h("span", "", "Jump to latest"), dot), { type: "button" });
  const wrap = h("div", "scr-jump-at", pillBtn);
  const prev = was?.querySelector<HTMLElement>("[data-following]");
  const ctrl = scrollFollow(s, m, {
    at,
    held: prev ? { top: prev.scrollTop, following: prev.dataset["following"] === "1" } : undefined,
    onChange: ({ show, unread }) => {
      pillBtn.toggleAttribute("data-unread", unread);
      pillBtn.setAttribute("aria-label", unread ? "Jump to latest, new messages" : "Jump to latest");
      if (show && !wrap.isConnected) m.after(wrap);
      else if (!show && wrap.isConnected) wrap.remove();
    },
  });
  pillBtn.onclick = () => ctrl.jump();
}

export function screen(b: Screen, c: Ctx): HTMLElement {
  const cx = b.locale ? { ...c, locale: b.locale } : c;
  const s = el("div", "scr");
  s.dataset["id"] = String(b.id);
  if (b.narrow) s.classList.add("narrow");
  if (b.width && widths.has(b.width)) s.dataset["width"] = b.width;
  const float = b.header?.look === "floating";
  const follow = b.follow ?? screenFollows(b);
  if (float) s.classList.add("float");
  if (follow) s.classList.add("follow");
  const seek = b.search ? finder(b.search, cx) : null;
  if (seek) s.append(seek.box);
  const m = drawn(b, s, cx, follow);
  if (seek && m) m.prepend(seek.box);
  const was = onPage(b);
  if (b.at && !was) openAt(s, b.at);
  if (m) scrollFade(m, "y");
  if (m && follow) jumpControl(s, m, b.at, was);
  if (float) settles(s, m);
  if (seek) pulls(s, m, seek);
  return s;
}

const onPage = (b: Screen) => Array.from(document.querySelectorAll<HTMLElement>(".scr")).find((x) => x.dataset["id"] === String(b.id));
