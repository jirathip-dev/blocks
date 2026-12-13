import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { css as look } from "../../src/core/look.ts";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css } from "../../src/theme.ts";
import { fixture, open } from "./webkit.ts";

const phone = open({ width: 390, height: 700 });
const desk = open({ width: 1440, height: 900 });
const pull = open({ width: 390, height: 700 });
const calm = open({ width: 390, height: 700 });

const mount = (page, block) =>
  page.evaluate((block) => {
    const B = window.B;
    window.posts = [];
    const ctx = { screen: "s", act: async (a) => (window.posts.push({ action: a.action, values: a.values ?? null }), true), tap: () => {}, open: new Set(), theme: B.plain, store: { get: () => null, put: () => {} } };
    const root = document.getElementById("root");
    root.style.cssText = "display:flex;flex-direction:column;height:600px";
    const s = B.render(block, ctx);
    s.style.cssText = "display:flex;flex-direction:column;flex:1;min-height:0";
    root.replaceChildren(s);
    s.querySelectorAll(".msg").forEach((m) => (m.style.minHeight = "200px"));
  }, block);

const pill = (page) =>
  page.evaluate(() => {
    const title = document.querySelector(".tabh.float > .b-screen__title");
    title.style.transition = "none";
    const t = getComputedStyle(title);
    const face = document.querySelector(".tabh.float > .shf").getBoundingClientRect();
    return { opacity: Number(t.opacity), transform: t.transform, face: face.width > 0 && face.top >= 0, named: document.querySelector(".b-screen__title").textContent };
  });

const faked = async (page) => {
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.reload();
  await page.waitForFunction(() => window.B);
  await page.clock.pauseAt(new Date("2026-01-01T01:00:00Z"));
};

const scroll = (page, y) => page.evaluate((y) => (document.querySelector(".scr > .msgs").scrollTop = y), y);

test("at 390 the floating header's Back and Call are 44 px targets over the transcript that post back and call", async () => {
  const { page } = phone;
  await mount(page, fixture("screen-chat"));
  const r = await page.evaluate(() => {
    const box = (s) => document.querySelector(s).getBoundingClientRect();
    const [back, call, msgs] = [box(".tabh.float > .b-back"), box(".sha > .b-screen__actions"), box(".scr > .msgs")];
    return { back: [back.width, back.height], call: [call.width, call.height], over: back.top < msgs.top + 44 && getComputedStyle(document.querySelector(".tabh.float")).backgroundColor };
  });
  ok(r.back.every((n) => n >= 44) && r.call.every((n) => n >= 44), JSON.stringify(r));
  strictEqual(r.over, "rgba(0, 0, 0, 0)");
  await page.click(".tabh.float > .b-back");
  await page.click(".sha > .b-screen__actions");
  deepStrictEqual(await page.evaluate(() => window.posts.map((p) => p.action)), ["back", "call"]);
});

test("scrolling hides the title pill with a slide while the avatar stays pinned, and it returns 240 ms after scrolling stops", async () => {
  const { page } = phone;
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await faked(page);
  await mount(page, fixture("screen-chat"));
  deepStrictEqual((await pill(page)).opacity, 1);
  await scroll(page, 300);
  await page.clock.runFor(1000 / 60);
  await page.waitForFunction(() => document.querySelector(".scr").classList.contains("moving"));
  const hid = await pill(page);
  ok(hid.opacity === 0 && hid.face && hid.transform !== "none" && hid.named === "Pip", JSON.stringify(hid));
  await page.evaluate(() => document.querySelector(".scr > .msgs").dispatchEvent(new Event("scroll")));
  await page.clock.runFor(239);
  ok(await page.evaluate(() => document.querySelector(".scr").classList.contains("moving")));
  await page.clock.runFor(2);
  ok(!(await page.evaluate(() => document.querySelector(".scr").classList.contains("moving"))));
});

