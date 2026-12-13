import type { Row } from "../gen/types.ts";
import { held } from "../held.ts";
import { arrows } from "../menu.ts";
import { kids } from "./block.ts";
import type { Ctx } from "./ctx.ts";
import { el, h } from "./dom.ts";
import { items } from "./menu.ts";
import { avatars } from "./stack.ts";
import { ticked } from "./text.ts";

function opened(b: Row, c: Ctx, from: HTMLElement, key: boolean): HTMLDialogElement {
  const d = el("dialog", "pk");
  if (!key) d.dataset["pointer"] = "";
  d.setAttribute("aria-label", b.title ?? "");
  const title = b.title ?? "";
  const fig = b.figure?.avatars?.length ? [avatars(b.figure, `${c.screen}:${String(b.id)}:peek`, c.locale?.lang === "th")] : [];
  const head = h("div", "pkh", ...fig, h("span", "pkt", title), ...(b.value != null ? [h("span", "pkv", ticked(b.value))] : []));
  const card = h("div", "pkp as-surface", head, h("div", "pkb", ...kids(b.peek, c)));
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", `Open ${title}`.trim());
  const go = () => {
    d.close();
    if (b.tap) from.click();
  };
  card.onclick = go;
  card.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go());
  if (b.peek?.length) d.append(card);
  if (b.menu?.length) {
    const m = items(el("div", "mnu pkm as-surface"), b.menu, c, b.id);
    m.setAttribute("aria-label", title);
    m.addEventListener("keydown", arrows(m));
    m.addEventListener("click", (e) => e.target instanceof Element && e.target.closest("[role=menuitem]") && d.close(), true);
    d.append(m);
  }
  d.onclick = (e) => e.target === d && d.close();
  d.onkeydown = (e) => {
    delete d.dataset["pointer"];
    if (e.key === "Escape") {
      e.preventDefault();
      d.close();
    }
  };
  d.addEventListener("close", () => {
    d.remove();
    from.focus();
  });
  (from.closest(".scr") ?? from.parentElement ?? from).append(d);
  d.showModal();
  lift(d, from);
  (card.isConnected ? card : d.querySelector<HTMLElement>("[role=menuitem]"))?.focus();
  return d;
}

function lift(d: HTMLDialogElement, from: HTMLElement): void {
  const r = from.getBoundingClientRect();
  const pad = parseFloat(getComputedStyle(d).getPropertyValue("--s4")) || 0;
  const x = Math.min(Math.max(pad, r.left), innerWidth - d.offsetWidth - pad);
  const y = Math.min(Math.max(pad, r.top - pad), innerHeight - d.offsetHeight - pad);
  d.style.setProperty("--pk-x", `${Math.max(pad, x)}px`);
  d.style.setProperty("--pk-y", `${Math.max(pad, y)}px`);
}

/// Lets a long press, a right-click, or the ContextMenu or Shift+F10 key on the row `r` lift its peek, if it has one, above its menu.
export function peeks(r: HTMLElement, b: Row, c: Ctx): void {
  let shown: HTMLDialogElement | null = null;
  held(r, (key) => {
    if (!shown?.open) shown = opened(b, c, r, key);
  });
}
