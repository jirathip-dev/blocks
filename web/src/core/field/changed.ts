import type { Field, FieldDefault, FieldValue } from "../../gen/types.ts";
import { grouped, ungrouped } from "./currency.ts";
import { numShown } from "./number.ts";
import { reads } from "./slider.ts";

function defaultValue(d: FieldDefault): FieldValue {
  return typeof d === "object" && d !== null && "value" in d ? d.value : d;
}

function defaultLabel(d: FieldDefault): string | null {
  return typeof d === "object" && d !== null && "label" in d && typeof d.label === "string" && d.label.length > 0 ? d.label : null;
}

function initialValue(x: Field): unknown {
  if (x.type === "toggle") return x.value === true;
  if (x.type === "slider") return x.value ?? x.min;
  if (x.type === "tick") return x.on === true ? (x.value ?? "") : false;
  if (x.type === "text" || x.type === "picker" || x.type === "secret" || x.type === "search" || x.type === "date" || x.type === "time" || x.type === "colour" || x.type === "number" || x.type === "cascader") return x.value ?? null;
  return null;
}

function asText(now: unknown): string {
  if (typeof now === "string") return now;
  if (typeof now === "number" || typeof now === "boolean") return String(now);
  return "";
}

function matchesDefault(now: unknown, want: FieldValue, currency: boolean): boolean {
  if (typeof want === "boolean") return (now === true) === want;
  if (typeof want === "number") {
    let got: number | null = null;
    if (typeof now === "number") got = now;
    else if (typeof now === "string") {
      if (currency) got = ungrouped(now);
      else {
        const t = now.trim();
        got = t.length > 0 ? Number(t) : null;
      }
    }
    return got != null && Number.isFinite(got) && got === want;
  }
  return asText(now) === want;
}

function isSlider(x: Field): x is Extract<Field, { type: "slider" }> {
  return x.type === "slider" && "min" in x && typeof x.min === "number" && "max" in x && typeof x.max === "number";
}

function currencyOf(x: Field): string | null {
  return x.type === "text" && "currency" in x && typeof x.currency === "string" ? x.currency : null;
}

/// Whether a field's current value differs from its default or is explicitly marked `changed`.
export function isChanged(x: Field, current?: unknown): boolean {
  if (x.changed === true) return true;
  if (x.changed === false) return false;
  if (x.default == null) return false;
  const now = current !== undefined && current !== null ? current : initialValue(x);
  return !matchesDefault(now, defaultValue(x.default), currencyOf(x) != null);
}

/// The short note naming the default when a field is changed and carries `default`.
export function defaultNote(x: Field, current: unknown, word: (k: string) => string): string | null {
  if (!isChanged(x, current) || x.default == null) return null;
  const label = defaultLabel(x.default);
  if (label != null) return label;
  const v = defaultValue(x.default);
  const code = currencyOf(x);
  let shown: string;
  if (isSlider(x) && typeof v === "number") shown = reads(x, v);
  else if (x.type === "number" && typeof v === "number") shown = numShown(x, v);
  else if (code != null && typeof v === "number") shown = `${code} ${grouped(String(v))}`;
  else if (typeof v === "boolean") shown = v ? "on" : "off";
  else shown = String(v);
  return `${word("default")} ${shown}`;
}
