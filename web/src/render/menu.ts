import type { Act, Label, PickOption } from "../gen/types.ts";
import { value } from "../core/text.ts";
import { peek, popoverId, wired } from "../menu.ts";
import { fire, offable, sends, urlOf } from "./act.ts";
import type { Ctx } from "./ctx.ts";
import { btn, decorate, el, h } from "./dom.ts";

const companions = new WeakMap<HTMLElement, HTMLElement>();

/// Returns the companion popover sibling for a menu-only button block, if any.
export const companion = (e: HTMLElement): HTMLElement | undefined => companions.get(e);

/// Associates a sibling popover with a rendered trigger button.
export function pairMenu(button: HTMLElement, pop: HTMLElement): HTMLElement {
  companions.set(button, pop);
  return button;
}

const sep = () => {
  const r = el("span", "mnr");
  r.setAttribute("role", "separator");
  return r;
};

/// `pop` as a menu of `acts`, each sending its own tap or action on `block`, a rule before the first destructive one (also at the top after a `first` entry).
export function items<E extends HTMLElement>(pop: E, acts: Act[], c: Ctx, block?: string | null, first = false): E {
  pop.setAttribute("role", "menu");
  const rule = acts.findIndex((a) => a.tone === "bad");
  acts.forEach((a, i) => {
    if (i === rule && (i > 0 || first)) pop.append(sep());
    const x = btn(a.label, a.tone === "bad" ? "mni bad" : "mni", urlOf(a.tap), sends(a.tap, a.action));
    x.setAttribute("role", "menuitem");
    x.onclick = () => fire(a, x, c, block);
    pop.append(offable(x, a));
  });
  return pop;
}

/// The menu `name`: its button showing `label` (or `on.kids` when given, named `said`, or `open` while open, the label wearing the button label finish) with the classes `cls`, then its popover of `acts` (after `first`, an entry that runs `go`, added as it first opens), each sending its own tap or action on `block`; nothing for no entries.
export function menu(
  name: string,
  label: string,
  acts: Act[],
  cls: string,
  c: Ctx,
  on: {
    block?: string | null | undefined;
    said?: string;
    open?: string;
    title?: string;
    expanded?: boolean;
    kids?: Node[];
    kbd?: string[] | null | undefined;
    pressed?: boolean | null | undefined;
    icon?: string | null | undefined;
    first?: { label: string; go: () => void } | undefined;
  } = {},
): HTMLElement[] {
  if (!acts.length && !on.first) return [];
  const id = popoverId(c.screen, on.block ? `${on.block}-${name}` : name);
  const button = Object.assign(h("button", `${cls} mnb`.trim(), ...(on.kids ?? [h("span", "as-button-label", label)])), { type: "button" as const });
  decorate(button, { kbd: on.kbd, pressed: on.pressed, icon: on.icon });
  button.setAttribute("popovertarget", id);
  button.setAttribute("aria-haspopup", "menu");
  button.dataset["menu"] = name;
  if (on.said) button.setAttribute("aria-label", on.said);
  if (on.title) button.title = on.title;
  if (on.title || on.expanded) button.setAttribute("aria-expanded", "false");
  const pop = Object.assign(items(el("span", "mnu as-surface"), acts, c, on.block, !!on.first), { id, popover: "auto" });
  pop.setAttribute("aria-label", on.said ?? label);
  const first = on.first;
  if (first)
    pop.addEventListener("beforetoggle", () => {
      if (pop.querySelector(".mni.mnf")) return;
      const f = btn(first.label, "mni mnf");
      f.setAttribute("role", "menuitem");
      f.onclick = first.go;
      pop.prepend(f);
    });
  const { said, open } = on;
  if (said && open) pop.addEventListener("toggle", () => button.setAttribute("aria-label", pop.matches(":popover-open") ? open : said));
  wired(button, pop);
  return [button, pop];
}

/// The menu `name` of `all`, opened at once in `into` with the focus on the one whose value is `now`: a pick runs `pick` with its value; Esc or a click outside closes it, and `button` gets the focus back.
export function options(name: string, said: string, all: PickOption[], now: unknown, pick: (value: string) => void, c: Ctx, into: HTMLElement, button: HTMLElement): void {
  if (into.querySelector(".mnu")) return;
  const pop = Object.assign(el("span", "mnu as-surface"), { id: popoverId(c.screen, name), popover: "auto" });
  pop.setAttribute("role", "menu");
  pop.setAttribute("aria-label", said);
  for (const o of all) {
    const i = btn(o.label, "mni");
    i.setAttribute("role", "menuitemradio");
    i.setAttribute("aria-checked", String(o.value === now));
    i.dataset["value"] = o.value;
    i.onclick = () => pick(o.value);
    pop.append(i);
  }
  into.append(pop);
  const stop = wired(button, pop);
  const focus = () => (pop.querySelector<HTMLElement>("[aria-checked=true]") ?? pop.querySelector<HTMLElement>(".mni"))?.focus();
  pop.addEventListener("toggle", () => {
    if (pop.matches(":popover-open")) return focus();
    if (pop.contains(document.activeElement)) button.focus();
    stop();
    pop.remove();
  });
  pop.showPopover();
  focus();
}

/// The badge `l` wearing `cls` as a button that opens its popover anchored beside it, each line drawn by `mark`; null for a badge with none.
export function peeked(cls: string, l: Label, mark: <E extends HTMLElement>(e: E, l: Label) => E): DocumentFragment | null {
  const p = l.popover;
  if (!p) return null;
  const b = Object.assign(mark(h("button", `${cls} pvo`), l), { type: "button" });
  b.setAttribute("aria-haspopup", "dialog");
  b.setAttribute("aria-expanded", "false");
  const pop = Object.assign(el("span", "pov as-surface"), { popover: "auto" });
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", p.title || value(l.text));
  if (p.title) pop.append(h("b", "pvt", p.title));
  for (const i of p.items) pop.append(mark(el("span", `pvi ${i.tone ?? ""}`.trim()), i));
  b.popoverTargetElement = pop;
  peek(b, pop);
  const out = document.createDocumentFragment();
  out.append(b, pop);
  return out;
}

/// Makes `panel` a drawer with the id `id` (kept when empty), opened by `drawerOpener`.
export function asDrawer(panel: HTMLElement, id = ""): HTMLElement {
  if (id) panel.id = id;
  panel.setAttribute("popover", "");
  return panel;
}

/// Whether the drawer `d` is open over the page.
export const drawerShown = (d: HTMLElement) => d.matches(":popover-open");

/// The button with the classes `cls` and `kids`, named `name` when given, that opens the drawer `id`.
export function drawerOpener(cls: string, id: string, name: string | null, ...kids: (Node | string)[]): HTMLButtonElement {
  const o = Object.assign(h("button", cls, ...kids), { type: "button" as const });
  o.setAttribute("popovertarget", id);
  if (name !== null) o.setAttribute("aria-label", name);
  o.setAttribute("aria-haspopup", "dialog");
  return o;
}
