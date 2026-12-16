import { createElement, Fragment, useContext, useLayoutEffect, useRef } from "react";
import type { HoverCard } from "../../../src/core/index.ts";
import { inert, named, navigates } from "../../../src/hover.ts";
import { alive, shell } from "../../../src/tip.ts";
import { Cx, type Ctx } from "../act.ts";
import { Block, kids } from "../block.ts";
import { act, avatars, badge, btn, ticked, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";

const toned = (s: NonNullable<HoverCard["subtitle"]>) => (typeof s === "string" ? { text: s, tone: null } : s);

export function hoverCard({ b, hooks }: V<HoverCard>) {
  const cx = useContext(Cx);
  const at = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const pv = useRef<HTMLButtonElement>(null);
  const tap = b.open === "tap";
  const nav = !tap && navigates(b.trigger);
  const after = b.dismiss?.after_ms;
  const side = b.side;
  useLayoutEffect(() => {
    const t = at.current, p = pop.current;
    return t && p ? alive(tap, t, p, after, { side, navigates: nav, preview: pv.current }) : undefined;
  }, [side, nav, tap, after]);
  const said = named(b);
  const hide = () => pop.current?.hidePopover();
  const s = b.subtitle ? toned(b.subtitle) : null;
  const acts = (b.actions ?? []).map((a, n) => {
    const tap = a.tap;
    const go = () => (tap ? cx.tap(tap) : void cx.act({ action: a.action ?? "", block: b.id, values: a.values ?? {}, confirm: a.confirm, form: a.form }), hide());
    const url = urlOf(tap);
    return createElement(Fragment, { key: n }, act(a, "", cx, url, url ? undefined : go));
  });
  const sh = shell(tap, b.id ?? said, cx.screen, said, b.dismiss);
  const own = tap || inert(b.trigger) ? { tabIndex: 0, role: "button", "aria-label": said } : {};
  return h(
    "div",
    "hva",
    hooks,
    h("div", "hvt", { ref: at, ...own }, createElement(Block, { b: b.trigger })),
    nav ? btn("⋯", "hvp", undefined, undefined, { ref: pv, "aria-label": `Preview ${said}` }) : null,
    h(
      "div",
      sh.cls,
      { ref: pop, ...sh.at },
      h("span", sh.mark, { "aria-hidden": "true" }),
      head(b, cx, said, hide),
      s ? h("p", `hvs ${s.tone ?? ""}`.trimEnd(), null, ticked(s.text, cx)) : null,
      ...kids(b.blocks),
      acts.length ? h("div", "bar hvf", null, ...acts) : null,
    ),
  );
}

function head(b: HoverCard, cx: Ctx, said: string, hide: () => void) {
  return h(
    "div",
    "hvh",
    null,
    b.figure ? avatars(b.figure, b.id ?? said, cx.locale?.lang === "th") : null,
    b.title ? h("b", "hvn", null, b.title) : null,
    b.badge ? badge("hvb", b.badge, cx) : null,
    btn("×", "hvx", undefined, undefined, { "aria-label": "Close", onClick: hide }),
  );
}
