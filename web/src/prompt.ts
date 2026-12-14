const FILL = "blocks-fill";

/// Sends `text` to the first composer in `from`'s tree; false when it has none.
export function fill(from: Element, text: string): boolean {
  let top = from;
  while (top.parentElement) top = top.parentElement;
  const cmp = top.querySelector(".cmp");
  cmp?.dispatchEvent(new CustomEvent(FILL, { detail: text }));
  return cmp != null;
}

const filled = (e: Event): string | null => (e instanceof CustomEvent && typeof e.detail === "string" ? e.detail : null);

/// Calls `put` with each fill's text that reaches `at`; returns the call that stops listening.
export function onFill(at: Element | null, put: (text: string) => void): () => void {
  const on = (e: Event) => {
    const t = filled(e);
    if (t != null) put(t);
  };
  at?.addEventListener(FILL, on);
  return () => at?.removeEventListener(FILL, on);
}

/// Lets fills reaching `box` replace `ta`'s text as typing would, then focus it with the caret at the end; returns `box`.
export function fillInto<T extends Element>(box: T, ta: HTMLTextAreaElement): T {
  onFill(box, (t) => {
    ta.value = t;
    ta.dispatchEvent(new Event("input"));
    ta.focus();
    ta.setSelectionRange(t.length, t.length);
  });
  return box;
}

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/// Moves focus among `box`'s buttons and links on an arrow key, Home or End; left and right swap right to left.
export function roam(e: { key: string; target: EventTarget | null; preventDefault(): void }, box: HTMLElement): void {
  const all = [...box.querySelectorAll<HTMLElement>("button, a")];
  const at = all.findIndex((x) => x === e.target);
  const across = e.key === "ArrowLeft" || e.key === "ArrowRight";
  const flip = across && box.closest("[dir=rtl]") ? -1 : 1;
  const step = (STEP[e.key] ?? 0) * flip;
  let to = step && at >= 0 ? (at + step + all.length) % all.length : -1;
  if (e.key === "Home") to = 0;
  if (e.key === "End") to = all.length - 1;
  const x = all[to];
  if (!x) return;
  e.preventDefault();
  x.focus();
}
