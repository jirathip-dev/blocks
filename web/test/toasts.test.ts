import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { mock, test } from "node:test";
import { install } from "./dom.ts";

install();
mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
const { toasts } = await import("../src/toasts.ts");

const all = (e) => [e, ...e.children.flatMap(all)];
const part = (e, cls) => all(e).find((x) => x.classList.contains(cls));
const shown = (q) => q.box.children[0];
const text = (q) => (shown(q) ? part(shown(q), "tsx").textContent : null);
const on = (e, type) => e.listeners.find(([t]) => t === type)[1]();

test("a toast lasts by its tone: 4 s plain or ok, 6 s warn, 8 s with an undo, and bad until dismissed", () => {
  for (const [t, ms] of [
    [{ title: "Copied" }, 4000],
    [{ title: "Sent", tone: "ok" }, 4000],
    [{ title: "Offline", tone: "warn" }, 6000],
    [{ title: "Archived", tone: "ok", undo: { action: "unarchive" } }, 8000],
  ]) {
    const q = toasts();
    q.say(t, async () => true);
    mock.timers.tick(ms - 1000);
    strictEqual(text(q), t.title, `${t.title} at ${ms - 1000}`);
    mock.timers.tick(1000);
    strictEqual(shown(q), undefined, `${t.title} gone at ${ms}`);
  }
  const q = toasts();
  q.say({ title: "Declined", tone: "bad" });
  mock.timers.tick(60000);
  deepStrictEqual([text(q), shown(q).getAttribute("role"), part(shown(q), "tsk")], ["Declined", "alert", undefined]);
  part(shown(q), "tsc").onclick();
  strictEqual(shown(q), undefined);
});

test("the time-left line shrinks each second and the clock stops while the pointer or focus is on the toast", () => {
  const q = toasts();
  q.say({ title: "Sent", tone: "ok" });
  const e = shown(q);
  const line = part(e, "tsk");
  strictEqual(line.getAttribute("aria-hidden"), "true");
  mock.timers.tick(1000);
  strictEqual(line.children[0].getAttribute("style"), "--left:0.75");
  e.onpointerenter();
  mock.timers.tick(20000);
  strictEqual(shown(q), e);
  e.onpointerleave();
  on(e, "focusin");
  mock.timers.tick(20000);
  strictEqual(shown(q), e);
  on(e, "focusout");
  mock.timers.tick(3000);
  strictEqual(shown(q), undefined);
});

test("one shows at a time; at most 3 wait, a fourth drops the oldest that is not bad, and the next shows 160 ms after a close", () => {
  const q = toasts();
  q.say({ title: "a" });
  for (const t of [{ title: "b" }, { title: "c", tone: "bad" }, { title: "d" }, { title: "e" }]) q.say(t);
  const more = part(shown(q), "tsn");
  deepStrictEqual([text(q), more.textContent, more.getAttribute("aria-label")], ["a", "+3", "3 more"]);
  shown(q).onkeydown({ key: "Escape" });
  strictEqual(shown(q), undefined);
  mock.timers.tick(159);
  strictEqual(shown(q), undefined);
  mock.timers.tick(1);
  deepStrictEqual([text(q), part(shown(q), "tsn").textContent], ["c", "+2"]);
  part(shown(q), "tsc").onclick();
  mock.timers.tick(160);
  strictEqual(text(q), "d");
  q.say({ title: "undone" }, undefined, true);
  deepStrictEqual([text(q), part(shown(q), "tsn").textContent], ["undone", "+1"]);
  q.close();
});

test("undo sends once, reads undo… while it is out, closes when sent and stays when not; an empty toast reads Done", async () => {
  const q = toasts();
  const sent = [];
  let answer = false;
  q.say({ title: "Removed", undo: { label: "put back", action: "restore" } }, async (b) => (sent.push(b), answer));
  const e = shown(q);
  const undo = all(e).find((x) => x.tagName === "BUTTON" && x.textContent === "put back");
  ok(undo);
  const out = undo.onclick();
  strictEqual(undo.textContent, "put back…");
  await out;
  deepStrictEqual([sent, shown(q), undo.textContent], [[undo], e, "put back"]);
  answer = true;
  await undo.onclick();
  strictEqual(shown(q), undefined);
  q.say({ title: "" });
  deepStrictEqual([text(q), shown(q).getAttribute("aria-label")], ["Done", "Done"]);
  q.say({ title: "Copied", undo: { action: "x" } }, undefined, true);
  strictEqual(all(shown(q)).find((x) => x.tagName === "BUTTON" && x.textContent !== "×"), undefined, "no undo with nowhere to send it");
  q.close();
});

