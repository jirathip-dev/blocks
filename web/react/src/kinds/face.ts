import { type Face, faceFrames, faceName, faceState } from "../../../src/core/index.ts";
import type { V } from "../draw.ts";
import { h } from "../h.ts";

export function face({ b, hooks }: V<Face>) {
  const state = faceState(b.state);
  const frames = faceFrames(b.face, b.name, state).map((t, i) => h("i", "", { key: i }, t));
  return h("span", "face", { ...hooks, "data-face": faceName(b.face, b.name), "data-state": state }, ...frames);
}