test("in an unbounded host the floating screen fills the viewport and its transcript scrolls under the top fade, not the page", async () => {
  const { page } = phone;
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await faked(page);
  await mount(page, fixture("screen-chat"));
  await page.evaluate(() => {
    document.getElementById("root").style.cssText = "";
    document.querySelector(".scr").style.cssText = "";
  });
  await scroll(page, 300);
  await page.evaluate(() => scrollTo(0, 300));
  await page.clock.runFor(1000 / 60);
  await page.waitForFunction(() => document.querySelector(".scr").classList.contains("moving"));
  const r = await page.evaluate(() => {
    const m = document.querySelector(".scr > .msgs");
    const top = (s) => document.querySelector(s).getBoundingClientRect().top;
    return { page: scrollY, msgs: m.scrollTop, fits: document.querySelector(".scr").getBoundingClientRect().height === innerHeight, mask: getComputedStyle(m).webkitMaskImage, back: top(".tabh.float > .b-back"), msgsTop: m.getBoundingClientRect().top };
  });
  ok(r.page < 44 && r.msgs >= 300 && r.fits && r.mask.startsWith("linear-gradient") && r.back < r.msgsTop + 44, JSON.stringify(r));
  strictEqual((await pill(page)).opacity, 0);
});

test("a floating action with an icon draws a round icon button named by its label, not the label text", async () => {
  const { page } = phone;
  await mount(page, fixture("screen-chat"));
  const call = await page.evaluate(() => {
    const b = document.querySelector(".sha > .b-screen__actions");
    return { svg: b.querySelectorAll("svg").length, text: b.textContent, name: b.getAttribute("aria-label") };
  });
  deepStrictEqual(call, { svg: 1, text: "", name: "Call" });
});

test("under reduced motion the title pill only dissolves: opacity 0 with no slide or scale", async () => {
  const { page } = phone;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mount(page, fixture("screen-chat"));
  await scroll(page, 300);
  await page.waitForFunction(() => document.querySelector(".scr").classList.contains("moving"));
  deepStrictEqual(await pill(page), { opacity: 0, transform: "none", face: true, named: "Pip" });
});

test("under reduced motion the title pill still fades its opacity over time rather than snapping, and moves nothing else", async () => {
  const { page } = calm;
  const clean = JSON.parse(readFileSync(new URL("../../../site/looks.json", import.meta.url), "utf8")).clean;
  await page.addStyleTag({ content: look(clean.schemes, { ...clean.style, surface: "glass" }) });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mount(page, fixture("screen-chat"));
  const r = await page.evaluate(async () => {
    const m = document.querySelector(".scr > .msgs");
    const fired = new Promise((r) => document.addEventListener("scroll", r, { capture: true, once: true }));
    m.scrollTop = 300;
    await fired;
    const title = document.querySelector(".tabh.float > .b-screen__title");
    const runs = title.getAnimations();
    runs.forEach((a) => (a.pause(), (a.currentTime = a.effect.getComputedTiming().duration / 2)));
    const t = getComputedStyle(title);
    return { moving: document.querySelector(".scr").classList.contains("moving"), props: runs.map((a) => a.transitionProperty), mid: Number(t.opacity), transform: t.transform };
  });
  ok(r.moving && r.mid > 0 && r.mid < 1, JSON.stringify(r));
  deepStrictEqual([r.props, r.transform], [["opacity"], "none"]);
});

test("the group chat pins three overlapping avatars over its title pill", async () => {
  const { page } = phone;
  await mount(page, fixture("screen-crew"));
  const r = await page.evaluate(() => [...document.querySelectorAll(".shf.grp > .mav")].map((m) => [m.textContent, Math.round(m.getBoundingClientRect().left)]));
  deepStrictEqual(r.map((x) => x[0]), ["A", "B", "C"]);
  ok(r[1][1] - r[0][1] < 32 && r[2][1] - r[1][1] < 32, JSON.stringify(r));
});

const shown = (page) => page.evaluate(() => getComputedStyle(document.querySelector(".sfind")).display !== "none");

