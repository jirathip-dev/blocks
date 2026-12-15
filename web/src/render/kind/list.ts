import { list as rules } from "../../core/kind/list.ts";
import type { Block, List, Row } from "../../gen/types.ts";
import { gestured, held } from "../../gesture.ts";
import { scrollFade } from "../../fade.ts";
import { kids, render } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { el, h } from "../dom.ts";
import { emptyNode } from "../chrome.ts";
import { paged } from "../more.ts";
import { peeks } from "../peek.ts";
import { drawn, unread } from "../../core/stack.ts";
import { value } from "../../core/text.ts";
import { windowing } from "../../virtual.ts";
import { windowed } from "../../core/windowed.ts";
import { feed } from "./row/feed.ts";
import { sources } from "./row/sources.ts";

const ids = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
const tile = (e: Node) => e instanceof HTMLElement && (e.classList.contains("row") || e.classList.contains("rw")) && e.classList.add("as-surface");

function faces(b: List, l: HTMLElement, at: (id: string) => HTMLElement | undefined, c: Ctx): void {
  const tiles = b.rows.filter((r): r is Block & Row => r.type === "row");
  const wide = Math.max(0, ...tiles.map((r) => drawn(r.figure)));
  if (wide > 1) l.style.setProperty("--faces", String(wide));
  const th = c.locale?.lang === "th";
  if (b.across) l.classList.add("across");
  if (b.across)
    for (const r of tiles) {
      const e = r.id ? at(r.id) : undefined;
      if (e && r.menu?.length && !r.peek?.length) peeks(e, r, c);
      if (!e || !unread(r, th)) continue;
      e.setAttribute("aria-description", unread(r, th));
      if ([...value(r.badge?.text ?? "")].length < 2) e.dataset["dot"] = "";
    }
}

function styled(b: List, c: Ctx): HTMLElement | null {
  if (!b.rows.some((r) => r.type === "row")) return null;
  if (b.style === "feed") return feed(b, b.density === "compact", c);
  return b.style === "sources" ? sources(b, c) : null;
}

function handle(b: List, r: Block, e: HTMLElement, l: HTMLElement, c: Ctx): void {
  const g = b.reorder;
  if (!g || !r.id || r.type !== "row" || !rules.word(b, r.id)) return;
  const at = (id: string) => Array.from(l.children).find((x): x is HTMLElement => x instanceof HTMLElement && x.dataset["id"] === id);
  const show = (order: string[] | null) => {
    const drawn = Array.from(l.children).filter((e): e is HTMLElement => e instanceof HTMLElement && !e.classList.contains("vpad"));
    const gap = drawn.length > 1 && drawn[0] && drawn[1] ? drawn[1].offsetTop - drawn[0].offsetTop - drawn[0].offsetHeight : 0;
    let y = drawn[0]?.offsetTop ?? 0;
    for (const e of (order ?? []).flatMap((id) => at(id) ?? [])) {
      e.style.transform = `translateY(${y - e.offsetTop}px)`;
      y += e.offsetHeight + gap;
    }
    if (!order) drawn.forEach((e) => (e.style.transform = ""));
  };
  const hd = Object.assign(el("button", "b-hd"), { type: "button", textContent: "≡" });
  hd.setAttribute("aria-label", `Move ${r.title}`);
  hd.dataset["act"] = g.action;
  e.append(hd);
  gestured(hd, c, { block: b, gesture: g, rules, grab: r.id, item: r.id, reach: (_, dy) => Math.round(dy / (e.offsetHeight || 1)), show });
}

function windowedList(b: List, l: HTMLElement, rows: Block[], c: Ctx): HTMLElement {
  l.dataset["virtual"] = "true";
  const keys = rows.map((r, i) => r.id ?? `#${i}`);
  const spacer = () => {
    const e = el("div", "vpad");
    e.setAttribute("aria-hidden", "true");
    return e;
  };
  const make = (i: number) => {
    const r = rows[i];
    const e = (r && render(r, c)) ?? el("div");
    tile(e);
    e.setAttribute("aria-posinset", String(i + 1));
    e.setAttribute("aria-setsize", String(rows.length));
    if (r) handle(b, r, e, l, c);
    return e;
  };
  windowing(l, { keys: () => keys, make, spacer, size: (e, px) => (e.style.blockSize = `${px}px`), guess: 56 });
  const page = typeof b.more === "object" ? b.more : null;
  const mo = paged(c, { id: String(b.id ?? ""), page, n: b.rows.length, root: l, held: () => false, wrap: (k, no) => h("div", no ? "lsm no" : "lsm", ...k) });
  if (mo) l.append(mo);
  return l;
}

function shell(b: List): HTMLElement {
  const l = el("div", b.style === "pairs" ? "list prs" : "list");
  if (b.style === "pairs") l.style.setProperty("--cols", String(Math.min(3, Math.max(1, b.columns ?? 2))));
  return l;
}

export function list(b: List, c: Ctx): HTMLElement {
  const own = styled(b, c);
  if (own) return own;
  const l = shell(b);
  const out = b.rows.map((r) => r.id && held(c, { block: b, rules, grab: r.id, item: r.id })).find(ids);
  if (!b.across && windowed(b.virtualize, b.rows.length)) {
    return windowedList(b, l, out ? out.flatMap((id) => b.rows.find((r) => r.id === id) ?? []) : b.rows, c);
  }
  const rows = kids(b.rows, c);
  const at = (id: string) => rows.find((e) => e.dataset["id"] === id);
  faces(b, l, at, c);
  if (!b.rows.length && b.empty) l.append(emptyNode(b.empty, c, b.id));
  l.append(...(out ? out.flatMap((id) => at(id) ?? []) : rows));
  rows.forEach(tile);
  new MutationObserver((done) => done.forEach((m) => m.addedNodes.forEach(tile))).observe(l, { childList: true });
  const page = typeof b.more === "object" ? b.more : null;
  const lifted = () => !!l.querySelector(".b-hd:is([data-phase=pressed],[data-phase=previewing],[data-phase=dragging])");
  const mo = paged(c, { id: String(b.id ?? ""), page, n: b.rows.length, root: l, held: lifted, wrap: (k, no) => h("div", no ? "lsm no" : "lsm", ...k) });
  if (mo) l.append(mo);
  if (b.across) scrollFade(l, "x");
  if (!b.reorder) return l;
  for (const r of b.rows) {
    const e = r.id ? at(r.id) : undefined;
    if (e) handle(b, r, e, l, c);
  }
  return l;
}
