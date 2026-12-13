import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { reactJs, shot } from "../../shot/shot.ts";
import { defaultPair, defaultStyle } from "../../src/gen/schemes.ts";
import { assertOwnerMessage } from "../../test/kind/message.ts";

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const json = (p) => JSON.parse(readFileSync(at(p), "utf8"));

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

test("smoke: screen.json passes --check with fixtures/ids/screen.json in both HTML and React adapters in one browser", async () => {
  const screen = json("../../../fixtures/blocks/screen.json");
  const ids = json("../../../fixtures/ids/screen.json");
  const htmlTree = json("../../../fixtures/trees/screen.json");
  const reactTree = json("../../../fixtures/trees/react/screen.json");
  const html = await shot({ screen, name: "screen", size: "390x844", expect: htmlTree, ids, check: true, adapter: "html", browser });
  const react = await shot({ screen, name: "screen", size: "390x844", expect: reactTree, ids, check: true, adapter: "react", browser });
  deepStrictEqual(html.faults, []);
  deepStrictEqual(react.faults, []);
  strictEqual(html.report.shots[0], "screen");
  strictEqual(react.report.shots[0], "screen");
});

test("a row with a tel: or sms: tap.url draws as a link in HTML and React and passes render/tree", async () => {
  const screen = {
    type: "screen",
    id: "contact",
    title: "Contact",
    blocks: [
      { type: "row", id: "phone", title: "Call", value: "+66 81 234 5678", tap: { url: "tel:+66812345678" } },
      { type: "row", id: "sms", title: "Message", value: "+66 81 234 5678", tap: { url: "sms:+66812345678" } },
    ],
  };
  for (const adapter of ["html", "react"] as const) {
    const out = await shot({ screen, name: "contact", size: "390x844", probes: true, check: true, adapter, browser });
    deepStrictEqual(out.faults, [], `${adapter}: ${out.faults.join("; ")}`);
    const roles = out.trees.contact.children.map((n) => [n.id, n.role]);
    deepStrictEqual(roles, [["phone", "link"], ["sms", "link"]], adapter);
  }
});

test("message-owner, screen-chat, row-avatar and row-initials pass --check at 390 and 1440 in HTML and React", async () => {
  for (const name of ["message-owner", "screen-chat", "row-avatar", "row-initials"]) {
    const screen = json(`../../../fixtures/blocks/${name}.json`);
    const htmlTree = json(`../../../fixtures/trees/${name}.json`);
    const reactTree = json(`../../../fixtures/trees/react/${name}.json`);
    for (const size of ["390x844", "1440x900"]) {
      const html = await shot({ screen, name, size, expect: htmlTree, check: true, adapter: "html", browser });
      const react = await shot({ screen, name, size, expect: reactTree, check: true, adapter: "react", browser });
      deepStrictEqual(html.faults, [], `${name} ${size} html: ${html.faults.join("; ")}`);
      deepStrictEqual(react.faults, [], `${name} ${size} react: ${react.faults.join("; ")}`);
    }
  }
});

test("React draws row.figure.avatar as a square img for a path and initials otherwise", async () => {
  const css = readFileSync(at("../../dist/blocks.css"), "utf8");
  const screen = {
    type: "screen",
    id: "avatars",
    blocks: [json("../../../fixtures/blocks/row-avatar.json"), json("../../../fixtures/blocks/row-initials.json")],
  };
  const p = await browser.newPage();
  await p.setContent("<base href=https://x.test/><div id=root></div>");
  await p.addStyleTag({ content: css });
  await p.addScriptTag({ content: reactJs() });
  await p.setViewportSize({ width: 390, height: 844 });
  const got = await p.evaluate(async ([screen, style]) => {
    for (const [k, v] of Object.entries(style)) document.documentElement.style.setProperty(k, v);
    const root = document.getElementById("root");
    window.R.boot(root, screen, { sent: () => true, dropped: () => {} });
    await new Promise((r) => requestAnimationFrame(r));
    const img = root.querySelector('[data-id="avatar"] .b-row__figure');
    const ini = root.querySelector('[data-id="initials"] .b-row__figure');
    const ib = img.getBoundingClientRect();
    const nb = ini.getBoundingClientRect();
    return {
      img: { tag: img.tagName, src: img.getAttribute("src"), alt: img.getAttribute("alt"), hidden: img.getAttribute("aria-hidden"), square: ib.width > 0 && Math.abs(ib.width - ib.height) < 0.5 },
      ini: { tag: ini.tagName, text: ini.textContent, hidden: ini.getAttribute("aria-hidden"), square: nb.width > 0 && Math.abs(nb.width - nb.height) < 0.5 },
    };
  }, [screen, { ...defaultPair.light.tokens, ...defaultStyle }]);
  deepStrictEqual(got, {
    img: { tag: "IMG", src: "media/sample.svg", alt: "", hidden: "true", square: true },
    ini: { tag: "SPAN", text: "JK", hidden: "true", square: true },
  });
  await p.close();
});

test("React draws an owner message as a right-aligned tinted bubble with trailing files and time at 390 and 1440", async () => {
  const css = readFileSync(at("../../dist/blocks.css"), "utf8");
  const screen = { type: "screen", id: "s", blocks: [...json("../../../fixtures/blocks/screen-chat.json").blocks, json("../../../fixtures/blocks/message-owner.json")] };
  const p = await browser.newPage();
  await p.setContent("<base href=https://x.test/><div id=root></div>");
  await p.addStyleTag({ content: css });
  await p.addScriptTag({ content: reactJs() });
  for (const size of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await p.setViewportSize(size);
    await p.evaluate(async ([screen, style]) => {
      for (const [k, v] of Object.entries(style)) document.documentElement.style.setProperty(k, v);
      document.documentElement.style.setProperty("--l", "#2563eb");
      document.documentElement.style.setProperty("--radius", "8px");
      const root = document.getElementById("root");
      if (window.v) window.v.set(screen);
      else window.v = window.R.boot(root, screen, { sent: () => true, dropped: () => {} });
      await new Promise((r) => requestAnimationFrame(r));
    }, [screen, { ...defaultPair.light.tokens, ...defaultStyle }]);
    await assertOwnerMessage(p, size.width);
  }
  await p.close();
});
