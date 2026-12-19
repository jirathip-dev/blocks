import { hitRuns, toneVar } from "../../core/text.ts";
import type { Act, Figure, Label, Round, Row, Tap } from "../../gen/types.ts";
import { acts, fire, offable, sends, toggle, urlOf } from "../act.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h, href } from "../dom.ts";
import { menu } from "../menu.ts";
import { chips, badge as tagged } from "../badge.ts";
import { ticked, tone } from "../text.ts";
import { peeks } from "../peek.ts";
import { avatars } from "../stack.ts";
import { svgIcon } from "../icon.ts";
import { words } from "../../gen/words.ts";
import { fold } from "../../fold.ts";
import { meter, percent } from "./steps.ts";

const press = (e: HTMLElement, go: () => void) => {
  e.tabIndex = 0;
  e.setAttribute("role", "button");
  e.onclick = go;
  e.onkeydown = (k) => k.key === "Enter" && go();
};

const figure = (f: Figure, key: string, c: Ctx) => (f.avatars?.length ? avatars(f, key, c.locale?.lang === "th") : c.theme.figure(f));
const marked = (l: Label): (Node | string)[] =>
  typeof l.text === "string" && l.hits?.length ? hitRuns(l.text, l.hits).map((r) => (r.hit ? h("b", "", r.text) : r.text)) : [ticked(l.text)];

function round(d: Round, now: boolean, c: Ctx): HTMLElement {
  const tap: Tap | null = now ? null : (d.tap ?? null);
  const url = urlOf(tap);
  const l: HTMLElement = url ? href(el("a", "rdl tap"), url) : el("div", tap ? "rdl tap" : "rdl");
  l.append(h("span", "rdn", d.name), h("span", "rdu", d.summary ?? ""));
  if (d.since) l.append(h("span", "rdt", ticked({ since: d.since })));
  if (tap) l.append(h("span", "rc", "›"));
  if (tap && !url) press(acts(l, sends(tap)), () => c.tap(tap));
  const m = el("i", "rdm");
  m.setAttribute("aria-label", d.state);
  const x = h("div", "rdx", l);
  const links = d.links ?? [];
  if (now && (d.lane || d.blocks?.length || links.length)) {
    const body = el("div", "rdb");
    if (d.lane) {
      const lines = d.lane.lines ?? [];
      const head = [d.lane.name, d.lane.harness, d.lane.model, d.lane.host].filter(Boolean).join(" · ");
      const live = (i: number) => d.state === "working" && i === lines.length - 1;
      body.append(h("div", "rdh", head), h("div", "rdo", ...lines.map((t, i) => (live(i) ? h("div", "live", `▍ ${t}`) : h("div", "", t)))));
    }
    body.append(...kids(d.blocks, c));
    if (links.length)
      body.append(
        h(
          "div",
          "rdk",
          ...links.map((k) => {
            const b = btn(k.label, "", urlOf(k.tap), sends(k.tap));
            if (!urlOf(k.tap)) b.onclick = () => c.tap(k.tap);
            return b;
          }),
        ),
      );
    x.append(body);
  }
  return h("li", `rd ${d.state}${now ? " now" : ""}`, m, x);
}

const word = /^[\w-]+$/;

export function pressable(a: Act, block: string | null | undefined, c: Ctx): HTMLElement {
  const bad = a.tone === "bad" ? "bad" : "";
  const glyph = a.icon && !word.test(a.icon) ? a.icon : undefined;
  const x = a.icon ? btn(glyph ?? a.label, `ia ${bad}`.trim(), urlOf(a.tap), sends(a.tap, a.action)) : btn(a.label, bad, urlOf(a.tap), sends(a.tap, a.action));
  const svg = svgIcon(a.icon);
  if (svg) x.replaceChildren(svg);
  if (a.icon) {
    x.title = a.label;
    x.setAttribute("aria-label", a.label);
  }
  x.onclick = () => fire(a, x, c, block);
  return offable(x, a);
}

