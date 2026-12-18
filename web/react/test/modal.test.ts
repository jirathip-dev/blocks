import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { webkit } from "playwright";
import { reactJs } from "../../shot/shot.ts";
import { css, defaultPair } from "../../src/core/index.ts";

const BASE = "http://blocks.test/";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const fixture = (k) => JSON.parse(read(`../../../fixtures/blocks/${k}.json`));
const dialog = fixture("modal");
const alert = fixture("modal-delete-items");
const tool = fixture("modal-layers");
const rows = (n) => Array.from({ length: n }, (_, i) => ({ type: "text", id: `r${i}`, markdown: `Row ${i}` }));

let browser;
before(async () => (browser = await webkit.launch()));
after(() => browser.close());

const PAGE = `<!doctype html><meta charset=utf-8><link rel=stylesheet href=/blocks.css><style>${css(defaultPair)}</style><body><button id=opener>open</button><div id=root></div>
<script src=/react.js></script><script type=module>
window.draw = async (adapter, b) => {
  document.getElementById("opener").focus();
  const root = document.getElementById("root");
  if (adapter === "react") return (window.view = R.boot(root, { type: "screen", id: "s", blocks: [b] }, { sent: (a) => (window.sent.push(a), true), dropped() {}, file() {} }));
  const B = await import("/blocks.js");
  const at = { compact: "strip", wide: "strip" };
  const core = { open: (_, f) => f({ type: "screen", id: "s", blocks: [b] }), close() {}, act: async (_, a) => (window.sent.push(a), {}) };
  const layout = { format: 1, root: { type: "nav", id: "root", place: { compact: "inline", wide: "inline" }, transition: "push", slots: { main: [{ type: "screen", id: "s", source: "core", path: "/s", label: "S", place: at, transition: "push" }] } } };
  if (adapter === "shell") return B.mount({ root, layout, sources: { core }, store: { get: () => null, put() {} } });
  const store = { get: (k) => localStorage.getItem(k), put: (k, v) => (v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v)) };
  root.append(B.render(b, { screen: "s", act: async (a) => (window.sent.push(a), true), tap() {}, open: new Set(), theme: B.plain, store }));
};
window.sent = [];
</script>`;

