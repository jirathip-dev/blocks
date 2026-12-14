import { type Bone, type Skeleton, skeletonBones, skeletonClass, skeletonColumns, skeletonName } from "../../../src/core/index.ts";
import type { V } from "../draw.ts";
import { h, styled } from "../h.ts";

const bone = (b: Bone, key: number): ReturnType<typeof h> => (typeof b === "string" ? h("i", b, { key }) : h("div", b.cls, { key }, ...b.kids.map(bone)));

export function skeleton({ b, hooks }: V<Skeleton>) {
  const grid = b.variant === "table" ? { "--sk-cols": skeletonColumns(b) } : undefined;
  return h("div", skeletonClass(b), styled({ ...hooks, "aria-busy": "true", "aria-label": skeletonName(b) }, grid), h("div", "skw", { "aria-hidden": "true" }, ...skeletonBones(b).map(bone)));
}
