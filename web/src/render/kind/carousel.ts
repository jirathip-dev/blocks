import { wireCarousel } from "../../carousel.ts";
import { carouselIndicator, slideSaid } from "../../core/kind/carousel.ts";
import type { Carousel } from "../../gen/types.ts";
import { kids } from "../block.ts";
import { emptyNode } from "../chrome.ts";
import type { Ctx } from "../ctx.ts";
import { el, h } from "../dom.ts";

function step(dir: "prev" | "next"): HTMLButtonElement {
  const b = Object.assign(el("button", "car-b"), { type: "button" as const, textContent: dir === "prev" ? "‹" : "›" });
  b.dataset["dir"] = dir;
  b.setAttribute("aria-label", dir === "prev" ? "Previous item" : "Next item");
  return b;
}

function indicator(b: Carousel): HTMLElement[] {
  const n = b.blocks.length;
  const ind = carouselIndicator(b);
  if (ind === "counter") return [h("div", "car-ind ct", `1 / ${n}`)];
  if (ind === "none") return [];
  const dots = h("div", "car-ind", ...b.blocks.map((_, i) => el("i", i ? "" : "on")));
  dots.setAttribute("aria-hidden", "true");
  const live = h("span", "b-sr", slideSaid(0, n));
  live.setAttribute("aria-live", "polite");
  return [dots, live];
}

/// A carousel: its slides side by side in a snap-scrolling track with ‹ › buttons, edge fades and dots or a counter; its `empty` box with no slides.
export function carousel(b: Carousel, c: Ctx): HTMLElement {
  const s = el("section", "car");
  s.setAttribute("role", "region");
  s.setAttribute("aria-roledescription", "carousel");
  s.dataset["width"] = b.item_width ?? "medium";
  if (b.peek) s.dataset["peek"] = "";
  const many = b.blocks.length > 1;
  const head = [...(b.label ? [h("span", "car-l", b.label)] : []), ...(many ? [step("prev"), step("next")] : [])];
  if (head.length) s.append(h("div", "car-h", ...head));
  if (!b.blocks.length) {
    s.append(emptyNode(b.empty || "No items", c, b.id));
    return s;
  }
  const track = h("div", "car-track", ...kids(b.blocks, c, false).map((k) => h("div", "car-item", k)));
  track.tabIndex = 0;
  s.append(track, ...indicator(b));
  wireCarousel(s);
  return s;
}
