/// Folds the row `r`'s buttons into its ⋯ menu when the line they sit on is narrower than they need, and unfolds them once it is wide enough.
export function fold(r: HTMLElement): void {
  const s = r.querySelector<HTMLElement>(":scope>.rbs");
  if (!s) return;
  r.classList.remove("fold");
  const all = [...s.children].map((c) => c.getBoundingClientRect());
  const need = all.length ? Math.max(...all.map((b) => b.right)) - Math.min(...all.map((b) => b.left)) : 0;
  r.classList.toggle("fold", need > s.clientWidth + 1);
}
