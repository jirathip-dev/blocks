import type { Carousel, CarouselIndicator } from "../../gen/types.ts";

const MAX_DOTS = 8;

/// The indicator a carousel draws, as the crate's `Carousel::indicator`: its `indicators` (default dots), dots past `MAX_DOTS` slides as a counter, none under two slides.
export function carouselIndicator(b: Carousel): CarouselIndicator {
  const n = b.blocks.length;
  const want = b.indicators ?? "dots";
  if (n < 2) return "none";
  return want === "dots" && n > MAX_DOTS ? "counter" : want;
}

/// The live words a carousel says for the slide at `i` of `n`.
export const slideSaid = (i: number, n: number) => `Item ${i + 1} of ${n}`;