function buttons(b: Row, c: Ctx): HTMLElement[] {
  if (!b.buttons?.length) return [];
  const joined = Boolean(b.buttons_joined) && b.buttons.length >= 2;
  const t = h("span", joined ? "rbs b-row__buttons b-btng" : "rbs b-row__buttons", ...b.buttons.map((a) => pressable(a, b.id, c)));
  if (joined) {
    t.setAttribute("role", "group");
    t.setAttribute("aria-label", b.title || "Actions");
  }
  t.onclick = (e) => e.stopPropagation();
  return [t];
}

function trail(b: Row, c: Ctx): HTMLElement[] {
  const a = b.button;
  const said = `More ${b.title ?? ""}`.trim();
  const own = b.menu ?? [];
  const all = b.buttons ?? [];
  const out = menu("menu", "⋯", own, all.length ? "rbm" : "", c, { block: b.id, said });
  if (all.length) out.push(...menu("fold", "⋯", [...all, ...own], "rbf", c, { block: b.id, said }));
  if (a) out.unshift(pressable({ ...a, icon: null }, b.id, c));
  if (!out.length) return [];
  const t = h("span", "rb b-row__trail", ...out);
  t.onclick = (e) => e.stopPropagation();
  return [t];
}

function dot(b: Row, c: Ctx): HTMLElement[] {
  if (!b.unread) return [];
  const d = el("i", "rud b-row__unread");
  d.setAttribute("role", "img");
  d.setAttribute("aria-label", words["dot"]?.[c.locale?.lang === "th" ? 1 : 0] ?? "");
  return [d];
}

function tick(b: Row, c: Ctx): HTMLElement[] {
  const t = b.tick;
  if (!t) return [];
  const live = t.action != null && !t.disabled;
  const i = Object.assign(el("input"), { type: "checkbox", checked: !!t.checked, disabled: !live });
  i.setAttribute("aria-label", b.title ?? "");
  if (live) {
    i.dataset["action"] = t.action ?? "";
    i.onchange = () =>
      void c.act({ action: t.action ?? "", block: b.id, values: { ...t.values, checked: i.checked } }, i).then((ok) => {
        if (!ok) i.checked = !i.checked;
      });
  }
  const l = h("label", "rtk b-row__tick", i);
  l.onclick = (e) => e.stopPropagation();
  return [l];
}

function changedDot(b: Row, c: Ctx): HTMLElement[] {
  if (!b.changed) return [];
  const d = el("span", "b-changed");
  const w = words["changed"]?.[c.locale?.lang === "th" ? 1 : 0] ?? "changed";
  d.setAttribute("role", "img");
  d.setAttribute("aria-label", w);
  d.title = w;
  return [d];
}

function rail(b: Row): HTMLElement[] {
  const l = b.rail;
  if (!l) return [];
  return [h("span", "rrl b-row__rail", h("span", "rrn", l.label), ...(l.sub ? [h("span", "rrs", l.sub)] : []))];
}

function paired(b: Row, cls: string, c: Ctx): HTMLElement {
  const r = el("div", `${cls} paired`);
  r.dataset["id"] = b.id ?? "";
  if (b.current) r.setAttribute("aria-current", "page");
  r.append(...rail(b), h("div", "rcs b-row__cells", ...kids(b.cells, c)));
  return r;
}

function withSwipe(r: HTMLElement, b: Row, c: Ctx): HTMLElement {
  const swipe = b.swipe ?? [];
  const w = el("div", "rw");
  w.append(r);
  const bar = el("div", "ra b-row__actions");
  bar.hidden = !c.open.has(`sw:${b.id}`);
  for (const s of swipe) {
    const x = btn(s.label, s.tone === "bad" ? "bad" : "", undefined, sends(s.tap, s.action));
    x.onclick = () => c.act({ action: s.action, block: b.id, values: s.values ?? {}, confirm: s.confirm, haptic: s.haptic }, x);
    bar.append(offable(x, s));
  }
  w.append(bar);
  let x0 = 0;
  r.addEventListener("touchstart", (e) => (x0 = e.touches[0]?.clientX ?? x0), { passive: true });
  r.addEventListener("touchend", (e) => x0 - (e.changedTouches[0]?.clientX ?? x0) > 40 && bar.hidden && toggle(r, b.id, c), { passive: true });
  return w;
}

