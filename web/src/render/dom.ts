import type { Affix } from "../gen/types.ts";
import { affixParts, kbdAriaLabel, kbdAriaShortcuts, kbdKey } from "../core/keys.ts";
import { acts } from "./act.ts";
import { svgIcon } from "./icon.ts";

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
export const btn = (label: unknown, cls = "", url?: string, action?: unknown, part = "as-button-label") => {
  const b = url ? href(el("a", `btn ${cls}`), url) : Object.assign(el("button", cls), { type: "button" });
  b.append(h("span", part, String(label ?? "")));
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

/// A chord of keycap chips; hides visually from AT when attached to a control `host` and sets `aria-keyshortcuts` on `host`.
export function kbds(keys: readonly string[], host?: HTMLElement | null, proseLabel?: string): HTMLElement {
  const box = h("span", "b-kbds", ...keys.map((k) => h("kbd", "b-kbd", kbdKey(k))));
  if (host) {
    box.setAttribute("aria-hidden", "true");
    host.setAttribute("aria-keyshortcuts", kbdAriaShortcuts(keys));
  } else {
    box.setAttribute("aria-label", proseLabel || kbdAriaLabel(keys));
  }
  return box;
}

/// Applies optional pressed state, icon, and kbd shortcut metadata/keycaps to a button or act element.
export function decorate<E extends HTMLElement>(
  x: E,
  opt: { kbd?: string[] | null | undefined; pressed?: boolean | null | undefined; icon?: string | null | undefined },
): E {
  if (opt.pressed != null) x.setAttribute("aria-pressed", String(opt.pressed));
  if (opt.icon) {
    const svg = svgIcon(opt.icon, "b-ic-btn");
    if (svg) x.prepend(svg);
  }
  if (opt.kbd?.length) {
    if (x.querySelector(".as-button-label")) x.append(kbds(opt.kbd, x));
    else x.setAttribute("aria-keyshortcuts", kbdAriaShortcuts(opt.kbd));
  }
  return x;
}

/// Builds an inline field prefix or suffix adornment span and wires its ARIA relationship to `input`.
export function affixEl(affix: Affix | null | undefined, side: "pre" | "suf", id: string, input: HTMLInputElement): HTMLElement | null {
  const parts = affixParts(affix);
  if (!parts) return null;
  const box = el("span", `fda fda-${side}`);
  if (parts.text) {
    box.id = id;
    box.textContent = parts.text;
    const prev = input.getAttribute("aria-describedby");
    input.setAttribute("aria-describedby", prev ? `${prev} ${id}` : id);
    return box;
  }
  if (parts.icon) {
    const svg = svgIcon(parts.icon);
    if (!svg) return null;
    box.setAttribute("aria-hidden", "true");
    box.append(svg);
    return box;
  }
  if (parts.kbd) {
    box.setAttribute("aria-hidden", "true");
    box.append(kbds(parts.kbd, input));
    return box;
  }
  return null;
}

