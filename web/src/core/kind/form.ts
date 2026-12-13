import type { Field, FieldGroup, Form, SaveState } from "../../gen/types.ts";

/// How many fields a form draws to a line: its `columns` when two or more, else 0 (one field to a line).
export const formColumns = (b: Form): number => ((b.columns ?? 0) > 1 ? (b.columns ?? 0) : 0);

/// Every field of a form: its own `fields` followed by every group's `fields`, in order.
export const formFields = (b: Form): Field[] => [...(b.fields ?? []), ...(b.groups ?? []).flatMap((g) => g.fields)];

/// The key sent in `fold`'s `group` value: `id` when non-empty, else `label`.
export const groupKey = (g: FieldGroup): string => (g.id ? g.id : g.label);

/// Tri-state summary of a group's visible toggle fields.
export type GroupState = "all" | "some" | "none";

/// Tri-state check of `g`'s visible toggle fields given a reader of each toggle's boolean state, or null if none.
export function groupCheck(g: FieldGroup, read: (f: Field) => boolean, hidden?: ReadonlySet<string>): GroupState | null {
  const toggles = g.fields.filter((f) => f.type === "toggle" && !hidden?.has(f.name));
  if (!toggles.length) return null;
  const on = toggles.filter(read).length;
  if (on === toggles.length) return "all";
  return on > 0 ? "some" : "none";
}

/// Values map setting every visible, enabled toggle field in `g` to `next`.
export function groupPatch(g: FieldGroup, next: boolean, hidden?: ReadonlySet<string>, disabled?: ReadonlySet<string>): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const f of g.fields) {
    if (f.type === "toggle" && !hidden?.has(f.name) && !disabled?.has(f.name)) out[f.name] = next;
  }
  return out;
}

const SAID: Record<string, string> = { dirty: "Unsaved changes", saving: "Saving…", saved: "Saved", conflict: "Not saved: changed elsewhere, reload to see it" };

/// The words an autosave state shows.
export const said = (s: SaveState | null | undefined): string => (s ? (SAID[s] ?? s) : "");
