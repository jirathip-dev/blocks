const AFTER = "left:calc(100% + var(--s1));color:var(--fg)";

/// Draws each bar's label in its bar, else after it while it fits before the next bar, else leaves it off with the label as the bar's tooltip.
export function fitLabels(root: HTMLElement): void {
  if (!root.isConnected) return;
  for (const wrap of root.querySelectorAll<HTMLElement>(".tmw.tmas")) {
    wrap.style.setProperty("--tm-as", "max-content");
    const widest = Math.max(0, ...[...wrap.querySelectorAll<HTMLElement>(".tma")].map((cell) => Math.ceil(cell.getBoundingClientRect().width)));
    if (widest) wrap.style.setProperty("--tm-as", `min(calc(var(--s4) * 10), max(calc(var(--hit) * 2 + var(--s3) * 2), ${widest}px))`);
    else wrap.style.removeProperty("--tm-as");
  }
  for (const t of root.querySelectorAll<HTMLElement>(".tmb>.tmbx")) {
    const w = t.parentElement;
    const body = w?.querySelector<HTMLElement>(":scope>.tmbb");
    if (!w || !body) continue;
    t.hidden = false;
    t.style.cssText = "";
    body.removeAttribute("title");
    const pad = getComputedStyle(w);
    if (!w.classList.contains("out") && t.offsetWidth <= w.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight)) continue;
    t.style.cssText = AFTER;
    const room = (Number(w.style.getPropertyValue("--gap")) * w.offsetWidth) / Number(w.style.getPropertyValue("--d"));
    t.hidden = t.offsetWidth + 2 * (t.offsetLeft - w.clientWidth) > room;
    if (t.hidden) body.title = t.textContent ?? "";
  }
}

/// Fits a timeline's bar labels now and again whenever it resizes or its fonts load; returns the stop.
export function watchLabels(root: HTMLElement): () => void {
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => fitLabels(root)) : null;
  ro?.observe(root);
  fitLabels(root);
  void document.fonts?.ready.then(() => fitLabels(root));
  return () => ro?.disconnect();
}
