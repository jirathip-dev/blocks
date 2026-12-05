import type { Act } from "../gen/types.ts";
import { popoverId, wired } from "../menu.ts";
import { offable, sends, urlOf } from "./act.ts";
import type { Ctx } from "./ctx.ts";
import { btn, el, h } from "./dom.ts";

const sep = () => {
  const r = el("span", "mnr");
  r.setAttribute("role", "separator");
  return r;
};

/// The menu `name`: its button showing `label` with the classes `cls`, then its popover of `acts`, each sending its own tap or action; nothing for no acts.
export function menu(name: string, label: string, acts: Act[], cls: string, c: Ctx): HTMLElement[] {
  if (!acts.length) return [];
  const id = popoverId(c.screen, name);
  const button = Object.assign(h("button", `${cls} mnb`.trim(), h("span", "", label)), { type: "button" });
  button.setAttribute("popovertarget", id);
  button.setAttribute("aria-haspopup", "menu");
  button.dataset["menu"] = name;
  const pop = Object.assign(el("span", "mnu as-surface"), { id, popover: "auto" });
  pop.setAttribute("role", "menu");
  pop.setAttribute("aria-label", label);
  const rule = acts.findIndex((a) => a.tone === "bad");
  acts.forEach((a, i) => {
    if (i === rule && i > 0) pop.append(sep());
    const x = btn(a.label, a.tone === "bad" ? "mni bad" : "mni", urlOf(a.tap), sends(a.tap, a.action));
    x.setAttribute("role", "menuitem");
    x.onclick = () => (a.tap ? c.tap(a.tap) : c.act({ action: a.action, values: a.values, confirm: a.confirm }, x));
    pop.append(offable(x, a));
  });
  wired(button, pop);
  return [button, pop];
}
