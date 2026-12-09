import type { Text } from "../../gen/types.ts";
import type { Ctx } from "../ctx.ts";
import { el } from "../dom.ts";
import { md } from "../text.ts";
import { prose } from "./prose.ts";

export function text(b: Text, c: Ctx): HTMLElement {
  if (b.parts) return prose(b, c);
  const t = el("div", `txt ${b.tone ?? ""}`.trimEnd(), md(b.markdown, c.screen.startsWith("thread-")));
  t.dataset["md"] = b.markdown ?? "";
  return t;
}
