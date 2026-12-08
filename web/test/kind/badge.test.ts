import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { ctx, part, render } from "../kit.ts";

const tones = ["ok", "warn", "bad", "info", undefined];
const drawn = (e) => [e.childNodes[0]?.tagName ? [e.childNodes[0].textContent, e.childNodes[0].getAttribute("aria-hidden")] : null, e.textContent];

test("a row's and a card's badge in ok, warn or bad draws its toast's glyph before its text, hidden from a screen reader; other tones draw none", () => {
  const toast = tones.map((tone) => part(render({ type: "toast", title: "t", tone }, ctx()), "tsg").textContent);
  deepStrictEqual(toast, ["✓", "!", "×", "", ""]);
  const want = toast.map((g) => (g ? [[g, "true"], `${g}Late`] : [null, "Late"]));
  const row = tones.map((tone) => drawn(part(render({ type: "row", id: "r", title: "Order", badge: { text: "Late", tone } }, ctx()), "b-row__badge")));
  const card = tones.map((tone) => drawn(part(render({ type: "card", id: "c", title: "Order", badge: { text: "Late", tone } }, ctx()), "b-card__badge")));
  deepStrictEqual(row, want);
  deepStrictEqual(card, want);
});
