import { seriesNames } from "../../gen/schemes.ts";
import type { ColourField } from "../../gen/types.ts";

/// The swatches a colour field draws, as the crate's `ColourField::swatches`: each hue's palette slot and name, `palette`'s known hues, else all twelve.
export const swatches = (x: ColourField): [number, string][] => {
  const out: [number, string][] = [];
  for (const n of x.palette ?? seriesNames) {
    const k = seriesNames.indexOf(n);
    if (k >= 0) out.push([k, n]);
  }
  return out;
};
