export const variants = {
  rows: ["standard", "compact", "byline"],
  selection: ["neutral", "tinted", "edge"],
  inputs: ["outlined", "filled", "minimal"],
  dialogs: ["bordered", "flat", "raised"],
} as const;
export type Presentation = { [K in keyof typeof variants]?: (typeof variants)[K][number] };

const known = (key: string): key is keyof typeof variants => key in variants;

export function presentationAttributes(options: Presentation) {
  const result: Record<string, string> = {};
  for (const [key, selected] of Object.entries(options)) {
    if (!known(key)) throw new TypeError("Unknown Blocks variant " + key);
    if (selected === undefined) continue;
    if (!variants[key].some((v) => v === selected)) throw new TypeError("Invalid Blocks variant for " + key);
    result["data-b-" + key] = selected;
  }
  return result;
}
