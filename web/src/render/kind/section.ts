import { secs } from "../../core/clock.ts";
import { traceSummary } from "../../core/kind/message.ts";
import type { Section } from "../../gen/types.ts";
import { phoneTabs, secClass } from "../../core/kind/section.ts";
import { colStyle, grip } from "../../columns.ts";
import { acts } from "../act.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { board } from "../board.ts";
import { device } from "../device.ts";
import { pressed } from "../chrome.ts";
import { flipDefaultOpen, isDefaultOpen, withSourceCounter } from "./tool.ts";
import { shutOver } from "../../cite.ts";
import { behind } from "../backdrop.ts";

const GROUP: Record<string, string> = { waiting: "needs", blocked: "needs", asleep: "idle", in: "working" };
const SH: Record<string, string> = { needs: "r", working: "g" };

export function section(b: Section, c: Ctx): HTMLElement {
  if (b.look === "trace") return traceSection(b, c);
  if (b.frame === "window" || b.frame === "phone") return device(b, c);
  return plain(b, c);
}

function body(b: Section, c: Ctx): HTMLElement[] {
  const tabs = phoneTabs(b);
  if (!tabs.length) return b.columns ? [h("div", "cols", ...kids(b.blocks, c))] : kids(b.blocks, c);
  const picker = el("div", "col-tabs");
  picker.setAttribute("role", "group");
  picker.setAttribute("aria-label", b.header ?? b.id ?? "");
  const panes = kids(b.blocks, c);
  tabs.forEach((tab, i) => {
    const pick = btn(tab.label, "", undefined, "fold");
    pick.setAttribute("aria-pressed", String(tab.selected));
    pick.onclick = () => c.act({ action: "fold", block: b.id, values: { tab: tab.id } }, pick);
    picker.append(pick);
    if (!tab.selected) panes[i]?.setAttribute("data-pane", "off");
  });
  return [picker, h("div", "cols", ...panes)];
}

function plain(b: Section, c: Ctx): HTMLElement {
  const s = el("section", secClass(b));
  if (b.id) s.id = b.id;
  const col = b.column;
  if (col) for (const [k, v] of Object.entries(colStyle(col))) s.style.setProperty(k, v);
  const w = (b.header ?? "").split(" ")[0] ?? "";
  const k = GROUP[w] ?? w;
  const open = b.fold?.open ?? null;
  if (b.bar?.length) s.append(h("div", "sbar", ...b.bar.map((a) => pressed(a, "scr-rnd", c, true))));
  if (b.header) s.append(head(b, b.header, k, open, c));
  if (open === false) return (shutOver(s, b.blocks), s);
  if (b.move) return board(b, b.move, s, c);
  if (b.backdrop) behind(s, b.backdrop);
  s.append(...body(b, c));
  if (b.stretch) grip(s, b, c);
  if (b.footer) s.append(h("p", "m foot", b.footer));
  if (b.foot) s.append(h("div", "sfoot", pressed(b.foot.profile, "sfp", c), pressed(b.foot.quick, "scr-rnd", c, true)));
  return s;
}

function traceSection(b: Section, c: Ctx): HTMLElement {
  const s = el("section", `${secClass(b)} tr-sec`);
  if (b.id) s.id = b.id;
  const col = b.column;
  if (col) for (const [k, v] of Object.entries(colStyle(col))) s.style.setProperty(k, v);
  const summary = traceSummary(b.blocks, b.header);
  const g = h("i", "tr-g", summary.glyph);
  g.dataset["state"] = summary.state;
  g.setAttribute("aria-hidden", "true");
  const leadSpan = h("span", "", summary.lead);
  const liveSpan = summary.live && !b.header ? h("span", "tr-live") : null;
  const sum = h(
    "span",
    "tr-sum",
    leadSpan,
    ...(liveSpan ? [liveSpan] : []),
    ...(summary.meta ? [h("span", "tr-meta", summary.meta)] : []),
  );
  const chev = h("span", "tr-chev", "›");
  chev.setAttribute("aria-hidden", "true");
  const btn = h("button", "tr-head", g, sum, chev);
  btn.type = "button";
  btn.setAttribute("aria-label", summary.full);
  if (liveSpan) {
    const tick = () => {
      const live = traceSummary(b.blocks, b.header, (iso) => secs(iso) * 1000);
      const prefix = live.lead.startsWith(summary.lead);
      const nextLead = prefix ? summary.lead : live.lead;
      const extra = prefix ? live.lead.slice(summary.lead.length) : "";
      if (leadSpan.textContent !== nextLead) leadSpan.textContent = nextLead;
      if (liveSpan.textContent !== extra) liveSpan.textContent = extra;
      btn.setAttribute("aria-label", live.full);
    };
    tick();
    const timer = setInterval(() => (s.isConnected ? tick() : clearInterval(timer)), 1000);
  }
  const key = `trace:${b.id ?? ""}`;
  const shutKey = `trace-shut:${b.id ?? ""}`;
  const defaultOpen = b.fold?.open === true;
  let list: HTMLElement | null = null;
  const show = () => {
    const open = isDefaultOpen(c.open, key, shutKey, defaultOpen);
    btn.setAttribute("aria-expanded", String(open));
    list?.remove();
    list = open ? h("div", "tr-list", ...withSourceCounter(() => kids(b.blocks, c))) : null;
    if (list) btn.after(list);
  };
  btn.onclick = () => {
    flipDefaultOpen(c.open, key, shutKey, defaultOpen);
    show();
  };
  s.append(btn);
  show();
  if (b.footer) s.append(h("p", "m foot", b.footer));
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
