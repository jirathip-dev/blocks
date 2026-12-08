import type { TickField } from "../../gen/types.ts";

/// Whether a tick row holds its form's submit: ticked, with an `error`, its amount still the one the error is about.
export const tickHeld = (x: TickField, v: unknown): boolean => !!x.error && v !== false && String(v ?? "") === String(x.value ?? "");
