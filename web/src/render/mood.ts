import type { Mood } from "../gen/types.ts";

type Seen = { mood: Mood; born: number; face: HTMLElement; was: string | null };
const seen = new Map<string, Seen>();

const pose = (f: HTMLElement): string => (f.isConnected ? getComputedStyle(f).transform || "none" : "none");

/// Moves the avatar `e` under `key` by its `mood`: a new mood eases back from the last face's pose, then plays; the same mood keeps its place on a redraw.
export function moved(e: HTMLElement, key: string, mood: Mood | null | undefined): void {
  const was = seen.get(key);
  if (mood == null) {
    seen.delete(key);
    return;
  }
  const now = document.timeline.currentTime;
  const at = typeof now === "number" ? now : performance.now();
  const s: Seen = was?.mood === mood ? { ...was, face: e } : { mood, born: at, face: e, was: was ? pose(was.face) : null };
  seen.set(key, s);
  e.dataset["mood"] = mood;
  if (s.was != null) {
    e.dataset["chg"] = "";
    e.style.setProperty("--was", s.was);
  }
  if (at > s.born) e.style.setProperty("--at", `${s.born - at}ms`);
}
