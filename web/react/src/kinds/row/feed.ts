import { createElement, useContext, useState } from "react";
import { type Block, hue, initial, linkable, type List, type Row, type RowActor } from "../../../../src/core/index.ts";
import { toneWord } from "../../../../src/core/kind/tree.ts";
import { named } from "../../../../src/core/tree.ts";
import { value } from "../../../../src/core/text.ts";
import { type Ctx, Cx } from "../../act.ts";
import { kids } from "../../block.ts";
import { out, sends, tag, ticked, urlOf, type V } from "../../draw.ts";
import { h } from "../../h.ts";
import { svgIcon } from "../../icon.ts";

function node(i: Row, compact: boolean) {
  const t = i.tone ?? "mute";
  const svg = compact ? null : svgIcon(i.icon);
  return h("span", "fdr", null, h("i", svg ? `fdn ${t} ic` : `fdn ${t}`, { role: "img", "aria-label": toneWord(t) }, svg));
}

function Face({ a }: { a: RowActor }) {
  const [broken, setBroken] = useState(false);
  const svg = a.avatar ? null : svgIcon(a.icon);
  const img = a.avatar && linkable(a.avatar) && !broken;
  const face = img ? h("img", "", { src: a.avatar, alt: "", onError: () => setBroken(true) }) : (svg ?? initial(a.name));
  return h("span", svg ? "fdav ic" : "fdav", { "aria-hidden": "true", style: { "--who": `var(--cat-${hue(a.name)})` } }, face);
}

function actor(a: RowActor, compact: boolean) {
  const name = h("span", "fdan", null, a.name);
  return h("span", "feed-author", null, compact ? null : createElement(Face, { a }), name);
}

const meta = (i: Row) => (i.meta ?? []).map((m) => (typeof m === "string" ? m : value(m.text))).filter((m) => m !== "").join(" · ");

function title(i: Row, cx: Ctx) {
  const t = i.tap;
  if (!t) return h("span", "fdt", null, i.title ?? "");
  const url = urlOf(t);
  const tap = t.action != null ? { ...t, values: { id: i.id ?? "", ...t.values } } : t;
  const kids = [i.title ?? "", h("span", "fdtc", { "aria-hidden": "true" }, "›")];
  return url ? h("a", "fdt tap", out(url), ...kids) : h("button", "fdt tap", { type: "button", "data-action": sends(tap), onClick: () => cx.tap(tap) }, ...kids);
}

function entry(i: Row, compact: boolean, open: boolean, flip: () => void, cx: Ctx) {
  const head = h("div", "fdh", null, i.actor ? actor(i.actor, compact) : null, title(i, cx), i.badge ? tag("fdbd", i.badge, cx) : null, i.time != null ? h("span", "fdtm", null, ticked(i.time, cx)) : null);
  const detail = i.detail ?? [];
  const box = detail.length
    ? h("div", "fdd", null, h("button", "fdx", { type: "button", "aria-expanded": String(open), onClick: flip }, svgIcon("chevron-left"), h("span", "", null, i.detail_label || "Details")), open ? h("div", "fdp", null, ...kids(detail)) : null)
    : null;
  const m = meta(i);
  const main = h("div", "fdm", null, head, m && !compact ? h("div", "fdmt", null, m) : null, i.body ? h("p", "fdb", null, i.body) : null, box);
  const at = { key: i.id ?? "", "data-block": "row", "data-id": i.id ?? undefined, "data-tone": i.tone ?? undefined, role: "group", "aria-label": named(i, "row") };
  return h("div", `fdi ${i.tone ?? "mute"} b b-row`, at, node(i, compact), main);
}

/// A list styled `feed`: its rows down one rail, each a tone dot or ringed icon, its actor, title, time and body, its detail blocks behind a disclosure, and a control that loads earlier entries.
export function feed({ b, hooks, compact }: V<List> & { compact: boolean }) {
  const cx = useContext(Cx);
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const isOpen = (i: Row) => opened[i.id ?? ""] ?? i.open === true;
  const rows = b.rows.filter((r): r is Block & Row => r.type === "row");
  const list = h("div", b.more != null ? "fdl more" : "fdl", null, ...rows.map((i) => entry(i, compact, isOpen(i), () => setOpened((o) => ({ ...o, [i.id ?? ""]: !isOpen(i) })), cx)));
  const more = b.more;
  const url = typeof more === "string" && linkable(more) ? more : undefined;
  const label = "Load earlier…";
  const load =
    more == null || (!url && typeof more === "string")
      ? null
      : h(
          "div",
          "fdmo",
          null,
          h("i", "fdmd", { "aria-hidden": "true" }),
          url || typeof more === "string"
            ? h("a", "fdmb", out(url ?? ""), label)
            : h("button", "fdmb", { type: "button", "data-action": more.action || undefined, onClick: () => void cx.act({ action: more.action, block: b.id, values: { cursor: more.cursor } }) }, label),
        );
  return h("div", compact ? "fdw compact" : "fdw", hooks, list, load);
}
