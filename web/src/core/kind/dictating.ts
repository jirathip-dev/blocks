import type { Dictating } from "../../gen/types.ts";

/// The words so far: the field's `typed` text then the words heard, joined by a space.
export const dictated = (typed: string, d: Dictating) => [typed.trim(), (d.heard ?? "").trim()].filter(Boolean).join(" ");

/// Whether any word is heard yet; Send stays disabled until one is.
export const dictationHeard = (d: Dictating) => !!d.heard?.trim();

/// The level clamped to 0–1, a missing one 0.
export const dictationLevel = (d: Dictating) => Math.min(1, Math.max(0, d.level ?? 0));
