import type { Choice } from "../../gen/types.ts";

/// How a choice is drawn: follow-up prompts, picture tiles, cards, chips under a name, or answer buttons.
export function choiceForm(b: Choice): "follow_up" | "tiles" | "cards" | "chips" | "answers" {
  if (b.style === "follow_up") return "follow_up";
  if (b.layout === "chips") return "chips";
  if (b.options.some((o) => o.src != null)) return "tiles";
  if (b.layout === "cards" || b.options.some((o) => o.icon != null || o.subtitle != null || o.badge != null)) return "cards";
  return b.name ? "chips" : "answers";
}
