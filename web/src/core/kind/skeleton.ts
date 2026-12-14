import type { Skeleton } from "../../gen/types.ts";

/// What a skeleton with no `label` is named.
export const LOADING = "Loading…";

/// A skeleton's screen reader name: its `label`, else "Loading…".
export const skeletonName = (s: Skeleton): string => s.label || LOADING;

const LINES: Record<string, number> = { text: 3, card: 2 };
const skeletonLines = (s: Skeleton): number => s.lines ?? LINES[s.variant ?? ""] ?? 1;

const skeletonRows = (s: Skeleton): number => s.rows ?? (s.variant === "table" ? 5 : 4);

/// How many columns a `table` skeleton draws: `columns`, else 4.
export const skeletonColumns = (s: Skeleton): number => s.columns ?? 4;

/// A skeleton's class: its variant and its width and height steps.
export const skeletonClass = (s: Skeleton): string => ["sk", s.variant ?? "line", s.width ? `w-${s.width}` : "", s.height ? `h-${s.height}` : ""].filter(Boolean).join(" ");

/// The bones a skeleton draws, as nested class lists: a row is an array of bones or of a group of bones.
export type Bone = string | { cls: string; kids: Bone[] };

const repeat = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
const lines = (n: number): Bone[] => repeat(n, (i) => (n > 1 && i + 1 === n ? "skb skt last" : "skb skt"));

/// The bones of skeleton `s`, the same in every web renderer and the static site.
export function skeletonBones(s: Skeleton): Bone[] {
  const row = (cls: string) => ({ cls, kids: repeat(skeletonColumns(s), () => "skb") });
  switch (s.variant) {
    case "text":
      return lines(skeletonLines(s));
    case "card":
      return [{ cls: "skh", kids: ["skb skc", "skb skn", "skb skm"] }, ...lines(skeletonLines(s))];
    case "list":
      return repeat(skeletonRows(s), () => ({ cls: "skr", kids: ["skb skc", { cls: "skl", kids: ["skb skn", "skb sks"] }, "skb skm"] }));
    case "table":
      return [row("skr skth"), ...repeat(skeletonRows(s), () => row("skr"))];
    default:
      return ["skb"];
  }
}
