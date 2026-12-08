import { useContext } from "react";
import type { Section } from "../../../src/core/index.ts";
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
  const flip = () => void cx.act({ action: "fold", block: b.id, values: { open: !open } });
  const said = open === null ? b.header : btn(b.header, "sf", undefined, "fold", { "aria-expanded": String(open), onClick: flip }, false, "as-header-label");
  const head = b.header ? h("h3", `sh ${open === null ? "as-header-label " : ""}${SH[k] ?? ""}`, null, said) : null;
  if (open === false) return h("section", "sec", hooks, head);
  return h("section", "sec", hooks, head, ...kids(b.blocks), b.footer ? h("p", "m foot", null, b.footer) : null);
}
