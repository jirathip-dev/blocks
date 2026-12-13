import { createElement, useContext } from "react";
import type { Text } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { md, type V } from "../draw.ts";
import { h } from "../h.ts";
import { prose } from "./prose.ts";

export function text({ b, hooks }: V<Text>) {
  const cx = useContext(Cx);
  if (b.parts) return createElement(prose, { b, hooks });
  return h("div", "txt", { ...hooks, "data-md": b.markdown ?? "" }, ...md(b.markdown, cx.screen.startsWith("thread-"), cx.locale.lang === "th"));
}
