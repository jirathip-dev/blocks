import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { all, ctx, fixture, part, render } from "../kit.ts";

test("a toast in the flow is its tick, glyph and text with no clock or close; empty, it draws its fallback", () => {
  const { undo: _, ...plain } = fixture("toast");
  const e = render(plain, ctx());
  deepStrictEqual([e.className, e.getAttribute("role"), e.getAttribute("aria-label"), e.dataset.tone], ["tst inl ok b b-toast", "status", "Archived 3 orders", "ok"]);
  deepStrictEqual([part(e, "tsg").textContent, part(e, "tsg").getAttribute("aria-hidden"), part(e, "tsx").textContent], ["✓", "true", "Archived 3 orders"]);
  deepStrictEqual(all(e).filter((x) => x.tagName === "BUTTON" || x.classList.contains("tsk")), []);
  deepStrictEqual(["warn", "bad", "info", undefined].map((tone) => [render({ type: "toast", title: "x", tone }, ctx()).className.split(" ")[2], part(render({ type: "toast", title: "x", tone }, ctx()), "tsg").textContent]), [["warn", "!"], ["bad", "×"], ["b", ""], ["b", ""]]);
  for (const [f, want] of [[undefined, "Done"], [{ title: "Saved" }, "Saved"]]) {
    const x = render({ type: "toast", id: "t", title: "", fallback: f }, ctx());
    ok(x.hasAttribute("data-fallback"));
    strictEqual(part(x, "b-row__title")?.textContent, want);
  }
});

test("a toast's undo is a button in the toast: a tap sends the undo's action and values, then the toast closes; a failed send keeps it", async () => {
  const sent = [];
  let went = false;
  const box = document.createElement("div");
  const e = render(fixture("toast"), ctx({ act: async (a, x) => (sent.push([a, x.tagName]), went) }));
  box.append(e);
  const u = all(e).filter((x) => x.tagName === "BUTTON");
  deepStrictEqual(u.map((x) => x.textContent), ["undo"]);
  await u[0].onclick();
  deepStrictEqual(sent, [[{ action: "unarchive", block: "archived", values: { ids: ["o-4821", "o-4822", "o-4825"] }, confirm: undefined }, "BUTTON"]]);
  strictEqual(e.parentElement, box, "a failed undo keeps the toast");
  strictEqual(u[0].textContent, "undo");
  went = true;
  await u[0].onclick();
  strictEqual(e.parentElement, null, "a sent undo closes the toast");
  strictEqual(all(render({ type: "toast", title: "x", undo: { action: "u", label: "Restore" } }, ctx())).find((x) => x.tagName === "BUTTON").textContent, "Restore");
});

test("a toast's haptic plays once when it is first drawn, not on each redraw", () => {
  const buzz = [];
  Object.defineProperty(globalThis.navigator, "vibrate", { value: (p) => (buzz.push(p), true), configurable: true });
  try {
    const c = ctx();
    render(fixture("toast"), c);
    render(fixture("toast"), c);
    deepStrictEqual(buzz, [[10, 60, 10]]);
  } finally {
    delete globalThis.navigator.vibrate;
  }
});
