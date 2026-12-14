import { type Append, codeFold, proseRhythm } from "../../core/kind/prose.ts";
import { highlightSet } from "../../core/kind/message.ts";
import type { CellAlign, Part, ProseRhythm, Span, Text as TextBlock } from "../../gen/types.ts";
import { linkable } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { el, h, kbds } from "../dom.ts";
import { codeLines, copyWord, wireCodeWrap, wireCopy } from "../text.ts";

export function applyRhythm(e: HTMLElement, rhythm: ProseRhythm | null | undefined): void {
  const { preset, vars } = proseRhythm(rhythm);
  if (preset) e.dataset["rhythm"] = preset;
  if (vars) for (const [k, v] of Object.entries(vars)) e.style.setProperty(k, v);
}

const MARKS = [["code", "code"], ["i", "italic"], ["b", "bold"], ["s", "strike"]] as const;
const HEADS = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;

const leaf = (s: Span): Node =>
  s.image != null && linkable(s.image) ? Object.assign(el("img", "pimg"), { src: s.image, alt: s.text, loading: "lazy" }) : document.createTextNode(s.text);

const spans = (ss: Span[]): Node[] =>
  ss.map((s) => {
    if (s.check != null) return Object.assign(el("input"), { type: "checkbox", checked: s.check, disabled: true });
    if (s.kbd?.length) return kbds(s.kbd, undefined, s.text || undefined);
    let n = leaf(s);
    for (const [tag, k] of MARKS) if (s[k]) n = h(tag, "", n);
    return s.link != null && linkable(s.link) ? Object.assign(h("a", "", n), { href: s.link }) : n;
  });

type Code = Extract<Part, { part: "code" }>;
type List = Extract<Part, { part: "list" }>;
type Table = Extract<Part, { part: "table" }>;

const li = (i: Span[]) => (i[0]?.check != null ? h("li", "task", h("label", "", ...spans(i))) : h("li", "", ...spans(i)));

function list(p: List): HTMLElement {
  const items = p.items.map(li);
  const e = p.ordered ? Object.assign(h("ol", "", ...items), p.start != null ? { start: p.start } : {}) : h("ul", "", ...items);
  if (p.depth) e.dataset["depth"] = String(p.depth);
  return e;
}

function cell(tag: "th" | "td", align: CellAlign | undefined, ss: Span[]): HTMLElement {
  const c = h(tag, "", ...spans(ss));
  if (align != null && align !== "auto") c.dataset["align"] = align;
  return c;
}

function table(p: Table): HTMLElement {
  const row = (tag: "th" | "td", cells: Span[][]) => h("tr", "", ...cells.map((c, i) => cell(tag, p.align?.[i], c)));
  return h("div", "ptable", h("table", "", h("thead", "", row("th", p.head)), h("tbody", "", ...p.rows.map((r) => row("td", r)))));
}

const pre = (p: Code, text: string, hl: ReadonlySet<number>, startLine: number) =>
  h("pre", "", codeLines(text, p.lang ? `lang-${p.lang}` : "", hl, startLine));

const thai = new WeakSet<HTMLElement>();

function copyButton(th: boolean): HTMLElement {
  const b = h("button", "cpy", h("span", "ctl-pill as-button-label", copyWord("copy", th)));
  b.type = "button";
  return b;
}

function code(p: Code, key: string, c?: Ctx, th = c?.locale?.lang === "th", streaming = false): HTMLElement {
  const hl = highlightSet(p.highlight);
  const head = h("div", "pcode-h", ...(p.lang ? [h("span", "pcode-l", p.lang)] : []), copyButton(th));
  const lines = p.text.split("\n");
  const n = codeFold(p.fold, lines.length, streaming);
  const e =
    n != null
      ? h("div", "pcode pfolded", head, pre(p, lines.slice(0, n).join("\n"), hl, 1), rest(p, lines.slice(n), lines.length, hl, n + 1, key, c))
      : h("div", "pcode", head, pre(p, p.text, hl, 1));
  if (p.fold != null && p.fold > 0) e.dataset["fold"] = "";
  wireCopy(e, th);
  wireCodeWrap(e, head);
  return e;
}

function rest(p: Code, tail: string[], all: number, hl: ReadonlySet<number>, startLine: number, key: string, c?: Ctx): HTMLElement {
  const more = h("details", "", h("summary", "pfold", `Show all ${all} lines`), pre(p, tail.join("\n"), hl, startLine));
  more.open = c?.open.has(key) ?? false;
  more.ontoggle = () => (more.open ? c?.open.add(key) : c?.open.delete(key));
  return more;
}

function part(p: Part, key = "", c?: Ctx, th = c?.locale?.lang === "th", streaming = false): HTMLElement {
  switch (p.part) {
    case "heading":
      return h(HEADS[Math.min(6, Math.max(1, p.level)) - 1] ?? "h2", "", ...spans(p.spans));
    case "para":
      return h("p", "", ...spans(p.spans));
    case "quote":
      return h("blockquote", "", ...spans(p.spans));
    case "list":
      return list(p);
    case "code":
      return code(p, key, c, th, streaming);
    case "rule":
      return el("hr");
    case "table":
      return table(p);
  }
}

export function prose(b: TextBlock, c: Ctx): HTMLElement {
  const streaming = !!b.streaming;
  const e = h("div", "prose", ...(b.parts ?? []).map((p, i) => part(p, `fold:${b.id ?? ""}:${i}`, c, c.locale?.lang === "th", streaming)));
  if (c.locale?.lang === "th") thai.add(e);
  if (streaming) e.setAttribute("aria-busy", "true");
  applyRhythm(e, b.rhythm);
  return e;
}

const last = (n: Node | null): Text | null => (n instanceof Text ? n : n?.lastChild ? last(n.lastChild) : null);

const codeBlocksGrow = (p: Part, streaming: boolean): boolean =>
  p.part === "code" &&
  ((p.fold != null && p.fold > 0) ||
    (p.highlight?.length ?? 0) > 0 ||
    (!streaming && codeFold(p.fold, p.text.split("\n").length, false) != null));

const canGrow = (el: HTMLElement, op: Append, streaming: boolean): boolean =>
  !el.querySelector("[data-fold], .clns") &&
  !(op.parts?.some((p) => codeBlocksGrow(p, streaming)) ?? false) &&
  (streaming || !op.text || !el.lastElementChild?.classList.contains("pcode"));

const isThai = (el: HTMLElement, c?: Ctx): boolean =>
  c?.locale?.lang === "th" || thai.has(el) || (el.closest("[lang]")?.getAttribute("lang")?.startsWith("th") ?? false);

/// Grows a drawn prose `el` by an `append` in place: the parts before `keep` and every text node but the last stay; false when it cannot.
export function grow(el: HTMLElement, op: Append, c?: Ctx): boolean {
  const streaming = el.getAttribute("aria-busy") === "true";
  if (!canGrow(el, op, streaming)) return false;
  if (op.keep != null) {
    if (op.keep > el.children.length) return false;
    while (el.children.length > op.keep) el.lastElementChild?.remove();
  }
  const th = isThai(el, c);
  el.append(...(op.parts ?? []).map((p) => part(p, "", c, th, streaming)));
  const t = op.text ? last(el.lastElementChild) : null;
  if (t) t.data += op.text;
  return !op.text || t !== null;
}