test("on a phone the search is hidden at rest, a pull-down at the top reveals it, and typing posts find with q after 250 ms", async () => {
  const { page } = pull;
  await faked(page);
  await mount(page, fixture("screen-inbox"));
  strictEqual(await shown(page), false);
  strictEqual(await page.evaluate(() => getComputedStyle(document.querySelector(".sfo")).display), "none");
  await page.mouse.move(195, 300);
  await page.mouse.wheel(0, -40);
  await page.waitForFunction(() => document.querySelector(".sfind").hasAttribute("data-open"));
  ok(await shown(page));
  const at = await page.evaluate(() => [document.querySelector(".sfind").getBoundingClientRect().bottom <= document.querySelector(".tabh").getBoundingClientRect().top + 1]);
  deepStrictEqual(at, [true]);
  await page.fill(".sfind input", "ship");
  await page.clock.runFor(249);
  deepStrictEqual(await page.evaluate(() => window.posts), []);
  await page.clock.runFor(2);
  deepStrictEqual(await page.evaluate(() => window.posts), [{ action: "find", values: { q: "ship" } }]);
  await page.click(".sfind .sfc");
  strictEqual(await shown(page), false);
});

test("on a wide screen ⌘F opens and focuses the search in its top slot, and the round search button does too", async () => {
  const { page } = desk;
  await mount(page, fixture("screen-inbox"));
  ok(await page.evaluate(() => getComputedStyle(document.querySelector(".sfo")).display !== "none"));
  await page.keyboard.press("Meta+f");
  await page.waitForFunction(() => document.activeElement?.matches(".sfind input"));
  await page.keyboard.press("Escape");
  strictEqual(await shown(page), false);
  await page.click(".sfo");
  await page.waitForFunction(() => document.activeElement?.matches(".sfind input"));
});

test("a search with a value draws Chats over Messages in place of the chat list, and one line when nothing matches", async () => {
  const { page } = phone;
  await mount(page, fixture("screen-inbox-found"));
  const r = await page.evaluate(() => ({ open: document.querySelector(".sfind").hasAttribute("data-open"), heads: [...document.querySelectorAll(".scr > .sec")].map((s) => s.dataset.id), list: !!document.querySelector('[data-id="inbox-found-list"]') }));
  deepStrictEqual(r, { open: true, heads: ["hit-chats", "hit-messages"], list: false });
  await mount(page, fixture("screen-inbox-none"));
  strictEqual(await page.evaluate(() => document.querySelector(".scr > .sfn").textContent), "No chats or messages match “zebra”.");
});

test("with pill corners the floating Back, Call and search button are circles and the search is one pill: a magnifier and a borderless input that fills it", async () => {
  for (const { page } of [phone, desk]) {
    await page.addStyleTag({ content: css(defaultPair, { corners: "nested" }) });
    await mount(page, fixture("screen-chat"));
    const round = (s) =>
      page.evaluate((s) => {
        const e = document.querySelector(s);
        const r = e.getBoundingClientRect();
        return Math.round(r.width) === Math.round(r.height) && parseFloat(getComputedStyle(e).borderTopLeftRadius) >= r.height / 2;
      }, s);
    deepStrictEqual([await round(".tabh.float > .b-back"), await round(".sha > .b-screen__actions")], [true, true]);
    await mount(page, fixture("screen-inbox"));
    await page.evaluate(() => document.querySelector(".sfind").toggleAttribute("data-open", true));
    const f = await page.evaluate(() => {
      const [sb, i, ic] = [".sfind > .sb", ".sfind > .sb > input", ".sfind > .sb > svg"].map((s) => document.querySelector(s));
      const [b, r, c] = [sb, i, ic].map((e) => e?.getBoundingClientRect());
      return { icon: !!c && c.width > 0 && c.width <= 24 && c.right <= r.left, border: getComputedStyle(i).borderTopWidth, fills: b.right - r.right <= 24, pill: parseFloat(getComputedStyle(sb).borderTopLeftRadius) >= b.height / 2 };
    });
    deepStrictEqual(f, { icon: true, border: "0px", fills: true, pill: true });
  }
  strictEqual(await desk.page.evaluate(() => { const e = document.querySelector(".sfo"); return parseFloat(getComputedStyle(e).borderTopLeftRadius) >= e.getBoundingClientRect().height / 2; }), true);
});

