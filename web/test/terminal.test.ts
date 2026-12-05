import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { apply } from "../src/core/apply.ts";
import { batch, colour, copied, fit, outbox, post, typed } from "../src/core/kind/terminal.ts";

const at = new URL("../../fixtures/terminal/", import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, at), "utf8"));
const screen = (blocks) => ({ type: "screen", id: "s", blocks });

test("apply runs every fixtures/terminal paint case: the crate's terminal, or undefined when it does not fit", () => {
  const all = readdirSync(at).filter((f) => f.startsWith("paint-")).sort();
  ok(all.length >= 10);
  for (const name of all) {
    const c = read(name);
    const start = screen([c.block]);
    const kept = structuredClone(start);
    const got = apply(start, [c.op]);
    deepStrictEqual(got, c.want === null ? undefined : screen([c.want]), name);
    deepStrictEqual(start, kept, `${name}: apply leaves its input alone`);
  }
});

test("the rules give every fixtures/terminal case the crate's answer", () => {
  for (const c of read("colour.json").cases) strictEqual(colour(c.in), c.out, JSON.stringify(c));
  for (const c of read("fit.json").cases) deepStrictEqual(fit(...c.in), c.out, JSON.stringify(c));
  for (const c of read("typed.json").cases) deepStrictEqual(typed(c.press) ?? null, c.event, JSON.stringify(c));
  for (const c of read("batch.json").cases) deepStrictEqual(batch(c.in), c.out, JSON.stringify(c));
  const cp = read("copied.json");
  for (const c of cp.cases) strictEqual(copied(cp.rows, c.from, c.to), c.out, JSON.stringify(c));
});

test("the outbox sends what every fixtures/terminal/outbox.json case says, in order", () => {
  for (const c of read("outbox.json").cases) {
    const box = outbox();
    const sent = c.steps.map((s) => post(box, s)).filter((x) => x !== undefined);
    deepStrictEqual(sent, c.sent, c.why);
  }
});

test("the stream applies frame by frame to the crate's end screen", () => {
  const stream = read("stream.json");
  let s = stream.start;
  for (const f of stream.frames) {
    s = apply(s, f.ops);
    ok(s, `frame ${f.rev}`);
  }
  deepStrictEqual(s, stream.end);
});
