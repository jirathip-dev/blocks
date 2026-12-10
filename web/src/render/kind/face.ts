import { faceFrames, faceName, faceState } from "../../core/kind/face.ts";
import type { Face } from "../../gen/types.ts";
import { h } from "../dom.ts";

export function face(b: Face): HTMLElement {
  const state = faceState(b.state);
  const e = h("span", "face", ...faceFrames(b.face, b.name, state).map((t) => h("i", "", t)));
  e.dataset["face"] = faceName(b.face, b.name);
  e.dataset["state"] = state;
  return e;
}
