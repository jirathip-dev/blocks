import type { Spot } from "./core/kind/media.ts";

const NS = "http://www.w3.org/2000/svg";
const ZOOM = 4;
const GAP = 28;
const PAD = 8;
const ARMS: readonly [number, number, number, number][] = [
  [10, 50, 44, 50],
  [56, 50, 90, 50],
  [50, 10, 50, 44],
  [50, 56, 50, 90],
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function xhair(): SVGSVGElement {
  const s = document.createElementNS(NS, "svg");
  for (const [k, v] of Object.entries({ class: "mklpx", viewBox: "0 0 100 100", "aria-hidden": "true" })) s.setAttribute(k, v);
  for (const cls of ["mkh", "mki"]) {
    for (const [x1, y1, x2, y2] of ARMS) {
      const l = document.createElementNS(NS, "line");
      for (const [k, v] of Object.entries({ class: cls, x1, y1, x2, y2 })) l.setAttribute(k, String(v));
      s.append(l);
    }
  }
  return s;
}

function build(z: HTMLElement, skip?: string): { box: HTMLElement; stage: HTMLElement } {
  const box = document.createElement("div");
  box.className = "mklp";
  box.setAttribute("aria-hidden", "true");
  const stage = document.createElement("div");
  stage.className = "mklps";
  const src = z.querySelector("img")?.getAttribute("src");
  if (src != null) {
    const pic = document.createElement("img");
    pic.setAttribute("src", src);
    pic.setAttribute("alt", "");
    stage.append(pic);
  }
  const art = z.querySelector("svg.mkv");
  if (art) stage.append(art.cloneNode(true));
  const mko = z.querySelector(".mko");
  if (mko) {
    const top = document.createElement("div");
    top.className = "mko";
    for (const child of Array.from(mko.children)) {
      if (!(child instanceof HTMLElement) || !child.classList.contains("mkla")) continue;
      const mark = child.dataset["mark"];
      if (!mark || mark === skip) continue;
      top.append(child.cloneNode(true));
    }
    stage.append(top);
  }
  box.append(stage, xhair());
  return { box, stage };
}

/// Shows a magnified round loupe with a crosshair over `w` while a pointer is held on `el`, mirroring `z`'s picture and marks.
export function loupe(el: HTMLElement, w: HTMLElement, z: HTMLElement, o?: { at?: Spot; skip?: string }): void {
  let id: number | null = null;
  let [x0, y0] = [0, 0];
  let live: { box: HTMLElement; stage: HTMLElement } | null = null;
  const close = () => {
    live?.box.remove();
    live = null;
    id = null;
  };
  const place = (cx: number, cy: number) => {
    if (!live) return;
    const r = z.getBoundingClientRect();
    const [rw, rh] = [r.width || 1, r.height || 1];
    const [sx, sy] = o?.at
      ? [clamp(o.at[0] + (cx - x0) / rw, 0, 1), clamp(o.at[1] + (cy - y0) / rh, 0, 1)]
      : [clamp((cx - r.left) / rw, 0, 1), clamp((cy - r.top) / rh, 0, 1)];
    const outer = live.box.offsetWidth || 96;
    const inner = live.box.clientWidth || outer;
    const [vw, vh] = [window.innerWidth || outer + PAD * 2, window.innerHeight || outer + PAD * 2];
    const above = cy - outer - GAP;
    const top = above >= PAD ? above : clamp(cy + GAP, PAD, Math.max(PAD, vh - outer - PAD));
    const left = clamp(cx - outer / 2, PAD, Math.max(PAD, vw - outer - PAD));
    Object.assign(live.box.style, { left: `${left}px`, top: `${top}px` });
    Object.assign(live.stage.style, {
      width: `${rw * ZOOM}px`,
      height: `${rh * ZOOM}px`,
      transform: `translate(${inner / 2 - sx * rw * ZOOM}px, ${inner / 2 - sy * rh * ZOOM}px)`,
    });
  };
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || id !== null || el.dataset["phase"] !== "pressed") return;
    id = e.pointerId;
    [x0, y0] = [e.clientX, e.clientY];
    live = build(z, o?.skip);
    w.append(live.box);
    place(e.clientX, e.clientY);
  });
  el.addEventListener("pointermove", (e) => {
    if (e.pointerId !== id) return;
    const phase = el.dataset["phase"];
    if (phase !== "pressed" && phase !== "dragging" && phase !== "previewing") return close();
    place(e.clientX, e.clientY);
  });
  el.addEventListener("pointerup", (e) => e.pointerId === id && close());
  el.addEventListener("pointercancel", (e) => e.pointerId === id && close());
  el.addEventListener("lostpointercapture", (e) => e.pointerId === id && close());
  el.addEventListener("blur", close);
}
