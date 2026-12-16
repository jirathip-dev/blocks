import { deepStrictEqual } from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { evaluate, start, view } from "../src/core/eval.ts";

const dir = new URL("../../fixtures/behave/", import.meta.url);
const files = readdirSync(dir).map((f) => [f, JSON.parse(readFileSync(new URL(f, dir), "utf8"))]);

test("evaluate gives every fixtures/behave case the crate's value", () => {
  const bad = files.flatMap(([f, file]) =>
    file.cases.filter((c) => !Object.is(evaluate(c.expr, c.state ?? file.state), c.want)).map((c) => `${f}: ${JSON.stringify(c.expr)} gave ${JSON.stringify(evaluate(c.expr, c.state ?? file.state))}, not ${JSON.stringify(c.want)}`),
  );
  deepStrictEqual(bad, []);
  deepStrictEqual(files.reduce((n, [, file]) => n + file.cases.length, 0) >= 50, true);
});

test("view gives fixtures/behave/view.json the crate's view, and start its start state", () => {
  const [, file] = files.find(([f]) => f === "view.json");
  const v = view(file.screen, file.state);
  deepStrictEqual({ hidden: [...v.hidden].sort(), disabled: [...v.disabled].sort(), says: v.says, acts: [...v.acts].sort(), values: v.values }, file.view);
  const s = start(file.screen);
  deepStrictEqual([s.more, s.plan, s.email, s.ada, s.bo, s.pg, s.tour], [false, "free", null, "8", false, 3, "a/2"]);
  deepStrictEqual([...view(file.screen, s).hidden].filter((h) => h.startsWith("t")).sort(), ["t1", "t3"]);
  deepStrictEqual(view(file.screen, s).says.email, "Enter an email");
});

test("view includes disabled row.buttons acts in view.acts", () => {
  const screen = {
    type: "screen",
    id: "s",
    state: { ok: false },
    blocks: [{ type: "row", id: "r", title: "Order", buttons: [{ label: "Approve", action: "approve", enabled: { get: "ok" } }, { label: "Cancel", action: "cancel", enabled: { not: { get: "ok" } } }] }],
  };
  deepStrictEqual([...view(screen, start(screen)).acts], ["approve"]);
  deepStrictEqual([...view(screen, { ok: true }).acts], ["cancel"]);
});

test("start seeds stat.pick with default or null and show filters on it", () => {
  const screen = {
    type: "screen",
    id: "s",
    blocks: [
      { type: "stat", id: "c1", items: [{ id: "expired", label: "Expired", value: 3 }], pick: { name: "cert" } },
      { type: "stat", id: "c2", items: [{ id: "expired", label: "Expired", value: 3 }], pick: { name: "preset", default: "expired" } },
      { type: "row", id: "r", title: "Ada", show: { any: [{ eq: [{ get: "cert" }, null] }, { eq: [{ get: "cert" }, "expired"] }] } },
    ],
  };
  const s = start(screen);
  deepStrictEqual(s, { cert: null, preset: "expired" });
  deepStrictEqual([...view(screen, s).hidden], []);
  deepStrictEqual([...view(screen, { ...s, cert: "valid" }).hidden], ["r"]);
  deepStrictEqual([...view(screen, { ...s, cert: "expired" }).hidden], []);
});
