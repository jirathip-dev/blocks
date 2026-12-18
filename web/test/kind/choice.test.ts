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

test("a launcher's tile with a tap url is a link out, a tile with a tap action runs that tap, and a tile with neither sends the choice's action", async () => {
  const posts = [];
  const taps = [];
  const b = { ...fixture("choice-apps"), options: [...fixture("choice-apps").options, { value: "report", label: "Report", src: "/media/r.png", tap: { action: "new-report", values: { kind: "week" } } }] };
  const e = render(b, ctx({ act: async (a) => (posts.push(a), true), tap: (t) => taps.push(t) }));
  ok(e.classList.contains("tiles"));
  const tiles = all(e).filter((x) => x.classList.contains("pick"));
  deepStrictEqual(tiles.map((x) => [x.tagName, x.textContent]), [["A", "Mail"], ["A", "Files"], ["A", "Calendar"], ["BUTTON", "People"], ["BUTTON", "Report"]]);
  deepStrictEqual([tiles[0].href, tiles[0].target], ["https://mail.example.com", "_blank"]);
  deepStrictEqual(tiles.map((x) => x.getAttribute("aria-pressed")), [null, null, null, null, null]);
  strictEqual(tiles[4].dataset.action, "new-report");
  tiles[4].onclick();
  tiles[3].onclick();
  await new Promise((r) => setImmediate(r));
  deepStrictEqual(taps, [{ action: "new-report", values: { kind: "week" } }]);
  deepStrictEqual(posts, [{ action: "open-app", block: "apps", values: { choice: "people" }, confirm: undefined }]);
});

test("a choice with a name is a row of chips that sends its pick under the name: one as a string, with multi the toggled set, an empty one as an empty list", async () => {
  const posts = [];
  const act = async (a) => (posts.push(a), true);
  const chips = (e) => all(e).filter((x) => x.tagName === "BUTTON");
  const one = render(fixture("choice-chips"), ctx({ act }));
  ok(one.classList.contains("chips"));
  deepStrictEqual(chips(one).map((x) => x.getAttribute("aria-pressed")), ["true", "false"]);
  chips(one)[1].onclick();
  const many = render(fixture("choice-multi"), ctx({ act }));
  deepStrictEqual(chips(many).map((x) => x.getAttribute("aria-pressed")), ["true", "true", "false"]);
  chips(many)[2].onclick();
  const lone = render({ ...fixture("choice-multi"), selected: ["lint"] }, ctx({ act }));
  chips(lone)[0].onclick();
  const old = render(fixture("chips"), ctx({ act }));
  deepStrictEqual(chips(old).map((x) => x.getAttribute("aria-pressed")), ["false", "true"]);
  chips(old)[1].onclick();
  await new Promise((r) => setImmediate(r));
  deepStrictEqual(posts, [
    { action: "filter", block: "chips", values: { effort: "high" } },
    { action: "filter", block: "multi", values: { runs: ["lint", "test", "bench"] } },
    { action: "filter", block: "multi", values: { runs: [] } },
  ]);
});

test("a toned chip carries its tone, and only its tone, beside its picked state", () => {
  const e = render(fixture("choice-phases"), ctx());
  const chips = all(e).filter((x) => x.tagName === "BUTTON");
  deepStrictEqual(
    chips.map((x) => [x.textContent, x.className]),
    [["Prospect", "info"], ["Budgetary", "warn"], ["Quoted", "on as-tint accent"], ["Job", "on as-tint ok"], ["Lost", "bad"], ["Finished", "mute"]],
  );
  deepStrictEqual(all(render(fixture("choice-chips"), ctx())).filter((x) => x.tagName === "BUTTON").map((x) => x.className), ["on as-tint", ""]);
});

test("a tab's acts sit after its label, each named, and a tap on one sends that act with its confirm and never picks the tab", async () => {
  const posts = [];
  const e = render(fixture("choice-tabs"), ctx({ act: async (a) => (posts.push(a), true) }));
  const tabs = all(e).filter((x) => x.classList.contains("tab"));
  deepStrictEqual(
    tabs.map((t) => t.children.map((x) => x.getAttribute("aria-label") ?? x.textContent)),
    [
      ["Option A", "Mark final", "Copy", "Delete"],
      ["Option B", "Final", "Copy", "Delete"],
      ["Option C", "Mark final", "Copy", "Delete"],
    ],
  );
  deepStrictEqual(tabs[2].children.slice(1).map((x) => [x.tagName, x.textContent, x.title]), [["BUTTON", "☆", "Mark final"], ["BUTTON", "⧉", "Copy"], ["BUTTON", "×", "Delete"]]);
  tabs[2].children[3].onclick();
  await new Promise((r) => setImmediate(r));
  deepStrictEqual(posts, [{ action: "delete-option", block: "tabs", values: { option: "c" }, confirm: { title: "Delete Option C?", ok: "Delete", destructive: true }, haptic: undefined }]);
  tabs[2].children[0].onclick();
  await new Promise((r) => setImmediate(r));
  deepStrictEqual(posts[1], { action: "open-option", block: "tabs", values: { option: "c" } });
});

