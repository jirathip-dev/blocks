import { createElement, memo, type ReactNode, useContext } from "react";
import { type CellAlign, codeFold, linkable, type Part, proseRhythm, type ProseRhythm, type Span, type Text } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { CodeCopy, kbds, type V } from "../draw.ts";
import { type Attrs, h } from "../h.ts";

export function rhythmAttrs(rhythm: ProseRhythm | null | undefined): Attrs | null {
  const { preset, vars } = proseRhythm(rhythm);
  if (!preset && !vars) return null;
  return { ...(preset ? { "data-rhythm": preset } : null), ...(vars ? { style: vars } : null) };
}

const MARKS = [["code", "code"], ["i", "italic"], ["b", "bold"], ["s", "strike"]] as const;

const leaf = (s: Span): ReactNode => (s.image != null && linkable(s.image) ? h("img", "pimg", { src: s.image, alt: s.text, loading: "lazy" }) : s.text);

const spans = (ss: Span[]): ReactNode[] =>
  ss.map((s) => {
    if (s.check != null) return h("input", "", { type: "checkbox", checked: s.check, disabled: true, readOnly: true });
    if (s.kbd?.length) return kbds(s.kbd, false, s.text || undefined);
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

const pre = (p: Code, text: string) => h("pre", "", null, h("code", p.lang ? `lang-${p.lang}` : "", null, text));

function code(p: Code, th: boolean, streaming: boolean): ReactNode {
  const head = h("div", "pcode-h", null, p.lang ? h("span", "pcode-l", null, p.lang) : null, createElement(CodeCopy, { text: p.text, th }));
  const lines = p.text.split("\n");
  const n = codeFold(p.fold, lines.length, streaming);
  const mark: Attrs | null = p.fold != null && p.fold > 0 ? { "data-fold": "" } : null;
  if (n == null) return h("div", "pcode", mark, head, pre(p, p.text));
  const more = h("details", "", null, h("summary", "pfold", null, `Show all ${lines.length} lines`), pre(p, lines.slice(n).join("\n")));
  return h("div", "pcode pfolded", mark, head, pre(p, lines.slice(0, n).join("\n")), more);
}

function part(p: Part, th: boolean, streaming: boolean): ReactNode {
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
      return code(p, th, streaming);
    case "rule":
      return h("hr", "", null);
  }
}

const PartView = memo(function PartView({ p, th, streaming }: { p: Part; th: boolean; streaming: boolean }) {
  return part(p, th, streaming);
});

export function prose({ b, hooks }: V<Text>) {
  const th = useContext(Cx).locale.lang === "th";
  const streaming = !!b.streaming;
  const attrs: Attrs = { ...hooks, ...rhythmAttrs(b.rhythm), ...(streaming ? { "aria-busy": "true" } : null) };
  return h("div", "prose", attrs, ...(b.parts ?? []).map((p, i) => createElement(PartView, { key: i, p, th, streaming })));
}
