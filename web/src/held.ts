const HOLD = 400;
const SLOP = 10;

/// Runs `open` on a long press, a right-click, or the ContextMenu or Shift+F10 key on `r`, and swallows the click that ends a long press; returns what stops it.
export function held(r: HTMLElement, open: (key: boolean) => void): () => void {
  r.dataset["peek"] = "";
  r.setAttribute("aria-haspopup", "dialog");
  let timer = 0;
  let long = false;
  let x0 = 0;
  let y0 = 0;
  const stop = () => clearTimeout(timer);
  const settle = () => window.setTimeout(() => (long = false));
  const on: [string, (e: Event) => void, boolean?][] = [
    ["contextmenu", (e) => (e.preventDefault(), stop(), open(false))],
    ["keydown", (e) => e instanceof KeyboardEvent && (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) && (e.preventDefault(), open(true))],
    [
      "pointerdown",
      (e) => {
        long = false;
        if (!(e instanceof PointerEvent) || e.button !== 0) return;
        [x0, y0] = [e.clientX, e.clientY];
        stop();
        timer = window.setTimeout(() => {
          long = true;
          window.addEventListener("pointerup", settle, { capture: true, once: true });
          open(false);
        }, HOLD);
      },
    ],
    ["pointermove", (e) => e instanceof PointerEvent && Math.hypot(e.clientX - x0, e.clientY - y0) >= SLOP && stop()],
    ["pointerup", stop],
    ["pointercancel", stop],
    ["pointerleave", stop],
    [
      "click",
      (e) => {
        if (!long) return;
        long = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      },
      true,
    ],
  ];
  for (const [t, f, cap] of on) r.addEventListener(t, f, cap);
  return () => {
    stop();
    for (const [t, f, cap] of on) r.removeEventListener(t, f, cap);
  };
}
