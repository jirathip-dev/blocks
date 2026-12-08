import { deepStrictEqual } from "node:assert/strict";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { drawn } from "./pair.ts";

const photo = { type: "media", id: "photo", src: "/media/photo.png", alt: "Riser pipe", width: 300, height: 200, tools: ["pin"], draw: { action: "marks", name: "draw" } };
let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

for (const r of ["html", "react"] as const) {
  test(`${r}: an empty photo with draw tools shows the hint line unless hint is off`, async () => {
    const hints = async (block) => {
      const p = await drawn(browser, r, block, { width: 390, height: 844 });
      const said = await p.locator(".mkhint").allTextContents();
      await p.close();
      return said;
    };
    deepStrictEqual(await hints(photo), ["pick a tool, then drag on the photo"]);
    deepStrictEqual(await hints({ ...photo, hint: true }), ["pick a tool, then drag on the photo"]);
    deepStrictEqual(await hints({ ...photo, hint: false }), []);
  });
}
