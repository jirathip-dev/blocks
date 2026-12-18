import { typing } from "../../core/field/match.ts";
import { apple, kbdAriaShortcuts } from "../../core/keys.ts";
import { commandEmpty, commandFirst, commandOn, commandPressed, commandSeen, commandStep, commandTyping, type Found } from "../../core/kind/command.ts";
import { hitRuns } from "../../core/text.ts";
import type { Command, CommandItem } from "../../gen/types.ts";
import { sends, urlOf } from "../act.ts";
import { tag } from "../badge.ts";
import { iconTileNode } from "../../theme.ts";
import { emptyNode } from "../chrome.ts";
import type { Ctx } from "../ctx.ts";
import { el, h, kbds } from "../dom.ts";
import { svgIcon } from "../icon.ts";

type P = { b: Command; c: Ctx; root: HTMLElement; input: HTMLInputElement; list: HTMLElement; none: HTMLElement; ids: string; q: string; at: number; order: CommandItem[]; rows: HTMLElement[] };

const queries = new Map<string, string>();
let made = 0;

const popup = (e: HTMLElement) => e.closest("dialog");

function label(f: Found): HTMLElement {
  const n = el("span", "cmdn");
  n.append(...hitRuns(f.item.label, f.hits).map((r) => (r.hit ? h("b", "", r.text) : r.text)));
  return n;
}

function row(p: P, f: Found, i: number): HTMLElement {
  const c = f.item;
  const href = commandOn(c) ? urlOf(c.tap) : undefined;
  const o = el(href ? "a" : "button", "cmdo");
  if (href) Object.assign(o, { href, target: "_blank", rel: "noopener" });
  else o.setAttribute("type", "button");
  o.tabIndex = -1;
  o.id = `${p.ids}-${i}`;
  o.setAttribute("role", "option");
  if (!commandOn(c)) o.setAttribute("aria-disabled", "true");
  const tap = c.tap;
  const action = tap ? sends(tap) : undefined;
  if (typeof action === "string" && action) o.dataset["action"] = action;
  if (c.icon?.trim()) o.append(iconTileNode(c.icon, null, false, " cmdt"));
  const body = h("span", "cmdb", label(f));
  if (c.subtitle) body.append(h("span", "cmds", c.subtitle));
  o.append(body);
  if (c.badge) o.append(tag("cmdbd", c.badge));
  if (c.shortcut?.length) {
    o.setAttribute("aria-keyshortcuts", kbdAriaShortcuts(c.shortcut));
    o.append(h("span", "cmdk", kbds(c.shortcut, o)));
  }
  o.onmousedown = (e) => e.preventDefault();
  o.onclick = (e) => (e.preventDefault(), run(p, c));
  return o;
}

function mark(p: P, scroll: boolean) {
  p.rows.forEach((r, i) => r.setAttribute("aria-selected", String(i === p.at)));
  const on = p.rows[p.at];
  if (on) p.input.setAttribute("aria-activedescendant", on.id);
  else p.input.removeAttribute("aria-activedescendant");
  if (on && scroll) on.scrollIntoView({ block: "nearest" });
}

function draw(p: P) {
  const seen = commandSeen(p.b.groups, p.q);
  p.order = [];
  p.rows = [];
  const groups = seen.map((g, k) => {
    const box = el("div", "cmdg");
    box.setAttribute("role", "group");
    if (g.heading) {
      const head = h("div", "cmdh", g.heading);
      head.id = `${p.ids}-g${k}`;
      head.setAttribute("role", "presentation");
      box.setAttribute("aria-labelledby", head.id);
      box.append(head);
    }
    for (const f of g.items) {
      const r = row(p, f, p.rows.length);
      p.order.push(f.item);
      p.rows.push(r);
      box.append(r);
    }
    return box;
  });
  p.list.replaceChildren(...groups);
  p.list.hidden = !seen.length;
  p.none.hidden = !!seen.length;
  p.at = commandFirst(p.order);
  mark(p, false);
}

