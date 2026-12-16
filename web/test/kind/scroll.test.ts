import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { bottomGap, FADE_EPS, fadeEdge, FOLLOW_NEAR, followStep, screenFollows } from "../../src/core/tree.ts";
import { open, openReact } from "./webkit.ts";

const phone = open({ width: 390, height: 700 });
const calm = open({ width: 390, height: 700 });

const readJson = (rel: string) => JSON.parse(readFileSync(new URL(rel, import.meta.url), "utf8"));

const mount = (page, block, opts = {}) =>
  page.evaluate(
    ([block, opts]) => {
      const B = window.B;
      window.posts = [];
      const ctx = {
        screen: "s",
        act: async (a) => (window.posts.push({ action: a.action, values: a.values ?? null }), true),
        tap: () => {},
        open: new Set(),
        theme: B.plain,
        store: { get: () => null, put: () => {} },
      };
      const root = document.getElementById("root");
      document.documentElement.dir = opts.dir ?? "ltr";
      root.style.cssText = opts.height ? `display:flex;flex-direction:column;height:${opts.height}px` : "";
      const s = B.render(block, ctx);
      if (opts.height) s.style.cssText = "display:flex;flex-direction:column;flex:1;min-height:0";
      root.replaceChildren(s);
      if (opts.msgHeight) s.querySelectorAll(".msg").forEach((m) => (m.style.minHeight = `${opts.msgHeight}px`));
    },
    [block, opts],
  );

test("scroll core helpers enforce 2 px fade epsilon, 48 px follow threshold, and auto-follow rules", () => {
  strictEqual(FADE_EPS, 2);
  strictEqual(FOLLOW_NEAR, 48);
  strictEqual(fadeEdge(0, 200, 200), "none");
  strictEqual(fadeEdge(0, 200, 202), "none");
  strictEqual(fadeEdge(0, 200, 320), "end");
  strictEqual(fadeEdge(40, 200, 320), "both");
  strictEqual(fadeEdge(-40, 200, 320), "both");
  strictEqual(fadeEdge(119, 200, 320), "start");
  strictEqual(fadeEdge(-120, 200, 320), "start");
  strictEqual(bottomGap(100, 200, 500), 200);
  deepStrictEqual(followStep({ following: true, unread: false }, "scroll", 60), { following: false, unread: false });
  deepStrictEqual(followStep({ following: false, unread: false }, "arrive"), { following: false, unread: true });
  deepStrictEqual(followStep({ following: false, unread: true }, "scroll", 32), { following: true, unread: false });
  deepStrictEqual(followStep({ following: false, unread: true }, "jump"), { following: true, unread: false });
  strictEqual(screenFollows({ type: "screen", id: "a", blocks: [] }), false);
  strictEqual(screenFollows({ type: "screen", id: "a", follow: true, blocks: [] }), true);
  strictEqual(screenFollows({ type: "screen", id: "a", focus: true, blocks: [] }), true);
  strictEqual(screenFollows({ type: "screen", id: "a", focus: true, follow: false, blocks: [] }), false);
  strictEqual(screenFollows({ type: "screen", id: "a", blocks: [{ type: "text", streaming: true, parts: [{ part: "para", spans: [{ text: "hi" }] }] }] }), true);
  for (const frame of ["window", "phone"] as const) {
    const msg = { type: "message", id: "m", role: "agent", name: "Pip", blocks: [{ type: "text", id: "mt", markdown: "hi" }] } as const;
    const device = { type: "section", id: "d", header: "cooee", frame, blocks: [msg] } as const;
    strictEqual(screenFollows({ type: "screen", id: "a", blocks: [{ type: "section", id: "c", columns: true, blocks: [device] }] }), false, frame);
  }
});