async function open(adapter, b, width = 1440, height = 900, ctx, ready = "dialog.md[open]") {
  const c = ctx ?? (await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" }));
  const page = await c.newPage();
  await page.route("**/*", (r) => {
    const p = r.request().url().slice(BASE.length);
    if (p === "") return r.fulfill({ body: PAGE, contentType: "text/html" });
    if (p === "blocks.js" || p === "blocks.css") return r.fulfill({ body: read(`../../dist/${p}`), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
    if (p === "react.js") return r.fulfill({ body: reactJs(), contentType: "text/javascript" });
    return r.fulfill({ status: 404 });
  });
  await page.goto(BASE);
  await page.waitForFunction(() => typeof window.draw === "function");
  await page.evaluate(([a, x]) => window.draw(a, x), [adapter, b]);
  await page.waitForFunction((s) => document.querySelector(s), ready);
  return { page, ctx: c, close: () => c.close() };
}

const box = (page) => page.evaluate(() => JSON.parse(JSON.stringify(document.querySelector("dialog.md").getBoundingClientRect())));
const kept = (page, id) => page.evaluate((k) => localStorage.getItem(k), `b:modal:${id}`);
const drag = async (page, sel, dx, dy) => {
  const r = await page.locator(sel).boundingBox();
  const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 });
  await page.mouse.move(x + dx, y + dy, { steps: 4 });
  await page.mouse.up();
};
const near = (a, b, what) => ok(Math.abs(a - b) <= 1, `${what}: ${a} vs ${b}`);

for (const adapter of ["react", "html"]) {
  test(`${adapter}: a dialog that opts in with drag drags by its header, keeps its place per id across a reload, clamps to the viewport and moves by keys`, async () => {
    const dialog = { ...fixture("modal"), drag: true };
    const { page, ctx, close } = await open(adapter, dialog);
    const was = await box(page);
    near(was.x + was.width / 2, 720, "opens centred");
    await drag(page, "dialog.md .mdg", 200, -100);
    const moved = await box(page);
    near(moved.x - was.x, 200, "moved right");
    near(moved.y - was.y, -100, "moved up");
    deepStrictEqual(JSON.parse(await kept(page, "edit-item")), { x: 200, y: -100 });
    await page.close();
    const again = await open(adapter, dialog, 1440, 900, ctx);
    const back = await box(again.page);
    near(back.x, moved.x, "same place after a reload");
    near(back.y, moved.y, "same place after a reload");
    await drag(again.page, "dialog.md .mdg", 2000, 2000);
    const fit = await box(again.page);
    near(fit.right, 1440 - 16, "clamped right");
    near(fit.bottom, 900 - 16, "clamped bottom");
    await again.page.dblclick("dialog.md .mdg");
    const centre = await box(again.page);
    near(centre.x, was.x, "a double-click puts it back");
    strictEqual(await kept(again.page, "edit-item"), null);
    await again.page.focus("dialog.md .mdt");
    await again.page.keyboard.press("ArrowRight");
    await again.page.keyboard.press("Shift+ArrowDown");
    const keyed = await box(again.page);
    near(keyed.x - was.x, 16, "an arrow moves 16");
    near(keyed.y - was.y, 64, "Shift moves 64");
    strictEqual(await again.page.textContent(".b-sr[aria-live]"), "moved down");
    await close();
  });

  test(`${adapter}: a confirm stays fixed in the centre, keeps nothing and opens on cancel when destructive`, async () => {
    const { page, close } = await open(adapter, alert);
    strictEqual(await page.evaluate(() => document.activeElement?.className), "mdc");
    const was = await box(page);
    await drag(page, "dialog.md .mdh", 200, -100);
    deepStrictEqual(await box(page), was);
    strictEqual(await kept(page, "delete-items"), null);
    strictEqual(await page.locator("dialog.md .mdg, dialog.md .mdz, dialog.md .mdn, dialog.md .mdx").count(), 0);
    strictEqual(await page.getAttribute("dialog.md", "role"), "alertdialog");
    await close();
  });

  test(`${adapter}: focus stays inside while open, Escape closes and focus goes back to the opener`, async () => {
    const { page, close } = await open(adapter, dialog);
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press(i % 2 ? "Shift+Tab" : "Tab");
      ok(await page.evaluate(() => document.querySelector("dialog.md").contains(document.activeElement)), `tab ${i}`);
    }
    await page.keyboard.press("Escape");
    strictEqual(await page.evaluate(() => document.querySelector("dialog.md").open), false);
    strictEqual(await page.evaluate(() => document.activeElement?.id), "opener");
    await close();
  });

  test(`${adapter}: an opt-in tool window resizes by its corner, folds to a pill and the pill restores it; a dialog does neither`, async () => {
    const { page, close } = await open(adapter, tool);
    const was = await box(page);
    await drag(page, "dialog.md .mdz", 40, 20);
    const big = await box(page);
    near(big.width - was.width, 40, "wider");
    near(big.height - was.height, 20, "taller");
    near(big.x, was.x, "top left stays");
    const k = JSON.parse(await kept(page, "layers"));
    deepStrictEqual([k.w, k.h, k.min], [400, 460, false]);
    strictEqual(await page.getAttribute("dialog.md .mdz", "aria-valuetext"), "400 by 460");
    await page.click("dialog.md .mdn");
    strictEqual(await page.isVisible("dialog.md"), false);
    const pill = page.getByRole("navigation", { name: "minimised windows" }).getByRole("button", { name: "restore Layers" });
    await pill.click();
    strictEqual(await page.isVisible("dialog.md"), true);
    strictEqual(await page.evaluate(() => document.activeElement?.className), "mdt");
    strictEqual(await page.locator("nav.mdp").count(), 0);
    deepStrictEqual(await box(page), big);
    await close();
    const d = await open(adapter, dialog);
    strictEqual(await d.page.locator("dialog.md .mdz, dialog.md .mde, dialog.md .mdn").count(), 0);
    await d.close();
  });

  test(`${adapter}: at 390 a dialog is a bottom sheet, a swipe down on its handle closes it, a short one springs back, tall goes full-screen, a confirm stays centred`, async () => {
    const { page, close } = await open(adapter, dialog, 390, 844);
    const r = await box(page);
    deepStrictEqual([r.x, r.width, r.bottom], [0, 390, 844]);
    await drag(page, "dialog.md .mdt", 0, -200);
    strictEqual(await page.evaluate(() => String(getSelection())), "");
    deepStrictEqual(await box(page), r);
    await drag(page, "dialog.md .mdk", 0, 20);
    strictEqual(await page.evaluate(() => document.querySelector("dialog.md").open), true);
    deepStrictEqual(await box(page), r);
    await drag(page, "dialog.md .mdk", 0, 200);
    strictEqual(await page.evaluate(() => document.querySelector("dialog.md").open), false);
    await close();
    const tall = await open(adapter, { ...dialog, blocks: rows(80) }, 390, 844);
    const t = await box(tall.page);
    deepStrictEqual([t.y, t.height], [0, 844]);
    ok(await tall.page.evaluate(() => document.querySelector("dialog.md").classList.contains("full")));
    await tall.close();
    const c = await open(adapter, alert, 390, 844);
    const a = await box(c.page);
    deepStrictEqual([a.width, a.x + a.width / 2], [320, 195]);
    await c.close();
  });
}

