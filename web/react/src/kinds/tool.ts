import { createElement, useContext, useEffect, useState } from "react";
import { secs } from "../../../src/core/clock.ts";
import { formatDurationMs, glyph, type Tool, traceItemGlyph } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { kids } from "../block.ts";
import { CodeBox, out, sends, SourceIndexContext, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";
import { settled } from "../settled.ts";

function useLiveSeconds(active: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setN((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [active]);
  return n;
}

function summaryText(b: Tool): { base: string; live: string } {
  const base = b.summary ?? "";
  const dur = b.duration_ms != null ? formatDurationMs(b.duration_ms) : "";
  const text = base && dur ? `${base} · ${dur}` : base || dur;
  if (b.state === "running" && b.since && b.duration_ms == null) {
    const s = secs(b.since);
    return { base: text, live: s > 0 ? `${text ? " · " : ""}${formatDurationMs(s * 1000)}` : "" };
  }
  return { base: text, live: "" };
}

function stepGlyph(state: string, doneGlyph: string): string {
  if (state === "running") return "↻";
  if (state === "failed") return "✕";
  return doneGlyph;
}

function ThoughtStep({ b, hooks }: V<Tool>) {
  const body = b.body?.length ? b.body : null;
  const hasBlocks = (b.blocks?.length ?? 0) > 0;
  const opens = body != null || hasBlocks;
  const [open, setOpen] = useState(() => body != null && !hasBlocks);
  useLiveSeconds(b.state === "running" && !!b.since && b.duration_ms == null);
  const attrs = { ...hooks, ...(b.state === "running" ? { "aria-busy": "true" } : null) };
  const g = stepGlyph(b.state, "◦");
  const sum = summaryText(b);
  const parts = [
    h("i", "tog", { key: "g", "aria-hidden": "true" }, g),
    h("span", "ton b-tool__name", { key: "n" }, b.name),
    h("span", "tos b-tool__summary", { key: "s" }, sum.base, sum.live ? h("span", "tr-live", { key: "l" }, sum.live) : null),
  ];
  if (!opens) return h("div", "tol tr-thought", attrs, h("div", "toh", null, ...parts));
  const head = h("button", "toh", { type: "button", "aria-label": b.name, "aria-expanded": String(open), onClick: () => setOpen((o) => !o) }, ...parts, h("span", "toc", { key: "c" }, "›"));
  return h("div", "tol tr-thought has", attrs, head, open && body != null ? h("p", "tr-thought-body", null, body) : null, open && hasBlocks ? h("div", "tov", null, ...kids(b.blocks)) : null);
}

function SourceStep({ b, hooks }: V<Tool>) {
  const cx = useContext(Cx);
  const idx = useContext(SourceIndexContext).get(b) ?? 1;
  const parts = [
    h("i", "tr-src-idx", { key: "i", "aria-hidden": "true" }, String(idx)),
    h("span", "tr-src-title b-tool__name", { key: "n" }, b.name),
    b.summary ? h("span", "tr-src-meta b-tool__summary", { key: "s" }, b.summary) : null,
  ];
  const tap = b.tap;
  if (!tap) return h("div", "tol tr-source", hooks, h("div", "tr-src-btn", null, ...parts));
  const ext = h("span", "tr-src-ext", { key: "e", "aria-hidden": "true" }, "↗");
  const url = urlOf(tap);
  const label = `Source ${idx}: ${b.name}`;
  const go = url
    ? h("a", "tr-src-btn", { ...out(url), "aria-label": label }, ...parts, ext)
    : h("button", "tr-src-btn", { type: "button", "data-action": sends(tap), "aria-label": label, onClick: () => cx.tap(tap) }, ...parts, ext);
  return h("div", "tol tr-source", hooks, go);
}

function PlanStep({ b, hooks }: V<Tool>) {
  const attrs = { ...hooks, ...(b.state === "running" ? { "aria-busy": "true" } : null) };
  const items = b.items ?? [];
  const done = items.filter((i) => i.state === "done").length;
  const summary = items.length ? `${done}/${items.length}` : (b.summary ?? "");
  const g = stepGlyph(b.state, "☑");
  const head = h("div", "toh", null, h("i", "tog", { "aria-hidden": "true" }, g), h("span", "ton b-tool__name", null, b.name), h("span", "tos b-tool__summary", null, summary));
  const list = items.length
    ? h(
        "ul",
        "tr-plan-list",
        null,
        ...items.map((item, i) =>
          h("li", "tr-plan-item", { key: i, "data-state": item.state }, h("i", "tr-plan-mark", { "aria-hidden": "true" }, traceItemGlyph(item.state)), h("span", "", null, item.label)),
        ),
      )
    : null;
  return h("div", "tol tr-plan", attrs, head, list);
}

function StandardTool({ b, hooks }: V<Tool>) {
  const th = useContext(Cx).locale.lang === "th";
  const [open, setOpen] = useState(false);
  useLiveSeconds(b.state === "running" && !!b.since && b.duration_ms == null);
  const attrs = { ...hooks, ...(b.state === "running" ? { "aria-busy": "true" } : null) };
  const sum = summaryText(b);
  const parts = [
    h("i", "tog", { key: "g", "aria-hidden": "true" }, glyph(b.state)),
    h("span", "ton b-tool__name", { key: "n" }, b.name),
    h("span", "tos b-tool__summary", { key: "s" }, sum.base, sum.live ? h("span", "tr-live", { key: "l" }, sum.live) : null),
  ];
  if (b.body == null && b.blocks == null) return h("div", "tol", attrs, ...settled(b.settled, [h("div", "toh", null, ...parts)]));
  const head = h("button", "toh", { type: "button", "aria-label": b.name, "aria-expanded": String(open), onClick: () => setOpen((o) => !o) }, ...parts, h("span", "toc", { key: "c" }, "›"));
  const body =
    b.body != null
      ? createElement(CodeBox, {
          key: "b",
          text: b.body,
          label: "output",
          boxClass: "tob-box",
          headClass: "tob-h",
          labelClass: "tob-l",
          preClass: "tob b-tool__body",
          highlight: b.highlight,
          th,
        })
      : null;
  return h("div", "tol has", attrs, ...settled(b.settled, [head, open ? h("div", "tov", { key: "v" }, body, ...kids(b.blocks)) : null]));
}

export function tool(props: V<Tool>) {
  if (props.b.kind === "thought") return createElement(ThoughtStep, props);
  if (props.b.kind === "source") return createElement(SourceStep, props);
  if (props.b.kind === "plan") return createElement(PlanStep, props);
  return createElement(StandardTool, props);
}