async function checkRtlStrips(page, strips) {
  await mount(page, strips, { dir: "rtl" });
  await page.waitForFunction(() => document.querySelector(".chips.across")?.getAttribute("data-fade-x") === "end");
  const rtl = await page.evaluate(() => {
    const c = document.querySelector(".chips.across");
    const dirVar = getComputedStyle(c).getPropertyValue("--fade-dir").trim();
    const startEdge = c.dataset["fadeX"];
    c.scrollLeft = -(c.scrollWidth - c.clientWidth);
    c.dispatchEvent(new Event("scroll"));
    return { dirVar, startEdge, endEdge: c.dataset["fadeX"] };
  });
  strictEqual(rtl.dirVar, "to left");
  strictEqual(rtl.startEdge, "end");
  strictEqual(rtl.endEdge, "start");
  await page.evaluate(() => (document.documentElement.dir = "ltr"));
}

test("horizontal strips (list.across, choice.across, RTL) draw alpha fades only on edges with hidden content", async () => {
  const { page } = phone;
  const strips = readJson("../../../fixtures/screens/sample-dashboard/scroll-strips.json");
  await mount(page, strips);
  await page.waitForFunction(() => document.querySelector(".list.across")?.getAttribute("data-fade-x") === "end");
  const initial = await page.evaluate(() => {
    const list = document.querySelector(".list.across");
    const chips = document.querySelector(".chips.across");
    return {
      listFade: list.dataset["fadeX"],
      listMask: getComputedStyle(list).webkitMaskImage,
      chipsFade: chips.dataset["fadeX"],
      chipsMask: getComputedStyle(chips).webkitMaskImage,
    };
  });
  strictEqual(initial.listFade, "end");
  ok(initial.listMask.startsWith("linear-gradient"), initial.listMask);
  strictEqual(initial.chipsFade, "end");
  ok(initial.chipsMask.startsWith("linear-gradient"), initial.chipsMask);

  await page.evaluate(() => {
    const list = document.querySelector(".list.across");
    list.scrollLeft = 100;
    list.dispatchEvent(new Event("scroll"));
  });
  strictEqual(await page.evaluate(() => document.querySelector(".list.across").dataset["fadeX"]), "both");

  await page.evaluate(() => {
    const list = document.querySelector(".list.across");
    list.scrollLeft = list.scrollWidth;
    list.dispatchEvent(new Event("scroll"));
  });
  strictEqual(await page.evaluate(() => document.querySelector(".list.across").dataset["fadeX"]), "start");

  await mount(page, {
    type: "screen",
    id: "fit",
    blocks: [{ type: "choice", id: "c-fit", name: "k", across: true, options: [{ value: "a", label: "One" }, { value: "b", label: "Two" }] }],
  });
  await page.waitForFunction(() => document.querySelector(".chips.across")?.getAttribute("data-fade-x") === "none");
  strictEqual(await page.evaluate(() => getComputedStyle(document.querySelector(".chips.across")).webkitMaskImage), "none");
  await checkRtlStrips(page, strips);
});

test("wide pinned table draws card inner-seam fades outside pinned columns and clears at edges", async () => {
  const { page } = phone;
  const strips = readJson("../../../fixtures/screens/sample-dashboard/scroll-strips.json");
  await mount(page, strips);
  await page.waitForFunction(() => document.querySelector(".tb-frame")?.getAttribute("data-fade-x") === "end");
  const atStart = await page.evaluate(() => {
    const frame = document.querySelector(".tb-frame");
    const s = frame.querySelector(".tb-fade.s");
    const e = frame.querySelector(".tb-fade.e");
    s.style.transition = e.style.transition = "none";
    return {
      fadeX: frame.dataset["fadeX"],
      pinS: Number.parseFloat(frame.style.getPropertyValue("--tb-pin-s")),
      pinE: Number.parseFloat(frame.style.getPropertyValue("--tb-pin-e")),
      opS: Number(getComputedStyle(s).opacity),
      opE: Number(getComputedStyle(e).opacity),
    };
  });
  strictEqual(atStart.fadeX, "end");
  ok(atStart.pinS > 0 && atStart.pinE > 0, JSON.stringify(atStart));
  strictEqual(atStart.opS, 0);
  strictEqual(atStart.opE, 1);

  await page.evaluate(() => {
    const tbw = document.querySelector(".tbw");
    tbw.scrollLeft = 120;
    tbw.dispatchEvent(new Event("scroll"));
  });
  strictEqual(await page.evaluate(() => document.querySelector(".tb-frame").dataset["fadeX"]), "both");

  await page.evaluate(() => {
    const tbw = document.querySelector(".tbw");
    tbw.scrollLeft = tbw.scrollWidth;
    tbw.dispatchEvent(new Event("scroll"));
  });
  strictEqual(await page.evaluate(() => document.querySelector(".tb-frame").dataset["fadeX"]), "start");
});

