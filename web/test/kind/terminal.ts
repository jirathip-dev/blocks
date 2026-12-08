import { readFileSync } from "node:fs";

const block = (k) => JSON.parse(readFileSync(new URL(`../../../fixtures/blocks/${k}.json`, import.meta.url), "utf8"));
export const screen = (k) => ({ type: "screen", id: "s", title: "Terminal", blocks: [block(k)] });
export const SCRIPT = (id) => [
  { clock: { ms: 300 } },
  { type: { id, text: "ls" } },
  { key: { id, key: "enter" } },
  { key: { id, key: "c", ctrl: true } },
  { key: { id, key: "up", shift: true } },
  { paste: { id, text: "echo one\necho two" } },
  { frame: { k: "s", from: 1, rev: 2, ops: [{ op: "paint", id, rows: [{ at: 2, runs: [{ text: "Cargo.toml", fg: 2 }] }], cursor: { row: 3, col: 0 } }] } },
  { type: { id, text: "d" } },
];
