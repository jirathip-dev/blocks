import { createElement, useContext } from "react";
import { type Text, toneVar } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { md, type V } from "../draw.ts";
import { h, styled } from "../h.ts";
import { prose, rhythmAttrs } from "./prose.ts";

export function text({ b, hooks }: V<Text>) {
  const cx = useContext(Cx);
  if (b.parts) return createElement(prose, { b, hooks });
  const tv = toneVar(b.tone);
  return h("div", `txt ${b.tone ?? ""}`.trimEnd(), styled({ ...hooks, ...rhythmAttrs(b.rhythm), "data-md": b.markdown ?? "" }, tv ? { "--txt-c": tv } : undefined), ...md(b.markdown, cx.screen.startsWith("thread-"), cx.locale.lang === "th"));
}
