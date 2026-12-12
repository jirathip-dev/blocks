import { useContext, useLayoutEffect, useRef } from "react";
import { type Act, type Block, columns, haptic, type Nav, navDrawer, type Screen, sideColumn } from "../../../src/core/index.ts";
import { Cx, type Ctx } from "../act.ts";
import { kids } from "../block.ts";
import { act, avatars, ticked, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";
import { asDrawer, drawerOpener, menu } from "../menu.ts";
import { call, corner, find, pill } from "../chrome.ts";
import { openAt } from "../../../src/opened.ts";

const widths = new Set(["narrow", "medium", "wide"]);

const stays = (x: Block) => (x.type === "row" && x.sticky === true) || x.type === "composer";

function top(b: Screen, cx: Ctx) {
  const go = (m: Act) => () => (m.tap ? (haptic(m.haptic), cx.tap(m.tap)) : void cx.act({ action: m.action ?? "", values: m.values, confirm: m.confirm, haptic: m.haptic }));
  const button = (a: Act, cls: string, part = "") => act(a, cls, cx, urlOf(a.tap), urlOf(a.tap) ? undefined : go(a), part);
  const acts = (b.actions ?? []).map((a) => (a.menu ? menu(a.label, a.label, a.menu, "b-screen__actions", { part: "as-button-label" }) : button(a, "b-screen__actions", "as-button-label")));
  const back = b.back ? button({ label: `‹ ${b.back}`, action: "back" }, "b-back") : null;
  const mark = b.mark ? h("span", "sbm", null, b.mark) : null;
  const trail = (b.trail ?? []).flatMap((t) => [h("span", "sbc", null, t), h("span", "sbs", { "aria-hidden": "true" }, "/")]);
  const aside = b.aside ? h("span", "sba", null, b.aside) : null;
  const status = b.status ? h("span", `sbl ${b.status.tone ?? ""}`.trim(), null, h("i", "sbd", null), ticked(b.status.text, cx)) : null;
  const title = h("span", "tw b-screen__title as-screen-label", null, b.title ?? "");
  const faces = b.figure?.avatars?.length ? avatars(b.figure, `${cx.screen}:${String(b.id)}`, cx.locale.lang === "th") : null;
  const nav = (b.blocks ?? []).find((x): x is Block & Nav => navDrawer(x));
  const ham = nav ? drawerOpener("sdo", `sd-${nav.id ?? "side"}`, nav.label, "\u2630") : null;
  return b.bar !== false && (b.title || back || acts.length || nav) ? h("p", "tabh", null, ham, back, mark, ...trail, faces, title, aside, ...acts, status) : null;
}

export function screen({ b, hooks }: V<Screen>) {
  const cx = useContext(Cx);
  const bar = top(b, cx);
  const head = [bar, b.chrome?.corner ? corner(b.chrome.corner, cx) : null, b.call ? call(b.call, cx) : null];
  const foot = b.chrome?.search ? find(b.chrome.search, cx) : null;
  const root = useRef<HTMLDivElement>(null);
  const opens = b.at;
  useLayoutEffect(() => void (root.current && opens && openAt(root.current, opens)), []);
  const attrs = { ...hooks, "data-id": String(b.id), "data-width": b.width && widths.has(b.width) ? b.width : undefined, ref: root };
  const bs = b.blocks ?? [];
  const split = columns(b);
  const cls = b.narrow ? "scr narrow" : "scr";
  if (split) {
    const at = String(b.id ?? "screen");
    const cols = ([[split[1], true], [split[3], false]] as const).map(([bs, start]) => (bs.length ? { bs, k: sideColumn(bs, start, at, start ? undefined : b.pill) } : null));
    const open = cols.map((c) => (c?.k.drawer ? drawerOpener("scr-open", c.k.id, null, c.k.drawer) : null));
    const side = cols.map((c) => (c ? h("aside", c.k.cls, { "aria-label": c.k.label, tabIndex: b.pill && !c.k.cls.includes("start") ? -1 : undefined, ...asDrawer(c.k.drawer !== null, c.k.id) }, ...kids(c.bs)) : null));
    const lead = b.pill ? pill(b.pill, cols[1]?.k.id ?? null) : null;
    return h("div", `${cls} split`, attrs, ...head, ...kids(split[0]), h("div", "scr-cols", null, ...open, side[0], h("div", "scr-main", { "data-kids": "" }, lead, ...kids(split[2])), side[1]), foot);
  }
  const lead = b.pill ? pill(b.pill, null) : null;
  if (!b.focus) return h("div", cls, attrs, ...head, lead, ...kids(bs), foot);
  const kept = bs.filter(stays);
  const at = kept.findIndex((x) => x.type === "composer");
  const cut = at < 0 ? kept.length : at;
  return h("div", cls, attrs, ...kids(kept.slice(0, cut)), h("div", "msgs", null, ...head, lead, ...kids(bs.filter((x) => !stays(x)))), ...kids(kept.slice(cut)), foot);
}