test("in clean glass the floating header has no bar, its title pill stays compact and the call glyph sits small inside its round button, at 390 and 1440", async () => {
  const clean = JSON.parse(readFileSync(new URL("../../../site/looks.json", import.meta.url), "utf8")).clean;
  for (const { page } of [phone, desk]) {
    await page.addStyleTag({ content: look(clean.schemes, { ...clean.style, surface: "glass" }) });
    await mount(page, fixture("screen-chat"));
    const r = await page.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      const [title, call, glyph] = [box(".tabh.float > .b-screen__title"), box(".sha > .b-screen__actions"), box(".sha > .b-screen__actions > svg")];
      return { bar: getComputedStyle(document.querySelector(".tabh.float")).backgroundColor, pill: title.height <= 32, glyph: glyph.width <= 24 && glyph.width < call.width / 2, centred: Math.abs(glyph.left + glyph.width / 2 - (call.left + call.width / 2)) <= 1, h: title.height, g: glyph.width };
    });
    deepStrictEqual({ bar: r.bar, pill: r.pill, glyph: r.glyph, centred: r.centred }, { bar: "rgba(0, 0, 0, 0)", pill: true, glyph: true, centred: true }, JSON.stringify(r));
  }
});

test("in clean glass the floating Back is a chevron icon and the pinned avatars are the approved sizes, 16 px from the top, at 390 and 1440", async () => {
  const clean = JSON.parse(readFileSync(new URL("../../../site/looks.json", import.meta.url), "utf8")).clean;
  for (const [{ page }, single] of [[phone, 40], [desk, 36]]) {
    await page.addStyleTag({ content: look(clean.schemes, { ...clean.style, surface: "glass" }) });
    await mount(page, fixture("screen-chat"));
    const back = await page.evaluate(() => {
      const b = document.querySelector(".tabh.float > .b-back");
      return { text: b.textContent, icon: b.querySelector("svg.b-ic > polyline")?.getAttribute("points"), name: b.getAttribute("aria-label") };
    });
    deepStrictEqual(back, { text: "", icon: "10.25,2.75 5,8 10.25,13.25", name: "Chats" });
    const faces = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top - document.querySelector(".scr").getBoundingClientRect().top), Math.round(r.width), Math.round(r.height)]; }), sel);
    const [one] = await faces(".tabh.float > .shf > *");
    deepStrictEqual(one.slice(1), [16, single, single]);
    await mount(page, fixture("screen-crew"));
    const grp = await faces(".tabh.float > .shf > *");
    deepStrictEqual(grp.map(([, t, w, h]) => [t, w, h]), [[16, 32, 32], [16, 32, 32], [16, 32, 32]]);
    deepStrictEqual([grp[1][0] - grp[0][0], grp[2][0] - grp[1][0]], [22, 22]);
  }
});

