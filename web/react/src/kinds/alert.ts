import { useContext, useState } from "react";
import { type Alert, alertDismiss, alertDismissible, alertMark, word } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { act, md, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";

export function alert({ b, hooks }: V<Alert>) {
  const cx = useContext(Cx);
  const [gone, hide] = useState(false);
  const lang = cx.locale.lang;
  const acts = (b.actions ?? []).map((a, i) => {
    const tap = a.tap;
    const go = tap ? () => cx.tap(tap) : () => void cx.act({ action: a.action ?? "", block: b.id, values: a.values ?? {}, confirm: a.confirm, haptic: a.haptic, form: a.form });
    const url = urlOf(tap);
    return act(a, i === 0 ? "primary" : "", cx, url, url ? undefined : go);
  });
  const send = alertDismiss(b);
  const dismiss = () => (send ? void cx.act({ action: send, block: b.id, values: { id: b.id ?? null } }).then((ok) => ok && hide(true)) : hide(true));
  const x = alertDismissible(b) ? h("button", "alx", { type: "button", "aria-label": word(lang, "dismissNamed", { title: b.title }), "data-action": send ?? undefined, onClick: dismiss }) : null;
  const body = b.body ? h("div", "alb b-alert__body", null, ...md(b.body, false, lang === "th")) : null;
  const bar = acts.length ? h("div", "bar ala b-alert__actions", null, ...acts) : null;
  return h(
    "div",
    `al ${b.tone ?? "info"}`,
    { ...hooks, hidden: gone || undefined },
    h("i", "alg", { "aria-hidden": "true" }, alertMark(b)),
    h("div", "alc", null, h("div", "alt b-alert__title", null, b.title), body, bar),
    x,
  );
}
