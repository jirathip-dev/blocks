import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { defaultPair } from "../../src/gen/schemes.ts";
import { css as themeCss } from "../../src/theme.ts";

const BASE = "http://blocks.test/";
const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const fixture = (name: string) => JSON.parse(read(`../../../fixtures/blocks/${name}.json`));

const PAGE_SCRIPT = `
import * as B from "./blocks.js";
window.B = B;
window.boot = (screen) => {
  const root = document.getElementById("root");
  const ctx = {
    screen: "s",
    act: async () => true,
    tap: () => {},
    open: new Set(),
    theme: B.plain,
    store: { get: () => null, put: () => {} },
    held: new Map(),
  };
  let model = screen;
  const draw = (b) => B.render(b, ctx);
  const p = B.patcher({ root, draw, grow: B.grow, model: () => model });
  window.ops = (ops) => {
    const next = B.apply(model, ops);
    if (!next) throw new Error("apply failed");
    model = next;
    p.queue(ops);
    p.flush();
  };
  root.replaceChildren(draw(screen));
};
`;

let browser: Awaited<ReturnType<typeof webkit.launch>>;
let page: Awaited<ReturnType<typeof browser.newPage>>;

before(async () => {
  browser = await webkit.launch();
  page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") {
      return r.fulfill({
        body: `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><style id=theme>${themeCss(defaultPair.light)}</style><body><div id=root style="padding:16px"></div><script type=module>${PAGE_SCRIPT}</script>`,
        contentType: "text/html",
      });
    }
    if (p === "blocks.js") return r.fulfill({ body: read("../../dist/blocks.js"), contentType: "text/javascript" });
    if (p === "blocks.css") return r.fulfill({ body: read("../../dist/blocks.css"), contentType: "text/css" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.waitForFunction(() => Boolean(Reflect.get(window, "boot")));
});

after(() => browser.close());

async function bootScreen(screen: unknown) {
  await page.evaluate((s) => {
    const fn = Reflect.get(window, "boot");
    if (typeof fn === "function") fn(s);
  }, screen);
}

test("message auto-groups 2+ consecutive done tools and expands cleanly in place while keeping failed and single tools visible", async () => {
  const screen = { type: "screen", id: "s", blocks: [fixture("message-trace")] };
  await page.setViewportSize({ width: 390, height: 844 });
  await bootScreen(screen);

  const initial = await page.evaluate(() => {
    const rails = [...document.querySelectorAll(".tr-rail")];
    const head = rails[0]?.querySelector(".tr-head");
    const list = rails[0]?.querySelector(".tr-list");
    const fail = document.querySelector('[data-id="trace-fail"]');
    const solo = document.querySelector('[data-id="trace-verify"]');
    return {
      railCount: rails.length,
      summary: head?.textContent?.replace(/\s+/g, " ").trim() ?? "",
      expanded: head?.getAttribute("aria-expanded"),
      hasList: Boolean(list),
      failVisible: Boolean(fail && fail.closest(".tr-rail") === null),
      soloVisible: Boolean(solo && solo.closest(".tr-rail") === null),
    };
  });
  strictEqual(initial.railCount, 1);
  ok(initial.summary.includes("Read, Edit, Test") && initial.summary.includes("3 tools"), initial.summary);
  strictEqual(initial.expanded, "false");
  strictEqual(initial.hasList, false);
  strictEqual(initial.failVisible, true);
  strictEqual(initial.soloVisible, true);

  await page.locator(".tr-rail .tr-head").click();
  const expanded = await page.evaluate(() => {
    const head = document.querySelector(".tr-rail .tr-head");
    const steps = [...document.querySelectorAll(".tr-rail .tr-list > .tol")].map((e) => e.getAttribute("data-id"));
    return { expanded: head?.getAttribute("aria-expanded"), steps };
  });
  strictEqual(expanded.expanded, "true");
  deepStrictEqual(expanded.steps, ["trace-read", "trace-edit", "trace-test"]);
});

test("explicit trace section streams without scroll jump and preserves user open state across patches", async () => {
  const screen = { type: "screen", id: "s", blocks: [fixture("section-trace-live")] };
  await bootScreen(screen);

  const beforeTap = await page.evaluate(() => {
    const sec = document.querySelector(".tr-sec");
    const head = sec?.querySelector(".tr-head");
    return {
      expanded: head?.getAttribute("aria-expanded") ?? null,
      margin: head ? getComputedStyle(head).margin : "",
      inner: sec ? sec.clientHeight : 0,
      head: head?.getBoundingClientRect().height ?? -1,
    };
  });
  strictEqual(beforeTap.expanded, "false");
  strictEqual(beforeTap.margin, "0px");
  strictEqual(beforeTap.inner, beforeTap.head);

  await page.locator(".tr-sec .tr-head").click();
  const opened = await page.evaluate(() => {
    const sec = document.querySelector(".tr-sec");
    return {
      expanded: sec?.querySelector(".tr-head")?.getAttribute("aria-expanded") ?? null,
      height: sec?.getBoundingClientRect().height ?? 0,
    };
  });
  strictEqual(opened.expanded, "true");

  await page.evaluate(() => {
    const fn = Reflect.get(window, "ops");
    if (typeof fn === "function") fn([{ op: "merge", id: "trace-live-thought", fields: { state: "done", duration_ms: 3000 } }]);
  });

  const afterPatch = await page.evaluate(() => {
    const sec = document.querySelector(".tr-sec");
    const head = sec?.querySelector(".tr-head");
    return {
      expanded: head?.getAttribute("aria-expanded") ?? null,
      summary: head?.textContent?.replace(/\s+/g, " ").trim() ?? "",
      height: sec?.getBoundingClientRect().height ?? 0,
    };
  });
  strictEqual(afterPatch.expanded, "true");
  ok(afterPatch.summary.includes("Thought 3s"), afterPatch.summary);
  ok(Math.abs(afterPatch.height - opened.height) <= 2, `${opened.height} -> ${afterPatch.height}`);
});

function foldedCodeScreen(foldedText: string) {
  return {
    type: "screen",
    id: "s",
    blocks: [
      fixture("message-trace"),
      {
        type: "prose",
        id: "p-fold",
        parts: [{ part: "code", lang: "rust", text: foldedText, fold: 2, highlight: [2, 4] }],
      },
    ],
  };
}

function readWrapBoxes() {
  const shortBox = document.querySelectorAll('[data-id="trace-code"] .pcode')[0];
  const longBox = document.querySelectorAll('[data-id="trace-code"] .pcode')[1];
  const failBox = document.querySelector('[data-id="trace-fail"] .tob-box');
  const foldBox = document.querySelector('[data-id="p-fold"] .pcode');
  const foldHl = [...(foldBox?.querySelectorAll(".cln.hl") ?? [])].map((el) => el.textContent);
  return {
    shortHasWrap: Boolean(shortBox?.querySelector(".wrp")),
    longHasWrap: Boolean(longBox?.querySelector(".wrp")),
    failHasWrap: Boolean(failBox?.querySelector(".wrp")),
    foldHasWrap: Boolean(foldBox?.querySelector(".wrp")),
    foldHl,
  };
}

test("overflowing Part::Code and Tool.body auto-show Wrap, keep Wrap visible when wrapped, highlight continuous folded lines, and copy exact raw text", async () => {
  const longLine = "let very_long_identifier_name_that_definitely_overflows_a_390px_mobile_viewport = compute_trace_summary(input);";
  const foldedText = `${longLine}\nline_two\nline_three\nline_four_highlighted\nline_five`;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate((s) => {
    const copied: string[] = [];
    document.body.dataset["copied"] = "[]";
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (t: string) => {
          copied.push(t);
          document.body.dataset["copied"] = JSON.stringify(copied);
        },
      },
    });
    const fn = Reflect.get(window, "boot");
    if (typeof fn === "function") fn(s);
  }, foldedCodeScreen(foldedText));

  await page.locator('[data-id="trace-fail"] .toh').click();
  await page.waitForFunction(() => document.querySelectorAll(".wrp").length >= 2);

  const wrapState = await page.evaluate(readWrapBoxes);
  strictEqual(wrapState.shortHasWrap, false);
  strictEqual(wrapState.longHasWrap, true);
  strictEqual(wrapState.failHasWrap, true);
  strictEqual(wrapState.foldHasWrap, true);
  deepStrictEqual(wrapState.foldHl, ["line_two", "line_four_highlighted"]);

  await page.locator('[data-id="p-fold"] .pcode .wrp').click();
  await page.locator('[data-id="p-fold"] .pcode .cpy').click();
  const afterWrap = await page.evaluate(() => {
    const box = document.querySelector('[data-id="p-fold"] .pcode');
    const btn = box?.querySelector(".wrp");
    return {
      wrapped: box?.classList.contains("is-wrapped") ?? false,
      stillHasWrap: Boolean(btn),
      pressed: btn?.getAttribute("aria-pressed") ?? null,
      rawCopied: document.body.dataset["copied"] ?? "[]",
    };
  });
  strictEqual(afterWrap.wrapped, true);
  strictEqual(afterWrap.stillHasWrap, true);
  strictEqual(afterWrap.pressed, "true");
  deepStrictEqual(JSON.parse(afterWrap.rawCopied), [foldedText]);
});

