import { toneVar } from "../../core/text.ts";
import type { Card } from "../../gen/types.ts";
import { acts, sends, toggle, urlOf } from "../act.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h, href } from "../dom.ts";
import { menu } from "../menu.ts";
import { badge, chips } from "../badge.ts";
import { ticked, tone } from "../text.ts";

function cardFold(b: Card, k: HTMLElement, c: Ctx, shut: boolean): HTMLElement {
  const fold = b.fold;
  const line = el("div", "fold");
  line.tabIndex = 0;
  line.setAttribute("role", "button");
  line.setAttribute("aria-expanded", String(!shut));
  line.append(h("span", "fl", fold?.line ?? ""));
  line.onclick = (e) => {
    if (!(e.target instanceof Element && e.target.closest("button"))) toggle(k, b.id, c, true);
  };
  const main = fold?.main;
  if (main && shut) {
    const m = btn(main.label, "main", undefined, main.action);
    m.onclick = () => c.act({ action: main.action, block: main.block, values: { ...main.values, choice: main.value } }, m);
    line.append(m);
  }
  return line;
}

function cardOpen(b: Card, tap: NonNullable<Card["tap"]>, title: HTMLElement, k: HTMLElement, c: Ctx): HTMLElement {
  const url = urlOf(tap);
  const target = url ? href(el("a", "card-open"), url) : acts(el("button", "card-open"), sends(tap));
  if (!url) {
    target.setAttribute("type", "button");
    target.onclick = () => c.tap(tap);
  }
  if (tap.sheet) target.dataset["sheet"] = tap.sheet;
  target.setAttribute("aria-label", b.title || b.id || "Open");
  target.append(title);
  k.classList.add("tap");
  k.onclick = (e) => {
    if (!(e.target instanceof Element) || e.target.closest("a,button,input,select,textarea,summary,[role=button],[role=link],[contenteditable],.tap:not(.card),.card .card")) return;
    if (!window.getSelection()?.toString()) target.click();
  };
  return target;
}

export function card(b: Card, c: Ctx): HTMLElement {
  const cv = toneVar(b.tone);
  const k = el("div", `card as-surface ${b.tone ?? ""}${cv ? " toned" : ""} k-${b.kind ?? ""}`);
  if (cv) k.style.setProperty("--cd-t", cv);
  k.dataset["id"] = b.id ?? "";
  const fold = b.fold ?? null;
  const shut = Boolean(fold && !c.open.has(String(b.id)));
  if (fold) {
    k.append(cardFold(b, k, c, shut));
    if (shut) return k;
  }
  const avatars = (b.avatars ?? []).filter(Boolean);
  const badges = b.badges ?? [];
  const head = el("div", "ch");
  if (b.dot) {
    const dot = el("i", `b-card__dot ${b.dot}`);
    const dv = toneVar(b.dot);
    if (dv) dot.style.setProperty("--tc", dv);
    dot.setAttribute("aria-hidden", "true");
    head.append(dot);
  }
  const title = h("b", "b-card__title as-title-label", b.title ?? "");
  const tap = b.tap;
  head.append(tap ? cardOpen(b, tap, title, k, c) : title);
  if (b.badge) head.append(" ", badge("b-card__badge", b.badge));
  if (b.meta) head.append(" ", h("span", "m", ticked(b.meta)));
  if (avatars.length) {
    const row = el("div", "b-card__avatars");
    for (const a of avatars) row.append(h("span", "b-card__avatar", a));
    head.append(row);
  }
  const buttons = b.buttons ?? [];
  const headButtons = b.buttons_at === "header" && buttons.length > 0;
  const joined = Boolean(b.buttons_joined) && buttons.length >= 2;
  const bar = buttons.length ? el("div", joined ? "bar b-card__actions b-btng" : "bar b-card__actions") : null;
  if (bar && joined) {
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", b.title || "Actions");
  }
  if (bar) bar.append(...kids(buttons, c, !joined));
  if (headButtons && bar) head.append(bar);
  const more = menu("menu", "⋯", b.menu ?? [], "", c, { block: b.id, said: `More ${b.title ?? ""}`.trim() });
  head.append(...more);
  if (tap || b.title || b.badge || b.dot || avatars.length || headButtons || more.length) k.append(head);
  k.append(...chips("div", "b-card__badges", "b-card__badge", badges, c));
  if (b.subtitle) {
    const s = tone(b.subtitle);
    const p = h("p", `m b-card__subtitle ${s.tone ?? ""}`.trimEnd(), ticked(s.text));
    const sv = toneVar(s.tone);
    if (sv) p.style.setProperty("--tc", sv);
    k.append(p);
  }
  const headed = Boolean(b.title || b.badge || b.dot || avatars.length || headButtons || badges.length || b.subtitle);
  if (b.divider && headed && b.blocks?.length) k.append(el("hr", "b-card__divider"));
  k.append(...kids(b.blocks, c));
  if (!headButtons && bar) k.append(bar);
  return k;
}
