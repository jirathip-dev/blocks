import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { all, ctx, fixture, render } from "../kit.ts";

const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};
const named = (e, label) => all(e).find((x) => x.tagName === "BUTTON" && x.getAttribute("aria-label") === label);
const area = (e) => all(e).find((x) => x.tagName === "TEXTAREA");
const draw = (name, sent) => render(fixture(name), ctx({ screen: `s-${Math.random()}`, act: async (a) => (sent.push(a), true) }));

test("an empty pill shows call; typing turns the same button into send and clearing turns it back", () => {
  const e = draw("composer-pill", []);
  const go = named(e, "Call");
  strictEqual(go.dataset.morph, "call");
  strictEqual(go.dataset.action, "call");
  area(e).value = "hi";
  area(e).oninput();
  strictEqual(named(e, "Send"), go);
  strictEqual(go.dataset.morph, "send");
  strictEqual(go.dataset.action, "say");
  area(e).value = "   ";
  area(e).oninput();
  strictEqual(named(e, "Call"), go);
});

test("mic, call and send each post their own action, and send carries the text and a nonce", async () => {
  const sent = [];
  const e = draw("composer-pill", sent);
  named(e, "Dictate").onclick();
  named(e, "Call").onclick();
  area(e).value = "Ship it";
  area(e).oninput();
  named(e, "Send").onclick();
  await flush();
  deepStrictEqual(sent.map((a) => a.action), ["dictate", "call", "say"]);
  strictEqual(sent[2].values.text, "Ship it");
  ok(sent[2].values.nonce);
});

test("the typing fixture draws its text with send, and a pill with no call always shows send", () => {
  const typing = draw("composer-pill-typing", []);
  strictEqual(area(typing).value, "Ship the fix tonight?");
  strictEqual(named(typing, "Send").dataset.morph, "send");
  const { call: _, ...rest } = fixture("composer-pill").acts;
  const e = render({ ...fixture("composer-pill"), acts: rest }, ctx({ screen: `s-${Math.random()}` }));
  ok(named(e, "Send"));
  ok(!named(e, "Call"));
});

test("+ opens add's menu, each item posts its own action, and no add keeps + as attach", async () => {
  const sent = [];
  const e = draw("composer-pill", sent);
  const more = named(e, "More");
  strictEqual(more.getAttribute("aria-haspopup"), "menu");
  const items = all(e).filter((x) => x.getAttribute("role") === "menuitem");
  deepStrictEqual(items.map((x) => x.textContent), ["Photo", "File", "Poll"]);
  items[1].onclick();
  await flush();
  deepStrictEqual(sent.map((a) => a.action), ["file"]);
  const { add: _, ...bare } = fixture("composer-pill");
  const plain = render(bare, ctx({ screen: `s-${Math.random()}` }));
  ok(named(plain, "attach"));
  ok(!named(plain, "More"));
});

test("the working pill keeps the working line, the queued row and the chip above the pill", () => {
  const e = draw("composer-pill-working", []);
  const kids = Array.from(e.children).map((x) => x.className);
  deepStrictEqual(kids, ["pill", "qd", "pk", "cr cpr as-surface"]);
});
