import { createElement, Fragment, type MouseEvent, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { type Act, actionOf, haptic, type Label, type PickOption, toneVar, value } from "../../src/core/index.ts";
import { peek, popoverId, wired } from "../../src/menu.ts";
import { Cx, type Ctx } from "./act.ts";
import { btn, btnAria, btnKids, sends, urlOf } from "./draw.ts";
import { type Attrs, h } from "./h.ts";

type On = {
  block?: string | null | undefined;
  said?: string;
  title?: string;
  expanded?: boolean;
  kids?: ReactNode[];
  kbd?: string[] | null | undefined;
  pressed?: boolean | null | undefined;
  icon?: string | null | undefined;
  tail?: ReactNode;
  hint?: string | null | undefined;
  attrs?: Attrs;
  disabled?: boolean;
  first?: { label: string; go: () => void } | undefined;
  bare?: boolean;
};
type P = { name: string; label: string; acts: Act[]; cls: string; on: On };

/// The entries of a menu of `acts`, each sending its own tap or action on `block`, a rule before the first destructive one (also at the top after a `first` entry).
export function entries(acts: Act[], cx: Ctx, block?: string | null, first = false): ReactNode[] {
  const rule = acts.findIndex((a) => a.tone === "bad");
  const entry = (a: Act, i: number) => {
    const k = actionOf(a);
    const go = () => (a.tap ? (haptic(a.haptic), cx.tap(a.tap)) : void cx.act({ action: a.action ?? "", block, values: a.values, confirm: a.confirm, haptic: a.haptic, form: a.form }));
    const x = btn(a.label, a.tone === "bad" ? "mni bad" : "mni", urlOf(a.tap), sends(a.tap, a.action), { key: i, role: "menuitem", "data-act": k || undefined, onClick: urlOf(a.tap) ? undefined : go }, k !== undefined && cx.v.acts.has(k), undefined, undefined, { kbd: a.kbd, pressed: a.pressed });
    return i === rule && (i > 0 || first) ? [h("span", "mnr", { key: "rule", role: "separator" }), x] : [x];
  };
  return acts.flatMap(entry);
}

function Menu({ name, label, acts, cls, on }: P) {
  const cx = useContext(Cx);
  const button = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLElement>(null);
  const [opened, open] = useState(false);
  useEffect(() => (button.current && pop.current ? wired(button.current, pop.current) : undefined), []);
  useEffect(() => {
    const p = pop.current;
    if (!p || !on.first) return;
    const first = () => open(true);
    p.addEventListener("beforetoggle", first);
    return () => p.removeEventListener("beforetoggle", first);
  }, [on.first]);
  const id = popoverId(cx.screen, on.block ? `${on.block}-${name}` : name);
  const body = on.kids ?? btnKids(label, "as-button-label", on.hint, on);
  const trigger: Attrs = {
    ...on.attrs,
    type: "button",
    ref: button,
    disabled: on.disabled || undefined,
    popoverTarget: id,
    "aria-haspopup": "menu",
    "aria-expanded": on.title || on.expanded ? "false" : undefined,
    "aria-label": on.said ?? on.attrs?.["aria-label"],
    ...btnAria(on.hint, on.pressed, on.kbd),
    title: on.title,
    "data-menu": name,
  };
  const firstItem = on.first && opened ? btn(on.first.label, "mni mnf", undefined, undefined, { key: "first", role: "menuitem", onClick: on.first.go }) : null;
  return createElement(
    Fragment,
    null,
    h("button", `${cls} mnb`.trim(), trigger, ...body),
    h("span", on.bare ? "mnu" : "mnu as-surface", { id, ref: pop, popover: "auto", role: "menu", "aria-label": on.said ?? label }, firstItem, ...entries(acts, cx, on.block, !!on.first)),
  );
}

/// The menu `name`: its button showing `label` (or `on.kids` when given, named `said`, the label wearing the button label finish) with the classes `cls`, then its popover of `acts` (after `first`, an entry that runs `go`, added once it opens), each sending its own tap or action on `block`; nothing for no entries.
export const menu = (name: string, label: string, acts: Act[], cls: string, on: On = {}) => (acts.length || on.first ? createElement(Menu, { key: name, name, label, acts, cls, on }) : null);

const opened = new WeakSet<Element>();

/// The menu `name` of `all`, opened at once with the focus on the one whose value is `now`, its button the element before it (`beside`) or its parent: a pick runs `pick` with its value; closing runs `closed` and gives the button the focus back.
export function options(name: string, said: string, all: PickOption[], now: unknown, pick: (value: string) => void, closed: () => void, beside: boolean): ReactNode {
  const wire = (e: HTMLElement | null) => {
    const button = (beside ? e?.previousElementSibling : e?.parentElement) ?? null;
    if (!e || !(button instanceof HTMLElement) || opened.has(e)) return;
    opened.add(e);
    const stop = wired(button, e);
    const focus = () => (e.querySelector<HTMLElement>("[aria-checked=true]") ?? e.querySelector<HTMLElement>(".mni"))?.focus();
    e.addEventListener("toggle", () => {
      if (e.matches(":popover-open")) return focus();
      if (e.contains(document.activeElement)) button.focus();
      stop();
      closed();
    });
    e.showPopover();
    focus();
  };
  const items = all.map((o) => h("button", "mni", { key: o.value, type: "button", role: "menuitemradio", "data-value": o.value, "aria-checked": String(o.value === now), onClick: () => pick(o.value) }, h("span", "", null, o.label)));
  return h("span", "mnu as-surface", { key: "pick", id: popoverId("t", name), ref: wire, popover: "auto", role: "menu", "aria-label": said }, ...items);
}

const opener = (e: HTMLButtonElement | null) => {
  const pop = e?.nextElementSibling;
  if (!e || !(pop instanceof HTMLElement)) return;
  e.popoverTargetElement = pop;
  return peek(e, pop);
};

/// The badge `l` wearing `cls` as a button that opens its popover anchored beside it, each line drawn by `mark`; null for a badge with none.
export function peeked(cls: string, l: Label, mark: (l: Label) => ReactNode[], attrs: Attrs = {}): ReactNode {
  const p = l.popover;
  if (!p) return null;
  const items = p.items.map((i, n) => {
    const tv = toneVar(i.tone);
    return h("span", `pvi ${i.tone ?? ""}`.trim(), { key: n, style: tv ? { "--tc": tv } : undefined }, ...mark(i));
  });
  return createElement(
    Fragment,
    null,
    h("button", `${cls} pvo`, { onClick: (e: MouseEvent) => e.stopPropagation(), ...attrs, type: "button", ref: opener, "aria-haspopup": "dialog", "aria-expanded": "false" }, ...mark(l)),
    h("span", "pov as-surface", { popover: "auto", role: "dialog", "aria-label": p.title || value(l.text) }, p.title ? h("b", "pvt", null, p.title) : null, ...items),
  );
}

/// The attributes that make a panel a drawer with the id `id` when `on`, opened by `drawerOpener`.
export const asDrawer = (on: boolean, id?: string) => (on ? { id, popover: "auto" } : {});

/// Whether the drawer `d` is open over the page.
export const drawerShown = (d: HTMLElement) => d.matches(":popover-open");

/// The button with the classes `cls` and `kids`, named `name` when given, that opens the drawer `id`.
export const drawerOpener = (cls: string, id: string, name: string | null, ...kids: ReactNode[]) =>
  h("button", cls, { type: "button", popoverTarget: id, "aria-label": name ?? undefined, "aria-haspopup": "dialog" }, ...kids);
