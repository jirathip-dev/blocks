import type { PickerField } from "../../gen/types.ts";

const SEGMENTS = 4;

const once = (all: unknown[]): string[] => [...new Set(all.filter((o) => o != null && o !== "").map(String))];

/// A dropdown picker's options: its value first, then its options, once each and none blank.
export const choices = (x: PickerField): string[] => once([x.value, ...(x.options ?? [])]);

/// The segments a `segmented` picker draws, its options then its value once each, or null when it draws as a dropdown.
export const segments = (x: PickerField): string[] | null => {
  if (x.as !== "segmented") return null;
  const all = once([...(x.options ?? []), x.value]);
  return all.length <= SEGMENTS ? all : null;
};
