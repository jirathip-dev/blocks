import { createElement, type ReactNode, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { secs } from "../../../src/core/clock.ts";
import { type Section, sourceIndexMap, traceSummary } from "../../../src/core/index.ts";
import { phoneTabs, secClass } from "../../../src/core/kind/section.ts";
import { colStyle, grip } from "../../../src/columns.ts";
import { counted, handles, laid } from "../../../src/board.ts";
import { type Ctx, Cx } from "../act.ts";
import { Block, kids } from "../block.ts";
import { btn, SourceIndexContext, type V } from "../draw.ts";
import { h } from "../h.ts";
import { pressed } from "../chrome.ts";
import { shutOver } from "../../../src/cite.ts";
import { device } from "../device.ts";
import { holder, layer, useBackdrop } from "../backdrop.ts";

const GROUP: Record<string, string> = { waiting: "needs", blocked: "needs", asleep: "idle", in: "working" };
const SH: Record<string, string> = { needs: "r", working: "g" };

function TraceSection({ b, hooks }: V<Section>) {
  const [open, setOpen] = useState(() => b.fold?.open === true);
  const [, tick] = useState(0);
  const summary = traceSummary(b.blocks, b.header);
  useEffect(() => {
    if (!summary.live || b.header) return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [summary.live, b.header]);
  const live = summary.live && !b.header ? traceSummary(b.blocks, b.header, (iso) => secs(iso) * 1000) : summary;
  const prefix = summary.live && !b.header && live.lead.startsWith(summary.lead);
  const leadText = prefix ? summary.lead : live.lead;
  const extra = prefix ? live.lead.slice(summary.lead.length) : "";
  const col = b.column;
  const at = col ? { ...hooks, style: colStyle(col) } : hooks;
  const cls = `${secClass(b)} tr-sec`;
  const head = h(
    "button",
    "tr-head",
    { type: "button", "aria-label": live.full, "aria-expanded": String(open), onClick: () => setOpen((o) => !o) },
    h("i", "tr-g", { "data-state": summary.state, "aria-hidden": "true" }, summary.glyph),
    h("span", "tr-sum", null, leadText, extra ? h("span", "tr-live", null, extra) : null, summary.meta ? h("span", "tr-meta", null, summary.meta) : null),
    h("span", "tr-chev", { "aria-hidden": "true" }, "›"),
  );
  const list = open
    ? createElement(SourceIndexContext.Provider, { value: sourceIndexMap(b.blocks) }, h("div", "tr-list", null, ...kids(b.blocks)))
    : null;
  return h("section", cls, at, head, list, b.footer ? h("p", "m foot", null, b.footer) : null);
}

export function section({ b, hooks }: V<Section>) {
  if (b.look === "trace") return createElement(TraceSection, { b, hooks });
  if (b.frame === "window" || b.frame === "phone") return device({ b, hooks });
  return plain({ b, hooks });
}

function tabbed(b: Section, cx: Ctx, tabs: ReturnType<typeof phoneTabs>): ReactNode[] {
  const pick = (t: (typeof tabs)[number]) =>
    h("button", "", { key: t.id, type: "button", "aria-pressed": t.selected, "data-action": "fold", onClick: () => void cx.act({ action: "fold", block: b.id, values: { tab: t.id } }) }, h("span", "as-button-label", null, t.label));
  const panes = tabs.map((t, i) => createElement(Block, { key: t.id, b: b.blocks[i] ?? {}, pane: t.selected ? undefined : "off" }));
  return [h("div", "col-tabs", { role: "group", "aria-label": b.header ?? b.id }, ...tabs.map(pick)), h("div", "cols", null, ...panes)];
}

function body(b: Section, cx: Ctx): ReactNode[] {
  const tabs = phoneTabs(b);
  if (tabs.length) return tabbed(b, cx, tabs);
  return b.columns ? [h("div", "cols", null, ...kids(b.blocks))] : kids(b.blocks);
}

function plain({ b, hooks }: V<Section>) {
  const cx = useContext(Cx);
  const w = (b.header ?? "").split(" ")[0] ?? "";
  const k = GROUP[w] ?? w;
  const open = b.fold?.open ?? null;
  const ref = useRef<HTMLElement>(null);
  const act = useRef(cx.act);
  act.current = cx.act;
  useLayoutEffect(() => {
    const s = ref.current;
    if (!s || !b.stretch || open === false) return;
    const before = new Set(s.children);
    grip(s, b, { act: (a) => act.current({ action: a.action, block: a.block ?? undefined, values: a.values }) });
    return () => Array.from(s.children).forEach((n) => before.has(n) || n.remove());
  }, [b, open]);
  useLayoutEffect(() => {
    if (ref.current) shutOver(ref.current, open === false ? b.blocks : null);
  }, [b.blocks, open]);
  useBackdrop(ref, b.backdrop);
  const lanes = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = lanes.current;
    const g = b.move;
    if (!row || !g) return;
    return handles(row, b, g, { act: (a) => act.current({ action: a.action, block: a.block ?? undefined, values: a.values }) });
  }, [b]);
  const flip = () => void cx.act({ action: "fold", block: b.id, values: { open: !open } });
  const said = open === null ? b.header : btn(b.header, "sf", undefined, "fold", { "aria-expanded": String(open), onClick: flip }, false, "as-header-label");
  const head = b.header ? h("h3", `sh ${open === null ? "as-header-label " : ""}${SH[k] ?? ""}`, null, said) : null;
  const col = b.column;
  const at = col ? { ...hooks, style: colStyle(col) } : hooks;
  const cls = secClass(b);
  const bar = b.bar?.length ? h("div", "sbar", null, ...b.bar.map((a) => pressed(a, "scr-rnd", cx, true))) : null;
  const foot = b.foot ? h("div", "sfoot", null, pressed(b.foot.profile, "sfp", cx), pressed(b.foot.quick, "scr-rnd", cx, true)) : null;
  if (open === false) return h("section", cls, { ...at, ref }, bar, head);
  if (b.move) {
    const row = laid(b, {}).map((l) =>
      h("div", "lane", { key: l.id, "data-lane": l.id, "data-block": "section", "data-id": l.id, role: "region", "aria-label": l.header }, h("h4", "lh", null, h("span", "", null, l.header), h("span", "ln", { "aria-label": counted(l.cards.length) }, String(l.cards.length))), h("div", "lc", l.list ? { "data-block": "list", "data-id": l.list, role: "group", "aria-label": l.list } : null, ...(l.cards.length ? kids(l.cards) : [h("p", "empty", null, l.empty)]))),
    );
    return h("section", cls, { ...at, ref }, head, h("div", "lanes", { ref: lanes }, ...row));
  }
  return h("section", holder(cls, b.backdrop), { ...at, ref }, layer(b.backdrop), bar, head, ...body(b, cx), b.footer ? h("p", "m foot", null, b.footer) : null, foot);
}
