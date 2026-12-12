import { apple } from "../../core/keys.ts";
import { hue, initial } from "../../core/kind/message.ts";
import { tokenKey, tokenListId, tokenMatch, tokenRows, tokenShortcut } from "../../core/kind/tokens.ts";
import type { BarToken, Row, SeriesColour, Tokens } from "../../gen/types.ts";
import { say } from "../../gesture.ts";
import { render } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";

const face = (cls: string, name: string, color?: SeriesColour | null) => {
  const f = h("span", cls, initial(name));
  f.style.setProperty("--who", `var(--cat-${hue(name, color)})`);
  f.setAttribute("aria-hidden", "true");
  return f;
};

const typing = new Set<string>();

type Option = { r: Row; o: HTMLElement };
type Bar = { b: Tokens; c: Ctx; id: string; mac: boolean; picked: BarToken[]; at: number; shut: boolean; input: HTMLInputElement; pills: HTMLElement; pane: HTMLElement; empty: HTMLElement; rows: Option[] };

const shown = (s: Bar) => s.rows.filter(({ r }) => !s.picked.some((t) => t.id === r.id) && tokenMatch(r, s.input.value));

function mark(s: Bar): void {
  const vis = shown(s);
  s.at = Math.max(0, Math.min(s.at, vis.length - 1));
  const open = !s.shut && document.activeElement === s.input;
  s.pane.hidden = !open || (!vis.length && !s.input.value);
  s.empty.hidden = vis.length > 0;
  s.empty.textContent = vis.length ? "" : (s.b.empty ?? "No matches");
  s.input.setAttribute("aria-expanded", String(!s.pane.hidden));
  s.rows.forEach(({ o }, i) => {
    const n = vis.findIndex((v) => v.o === o);
    const key = tokenShortcut(n, s.mac);
    o.id = `${s.id}-${i}`;
    o.hidden = n < 0;
    o.setAttribute("aria-selected", String(n === s.at));
    o.toggleAttribute("data-key", key != null);
    o.toggleAttribute("aria-keyshortcuts", key != null);
    if (key) {
      o.setAttribute("data-key", key.cap);
      o.setAttribute("aria-keyshortcuts", key.keys);
    }
  });
  const on = vis[s.at];
  if (on && !s.pane.hidden) s.input.setAttribute("aria-activedescendant", on.o.id);
  else s.input.removeAttribute("aria-activedescendant");
}

const send = (s: Bar, values: Record<string, unknown>) => void s.c.act({ action: s.b.action, block: s.b.id, values: { tokens: s.picked.map((t) => t.id), ...values } }, s.input);

function remove(s: Bar, t: BarToken): void {
  s.picked = s.picked.filter((x) => x !== t);
  draw(s);
  say(`Removed ${t.name}`);
  s.input.focus();
  send(s, { removed: t.id });
}

function pick(s: Bar, r: Row | undefined): void {
  if (r?.id == null) return;
  s.picked = [...s.picked, { id: r.id, name: r.title ?? r.id }];
  s.input.value = "";
  s.at = 0;
  draw(s);
  s.input.focus();
  send(s, { picked: r.id });
}

function pill(s: Bar, t: BarToken): HTMLElement {
  const x = btn("×", "tkx", undefined, s.b.action);
  x.setAttribute("aria-label", `Remove ${t.name}`);
  x.onclick = () => remove(s, t);
  return h("span", "tok", face("tav", t.name, t.color), h("span", "tkn", t.name), x);
}

function draw(s: Bar): void {
  s.pills.replaceChildren(...s.picked.map((t) => pill(s, t)));
  mark(s);
}

function keyed(s: Bar, k: KeyboardEvent): void {
  const vis = shown(s);
  const does = tokenKey(k, { shown: vis.length, at: s.at, open: !s.pane.hidden, typed: s.input.value, tokens: s.picked.length, mac: s.mac });
  if (!does) return;
  k.preventDefault();
  if ("pick" in does) return pick(s, vis[does.pick]?.r);
  const last = s.picked[s.picked.length - 1];
  if ("drop" in does) return void (last && remove(s, last));
  if ("shut" in does) s.shut = true;
  else if (s.pane.hidden) s.shut = false;
  else s.at = (s.at + does.move + vis.length) % Math.max(vis.length, 1);
  mark(s);
}

function options(b: Tokens, c: Ctx, list: HTMLElement): Option[] {
  return tokenRows(b).flatMap((r) => {
    const e = render(r, c);
    if (!e) return [];
    e.tabIndex = -1;
    const o = h("div", "tko", face("rav", r.title ?? "", null), e);
    o.setAttribute("role", "option");
    o.setAttribute("aria-label", r.title ?? "");
    list.append(o);
    return [{ r, o }];
  });
}

function listen(s: Bar, list: HTMLElement, key: string): void {
  let wait: ReturnType<typeof setTimeout> | undefined;
  const { input, b, c } = s;
  input.addEventListener("focus", () => (typing.add(key), (s.shut = false), mark(s)));
  input.addEventListener("blur", () => (setTimeout(() => input.isConnected && typing.delete(key)), mark(s)));
  input.addEventListener("input", () => {
    [s.shut, s.at] = [false, 0];
    mark(s);
    const f = b.filter;
    if (!f) return;
    clearTimeout(wait);
    wait = setTimeout(() => void c.act({ action: f, block: b.id, values: { query: input.value } }, input), 120);
  });
  input.addEventListener("keydown", (k) => keyed(s, k));
  list.addEventListener("pointerdown", (e) => e.preventDefault());
  const tapped = (e: Event) => {
    const o = e.target instanceof Element ? e.target.closest(".tko") : null;
    const r = s.rows.find((x) => x.o === o);
    if (!r) return;
    e.preventDefault();
    e.stopPropagation();
    pick(s, r.r);
  };
  list.addEventListener("click", tapped, true);
}

export function tokens(b: Tokens, c: Ctx): HTMLElement {
  const key = `${c.screen}:${b.id ?? "tokens"}`;
  const id = tokenListId(c.screen, b.id);
  const input = Object.assign(el("input", "tki"), { type: "text", value: b.query ?? "", placeholder: b.placeholder ?? "", autocomplete: "off" });
  for (const [k, v] of Object.entries({ role: "combobox", "aria-label": b.label, "aria-autocomplete": "list", "aria-controls": id, "aria-expanded": "false" })) input.setAttribute(k, v);
  const list = el("div", "tkr");
  list.id = id;
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", b.label);
  const empty = el("p", "tpe");
  const s: Bar = { b, c, id, mac: apple(), picked: [...b.tokens], at: 0, shut: false, input, pills: el("span", "tkp"), pane: h("div", "tpl", list, empty), empty, rows: options(b, c, list) };
  listen(s, list, key);
  const bar = h("div", "tkf", h("span", "tkl", b.label), s.pills, input);
  bar.onclick = (e) => e.target === bar && input.focus();
  draw(s);
  if (typing.has(key)) queueMicrotask(() => input.isConnected && input.focus());
  return h("div", "tkb", bar, s.pane);
}
