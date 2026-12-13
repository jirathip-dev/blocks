/// The mark a settled line shows for `tone`: a cross for bad, a bang for a warning, else a tick.
export const settledGlyph = (tone: unknown): string => {
  if (tone === "bad" || tone === "fail") return "✕";
  if (tone === "warn" || tone === "needs") return "!";
  return "✓";
};
