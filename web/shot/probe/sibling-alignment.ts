const TOL = 2;
const SKIP = ".tabh, .sd, .dev.phone, .scr-foot, .scr-find, .scr-corner, .scr-pill-at, .scr-call-at, .tsts, dialog.md, [popover], [data-full-bleed], .full-bleed";

const COLLECT = (skip) => {
  const isHorizontal = (parent) => {
    const ps = getComputedStyle(parent);
    if (ps.display.includes("flex") && ps.flexDirection.startsWith("row")) return true;
    return ps.display.includes("grid") && ps.gridTemplateColumns.trim().split(/\s+/).length > 1;
  };
  const groups = new Map();
  for (const el of document.querySelectorAll('#root [data-block="section"], #root [data-block="card"]')) {
    if (!el.checkVisibility() || el.matches(skip)) continue;
    const s = getComputedStyle(el);
    if (/^(fixed|sticky|absolute)$/.test(s.position)) continue;
    const p = el.parentElement;
    if (!p || isHorizontal(p) || p.closest(".rail, .shut")) continue;
    if (!groups.has(p)) {
      const pr = p.getBoundingClientRect();
      const ps = getComputedStyle(p);
      groups.set(p, {
        pl: pr.left + (parseFloat(ps.paddingLeft) || 0),
        pr: pr.right - (parseFloat(ps.paddingRight) || 0),
        items: [],
      });
    }
    const r = el.getBoundingClientRect();
    groups.get(p).items.push({ at: at(el), left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height });
  }
  return Array.from(groups.values());
};

const med = (xs) => [...xs].sort((x, y) => x - y)[Math.floor(xs.length / 2)];

const refBounds = (stacked, pl, pr) => {
  if (stacked.length > 2) return [med(stacked.map((x) => x.left)), med(stacked.map((x) => x.right))];
  const fits = (r) => Math.abs(r.left - pl) <= TOL && Math.abs(r.right - pr) <= TOL;
  const ref = fits(stacked[1]) && !fits(stacked[0]) ? stacked[1] : stacked[0];
  return [ref.left, ref.right];
};

const checkGroup = ({ pl, pr, items }) => {
  const sized = items.filter((r) => r.width > 1 && r.height > 1);
  if (sized.length < 2) return [];
  const stacked = sized.filter((a) => sized.every((b) => a === b || a.bottom <= b.top + TOL || b.bottom <= a.top + TOL));
  if (stacked.length < 2) return [];
  const [refL, refR] = refBounds(stacked, pl, pr);
  return stacked
    .filter((r) => Math.abs(r.left - refL) > TOL || Math.abs(r.right - refR) > TOL)
    .map((r) => ({
      at: r.at,
      detail: `left/right ${Math.round(r.left)}..${Math.round(r.right)} px differs from sibling alignment ${Math.round(refL)}..${Math.round(refR)} px`,
    }));
};

export const rule = "render/sibling-alignment";
export const shot = async ({ page }) => (await page.evaluate(COLLECT, SKIP)).flatMap(checkGroup);
