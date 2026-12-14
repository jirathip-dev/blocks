import type { Command, CommandGroup, CommandItem, EmptyState, Fallback } from "../../gen/types.ts";

/// A command left by the filter, with the `[from, to)` ranges of its label the text matched, in Unicode characters.
export type Found = { item: CommandItem; hits: [number, number][] };
/// A group as drawn: its heading and the commands the filter left, in their order.
export type Shown = { heading: string | null; items: Found[] };

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function substring(label: string, q: string): [number, number][] | null {
  const cps = Array.from(label).map(fold);
  const want = Array.from(q);
  for (let i = 0; i + want.length <= cps.length; i++) if (want.every((c, j) => cps[i + j] === c)) return [[i, i + want.length]];
  return null;
}

function subsequence(label: string, q: string): [number, number][] | null {
  const cps = Array.from(label).map(fold);
  const out: [number, number][] = [];
  let i = 0;
  for (const c of Array.from(q.replace(/\s+/g, ""))) {
    while (i < cps.length && cps[i] !== c) i++;
    if (i >= cps.length) return null;
    const last = out[out.length - 1];
    if (last && last[1] === i) last[1] = i + 1;
    else out.push([i, i + 1]);
    i++;
  }
  return out;
}

function rank(c: CommandItem, q: string): { first: boolean; hits: [number, number][] } | null {
  const own = substring(c.label, q);
  if (own) return { first: true, hits: own };
  const said = [c.subtitle ?? "", ...(c.keywords ?? [])].map(fold);
  if (said.some((s) => s.includes(q))) return { first: true, hits: [] };
  const loose = subsequence(c.label, q);
  return loose ? { first: false, hits: loose } : null;
}

/// The groups drawn for text `q`: every command when it is blank, else in each group the label, subtitle or keyword substring matches, then the label subsequence matches, each in their order; a group left with none is hidden.
export function commandSeen(groups: readonly CommandGroup[], q: string): Shown[] {
  const want = fold(q.trim());
  return groups
    .map((g) => {
      if (!want) return { heading: g.heading ?? null, items: g.items.map((item) => ({ item, hits: [] })) };
      const ranked = g.items.flatMap((item) => {
        const r = rank(item, want);
        return r ? [{ item, hits: r.hits, first: r.first }] : [];
      });
      const items = [...ranked.filter((r) => r.first), ...ranked.filter((r) => !r.first)].map(({ item, hits }) => ({ item, hits }));
      return { heading: g.heading ?? null, items };
    })
    .filter((g) => g.items.length);
}

/// Whether the command can run.
export const commandOn = (c: CommandItem) => c.disabled !== true;

const STEPS = ["Home", "End", "ArrowDown", "ArrowUp"];

/// The enabled command the key moves to from `at` in the drawn order: the next or previous for ↓ ↑ (staying at the ends), the first or last for Home and End; null for any other key.
export function commandStep(items: readonly CommandItem[], at: number, key: string): number | null {
  const on = items.flatMap((c, i) => (commandOn(c) ? [i] : []));
  const first = on[0];
  const last = on[on.length - 1];
  if (first === undefined || last === undefined) return STEPS.includes(key) ? -1 : null;
  if (key === "Home") return first;
  if (key === "End") return last;
  if (key === "ArrowDown") return on.find((i) => i > at) ?? (at < first ? first : at);
  if (key === "ArrowUp") return [...on].reverse().find((i) => i < at) ?? (at > last ? last : at);
  return null;
}

/// The first enabled command in the drawn order, -1 when there is none.
export const commandFirst = (items: readonly CommandItem[]) => items.findIndex(commandOn);

/// What the palette shows when no command is left.
export const commandEmpty = (b: Command): EmptyState => b.empty ?? "No results";

type Keyed = { key: string; code: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean; shiftKey: boolean };
const MODS: Record<string, "mod" | "ctrl" | "alt" | "shift"> = { mod: "mod", "⌘": "mod", cmd: "mod", command: "mod", meta: "mod", ctrl: "ctrl", "⌃": "ctrl", control: "ctrl", alt: "alt", "⌥": "alt", opt: "alt", option: "alt", shift: "shift", "⇧": "shift" };

/// Whether key event `e` presses the shortcut chord `keys` (`mod` is ⌘ on Apple, Ctrl elsewhere), with exactly its modifiers.
export function commandPressed(keys: readonly string[], e: Keyed, mac: boolean): boolean {
  const held = new Set(keys.map((k) => MODS[k.toLowerCase()]).filter((m) => m !== undefined));
  const key = keys.find((k) => MODS[k.toLowerCase()] === undefined);
  if (!key) return false;
  const meta = held.has("mod") && mac;
  const ctrl = (held.has("mod") && !mac) || held.has("ctrl");
  if (e.metaKey !== meta || e.ctrlKey !== ctrl || e.altKey !== held.has("alt") || e.shiftKey !== held.has("shift")) return false;
  const k = key.toLowerCase();
  return e.key.toLowerCase() === k || e.code === `Key${k.toUpperCase()}` || e.code === `Digit${k}`;
}

/// Whether `t` is a text field a shortcut must not fire in: an input that takes text, a textarea or an editable element.
export function commandTyping(t: EventTarget | null): boolean {
  if (typeof Element === "undefined" || !(t instanceof Element)) return false;
  if (t instanceof HTMLTextAreaElement || (t instanceof HTMLElement && t.isContentEditable)) return true;
  return t instanceof HTMLInputElement && !["button", "checkbox", "radio", "range", "color", "file", "submit", "reset", "image"].includes(t.type);
}

/// What a client with no palette draws: its placeholder over the commands' labels.
export function commandFallback(b: Command): Fallback {
  const all = b.groups.flatMap((g) => g.items.map((c) => c.label));
  const e = commandEmpty(b);
  const none = typeof e === "string" ? e : e.title;
  return { title: b.placeholder ?? "Commands", subtitle: all.length ? all.join(" · ") : none };
}
