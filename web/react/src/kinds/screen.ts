import { useContext } from "react";
import { type Act, type Block, columns, haptic, type Screen } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { kids } from "../block.ts";
import { act, ticked, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";
import { menu } from "../menu.ts";

const stays = (x: Block) => (x.type === "row" && x.sticky === true) || x.type === "composer";

export function screen({ b, hooks }: V<Screen>) {
  const cx = useContext(Cx);
  const go = (m: Act) => () => (m.tap ? (haptic(m.haptic), cx.tap(m.tap)) : void cx.act({ action: m.action ?? "", values: m.values, confirm: m.confirm, haptic: m.haptic }));
  const button = (a: Act, cls: string, part = "") => act(a, cls, cx, urlOf(a.tap), urlOf(a.tap) ? undefined : go(a), part);
  const acts = (b.actions ?? []).map((a) => (a.menu ? menu(a.label, a.label, a.menu, "b-screen__actions", { part: "as-button-label" }) : button(a, "b-screen__actions", "as-button-label")));
  const back = b.back ? button({ label: `‹ ${b.back}`, action: "back" }, "b-back") : null;
  const mark = b.mark ? h("span", "sbm", null, b.mark) : null;
  const trail = (b.trail ?? []).flatMap((t) => [h("span", "sbc", null, t), h("span", "sbs", { "aria-hidden": "true" }, "/")]);
  const aside = b.aside ? h("span", "sba", null, b.aside) : null;
  const status = b.status ? h("span", `sbl ${b.status.tone ?? ""}`.trim(), null, h("i", "sbd", null), ticked(b.status.text, cx)) : null;
  const title = h("span", "tw b-screen__title as-screen-label", null, b.title ?? "");
  const head = b.title || back || acts.length ? h("p", "tabh", null, back, mark, ...trail, title, aside, ...acts, status) : null;
  const attrs = { ...hooks, "data-id": String(b.id) };
  const bs = b.blocks ?? [];
  const split = columns(b);
  const cls = b.narrow ? "scr narrow" : "scr";
  if (split)
    return h(
      "div",
      `${cls} split`,
      attrs,
      head,
      ...kids(split[0]),
      h(
        "div",
        "scr-cols",
        null,
        h("div", "scr-main", { "data-kids": "" }, ...kids(split[1])),
        h("aside", "scr-side", { "aria-label": split[2].map((x) => String(x["header"] ?? "")).join(", ") }, ...kids(split[2])),
      ),
    );
  if (!b.focus) return h("div", cls, attrs, head, ...kids(bs));
  const kept = bs.filter(stays);
  const at = kept.findIndex((x) => x.type === "composer");
  const cut = at < 0 ? kept.length : at;
  return h("div", cls, attrs, ...kids(kept.slice(0, cut)), h("div", "msgs", null, head, ...kids(bs.filter((x) => !stays(x)))), ...kids(kept.slice(cut)));
}
