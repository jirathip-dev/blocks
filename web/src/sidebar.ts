import { word } from "./core/text.ts";
import type { Store } from "./render/ctx.ts";

type Shown = "rail" | "open";
const HOVER_IN = 150;
const HOVER_OUT = 300;
const WIDE = "(min-width: 600px)";

type Fly = { by: HTMLElement; sub: HTMLElement; held: boolean };

function flyouts(root: HTMLElement, signal: AbortSignal, rail: () => boolean, hold: () => void) {
  let at: Fly | null = null;
  let wait: ReturnType<typeof setTimeout> | undefined;
  const o = { signal };
  const shut = () => {
    clearTimeout(wait);
    if (!at) return;
    if (at.sub.matches(":popover-open")) at.sub.hidePopover();
    at.by.setAttribute("aria-expanded", String(!at.sub.hidden));
    at = null;
  };
  const lift = (by: HTMLElement, sub: HTMLElement, held: boolean) => {
    clearTimeout(wait);
    hold();
    const keep = at?.sub === sub && at.held;
    if (at?.sub !== sub) shut();
    const r = by.getBoundingClientRect();
    sub.popover = "manual";
    sub.style.top = `${r.top}px`;
    sub.style.left = `${r.right}px`;
    if (!sub.matches(":popover-open")) sub.showPopover();
    by.setAttribute("aria-expanded", "true");
    at = { by, sub, held: held || keep };
  };
  const later = () => {
    if (!at || at.held) return;
    clearTimeout(wait);
    wait = setTimeout(shut, HOVER_OUT);
  };
  for (const by of root.querySelectorAll<HTMLElement>("button.sdk[aria-controls]:not(.sdm)")) {
    const sub = root.querySelector<HTMLElement>(`#${CSS.escape(by.getAttribute("aria-controls") ?? "")}`);
    if (!sub) continue;
    by.addEventListener("click", (e) => {
      if (!rail()) return;
      e.stopImmediatePropagation();
      if (at?.sub === sub && at.held) shut();
      else lift(by, sub, true);
    }, o);
    by.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && rail() && lift(by, sub, false), o);
    by.addEventListener("pointerleave", later, o);
    sub.addEventListener("pointerenter", () => clearTimeout(wait), o);
    sub.addEventListener("pointerleave", later, o);
  }
  const outside = (e: PointerEvent) => at && e.target instanceof Node && !at.sub.contains(e.target) && !at.by.contains(e.target) && shut();
  document.addEventListener("pointerdown", outside, { signal, capture: true });
  document.addEventListener("keydown", (e) => {
    if (!at || e.key !== "Escape") return;
    e.preventDefault();
    const { by, sub } = at;
    const back = sub.contains(document.activeElement);
    shut();
    if (back) by.focus();
  }, { signal, capture: true });
  return { shut, open: () => at !== null };
}

function toggles(root: HTMLElement, signal: AbortSignal, open?: Set<string>) {
  for (const g of root.querySelectorAll<HTMLElement>("button.sdk[aria-controls]:not(.sdm)")) {
    const id = g.getAttribute("aria-controls") ?? "";
    const key = `sidebar:${id}`;
    const flip = () => {
      const now = g.getAttribute("aria-expanded") !== "true";
      g.setAttribute("aria-expanded", String(now));
      root.querySelector(`#${CSS.escape(id)}`)?.toggleAttribute("hidden", !now);
      if (!open) return;
      if (open.has(key)) open.delete(key);
      else open.add(key);
    };
    g.addEventListener("click", flip, { signal });
  }
}

function watchMenus(panel: HTMLElement, signal: AbortSignal, open: () => void, close: () => void) {
  for (const p of panel.querySelectorAll<HTMLElement>(".sdf .mnu"))
    p.addEventListener("toggle", () => (p.matches(":popover-open") ? open() : close()), { signal });
}

