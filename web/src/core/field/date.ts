import type { DateField, Locale } from "../../gen/types.ts";
import { dated } from "../kind/table.ts";

/// The day a date field starts on, as the crate's `DateField::start`: `value`, else with `today` the locale's today.
export const dayStart = (x: DateField, locale: Locale): string => x.value ?? (x.today === true ? (locale.today ?? "") : "");

/// A day as a date field draws it, as the crate's `DateField::shown`: `9 Dec 2026` in the locale's era and language.
export const dayShown = (day: string, locale: Locale): string => dated(day, locale.era === "be", locale.lang === "th");
