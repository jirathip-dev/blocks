import type { Fault } from "../../../gen/shapes.ts";
import type { Lit, Steps, Storyline } from "../../../gen/types.ts";

/// A steps block that plays: its stories listed.
export type Story = Steps & { stories: Storyline[] };

/// The story and step (from 1) a story is at: a story's index and its step.
export type At = readonly [number, number];

/// Whether a block is a story, with its stories listed.
export const isStory = (o: Record<string, unknown>): o is Record<string, unknown> & Story => o["type"] === "steps" && o["style"] === "play" && Array.isArray(o["stories"]);

const storyNamed = (b: Story): Set<string> => new Set(b.stories.flatMap((s) => s.steps.flatMap((x) => [...(x.show ?? []), ...(x.hide ?? [])])));

/// The story and step a local state value `"<story>/<step>"` names, else the first story's last step, as the crate's `Story::at`.
export function storyAt(b: Story, held: unknown): At {
  if (typeof held === "string") {
    const cut = held.lastIndexOf("/");
    const i = b.stories.findIndex((s) => s.id === held.slice(0, cut));
    const n = Number(held.slice(cut + 1));
    const len = b.stories[i]?.steps.length ?? 0;
    if (cut >= 0 && i >= 0 && /^\+?\d+$/.test(held.slice(cut + 1)) && n >= 1 && n <= len) return [i, n];
  }
  return [0, b.stories[0]?.steps.length ?? 0];
}

/// The local state value of story `i` at step `n`.
export const storyHeld = (b: Story, [i, n]: At): string => `${b.stories[i]?.id ?? ""}/${n}`;

/// The ids story `i` hides at step `n`: every id a step names, but what steps 1 to `n` show, in order, minus what they hide.
export function storyHidden(b: Story, [i, n]: At): Set<string> {
  const out = storyNamed(b);
  for (const s of (b.stories[i]?.steps ?? []).slice(0, n)) {
    for (const id of s.show ?? []) out.delete(id);
    for (const id of s.hide ?? []) out.add(id);
  }
  return out;
}

/// The mood each message has at story `i`, step `n`: the last one steps 1 to `n` set; a message a step of the story sets and none has yet maps to null.
export function storyMoods(b: Story, [i, n]: At): Map<string, string | null> {
  const steps = b.stories[i]?.steps ?? [];
  const out = new Map<string, string | null>(steps.flatMap((s) => (s.set ?? []).map((x): [string, null] => [x.target, null])));
  for (const s of steps.slice(0, n)) for (const x of s.set ?? []) out.set(x.target, x.mood);
  return out;
}

/// The caption lit at step `n`: the one with the largest `step` at or below it.
export function storyLit(b: Story, n: number): number | undefined {
  let lit: number | undefined;
  (b.captions ?? []).forEach((c, k) => {
    if (c.step <= n && (lit === undefined || c.step >= (b.captions?.[lit]?.step ?? 0))) lit = k;
  });
  return lit;
}

/// The line read out at story `i`, step `n`: "Plan our trip, step 2 of 5: the bird reacts".
export function storyLine(b: Story, [i, n]: At): string {
  const s = b.stories[i];
  return s ? `${s.label}, step ${n} of ${s.steps.length}: ${s.steps[n - 1]?.label ?? ""}` : "";
}

/// The step after `at` while it plays: the next step, else the next story's first, else (`loop`) the first story's first; null once a `once` story is done.
export function storyNext(b: Story, [i, n]: At): At | null {
  if (n < (b.stories[i]?.steps.length ?? 0)) return [i, n + 1];
  if (i + 1 < b.stories.length) return [i + 1, 1];
  return b.repeat === true ? [0, 1] : null;
}

/// Seeds a story's local state at the first story's last step.
export function storySeed(b: Record<string, unknown>, s: Record<string, Lit>): void {
  if (isStory(b) && typeof b.id === "string" && b.id !== "") s[b.id] = storyHeld(b, storyAt(b, null));
}

/// Adds the ids a story hides at its held step to `hidden`.
export function storyHides(b: Record<string, unknown>, s: Record<string, Lit>, id: string | undefined, hidden: Set<string>): void {
  if (!isStory(b) || id === undefined) return;
  for (const x of storyHidden(b, storyAt(b, s[id]))) hidden.add(x);
}

/// Why a play steps block's shape is wrong, as the crate's `Steps::unfit`, else undefined.
export function storyUnfit(s: Record<string, unknown>): string | undefined {
  if (s["style"] !== "play") return undefined;
  if (s["steps"] != null || s["bars"] != null || s["items"] != null) return "a play steps block with steps, bars or items";
  if (typeof s["title"] !== "string" || s["title"].trim() === "") return "a play steps block with no `title`";
  if (!isStory(s) || s.stories.length === 0) return "no story in `stories`";
  const twice = s.stories.find((x, i) => s.stories.findIndex((y) => y.id === x.id) !== i);
  if (twice) return `two stories share the id ${twice.id}`;
  const bare = s.stories.find((x) => x.steps.length === 0);
  if (bare) return `story ${bare.id}: no step`;
  const shortest = Math.min(...s.stories.map((x) => x.steps.length));
  const off = (s.captions ?? []).find((c) => c.step < 1 || c.step > shortest);
  return off && `caption ${JSON.stringify(off.title)}: step ${off.step} is not from 1 to ${shortest}, the shortest story's length`;
}

const items = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const field = (v: unknown, k: string): unknown => (typeof v === "object" && v !== null && !Array.isArray(v) ? Object.entries(v).find(([f]) => f === k)?.[1] : undefined);

/// What a screen's stories and messages name, gathered by `check`, as the crate's `StoryRefs`.
export class StoryRefs {
  named: [string, string][] = [];
  moods: string[] = [];
  messages = new Set<string>();

  walk(kind: string, o: Record<string, unknown>, id: string | undefined, keys: string[]): void {
    if (kind === "message") {
      if (id !== undefined) this.messages.add(id);
      return;
    }
    if (o["style"] !== "play") return;
    if (id !== undefined) keys.push(id);
    for (const step of items(o["stories"]).flatMap((s) => items(field(s, "steps")))) {
      for (const k of ["show", "hide"]) for (const x of items(field(step, k))) if (typeof x === "string") this.named.push([k, x]);
      for (const x of items(field(step, "set"))) {
        const t = field(x, "target");
        if (typeof t !== "string") continue;
        this.named.push(["set", t]);
        this.moods.push(t);
      }
    }
  }

  faults(ids: ReadonlyMap<string, string>): Fault[] {
    const aims = this.named.filter(([, id]) => !ids.has(id)).map(([field, id]): Fault => ({ fault: "aim", field, id }));
    const moodless = this.moods.filter((t) => ids.has(t) && !this.messages.has(t));
    return [...aims, ...moodless.map((t): Fault => ({ fault: "shape", kind: "steps", why: `set gives ${t} a mood, but it is no message` }))];
  }
}
