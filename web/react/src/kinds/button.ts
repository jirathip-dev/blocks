import { useContext } from "react";
import type { Button } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { btn, sends, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";
import { svgIcon } from "../icon.ts";
import { menu } from "../menu.ts";

export function button({ b, hooks }: V<Button>) {
  const cx = useContext(Cx);
  const cls = b.style ?? "";
  const acts = b.menu ?? [];
  const main = Boolean(b.action || b.tap);
  const off = b.id != null && cx.v.disabled.has(b.id);
  if (acts.length && !main) {
    return menu("menu", b.label, acts, cls, {
      block: b.id,
      kbd: b.kbd,
      pressed: b.pressed,
      icon: b.icon,
      tail: svgIcon("chevron-down", "b-ic-end"),
      hint: b.hint,
      attrs: { ...hooks, "data-id": b.id ?? "" },
      disabled: off,
    });
  }
  const url = urlOf(b.tap);
  const go = () => (b.tap ? cx.tap(b.tap) : void cx.act({ action: b.action ?? "", block: b.id, values: b.values ?? {}, confirm: b.confirm, form: b.form }));
  const opt = { kbd: b.kbd, pressed: b.pressed, icon: b.icon };
  if (!acts.length) {
    const round = b.icon_only && svgIcon(b.icon);
    const name = round ? { "aria-label": b.label, title: b.label } : {};
    return btn(b.label, round ? `${cls} b-round`.trim() : cls, url, sends(b.tap, b.action), { ...hooks, ...name, "data-id": b.id ?? "", onClick: url ? undefined : go }, off, undefined, b.hint, opt);
  }
  const primary = btn(b.label, cls, url, sends(b.tap, b.action), { "data-id": b.id ?? "", onClick: url ? undefined : go }, off, undefined, b.hint, opt);
  const chev = svgIcon("chevron-down") ?? h("span", "", null, "▾");
  const trigger = menu("menu", "", acts, `${cls} b-split__menu`.trim(), {
    block: b.id,
    said: `More ${b.label}`.trim(),
    expanded: true,
    kids: [chev],
    disabled: off,
  });
  return h("div", "b-btng b-split", { ...hooks, role: "group" }, primary, trigger);
}