async function checkPausedGrowthAndUnread(page) {
  const beforeGrow = await page.evaluate(() => {
    const msgs = document.querySelector(".scr > .msgs");
    const second = msgs.children.item(2);
    return { top: second.getBoundingClientRect().top, scrollTop: msgs.scrollTop };
  });
  await page.evaluate(() => {
    const msgs = document.querySelector(".scr > .msgs");
    msgs.children.item(0).style.minHeight = "260px";
  });
  await page.waitForFunction((prev) => {
    const msgs = document.querySelector(".scr > .msgs");
    const second = msgs?.children.item(2);
    return !!msgs && !!second && msgs.scrollTop > prev.scrollTop + 50 && Math.abs(second.getBoundingClientRect().top - prev.top) <= 4;
  }, beforeGrow);
  const afterGrow = await page.evaluate(() => {
    const msgs = document.querySelector(".scr > .msgs");
    const second = msgs.children.item(2);
    return { top: second.getBoundingClientRect().top, scrollTop: msgs.scrollTop };
  });
  ok(Math.abs(afterGrow.top - beforeGrow.top) <= 4, JSON.stringify({ beforeGrow, afterGrow }));

  const pausedTop = afterGrow.scrollTop;
  await page.evaluate(() => {
    const last = document.querySelector(".scr > .msgs .msg:last-child p");
    last.textContent += " Another streamed chunk arrived while reading history.";
  });
  await page.waitForFunction(() => document.querySelector(".scr-jump")?.hasAttribute("data-unread"));
  const withUnread = await page.evaluate(() => {
    const m = document.querySelector(".scr > .msgs");
    const btn = document.querySelector(".scr-jump");
    return { scrollTop: m.scrollTop, label: btn.getAttribute("aria-label"), live: btn.getAttribute("aria-live") };
  });
  ok(Math.abs(withUnread.scrollTop - pausedTop) <= 4, JSON.stringify({ pausedTop, withUnread }));
  strictEqual(withUnread.label, "Jump to latest, new messages");
  strictEqual(withUnread.live, null);
}

