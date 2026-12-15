import { slideSaid } from "./core/kind/carousel.ts";
import { fadeEdge } from "./core/tree.ts";
import { scrollFade } from "./fade.ts";

const still = () => !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const rtl = (e: HTMLElement) => globalThis.getComputedStyle?.(e).direction === "rtl";

function stride(track: HTMLElement): number {
  const [a, b] = Array.from(track.children).filter((e) => e instanceof HTMLElement);
  if (a && b) return Math.abs(b.offsetLeft - a.offsetLeft) || a.offsetWidth;
  return a?.offsetWidth || track.clientWidth;
}

/// Wires a drawn carousel `root`: its ‹ › buttons and arrow, Home and End keys step one slide, its dots, counter and live line follow the scroll, its edges fade; returns the undo.
export function wireCarousel(root: HTMLElement): () => void {
  const track = root.querySelector<HTMLElement>(".car-track");
  if (!track) return () => {};
  const n = track.children.length;
  const [prev, next] = Array.from(root.querySelectorAll<HTMLButtonElement>(".car-b"));
  const dots = Array.from(root.querySelectorAll(".car-ind i"));
  const count = root.querySelector(".car-ind.ct");
  const live = root.querySelector(":scope > .b-sr");
  const behavior: ScrollBehavior = still() ? "instant" : "smooth";
  const go = (d: number) => track.scrollBy({ left: d * stride(track) * (rtl(track) ? -1 : 1), behavior });
  const to = (end: boolean) => track.scrollTo({ left: end ? (rtl(track) ? -1 : 1) * track.scrollWidth : 0, behavior });
  const update = () => {
    if (!track.clientWidth) return;
    const edge = fadeEdge(track.scrollLeft, track.clientWidth, track.scrollWidth);
    const fits = track.scrollWidth - track.clientWidth <= 2;
    const at = edge === "start" ? n - 1 : Math.min(n - 1, Math.round(Math.abs(track.scrollLeft) / (stride(track) || 1)));
    for (const [b, off] of [[prev, edge === "none" || edge === "end"], [next, edge === "none" || edge === "start"]] as const) {
      if (!b) continue;
      b.disabled = off;
      b.hidden = fits;
    }
    dots.forEach((d, i) => d.classList.toggle("on", i === at));
    if (count) count.textContent = `${at + 1} / ${n}`;
    if (live) live.textContent = slideSaid(at, n);
  };
  if (prev) prev.onclick = () => go(-1);
  if (next) next.onclick = () => go(1);
  track.onkeydown = (e) => {
    const flip = rtl(track) ? -1 : 1;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") go((e.key === "ArrowRight" ? 1 : -1) * flip);
    else if (e.key === "Home" || e.key === "End") to(e.key === "End");
    else return;
    e.preventDefault();
  };
  track.addEventListener("scroll", update, { passive: true });
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
  ro?.observe(track);
  const stop = scrollFade(track, "x");
  update();
  return () => {
    stop();
    ro?.disconnect();
    track.removeEventListener("scroll", update);
  };
}
