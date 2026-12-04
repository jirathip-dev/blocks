import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { all, ctx, fixture, render } from "../kit.ts";

const picks = (e) => all(e).filter((x) => x.tagName === "BUTTON" && x.classList.contains("pick"));
const pressed = (e) => picks(e).map((x) => x.getAttribute("aria-pressed"));

test("a choice with pictures is a grid of tiles, each a picture box over its label, the selected one marked and pressed", () => {
  const e = render(fixture("choice-icon"), ctx());
  ok(e.classList.contains("tiles"));
  const p = picks(e);
  deepStrictEqual(p.map((x) => x.textContent), ["Default", "Dark", "Sunset"]);
  deepStrictEqual(pressed(e), ["false", "true", "false"]);
  deepStrictEqual(p.map((x) => x.classList.contains("on") && x.classList.contains("as-tint")), [false, true, false]);
  deepStrictEqual(p.map((x) => x.children[1].classList.contains("as-picked-label")), [false, true, false]);
  const img = p[0].children[0];
  deepStrictEqual([img.tagName, img.getAttribute("class"), img.src, img.alt, img.getAttribute("aria-hidden")], ["IMG", "pic", "/media/icon-default.png", "", "true"]);
});

test("a tile whose picture is missing or refused keeps an empty box over its label, and a choice without pictures is buttons with no pressed state", () => {
  const b = { type: "choice", id: "c", action: "a", options: [{ value: "x", label: "X", src: "javascript:alert(1)" }, { value: "y", label: "Y" }] };
  const e = render(b, ctx());
  ok(e.classList.contains("tiles"));
  deepStrictEqual(picks(e).map((x) => [x.children[0].tagName, x.children[0].getAttribute("aria-hidden")]), [["SPAN", "true"], ["SPAN", "true"]]);
  deepStrictEqual(pressed(e), [null, null]);
  const plain = render(fixture("choice"), ctx());
  ok(!plain.classList.contains("tiles"));
  deepStrictEqual([picks(plain)[0].children.length, pressed(plain)], [1, [null]]);
});

test("a selected value that names no option marks none, and a plain choice marks its selected button the same way", () => {
  const none = render({ ...fixture("choice-icon"), selected: "gone" }, ctx());
  deepStrictEqual(pressed(none), ["false", "false", "false"]);
  const plain = render({ type: "choice", id: "c", action: "a", selected: "y", options: [{ value: "x", label: "X" }, { value: "y", label: "Y" }] }, ctx());
  deepStrictEqual(pressed(plain), ["false", "true"]);
  ok(picks(plain)[1].classList.contains("as-tint"));
});

test("a tap on a tile sends the choice's action naming the picked option, and the mark moves only with the app's next screen", async () => {
  const posts = [];
  const b = fixture("choice-icon");
  const e = render(b, ctx({ act: async (a) => (posts.push(a), true) }));
  picks(e)[0].onclick();
  await new Promise((r) => setImmediate(r));
  deepStrictEqual(posts, [{ action: "set-icon", block: "icon", values: { choice: "default" }, confirm: undefined }]);
  deepStrictEqual(pressed(e), ["false", "true", "false"]);
  strictEqual(pressed(render({ ...b, selected: "default" }, ctx())).join(), "true,false,false");
});
