import { hooks, roles } from "../gen/hooks.ts";
import type { Fallback, Kind } from "../gen/types.ts";
import { type Blk, blks, isBlk, named } from "../core/tree.ts";
import { type Of, R } from "../gen/kinds.ts";
import type { Ctx } from "./ctx.ts";
import { el, h } from "./dom.ts";
import { companion } from "./menu.ts";
import { row } from "./kind/row.ts";
import { buttonGroup } from "../core/kind/button.ts";

const isFallback = (v: unknown): v is Fallback => isBlk(v);

export function fallback(b: Blk, c: Ctx): HTMLElement {
  const box = el("div");
  box.dataset["fallback"] = "";
  const f = b["fallback"] ?? { title: b["type"] };
  if (isFallback(f) && f.title != null) box.append(row({ title: f.title, subtitle: f.subtitle ?? null, tap: f.tap ?? null }, c));
  box.append(...kids(b["blocks"], c));
  return box;
}

const core = (b: Blk): b is Of<Kind> => Object.prototype.hasOwnProperty.call(hooks, String(b["type"]));
const view = <K extends Kind>(t: K, b: Of<K>, c: Ctx) => R[t](b, c);

/// A block as DOM with its hooks: its kind's view, the app's, else its fallback and then its children.
export function render(b: Blk, c: Ctx): HTMLElement | null {
  const t = String(b["type"]);
  const own = core(b);
  const e = own ? view(b.type, b, c) : (c.apps?.[t] ?? fallback)(b, c);
  if (!e) return null;
  e.classList.add("b", ...(own ? [] : ["b-app"]), `b-${t}`);
  e.dataset["block"] = t;
  if (b["id"] != null) e.dataset["id"] = String(b["id"]);
  const v = own ? hooks[b.type].variant : null;
  if (v && b[v] != null) e.dataset["variant"] = String(b[v]);
  if (typeof b["tone"] === "string") e.dataset["tone"] = b["tone"];
  const native = e.tagName === "BUTTON" ? "button" : e.tagName === "A" && e.hasAttribute("href") ? "link" : null;
  e.setAttribute("role", e.getAttribute("role") ?? native ?? roles[t] ?? "group");
  e.setAttribute("aria-label", named(b, t));
  return e;
}

const said = (a: Blk | undefined, b: Blk | undefined) => b?.["type"] === "message" && a?.["type"] === "message" && a["role"] === b["role"] && a["name"] === b["name"];

const emit = (b: Blk, prev: Blk | undefined, next: Blk | undefined, c: Ctx): HTMLElement[] => {
  const e = render(b, c);
  if (!e) return [];
  if (said(prev, b)) e.classList.add("cont");
  if (said(b, next)) e.classList.remove("run-end");
  const pop = companion(e);
  return pop ? [e, pop] : [e];
};

export function kids(bs: unknown, c: Ctx, join = true): HTMLElement[] {
  const all = blks(bs);
  const out: HTMLElement[] = [];
  for (let i = 0; i < all.length; ) {
    const cur = all[i];
    if (!cur) break;
    const g = join ? buttonGroup(cur) : null;
    if (g && buttonGroup(all[i + 1]) === g) {
      let j = i + 1;
      while (j < all.length && buttonGroup(all[j]) === g) j += 1;
      const box = h("div", "b-btng");
      box.setAttribute("role", "group");
      box.setAttribute("aria-label", g);
      for (let k = i; k < j; k += 1) {
        const item = all[k];
        if (item) box.append(...emit(item, all[k - 1], all[k + 1], c));
      }
      out.push(box);
      i = j;
      continue;
    }
    out.push(...emit(cur, all[i - 1], all[i + 1], c));
    i += 1;
  }
  return out;
}

