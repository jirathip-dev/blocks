import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { all, ctx, fixture, part, render } from "../kit.ts";

const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};
const named = (e, label) => all(e).find((x) => x.tagName === "BUTTON" && x.getAttribute("aria-label") === label);
const said = (e, label) => all(e).find((x) => x.tagName === "BUTTON" && x.textContent.startsWith(label));
const draw = (name, sent, more = {}) => render({ ...fixture(name), ...more }, ctx({ screen: `s-${Math.random()}`, act: async (a) => (sent.push(a), true) }));
const key = (k) => ({ key: k, shiftKey: false, preventDefault: () => {} });

test("dictating replaces the pill: no field or mic, the words heard after the field's text, and a waveform at the level", () => {
  const e = draw("composer-pill-dictating", []);
  ok(!all(e).some((x) => x.tagName === "TEXTAREA"));
  ok(!named(e, "Dictate"));
  const box = part(e, "cpd");
  deepStrictEqual([box.getAttribute("role"), box.getAttribute("aria-label")], ["group", "Dictating"]);
  strictEqual(part(e, "cpd-t").textContent, "Ship the fix tonight? and tell the team the stage tests pass");
  const wave = part(e, "cpd-w");
  strictEqual(wave.getAttribute("aria-hidden"), "true");
  strictEqual(wave.style.getPropertyValue("--lv"), "0.6");
  strictEqual(part(draw("composer-pill-dictating", [], { dictating: { ...fixture("composer-pill-dictating").dictating, level: 4 } }), "cpd-w").style.getPropertyValue("--lv"), "1");
});

test("Stop is named Stop and edit on Esc, Send is primary on Return, and each posts its own action with the words", async () => {
  const sent = [];
  const e = draw("composer-pill-dictating", sent);
  const stop = named(e, "Stop and edit");
  const go = said(e, "Send");
  deepStrictEqual([stop.getAttribute("aria-keyshortcuts"), go.getAttribute("aria-keyshortcuts")], ["Escape", "Enter"]);
  ok(go.classList.contains("primary"));
  ok(!go.disabled);
  stop.onclick();
  go.onclick();
  await flush();
  deepStrictEqual(sent.map((a) => a.action), ["dictate-stop", "dictate-send"]);
  const words = "Ship the fix tonight? and tell the team the stage tests pass";
  deepStrictEqual([sent[0].values.text, sent[1].values.text], [words, words]);
  ok(sent[1].values.nonce);
});

test("the keys drive the buttons: Esc stops and Return sends", async () => {
  const sent = [];
  const box = part(draw("composer-pill-dictating", sent), "cpd");
  box.onkeydown(key("Escape"));
  box.onkeydown(key("Enter"));
  await flush();
  deepStrictEqual(sent.map((a) => a.action), ["dictate-stop", "dictate-send"]);
});

test("Send is disabled and posts nothing while nothing is heard; Stop still posts", async () => {
  const sent = [];
  const e = draw("composer-pill-dictating-quiet", sent);
  const go = said(e, "Send");
  ok(go.disabled);
  go.onclick();
  part(e, "cpd").onkeydown(key("Enter"));
  named(e, "Stop and edit").onclick();
  await flush();
  deepStrictEqual(sent.map((a) => a.action), ["dictate-stop"]);
});