test("react: the main button sends the done action with the fields inside, then closes", async () => {
  const b = { ...dialog, blocks: [{ type: "form", id: "f", fields: [{ type: "text", name: "name", value: "Launch" }] }] };
  const { page, close } = await open("react", b);
  await page.click("dialog.md .mdo");
  await page.waitForFunction(() => !document.querySelector("dialog.md").open);
  const sent = await page.evaluate(() => window.sent);
  strictEqual(sent[0].action, "save-item");
  strictEqual(sent[0].block, "edit-item");
  strictEqual(sent[0].values.name, "Launch");
  await close();
});

const crew = fixture("modal-workers");
const bill = fixture("modal-bill");
const invoice = fixture("modal-invoice");
const calc = fixture("modal-calc");
const rect = (page, sel) => page.evaluate((s) => JSON.parse(JSON.stringify(document.querySelector(s).getBoundingClientRect())), sel);
const isOpen = (page) => page.evaluate(() => document.querySelector("dialog.md").open);

const titled = { ...dialog, blocks: [{ type: "form", id: "f", fields: [{ type: "text", name: "title", label: "Title", value: "", checks: [{ ok: { is: { value: { get: "title" }, pattern: "filled" } }, say: "Enter a title" }] }] }] };
const offDone = (page) => page.evaluate(() => document.querySelector("dialog.md .mdo").disabled);

for (const adapter of ["react", "html", "shell"]) {
  test(`${adapter}: done.off draws the done disabled and a press sends nothing`, async () => {
    const { page, close } = await open(adapter, { ...dialog, done: { ...dialog.done, off: true } });
    strictEqual(await offDone(page), true);
    await page.click("dialog.md .mdo", { force: true });
    strictEqual(await isOpen(page), true);
    deepStrictEqual(await page.evaluate(() => window.sent), []);
    await close();
    const on = await open(adapter, dialog);
    strictEqual(await offDone(on.page), false, "no off, no failing check: on");
    await on.close();
  });

  test(`${adapter}: while a field check inside fails the done is off; filled, it is on and sends`, async () => {
    const { page, close } = await open(adapter, titled);
    strictEqual(await offDone(page), true);
    await page.click("dialog.md .mdo", { force: true });
    deepStrictEqual(await page.evaluate(() => window.sent), []);
    if (adapter !== "html") {
      await page.fill("dialog.md input[name=title]", "Nightly");
      await page.waitForFunction(() => !document.querySelector("dialog.md .mdo").disabled);
      await page.click("dialog.md .mdo");
      await page.waitForFunction(() => window.sent.some((a) => a.action === "save-item"));
    }
    await close();
  });
}

const opened = (adapter, b, width = 1440, height = 900, ctx) => open(adapter, b, width, height, ctx, "dialog.md[data-live]");

