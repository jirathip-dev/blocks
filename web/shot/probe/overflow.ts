export const rule = "render/overflow";
export const shot = async ({ blocks, width, page }) => {
  const scrolled = new Set(
    await page.evaluate(() =>
      Array.from(document.querySelectorAll("[data-block]"))
        .filter((e) => {
          for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true;
          return false;
        })
        .map((e) => at(e)),
    ),
  );
  const out = blocks
    .filter(({ at }) => !scrolled.has(at))
    .filter(({ n: { rect: [x, , w] = [0, 0, 0] } }) => x < -0.5 || x + w > width + 0.5)
    .map(({ n: { rect: [x, , w] }, at }) => ({ at, detail: `the block spans ${Math.round(x)} to ${Math.round(x + w)} px in a ${width} px screen` }));
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  if (wide > width) out.push({ at: "", detail: `the page is ${wide} px wide in a ${width} px screen` });
  return out;
};
