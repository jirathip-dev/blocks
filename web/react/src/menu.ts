import { createElement, Fragment, useContext, useEffect, useRef } from "react";
import { type Act, actionOf } from "../../src/core/index.ts";
import { popoverId, wired } from "../../src/menu.ts";
import { Cx } from "./act.ts";
import { btn, sends, urlOf } from "./draw.ts";
import { h } from "./h.ts";

type On = { block?: string | null | undefined; said?: string; part?: string };
type P = { name: string; label: string; acts: Act[]; cls: string; on: On };

function Menu({ name, label, acts, cls, on }: P) {
  const cx = useContext(Cx);
  const button = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLElement>(null);
  useEffect(() => (button.current && pop.current ? wired(button.current, pop.current) : undefined), []);
  const id = popoverId(cx.screen, on.block ? `${on.block}-${name}` : name);
  const rule = acts.findIndex((a) => a.tone === "bad");
  const entry = (a: Act, i: number) => {
    const k = actionOf(a);
    const go = () => (a.tap ? cx.tap(a.tap) : void cx.act({ action: a.action ?? "", block: on.block, values: a.values, confirm: a.confirm }));
    const x = btn(a.label, a.tone === "bad" ? "mni bad" : "mni", urlOf(a.tap), sends(a.tap, a.action), { key: i, role: "menuitem", "data-act": k || undefined, onClick: urlOf(a.tap) ? undefined : go }, k !== undefined && cx.v.acts.has(k));
    return i === rule && i > 0 ? [h("span", "mnr", { key: "rule", role: "separator" }), x] : [x];
  };
  return createElement(
    Fragment,
    null,
    h("button", `${cls} mnb`.trim(), { type: "button", ref: button, popoverTarget: id, "aria-haspopup": "menu", "aria-label": on.said, "data-menu": name }, h("span", on.part ?? "", null, label)),
    h("span", "mnu as-surface", { id, ref: pop, popover: "auto", role: "menu", "aria-label": on.said ?? label }, ...acts.flatMap(entry)),
  );
}

/// The menu `name`: its button showing `label` (named `said`, the label wearing `part`) with the classes `cls`, then its popover of `acts`, each sending its own tap or action on `block`; nothing for no acts.
export const menu = (name: string, label: string, acts: Act[], cls: string, on: On = {}) => (acts.length ? createElement(Menu, { key: name, name, label, acts, cls, on }) : null);
