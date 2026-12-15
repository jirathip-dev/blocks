import type { BackdropFrames, BackdropItem } from "../gen/types.ts";
import { imageUrl } from "./check.ts";

export type Box = { w: number; h: number };
export type Point = { x: number; y: number };
export type Perch = Point & { scale: number };
export type Placed = { x: number; y: number; depth: number; faces: string | null; looks: readonly string[] };
export type Pose = { x: number; y: number; scale: number; tilt: number; frame: string; mirror: boolean };

const TILT = 12;
const WAYS = ["right", "down-right", "down", "down-left", "left", "up-left", "up", "up-right"];

const clamp = (v: number, lo = -1, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (t: number) => 1 - (1 - t) ** 3;

/// How far the page has scrolled through the first 75 % of the holder's height, 0 to 1, from how far its top is above the view's.
export function progress(scrollTop: number, box: Box): number {
  return box.h > 0 ? clamp(scrollTop / (0.75 * box.h), 0, 1) : 0;
}

const flight = (p: number): number => ease(clamp((p - 0.25) / 0.75, 0, 1));

function face(item: Placed, box: Box, dx: number, dy: number): Pick<Pose, "frame" | "mirror" | "tilt"> {
  const tilt = TILT * clamp(dx / (0.4 * box.w));
  if (Math.abs(dx) < 0.05 * box.w && item.looks.includes("front")) return { frame: "front", mirror: false, tilt };
  const way = WAYS[Math.round(Math.atan2(dy, dx) / (Math.PI / 4) + 8) % 8] ?? "right";
  if (item.looks.includes(way)) return { frame: way, mirror: false, tilt };
  const away = (item.faces === "right" && dx < 0) || (item.faces === "left" && dx > 0);
  return { frame: "rest", mirror: away, tilt };
}

/// Where an item is (its offset from its rest spot) and which frame it shows, for a scroll progress and a pointer (null: none), both relative to the holder's box; `perch` is its landing spot, as an offset from rest, when it lands.
export function pose(item: Placed, box: Box, p: number, pointer: Point | null, perch: Perch | null): Pose {
  const d = item.depth / 100;
  const e = ease(p);
  const out = clamp((item.x - box.w / 2) / (box.w / 2));
  let x = out * e * box.w * (0.12 + 0.36 * d);
  let y = -e * box.h * (0.07 + 0.63 * d);
  let scale = 1 + 0.35 * d * e;
  if (perch) {
    const t = flight(p);
    x += (perch.x - x) * t;
    y += (perch.y - y) * t - Math.sin(Math.PI * t) * 0.1 * box.h;
    scale += (perch.scale - scale) * t;
  }
  const look = pointer ? face(item, box, pointer.x - item.x - x, pointer.y - item.y - y) : { frame: "rest", mirror: false, tilt: 0 };
  return { x, y, scale, ...look };
}

/// The transform that draws a pose.
export const transform = (p: Pose): string => `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.tilt.toFixed(1)}deg) scale(${(p.mirror ? -p.scale : p.scale).toFixed(3)},${p.scale.toFixed(3)})`;

/// Each item's blink times in ms: every 3 to 7 s, from a stream seeded by the item's index.
export function blinks(seed: number): () => number {
  let s = (seed + 1) * 2654435761;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return 3000 + (s / 2147483648) * 4000;
  };
}

/// An item's frames as `[name, src]`, its resting frame first, each src an image URL.
export function frames(f: BackdropFrames): [string, string][] {
  const all: [string, string | null | undefined][] = [["rest", f.rest], ...(f.looks ?? []).map((l): [string, string] => [l.toward, l.src]), ["blink", f.blink]];
  return all.flatMap(([n, s]) => {
    const src = s?.trim();
    return src && imageUrl(src) ? [[n, src]] : [];
  });
}

/// The custom properties and data an item's element carries, the same on every renderer.
export function itemAttrs(it: BackdropItem): { vars: Record<string, string>; data: Record<string, string> } {
  const vars: Record<string, string> = { "--x": `${it.at.x}`, "--y": `${it.at.y}` };
  if (it.compact) Object.assign(vars, { "--cx": `${it.compact.x}`, "--cy": `${it.compact.y}` });
  vars["--depth"] = `${it.depth}`;
  if (it.land) vars["--lx"] = `${it.land.x}`;
  const data: Record<string, string> = {};
  if (it.land) data["land"] = it.land.on;
  if (it.image.faces) data["faces"] = it.image.faces;
  if (!it.compact) data["wide"] = "";
  return { vars, data };
}
