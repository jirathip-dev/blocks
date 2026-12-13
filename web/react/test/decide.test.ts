import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { webkit } from "playwright";
import { paired } from "./pair.ts";

const decide = (id, label, form) => ({ type: "button", id, label, action: "decide", values: { decision: id }, ...(form ? { form } : {}) });
const screen = {
  type: "screen",
  id: "inbox",
  title: "Approvals",
  blocks: [
    {
      type: "card",
      id: "po-7",
      title: "PO 7",
      blocks: [{ type: "form", id: "note-7", fields: [{ type: "text", name: "note", label: "Note", value: "ok" }] }],
      buttons: [decide("approve", "Approve", "note-7"), decide("reject", "Reject", "note-7"), decide("later", "Later")],
    },
    { type: "form", id: "no", fields: [{ type: "text", name: "what", label: "What" }], submit: { label: "Refused", action: "refused" } },
    {
      type: "form",
      id: "ok",
      fields: [{ type: "text", name: "why", label: "Why" }],
      submit: { label: "Done", action: "done", empty: true },
      beside: { label: "Send back", action: "back", values: { decision: "back" }, form: "ok" },
    },
  ],
};

test("in HTML and React a button or act sends the form it names over its own values, a button naming none its own, and an empty-allowed submit sends empty", async () => {
  const browser = await webkit.launch();
  try {
    const p = await paired(browser);
    await p.evaluate((s) => {
      window.sent = { "#html": [], "#react": [] };
      const ctx = { screen: s.id, act: async (a) => (window.sent["#html"].push({ action: a.action, values: a.values }), true), tap: () => {}, open: new Set(), theme: window.H.plain, store: { get: () => null, put: () => {} }, held: new Map() };
      document.getElementById("html").replaceChildren(window.H.render(s, ctx));
      window.R.boot(document.getElementById("react"), s, { sent: (a) => (window.sent["#react"].push({ action: a.action, values: a.values }), true), dropped: () => {} });
    }, screen);
    await p.waitForFunction(() => document.querySelector("#react .b-card"));
    for (const root of ["#html", "#react"]) {
      const press = async (label, n) => {
        await p.locator(`${root} button`, { hasText: label }).click();
        await p.waitForFunction(([root, n]) => window.sent[root].length === n, [root, n] as const);
      };
      await press("Approve", 1);
      await p.fill(`${root} input[name=note]`, "over budget");
      await press("Reject", 2);
      await press("Later", 3);
      await p.locator(`${root} button`, { hasText: "Refused" }).click();
      await press("Done", 4);
      await p.fill(`${root} input[name=why]`, "wrong qty");
      await press("Send back", 5);
      const [approve, reject, later, done, back] = await p.evaluate((root) => window.sent[root], root);
      deepStrictEqual(
        [approve, reject, later, done.action, back],
        [
          { action: "decide", values: { decision: "approve", note: "ok" } },
          { action: "decide", values: { decision: "reject", note: "over budget" } },
          { action: "decide", values: { decision: "later" } },
          "done",
          { action: "back", values: { decision: "back", why: "wrong qty" } },
        ],
        root,
      );
    }
  } finally {
    await browser.close();
  }
});
