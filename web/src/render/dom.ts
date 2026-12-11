import { acts } from "./act.ts";

export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const nodes = (html: string) => Array.from(new DOMParser().parseFromString("<body>" + html, "text/html").body.childNodes);

export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", html = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.replaceChildren(...nodes(html));
  return e;
};
export const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, ...kids: (Node | string)[]) => {
  const e = el(tag, cls);
  e.append(...kids);
  return e;
};
export const href = (a: HTMLAnchorElement, url: string) => Object.assign(a, { href: url, target: "_blank", rel: "noopener" });
export const btn = (label: unknown, cls = "", url?: string, action?: unknown) => {
  const b = url ? href(el("a", `btn ${cls}`), url) : Object.assign(el("button", cls), { type: "button" });
  b.append(h("span", "", String(label ?? "")));
  return acts(b, action);
};
/// The button `b` with `hint` as its description and the tip it shows on hover, keyboard focus or a long press.
export const hinted = <T extends Element>(b: T, hint?: string | null): T => {
  if (!hint) return b;
  const tip = h("small", "b-hint", hint);
  tip.setAttribute("aria-hidden", "true");
  b.setAttribute("aria-description", hint);
  b.append(tip);
  return b;
};
/// The button `b` with its label wearing the `as-button-label` finish, so a style's button label case reaches it.
export const labelled = <T extends Element>(b: T): T => (b.firstElementChild?.classList.add("as-button-label"), b);
