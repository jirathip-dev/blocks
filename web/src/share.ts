import { calm } from "./paging.ts";

type Pair = { e: HTMLElement; twin: HTMLElement };

const pairs = (inside: HTMLElement): Pair[] =>
  Array.from(inside.querySelectorAll<HTMLElement>("[data-share]")).flatMap((e) => {
    const id = e.dataset["share"];
    const twin = Array.from(document.querySelectorAll<HTMLElement>("[data-share]")).find((x) => x.dataset["share"] === id && !inside.contains(x));
    return twin ? [{ e, twin }] : [];
  });

const landed = (e: HTMLElement) => e.dispatchEvent(new CustomEvent("blocks-landed"));

function fly(e: HTMLElement, from: DOMRect, end: () => void) {
  const to = e.getBoundingClientRect();
  const s = getComputedStyle(e);
  const ms = 2 * parseFloat(s.getPropertyValue("--settle"));
  if (calm(e) || !(ms > 0) || !to.width || !to.height) return end();
  const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
  const a = e.animate([{ transformOrigin: "0 0", transform: start }, { transformOrigin: "0 0", transform: "none" }], { duration: ms, easing: s.getPropertyValue("--ease").trim() || "ease" });
  a.onfinish = a.oncancel = end;
}

/// Grows each `[data-share]` in an opened `inside` out of the same id drawn outside it, then sends it `blocks-landed`; with Reduce Motion it is already in place and lands at once.
export function grow(inside: HTMLElement): void {
  for (const { e, twin } of pairs(inside)) {
    const from = twin.getBoundingClientRect();
    twin.style.visibility = "hidden";
    fly(e, from, () => {
      twin.style.removeProperty("visibility");
      landed(e);
    });
  }
}

/// Runs the move back: measures each `[data-share]` in `inside`, runs `shut`, then each twin outside shrinks back from there to its own frame.
export function back(inside: HTMLElement, shut: () => void): void {
  const at = pairs(inside).map(({ e, twin }) => ({ twin, from: e.getBoundingClientRect() }));
  shut();
  for (const { twin, from } of at) fly(twin, from, () => {});
}
