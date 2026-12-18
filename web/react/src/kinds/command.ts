import { type KeyboardEvent, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { apple, type Command, type CommandItem, hitRuns, kbdAriaShortcuts, typing } from "../../../src/core/index.ts";
import { commandEmpty, commandFirst, commandOn, commandPressed, commandSeen, commandStep, commandTyping, type Found, type Shown } from "../../../src/core/kind/command.ts";
import { type Ctx, Cx } from "../act.ts";
import { emptyView, iconTileView, kbds, sends, tag, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";
import { svgIcon } from "../icon.ts";

const label = (f: Found) => h("span", "cmdn", null, ...hitRuns(f.item.label, f.hits).map((r, i) => (r.hit ? h("b", "", { key: i }, r.text) : r.text)));

function useShortcuts(root: { current: HTMLElement | null }, b: Command, run: (c: CommandItem) => void) {
  const live = useRef({ b, run });
  live.current = { b, run };
  useEffect(() => {
    const hear = (e: globalThis.KeyboardEvent) => {
      const el = root.current;
      const d = el?.closest("dialog");
      if (!el || e.defaultPrevented || (d && !d.open) || el.closest("[hidden]")) return;
      if (commandTyping(e.target) && !(e.target instanceof Element && el.contains(e.target))) return;
      const c = live.current.b.groups.flatMap((g) => g.items).find((x) => x.shortcut?.length && commandPressed(x.shortcut, e, apple()));
      if (!c) return;
      e.preventDefault();
      live.current.run(c);
    };
    addEventListener("keydown", hear);
    return () => removeEventListener("keydown", hear);
  }, [root]);
}

function option(f: Found, id: string, on: boolean, run: (c: CommandItem) => void, cx: Ctx) {
  const c = f.item;
  const keys = c.shortcut ?? [];
  const href = commandOn(c) ? urlOf(c.tap) : undefined;
  return h(
    href ? "a" : "button",
    "cmdo",
    {
      key: c.id,
      id,
      ...(href ? { href, target: "_blank", rel: "noopener" } : { type: "button" }),
      tabIndex: -1,
      role: "option",
      "aria-selected": String(on),
      "aria-disabled": commandOn(c) ? undefined : "true",
      "aria-keyshortcuts": keys.length ? kbdAriaShortcuts(keys) : undefined,
      "data-action": c.tap ? sends(c.tap) : undefined,
      onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault(),
      onClick: (e: { preventDefault: () => void }) => (e.preventDefault(), run(c)),
    },
    c.icon?.trim() ? iconTileView(c.icon, null, false, " cmdt") : null,
    h("span", "cmdb", null, label(f), c.subtitle ? h("span", "cmds", null, c.subtitle) : null),
    c.badge ? tag("cmdbd", c.badge, cx) : null,
    keys.length ? h("span", "cmdk", null, kbds(keys, true)) : null,
  );
}

function groupsView(seen: Shown[], ids: string, at: number, run: (c: CommandItem) => void, cx: Ctx) {
  let n = -1;
  return seen.map((g, k) => {
    const head = `${ids}-g${k}`;
    const items = g.items.map((f) => {
      n += 1;
      return option(f, `${ids}-${n}`, n === at, run, cx);
    });
    return h("div", "cmdg", { key: k, role: "group", "aria-labelledby": g.heading ? head : undefined }, g.heading ? h("div", "cmdh", { id: head, role: "presentation" }, g.heading) : null, ...items);
  });
}

function fieldView(name: string, ids: string, q: string, at: number, type: (v: string) => void, keyed: (e: KeyboardEvent<HTMLInputElement>) => void) {
  return h("input", "cmdq", {
    type: "text",
    value: q,
    placeholder: name,
    autoComplete: "off",
    spellCheck: false,
    role: "combobox",
    "aria-expanded": "true",
    "aria-controls": `${ids}-l`,
    "aria-autocomplete": "list",
    "aria-label": name,
    "aria-activedescendant": at >= 0 ? `${ids}-${at}` : undefined,
    onChange: (e: { target: { value: string } }) => type(e.target.value),
    onKeyDown: keyed,
  });
}

/// A command palette: its search field, the grouped commands it filters as you type, a highlight the arrow keys move, Enter to run, its empty state and foot hints.
export function command({ b, hooks }: V<Command>) {
  const cx = useContext(Cx);
  const ids = useId().replace(/:/g, "");
  const root = useRef<HTMLDivElement | null>(null);
  const [q, setQ] = useState("");
  const seen = useMemo(() => commandSeen(b.groups, q), [b.groups, q]);
  const order = seen.flatMap((g) => g.items.map((f) => f.item));
  const [at, setAt] = useState(() => commandFirst(order));
  const query = b.query;
  const ask = useMemo(() => (query ? typing((v) => cx.act({ action: query, block: b.id ?? undefined, values: { q: v } }), () => {}, 120) : undefined), [query, b.id, cx]);
  const run = (c: CommandItem) => {
    if (!commandOn(c) || !c.tap) return;
    const d = root.current?.closest("dialog");
    cx.tap(c.tap);
    if (d?.open) d.dispatchEvent(new Event("cancel", { cancelable: true }));
  };
  useShortcuts(root, b, run);
  useEffect(() => setAt(commandFirst(order)), [seen]);
  useEffect(() => {
    if (at >= 0) document.getElementById(`${ids}-${at}`)?.scrollIntoView?.({ block: "nearest" });
  }, [at, ids]);
  const type = (v: string) => {
    setQ(v);
    ask?.key(v);
  };
  const keyed = (e: KeyboardEvent<HTMLInputElement>) => {
    const to = commandStep(order, at, e.key);
    if (to !== null) {
      e.preventDefault();
      setAt(to);
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      const c = order[at];
      if (c) run(c);
    } else if (e.key === "Escape" && !root.current?.closest("dialog") && q) {
      e.preventDefault();
      type("");
    }
  };
  const name = b.placeholder || "Search commands";
  const groups = groupsView(seen, ids, at, run, cx);
  const field = fieldView(name, ids, q, at, type, keyed);
  return h(
    "div",
    "cmd",
    { ...hooks, ref: root, "data-cmd": `${cx.screen}/${b.id ?? ""}`, "data-query": query ?? undefined },
    h("div", "cmdf", null, svgIcon("search", "cmdi"), field),
    h("div", "cmdl", { id: `${ids}-l`, role: "listbox", "aria-label": name, hidden: seen.length ? undefined : true }, ...groups),
    h("div", "cmde", { role: "status", hidden: seen.length ? true : undefined }, emptyView(commandEmpty(b), cx, b.id)),
    b.footer?.length ? h("div", "cmdx", null, ...b.footer.map((f, i) => h("span", "cmdxh", { key: i }, kbds(f.kbd, false), f.label))) : null,
  );
}
