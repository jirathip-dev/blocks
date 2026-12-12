import type { Section } from "../../gen/types.ts";
import { colStyle, grip } from "../../columns.ts";
import { acts } from "../act.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { el, h } from "../dom.ts";
import { board } from "../board.ts";
import { secClass } from "../../board.ts";

const GROUP: Record<string, string> = { waiting: "needs", blocked: "needs", asleep: "idle", in: "working" };
const SH: Record<string, string> = { needs: "r", working: "g" };

export function section(b: Section, c: Ctx): HTMLElement {
  const s = el("section", secClass(b));
  if (b.id) s.id = b.id;
  const col = b.column;
  if (col) for (const [k, v] of Object.entries(colStyle(col))) s.style.setProperty(k, v);
  const w = (b.header ?? "").split(" ")[0] ?? "";
  const k = GROUP[w] ?? w;
  const open = b.fold?.open ?? null;
  if (b.header) {
    const head = el("h3", `sh ${open === null ? "as-header-label " : ""}${SH[k] ?? ""}`);
    const said = c.theme.word(k, b.header);
    if (open === null) head.append(said);
    else {
      const flip = acts(Object.assign(el("button", "sf"), { type: "button" }), "fold");
      flip.setAttribute("aria-expanded", String(open));
      flip.append(h("span", "as-header-label", said));
      flip.onclick = () => c.act({ action: "fold", block: b.id, values: { open: !open } }, flip);
      head.append(flip);
    }
    s.append(head);
  }
  if (open === false) return s;
  if (b.move) return board(b, b.move, s, c);
  s.append(...(b.columns ? [h("div", "cols", ...kids(b.blocks, c))] : kids(b.blocks, c)));
  if (b.stretch) grip(s, b, c);
  if (b.footer) s.append(h("p", "m foot", b.footer));
  return s;
}