const style = (e) => e.getAttribute("style") ?? "";
const grabbable = (e) => Object.assign(e, { offsetHeight: 64, setPointerCapture() {} });
const drag = (e, moves, end = "onpointerup", target = e) => {
  grabbable(e);
  e.onpointerdown({ pointerId: 1, clientY: 0, timeStamp: 0, target });
  for (const [y, t] of moves) e.onpointermove?.({ pointerId: 1, clientY: y, timeStamp: t });
  e[end]({ pointerId: 1 });
};

test("a toast whose id is showing morphs in place: same element, new text, tone and glyph, the clock restarts, nothing queues", () => {
  const q = toasts();
  q.say({ id: "sync", title: "Syncing", tone: "ok" });
  const e = shown(q);
  mock.timers.tick(3000);
  q.say({ title: "other" });
  q.say({ id: "sync", title: "Sync failed", tone: "warn" });
  deepStrictEqual([shown(q), text(q), e.classList.contains("warn"), part(e, "tsg").textContent, part(e, "tsn").textContent], [e, "Sync failed", true, "!", "+1"]);
  ok(e.classList.contains("tsm"), "the morph plays");
  mock.timers.tick(5000);
  strictEqual(text(q), "Sync failed", "its clock restarted at warn's 6 s");
  q.say({ id: "sync", title: "Sync broke", tone: "bad" });
  deepStrictEqual([shown(q), e.getAttribute("role"), part(e, "tsk")], [e, "alert", undefined]);
  part(e, "tsc").onclick();
  mock.timers.tick(160);
  strictEqual(text(q), "other");
  q.close();
});

test("a toast whose id is waiting replaces it in its place; an id neither showing nor waiting is a new toast", () => {
  const q = toasts();
  q.say({ title: "a" });
  q.say({ id: "x", title: "x1" });
  q.say({ title: "b" });
  q.say({ id: "x", title: "x2" });
  strictEqual(part(shown(q), "tsn").textContent, "+2");
  q.say({ id: "y", title: "y" });
  strictEqual(part(shown(q), "tsn").textContent, "+3");
  const order = [];
  for (let i = 0; i < 3; i++) {
    order.push(text(q));
    part(shown(q), "tsc").onclick();
    mock.timers.tick(160);
  }
  deepStrictEqual([...order, text(q)], ["a", "x2", "b", "y"]);
  q.say({ id: "x", title: "x3" });
  strictEqual(text(q), "y", "x is gone, so x3 queues behind y");
  part(shown(q), "tsc").onclick();
  mock.timers.tick(160);
  strictEqual(text(q), "x3");
  q.close();
});

test("a pending toast shows only after 400 ms: a fast answer shows just its own toast", () => {
  const q = toasts();
  const settle = q.pend();
  mock.timers.tick(320);
  settle({ title: "Archived", tone: "ok" });
  strictEqual(text(q), "Archived");
  mock.timers.tick(1000);
  strictEqual(text(q), "Archived", "no pending toast ever flashes");
  q.close();
  const r = toasts();
  const quiet = r.pend();
  mock.timers.tick(399);
  strictEqual(shown(r), undefined);
  quiet(null);
  mock.timers.tick(1000);
  strictEqual(shown(r), undefined, "an answer with no toast shows nothing");
  r.close();
});

test("a pending toast shows at 400 ms with no clock, × or undo, stays 600 ms at least, then morphs into the answer", () => {
  const q = toasts();
  const settle = q.pend("Archiving…");
  mock.timers.tick(399);
  strictEqual(shown(q), undefined);
  mock.timers.tick(1);
  const e = shown(q);
  deepStrictEqual([text(q), e.classList.contains("working"), e.getAttribute("role"), part(e, "tsg").children.length], ["Archiving…", true, "status", 3]);
  deepStrictEqual(all(e).filter((x) => x.tagName === "BUTTON" || x.classList.contains("tsk")), []);
  e.onkeydown({ key: "Escape" });
  drag(e, [[60, 10]]);
  deepStrictEqual([shown(q), style(e)], [e, ""], "neither Escape nor a swipe closes it");
  mock.timers.tick(300);
  settle({ title: "Archived", tone: "ok", undo: { action: "unarchive" } }, async () => true);
  mock.timers.tick(299);
  strictEqual(text(q), "Archiving…");
  mock.timers.tick(1);
  deepStrictEqual([shown(q), text(q), e.classList.contains("ok")], [e, "Archived", true]);
  ok(all(e).find((x) => x.tagName === "BUTTON" && x.textContent === "undo"));
  mock.timers.tick(7000);
  strictEqual(text(q), "Archived", "the answer starts its own 8 s clock");
  mock.timers.tick(1000);
  strictEqual(shown(q), undefined);
  q.close();
});

