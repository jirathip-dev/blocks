import type { Section } from "../../gen/types.ts";
import { secClass } from "../../core/kind/section.ts";
import { colStyle, grip } from "../../columns.ts";
import { acts } from "../act.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { el, h } from "../dom.ts";
import { board } from "../board.ts";
import { pressed } from "../chrome.ts";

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
  if (b.bar?.length) s.append(h("div", "sbar", ...b.bar.map((a) => pressed(a, "scr-rnd", c, true))));
  if (b.header) s.append(head(b, b.header, k, open, c));
  if (open === false) return s;
  if (b.move) return board(b, b.move, s, c);
  s.append(...(b.columns ? [h("div", "cols", ...kids(b.blocks, c))] : kids(b.blocks, c)));
  if (b.stretch) grip(s, b, c);
  if (b.footer) s.append(h("p", "m foot", b.footer));
  if (b.foot) s.append(h("div", "sfoot", pressed(b.foot.profile, "sfp", c), pressed(b.foot.quick, "scr-rnd", c, true)));
  return s;
}

function head(b: Section, header: string, k: string, open: boolean | null, c: Ctx): HTMLElement {
  const hd = el("h3", `sh ${open === null ? "as-header-label " : ""}${SH[k] ?? ""}`);
  const said = c.theme.word(k, header);
  if (open === null) hd.append(said);
  else {
    const flip = acts(Object.assign(el("button", "sf"), { type: "button" }), "fold");
    flip.setAttribute("aria-expanded", String(open));
    flip.append(h("span", "as-header-label", said));
    flip.onclick = () => c.act({ action: "fold", block: b.id, values: { open: !open } }, flip);
    hd.append(flip);
  }
  return hd;
}
