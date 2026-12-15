import { backdrop, frame } from "../backdrop.ts";
import { frames, itemAttrs } from "../core/backdrop.ts";
import type { BackdropLayer, BackdropItem } from "../gen/types.ts";
import { h } from "./dom.ts";

function item(it: BackdropItem): HTMLElement {
  const { vars, data } = itemAttrs(it);
  const x = h("div", "bd-i", ...frames(it.image).map(frame));
  x.setAttribute("style", Object.entries(vars).map(([k, v]) => `${k}:${v};`).join(""));
  Object.assign(x.dataset, data);
  return x;
}

function layer(b: BackdropLayer): HTMLElement {
  const x = h("div", "bd", ...b.items.map(item));
  x.setAttribute("role", "img");
  x.setAttribute("aria-label", b.label);
  return x;
}

/// Draws `b`'s layer first in `holder` and starts its motion once the holder is on the page, where the page animates.
export function behind(holder: HTMLElement, b: BackdropLayer): void {
  holder.classList.add("has-bd");
  holder.prepend(layer(b));
  if (typeof requestAnimationFrame !== "function") return;
  requestAnimationFrame(() => {
    if (holder.isConnected) backdrop(holder);
  });
}
