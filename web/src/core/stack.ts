import type { Figure, Person, Row } from "../gen/types.ts";
import { value } from "./text.ts";
import { words } from "../gen/words.ts";

/// The faces a figure's stack draws and the `+N` count past its `limit`: three people show all three, six show two and `+4`.
export function stack(f: Figure): { faces: Person[]; more: number | null } {
  const all = f.avatars ?? [];
  const limit = Math.max(2, f.limit ?? 3);
  const total = Math.max(all.length, f.count ?? 0);
  if (total <= limit) return { faces: all, more: null };
  const faces = all.slice(0, limit - 1);
  return { faces, more: total - faces.length };
}

/// The stack read as one name: "Ana and Ben", "Ana, Ben and Chai", "Ana, Ben and 4 more".
export function said(f: Figure, th = false): string {
  const word = (k: string) => words[k]?.[th ? 1 : 0] ?? "";
  const { faces, more } = stack(f);
  const names = faces.map((p) => p.name);
  if (more != null) return names.join(", ") + word("more").replace("{n}", String(more));
  const last = names.pop() ?? "";
  return names.length ? names.join(", ") + word("and") + last : last;
}

/// What a top-row tile says after its name: its badge as unread ("2 unread"), or nothing.
export function unread(r: Row, th = false): string {
  const n = r.badge == null ? "" : value(r.badge.text);
  return n ? (words["unread"]?.[th ? 1 : 0] ?? "{n}").replace("{n}", n) : "";
}

const played = new Set<string>();

/// How the avatar under `key` arrives on this draw: `playing` the first time, `done` on each draw after, nothing once cleared, which lets a later arrival play again.
export function arrival(key: string, on: boolean): "playing" | "done" | null {
  if (!on) {
    played.delete(key);
    return null;
  }
  const first = !played.has(key);
  played.add(key);
  return first ? "playing" : "done";
}

/// How the avatar under `key` shows on this draw without counting it, for a renderer that records the draw with `arrival` once it commits.
export function arriving(key: string, on: boolean): "playing" | "done" | null {
  if (!on) return null;
  return played.has(key) ? "done" : "playing";
}

/// How many circles the stack of `f` draws: its faces and its `+N`.
export function drawn(f: Figure | null | undefined): number {
  if (!f?.avatars?.length) return 0;
  const { faces, more } = stack(f);
  return faces.length + (more == null ? 0 : 1);
}