test("in clean glass Back, Call and the top search pill share glass material, Back chevron is 16px, and reduced transparency keeps .tabh.float transparent", async () => {
  const clean = JSON.parse(readFileSync(new URL("../../../site/looks.json", import.meta.url), "utf8")).clean;
  for (const { page } of [phone, desk]) {
    await page.addStyleTag({ content: look(clean.schemes, { ...clean.style, surface: "glass" }) });
    await page.emulateMedia({ reducedTransparency: "no-preference" });
    await mount(page, fixture("screen-chat"));
    const chat = await page.evaluate(() => {
      const s = (sel) => getComputedStyle(document.querySelector(sel));
      const box = (sel) => document.querySelector(sel).getBoundingClientRect();
      const [back, call, backSvg, callSvg] = [s(".tabh.float > .b-back"), s(".sha > .b-screen__actions"), box(".tabh.float > .b-back > svg"), box(".sha > .b-screen__actions > svg")];
      return {
        pad: back.paddingLeft,
        backSvg: [Math.round(backSvg.width), Math.round(backSvg.height)],
        callSvg: [Math.round(callSvg.width), Math.round(callSvg.height)],
        sameBg: call.backgroundColor === back.backgroundColor,
        callBlur: call.webkitBackdropFilter || call.backdropFilter,
        callShadow: call.boxShadow,
      };
    });
    deepStrictEqual([chat.pad, chat.backSvg, chat.callSvg, chat.sameBg], ["0px", [16, 16], [16, 16], true], JSON.stringify(chat));
    ok(chat.callBlur.includes("blur(20px)") && chat.callShadow !== "none", JSON.stringify(chat));
    await mount(page, fixture("screen-inbox"));
    await page.evaluate(() => document.querySelector(".sfind").toggleAttribute("data-open", true));
    const sb = await page.evaluate(() => {
      const s = getComputedStyle(document.querySelector(".sfind > .sb"));
      return { blur: s.webkitBackdropFilter || s.backdropFilter, shadow: s.boxShadow };
    });
    ok(sb.blur.includes("blur(20px)") && sb.shadow !== "none", JSON.stringify(sb));
    await page.emulateMedia({ reducedTransparency: "reduce" });
    await mount(page, fixture("screen-chat"));
    strictEqual(await page.evaluate(() => getComputedStyle(document.querySelector(".tabh.float")).backgroundColor), "rgba(0, 0, 0, 0)");
    await page.emulateMedia({ reducedTransparency: "no-preference" });
  }
});

test("a floating-header screen without focus: true still fills its host and scrolls under the top fade mask", async () => {
  const noFocus = { ...fixture("screen-chat"), focus: false };
  for (const { page } of [phone, desk]) {
    await mount(page, noFocus);
    await page.evaluate(() => {
      document.getElementById("root").style.cssText = "";
      document.querySelector(".scr").style.cssText = "";
    });
    const r = await page.evaluate(() => {
      const m = document.querySelector(".scr > .msgs");
      return { hasMsgs: !!m, fits: Math.round(document.querySelector(".scr").getBoundingClientRect().height) === innerHeight, mask: m ? getComputedStyle(m).webkitMaskImage : "NONE" };
    });
    ok(r.hasMsgs && r.fits && r.mask.startsWith("linear-gradient"), JSON.stringify(r));
  }
});

test("message search hits render the sender avatar and mark the matched substring", async () => {
  const { page } = phone;
  await mount(page, fixture("screen-inbox-found"));
  const hit = await page.evaluate(() => {
    const row = document.querySelector('[data-id="hit-m19"]');
    return { avatar: row.querySelector(".b-avatar")?.textContent, mark: row.querySelector(".b-row__subtitle.hit b")?.textContent };
  });
  deepStrictEqual(hit, { avatar: "P", mark: "Ship" });
});

test("static site wraps floating-header transcripts in .msgs with top fade and opens wide search via :target without JS", async () => {
  const clean = JSON.parse(readFileSync(new URL("../../../site/looks.json", import.meta.url), "utf8")).clean;
  const chatHtml = readFileSync(new URL("../../../fixtures/html/screen-chat.html", import.meta.url), "utf8");
  const inboxHtml = readFileSync(new URL("../../../fixtures/html/screen-inbox.html", import.meta.url), "utf8");
  for (const { page } of [phone, desk]) {
    await page.addStyleTag({ content: look(clean.schemes, { ...clean.style, surface: "glass" }) });
    await page.evaluate((html) => {
      const root = document.getElementById("root");
      root.style.cssText = "";
      root.replaceChildren(...new DOMParser().parseFromString(html, "text/html").body.childNodes);
      root.querySelectorAll(".msg").forEach((m) => (m.style.minHeight = "200px"));
    }, chatHtml);
    const r = await page.evaluate(() => {
      const m = document.querySelector(".scr > .msgs");
      return { hasMsgs: !!m, fits: Math.round(document.querySelector(".scr").getBoundingClientRect().height) === innerHeight, mask: m ? getComputedStyle(m).webkitMaskImage : "NONE", bar: getComputedStyle(document.querySelector(".tabh.float")).backgroundColor };
    });
    ok(r.hasMsgs && r.fits && r.mask.startsWith("linear-gradient") && r.bar === "rgba(0, 0, 0, 0)", JSON.stringify(r));
  }
  await desk.page.evaluate((html) => {
    const root = document.getElementById("root");
    root.style.cssText = "";
    root.replaceChildren(...new DOMParser().parseFromString(html, "text/html").body.childNodes);
  }, inboxHtml);
  strictEqual(await shown(desk.page), false);
  await desk.page.click("a.sfo");
  strictEqual(await shown(desk.page), true);
  await desk.page.evaluate(() => (location.hash = ""));
});

