import { pageAt, pageCount, pageFilled, pageOf, pageRange, pageSize, pageWindow } from "../../core/kind/pagination.ts";
import type { Pagination } from "../../gen/types.ts";
import { acts, sends, urlOf } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { el, h, href } from "../dom.ts";

type At = { page: number; size: number; sized: boolean };

function send(b: Pagination, at: At, c: Ctx, x: HTMLElement | undefined, set: (to: At) => void) {
  const tap = b.tap;
  if (tap) return c.tap(pageFilled(tap, at.page, at.size));
  if (b.action) return void c.act({ action: b.action, block: b.id, values: { ...b.values, page: at.page, ...(at.sized ? { per_page: at.size } : {}) } }, x);
  set(at);
}

function to(b: Pagination, at: At, cls: string, label: string, text: string, c: Ctx, set: (to: At) => void): HTMLElement {
  const tap = b.tap ? pageFilled(b.tap, at.page, at.size) : null;
  const url = urlOf(tap);
  const x = url ? href(el("a", cls), url) : acts(Object.assign(el("button", cls), { type: "button" }), tap ? sends(tap) : b.action);
  x.setAttribute("aria-label", label);
  x.append(text);
  if (!url) x.onclick = () => send(b, at, c, x, set);
  return x;
}

function step(b: Pagination, at: At | null, label: string, text: string, c: Ctx, set: (to: At) => void): HTMLElement {
  if (at) return to(b, at, "pnb", label, text, c, set);
  const x = Object.assign(el("button", "pnb"), { type: "button", disabled: true });
  x.setAttribute("aria-label", label);
  x.append(text);
  return x;
}

function draw(nav: HTMLElement, b: Pagination, at: At, c: Ctx, set: (to: At) => void) {
  const p = { page: at.page, pages: b.pages ?? null, total: b.total ?? null, per_page: at.size };
  const [cur, n] = [pageAt(p), pageCount(p)];
  const go = (page: number): At => ({ ...at, page });
  const slots = pageWindow(cur, n).map((k) => {
    if (k == null) {
      const gap = h("li", "pnz", "…");
      gap.setAttribute("aria-hidden", "true");
      return gap;
    }
    if (k !== cur) return h("li", "", to(b, go(k), "pnp", `Page ${k}`, String(k), c, set));
    const x = h("span", "pnp", String(k));
    x.setAttribute("aria-current", "page");
    return h("li", "", x);
  });
  const kids: HTMLElement[] = [
    h("span", "pnr", pageRange(p)),
    h("div", "pnl", step(b, cur > 1 ? go(cur - 1) : null, "Previous page", "‹", c, set), h("ol", "pnn", ...slots), h("span", "pno", pageOf(p)), step(b, cur < n ? go(cur + 1) : null, "Next page", "›", c, set)),
  ];
  const sizes = b.sizes ?? [];
  if (sizes.length) {
    const pick = Object.assign(el("select"), { name: "per_page" });
    pick.append(...sizes.map((s) => new Option(String(s), String(s), false, s === at.size)));
    pick.onchange = () => send(b, { page: 1, size: Number(pick.value), sized: true }, c, pick, set);
    kids.push(h("label", "pns", h("span", "", "Per page"), pick));
  }
  nav.replaceChildren(...kids);
}

export function pagination(b: Pagination, c: Ctx): HTMLElement {
  const nav = el("nav", "pnv");
  const set = (at: At) => {
    const had = document.activeElement instanceof HTMLElement && nav.contains(document.activeElement) ? document.activeElement.getAttribute("aria-label") : null;
    draw(nav, b, at, c, set);
    if (b.name) nav.dispatchEvent(new CustomEvent("field", { bubbles: true, detail: { name: b.name, value: at.page } }));
    if (had == null) return;
    const same = Array.from(nav.querySelectorAll<HTMLElement>("[aria-label]")).filter((x) => !x.matches(":disabled"));
    (same.find((x) => x.getAttribute("aria-label") === had) ?? same.find((x) => x.classList.contains("pnb")))?.focus();
  };
  draw(nav, b, { page: b.page, size: pageSize(b), sized: b.per_page != null }, c, set);
  return nav;
}