function measureDarkContrast() {
  const parse = (s: string): [number, number, number, number] => {
    const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    return m ? [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])] : [0, 0, 0, 0];
  };
  const blend = (fg: [number, number, number, number], bg: [number, number, number]): [number, number, number] => {
    const a = fg[3];
    return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a)];
  };
  const effectiveBg = (el: Element): [number, number, number] => {
    const stack: [number, number, number, number][] = [];
    for (let cur: Element | null = el; cur; cur = cur.parentElement) {
      const bg = parse(getComputedStyle(cur).backgroundColor);
      if (bg[3] > 0) stack.push(bg);
    }
    const black: [number, number, number] = [0, 0, 0];
    return stack.reduceRight((out, bg) => blend(bg, out), black);
  };
  const lum = ([r, g, b]: [number, number, number]) => {
    const f = (c: number) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : Math.pow((c / 255 + 0.055) / 1.055, 2.4));
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrast = (el: Element | null) => {
    if (!el) return 0;
    const bg = effectiveBg(el);
    const fg = blend(parse(getComputedStyle(el).color), bg);
    const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  };
  return {
    head: contrast(document.querySelector(".tr-sec .tr-sum")),
    step: contrast(document.querySelector('[data-id="trace-edit"] .ton')),
    highlight: contrast(document.querySelector('[data-id="trace-edit"] .cln.hl')),
  };
}

test("dark mode keeps >= 4.5:1 contrast on trace rail summary, steps, and highlighted code lines", async () => {
  await page.emulateMedia({ colorScheme: "dark" });
  const darkStyle = themeCss(defaultPair.dark);
  const screen = { type: "screen", id: "s", blocks: [fixture("section-trace")] };
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(
    ([s, css]: readonly [unknown, string]) => {
      const theme = document.getElementById("theme");
      if (theme) theme.textContent = css;
      const fn = Reflect.get(window, "boot");
      if (typeof fn === "function") fn(s);
    },
    [screen, darkStyle] as const,
  );
  await page.locator('[data-id="trace-edit"] .toh').click();
  const ratios = await page.evaluate(measureDarkContrast);
  ok(ratios.head >= 4.5, `head contrast ${ratios.head}`);
  ok(ratios.step >= 4.5, `step contrast ${ratios.step}`);
  ok(ratios.highlight >= 4.5, `highlight contrast ${ratios.highlight}`);
  await page.emulateMedia({ colorScheme: "light" });
});