export function row(b: Row, c: Ctx): HTMLElement {
  const cls = `row${b.style === "link" ? " link" : ""}${b.sticky ? " sticky" : ""}${b.indent ? " in" + Math.min(b.indent, 3) : ""}${b.muted ? " muted" : ""}`;
  if (b.cells?.length) return paired(b, cls, c);
  const rounds = b.rounds ?? [];
  const open = rounds.length > 0 && (rounds[rounds.length - 1]?.state === "needs") !== c.open.has(String(b.id));
  const tap = b.muted ? b.muted.tap : b.tap;
  const url = rounds.length ? undefined : urlOf(tap);
  const r: HTMLElement = url ? href(el("a", cls), url) : el("div", cls);
  r.dataset["id"] = b.id ?? "";
  if (!rounds.length && b.peek?.length) peeks(r, b, c);
  if (b.current) r.setAttribute("aria-current", "page");
  const sub = b.subtitle == null || open ? null : tone(b.subtitle);
  const badge = b.badge == null ? null : tone(b.badge);
  const fig = b.figure == null ? null : figure(b.figure, `${c.screen}:${String(b.id)}`, c);
  if (fig instanceof Element) fig.classList.add("b-row__figure");
  const main = h("span", "rm", ...(b.key == null ? [] : [h("span", "rk b-row__key", b.key)]), h("span", "rt b-row__title as-title-label", b.title ?? "", ...changedDot(b, c)));
  if (badge) main.append(" ", tagged("b-row__badge", badge));
  if (sub) {
    const sv = toneVar(sub.tone);
    const e = h("span", `rs b-row__subtitle ${sub.tone ?? ""}${sv ? " toned" : ""}${sub.hits?.length ? " hit" : ""}`, ...marked(sub));
    if (sv) e.style.setProperty("--tc", sv);
    main.append(e);
  }
  if (!open)
    for (const m of (b.meta ?? []).map(tone)) {
      const mv = toneVar(m.tone);
      const e = h("span", `rs b-row__meta ${m.tone ?? ""}${mv ? " toned" : ""}`, ticked(m.text));
      if (mv) e.style.setProperty("--tc", mv);
      main.append(e);
    }
  main.append(...chips("span", "rcp b-row__badges", "b-row__chip", b.badges, c));
  if (b.bar) {
    const v = percent(b.bar);
    const x = meter("span", "rpg", b.bar, el("b"));
    const bv = v !== 0 ? toneVar(b.bar.tone) : undefined;
    x.setAttribute("style", bv ? `--v:${v};--tk:${bv}` : `--v:${v}`);
    main.append(x);
  }
  r.replaceChildren(...rail(b), ...tick(b, c), ...(fig ? [fig] : []), main, ...(b.value != null ? [h("span", "rv b-row__value", ticked(b.value))] : []), ...buttons(b, c), ...trail(b, c), ...dot(b, c));
  if (b.buttons?.length && typeof ResizeObserver === "function") new ResizeObserver(() => fold(r)).observe(r);
  if (rounds.length) {
    r.classList.add("tap");
    r.setAttribute("aria-expanded", String(open));
    r.append(h("span", "rc", "›"));
    press(r, () => toggle(r, b.id, c, true));
    const w = h("div", `rr${open ? " open" : ""}`, r);
    if (open) w.append(h("ol", "rds", ...rounds.map((d, i) => round(d, i === rounds.length - 1, c))));
    return w;
  }
  const swipe = b.swipe ?? [];
  if (url) r.classList.add("tap");
  else if (tap || swipe.length) tapped(r, b, tap, c);
  return swipe.length ? withSwipe(r, b, c) : r;
}

function tapped(r: HTMLElement, b: Row, tap: Tap | null | undefined, c: Ctx) {
  r.classList.add("tap");
  r.tabIndex = 0;
  r.setAttribute("role", "button");
  acts(r, sends(tap));
  if (tap?.sheet) r.dataset["sheet"] = tap.sheet;
  r.onclick = () => (tap ? c.tap(tap) : toggle(r, b.id, c));
}
