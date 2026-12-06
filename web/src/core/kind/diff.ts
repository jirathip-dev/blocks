import type { Diff } from "../../gen/types.ts";

const RUN = 8;
const KEEP = 3;
const STATUS: Record<string, string> = { added: "added", deleted: "deleted", renamed: "renamed", binary: "binary" };
const TRIM: Record<string, string> = { lockfile: "lockfile", generated: "generated", "too-big": "too big" };

/// A diff line's mark: added, removed or context.
export function diffMark(line: string) {
  if (line.startsWith("+")) return "add";
  return line.startsWith("-") ? "del" : "ctx";
}

/// The header's words: the file (with its old path when renamed), its status and trim tags, and its +/− counts.
export function diffHead(b: Diff) {
  const tags = [STATUS[b.status ?? ""], TRIM[b.trimmed ?? ""]].filter((t): t is string => t != null);
  const counts: [string, string][] = [];
  if (b.added != null) counts.push(["add", `+${b.added}`]);
  if (b.removed != null) counts.push(["del", `−${b.removed}`]);
  return { file: b.from != null ? `${b.from} → ${b.file}` : b.file, tags, counts, hunks: b.trimmed == null && b.hunks.length > 0 };
}

/// Each line's old and new numbers from the hunk's start, as text; empty on the side a line is not on.
export function diffNumbers(old: number | null | undefined, now: number | null | undefined, lines: string[]): [string, string][] | null {
  if (old == null && now == null) return null;
  let [o, n] = [old ?? null, now ?? null];
  return lines.map((l) => {
    const c = l.charAt(0);
    const [onOld, onNew] = [c !== "+" && c !== "\\", c !== "-" && c !== "\\"];
    const at: [string, string] = [onOld && o != null ? String(o) : "", onNew && n != null ? String(n) : ""];
    if (onOld && o != null) o += 1;
    if (onNew && n != null) n += 1;
    return at;
  });
}

/// The unchanged lines folded away, as [start, end): of each run over 8 lines, all but 3 at each end.
export function diffFolds(lines: string[]): [number, number][] {
  const out: [number, number][] = [];
  let start = 0;
  [...lines, "+"].forEach((l, i) => {
    if (!/^[-+\\]/.test(l)) return;
    if (i - start > RUN) out.push([start + KEEP, i - KEEP]);
    start = i + 1;
  });
  return out;
}
