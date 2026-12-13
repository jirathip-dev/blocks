import { useContext, useLayoutEffect, useRef } from "react";
import type { Section } from "../../../src/core/index.ts";
import { secClass } from "../../../src/core/kind/section.ts";
import { colStyle, grip } from "../../../src/columns.ts";
import { counted, handles, laid } from "../../../src/board.ts";
import { Cx } from "../act.ts";
import { kids } from "../block.ts";
import { btn, type V } from "../draw.ts";
import { h } from "../h.ts";
import { pressed } from "../chrome.ts";

const GROUP: Record<string, string> = { waiting: "needs", blocked: "needs", asleep: "idle", in: "working" };
const SH: Record<string, string> = { needs: "r", working: "g" };

export function section({ b, hooks }: V<Section>) {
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
  const body = b.columns ? [h("div", "cols", null, ...kids(b.blocks))] : kids(b.blocks);
  return h("section", cls, { ...at, ref }, bar, head, ...body, b.footer ? h("p", "m foot", null, b.footer) : null, foot);
}
