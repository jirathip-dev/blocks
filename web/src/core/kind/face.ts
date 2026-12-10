type Mask = { name: string; left: string; right: string; eye: string; mouth: string };

const kook: Mask = { name: "kook", left: "(", right: ")", eye: "°", mouth: "v" };
const masks: readonly Mask[] = [
  kook,
  { name: "owo", left: "|", right: "|", eye: "o", mouth: "w" },
  { name: "zap", left: "<", right: ">", eye: "0", mouth: "_" },
  { name: "tin", left: "/", right: "\\", eye: "o", mouth: "-" },
  { name: "bit", left: "[", right: "]", eye: "o", mouth: "_" },
  { name: "dj", left: "d", right: "b", eye: "·", mouth: "_" },
  { name: "moss", left: "{", right: "}", eye: "•", mouth: "." },
  { name: "cat", left: "=", right: "=", eye: "o", mouth: "." },
];

/// The states a face plays a loop for; any other plays `idle`'s.
export const faceStates = ["idle", "working", "done", "needs", "fail"] as const;
export type FaceState = (typeof faceStates)[number];

const fnv = (seed: string): number => {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(seed)) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return h;
};

const mask = (name: string | null | undefined, seed: string): Mask => masks.find((m) => m.name === name) ?? masks[fnv(seed) % masks.length] ?? kook;

/// The face a block wears: its `face` when it is one of the eight, else the one its `name` picks.
export const faceName = (face: string | null | undefined, seed: string): string => mask(face, seed).name;

/// The loop a face plays: `merged` plays `done`'s, an unknown state `idle`'s.
export const faceState = (state: string | null | undefined): FaceState => (state === "merged" ? "done" : (faceStates.find((s) => s === state) ?? "idle"));

/// Each frame of the face's loop in `state`, in order; the look times them.
export function faceFrames(face: string | null | undefined, seed: string, state: FaceState): string[] {
  const m = mask(face, seed);
  const at = (eye: string, mouth: string, left = m.left, right = m.right) => `${left}${eye}${mouth}${eye}${right}`;
  switch (state) {
    case "working":
      return ["-", "\\", "|", "/", "-", "\\", "|", "/"].map((s, i) => at(i < 4 ? m.eye : "°", s));
    case "done":
      return [at("^", m.mouth), at("^", "v", "\\", "/"), at("^", m.mouth), at("^", "v", "\\", "/"), at("^", m.mouth)];
    case "needs":
      return [at("O", "o", "!"), at("O", "o", m.left, "!"), at("O", "o"), at("O", "o", "!")];
    case "fail":
      return [at("x", m.mouth), at("x", ".")];
    case "idle":
      return [at(m.eye, m.mouth), at("-", m.mouth), at(m.eye, m.mouth), at("-", m.mouth), at(m.eye, m.mouth), at(".", m.mouth)];
  }
}
