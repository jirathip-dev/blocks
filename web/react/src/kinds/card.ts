import { type MouseEvent, useContext, useState } from "react";
import type { Card } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { kids } from "../block.ts";
import { badge as tagged, btn, chips, ticked, type V } from "../draw.ts";
import { h } from "../h.ts";

export function card({ b, hooks }: V<Card>) {
  const cx = useContext(Cx);
  const [open, setOpen] = useState(false);
  const cls = `card as-surface ${b.tone ?? ""} k-${b.kind ?? ""}`;
  const attrs = { ...hooks, "data-id": b.id ?? "" };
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
  const dot = b.dot ? h("i", `b-card__dot ${b.dot}`, { "aria-hidden": "true" }) : null;
  const avs = avatars.length ? h("div", "b-card__avatars", null, ...avatars.map((a) => h("span", "b-card__avatar", null, a))) : null;
  const badge = b.badge ? [" ", tagged("b-card__badge", b.badge, cx)] : [];
  const meta = b.meta ? [" ", h("span", "m", null, ticked(b.meta, cx))] : [];
  const buttons = b.buttons ?? [];
  const headButtons = b.buttons_at === "header" && buttons.length > 0;
  const bar = buttons.length ? h("div", "bar b-card__actions", null, ...kids(buttons)) : null;
  const head = b.title || b.badge || b.dot || avatars.length || headButtons ? h("div", "ch", null, dot, h("b", "b-card__title as-title-label", null, b.title ?? ""), ...badge, ...meta, avs, headButtons ? bar : null) : null;
  const pills = chips("div", "b-card__badges", "b-card__badge", badges, cx);
  const s = !b.subtitle ? null : typeof b.subtitle === "string" ? { text: b.subtitle, tone: null } : b.subtitle;
  const sub = s ? h("p", `m b-card__subtitle ${s.tone ?? ""}`.trimEnd(), null, ticked(s.text, cx)) : null;
  const headed = Boolean(b.title || b.badge || b.dot || avatars.length || headButtons || badges.length || b.subtitle);
  const rule = b.divider && headed && b.blocks?.length ? h("hr", "b-card__divider", null) : null;
  return h("div", cls, attrs, line, head, pills, sub, rule, ...kids(b.blocks), headButtons ? null : bar);
}
