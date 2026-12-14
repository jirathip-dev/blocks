import { type MouseEvent, useContext, useState } from "react";
import { type Card, toneVar } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { kids } from "../block.ts";
import { badge as tagged, btn, chips, ticked, type V } from "../draw.ts";
import { h, styled } from "../h.ts";

export function card({ b, hooks }: V<Card>) {
  const cx = useContext(Cx);
  const [open, setOpen] = useState(false);
  const tv = toneVar(b.tone);
  const cls = `card as-surface ${b.tone ?? ""}${tv ? " toned" : ""} k-${b.kind ?? ""}`;
  const attrs = styled({ ...hooks, "data-id": b.id ?? "" }, tv ? { "--cd-t": tv } : undefined);
  const fold = b.fold ?? null;
  const main = fold?.main ?? null;
  const shut = fold !== null && !open;
  const send = main && (() => void cx.act({ action: main.action, block: main.block, values: { ...main.values, choice: main.value } }));
  const flip = (e: MouseEvent) => (e.target instanceof Element && e.target.closest("button")) || setOpen((o) => !o);
  const mainBtn = main && shut ? btn(main.label, "main", undefined, main.action, { onClick: send }) : null;
  const line = fold ? h("div", "fold", { tabIndex: 0, role: "button", "aria-expanded": String(!shut), onClick: flip }, h("span", "fl", null, fold.line), mainBtn) : null;
  if (shut) return h("div", cls, attrs, line);
  const avatars = (b.avatars ?? []).filter(Boolean);
  const badges = b.badges ?? [];
  const dtv = toneVar(b.dot);
  const dot = b.dot ? h("i", `b-card__dot ${b.dot}`, { "aria-hidden": "true", style: dtv ? { "--tc": dtv } : undefined }) : null;
  const avs = avatars.length ? h("div", "b-card__avatars", null, ...avatars.map((a) => h("span", "b-card__avatar", null, a))) : null;
  const badge = b.badge ? [" ", tagged("b-card__badge", b.badge, cx)] : [];
  const meta = b.meta ? [" ", h("span", "m", null, ticked(b.meta, cx))] : [];
  const buttons = b.buttons ?? [];
  const headButtons = b.buttons_at === "header" && buttons.length > 0;
  const joined = Boolean(b.buttons_joined) && buttons.length >= 2;
  const bar = buttons.length
    ? h(
        "div",
        joined ? "bar b-card__actions b-btng" : "bar b-card__actions",
        joined ? { role: "group", "aria-label": b.title || "Actions" } : null,
        ...kids(buttons, !joined),
      )
    : null;
  const head = b.title || b.badge || b.dot || avatars.length || headButtons ? h("div", "ch", null, dot, h("b", "b-card__title as-title-label", null, b.title ?? ""), ...badge, ...meta, avs, headButtons ? bar : null) : null;
  const pills = chips("div", "b-card__badges", "b-card__badge", badges, cx);
  const s = !b.subtitle ? null : typeof b.subtitle === "string" ? { text: b.subtitle, tone: null } : b.subtitle;
  const stv = toneVar(s?.tone);
  const sub = s ? h("p", `m b-card__subtitle ${s.tone ?? ""}`.trimEnd(), stv ? { style: { "--tc": stv } } : null, ticked(s.text, cx)) : null;
  const headed = Boolean(b.title || b.badge || b.dot || avatars.length || headButtons || badges.length || b.subtitle);
  const rule = b.divider && headed && b.blocks?.length ? h("hr", "b-card__divider", null) : null;
  return h("div", cls, attrs, line, head, pills, sub, rule, ...kids(b.blocks), headButtons ? null : bar);
}
