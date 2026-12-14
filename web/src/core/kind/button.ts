import type { Blk } from "../tree.ts";

export const buttonGroup = (b: Blk | undefined): string | null => {
  const btn: { group?: unknown } = b?.["type"] === "button" ? b : {};
  return typeof btn.group === "string" && btn.group.trim() ? btn.group : null;
};
