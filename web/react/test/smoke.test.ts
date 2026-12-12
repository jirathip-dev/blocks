import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { webkit } from "playwright";
import { shot } from "../../shot/shot.ts";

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
