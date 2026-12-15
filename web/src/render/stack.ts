import { hue, initial } from "../core/kind/message.ts";
import { arrival, said, stack } from "../core/stack.ts";
import type { Figure, Person } from "../gen/types.ts";
import { linkable } from "./act.ts";
import { el } from "./dom.ts";
import { moved } from "./mood.ts";

/// Marks the avatar `e` as arriving under `key`: its fade plays the first time, `data-arriving` is `done` on every redraw after, and clearing it lets a later arrival play again.
export function arrive(e: HTMLElement, key: string, on: boolean): void {
  const now = arrival(key, on);
  if (!now) return;
  e.dataset["arriving"] = now;
  if (now === "playing") e.addEventListener("animationend", () => (e.dataset["arriving"] = "done"), { once: true });
}

function face(p: Person, key: string): HTMLElement {
  const f = el("span", "b-avatar");
  f.setAttribute("aria-hidden", "true");
  f.style.setProperty("--who", `var(--cat-${hue(p.name)})`);
  const letter = initial(p.name);
  if (p.image != null && linkable(p.image)) {
    const i = Object.assign(el("img"), { src: p.image, alt: "" });
    i.onerror = () => f.replaceChildren(letter);
    f.append(i);
  } else f.textContent = letter;
  arrive(f, `${key}:${p.name}`, !!p.arriving);
  moved(f, `${key}:${p.name}`, p.mood);
  return f;
}

/// A figure's avatars as one stack named for all of them, each face keyed under `key` for its arrival.
export function avatars(f: Figure, key: string, th: boolean): HTMLElement {
  const box = el("span", "b-stack");
  box.setAttribute("role", "img");
  box.setAttribute("aria-label", said(f, th));
  const { faces, more } = stack(f);
  box.append(...faces.map((p) => face(p, key)));
  if (more != null) {
    const m = el("span", "b-avatar more");
    m.setAttribute("aria-hidden", "true");
    m.textContent = `+${more}`;
    box.append(m);
  }
  return box;
}
