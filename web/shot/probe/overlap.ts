const over = (a, b) => Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]) > 0.5 && Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]) > 0.5;

const backdrops = () =>
  Array.from(document.querySelectorAll(".has-bd > .bd"), (layer) => {
    const holder = layer.parentElement;
    const box = (r) => [r.left, r.top, r.width, r.height];
    const own = (e) => !layer.contains(e) && !e.closest(".bd-perch");
    const walk = document.createTreeWalker(holder, NodeFilter.SHOW_TEXT);
    const words = [];
    for (let t = walk.nextNode(); t; t = walk.nextNode()) {
      if (!t.textContent.trim() || !own(t.parentElement) || t.parentElement.closest(".b-sr")) continue;
      const r = document.createRange();
      r.selectNodeContents(t);
      words.push(...Array.from(r.getClientRects(), box));
    }
    const buttons = Array.from(holder.querySelectorAll("button, a[href], input, select, textarea, [role=button]"), (e) => own(e) && box(e.getBoundingClientRect())).filter(Boolean);
    const square = (r) => (r.height ? box(r) : [r.left, r.top - r.width / 2, r.width, r.width]);
    const items = Array.from(layer.querySelectorAll(":scope > .bd-i"), (e) => square(e.getBoundingClientRect()));
    return { at: at(holder), kind: holder.dataset.block, words, buttons, items };
  });

export const rule = "render/overlap";
export const shot = async ({ blocks, page }) => {
  const fixed = new Set(
    await page.evaluate(() =>
      Array.from(document.querySelectorAll("[data-block]"))
        .filter((e) => e.dataset.block === "modal" || e.dataset.block === "sheet" || e.classList.contains("sd"))
        .map((e) => at(e)),
    ),
  );
  const siblings = blocks.flatMap(({ n, at }) => {
    const kids = blocks.filter((b) => n.children.includes(b.n) && b.n.drawn !== "hidden" && !fixed.has(b.at));
    return kids.flatMap((a, i) => kids.slice(i + 1).filter((b) => over(a.n.rect, b.n.rect)).map((b) => ({ at: a.at, detail: `it covers ${b.at.slice(at.length + 1)}` })));
  });
  const items = (await page.evaluate(backdrops)).flatMap(({ at, kind, words, buttons, items }) =>
    items.flatMap((r, i) => {
      const hit = [...(words.some((w) => over(r, w)) ? ["words"] : []), ...(buttons.some((b) => over(r, b)) ? ["buttons"] : [])];
      return r[2] && r[3] && hit.length ? [{ at, detail: `backdrop item ${i} covers its ${kind}'s ${hit.join(" and ")}` }] : [];
    }),
  );
  return [...siblings, ...items];
};