function sheets(root: HTMLElement, signal: AbortSignal, sheet: (by: HTMLElement | null) => void) {
  const openers = Array.from(root.querySelectorAll<HTMLElement>(".sdm"));
  let menu: HTMLElement | undefined;
  const lit = (by: HTMLElement | null) => openers.forEach((o) => o.setAttribute("aria-expanded", String(o === by)));
  for (const o of openers)
    o.addEventListener("click", () => {
      menu = o;
      lit(o);
      sheet(o);
    }, { signal });
  root.addEventListener(
    "close",
    (e) => {
      if (!(e.target instanceof HTMLDialogElement)) return;
      lit(null);
      sheet(null);
      menu?.focus();
    },
    { capture: true, signal },
  );
  root.addEventListener("click", (e) => {
    const d = e.target instanceof Element ? e.target.closest("dialog") : null;
    if (d && e.target instanceof Element && (e.target === d || e.target.closest(".row.tap"))) d.close();
  }, { signal });
  lit(null);
}

/// Runs a drawn sidebar under `root`: hover and focus open the rail, a group in the closed rail flies out beside it on hover or click, pin pushes the page and is kept in `store` under `key` (the screen's `asked` pin until then), a phone tab calls `sheet` with itself to open its sheet and with null once that sheet closes; returns its undo.
export function behave(root: HTMLElement, key: string, store: Store, asked: boolean, sheet: (by: HTMLElement | null) => void, open?: Set<string>, lang?: string | null): () => void {
  const q = (s: string) => root.querySelector<HTMLElement>(s);
  const [panel, pin] = [q(".sdp"), q(".sdpin")];
  if (!panel || !pin) return () => {};
  const life = new AbortController();
  const { signal } = life;
  const on = <K extends keyof HTMLElementEventMap>(e: HTMLElement | null, type: K, f: (ev: HTMLElementEventMap[K]) => void) => e?.addEventListener(type, f, { signal });
  const kept = store.get(key);
  let pinned = kept === null ? asked : kept === "1";
  let shown: Shown = "rail";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const fly = flyouts(root, signal, () => shown === "rail" && !pinned && matchMedia(WIDE).matches, () => clearTimeout(timer));
  const to = (s: Shown) => {
    clearTimeout(timer);
    fly.shut();
    shown = s;
    root.dataset["side"] = shown === "rail" && pinned ? "pinned" : shown;
    pin.setAttribute("aria-pressed", String(pinned));
    pin.setAttribute("aria-label", word(lang, pinned ? "unpinSide" : "pinSide"));
  };
  const menuOpen = () => Boolean(panel.querySelector(".sdf .mnu:popover-open"));
  const hover = (s: Shown, ms: number) => (e: PointerEvent | FocusEvent) => {
    const mouse = !(e instanceof PointerEvent) || e.pointerType === "mouse";
    const inside = s === "rail" && e instanceof FocusEvent && e.relatedTarget instanceof Node && panel.contains(e.relatedTarget);
    if (!mouse || inside || pinned || fly.open() || menuOpen() || shown !== (s === "open" ? "rail" : "open")) return;
    clearTimeout(timer);
    timer = setTimeout(() => to(s), ms);
  };
  const drop = () => {
    if (!menuOpen() && !pinned && shown === "open" && !panel.matches(":hover") && !panel.contains(document.activeElement)) {
      clearTimeout(timer);
      timer = setTimeout(() => to("rail"), HOVER_OUT);
    }
  };
  watchMenus(panel, signal, () => clearTimeout(timer), drop);
  sheets(root, signal, sheet);
  on(pin, "click", () => {
    pinned = !pinned;
    store.put(key, pinned ? "1" : "0");
    to("rail");
  });
  on(panel, "pointerenter", hover("open", HOVER_IN));
  on(panel, "focusin", hover("open", HOVER_IN));
  on(panel, "pointerleave", hover("rail", HOVER_OUT));
  on(panel, "focusout", hover("rail", HOVER_OUT));
  on(root, "keydown", (e) => {
    if (e.key === "Escape" && shown !== "rail" && !menuOpen()) {
      e.preventDefault();
      to("rail");
    }
  });
  toggles(root, signal, open);
  to("rail");
  return () => {
    fly.shut();
    life.abort();
    clearTimeout(timer);
  };
}
