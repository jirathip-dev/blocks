import { start } from "../../core/eval.ts";
import { boxed, doneOff, moves, split, swipes, variant } from "../../core/kind/modal.ts";
import { toneVar } from "../../core/text.ts";
import type { Act, Block, Label, Modal } from "../../gen/types.ts";
import { type Done, framed, type Kept } from "../../modal.ts";
import { fire, offable, sends, urlOf } from "../act.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { ticked } from "../text.ts";

const at = <E extends HTMLElement>(e: E, attrs: Record<string, string>) => {
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

const status = (s: Label) => {
  const dot = el("i", "sbd");
  const tv = toneVar(s.tone);
  if (tv) dot.style.setProperty("--tc", tv);
  return h("span", `sbl ${s.tone ?? ""}`.trim(), dot, ticked(s.text));
};

/// A modal's frame around `inner`, live once it is on the page: what the kind draws and what the shell's own sheets wear; `lead` goes before the title, `acts` after it.
export function box(b: Modal, inner: HTMLElement[], o: { done: Done; store?: Kept | undefined; lead?: HTMLElement | undefined; acts?: HTMLElement[] }): HTMLDialogElement {
  const v = variant(b);
  const d = el("dialog", boxed(b));
  const mid = `${b.id ?? "modal"}-m`;
  at(d, { tabindex: "-1", ...(v === "tool" ? { role: "dialog" } : { role: v === "alert" ? "alertdialog" : "dialog", "aria-modal": "true", ...(v === "alert" && b.message ? { "aria-describedby": mid } : {}) }) });
  d.setAttribute("aria-label", b.title);
  if (b.busy) d.setAttribute("aria-busy", "true");
  const head = h("header", "mdh");
  const title = h("span", "mdt", b.title);
  if (v !== "alert") {
    if (swipes(b)) d.append(at(el("div", "mdk"), { role: "button", tabindex: "0", "aria-label": "close" }));
    if (moves(b)) head.append(at(h("span", "mdg", "⋮⋮"), { "aria-hidden": "true" }));
    head.append(...(o.lead ? [o.lead] : []), moves(b) ? at(title, { tabindex: "0", "aria-roledescription": "movable heading" }) : title);
    if (b.meta) head.append(h("span", "mdu", b.meta));
    head.append(...(o.acts ?? []));
    if (v === "tool") head.append(at(btn("–", "mdn"), { "aria-label": "minimise" }));
    head.append(at(btn("×", "mdx"), { "aria-label": "close" }));
  } else head.append(title);
  d.append(head, h("div", "mdb", ...(b.message ? [at(h("p", "mdm", b.message), { id: mid })] : []), ...inner));
  const ok = b.ok ?? b.done?.label ?? (v === "alert" ? "ok" : null);
  const cancel = ok != null || v === "alert" ? b.cancel : null;
  if (cancel != null || ok != null || b.status) {
    const foot = h("footer", "mdf");
    if (b.status) foot.append(status(b.status));
    if (cancel != null) foot.append(btn(cancel, "mdc"));
    if (ok != null) foot.append(Object.assign(btn(ok, `mdo${b.destructive ? " bad" : ""}`, undefined, b.done?.action), { disabled: doneOff(b, start(b)) }));
    d.append(foot);
  }
  if (v === "tool") d.append(at(el("span", "mdz"), { role: "slider", tabindex: "0", "aria-label": "resize", "aria-valuemin": "280", "aria-valuenow": "360", "aria-valuetext": "360 by 440" }), at(el("span", "mde"), { "aria-hidden": "true" }));
  queueMicrotask(() => d.isConnected && framed(d, b, o));
  return d;
}

const column = (cls: string, bs: Block[], c: Ctx) => {
  const x = el("div", cls);
  x.append(...kids(bs, c));
  return x;
};

function body(b: Modal, c: Ctx): HTMLElement[] {
  const cols = split(b);
  if (!cols) return kids(b.blocks, c);
  const [start, main, end] = cols;
  const q = el("div", "mdq");
  if (start.length) q.append(column("mdq-s", start, c));
  q.append(column("mdq-m", main, c));
  if (end.length) q.append(column("mdq-e", end, c));
  return [q];
}

export function modal(b: Modal, c: Ctx): HTMLElement {
  const cx = b.locale ? { ...c, locale: b.locale } : c;
  const acts = (b.actions ?? []).map((a: Act) => {
    const x = btn(a.label, "mda", urlOf(a.tap), sends(a.tap, a.action));
    x.onclick = () => fire(a, x, cx, b.id);
    return offable(x, a);
  });
  return box(b, body(b, cx), { done: (a) => cx.act(a), store: cx.store, acts });
}
