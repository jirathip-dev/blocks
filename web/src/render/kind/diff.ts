import { diffFolds, diffHead, diffMark, diffNumbers } from "../../core/kind/diff.ts";
import type { Diff, Hunk } from "../../gen/types.ts";
import { coloured, drawRuns } from "../text.ts";
import { fallback } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { el, h } from "../dom.ts";

const fold = (d: HTMLDetailsElement, key: string, shut: boolean, c: Ctx) => {
  d.open = shut === c.open.has(key);
  d.ontoggle = () => (d.open === shut ? c.open.add(key) : c.open.delete(key));
  return d;
};

function line(l: string, at: [string, string] | undefined, lang: string) {
  const body = l.slice(1);
  const runs = body.length <= 8192 ? coloured(lang, body)?.[0] : undefined;
  const content = runs && runs.map((r) => r[1]).join("") === body ? drawRuns(runs) : [body];
  return h("div", `dfl ${diffMark(l)}`, ...(at ? at.map((n) => h("i", "dfn", n)) : []), h("i", "dfm", l.slice(0, 1) || " "), ...content);
}

function hunk(k: Hunk, key: string, c: Ctx, lang: string): HTMLElement[] {
  const at = diffNumbers(k.old, k.new, k.lines);
  const rows = k.lines.map((l, i) => line(l, at?.[i], lang));
  const out: HTMLElement[] = [h("div", "dfk", k.at)];
  let i = 0;
  for (const [from, to] of diffFolds(k.lines)) {
    out.push(...rows.slice(i, from), fold(h("details", "dfu", h("summary", "dfz", `${to - from} unchanged lines`), ...rows.slice(from, to)), `${key}:${from}`, true, c));
    i = to;
  }
  return [...out, ...rows.slice(i)];
}

export function diff(b: Diff, c: Ctx): HTMLElement {
  if (typeof b.file !== "string" || !Array.isArray(b.hunks)) return fallback(b, c);
  const v = diffHead(b);
  const key = `diff:${b.id ?? b.file}`;
  const parts = [h("span", "dff", v.file), ...v.tags.map((t) => h("span", "dft", t))];
  if (v.counts.length) parts.push(h("span", "dfc", ...v.counts.map(([k, t]) => h("i", k, t))));
  if (b.summary != null) parts.push(h("span", "dfs", b.summary));
  const root = el("div", "df");
  root.setAttribute("role", "group");
  root.setAttribute("aria-label", b.file);
  const lang = b.file.split(".").pop() ?? "";
  const box = () => h("div", "dfb", ...b.hunks.flatMap((k, i) => hunk(k, `${key}:${i}`, c, lang)));
  if (!v.hunks) root.append(h("div", "dfh", ...parts));
  else root.append(fold(h("details", "dfd", h("summary", "dfh", ...parts), box()), key, b.folded === true, c));
  return root;
}