test("React matches HTML on inbox search fixtures, syncs search.value updates, wraps floating screens without focus, and dismisses empty search on scroll", async () => {
  const { buildSync } = await import("esbuild");
  const { fileURLToPath } = await import("node:url");
  const { webkit } = await import("playwright");
  const reactJs = buildSync({ entryPoints: [fileURLToPath(new URL("../../shot/react.ts", import.meta.url))], bundle: true, format: "esm", write: false, define: { "process.env.NODE_ENV": '"production"' } }).outputFiles[0].text;
  const browser = await webkit.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 700 } });
    const BASE = "http://react-nav.test/";
    const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
    const html = `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><body><div id=root></div><script type=module>import * as B from "./blocks.js"; import * as R from "./react.js"; window.B = B; window.R = R;</script>`;
    await page.route("**/*", (r) => {
      const p = r.request().url().slice(BASE.length);
      if (p === "") return r.fulfill({ body: html, contentType: "text/html" });
      if (p === "react.js") return r.fulfill({ body: reactJs, contentType: "text/javascript" });
      if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: read(`../../dist/${p}`), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
      return r.fulfill({ status: 404 });
    });
    await page.goto(BASE);
    await page.waitForFunction(() => window.B && window.R);
    const out = await page.evaluate(([inbox, found, none, chat]) => {
      const root = document.getElementById("root");
      const app = window.R.boot(root, inbox, { sent: () => true, dropped: () => {} });
      const iconInInbox = !!root.querySelector(".sfind > .sb > svg.b-ic");
      app.set(found);
      const openOnFound = root.querySelector(".sfind").hasAttribute("data-open") && root.querySelector(".sfind input").value === "ship";
      app.set(none);
      const openOnNone = root.querySelector(".sfind").hasAttribute("data-open") && root.querySelector(".sfind input").value === "zebra";
      app.set(inbox);
      const closedOnReset = !root.querySelector(".sfind").hasAttribute("data-open") && root.querySelector(".sfind input").value === "";
      app.set({ ...chat, focus: false });
      const noFocusMsgs = !!root.querySelector(".scr.float > .msgs");
      app.set(inbox);
      root.querySelector(".scr").style.minHeight = "2000px";
      return { iconInInbox, openOnFound, openOnNone, closedOnReset, noFocusMsgs };
    }, [fixture("screen-inbox"), fixture("screen-inbox-found"), fixture("screen-inbox-none"), fixture("screen-chat")]);
    deepStrictEqual(out, { iconInInbox: true, openOnFound: true, openOnNone: true, closedOnReset: true, noFocusMsgs: true });
    await page.mouse.move(195, 100);
    await page.mouse.wheel(0, -40);
    await page.waitForFunction(() => document.querySelector(".sfind").hasAttribute("data-open"));
    await page.evaluate(() => (window.scrollTo(0, 200), document.dispatchEvent(new Event("scroll"))));
    await page.waitForFunction(() => !document.querySelector(".sfind").hasAttribute("data-open"));
  } finally {
    await browser.close();
  }
});
