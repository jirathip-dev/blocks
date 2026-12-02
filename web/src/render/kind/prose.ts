import type { Append } from "../../core/kind/prose.ts";
import type { Part, Prose, Span } from "../../gen/types.ts";
import { linkable } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { el, h } from "../dom.ts";

const MARKS = [["code", "code"], ["i", "italic"], ["b", "bold"]] as const;
const HEADS = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;

const spans = (ss: Span[]): Node[] =>
  ss.map((s) => {
    let n: Node = document.createTextNode(s.text);
    for (const [tag, k] of MARKS) if (s[k]) n = h(tag, "", n);
    return s.link != null && linkable(s.link) ? Object.assign(h("a", "", n), { href: s.link }) : n;
  });

type Code = Extract<Part, { part: "code" }>;

const pre = (p: Code, text: string) => h("pre", "", h("code", p.lang != null ? `lang-${p.lang}` : "", text));

function code(p: Code, key: string, c?: Ctx): HTMLElement {
  const lines = p.text.split("\n");
  const n = p.fold ?? lines.length;
  const e = lines.length > n ? h("div", "pfolded", pre(p, lines.slice(0, n).join("\n")), rest(p, lines.slice(n), lines.length, key, c)) : pre(p, p.text);
  if (p.fold != null) e.dataset["fold"] = "";
  return e;
}

function rest(p: Code, tail: string[], all: number, key: string, c?: Ctx): HTMLElement {
  const more = h("details", "", h("summary", "pfold", `Show all ${all} lines`), pre(p, tail.join("\n")));
  more.open = c?.open.has(key) ?? false;
  more.ontoggle = () => (more.open ? c?.open.add(key) : c?.open.delete(key));
  return more;
}

function part(p: Part, key = "", c?: Ctx): HTMLElement {
  switch (p.part) {
    case "heading":
      return h(HEADS[Math.min(6, Math.max(1, p.level)) - 1] ?? "h2", "", ...spans(p.spans));
    case "para":
      return h("p", "", ...spans(p.spans));
    case "quote":
      return h("blockquote", "", ...spans(p.spans));
    case "list":
      return h(p.ordered ? "ol" : "ul", "", ...p.items.map((i) => h("li", "", ...spans(i))));
    case "code":
      return code(p, key, c);
    case "rule":
      return el("hr");
  }
}

export function prose(b: Prose, c: Ctx): HTMLElement {
  const e = h("div", "prose", ...b.parts.map((p, i) => part(p, `fold:${b.id ?? ""}:${i}`, c)));
  if (b.streaming) e.setAttribute("aria-busy", "true");
  return e;
}

const last = (n: Node | null): Text | null => (n instanceof Text ? n : n?.lastChild ? last(n.lastChild) : null);

/// Grows a drawn prose `el` by an `append` in place: the parts before `keep` and every text node but the last stay; false when it cannot.
export function grow(el: HTMLElement, op: Append): boolean {
  if (el.querySelector("[data-fold]") || op.parts?.some((p) => p.part === "code" && p.fold != null)) return false;
  if (op.keep != null) {
    if (op.keep > el.children.length) return false;
    while (el.children.length > op.keep) el.lastElementChild?.remove();
  }
  el.append(...(op.parts ?? []).map((p) => part(p)));
  const t = op.text ? last(el.lastElementChild) : null;
  if (t) t.data += op.text;
  return !op.text || t !== null;
}
