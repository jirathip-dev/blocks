import { useContext, useLayoutEffect, useRef } from "react";
import { wireCarousel } from "../../../src/carousel.ts";
import { carouselIndicator, slideSaid } from "../../../src/core/kind/carousel.ts";
import type { Carousel } from "../../../src/gen/types.ts";
import { Cx } from "../act.ts";
import { kids } from "../block.ts";
import { emptyView, type V } from "../draw.ts";
import { h } from "../h.ts";

const step = (dir: "prev" | "next") => h("button", "car-b", { type: "button", "data-dir": dir, "aria-label": dir === "prev" ? "Previous item" : "Next item" }, dir === "prev" ? "‹" : "›");

function indicator(b: Carousel) {
  const n = b.blocks.length;
  const ind = carouselIndicator(b);
  if (ind === "counter") return [h("div", "car-ind ct", { key: "ct" }, `1 / ${n}`)];
  if (ind === "none") return [];
  return [h("div", "car-ind", { key: "dots", "aria-hidden": "true" }, ...b.blocks.map((_, i) => h("i", i ? "" : "on", { key: i }))), h("span", "b-sr", { key: "live", "aria-live": "polite" }, slideSaid(0, n))];
}

/// A carousel: its slides side by side in a snap-scrolling track with ‹ › buttons, edge fades and dots or a counter; its `empty` box with no slides.
export function carousel({ b, hooks }: V<Carousel>) {
  const cx = useContext(Cx);
  const ref = useRef<HTMLElement>(null);
  const n = b.blocks.length;
  const ind = carouselIndicator(b);
  useLayoutEffect(() => (ref.current ? wireCarousel(ref.current) : undefined), [n, ind]);
  const at = { ...hooks, ref, role: "region", "aria-roledescription": "carousel", "data-width": b.item_width ?? "medium", ...(b.peek ? { "data-peek": "" } : null) };
  const head = b.label || n > 1 ? h("div", "car-h", null, b.label ? h("span", "car-l", null, b.label) : null, ...(n > 1 ? [step("prev"), step("next")] : [])) : null;
  if (!n) return h("section", "car", at, head, emptyView(b.empty || "No items", cx, b.id));
  const items = kids(b.blocks, false).map((k, i) => h("div", "car-item", { key: i }, k));
  return h("section", "car", at, head, h("div", "car-track", { tabIndex: 0 }, ...items), ...indicator(b));
}