for (const adapter of ["react", "html"]) {
  test(`${adapter}: a side drawer is a full-height trailing panel of its width at 1440 with header actions, a meta line and a footer status that stays while the body scrolls; full screen at 390`, async () => {
    const tall = { ...crew, blocks: [...crew.blocks, ...rows(80)] };
    const { page, close } = await open(adapter, tall);
    deepStrictEqual(await box(page).then((r) => [r.x, r.y, r.width, r.height]), [1440 - 720, 0, 720, 900]);
    strictEqual(await page.textContent("dialog.md .mdu"), "Job 14 · 3 workers");
    strictEqual(await page.getByRole("button", { name: "Edit crew" }).count(), 1);
    strictEqual(await page.textContent("dialog.md .mdf .sbl.warn"), "2 unsaved");
    ok(await page.evaluate(() => document.querySelector("dialog.md .mdb").scrollHeight > document.querySelector("dialog.md .mdb").clientHeight), "the body scrolls");
    near((await rect(page, "dialog.md .mdf")).bottom, 900, "the footer is pinned at the bottom");
    strictEqual(await page.locator("dialog.md .mdg, dialog.md .mdk").count(), 0);
    const list = await rect(page, "dialog.md .mdq-s");
    const detail = await rect(page, "dialog.md .mdq-m");
    ok(list.right <= detail.left && list.width < detail.width, "the list column at the drawer's start, the detail beside it");
    await page.click("dialog.md .mda");
    deepStrictEqual(
      await page.evaluate(() => window.sent.map((a) => [a.action, a.block])),
      [["edit-crew", "workers"]],
    );
    await page.keyboard.press("Escape");
    strictEqual(await isOpen(page), false);
    await close();
    const phone = await open(adapter, crew, 390, 844);
    deepStrictEqual(await box(phone.page).then((r) => [r.x, r.y, r.width, r.height]), [0, 0, 390, 844]);
    const [l, d] = [await rect(phone.page, "dialog.md .mdq-s"), await rect(phone.page, "dialog.md .mdq-m")];
    ok(l.bottom <= d.top, "the list first, then the detail");
    await phone.close();
  });

  test(`${adapter}: an edge tab opens its closed drawer, the app keeps it open across a reload, and at 390 the tab is a bottom pill opening a sheet up to 78vh`, async () => {
    const { page, ctx, close } = await opened(adapter, bill);
    strictEqual(await isOpen(page), false);
    const tab = page.getByRole("button", { name: "To bill 3 1 overdue" });
    const t = await rect(page, "button.mdtab");
    near(t.right, 1440, "at the trailing edge");
    ok(await page.evaluate(() => document.querySelector("button.mdtab").classList.contains("accent")));
    await tab.click();
    strictEqual(await isOpen(page), true);
    strictEqual(await tab.isVisible(), false);
    strictEqual(await page.evaluate(() => localStorage.getItem("b:modal:bill:open")), "1");
    await page.close();
    const again = await opened(adapter, bill, 1440, 900, ctx);
    strictEqual(await isOpen(again.page), true, "kept open");
    await again.page.keyboard.press("Escape");
    strictEqual(await isOpen(again.page), false);
    strictEqual(await again.page.evaluate(() => document.activeElement?.className), "mdtab accent");
    strictEqual(await again.page.evaluate(() => localStorage.getItem("b:modal:bill:open")), null);
    await close();
    const phone = await opened(adapter, bill, 390, 844);
    const pill = await rect(phone.page, "button.mdtab");
    near(pill.x + pill.width / 2, 195, "a pill at the bottom centre");
    ok(pill.bottom > 844 - 64, "at the bottom");
    await phone.page.click("button.mdtab");
    const s = await box(phone.page);
    deepStrictEqual([s.x, s.width, s.bottom], [0, 390, 844]);
    ok(s.height <= 844 * 0.78 + 1, `${s.height} up to 78vh`);
    strictEqual(await phone.page.locator("dialog.md .mdk").count(), 1, "a grab handle");
    await drag(phone.page, "dialog.md .mdk", 0, 200);
    strictEqual(await isOpen(phone.page), false);
    await phone.close();
  });

  test(`${adapter}: a full modal lays its start, main and end columns side by side with the footer under the start column; they fold, the end one resizes, and at 390 they stack`, async () => {
    const { page, close } = await open(adapter, invoice);
    const r = await box(page);
    deepStrictEqual([r.x, r.y, r.width, r.height], [16, 16, 1440 - 32, 900 - 32]);
    const [s, m, e, f] = await Promise.all([".mdq-s", ".mdq-m", ".mdq-e", ".mdf"].map((c) => rect(page, `dialog.md ${c}`)));
    near(s.width, 310, "start column");
    near(e.width, 500, "end column");
    ok(s.right <= m.left && m.right <= e.left, "side by side");
    near(f.x, s.x, "the footer under the start column");
    near(f.width, s.width, "as wide as it");
    near(f.bottom, r.bottom - 1, "pinned at the bottom");
    await page.getByRole("button", { name: "fold the start column" }).click();
    near((await rect(page, "dialog.md .mdq-s")).width, await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hit"))), "folds to a strip");
    strictEqual(await page.getAttribute("dialog.md .mdq-s .mdq-f", "aria-expanded"), "false");
    await page.getByRole("button", { name: "fold the start column" }).click();
    near((await rect(page, "dialog.md .mdq-s")).width, 310, "and back");
    await page.focus("dialog.md .mdq-z");
    await page.keyboard.press("ArrowLeft");
    near((await rect(page, "dialog.md .mdq-e")).width, 516, "an arrow widens the end column 16");
    await drag(page, "dialog.md .mdq-z", -100, 0);
    near((await rect(page, "dialog.md .mdq-e")).width, 616, "a drag on its edge widens it");
    await close();
    const phone = await open(adapter, invoice, 390, 844);
    const [ps, pm, pe] = await Promise.all([".mdq-s", ".mdq-m", ".mdq-e"].map((c) => rect(phone.page, `dialog.md ${c}`)));
    ok(ps.bottom <= pm.top && pm.bottom <= pe.top, "stacked");
    deepStrictEqual(await box(phone.page).then((b) => [b.x, b.y, b.width, b.height]), [0, 0, 390, 844]);
    const x = await rect(phone.page, "dialog.md .mdx");
    ok(x.top >= 0 && x.bottom <= 844, "the close control stays on screen");
    await phone.close();
  });

  test(`${adapter}: a tool window opens at its size at its edge until it is resized, its inputs beside its results, stacked in a narrow window`, async () => {
    const { page, close } = await open(adapter, calc);
    const r = await box(page);
    deepStrictEqual([r.width, r.height, r.right, r.y], [600, 900 - 32, 1440 - 16, 16]);
    const [m, e] = [await rect(page, "dialog.md .mdq-m"), await rect(page, "dialog.md .mdq-e")];
    ok(m.right <= e.left && Math.abs(m.top - e.top) <= 1, "side by side");
    await drag(page, "dialog.md .mdz", -100, -100);
    const k = JSON.parse(await kept(page, "calc"));
    deepStrictEqual([k.w, k.h], [500, 768]);
    await close();
    const narrow = await open(adapter, { ...calc, size: { w: 360 } });
    const [nm, ne] = [await rect(narrow.page, "dialog.md .mdq-m"), await rect(narrow.page, "dialog.md .mdq-e")];
    ok(nm.bottom <= ne.top, "stacked in a narrow window");
    near((await box(narrow.page)).x + 180, 720, "no edge: centred");
    await narrow.close();
  });

  test(`${adapter}: a variant this client does not know is drawn as a dialog`, async () => {
    const { page, close } = await open(adapter, { ...dialog, variant: "drawer" });
    ok(await page.evaluate(() => document.querySelector("dialog.md").classList.contains("dlg")));
    await close();
  });
}

const asking = { ...dialog, actions: [{ label: "Delete", action: "drop", confirm: { title: "Delete this item?", ok: "delete", destructive: true } }] };
const topmost = (page) =>
  page.evaluate(() => {
    const b = document.querySelector(".b-confirm button.bad");
    const r = b.getBoundingClientRect();
    return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest("button") === b;
  });

for (const adapter of ["react", "shell"]) {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    test(`${adapter} at ${width}: a confirm asked from inside an open modal draws above it and takes the click`, async () => {
      const { page, close } = await open(adapter, asking, width, height);
      await page.click("dialog.md .mda");
      await page.waitForSelector(".b-confirm button.bad");
      strictEqual(await topmost(page), true, "the confirm's button is the topmost element");
      await page.click(".b-confirm button.bad", { timeout: 2000 });
      await page.waitForFunction(() => window.sent.some((a) => a.action === "drop"));
      strictEqual(await page.evaluate(() => document.querySelector("dialog.md").open), true, "the modal stays open under it");
      await close();
    });
  }
}

