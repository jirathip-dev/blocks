import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { reactJs } from "../../shot/shot.ts";
import { check } from "../../src/core/check.ts";
import { box } from "./box.ts";
import { fixture, open } from "./webkit.ts";

const FOOTER = fixture("screen-footer");
const web = open({ width: 1440, height: 800 });

function longScreen(extra = {}) {
  const fields = Array.from({ length: 18 }, (_, i) => ({
    type: "text",
    name: `f${i}`,
    label: `Crew member ${i + 1}`,
  }));
  return {
    ...FOOTER,
    state: { dirty: true, ready: false },
    blocks: [FOOTER.blocks[0], { type: "form", id: "timesheet", fields }],
    footer: {
      title: "7 people · 77 h",
      subtitle: "Sun 20 Dec · 08:00–19:00",
      actions: [{ label: "Save draft", action: "save-draft", form: "timesheet", enabled: { get: "dirty" } }],
      primary: { label: "Submit", action: "submit", form: "timesheet", enabled: { get: "ready" } },
    },
    ...extra,
  };
}

async function mount(width, height, adapter, screen) {
  const page = web.page;
  await page.setViewportSize({ width, height });
  await page.goto("http://blocks.test/");
  await page.waitForFunction(() => Boolean(window.B));
  if (adapter === "react") await page.addScriptTag({ content: reactJs() });
  await page.evaluate(
    ([s, mode]) => {
      window.__sent = [];
      const root = document.getElementById("root");
      if (mode === "react") {
        window.R.boot(root, s, { sent: (a) => (window.__sent.push(a), true), dropped: () => {}, file: () => {} });
        return;
      }
      const store = { get: (k) => localStorage.getItem(k), put: (k, v) => (v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v)) };
      const ctx = { screen: s.id, act: async (a) => (window.__sent.push(a), true), tap: (t) => window.__sent.push({ tap: t }), open: new Set(), theme: window.B.plain, store, held: new Map() };
      root.replaceChildren(window.B.render(s, ctx));
      window.B.behave(root, () => s)();
    },
    [screen, adapter],
  );
  return page;
}

test("core check rejects a footer with zero or more than three buttons", () => {
  const base = { type: "screen", id: "s", title: "S", blocks: [] };
  deepStrictEqual(
    check({ ...base, footer: { title: "7 people" } }),
    [{ fault: "shape", kind: "screen", why: "a footer with no buttons" }],
  );
  deepStrictEqual(
    check({
      ...base,
      footer: {
        title: "7 people",
        actions: [
          { label: "A", action: "a" },
          { label: "B", action: "b" },
          { label: "C", action: "c" },
        ],
        primary: { label: "D", action: "d" },
      },
    }),
    [{ fault: "shape", kind: "screen", why: "a footer with more than three buttons" }],
  );
  deepStrictEqual(check(FOOTER), []);
});

for (const adapter of ["html", "react"]) {
  test(`${adapter}: at 1440 the footer stays sticky inside the main column, sends form values, respects enabled, and never covers the last field`, async () => {
    const page = await mount(1440, 800, adapter, longScreen());
    const footTop = await box(page, ".scr-foot");
    const navTop = await box(page, ".sd .sdp");
    const formTop = await box(page, ".form");
    ok(footTop.bottom <= 801 && footTop.top >= 680, `sticky at bottom on load: ${JSON.stringify(footTop)}`);
    ok(footTop.left >= navTop.right - 1, `stays clear of side rail: ${JSON.stringify({ footTop, navTop })}`);
    ok(Math.abs(footTop.width - formTop.width) <= 2, `matches main column width: ${JSON.stringify({ footTop, formTop })}`);
    strictEqual(await page.locator('.scr-foot button[data-action="submit"]').isDisabled(), true);
    strictEqual(await page.locator('.scr-foot button[data-action="submit"]').evaluate((e) => e.classList.contains("primary")), true);

    await page.fill('input[name="f0"]', "North pier");
    await page.evaluate(() => window.scrollTo(0, 350));
    const footMid = await box(page, ".scr-foot");
    ok(footMid.bottom <= 801 && footMid.top >= 680, `stays sticky mid-scroll: ${JSON.stringify(footMid)}`);

    await page.locator('.scr-foot button[data-action="save-draft"]').click();
    const sent = await page.evaluate(() => window.__sent);
    strictEqual(sent.length, 1);
    strictEqual(sent[0]?.action, "save-draft");
    strictEqual(sent[0]?.values?.f0, "North pier");

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const lastField = await box(page, ".fd:last-of-type");
    const footEnd = await box(page, ".scr-foot");
    ok(lastField.bottom <= footEnd.top + 1, `last field never covered: ${JSON.stringify({ lastField, footEnd })}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    strictEqual(overflow, false);
  });

  test(`${adapter}: at 390 the footer sits above the phone bar nav at every scroll position and never covers the last field`, async () => {
    const page = await mount(390, 844, adapter, longScreen());
    for (const pos of [0, 400, 99999]) {
      await page.evaluate((y) => window.scrollTo(0, y), pos);
      const foot = await box(page, ".scr-foot");
      const nav = await box(page, ".sdtb");
      ok(foot.bottom <= nav.top - 2, `above phone nav at scroll=${pos}: ${JSON.stringify({ foot, nav })}`);
      ok(foot.top >= 0 && foot.bottom <= 844, `visible in viewport at scroll=${pos}: ${JSON.stringify(foot)}`);
    }
    const lastField = await box(page, ".fd:last-of-type");
    const footEnd = await box(page, ".scr-foot");
    ok(lastField.bottom <= footEnd.top + 1, `last field never covered on phone: ${JSON.stringify({ lastField, footEnd })}`);
    const hits = await page.$$eval(".scr-foot button", (bs) => bs.map((b) => Math.round(b.getBoundingClientRect().height)));
    ok(hits.every((h) => h >= 44), `buttons meet 44px tap target: ${JSON.stringify(hits)}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    strictEqual(overflow, false);
  });

  test(`${adapter}: on a split screen at 1440 the footer stays inside the main column and clear of the aside`, async () => {
    const split = {
      type: "screen",
      id: "split-foot",
      title: "Review",
      blocks: [
        { type: "section", id: "side", title: "Side", side: true, blocks: [{ type: "text", id: "st", markdown: "Details" }] },
        { type: "text", id: "main", markdown: "Body" },
      ],
      footer: {
        title: "3 items",
        primary: { label: "Approve", action: "approve" },
      },
    };
    const page = await mount(1440, 800, adapter, split);
    const foot = await box(page, ".scr-foot");
    const side = await box(page, ".scr-side");
    const main = await box(page, ".scr-main");
    ok(foot.left >= main.left - 1 && foot.right <= main.right + 1, `inside scr-main: ${JSON.stringify({ foot, main })}`);
    ok(foot.right <= side.left + 1 || foot.left >= side.right - 1, `clear of aside: ${JSON.stringify({ foot, side })}`);
  });
}