test("a pending answer past its 600 ms morphs at once; a failure turns it bad; no toast in the answer lets it go", () => {
  const q = toasts();
  const bad = q.pend();
  mock.timers.tick(400);
  mock.timers.tick(650);
  bad({ title: "Declined", tone: "bad" });
  deepStrictEqual([text(q), shown(q).getAttribute("role")], ["Declined", "alert"]);
  q.close();
  const r = toasts();
  const none = r.pend();
  mock.timers.tick(400);
  mock.timers.tick(100);
  none(null);
  mock.timers.tick(499);
  strictEqual(text(r), "Working…");
  mock.timers.tick(1);
  strictEqual(shown(r), undefined);
  r.close();
});

test("a pending toast queues like any toast, and its answer replaces it in its place while it waits", () => {
  const q = toasts();
  q.say({ title: "a" });
  const settle = q.pend();
  mock.timers.tick(400);
  q.say({ title: "b" });
  strictEqual(part(shown(q), "tsn").textContent, "+2");
  settle({ title: "done" });
  strictEqual(part(shown(q), "tsn").textContent, "+2");
  const order = [];
  for (let i = 0; i < 3; i++) {
    order.push(text(q));
    part(shown(q), "tsc").onclick();
    mock.timers.tick(160);
  }
  deepStrictEqual(order, ["a", "done", "b"]);
  q.close();
});

test("a drag down past 40% of its height, or a flick, dismisses; a short slow one springs back; the clock stops while held", () => {
  const q = toasts();
  q.say({ title: "a", tone: "ok" });
  q.say({ title: "b" });
  const e = shown(q);
  grabbable(e);
  e.onpointerdown({ pointerId: 1, clientY: 100, timeStamp: 0, target: e });
  e.onpointermove({ pointerId: 1, clientY: 122, timeStamp: 200 });
  deepStrictEqual([style(e), e.classList.contains("drag")], ["transform:translateY(22px);opacity:0.828125", true]);
  mock.timers.tick(10000);
  strictEqual(shown(q), e, "held, its clock stops");
  e.onpointerup({ pointerId: 1 });
  deepStrictEqual([shown(q), style(e), e.classList.contains("drag")], [e, "", false], "22 of 64 px is short of 40%: it springs back");
  drag(e, [[-30, 100]]);
  strictEqual(shown(q), e);
  e.onpointerdown({ pointerId: 1, clientY: 0, timeStamp: 0, target: e });
  e.onpointermove({ pointerId: 1, clientY: -30, timeStamp: 100 });
  strictEqual(style(e), "transform:translateY(-8px);opacity:1", "upward it resists, at most 8 px");
  e.onpointercancel({ pointerId: 1 });
  strictEqual(style(e), "");
  mock.timers.tick(4000);
  strictEqual(shown(q), undefined, "let go, the clock runs again");
  mock.timers.tick(160);
  strictEqual(text(q), "b");
  q.close();
});

test("past 40% or a flick of over 0.5 px/ms slides it out and the next shows as after ×; a drag from × or undo is no swipe", () => {
  for (const moves of [[[26, 400]], [[10, 100], [30, 120]]]) {
    const q = toasts();
    q.say({ title: "a" });
    q.say({ title: "b" });
    const e = shown(q);
    grabbable(e);
    drag(e, moves);
    strictEqual(style(e), "transform:translateY(64px);opacity:0", JSON.stringify(moves));
    mock.timers.tick(160);
    strictEqual(shown(q), undefined);
    mock.timers.tick(160);
    strictEqual(text(q), "b");
    q.close();
  }
  const q = toasts();
  q.say({ title: "a" });
  const e = shown(q);
  grabbable(e);
  drag(e, [[25, 400]]);
  strictEqual(shown(q), e, "25 of 64 px, slow: it stays");
  const x = part(e, "tsc");
  e.onpointerdown({ pointerId: 1, clientY: 0, timeStamp: 0, target: x });
  e.onpointermove({ pointerId: 1, clientY: 60, timeStamp: 10 });
  e.onpointerup({ pointerId: 1 });
  deepStrictEqual([shown(q), style(e)], [e, ""]);
  deepStrictEqual([x.getAttribute("aria-label"), e.getAttribute("role")], ["dismiss", "status"], "the close action stays for assistive tech");
  q.close();
});
