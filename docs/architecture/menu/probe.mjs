const { webkit } = await import(process.argv[2] + "/index.mjs");
const page_html = `<!doctype html><meta name=viewport content="width=device-width"><style>
body{margin:0;font:16px system-ui}
header{display:flex;justify-content:space-between;padding:8px}
.card{overflow:hidden;border:1px solid #888;margin:8px;padding:8px;position:relative}
.row{display:flex;justify-content:space-between;height:44px;align-items:center}
.mnu{position-area:block-end span-inline-start;position-try-fallbacks:flip-block,flip-inline,flip-block flip-inline;inset:auto;margin:4px 0;min-inline-size:176px;max-inline-size:min(352px,calc(100vw - 24px));max-block-size:60vh;overflow-y:auto;padding:4px 0;border:1px solid #888}
.mnu button{display:block;inline-size:100%;min-block-size:44px;text-align:start}
.sp{height:1200px}
</style>
<header><b>Packs</b><button id=b1 popovertarget=m1 aria-haspopup=menu>Account</button><div id=m1 popover class=mnu role=menu><button role=menuitem>Settings</button><button role=menuitem>Install app</button><hr><button role=menuitem>Sign out</button></div></header>
<div class=card><div class=row><span>Brakes</span><button id=b2 popovertarget=m2 aria-haspopup=menu>⋯</button><div id=m2 popover class=mnu role=menu><button role=menuitem>Move up</button><button role=menuitem>Move down</button><button role=menuitem>Remove</button></div></div></div>
<div class=sp></div>
<div class=card><button id=b3 popovertarget=m3 aria-haspopup=menu>model fable</button><div id=m3 popover class=mnu role=menu>${Array.from({length:14},(_, i)=>`<button role=menuitemradio aria-checked=${i===2}>${i===5?"an option with a label sixty characters long, to wrap it twice":"option "+i}</button>`).join("")}</div></div>
<dialog id=d><button id=b4 popovertarget=m4>effort</button><div id=m4 popover class=mnu role=menu><button role=menuitem>low</button><button role=menuitem>high</button></div></dialog>`;
const browser = await webkit.launch();
const out = { version: browser.version() };
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent(page_html);
  const r = {};
  r.supports = await page.evaluate(() => ({ popover: "popover" in HTMLElement.prototype, popovertarget: "popoverTargetElement" in HTMLButtonElement.prototype, positionArea: CSS.supports("position-area: block-end"), tryFallbacks: CSS.supports("position-try-fallbacks: flip-block"), anchorName: CSS.supports("anchor-name: --a"), anchorSize: CSS.supports("min-inline-size: anchor-size(inline-size)") }));
  const rect = (id) => page.evaluate((id) => { const b = document.getElementById(id).getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round); }, id);
  const open = (id) => page.evaluate((id) => document.getElementById(id).matches(":popover-open"), id);
  await page.click("#b1");
  r.account = { open: await open("m1"), button: await rect("b1"), menu: await rect("m1") };
  await page.keyboard.press("Escape");
  r.escapeAfterMouse = { closed: !(await open("m1")), focus: await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName) };
  await page.focus("#b1");
  await page.keyboard.press("Enter");
  r.enterOpens = { open: await open("m1"), focus: await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName) };
  r.coversNext = await page.evaluate(() => { const b = document.getElementById("b2").getBoundingClientRect(); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest("[popover]")?.id ?? null; });
  await page.evaluate(() => document.getElementById("b2").click());
  r.row = { firstClosedBySecond: !(await open("m1")), open: await open("m2"), button: await rect("b2"), menu: await rect("m2"), aria: await page.getAttribute("#b2", "aria-expanded"), hit: await page.evaluate(() => { const m = document.getElementById("m2").getBoundingClientRect(); return document.elementFromPoint(m.x + 10, m.bottom - 10)?.closest("[popover]")?.id ?? null; }), card: await page.evaluate(() => { const c = document.querySelector(".card").getBoundingClientRect(); return [c.x, c.y, c.width, c.height].map(Math.round); }) };
  await page.keyboard.press("Escape");
  r.escape = { closed: !(await open("m2")) };
  await page.click("#b2");
  await page.mouse.click(20, 300);
  r.outside = { closed: !(await open("m2")) };
  await page.evaluate(() => document.getElementById("b3").scrollIntoView({ block: "end" }));
  await page.click("#b3");
  r.chipAtBottom = { open: await open("m3"), button: await rect("b3"), menu: await rect("m3"), viewport: [w, h] };
  await page.keyboard.press("Escape");
  await page.evaluate(() => { scrollTo(0, 0); document.getElementById("d").showModal(); });
  await page.click("#b4");
  r.inDialog = { open: await open("m4"), button: await rect("b4"), menu: await rect("m4"), hit: await page.evaluate(() => { const m = document.getElementById("m4").getBoundingClientRect(); return document.elementFromPoint(m.x + 10, m.y + 10)?.closest("[popover]")?.id; }) };
  out[`${w}x${h}`] = r;
  await page.close();
}
await browser.close();
console.log(JSON.stringify(out, null, 1));
