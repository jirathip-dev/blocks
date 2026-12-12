const KEY = { left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp", down: "ArrowDown" };

/// Runs a `gesture` step, a pointer drag by `[dx, dy]` px, key nudges or named actions, with its action held for the next `answer` or `refuse`; a `hold` pointer gesture stays down until a `release` step; or a `refuse`.
export async function gesture(page, s) {
  if (s.release) {
    await page.mouse.up();
    await page.evaluate(() => (window.h.hold = false));
    return;
  }
  if (s.refuse)
    return page.evaluate(() => {
      const T = window.__pwClock?.builtins ?? window;
      window.h.wait?.(false);
      return new Promise((done) => T.requestAnimationFrame(() => T.requestAnimationFrame(done)));
    });
  const g = s.gesture;
  if (g.grab?.column) return typed(page, g);
  const grip = page.locator(`[data-block][data-id="${g.id}"] [data-grab="${JSON.stringify(g.grab).replace(/"/g, '\\"')}"]`).first();
  await page.evaluate(() => (window.h.hold = true));
  if (g.via === "pointer") {
    const b = await grip.boundingBox();
    const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (const [dx, dy] of g.reach) await page.mouse.move(x + dx, y + dy, { steps: 4 });
    if (g.hold) return;
    await page.mouse.up();
  } else if (g.via === "keys") {
    await grip.focus();
    await page.keyboard.press("Space");
    for (const n of g.reach) await page.keyboard.press(`${n.big ? "Shift+" : ""}${KEY[n.dir]}`);
    await page.keyboard.press("Enter");
  } else for (const name of g.reach) await grip.locator("xpath=..").locator("button.b-sr", { hasText: name }).first().dispatchEvent("click");
  await page.evaluate(() => (window.h.hold = false));
}

async function typed(page, g) {
  const td = page.locator(`[data-block][data-id="${g.id}"] tr[data-id="${g.grab.row}"] > td[data-c="${g.grab.column}"]`).first();
  await page.evaluate(() => (window.h.hold = true));
  const box = td.locator("input[type=checkbox]");
  if (await box.count()) return ticked(page, g, td, box);
  if ((await td.getAttribute("class"))?.split(" ").includes("k-pick")) return picked(page, g, td);
  if (g.via === "pointer") await td.click();
  else (await td.focus(), await page.keyboard.press("Enter"));
  const input = td.locator("input");
  await input.fill(String(g.reach[0] ?? ""));
  if (g.via === "action") await input.evaluate((e) => e.blur());
  else await page.keyboard.press(g.via === "keys" ? "Tab" : "Enter");
  await page.evaluate(() => (window.h.hold = false));
}

async function picked(page, g, td) {
  if (g.via === "pointer") await td.click();
  else (await td.focus(), await page.keyboard.press("Enter"));
  const item = page.locator(`.mnu:popover-open [data-value=${JSON.stringify(String(g.reach[0] ?? "").trim())}]`);
  if (!(await item.count())) await page.keyboard.press("Escape");
  else if (g.via === "keys") {
    for (let i = 0; i < 99 && !(await item.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
  } else await item.click();
  await page.evaluate(() => (window.h.hold = false));
}

async function ticked(page, g, td, box) {
  const want = String(g.reach[0] ?? "");
  if ((want === "true" || want === "false") && String(await box.isChecked()) !== want) {
    if (g.via === "pointer") await td.click();
    else (await td.focus(), await page.keyboard.press(g.via === "keys" ? "Space" : "Enter"));
  }
  await page.evaluate(() => (window.h.hold = false));
}

/// Plays a `tap` step on a menu: its button in the block `id`, or with `entry` that entry of the open menu; what it cannot reach is reported dropped.
export async function menuTap(page, t, dropped) {
  const drop = () => void dropped.push(`tap ${t.id} menu ${t.menu}${t.entry ? ` entry ${t.entry}` : ""}`);
  const button = page.locator(`xpath=//*[@data-menu="${t.menu}"][ancestor::*[@data-block][1][@data-id="${t.id}"]]`).first();
  if (!(await button.count())) return drop();
  if (!t.entry) return button.click();
  const item = page.locator(`[id="${await button.getAttribute("popovertarget")}"]:popover-open`).getByRole("menuitem", { name: t.entry, exact: true });
  return (await item.count()) && (await item.isEnabled()) ? item.click() : drop();
}