function run(p: P, c: CommandItem) {
  if (!commandOn(c) || !c.tap) return;
  const d = popup(p.root);
  p.c.tap(c.tap);
  if (d?.open) d.dispatchEvent(new Event("cancel", { cancelable: true }));
}

function keyed(p: P, e: KeyboardEvent) {
  const to = commandStep(p.order, p.at, e.key);
  if (to !== null) {
    e.preventDefault();
    p.at = to;
    mark(p, true);
  } else if (e.key === "Enter" && !e.isComposing) {
    e.preventDefault();
    const c = p.order[p.at];
    if (c) run(p, c);
  } else if (e.key === "Escape" && !popup(p.root) && p.q) {
    e.preventDefault();
    p.input.value = "";
    typed(p, "");
  }
}

function typed(p: P, q: string, send?: (q: string) => void) {
  p.q = q;
  queries.set(p.root.dataset["cmd"] ?? "", q);
  draw(p);
  send?.(q);
}

function shortcuts(p: P) {
  const doc = p.root.ownerDocument;
  const hear = (e: KeyboardEvent) => {
    if (!p.root.isConnected) return doc.removeEventListener("keydown", hear);
    const d = popup(p.root);
    if (e.defaultPrevented || (d && !d.open) || p.root.closest("[hidden]")) return;
    if (commandTyping(e.target) && e.target !== p.input) return;
    const c = p.b.groups.flatMap((g) => g.items).find((x) => x.shortcut?.length && commandPressed(x.shortcut, e, apple()));
    if (!c) return;
    e.preventDefault();
    run(p, c);
  };
  doc?.addEventListener("keydown", hear);
}

/// A command palette: its search field, the grouped commands it filters as you type, a highlight the arrow keys move, Enter to run, its empty state and foot hints.
export function command(b: Command, c: Ctx): HTMLElement {
  const key = `${c.screen}/${b.id ?? ""}`;
  const ids = `b-cmd${++made}`;
  const name = b.placeholder || "Search commands";
  const was = typeof document === "undefined" ? null : document.activeElement;
  const had = was instanceof HTMLInputElement && was.classList.contains("cmdq") && was.closest<HTMLElement>(".cmd")?.dataset["cmd"] === key;
  const input = Object.assign(el("input", "cmdq"), { type: "text", placeholder: name, autocomplete: "off", spellcheck: false });
  for (const [k, v] of Object.entries({ role: "combobox", "aria-expanded": "true", "aria-controls": `${ids}-l`, "aria-autocomplete": "list", "aria-label": name })) input.setAttribute(k, v);
  const list = el("div", "cmdl");
  list.id = `${ids}-l`;
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", name);
  const none = h("div", "cmde", emptyNode(commandEmpty(b), c, b.id));
  none.setAttribute("role", "status");
  const glass = svgIcon("search", "cmdi");
  const root = h("div", "cmd", h("div", "cmdf", ...(glass ? [glass] : []), input), list, none);
  root.dataset["cmd"] = key;
  if (b.query) root.dataset["query"] = b.query;
  if (b.footer?.length) root.append(h("div", "cmdx", ...b.footer.map((f) => h("span", "cmdxh", kbds(f.kbd), f.label))));
  const q = queries.get(key) ?? "";
  input.value = q;
  const p: P = { b, c, root, input, list, none, ids, q, at: -1, order: [], rows: [] };
  const query = b.query;
  const ask = query ? typing((v) => c.act({ action: query, block: b.id, values: { q: v } }), (on) => list.setAttribute("aria-busy", String(on)), 120) : undefined;
  input.addEventListener("input", () => typed(p, input.value, ask?.key));
  input.addEventListener("keydown", (e) => keyed(p, e));
  draw(p);
  shortcuts(p);
  if (had)
    queueMicrotask(() => {
      if (!input.isConnected) return;
      input.focus();
      input.setSelectionRange(q.length, q.length);
    });
  return root;
}
