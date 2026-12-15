import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { mock, test } from "node:test";
import { all, ctx, fixture, part, render } from "./kit.ts";

const El = Object.getPrototypeOf(document.createElement("div"));
El.click = function () {
  this.onclick?.({ preventDefault() {} });
};
El.scrollIntoView = function (o) {
  (globalThis.scrolled ??= []).push([this.id || this.className, o]);
};
document.getElementById = (id) => all(document.body).find((e) => e.id === id) ?? null;
document.querySelectorAll = (sel) => document.body.querySelectorAll(sel);
globalThis.getComputedStyle = () => ({ direction: "ltr" });
const mount = (e) => (document.body.replaceChildren(e), e);
const shape = (e) => [e.tagName, e.className, e.getAttribute("role"), e.getAttribute("aria-label"), e.textContent];

test("a carousel draws a labelled region track of one wrapper per slide, dots and a live line, and steps buttons in the header", () => {
  const e = render(fixture("carousel"), ctx());
  deepStrictEqual([e.tagName, e.className, e.getAttribute("role"), e.getAttribute("aria-roledescription"), e.getAttribute("aria-label"), e.dataset.width, e.dataset.peek], ["SECTION", "car b b-carousel", "region", "carousel", "Regional deployments", "medium", ""]);
  const head = part(e, "car-h");
  deepStrictEqual(head.children.map((b) => [b.className, b.dataset.dir, b.getAttribute("aria-label"), b.textContent]), [
    ["car-l", undefined, null, "Regional deployments"],
    ["car-b", "prev", "Previous item", "‹"],
    ["car-b", "next", "Next item", "›"],
  ]);
  const track = part(e, "car-track");
  strictEqual(track.tabIndex, 0);
  deepStrictEqual(track.children.map((i) => [i.className, i.children[0].dataset.id]), [["car-item", "eu-west"], ["car-item", "us-east"], ["car-item", "ap-south"], ["car-item", "carousel-note"]]);
  const dots = part(e, "car-ind");
  deepStrictEqual([dots.getAttribute("aria-hidden"), dots.children.map((i) => i.className)], ["true", ["on", "", "", ""]]);
  const live = part(e, "b-sr");
  deepStrictEqual([live.getAttribute("aria-live"), live.textContent], ["polite", "Item 1 of 4"]);
});

test("past eight slides the dots become a k / n counter, one slide draws no buttons nor indicator, none draws the empty box", () => {
  const slide = (i) => ({ type: "text", id: `s${i}`, text: `${i}` });
  const many = render({ type: "carousel", id: "m", blocks: Array.from({ length: 9 }, (_, i) => slide(i)) }, ctx());
  deepStrictEqual(shape(part(many, "car-ind")), ["DIV", "car-ind ct", null, null, "1 / 9"]);
  strictEqual(part(many, "b-sr"), undefined);
  const counted = render({ type: "carousel", id: "c", indicators: "counter", blocks: [slide(1), slide(2)] }, ctx());
  strictEqual(part(counted, "car-ind").textContent, "1 / 2");
  const one = render({ type: "carousel", id: "o", item_width: "wide", blocks: [slide(1)] }, ctx());
  deepStrictEqual([one.dataset.width, part(one, "car-h"), part(one, "car-ind"), part(one, "car-b")], ["wide", undefined, undefined, undefined]);
  const none = render(fixture("../stress/carousel-empty"), ctx());
  deepStrictEqual([part(none, "car-track"), shape(part(none, "empty"))], [undefined, ["P", "empty", null, null, "No items"]]);
  strictEqual(part(render({ type: "carousel", id: "e", empty: "Nothing yet", blocks: [] }, ctx()), "empty").textContent, "Nothing yet");
});

test("the buttons and the arrow, Home and End keys step the track one slide, flipped right to left", () => {
  const e = render(fixture("carousel"), ctx());
  const track = part(e, "car-track");
  const steps = [];
  track.scrollBy = (o) => steps.push(o.left);
  track.scrollTo = (o) => steps.push(`to ${o.left}`);
  track.children.forEach((c, i) => Object.assign(c, { offsetLeft: i * 300, offsetWidth: 280 }));
  Object.assign(track, { scrollWidth: 1200 });
  const [prev, next] = e.querySelectorAll(".car-b");
  next.onclick();
  prev.onclick();
  const key = (k) => track.onkeydown({ key: k, preventDefault: () => steps.push(`stop ${k}`) });
  key("ArrowRight");
  key("ArrowLeft");
  key("End");
  key("Home");
  key("a");
  deepStrictEqual(steps, [300, -300, 300, "stop ArrowRight", -300, "stop ArrowLeft", "to 1200", "stop End", "to 0", "stop Home"]);
  steps.length = 0;
  const style = mock.method(globalThis, "getComputedStyle", () => ({ direction: "rtl" }));
  key("ArrowRight");
  next.onclick();
  key("End");
  style.mock.restore();
  deepStrictEqual(steps, [300, "stop ArrowRight", -300, "to -1200", "stop End"]);
});

