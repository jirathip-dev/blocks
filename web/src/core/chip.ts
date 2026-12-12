const linear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

/// A chip's `color` when it is `#rrggbb`, and whether that fill reads better under light text than dark.
export function fill(color?: string | null): { hue: string; dark: boolean } | null {
  if (!color || !/^#[\da-f]{6}$/i.test(color)) return null;
  const n = parseInt(color.slice(1), 16);
  const lum = 0.2126 * linear(n >> 16) + 0.7152 * linear((n >> 8) & 255) + 0.0722 * linear(n & 255);
  return { hue: color.toLowerCase(), dark: lum < 0.19 };
}

/// The classes a chip adds for its fill: `hue`, and `dk` when it takes light text.
export function hueClass(f: { dark: boolean } | null): string {
  if (!f) return "";
  return f.dark ? "hue dk" : "hue";
}
