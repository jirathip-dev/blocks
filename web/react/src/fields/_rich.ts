import { type ReactNode, useLayoutEffect, useRef } from "react";
import { listed, marked, plain, type Typed } from "../../../src/core/field/rich.ts";
import type { Locale } from "../../../src/core/index.ts";
import { md } from "../draw.ts";
import { h } from "../h.ts";
import { word } from "./_view.ts";

const tools: [string, string, (v: Typed) => Typed][] = [
  ["bold", "B", (v) => marked(v, "**")],
  ["italic", "I", (v) => marked(v, "*")],
  ["underline", "U", (v) => marked(v, "<ins>", "</ins>")],
  ["bullets", "•", (v) => listed(v, false)],
  ["numbers", "1.", (v) => listed(v, true)],
  ["plain", "⌫", plain],
];

const listTag = (match: RegExpExecArray | null) => {
  if (!match) return "p";
  return match[1] ? "ul" : "ol";
};

export function formatted(value: string, locale: Locale) {
  const output: ReactNode[] = [];
  let group = "";
  let items: ReactNode[] = [];
  const flush = () => {
    if (items.length) output.push(h(group, "", null, ...items));
    items = [];
  };
  for (const line of value.split("\n")) {
    const match = /^\s*(?:([-*+])|\d+[.)])\s+(.*)$/.exec(line);
    const tag = listTag(match);
    if (tag !== group || !line.trim()) flush();
    group = tag;
    if (!line.trim()) continue;
    const pieces = (match?.[2] ?? line).split(/(<ins>.*?<\/ins>|\*\*[^*]+\*\*|\*[^*]+\*)/g).flatMap((s, i) => {
      if (i % 2 === 0 || s.startsWith("**")) return md(s, false, locale.lang === "th");
      const under = s.startsWith("<ins>");
      return [h(under ? "ins" : "i", "", null, ...md(under ? s.slice(5, -6) : s.slice(1, -1), false, locale.lang === "th"))];
    });
    if (match) items.push(h("li", "", null, ...pieces));
    else {
      if (items.length) items.push(h("br", "", null));
      items.push(...pieces);
    }
  }
  flush();
  return h("div", "rtv", null, ...output);
}

type Props = { locale: Locale; attrs: Record<string, unknown>; value: string; put: (s: string) => void; rich: boolean; hidden?: boolean };

export function Editor({ locale, attrs, value, put, rich, hidden }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const selection = useRef<Typed | null>(null);
  useLayoutEffect(() => {
    const e = ref.current;
    if (!e || hidden) return;
    const at = selection.current;
    if (at) {
      e.focus();
      e.setSelectionRange(at.start, at.end);
      selection.current = null;
    }
    e.style.height = "auto";
    if (e.offsetHeight) e.style.height = `${Math.min(e.scrollHeight + e.offsetHeight - e.clientHeight, e.offsetHeight * 2)}px`;
  }, [value, hidden]);
  const bar = rich ? h("span", "rtb", { role: "toolbar", "aria-label": word({ locale }, "format") }, ...tools.map(([key, face, edit]) => h("button", `rtk rt-${key}`, {
    type: "button", key, "aria-label": word({ locale }, key),
    onMouseDown: (e: MouseEvent) => e.preventDefault(),
    onClick: () => {
      const t = ref.current;
      if (!t) return;
      const result = edit({ value, start: t.selectionStart, end: t.selectionEnd });
      if (t.maxLength >= 0 && result.value.length > t.maxLength) return;
      selection.current = result;
      put(result.value);
    },
  }, face))) : null;
  return h("span", "ml rt", { hidden }, bar, h("textarea", "", { ...attrs, value, ref, onChange: (e: { target: HTMLTextAreaElement }) => put(e.target.value) }));
}
