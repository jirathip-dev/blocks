import { alertDismiss, alertDismissible, alertMark } from "../../core/kind/alert.ts";
import { word } from "../../core/text.ts";
import type { Alert } from "../../gen/types.ts";
import { fire, offable, sends, urlOf } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { md } from "../text.ts";

export function alert(b: Alert, c: Ctx): HTMLElement {
  const lang = c.locale?.lang;
  const gone = `alert-gone:${String(b.id)}`;
  const mark = h("i", "alg", alertMark(b));
  mark.setAttribute("aria-hidden", "true");
  const main = h("div", "alc", h("div", "alt b-alert__title", b.title));
  if (b.body) main.append(el("div", "alb b-alert__body", md(b.body, false, lang === "th")));
  const acts = (b.actions ?? []).map((a, i) => {
    const m = btn(a.label, i === 0 ? "primary" : "", urlOf(a.tap), sends(a.tap, a.action));
    m.onclick = () => fire(a, m, c, b.id);
    return offable(m, a);
  });
  if (acts.length) main.append(h("div", "bar ala b-alert__actions", ...acts));
  const e = h("div", `al ${b.tone ?? "info"}`, mark, main);
  if (b.tone === "bad") e.setAttribute("role", "alert");
  e.hidden = c.open.has(gone);
  if (!alertDismissible(b)) return e;
  const x = el("button", "alx");
  x.type = "button";
  x.setAttribute("aria-label", word(lang, "dismissNamed", { title: b.title }));
  const send = alertDismiss(b);
  if (send) x.dataset["action"] = send;
  const hide = () => {
    c.open.add(gone);
    e.hidden = true;
  };
  x.onclick = () => (send ? void c.act({ action: send, block: b.id, values: { id: b.id ?? null } }, x).then((ok) => ok && hide()) : hide());
  e.append(x);
  return e;
}
