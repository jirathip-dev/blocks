import { useContext, useLayoutEffect, useRef } from "react";
import { type Block, type Modal, toneVar } from "../../../src/core/index.ts";
import { boxed, doneOff, moves, split, swipes, variant } from "../../../src/core/kind/modal.ts";
import { framed } from "../../../src/modal.ts";
import { Cx } from "../act.ts";
import { kids } from "../block.ts";
import { act, btn, ticked, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";

function body(b: Modal) {
  const cols = split(b);
  if (!cols) return kids(b.blocks);
  const [start, main, end] = cols;
  const col = (cls: string, bs: Block[]) => (bs.length ? h("div", cls, null, ...kids(bs)) : null);
  return [h("div", "mdq", null, col("mdq-s", start), h("div", "mdq-m", null, ...kids(main)), col("mdq-e", end))];
}

export function modal({ b, hooks }: V<Modal>) {
  const cx = useContext(Cx);
  const d = useRef<HTMLDialogElement>(null);
  const send = useRef(cx.act);
  send.current = cx.act;
  const now = useRef(b);
  now.current = b;
  const v = variant(b);
  useLayoutEffect(() => {
    const e = d.current;
    return e ? framed(e, now.current, { done: (a) => send.current(a), now: () => now.current }) : undefined;
  }, [b.id, v, moves(b), swipes(b)]);
  const mid = `${b.id ?? "modal"}-m`;
  const own = { tabIndex: -1, ...(v === "tool" ? { role: "dialog" } : { role: v === "alert" ? "alertdialog" : "dialog", "aria-modal": "true", "aria-describedby": v === "alert" && b.message ? mid : undefined }) };
  const ok = b.ok ?? b.done?.label ?? (v === "alert" ? "ok" : null);
  const cancel = ok != null || v === "alert" ? b.cancel : null;
  const acts = (b.actions ?? []).map((a) => {
    const tap = a.tap;
    const go = tap ? () => cx.tap(tap) : () => void cx.act({ action: a.action ?? "", block: b.id, values: a.values ?? {}, confirm: a.confirm, form: a.form });
    const url = urlOf(tap);
    return act(a, "mda", cx, url, url ? undefined : go);
  });
  const head =
    v === "alert"
      ? h("header", "mdh", null, h("span", "mdt", null, b.title))
      : h(
          "header",
          "mdh",
          null,
          moves(b) ? h("span", "mdg", { "aria-hidden": "true" }, "⋮⋮") : null,
          h("span", "mdt", moves(b) ? { tabIndex: 0, "aria-roledescription": "movable heading" } : null, b.title),
          b.meta ? h("span", "mdu", null, b.meta) : null,
          ...acts,
          v === "tool" ? btn("–", "mdn", undefined, undefined, { "aria-label": "minimise" }) : null,
          btn("×", "mdx", undefined, undefined, { "aria-label": "close" }),
        );
  const stv = toneVar(b.status?.tone);
  const status = b.status ? h("span", `sbl ${b.status.tone ?? ""}`.trim(), null, h("i", "sbd", stv ? { style: { "--tc": stv } } : null), ticked(b.status.text, cx)) : null;
  const foot =
    cancel != null || ok != null || status
      ? h("footer", "mdf", null, status, cancel != null ? btn(cancel, "mdc", undefined, undefined, {}) : null, ok != null ? btn(ok, `mdo${b.destructive ? " bad" : ""}`, undefined, b.done?.action, {}, doneOff(b, cx.state)) : null)
      : null;
  return h(
    "dialog",
    boxed(b),
    { ...hooks, ...own, "aria-busy": b.busy ? "true" : undefined, ref: d },
    swipes(b) ? h("div", "mdk", { role: "button", tabIndex: 0, "aria-label": "close" }) : null,
    head,
    h("div", "mdb", null, b.message ? h("p", "mdm", { id: mid }, b.message) : null, ...body(b)),
    foot,
    v === "tool" ? h("span", "mdz", { role: "slider", tabIndex: 0, "aria-label": "resize", "aria-valuemin": "280", "aria-valuenow": "360", "aria-valuetext": "360 by 440" }) : null,
    v === "tool" ? h("span", "mde", { "aria-hidden": "true" }) : null,
  );
}
