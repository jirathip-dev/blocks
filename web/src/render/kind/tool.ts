import { secs } from "../../core/clock.ts";
import { formatDurationMs, glyph as glyphOf, highlightSet, traceItemGlyph } from "../../core/kind/message.ts";
import type { Tool } from "../../gen/types.ts";
import { acts, sends, urlOf } from "../act.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { el, h, href } from "../dom.ts";
import { settled } from "../settled.ts";
import { codeLines, copyWord, wireCodeWrap, wireCopy } from "../text.ts";

const sourceStack: Array<{ n: number }> = [];

/// Scope sequential 1-based source citation numbering for a trace rail.
export function withSourceCounter<T>(fn: () => T): T {
  sourceStack.push({ n: 0 });
  try {
    return fn();
  } finally {
    sourceStack.pop();
  }
}

function nextSourceIndex(): number {
  const top = sourceStack[sourceStack.length - 1];
  if (!top) return 1;
  top.n += 1;
  return top.n;
}

function summarySpan(b: Tool, host: HTMLElement): HTMLElement {
  const base = b.summary ?? "";
  const dur = b.duration_ms != null ? formatDurationMs(b.duration_ms) : "";
  const text = base && dur ? `${base} · ${dur}` : base || dur;
  const s = h("span", "tos b-tool__summary", text);
  if (b.state === "running" && b.since && b.duration_ms == null) {
    const live = h("span", "tr-live");
    const since = b.since;
    const tick = () => {
      const sec = secs(since);
      live.textContent = sec > 0 ? `${text ? " · " : ""}${formatDurationMs(sec * 1000)}` : "";
    };
    tick();
    const timer = setInterval(() => (host.isConnected ? tick() : clearInterval(timer)), 1000);
    s.append(live);
  }
  return s;
}

function toolBodyBox(b: Tool, body: string, c: Ctx): HTMLElement {
  const th = c.locale?.lang === "th";
  const hl = highlightSet(b.highlight);
  const cpy = h("button", "cpy", h("span", "ctl-pill as-button-label", copyWord("copy", th)));
  cpy.type = "button";
  const head = h("div", "tob-h", h("span", "tob-l", "output"), cpy);
  const pre = hl.size ? h("pre", "tob b-tool__body", codeLines(body, "", hl, 1)) : h("pre", "tob b-tool__body", body);
  const box = h("div", "tob-box", head, pre);
  wireCopy(box, th);
  wireCodeWrap(box, head);
  return box;
}

function stepGlyph(state: string, doneGlyph: string): string {
  if (state === "running") return "↻";
  if (state === "failed") return "✕";
  return doneGlyph;
}

function drawThought(b: Tool, c: Ctx): HTMLElement {
  const body = b.body?.length ? b.body : null;
  const hasBlocks = (b.blocks?.length ?? 0) > 0;
  const opens = body != null || hasBlocks;
  const t = el("div", `tol tr-thought${opens ? " has" : ""}`);
  if (b.state === "running") t.setAttribute("aria-busy", "true");
  const g = h("i", "tog", stepGlyph(b.state, "◦"));
  g.setAttribute("aria-hidden", "true");
  const parts = [g, h("span", "ton b-tool__name", b.name), summarySpan(b, t)];
  if (!opens) {
    t.append(h("div", "toh", ...parts));
    return t;
  }
  const key = `tool:${b.id ?? b.name}`;
  const shutKey = `tool-shut:${b.id ?? b.name}`;
  const defaultOpen = body != null && !hasBlocks;
  const head = h("button", "toh", ...parts, h("span", "toc", "›"));
  head.type = "button";
  head.setAttribute("aria-label", b.name);
  let shown: HTMLElement[] = [];
  const show = () => {
    const open = isDefaultOpen(c.open, key, shutKey, defaultOpen);
    head.setAttribute("aria-expanded", String(open));
    shown.forEach((n) => n.remove());
    shown = [];
    if (open) {
      if (body != null) shown.push(h("p", "tr-thought-body", body));
      if (hasBlocks) shown.push(h("div", "tov", ...kids(b.blocks, c)));
      head.after(...shown);
    }
  };
  head.onclick = () => {
    flipDefaultOpen(c.open, key, shutKey, defaultOpen);
    show();
  };
  t.append(head);
  show();
  return t;
}

