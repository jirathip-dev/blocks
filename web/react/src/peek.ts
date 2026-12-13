import { type KeyboardEvent, type MouseEvent, type SyntheticEvent, useContext, useEffect, useRef } from "react";
import type { Row } from "../../src/core/index.ts";
import { arrows } from "../../src/menu.ts";
import { Cx } from "./act.ts";
import { kids } from "./block.ts";
import { avatars, ticked } from "./draw.ts";
import { h } from "./h.ts";
import { entries } from "./menu.ts";

/// A row's open peek, as the HTML renderer draws it: its preview, which runs the row's tap, above its menu, over a blurred screen; `done` runs once it closes.
export function Peek({ b, from, done }: { b: Row; from: () => HTMLElement | null; done: () => void }) {
  const cx = useContext(Cx);
  const d = useRef<HTMLDialogElement>(null);
  const m = useRef<HTMLDivElement>(null);
  useEffect(() => {
    d.current?.showModal();
    d.current?.querySelector<HTMLElement>(".pkp,[role=menuitem]")?.focus();
  }, []);
  useEffect(() => {
    const x = m.current;
    if (!x) return;
    const f = arrows(x);
    x.addEventListener("keydown", f);
    return () => x.removeEventListener("keydown", f);
  }, []);
  const close = () => d.current?.close();
  const go = () => {
    close();
    if (b.tap) from()?.click();
  };
  const title = b.title ?? "";
  const fig = b.figure?.avatars?.length ? avatars(b.figure, `${cx.screen}:${String(b.id)}:peek`, cx.locale.lang === "th") : null;
  const head = h("div", "pkh", null, fig, h("span", "pkt", null, title), b.value != null ? h("span", "pkv", null, ticked(b.value, cx)) : null);
  const keys = (e: KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go());
  const card = h("div", "pkp as-surface", { tabIndex: 0, role: "button", "aria-label": `Open ${title}`.trim(), onClick: go, onKeyDown: keys }, head, h("div", "pkb", null, ...kids(b.peek)));
  const picked = (e: MouseEvent) => e.target instanceof Element && e.target.closest("[role=menuitem]") && close();
  const menu = b.menu?.length ? h("div", "mnu pkm as-surface", { ref: m, role: "menu", "aria-label": title, onClickCapture: picked }, ...entries(b.menu, cx, b.id)) : null;
  const stop = (e: SyntheticEvent) => e.stopPropagation();
  const own = {
    ref: d,
    "aria-label": title,
    onClose: () => (done(), from()?.focus()),
    onClick: (e: MouseEvent) => (stop(e), e.target === e.currentTarget && close()),
    onKeyDown: (e: KeyboardEvent) => (stop(e), e.key === "Escape" && (e.preventDefault(), close())),
    onContextMenu: stop,
  };
  return h("dialog", "pk", own, b.peek?.length ? card : null, menu);
}
