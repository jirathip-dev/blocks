import type { Form, SaveState } from "../../gen/types.ts";

/// How many fields a form draws to a line: its `columns` when two or more, else 0 (one field to a line).
export const formColumns = (b: Form): number => ((b.columns ?? 0) > 1 ? (b.columns ?? 0) : 0);

const SAID: Record<string, string> = { dirty: "Unsaved changes", saving: "Saving…", saved: "Saved", conflict: "Not saved: changed elsewhere, reload to see it" };

/// The words an autosave state shows.
export const said = (s: SaveState | null | undefined): string => (s ? (SAID[s] ?? s) : "");
