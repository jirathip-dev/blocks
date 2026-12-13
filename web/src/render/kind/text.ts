import { toneVar } from "../../core/text.ts";
import type { Text } from "../../gen/types.ts";
import type { Ctx } from "../ctx.ts";
import { el } from "../dom.ts";
import { md, wireCopy } from "../text.ts";
import { applyRhythm, prose } from "./prose.ts";

export function text(b: Text, c: Ctx): HTMLElement {
  if (b.parts) return prose(b, c);
  const th = c.locale?.lang === "th";
  const t = el("div", `txt ${b.tone ?? ""}`.trimEnd(), md(b.markdown, c.screen.startsWith("thread-"), th));
  const tv = toneVar(b.tone);
  if (tv) t.setAttribute("style", `--txt-c:${tv}`);
  t.dataset["md"] = b.markdown ?? "";
  applyRhythm(t, b.rhythm);
  wireCopy(t, th);
  return t;
}
