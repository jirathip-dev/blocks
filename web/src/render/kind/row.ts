import { hitRuns } from "../../core/text.ts";
import type { Figure, Label, Round, Row, Tap } from "../../gen/types.ts";
import { acts, haptic, offable, sends, toggle, urlOf } from "../act.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h, href, labelled } from "../dom.ts";
import { menu } from "../menu.ts";
import { chips, badge as tagged } from "../badge.ts";
import { ticked, tone } from "../text.ts";
import { peeks } from "../peek.ts";
import { avatars } from "../stack.ts";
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

function trail(b: Row, c: Ctx): HTMLElement[] {
  const a = b.button;
  const out = menu("menu", "⋯", b.menu ?? [], "", c, { block: b.id, said: `More ${b.title ?? ""}`.trim() });
  if (a) {
    const x = labelled(btn(a.label, a.tone === "bad" ? "bad" : "", urlOf(a.tap), sends(a.tap, a.action)));
    x.onclick = () => (a.tap ? (haptic(a.haptic), c.tap(a.tap)) : c.act({ action: a.action, block: b.id, values: a.values ?? {}, confirm: a.confirm, haptic: a.haptic }, x));
    out.unshift(offable(x, a));
  }
  if (!out.length) return [];
  const t = h("span", "rb b-row__trail", ...out);
  t.onclick = (e) => e.stopPropagation();
  return [t];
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

export function row(b: Row, c: Ctx): HTMLElement {
  const cls = `row${b.style === "link" ? " link" : ""}${b.sticky ? " sticky" : ""}${b.indent ? " in" + Math.min(b.indent, 3) : ""}`;
  const rounds = b.rounds ?? [];
  const open = rounds.length > 0 && (rounds[rounds.length - 1]?.state === "needs") !== c.open.has(String(b.id));
  const url = rounds.length ? undefined : urlOf(b.tap);
  const r: HTMLElement = url ? href(el("a", cls), url) : el("div", cls);
  r.dataset["id"] = b.id ?? "";
  if (!rounds.length && b.peek?.length) peeks(r, b, c);
  if (b.current) r.setAttribute("aria-current", "page");
  const sub = b.subtitle == null || open ? null : tone(b.subtitle);
  const badge = b.badge == null ? null : tone(b.badge);
  const fig = b.figure == null ? null : figure(b.figure, `${c.screen}:${String(b.id)}`, c);
  if (fig instanceof Element) fig.classList.add("b-row__figure");
  const main = h("span", "rm", ...(b.key == null ? [] : [h("span", "rk b-row__key", b.key)]), h("span", "rt b-row__title as-title-label", b.title ?? ""));
  if (badge) main.append(" ", tagged("b-row__badge", badge));
  if (sub) main.append(h("span", `rs b-row__subtitle ${sub.tone ?? ""}${sub.hits?.length ? " hit" : ""}`, ...marked(sub)));
  main.append(...chips("span", "rcp b-row__badges", "b-row__chip", b.badges, c));
  if (b.bar) {
    const x = meter("span", "rpg", b.bar, el("b"));
    x.setAttribute("style", `--v:${percent(b.bar)}`);
    main.append(x);
  }
  r.replaceChildren(...tick(b, c), ...(fig ? [fig] : []), main, ...(b.value != null ? [h("span", "rv b-row__value", ticked(b.value))] : []), ...trail(b, c));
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
  else if (b.tap || swipe.length) {
    r.classList.add("tap");
    r.tabIndex = 0;
    r.setAttribute("role", "button");
    acts(r, sends(b.tap));
    if (b.tap?.sheet) r.dataset["sheet"] = b.tap.sheet;
    r.onclick = () => (b.tap ? c.tap(b.tap) : toggle(r, b.id, c));
  }
  if (!swipe.length) return r;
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
