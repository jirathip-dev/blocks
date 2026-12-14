import { createElement, Fragment, type KeyboardEvent, type MouseEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { apple, type Built, pressed } from "../../src/core/index.ts";
import { Cx, type Props, useCx } from "./act.ts";
import { kids } from "./block.ts";
import { btn } from "./draw.ts";
import { h } from "./h.ts";

/// The command palette: `key` (default `mod+k`, ⌘K on Apple and Ctrl K elsewhere) opens `screen` in a box over the view; its search field's action asks the app for the next screen, and a row's tap runs and closes it.
export type Command = { screen: Built; key?: string; label?: string };

const rows = (d: HTMLElement) => Array.from(d.querySelectorAll<HTMLElement>(".mdb .row.tap"));
const field = (d: HTMLElement) => d.querySelector<HTMLInputElement>('.mdb input[type="search"]');
const own = (d: HTMLElement) => d.querySelector<HTMLInputElement>(".mdb .cmd .cmdq");
const moves = new Map([
  ["ArrowDown", 1],
  ["ArrowUp", -1],
]);

function mark(d: HTMLDialogElement, at: number) {
  const palette = !!own(d);
  d.querySelector(".mdb")?.setAttribute("role", palette ? "presentation" : "listbox");
  d.querySelector<HTMLElement>(".b-cmd__keys")?.toggleAttribute("hidden", palette);
  if (palette) return;
  const all = rows(d), f = field(d);
  all.forEach((r, i) => {
    r.id ||= `b-cmd-${i}`;
    r.setAttribute("role", "option");
    r.setAttribute("aria-selected", String(i === at));
  });
  f?.setAttribute("role", "combobox");
  f?.setAttribute("aria-expanded", "true");
  const on = all[at];
  if (!on) return f?.removeAttribute("aria-activedescendant");
  f?.setAttribute("aria-activedescendant", on.id);
  if (d.open) on.scrollIntoView({ block: "nearest" });
}

/// The palette over a view, drawn from the app's `c.screen` with its own state.
export function Palette({ p, c }: { p: Props; c: Command }): ReactNode {
  const box = useRef<HTMLDialogElement | null>(null);
  const back = useRef<HTMLElement | null>(null);
  const [at, setAt] = useState(0);
  const { cx, ask } = useCx(p, c.screen);
  const key = c.key ?? "mod+k";
  const label = c.label ?? c.screen.title ?? "Search";
  const close = () => {
    const d = box.current;
    if (!d?.open) return;
    d.close();
    if (back.current?.isConnected) back.current.focus();
  };
  useEffect(() => {
    const down = (e: globalThis.KeyboardEvent) => {
      const d = box.current;
      if (!d || !pressed(key, e, apple())) return;
      e.preventDefault();
      if (d.open) return close();
      back.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setAt(0);
      d.showModal();
      (own(d) ?? field(d) ?? rows(d)[0])?.focus();
    };
    addEventListener("keydown", down, true);
    return () => removeEventListener("keydown", down, true);
  }, [key]);
  useEffect(() => setAt(0), [c.screen]);
  useLayoutEffect(() => {
    if (box.current) mark(box.current, Math.max(0, Math.min(at, rows(box.current).length - 1)));
  });
  const keys = (e: KeyboardEvent<HTMLDialogElement>) => {
    const d = e.currentTarget, by = moves.get(e.key), all = rows(d);
    if (own(d)) return;
    if (by === undefined && !(e.key === "Enter" && e.target === field(d))) return;
    e.preventDefault();
    e.stopPropagation();
    if (by !== undefined) setAt((a) => Math.max(0, Math.min(a + by, all.length - 1)));
    else all[Math.min(at, all.length - 1)]?.click();
  };
  const clicked = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget || (e.target instanceof Element && e.target.closest(".row.tap, .cmdo:not([aria-disabled=true])"))) close();
  };
  const head = h("header", "mdh", null, h("span", "mdt", null, label), btn("×", "mdx", undefined, undefined, { "aria-label": "close", onClick: close }));
  const body = h("div", "mdb", { id: "b-cmd-rows", role: "listbox", "aria-label": label }, createElement(Cx.Provider, { value: cx }, ...kids(c.screen.blocks)));
  const cancel = (e: { preventDefault: () => void }) => (e.preventDefault(), close());
  const dialog = h("dialog", "md dlg b-cmd", { ref: box, "aria-label": label, "aria-modal": "true", onCancel: cancel, onClick: clicked, onKeyDownCapture: keys }, head, body, h("footer", "b-cmd__keys", null, "↑ ↓ move · Enter runs · Esc closes"));
  return createElement(Fragment, null, dialog, ask);
}
