import { type Bone, skeletonBones, skeletonClass, skeletonColumns, skeletonName } from "../../core/kind/skeleton.ts";
import type { Skeleton } from "../../gen/types.ts";
import { h } from "../dom.ts";

const bone = (b: Bone): HTMLElement => (typeof b === "string" ? h("i", b) : h("div", b.cls, ...b.kids.map(bone)));

export function skeleton(b: Skeleton): HTMLElement {
  const bones = h("div", "skw", ...skeletonBones(b).map(bone));
  bones.setAttribute("aria-hidden", "true");
  const e = h("div", skeletonClass(b), bones);
  e.setAttribute("aria-busy", "true");
  e.setAttribute("aria-label", skeletonName(b));
  if (b.variant === "table") e.style.setProperty("--sk-cols", String(skeletonColumns(b)));
  return e;
}
