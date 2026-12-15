import { proseBounds } from "../../gen/schemes.ts";
import type { Op, Part, ProsePreset, ProseRhythm, Span } from "../../gen/types.ts";

export type Append = Extract<Op, { op: "append" }>;

export type RhythmStyle = { preset?: ProsePreset; vars?: Record<string, string> };

const clamp = (v: number | null | undefined, [lo, hi]: readonly [number, number]): string | undefined =>
  typeof v === "number" && Number.isFinite(v) ? String(Math.min(Math.max(v, lo), hi)) : undefined;

/// Resolves an optional `Text.rhythm` into a `data-rhythm` preset and clamped `--pr-*` CSS variables.
export function proseRhythm(rhythm: ProseRhythm | null | undefined): RhythmStyle {
  if (rhythm == null) return {};
  if (typeof rhythm === "string") return { preset: rhythm };
  const vars: Record<string, string> = {};
  const s = clamp(rhythm.size, proseBounds.size);
  const l = clamp(rhythm.leading, proseBounds.leading);
  const f = clamp(rhythm.flow, proseBounds.flow);
  if (s !== undefined) vars["--pr-size"] = s;
  if (l !== undefined) vars["--pr-leading"] = l;
  if (f !== undefined) vars["--pr-flow"] = f;
  const out: RhythmStyle = {};
  if (rhythm.preset != null) out.preset = rhythm.preset;
  if (Object.keys(vars).length) out.vars = vars;
  return out;
}

const AUTO_FOLD_OVER = 30;
const AUTO_FOLD_SHOW = 20;

/// The line count a code part folds after, or null when it shows all lines.
export function codeFold(fold: number | null | undefined, lines: number, streaming: boolean): number | null {
  if (fold === 0) return null;
  if (fold != null) return lines > fold ? fold : null;
  return !streaming && lines > AUTO_FOLD_OVER ? AUTO_FOLD_SHOW : null;
}

const tail = (spans: Span[] | undefined): Span | undefined => spans?.[spans.length - 1];

const added = (spans: Span[] | undefined, text: string): Span[] | undefined => {
  const end = tail(spans);
  if (!spans || !end) return undefined;
  return end.cite != null ? [...spans, { text }] : [...spans.slice(0, -1), { ...end, text: end.text + text }];
};

/// Grows `parts` by an `append` as the crate's `Text::grow` does: keep, then parts, then text on the last part; undefined when it does not fit.
export function grow(parts: Part[], op: Append): Part[] | undefined {
  if (op.keep != null && op.keep > parts.length) return undefined;
  const out = [...parts.slice(0, op.keep ?? parts.length), ...structuredClone(op.parts ?? [])];
  if (!op.text) return out;
  const last = out[out.length - 1];
  if (!last || last.part === "rule") return undefined;
  if (last.part === "code") {
    out[out.length - 1] = { ...last, text: last.text + op.text };
    return out;
  }
  if (last.part === "table") {
    const row = last.rows[last.rows.length - 1] ?? last.head;
    const cell = added(row[row.length - 1], op.text);
    if (!cell) return undefined;
    const grown = [...row.slice(0, -1), cell];
    out[out.length - 1] = last.rows.length ? { ...last, rows: [...last.rows.slice(0, -1), grown] } : { ...last, head: grown };
    return out;
  }
  const grown = added(last.part === "list" ? last.items[last.items.length - 1] : last.spans, op.text);
  if (!grown) return undefined;
  out[out.length - 1] = last.part === "list" ? { ...last, items: [...last.items.slice(0, -1), grown] } : { ...last, spans: grown };
  return out;
}
