/// Settles two-sided card `k` after it turns to its back (`back`) or front: the face turned up shows and its control takes focus, the face turned away hides once its turn has played.
export function settle(k: Element, back: boolean): void {
  const up = k.querySelector<HTMLElement>(back ? ":scope>.b-card__back" : ":scope>.b-card__front");
  const away = k.querySelector<HTMLElement>(back ? ":scope>.b-card__front" : ":scope>.b-card__back");
  up?.classList.remove("away");
  up?.querySelector<HTMLElement>(back ? ":scope>.b-card__turnbar>.b-card__turn" : ":scope>.b-card__turn")?.focus({ preventScroll: true });
  if (!away) return;
  void Promise.allSettled(away.getAnimations().map((a) => a.finished)).then(() => away.classList.toggle("away", k.classList.contains("turned") === back));
}
