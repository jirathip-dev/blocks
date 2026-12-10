import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";
import { all, ctx, fixture, part, render } from "../kit.ts";

const activity = (name) => JSON.parse(readFileSync(new URL(`../../../fixtures/activity/${name}.json`, import.meta.url), "utf8"));
const text = (e) => (e?.textContent ?? "").replace(/\s+/g, " ").trim();
const phrases = (e) => all(e).filter((x) => x.classList.contains("map"));
const merged = (b, fields) => ({ ...b, ...fields });

test("a working message draws its phrase as the body's last line in a polite status, read out once it has stayed 1 s", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: Date.parse("2026-01-01T09:00:00Z") });
  const e = render(fixture("message-activity"), ctx({ screen: `s-${Math.random()}` }));
  const row = part(e, "mact");
  strictEqual(part(e, "mb").children.at(-1), row);
  deepStrictEqual(["role", "aria-live", "aria-atomic"].map((k) => row.getAttribute(k)), ["status", "polite", "true"]);
  const [p] = phrases(e);
  deepStrictEqual([text(p), p.title, p.getAttribute("aria-hidden")], ["Reading both files", "Reading both files", "true"]);
  strictEqual(text(part(e, "b-sr")), "");
  t.mock.timers.tick(999);
  strictEqual(text(part(e, "b-sr")), "");
  t.mock.timers.tick(1);
  strictEqual(text(part(e, "b-sr")), "Scout: Reading both files");
  strictEqual(text(part(e, "mat")), "");
});

test("a new phrase is drawn over the leaving one, hidden from readers; one that lived under 1 s is never read out", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: Date.parse("2026-01-01T09:00:00Z") });
  const c = ctx({ screen: `s-${Math.random()}` });
  const b = fixture("message-activity");
  render(b, c);
  t.mock.timers.tick(1000);
  const doing = (phrase) => render(merged(b, { activity: { ...b.activity, phrase } }), c);
  const mid = doing("Writing the fix");
  deepStrictEqual(
    phrases(mid).map((p) => [text(p), p.className, p.getAttribute("aria-hidden")]),
    [
      ["Reading both files", "map mao", "true"],
      ["Writing the fix", "map mai", "true"],
    ],
  );
  strictEqual(text(part(mid, "b-sr")), "");
  t.mock.timers.tick(500);
  const third = doing("Running the tests");
  strictEqual(phrases(third).length, 2);
  t.mock.timers.tick(1000);
  strictEqual(text(part(mid, "b-sr")), "");
  strictEqual(text(part(third, "b-sr")), "Scout: Running the tests");
  const same = doing("Running the tests");
  deepStrictEqual(phrases(same).map((p) => p.className), ["map"]);
  strictEqual(text(part(same, "b-sr")), "Scout: Running the tests");
});

test("a phrase past 10 s shows its own clock, hidden from readers", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: Date.parse("2026-01-01T09:00:42Z") });
  const e = render(fixture("message-activity"), ctx({ screen: `s-${Math.random()}` }));
  deepStrictEqual([text(part(e, "mat")), part(e, "mat").getAttribute("aria-hidden")], ["· 42s", "true"]);
});

test("the hand-off: the same message with its reply drops the status, its phrase fading out hidden over the reply", () => {
  const c = ctx({ screen: `s-${Math.random()}` });
  const b = fixture("message-activity");
  render(b, c);
  const reply = { type: "text", id: "reply-t", markdown: "Both fail on the same line." };
  const e = render(merged(b, { activity: null, blocks: [reply] }), c);
  ok(!all(e).some((x) => x.getAttribute("role") === "status"));
  const gone = part(e, "mact");
  deepStrictEqual([gone.className, gone.getAttribute("aria-hidden"), text(gone)], ["mact mao", "true", "Reading both files"]);
  ok(part(e, "mb").classList.contains("mho"));
  strictEqual(part(e, "mb").children[0].dataset.id, "reply-t");
  const later = render(merged(b, { activity: null, blocks: [reply] }), c);
  strictEqual(part(later, "mact"), undefined);
});

test("the activity script in WebKit at 390 and 1440: the row keeps its height through the swap, then the reply takes its place", async () => {
  const browser = await webkit.launch();
  try {
    for (const size of ["390x844", "1440x900"]) {
      const run = await shot({ browser, screen: activity("screen"), steps: activity("steps"), size, check: true, name: "activity" });
      deepStrictEqual(run.faults, [], size);
      deepStrictEqual(run.report.shots, ["first", "change", "handoff"]);
      const reply = (n) => run.trees[n].children[0].children[1];
      deepStrictEqual(["first", "change", "handoff"].map((n) => reply(n).id), ["reply", "reply", "reply"]);
      ok(reply("first").text.endsWith("Reading both files"), reply("first").text);
      ok(reply("change").text.endsWith("Writing the fix") && !reply("change").text.includes("Reading"), reply("change").text);
      strictEqual(reply("change").rect[3], reply("first").rect[3], size);
      ok(reply("handoff").text.includes("the lockfile pins serde twice") && !reply("handoff").text.includes("Writing the fix"), reply("handoff").text);
    }
  } finally {
    await browser.close();
  }
});
