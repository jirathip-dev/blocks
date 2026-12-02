import type { ReactNode } from "react";
import { linkable, type Part, type Prose, type Span } from "../../../src/core/index.ts";
import type { V } from "../draw.ts";
import { type Attrs, h } from "../h.ts";

const MARKS = [["code", "code"], ["i", "italic"], ["b", "bold"]] as const;

const spans = (ss: Span[]): ReactNode[] =>
  ss.map((s) => {
    let n: ReactNode = s.text;
    for (const [tag, k] of MARKS) if (s[k]) n = h(tag, "", null, n);
    return s.link != null && linkable(s.link) ? h("a", "", { href: s.link }, n) : n;
  });

type Code = Extract<Part, { part: "code" }>;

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
      return h(p.ordered ? "ol" : "ul", "", null, ...p.items.map((i) => h("li", "", null, ...spans(i))));
    case "code":
      return code(p);
    case "rule":
      return h("hr", "", null);
  }
}

export function prose({ b, hooks }: V<Prose>) {
  return h("div", "prose", { ...hooks, ...(b.streaming ? { "aria-busy": "true" } : null) }, ...b.parts.map(part));
}