const form = { ...dialog, close: "close-item", blocks: [{ type: "form", id: "f", fields: [{ type: "text", name: "name", label: "Name", value: "Launch" }, { type: "text", name: "note", label: "Note", value: "" }] }] };
const closes = (page) => page.evaluate(() => window.sent.filter((a) => a.action === "close-item").length);
const outside = async (page) => {
  await page.mouse.click(8, 8);
};

for (const adapter of ["react", "html"]) {
  test(`${adapter}: a default form dialog has no drag grip and its header does not move it`, async () => {
    const { page, close } = await open(adapter, form);
    strictEqual(await page.locator("dialog.md .mdg").count(), 0);
    strictEqual(await page.getAttribute("dialog.md .mdt", "aria-roledescription"), null);
    const was = await box(page);
    await drag(page, "dialog.md .mdt", 200, -100);
    deepStrictEqual(await box(page), was);
    await close();
  });

  test(`${adapter}: Escape, the close button, cancel and a tap outside each send the close action`, async () => {
    for (const how of ["Escape", ".mdx", ".mdc", "outside"]) {
      const { page, close } = await open(adapter, form);
      if (how === "Escape") await page.keyboard.press("Escape");
      else if (how === "outside") await outside(page);
      else await page.click(`dialog.md ${how}`);
      await page.waitForFunction(() => !document.querySelector("dialog.md").open);
      strictEqual(await closes(page), 1, how);
      await close();
    }
    const { page, close } = await open(adapter, form);
    await page.click("dialog.md .mdo");
    await page.waitForFunction(() => !document.querySelector("dialog.md").open);
    strictEqual(await closes(page), 0, "a done is no dismiss");
    await close();
  });

  test(`${adapter}: while busy, Escape, the close button and a tap outside leave it open and send nothing`, async () => {
    const { page, close } = await open(adapter, { ...form, busy: true });
    strictEqual(await page.getAttribute("dialog.md", "aria-busy"), "true");
    await page.keyboard.press("Escape");
    await page.click("dialog.md .mdx");
    await outside(page);
    strictEqual(await isOpen(page), true);
    strictEqual(await closes(page), 0);
    await close();
  });

  test(`${adapter}: with unsaved set, a dismiss after an edit asks first above the modal; cancel keeps it open, the ok closes it`, async () => {
    const guarded = { ...form, unsaved: { title: "Discard changes?", ok: "discard", destructive: true } };
    const clean = await open(adapter, guarded);
    await clean.page.keyboard.press("Escape");
    strictEqual(await isOpen(clean.page), false, "nothing changed: no ask");
    await clean.close();
    const { page, close } = await open(adapter, guarded);
    await page.fill("dialog.md input[name=note]", "x");
    await page.keyboard.press("Escape");
    await page.waitForSelector(".b-confirm button.bad");
    strictEqual(await topmost(page), true);
    await page.click(".b-confirm button:not(.bad)");
    strictEqual(await isOpen(page), true);
    strictEqual(await closes(page), 0);
    await page.click("dialog.md .mdx");
    await page.click(".b-confirm button.bad");
    await page.waitForFunction(() => !document.querySelector("dialog.md").open);
    strictEqual(await closes(page), 1);
    await close();
  });
}

