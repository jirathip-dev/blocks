import { createElement, type KeyboardEvent, useContext, useEffect, useRef, useState } from "react";
import { apple, type BarToken, hue, initial, type Row, type SeriesColour, tokenKey, tokenListId, tokenMatch, tokenRows, type Tokens, tokenShortcut } from "../../../src/core/index.ts";
import { say } from "../../../src/gesture.ts";
import { type Ctx, Cx } from "../act.ts";
import { Block } from "../block.ts";
import { btn, type V } from "../draw.ts";
import { h } from "../h.ts";

const face = (cls: string, name: string, color?: SeriesColour | null) => h("span", cls, { "aria-hidden": "true", style: { "--who": `var(--cat-${hue(name, color)})` } }, initial(name));

type Pick = Row & { type: "row" };

function useBar(b: Tokens, cx: Ctx) {
  const input = useRef<HTMLInputElement>(null);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [picked, setPicked] = useState<BarToken[]>(b.tokens);
  const [text, setText] = useState(b.query ?? "");
  const [at, setAt] = useState(0);
  const [shut, setShut] = useState(false);
  const [focused, setFocused] = useState(false);
  useEffect(() => setPicked(b.tokens), [b.tokens]);
  const send = (left: BarToken[], values: Record<string, unknown>) => void cx.act({ action: b.action, block: b.id, values: { tokens: left.map((t) => t.id), ...values } });
  const remove = (t: BarToken) => {
    const left = picked.filter((x) => x !== t);
    setPicked(left);
    say(`Removed ${t.name}`);
    input.current?.focus();
    send(left, { removed: t.id });
  };
  const pick = (r: Row | undefined) => {
    if (r?.id == null) return;
    const all = [...picked, { id: r.id, name: r.title ?? r.id }];
    setPicked(all);
    setText("");
    setAt(0);
    input.current?.focus();
    send(all, { picked: r.id });
  };
  const typed = (v: string) => {
    setText(v);
    setShut(false);
    setAt(0);
    const f = b.filter;
    if (!f) return;
    clearTimeout(wait.current);
    wait.current = setTimeout(() => void cx.act({ action: f, block: b.id, values: { query: v } }), 120);
  };
  const vis = tokenRows(b).filter((r) => !picked.some((t) => t.id === r.id) && tokenMatch(r, text));
  const now = Math.max(0, Math.min(at, vis.length - 1));
  const hidden = shut || !focused || (!vis.length && !text);
  const keyed = (k: KeyboardEvent<HTMLInputElement>) => {
    const does = tokenKey(k.nativeEvent, { shown: vis.length, at: now, open: !hidden, typed: text, tokens: picked.length, mac: apple() });
    if (!does) return;
    k.preventDefault();
    const last = picked[picked.length - 1];
    if ("pick" in does) pick(vis[does.pick]);
    else if ("drop" in does) void (last && remove(last));
    else if ("shut" in does) setShut(true);
    else if (hidden) setShut(false);
    else setAt((now + does.move + vis.length) % Math.max(vis.length, 1));
  };
  return { input, picked, text, vis, now, hidden, remove, pick, typed, keyed, setFocused, setShut };
}

type State = ReturnType<typeof useBar>;

function option(s: State, id: string, r: Pick, i: number) {
  const n = s.vis.indexOf(r);
  const key = tokenShortcut(n, apple());
  const keys = key ? { "aria-keyshortcuts": key.keys, "data-key": key.cap } : {};
  return h("div", "tko", { key: r.id ?? i, id: `${id}-${i}`, role: "option", "aria-label": r.title ?? "", "aria-selected": String(n === s.now), hidden: n < 0 || undefined, ...keys }, face("rav", r.title ?? "", null), createElement(Block, { b: r }));
}

function combo(s: State, b: Tokens, id: string, rows: Pick[]) {
  const active = s.vis[s.now];
  return {
    ref: s.input,
    type: "text",
    value: s.text,
    placeholder: b.placeholder ?? "",
    autoComplete: "off",
    role: "combobox",
    "aria-label": b.label,
    "aria-autocomplete": "list",
    "aria-controls": id,
    "aria-expanded": String(!s.hidden),
    "aria-activedescendant": active && !s.hidden ? `${id}-${rows.indexOf(active)}` : undefined,
    onChange: (e: { target: HTMLInputElement }) => s.typed(e.target.value),
    onKeyDown: s.keyed,
    onFocus: () => { s.setShut(false); s.setFocused(true); },
    onBlur: () => s.setFocused(false),
  };
}

export function tokens({ b, hooks }: V<Tokens>) {
  const cx = useContext(Cx);
  const id = tokenListId(cx.screen, b.id);
  const list = useRef<HTMLDivElement>(null);
  const s = useBar(b, cx);
  useEffect(() => list.current?.querySelectorAll(".tko > .row").forEach((r) => r.setAttribute("tabindex", "-1")));
  const rows = tokenRows(b);
  const pills = s.picked.map((t) => h("span", "tok", { key: t.id }, face("tav", t.name, t.color), h("span", "tkn", null, t.name), btn("×", "tkx", undefined, b.action, { "aria-label": `Remove ${t.name}`, onClick: () => s.remove(t) })));
  const tapped = (e: { target: EventTarget; preventDefault: () => void; stopPropagation: () => void }) => {
    const o = e.target instanceof Element ? e.target.closest(".tko") : null;
    const r = rows.find((_, i) => o?.id === `${id}-${i}`);
    if (!r) return;
    e.preventDefault();
    e.stopPropagation();
    s.pick(r);
  };
  const box = { id, ref: list, role: "listbox", "aria-label": b.label, onPointerDown: (e: { preventDefault: () => void }) => e.preventDefault(), onClickCapture: tapped };
  const none = s.vis.length > 0;
  return h(
    "div",
    "tkb",
    hooks,
    h("div", "tkf", null, h("span", "tkl", null, b.label), h("span", "tkp", null, ...pills), h("input", "tki", combo(s, b, id, rows))),
    h("div", "tpl", { hidden: s.hidden || undefined }, h("div", "tkr", box, ...rows.map((r, i) => option(s, id, r, i))), h("p", "tpe", { hidden: none || undefined }, none ? "" : (b.empty ?? "No matches"))),
  );
}
