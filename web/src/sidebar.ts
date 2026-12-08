import type { Store } from "./render/ctx.ts";

type Shown = "rail" | "open";
const HOVER_IN = 150;
const HOVER_OUT = 300;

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

/// Runs a drawn sidebar under `root`: hover and focus open the rail, pin pushes the page and is kept in `store` under `key` (the screen's `asked` pin until then), a phone tab calls `sheet` with itself to open its sheet and with null once that sheet closes; returns its undo.
export function behave(root: HTMLElement, key: string, store: Store, asked: boolean, sheet: (by: HTMLElement | null) => void, open?: Set<string>): () => void {
  const q = (s: string) => root.querySelector<HTMLElement>(s);
  const [panel, pin] = [q(".sdp"), q(".sdpin")];
  if (!panel || !pin) return () => {};
  const openers = Array.from(root.querySelectorAll<HTMLElement>(".sdm"));
  let menu: HTMLElement | undefined;
  const life = new AbortController();
  const { signal } = life;
  const on = <K extends keyof HTMLElementEventMap>(e: HTMLElement | null, type: K, f: (ev: HTMLElementEventMap[K]) => void) => e?.addEventListener(type, f, { signal });
  const kept = store.get(key);
  let pinned = kept === null ? asked : kept === "1";
  let shown: Shown = "rail";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const to = (s: Shown) => {
    clearTimeout(timer);
    shown = s;
    root.dataset["side"] = shown === "rail" && pinned ? "pinned" : shown;
    pin.setAttribute("aria-pressed", String(pinned));
    pin.setAttribute("aria-label", pinned ? "unpin sidebar" : "pin sidebar");
  };
  const shut = () => to("rail");
  const lit = (by: HTMLElement | null) => {
    for (const o of openers) o.setAttribute("aria-expanded", String(o === by));
  };
  const hover = (s: Shown, ms: number) => (e: PointerEvent | FocusEvent) => {
    const mouse = !(e instanceof PointerEvent) || e.pointerType === "mouse";
    const inside = s === "rail" && e instanceof FocusEvent && e.relatedTarget instanceof Node && panel.contains(e.relatedTarget);
    if (!mouse || inside || pinned || shown !== (s === "open" ? "rail" : "open")) return;
    clearTimeout(timer);
    timer = setTimeout(() => to(s), ms);
  };
  for (const o of openers)
    on(o, "click", () => {
      menu = o;
      lit(o);
      sheet(o);
    });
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
  on(pin, "click", () => {
    pinned = !pinned;
    store.put(key, pinned ? "1" : "0");
    to("rail");
  });
  on(panel, "pointerenter", hover("open", HOVER_IN));
  on(panel, "focusin", hover("open", HOVER_IN));
  on(panel, "pointerleave", hover("rail", HOVER_OUT));
  on(panel, "focusout", hover("rail", HOVER_OUT));
  on(root, "click", (e) => {
    const d = e.target instanceof Element ? e.target.closest("dialog") : null;
    if (d && e.target instanceof Element && (e.target === d || e.target.closest(".row"))) d.close();
  });
  on(root, "keydown", (e) => {
    if (e.key === "Escape" && shown !== "rail") {
      e.preventDefault();
      shut();
    }
  });
  toggles(root, signal, open);
  lit(null);
  to("rail");
  return () => {
    life.abort();
    clearTimeout(timer);
  };
}
