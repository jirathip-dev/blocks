import { createElement, type ReactNode } from "react";
import { type Diff, diffFolds, diffHead, diffMark, diffNumbers, type Hunk } from "../../../src/core/index.ts";
import { Fallen } from "../block.ts";
import type { V } from "../draw.ts";
import { h } from "../h.ts";

const line = (l: string, at: [string, string] | undefined) =>
  h("div", `dfl ${diffMark(l)}`, null, ...(at ? at.map((n) => h("i", "dfn", null, n)) : []), h("i", "dfm", null, l.slice(0, 1) || " "), l.slice(1));

function hunk(k: Hunk): ReactNode[] {
  const at = diffNumbers(k.old, k.new, k.lines);
  const rows = k.lines.map((l, i) => line(l, at?.[i]));
  const out: ReactNode[] = [h("div", "dfk", null, k.at)];
  let i = 0;
  for (const [from, to] of diffFolds(k.lines)) {
    out.push(...rows.slice(i, from), h("details", "dfu", null, h("summary", "dfz", null, `${to - from} unchanged lines`), ...rows.slice(from, to)));
    i = to;
  }
  return [...out, ...rows.slice(i)];
}

export function diff({ b, hooks }: V<Diff>) {
  if (typeof b.file !== "string" || !Array.isArray(b.hunks)) return createElement(Fallen, { b });
  const v = diffHead(b);
  const parts = [
    h("span", "dff", null, v.file),
    ...v.tags.map((t) => h("span", "dft", null, t)),
    v.counts.length ? h("span", "dfc", null, ...v.counts.map(([k, t]) => h("i", k, null, t))) : null,
    b.summary != null ? h("span", "dfs", null, b.summary) : null,
  ];
  if (!v.hunks) return h("div", "df", hooks, h("div", "dfh", null, ...parts));
  const box = h("div", "dfb", null, ...b.hunks.flatMap(hunk));
  if (b.folded == null) return h("div", "df", hooks, h("div", "dfh", null, ...parts), box);
  return h("div", "df", hooks, h("details", "dfd", { open: !b.folded }, h("summary", "dfh", null, ...parts), box));
}
