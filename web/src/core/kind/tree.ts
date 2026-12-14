import type { Fallback, Tree, TreeItem } from "../../gen/types.ts";
import { hits } from "../field/match.ts";
import { value } from "../text.ts";

/// A tree node as drawn: the node, whether its children show, the children that do and whether its `more` row follows them.
export type Seen = { node: TreeItem; open: boolean; kids: Seen[]; more: boolean };

const WORDS: Record<string, string> = { ok: "ok", working: "working", done: "done", warn: "warning", needs: "needs you", bad: "error", fail: "failed", info: "info", mute: "muted", idle: "idle", accent: "accent" };
/// The word a screen reader says for a node's or an entry's tone.
export const toneWord = (t: string) => WORDS[t] ?? t;
export const isBranch = (n: TreeItem) => n.children != null || n.more != null;
export const treeEmpty = (t: Tree) => t.empty || "Nothing here";
const said = (n: TreeItem) => [n.label, n.subtitle == null ? "" : value(typeof n.subtitle === "string" ? n.subtitle : n.subtitle.text)].join(" ");

/// The nodes drawn under `q`: with no text, each branch open as `open` says; else the nodes whose label or subtitle hit, whole, and their ancestors opened.
export function treeSeen(nodes: TreeItem[], q: string, open: (n: TreeItem) => boolean): Seen[] {
  const all = (n: TreeItem): Seen => {
    const on = isBranch(n) && open(n);
    return { node: n, open: on, kids: on ? (n.children ?? []).map(all) : [], more: on && n.more != null };
  };
  if (!q.trim()) return nodes.map(all);
  return nodes.flatMap((n) => {
    if (hits(said(n), q)) return [all(n)];
    const kids = treeSeen(n.children ?? [], q, open);
    return kids.length ? [{ node: n, open: true, kids, more: false }] : [];
  });
}

export function treeFallback(t: Tree): Fallback {
  const top = t.nodes.map((n) => n.label);
  return { title: t.title ?? "Tree", subtitle: top.length ? top.join(" · ") : treeEmpty(t) };
}
