import type { Form } from "../../gen/types.ts";

/// How many fields a form draws to a line: its `columns` when two or more, else 0 (one field to a line).
export const formColumns = (b: Form): number => ((b.columns ?? 0) > 1 ? (b.columns ?? 0) : 0);