test("react: a prop update while the modal is open keeps focus where it was", async () => {
  const { page, close } = await open("react", form);
  await page.focus("dialog.md input[name=note]");
  await page.evaluate((b) => window.view.set({ type: "screen", id: "s", blocks: [{ ...b, meta: "edited", busy: true }] }), form);
  strictEqual(await page.textContent("dialog.md .mdu"), "edited");
  strictEqual(await page.evaluate(() => document.activeElement?.getAttribute("name")), "note");
  strictEqual(await page.getAttribute("dialog.md", "aria-busy"), "true");
  await page.keyboard.press("Escape");
  strictEqual(await isOpen(page), true, "the new busy is read");
  await close();
});

const viewer = fixture("modal-viewer");

for (const adapter of ["react", "html"]) {
  test(`${adapter}: size standard and unknown sizes draw as the 560 px dialog and phone bottom sheet; wide draws at 860 px up to 92vh and full screen at 390; full fills the viewport less a margin and full screen at 390`, async () => {
    for (const size of ["standard", "giant"]) {
      const { page, close } = await open(adapter, { ...dialog, size });
      near((await box(page)).width, 560, `width for ${size}`);
      await close();
      const phone = await open(adapter, { ...dialog, size }, 390, 844);
      strictEqual(await phone.page.locator("dialog.md .mdk").count(), 1, `bottom sheet handle for ${size}`);
      ok((await box(phone.page)).y > 0, `bottom sheet at 390 for ${size}`);
      await phone.close();
    }
    const { page, close } = await open(adapter, { ...viewer, blocks: rows(80) });
    const w = await box(page);
    near(w.width, 860, "wide width at 1440");
    near(w.x + w.width / 2, 720, "wide centred at 1440");
    near(w.height, 900 * 0.92, "wide max height 92vh");
    ok(await page.evaluate(() => document.querySelector("dialog.md .mdb").scrollHeight > document.querySelector("dialog.md .mdb").clientHeight), "wide body scrolls");
    await close();
    const widePhone = await open(adapter, viewer, 390, 844);
    deepStrictEqual(await box(widePhone.page).then((r) => [r.x, r.y, r.width, r.height]), [0, 0, 390, 844]);
    strictEqual(await widePhone.page.locator("dialog.md .mdk").count(), 0, "wide has no bottom-sheet handle on phone");
    await widePhone.close();
    const full = { ...invoice, variant: undefined, size: "full" };
    const wideFull = await open(adapter, full);
    deepStrictEqual(await box(wideFull.page).then((r) => [r.x, r.y, r.width, r.height]), [16, 16, 1440 - 32, 900 - 32]);
    const [s, m, e] = await Promise.all([".mdq-s", ".mdq-m", ".mdq-e"].map((c) => rect(wideFull.page, `dialog.md ${c}`)));
    ok(s.right <= m.left && m.right <= e.left, "size full lays columns side by side");
    await wideFull.close();
    const fullPhone = await open(adapter, full, 390, 844);
    deepStrictEqual(await box(fullPhone.page).then((r) => [r.x, r.y, r.width, r.height]), [0, 0, 390, 844]);
    strictEqual(await fullPhone.page.locator("dialog.md .mdk").count(), 0, "full has no bottom-sheet handle on phone");
    await fullPhone.close();
  });

  test(`${adapter}: opening a modal or sheet without form inputs focuses the dialog container without a ring on close, Tab shows focus-visible on close, Escape restores opener, and read-only cancel is not duplicated`, async () => {
    const readOnlySheet = {
      type: "sheet",
      id: "ro-sheet",
      title: "Run details",
      variant: "side",
      phone: "sheet",
      cancel: "Close",
      blocks: [{ type: "row", id: "r0", title: "Status", value: "ok" }],
    };
    for (const [name, b, w] of [
      ["viewer", { ...viewer, cancel: "Close" }, 1440],
      ["sheet-desktop", readOnlySheet, 1440],
      ["sheet-phone", readOnlySheet, 390],
    ]) {
      const { page, close } = await open(adapter, b, w, 844);
      const state = await page.evaluate(() => {
        const d = document.querySelector("dialog.md");
        const x = d.querySelector(".mdx");
        return {
          activeIsDialog: document.activeElement === d,
          tabIndex: d.tabIndex,
          dialogOutline: getComputedStyle(d).outlineStyle,
          closeFocused: document.activeElement === x,
          closeOutline: getComputedStyle(x).outlineStyle,
          closeCount: d.querySelectorAll(".mdx").length,
          cancelCount: d.querySelectorAll(".mdf .mdc").length,
        };
      });
      strictEqual(state.activeIsDialog, true, `${adapter} ${name}: focuses dialog`);
      strictEqual(state.tabIndex, -1, `${adapter} ${name}: dialog tabindex=-1`);
      strictEqual(state.dialogOutline, "none", `${adapter} ${name}: no outline on dialog`);
      strictEqual(state.closeFocused, false, `${adapter} ${name}: close not autofocused`);
      strictEqual(state.closeOutline, "none", `${adapter} ${name}: no ring on close`);
      strictEqual(state.closeCount, 1, `${adapter} ${name}: header close present`);
      strictEqual(state.cancelCount, 0, `${adapter} ${name}: no redundant footer cancel`);
      await page.keyboard.press("Tab");
      if (name === "sheet-phone") await page.keyboard.press("Tab");
      const tabbed = await page.evaluate(() => {
        const x = document.querySelector("dialog.md .mdx");
        return { focused: document.activeElement === x, visible: x.matches(":focus-visible"), outline: getComputedStyle(x).outlineStyle };
      });
      strictEqual(tabbed.focused, true, `${adapter} ${name}: Tab reaches close`);
      strictEqual(tabbed.visible, true, `${adapter} ${name}: close matches :focus-visible`);
      ok(tabbed.outline !== "none", `${adapter} ${name}: visible focus ring on Tab`);
      await page.keyboard.press("Escape");
      strictEqual(await isOpen(page), false, `${adapter} ${name}: Escape closes`);
      strictEqual(await page.evaluate(() => document.activeElement?.id), "opener", `${adapter} ${name}: restores opener focus`);
      await close();
    }
    const withInput = await open(adapter, form, 1440, 844);
    strictEqual(await withInput.page.evaluate(() => document.activeElement?.getAttribute("name")), "name", `${adapter}: form modal focuses first input`);
    strictEqual(await withInput.page.locator("dialog.md .mdf .mdc").count(), 1, `${adapter}: form modal with done keeps cancel`);
    await withInput.close();
  });

  test(`${adapter}: modal initial focus skips inputs inside a [hidden] ancestor and falls back to dialog.md`, async () => {
    const tabbedHidden = {
      type: "modal",
      id: "hidden-input",
      title: "Hidden input",
      variant: "side",
      open: false,
      tab: { label: "Hidden input" },
      blocks: [{ type: "form", id: "hf", fields: [{ type: "text", name: "secret", label: "Secret" }] }],
    };
    const { page, close } = await opened(adapter, tabbedHidden);
    const hid = await page.evaluate(() => {
      const box = document.querySelector("dialog.md .mdb input")?.closest(".fd");
      box?.setAttribute("hidden", "");
      return Boolean(box);
    });
    strictEqual(hid, true, `${adapter}: found field wrapper to hide`);
    await page.click("button.mdtab");
    strictEqual(await page.evaluate(() => document.activeElement === document.querySelector("dialog.md")), true, `${adapter}: skips hidden input and focuses dialog`);
    await close();
  });
}

const noted = (variant, value) => ({ ...dialog, ...(variant ? { variant } : {}), blocks: [{ type: "form", id: "f", fields: [{ type: "text", name: "note", label: "Note", lines: 3, value }] }] });
const rowsShown = (page) => page.$eval('dialog.md textarea[name="note"]', (t) => Math.round((t.clientHeight - parseFloat(getComputedStyle(t).paddingTop) - parseFloat(getComputedStyle(t).paddingBottom)) / parseFloat(getComputedStyle(t).lineHeight)));

for (const adapter of ["react", "html"]) {
  test(`${adapter}: a three-line text field opens at its three rows in every modal variant and grows with its text`, async () => {
    for (const variant of [undefined, "side", "full", "alert", "tool"]) {
      for (const value of ["", "a\nb"]) {
        const { page, close } = await open(adapter, noted(variant, value));
        const shown = await rowsShown(page);
        await page.fill('dialog.md textarea[name="note"]', "1\n2\n3\n4\n5");
        const grown = await rowsShown(page);
        deepStrictEqual({ shown, grew: grown > shown }, { shown: 3, grew: true }, `${variant ?? "dialog"} ${JSON.stringify(value)}`);
        await close();
      }
    }
  });
}