const cards = (e) => all(e).filter((x) => x.classList.contains("oc-card"));
const kids = (x) => x.children.map((k) => k.getAttribute("class"));

test("a choice whose options carry an icon, subtitle or badge is cards in author order, each with its icon, label, recommended mark, badge and subtitle", () => {
  const e = render(fixture("choice-cards"), ctx());
  ok(all(e).some((x) => x.classList.contains("as-surface") && x.children.some((k) => k.classList.contains("oc"))));
  const c = cards(e);
  deepStrictEqual(c.map((x) => x.children.find((k) => k.tagName === "SPAN").textContent), ["Patch in place", "Refactor module", "Revert the change"]);
  deepStrictEqual(c.map((x) => x.getAttribute("aria-pressed")), ["false", "true", "false"]);
  deepStrictEqual(kids(c[0]), ["oc-i b-ic", "oc-l", "tag oc-b ok", "oc-s"]);
  deepStrictEqual(kids(c[1]), ["oc-i b-ic", "as-picked-label", "tag oc-rec", "oc-s"]);
  deepStrictEqual([c[2].children[0].tagName, c[2].children[0].textContent, c[2].children[0].getAttribute("aria-hidden")], ["I", "↺", "true"]);
  ok(c[1].classList.contains("on") && c[2].classList.contains("toned"));
  const plain = render({ ...fixture("choice-cards"), options: fixture("choice-cards").options.map(({ value, label }) => ({ value, label })) }, ctx());
  deepStrictEqual(cards(plain), []);
  deepStrictEqual(cards(render({ ...fixture("choice-cards"), layout: "cards", options: [{ value: "a", label: "A" }] }, ctx())).length, 1);
});

test("a tap on a card sends the pick under its name, and under multi the whole next selection", async () => {
  const posts = [];
  const c = ctx({ act: async (a) => (posts.push(a), true) });
  cards(render(fixture("choice-cards"), c))[0].onclick();
  const multi = { ...fixture("choice-cards"), name: "plan", multi: true, selected: ["patch"] };
  const m = cards(render(multi, c));
  m[1].onclick();
  m[0].onclick();
  await new Promise((r) => setImmediate(r));
  deepStrictEqual(
    posts.map((p) => p.values),
    [{ choice: "patch" }, { plan: ["patch", "refactor"] }, { plan: [] }],
  );
});

test("arrow keys, Home and End move focus across the cards", () => {
  const e = render(fixture("choice-cards"), ctx());
  const grid = all(e).find((x) => x.classList.contains("oc"));
  const c = cards(e);
  const key = (k, at) => grid.onkeydown({ key: k, target: at, preventDefault() {} });
  key("ArrowRight", c[0]);
  strictEqual(document.activeElement, c[1]);
  key("ArrowUp", c[0]);
  strictEqual(document.activeElement, c[2]);
  key("Home", c[2]);
  strictEqual(document.activeElement, c[0]);
});

test("a tap on a chip of a choice with no action moves its pick in the page, and toggles it in a multi choice", () => {
  const chip = (e) => all(e).filter((x) => x.tagName === "BUTTON");
  const on = (e) => chip(e).map((x) => [x.getAttribute("aria-pressed"), x.classList.contains("on")]);
  const opts = [{ value: "a", label: "A" }, { value: "b", label: "B" }];
  const one = render({ type: "choice", id: "c", name: "c", selected: "a", options: opts }, ctx());
  chip(one)[1].onclick();
  deepStrictEqual(on(one), [["false", false], ["true", true]]);
  const many = render({ type: "choice", id: "m", name: "m", multi: true, selected: ["a"], options: opts }, ctx());
  chip(many)[1].onclick();
  chip(many)[0].onclick();
  deepStrictEqual(on(many), [["false", false], ["true", true]]);
});

test("across wraps plain answers while keeping free text and the answer action", async () => {
  const posts = [];
  const b = { type: "choice", id: "q", across: true, action: "answer", options: [{ label: "Daily", value: "day" }], other: { placeholder: "Other" } };
  const e = render(b, ctx({ act: async (a) => (posts.push(a), true) }));
  ok(e.classList.contains("answers-across"));
  const more = all(e).find((x) => x.tagName === "DETAILS");
  strictEqual(more.open, false);
  strictEqual(more.children[0].textContent, "Other");
  const restored = render(b, ctx({ store: { get: () => "custom answer", put() {} } }));
  strictEqual(all(restored).find((x) => x.tagName === "DETAILS").open, true);
  const only = render({ ...b, options: [] }, ctx());
  ok(!all(only).some((x) => x.tagName === "DETAILS"));
  ok(all(e).some((x) => x.tagName === "INPUT"));
  await picks(e)[0].onclick();
  deepStrictEqual(posts[0].values, { choice: "day" });
  ok(!render({ ...b, across: false }, ctx()).classList.contains("answers-across"));
  ok(!render({ ...fixture("choice-icon"), across: true }, ctx()).classList.contains("answers-across"));
});
