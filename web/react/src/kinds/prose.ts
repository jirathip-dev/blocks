import type { ReactNode } from "react";
import { type CellAlign, linkable, type Part, type Span, type Text } from "../../../src/core/index.ts";
import type { V } from "../draw.ts";
import { type Attrs, h } from "../h.ts";

const MARKS = [["code", "code"], ["i", "italic"], ["b", "bold"], ["s", "strike"]] as const;

const leaf = (s: Span): ReactNode => (s.image != null && linkable(s.image) ? h("img", "pimg", { src: s.image, alt: s.text, loading: "lazy" }) : s.text);

const spans = (ss: Span[]): ReactNode[] =>
  ss.map((s) => {
    if (s.check != null) return h("input", "", { type: "checkbox", checked: s.check, disabled: true, readOnly: true });
    let n = leaf(s);
    for (const [tag, k] of MARKS) if (s[k]) n = h(tag, "", null, n);
    return s.link != null && linkable(s.link) ? h("a", "", { href: s.link }, n) : n;
  });

type Code = Extract<Part, { part: "code" }>;
type List = Extract<Part, { part: "list" }>;
type Table = Extract<Part, { part: "table" }>;

const li = (i: Span[]) => (i[0]?.check != null ? h("li", "task", null, h("label", "", null, ...spans(i))) : h("li", "", null, ...spans(i)));

function list(p: List): ReactNode {
  const depth = p.depth ? { "data-depth": String(p.depth) } : null;
  const start = p.ordered && p.start != null ? { start: p.start } : null;
  return h(p.ordered ? "ol" : "ul", "", { ...start, ...depth }, ...p.items.map(li));
}

const cell = (tag: "th" | "td", align: CellAlign | undefined, ss: Span[]) => h(tag, "", align != null && align !== "auto" ? { "data-align": align } : null, ...spans(ss));

function table(p: Table): ReactNode {
  const row = (tag: "th" | "td", cells: Span[][]) => h("tr", "", null, ...cells.map((c, i) => cell(tag, p.align?.[i], c)));
  return h("div", "ptable", null, h("table", "", null, h("thead", "", null, row("th", p.head)), h("tbody", "", null, ...p.rows.map((r) => row("td", r)))));
}

const pre = (p: Code, text: string, attrs: Attrs | null) => h("pre", "", attrs, h("code", p.lang != null ? `lang-${p.lang}` : "", null, text));

function code(p: Code): ReactNode {
  const lines = p.text.split("\n");
  const n = p.fold ?? lines.length;
  const mark = p.fold != null ? { "data-fold": "" } : null;
  if (lines.length <= n) return pre(p, p.text, mark);
  const more = h("details", "", null, h("summary", "pfold", null, `Show all ${lines.length} lines`), pre(p, lines.slice(n).join("\n"), null));
  return h("div", "pfolded", mark, pre(p, lines.slice(0, n).join("\n"), null), more);
}

function part(p: Part): ReactNode {
  switch (p.part) {
    case "heading":
      return h(`h${Math.min(6, Math.max(1, p.level))}`, "", null, ...spans(p.spans));
    case "para":
      return h("p", "", null, ...spans(p.spans));
    case "quote":
      return h("blockquote", "", null, ...spans(p.spans));
    case "list":
      return list(p);
    case "table":
      return table(p);
    case "code":
      return code(p);
    case "rule":
      return h("hr", "", null);
  }
}

export function prose({ b, hooks }: V<Text>) {
  return h("div", "prose", { ...hooks, ...(b.streaming ? { "aria-busy": "true" } : null) }, ...(b.parts ?? []).map(part));
}
