import type { Alert } from "../../gen/types.ts";

const marks: Record<string, string> = { ok: "✓", warn: "!", bad: "×" };

/// The mark in an alert's badge: its `icon`, else its tone's.
export const alertMark = (b: Alert): string => (b.icon?.trim() ? b.icon : (marks[b.tone ?? ""] ?? "i"));

/// The action a tap on an alert's × sends, when it sends one.
export const alertDismiss = (b: Alert): string | null => (typeof b.dismiss === "string" ? b.dismiss : null);

/// Whether an alert draws a × at all.
export const alertDismissible = (b: Alert): boolean => b.dismiss === true || typeof b.dismiss === "string";
