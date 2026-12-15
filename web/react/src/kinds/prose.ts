import { createElement, type FocusEvent, type KeyboardEvent, memo, type MouseEvent, type PointerEvent, type ReactNode, useContext } from "react";
import { type CellAlign, linkable, type Part, proseRhythm, type ProseRhythm, type Span, type Text } from "../../../src/core/index.ts";
import { citeJump, citePeek, citeUnpeek } from "../../../src/cite.ts";
import { Cx } from "../act.ts";
import { CodeBox, kbds, type V } from "../draw.ts";
import { type Attrs, h } from "../h.ts";

export function rhythmAttrs(rhythm: ProseRhythm | null | undefined): Attrs | null {
  const { preset, vars } = proseRhythm(rhythm);
  if (!preset && !vars) return null;
  return { ...(preset ? { "data-rhythm": preset } : null), ...(vars ? { style: vars } : null) };
}

const MARKS = [["code", "code"], ["i", "italic"], ["b", "bold"], ["s", "strike"]] as const;

const leaf = (s: Span): ReactNode => (s.image != null && linkable(s.image) ? h("img", "pimg", { src: s.image, alt: s.text, loading: "lazy" }) : s.text);

const linked = {
  onClick: (e: MouseEvent<HTMLElement>) => (e.preventDefault(), citeJump(e.currentTarget)),
  onPointerEnter: (e: PointerEvent<HTMLElement>) => citePeek(e.currentTarget),
  onFocus: (e: FocusEvent<HTMLElement>) => citePeek(e.currentTarget),
  onPointerLeave: citeUnpeek,
  onBlur: citeUnpeek,
  onKeyDown: (e: KeyboardEvent) => e.key === "Escape" && citeUnpeek(),
};

const pill = (n: number, src: string | null | undefined): ReactNode =>
  src ? h("a", "pcite", { href: `#${src}-${n}`, role: "doc-noteref", "aria-label": `Source ${n}`, ...linked }, String(n)) : h("span", "pcite", { role: "doc-noteref", "aria-label": `Source ${n}` }, String(n));

const spans = (ss: Span[], src?: string | null): ReactNode[] =>
  ss.map((s) => {
    if (s.cite != null) return pill(s.cite, src);
    if (s.check != null) return h("input", "", { type: "checkbox", checked: s.check, disabled: true, readOnly: true });
    if (s.kbd?.length) return kbds(s.kbd, false, s.text || undefined);
    let n = leaf(s);
    for (const [tag, k] of MARKS) if (s[k]) n = h(tag, "", null, n);
    return s.link != null && linkable(s.link) ? h("a", "", { href: s.link }, n) : n;
  });

type Code = Extract<Part, { part: "code" }>;
type List = Extract<Part, { part: "list" }>;
type Table = Extract<Part, { part: "table" }>;

const li = (i: Span[], src?: string | null) => (i[0]?.check != null ? h("li", "task", null, h("label", "", null, ...spans(i, src))) : h("li", "", null, ...spans(i, src)));

function list(p: List, src?: string | null): ReactNode {
  const depth = p.depth ? { "data-depth": String(p.depth) } : null;
  const start = p.ordered && p.start != null ? { start: p.start } : null;
  return h(p.ordered ? "ol" : "ul", "", { ...start, ...depth }, ...p.items.map((i) => li(i, src)));
}

const cell = (tag: "th" | "td", align: CellAlign | undefined, ss: Span[], src?: string | null) => h(tag, "", align != null && align !== "auto" ? { "data-align": align } : null, ...spans(ss, src));

function table(p: Table, src?: string | null): ReactNode {
  const row = (tag: "th" | "td", cells: Span[][]) => h("tr", "", null, ...cells.map((c, i) => cell(tag, p.align?.[i], c, src)));
  return h("div", "ptable", null, h("table", "", null, h("thead", "", null, row("th", p.head)), h("tbody", "", null, ...p.rows.map((r) => row("td", r)))));
}

function code(p: Code, th: boolean, streaming: boolean, block: string | null | undefined): ReactNode {
  const numbered = p.first != null || p.line != null || p.mark != null;
  return createElement(CodeBox, {
    text: p.text,
    lang: p.lang,
    boxClass: "pcode",
    headClass: "pcode-h",
    labelClass: "pcode-l",
    fold: p.fold,
    highlight: p.highlight,
    streaming,
    gutter: numbered ? { first: p.first, line: p.line, mark: p.mark, block } : undefined,
    th,
  });
}

function part(p: Part, th: boolean, streaming: boolean, src: string | null | undefined, block?: string | null): ReactNode {
  switch (p.part) {
    case "heading":
      return h(`h${Math.min(6, Math.max(1, p.level))}`, "", null, ...spans(p.spans, src));
    case "para":
      return h("p", "", null, ...spans(p.spans, src));
    case "quote":
      return h("blockquote", "", null, ...spans(p.spans, src));
    case "list":
      return list(p, src);
    case "table":
      return table(p, src);
    case "code":
      return code(p, th, streaming, block);
    case "rule":
      return h("hr", "", null);
  }
}

const PartView = memo(function PartView({ p, th, streaming, src, block }: { p: Part; th: boolean; streaming: boolean; src: string | null | undefined; block: string | null | undefined }) {
  return part(p, th, streaming, src, block);
});

export function prose({ b, hooks }: V<Text>) {
  const th = useContext(Cx).locale.lang === "th";
  const streaming = !!b.streaming;
  const attrs: Attrs = { ...hooks, ...rhythmAttrs(b.rhythm), ...(streaming ? { "aria-busy": "true" } : null) };
  return h("div", "prose", attrs, ...(b.parts ?? []).map((p, i) => createElement(PartView, { key: i, p, th, streaming, src: b.sources, block: b.id })));
}