test("a scroll moves the dots and live line to the slide in view and disables the button at each end; all fitting hides both", () => {
  const e = render(fixture("carousel"), ctx());
  const track = part(e, "car-track");
  track.children.forEach((c, i) => Object.assign(c, { offsetLeft: i * 300, offsetWidth: 280 }));
  const scroll = track.listeners.find(([t]) => t === "scroll")[1];
  const seen = () => [part(e, "car-ind").children.map((i) => i.className).join(","), part(e, "b-sr").textContent, e.querySelectorAll(".car-b").map((b) => [b.disabled, b.hidden])];
  Object.assign(track, { scrollLeft: 0, clientWidth: 400, scrollWidth: 1200 });
  scroll();
  deepStrictEqual(seen(), ["on,,,", "Item 1 of 4", [[true, false], [false, false]]]);
  track.scrollLeft = 600;
  scroll();
  deepStrictEqual(seen(), [",,on,", "Item 3 of 4", [[false, false], [false, false]]]);
  track.scrollLeft = 800;
  scroll();
  deepStrictEqual(seen(), [",,,on", "Item 4 of 4", [[false, false], [true, false]]]);
  Object.assign(track, { scrollLeft: 0, scrollWidth: 400 });
  scroll();
  deepStrictEqual(seen()[2], [[true, true], [true, true]]);
});

const cited = () => fixture("message-cited");
const pills = (e) => all(e).filter((x) => x.classList.contains("pcite"));

test("a citation span draws a numbered pill: a link to its source row with the text's sources, else plain", () => {
  const e = render(cited(), ctx());
  deepStrictEqual(pills(e).map((p) => [...shape(p), p.getAttribute("href")]), [
    ["A", "pcite", "doc-noteref", "Source 1", "1", "#cited-sources-1"],
    ["A", "pcite", "doc-noteref", "Source 2", "2", "#cited-sources-2"],
    ["A", "pcite", "doc-noteref", "Source 3", "3", "#cited-sources-3"],
  ]);
  ok(!all(e).some((x) => x.textContent === "[1]"), "the pill draws the number, never the fallback text");
  const plain = render({ type: "text", id: "t", parts: [{ part: "para", spans: [{ text: "Hi" }, { text: "[4]", cite: 4 }] }] }, ctx());
  deepStrictEqual(pills(plain).map((p) => [...shape(p), p.getAttribute("href")]), [["SPAN", "pcite", "doc-noteref", "Source 4", "4", null]]);
});

test("a pill into a shut folding section sends its header's fold, then once open scrolls to the row and marks it a moment", async () => {
  const posts = [];
  const c = ctx({ act: async (a) => (posts.push(a), true) });
  const shut = mount(render(cited(), c));
  globalThis.scrolled = [];
  pills(shut)[1].click();
  deepStrictEqual(posts, [{ action: "fold", block: "cited-strip", values: { open: true } }]);
  deepStrictEqual(globalThis.scrolled.map(([at]) => at), ["sf"]);
  const t = mock.timers;
  t.enable({ apis: ["setTimeout"] });
  const open = cited();
  open.blocks[1].fold = { open: true };
  const drawn = mount(render(open, c));
  globalThis.scrolled = [];
  pills(drawn)[1].click();
  const row = document.getElementById("cited-sources-2");
  deepStrictEqual([posts.length, row.hasAttribute("data-cited"), globalThis.scrolled], [1, true, [["cited-sources-2", { block: "nearest", behavior: "smooth" }]]]);
  t.tick(1200);
  strictEqual(row.hasAttribute("data-cited"), false);
  t.reset();
});

test("a list styled sources draws a numbered entry per row anchored by its list id, the link's mark by its tap", () => {
  const open = cited();
  open.blocks[1].fold = { open: true };
  const e = render(open, ctx());
  const l = all(e).find((x) => x.dataset.id === "cited-sources");
  deepStrictEqual([l.className, l.getAttribute("role")], ["srcw b b-list", "group"]);
  const entries = all(l).filter((x) => x.classList.contains("srci"));
  deepStrictEqual(entries.map((x) => [x.id, ...x.children.map((k) => k.textContent)]), [
    ["cited-sources-1", "1", "Prose rhythm↗prose.rs:42–68Three knobs set size, leading and flow."],
    ["cited-sources-2", "2", "Line-box-neutral caret↗prose.css:31–36The caret sits inside one line height."],
    ["cited-sources-3", "3", "Trace source steps↗blocks.dev/traceRetrieval steps draw a numbered source badge."],
  ]);
  deepStrictEqual(shape(part(entries[0], "srct")), ["A", "srct tap", null, null, "Prose rhythm↗"]);
  strictEqual(part(entries[0], "srct").href, "https://blocks.dev/docs/prose");
  strictEqual(part(entries[0], "srcn").getAttribute("aria-hidden"), "true");
  const taps = [];
  const more = render({ type: "list", style: "sources", rows: [{ type: "row", title: "Run", tap: { action: "rerun" } }, { type: "row", title: "Plain" }] }, ctx({ tap: (t) => taps.push(t) }));
  const [run, plain] = all(more).filter((x) => x.classList.contains("srci"));
  ok(!run.id, "no list id, no anchor");
  deepStrictEqual(shape(part(run, "srct")), ["BUTTON", "srct tap", null, null, "Run›"]);
  part(run, "srct").click();
  deepStrictEqual(taps, [{ action: "rerun", values: { id: "" } }]);
  deepStrictEqual(shape(part(plain, "srct")), ["SPAN", "srct", null, null, "Plain"]);
  strictEqual(part(render({ type: "list", id: "x", style: "sources", rows: [], empty: "No sources" }, ctx()), "empty").textContent, "No sources");
});
