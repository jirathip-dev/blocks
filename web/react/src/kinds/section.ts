import { useContext, useLayoutEffect, useRef } from "react";
import type { Section } from "../../../src/core/index.ts";
import { colStyle, grip } from "../../../src/columns.ts";
import { Cx } from "../act.ts";
import { kids } from "../block.ts";
import { btn, type V } from "../draw.ts";
import { h } from "../h.ts";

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
  const flip = () => void cx.act({ action: "fold", block: b.id, values: { open: !open } });
  const said = open === null ? b.header : btn(b.header, "sf", undefined, "fold", { "aria-expanded": String(open), onClick: flip }, false, "as-header-label");
  const head = b.header ? h("h3", `sh ${open === null ? "as-header-label " : ""}${SH[k] ?? ""}`, null, said) : null;
  const col = b.column;
  const at = col ? { ...hooks, style: colStyle(col) } : hooks;
  const cls = b.columns ? "sec cl" : "sec";
  if (open === false) return h("section", cls, { ...at, ref }, head);
  const body = b.columns ? [h("div", "cols", null, ...kids(b.blocks))] : kids(b.blocks);
  return h("section", cls, { ...at, ref }, head, ...body, b.footer ? h("p", "m foot", null, b.footer) : null);
}