test("streaming chat auto-follows, pauses cleanly without jumping on above-viewport growth, lights quiet unread dot, and jumps back", async () => {
  const { page } = calm;
  await page.emulateMedia({ reducedMotion: "reduce" });
  const chat = readJson("../../../fixtures/screens/sample-chat/stream-follow.json");
  await mount(page, chat, { height: 600, msgHeight: 160 });
  await page.waitForFunction(() => {
    const m = document.querySelector(".scr > .msgs");
    return m && m.scrollHeight - m.clientHeight - m.scrollTop <= 2 && m.dataset["fadeY"] === "start";
  });
  strictEqual(await page.evaluate(() => !!document.querySelector(".scr-jump")), false);
  strictEqual(await page.evaluate(() => document.querySelector(".scr > .msgs").dataset["fadeY"]), "start");

  await page.evaluate(() => {
    const last = document.querySelector(".scr > .msgs .msg:last-child p");
    last.textContent += " Appending streamed tokens that expand height across multiple lines of output.";
    last.style.minHeight = "260px";
  });
  await page.waitForFunction(() => {
    const m = document.querySelector(".scr > .msgs");
    return m.scrollHeight - m.clientHeight - m.scrollTop <= 2;
  });
  strictEqual(await page.evaluate(() => !!document.querySelector(".scr-jump")), false);

  await page.evaluate(() => {
    const m = document.querySelector(".scr > .msgs");
    m.scrollTop = 260;
    m.dispatchEvent(new Event("scroll"));
  });
  await page.waitForFunction(() => !!document.querySelector(".scr-jump"));
  const paused = await page.evaluate(() => {
    const btn = document.querySelector(".scr-jump");
    const msgs = document.querySelector(".scr > .msgs");
    return {
      fadeY: msgs.dataset["fadeY"],
      label: btn.getAttribute("aria-label"),
      live: btn.getAttribute("aria-live"),
      unread: btn.hasAttribute("data-unread"),
      inMsgs: msgs.contains(btn),
    };
  });
  deepStrictEqual(paused, { fadeY: "both", label: "Jump to latest", live: null, unread: false, inMsgs: false });
  await checkPausedGrowthAndUnread(page);

  await page.click(".scr-jump");
  await page.waitForFunction(() => {
    const m = document.querySelector(".scr > .msgs");
    return !document.querySelector(".scr-jump") && m.scrollHeight - m.clientHeight - m.scrollTop <= 2;
  });
  await mount(page, { ...chat, follow: false }, { height: 600, msgHeight: 160 });
  await page.waitForFunction(() => document.querySelector(".scr > .msgs")?.dataset["fadeY"] === "end");
  strictEqual(await page.evaluate(() => document.querySelector(".scr > .msgs").scrollTop), 0);
  strictEqual(await page.evaluate(() => !!document.querySelector(".scr-jump")), false);
});

test("React renderer matches DOM for scroll-edge fades, pinned table seams, and streaming Jump to latest pill", async () => {
  const { browser, page } = await openReact({ width: 390, height: 700 }, "display:flex;flex-direction:column;height:600px");
  try {
    const strips = readJson("../../../fixtures/screens/sample-dashboard/scroll-strips.json");
    const chat = readJson("../../../fixtures/screens/sample-chat/stream-follow.json");
    await page.evaluate((strips) => {
      window.app = window.R.boot(document.getElementById("root"), strips, { sent: () => true, dropped: () => {} });
    }, strips);
    await page.waitForFunction(() => document.querySelector(".tb-frame")?.getAttribute("data-fade-x") === "end");
    const stripState = await page.evaluate(() => ({
      list: document.querySelector(".list.across").dataset["fadeX"],
      chips: document.querySelector(".chips.across").dataset["fadeX"],
      table: document.querySelector(".tb-frame").dataset["fadeX"],
    }));
    deepStrictEqual(stripState, { list: "end", chips: "end", table: "end" });

    await page.evaluate((chat) => {
      window.app.set(chat);
      const scr = document.querySelector(".scr");
      scr.style.cssText = "display:flex;flex-direction:column;flex:1;min-height:0";
      scr.querySelectorAll(".msg").forEach((m) => (m.style.minHeight = "160px"));
    }, chat);
    await page.waitForFunction(() => {
      const m = document.querySelector(".scr > .msgs");
      return m && m.scrollHeight - m.clientHeight - m.scrollTop <= 2;
    });
    await page.evaluate(() => {
      const m = document.querySelector(".scr > .msgs");
      m.scrollTop = 120;
      m.dispatchEvent(new Event("scroll"));
    });
    await page.waitForFunction(() => !!document.querySelector(".scr-jump"));
    await page.click(".scr-jump");
    await page.waitForFunction(() => !document.querySelector(".scr-jump"));
  } finally {
    await browser.close();
  }
});