export function isDefaultOpen(open: Set<string>, key: string, shutKey: string, defaultOpen: boolean): boolean {
  return open.has(key) || (defaultOpen && !open.has(shutKey));
}

export function flipDefaultOpen(open: Set<string>, key: string, shutKey: string, defaultOpen: boolean): void {
  if (isDefaultOpen(open, key, shutKey, defaultOpen)) {
    open.delete(key);
    if (defaultOpen) open.add(shutKey);
  } else {
    open.add(key);
    open.delete(shutKey);
  }
}

function drawSource(b: Tool, c: Ctx): HTMLElement {
  const idx = nextSourceIndex();
  const t = el("div", "tol tr-source");
  const badge = h("i", "tr-src-idx", String(idx));
  badge.setAttribute("aria-hidden", "true");
  const parts: HTMLElement[] = [badge, h("span", "tr-src-title b-tool__name", b.name)];
  if (b.summary) parts.push(h("span", "tr-src-meta b-tool__summary", b.summary));
  const tap = b.tap;
  if (tap) {
    const ext = h("span", "tr-src-ext", "↗");
    ext.setAttribute("aria-hidden", "true");
    parts.push(ext);
    const url = urlOf(tap);
    const go = url ? href(el("a", "tr-src-btn"), url) : Object.assign(el("button", "tr-src-btn"), { type: "button" });
    go.setAttribute("aria-label", `Source ${idx}: ${b.name}`);
    if (!url) acts(go, sends(tap)).onclick = () => c.tap(tap);
    go.append(...parts);
    t.append(go);
  } else {
    t.append(h("div", "tr-src-btn", ...parts));
  }
  return t;
}

function drawPlan(b: Tool): HTMLElement {
  const t = el("div", "tol tr-plan");
  if (b.state === "running") t.setAttribute("aria-busy", "true");
  const g = h("i", "tog", stepGlyph(b.state, "☑"));
  g.setAttribute("aria-hidden", "true");
  const items = b.items ?? [];
  const done = items.filter((i) => i.state === "done").length;
  const summary = items.length ? `${done}/${items.length}` : (b.summary ?? "");
  t.append(h("div", "toh", g, h("span", "ton b-tool__name", b.name), h("span", "tos b-tool__summary", summary)));
  if (items.length) {
    const ul = h(
      "ul",
      "tr-plan-list",
      ...items.map((item) => {
        const mark = h("i", "tr-plan-mark", traceItemGlyph(item.state));
        mark.setAttribute("aria-hidden", "true");
        const li = h("li", "tr-plan-item", mark, h("span", "", item.label));
        li.dataset["state"] = item.state;
        return li;
      }),
    );
    t.append(ul);
  }
  return t;
}

export function tool(b: Tool, c: Ctx): HTMLElement {
  if (b.kind === "thought") return drawThought(b, c);
  if (b.kind === "source") return drawSource(b, c);
  if (b.kind === "plan") return drawPlan(b);
  const opens = b.body != null || b.blocks != null;
  const t = el("div", `tol${opens ? " has" : ""}`);
  if (b.state === "running") t.setAttribute("aria-busy", "true");
  const glyph = h("i", "tog", glyphOf(b.state));
  glyph.setAttribute("aria-hidden", "true");
  const parts = [glyph, h("span", "ton b-tool__name", b.name), summarySpan(b, t)];
  if (!opens) {
    t.append(h("div", "toh", ...parts));
    return settled(t, b.settled, c, b.id);
  }
  const key = `tool:${b.id ?? b.name}`;
  const head = h("button", "toh", ...parts, h("span", "toc", "›"));
  head.type = "button";
  head.setAttribute("aria-label", b.name);
  let shown: HTMLElement | null = null;
  const show = () => {
    const open = c.open.has(key);
    head.setAttribute("aria-expanded", String(open));
    shown?.remove();
    shown = open ? h("div", "tov", ...(b.body != null ? [toolBodyBox(b, b.body, c)] : []), ...kids(b.blocks, c)) : null;
    if (shown) head.after(shown);
  };
  head.onclick = () => (c.open.has(key) ? c.open.delete(key) : c.open.add(key), show());
  t.append(head);
  show();
  return settled(t, b.settled, c, b.id);
}
