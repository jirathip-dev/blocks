import { scroller } from "./paging.ts";

/// Lights the message `at` of the drawn screen `s` and lands on it; an id that is no message there leaves the screen as drawn.
export function openAt(s: HTMLElement, at: string): void {
  const m = Array.from(s.querySelectorAll<HTMLElement>(".msg")).find((e) => e.dataset["id"] === at);
  if (!m) return;
  m.classList.add("lit");
  land(s);
}

/// Scrolls the screen `s` before its next paint so its lit message's top sits a quarter of the view below the bar, or at the bar when it is taller than the view.
export function land(s: HTMLElement): void {
  globalThis.requestAnimationFrame?.(() => {
    const m = s.querySelector<HTMLElement>(".msg.lit");
    if (!m?.isConnected) return;
    const view = scroller(m);
    const page = view === document.scrollingElement || view === document.documentElement;
    const top = page ? 0 : view.getBoundingClientRect().top;
    const head = s.querySelector(".tabh")?.getBoundingClientRect();
    const bar = head && (page || head.bottom > top) ? head.height : 0;
    const room = (page ? innerHeight : view.clientHeight) - bar;
    view.scrollTop += m.getBoundingClientRect().top - top - bar - (m.offsetHeight > room ? 0 : room / 4);
  });
}
