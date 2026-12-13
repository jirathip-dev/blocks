import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { mock, test } from "node:test";
import { all, ctx, fixture, part, render } from "../kit.ts";

const later = () => new Promise((r) => setImmediate(r));
const fire = (e, type) => e.listeners.filter(([t]) => t === type).forEach(([, f]) => f({ target: e }));
const said = (e) => part(e, "save").textContent;

function host() {
  const posts = [];
  const answers = [];
  const act = (a) => (posts.push(a), new Promise((done) => answers.push(done)));
  return { posts, answers, c: ctx({ screen: "as", act }) };
}

test("a form's autosave shows unsaved on an edit, sends one action with the values and version after the wait, then saved", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { posts, answers, c } = host();
  const f = render(fixture("form-contact"), c);
  strictEqual(said(f), "Saved");
  strictEqual(part(f, "save").getAttribute("role"), "status");
  const name = all(f).find((x) => x.name === "name");
  name.value = "Ann";
  fire(f, "input");
  strictEqual(said(f), "Unsaved changes");
  mock.timers.tick(500);
  fire(f, "input");
  mock.timers.tick(799);
  strictEqual(posts.length, 0, "the wait starts again at each edit");
  mock.timers.tick(1);
  strictEqual(posts.length, 1);
  deepStrictEqual([posts[0].action, posts[0].block, posts[0].values.name, posts[0].values.version], ["save-contact", "contact", "Ann", "v7"]);
  strictEqual(said(f), "Saving…");
  answers[0](true);
  await later();
  strictEqual(said(f), "Saved");
  mock.timers.reset();
});

test("a form's autosave the host refuses shows the conflict and sends nothing more", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { posts, answers, c } = host();
  const f = render({ ...fixture("form-contact"), id: "contact2", autosave: { action: "save-contact", version: "v7", wait: 300 } }, c);
  strictEqual(said(f), "");
  fire(f, "change");
  mock.timers.tick(300);
  strictEqual(posts.length, 1);
  answers[0](false);
  await later();
  strictEqual(said(f), "Not saved: changed elsewhere, reload to see it");
  strictEqual(part(f, "save").dataset.state, "conflict");
  fire(f, "input");
  mock.timers.tick(5000);
  strictEqual(posts.length, 1, "never saved over the other change");
  strictEqual(part(f, "save").dataset.state, "conflict");
  mock.timers.reset();
});

test("lines' autosave sends its rows and version once after the edits settle", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { posts, answers, c } = host();
  const e = render(fixture("lines-quotation"), c);
  strictEqual(said(e), "");
  const qty = all(e).find((x) => x.getAttribute("aria-label") === "Qty, line 1");
  qty.value = "3";
  qty.oninput();
  strictEqual(said(e), "Unsaved changes");
  mock.timers.tick(800);
  strictEqual(posts.length, 1);
  strictEqual(posts[0].action, "save-quote");
  strictEqual(posts[0].values.version, "q3");
  strictEqual(posts[0].values.items[0].values.qty, "3");
  strictEqual(said(e), "Saving…");
  answers[0](true);
  await later();
  strictEqual(said(e), "Saved");
  mock.timers.reset();
});
