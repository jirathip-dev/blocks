const MAX_RATIO = 0.18;
const NARROW = 599;
const SELECTORS = {
  skip: "dialog, .md, .mfv, .scd, .tsts, [popover], :popover-open, :modal, .scr-side, th, td, .tbh, .tmc, .tml, .tmlead, .tmdet",
  bar: "header, nav, .tabh, .nav, .scr-corner, .scr-pill-at, .scr-call-at, [role=banner], [role=navigation], [data-block=nav]",
};

const COLLECT = ({ skip, bar }) => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const root = document.getElementById("root");
  if (!root) return { vw, vh, bars: [] };
  const isPinned = (el) => /^(sticky|fixed)$/.test(getComputedStyle(el).position);
  const nestedPin = (el) => {
    for (let p = el.parentElement; p && p !== root; p = p.parentElement) if (isPinned(p)) return true;
    return false;
  };
  const bars = [];
  for (const el of root.querySelectorAll("*")) {
    if (!el.checkVisibility() || el.matches(skip) || el.closest("dialog.md")) continue;
    const s = getComputedStyle(el);
    if (!/^(sticky|fixed)$/.test(s.position)) continue;
    if (s.position === "sticky" && s.top === "auto") continue;
    if (nestedPin(el)) continue;
    const r = el.getBoundingClientRect();
    bars.push({ at: at(el), top: r.top, width: r.width, height: r.height, chrome: el.matches(bar) });
  }
  return { vw, vh, bars };
};

const topBars = (bars, vw, vh) =>
  bars.filter((b) => b.width > 1 && b.height > 1 && b.top >= -2 && b.top < vh * 0.3 && (b.chrome || b.width >= vw * 0.5));

const checkBars = (bars, vw, vh) => {
  if (vw > NARROW || vh <= 0) return [];
  const limit = vh * MAX_RATIO;
  const active = topBars(bars, vw, vh);
  const out = active
    .filter((b) => b.height > limit)
    .map((b) => {
      const pct = Math.round((b.height / vh) * 100);
      return {
        at: b.at,
        detail: `sticky/fixed top bar is ${Math.round(b.height)} px (${pct}% of ${vh} px viewport, budget <= 18% / ${Math.floor(limit)} px)`,
      };
    });
  if (out.length) return out;
  if (active.length <= 1) return [];
  const total = active.reduce((sum, b) => sum + b.height, 0);
  if (total <= limit) return [];
  const pct = Math.round((total / vh) * 100);
  return [{
    at: active[active.length - 1].at,
    detail: `stacked sticky/fixed top bars total ${Math.round(total)} px (${pct}% of ${vh} px viewport, budget <= 18% / ${Math.floor(limit)} px)`,
  }];
};

export const rule = "render/sticky-budget";
export const shot = async ({ page, width, height }) => {
  if (width && width > NARROW) return [];
  const { vw, vh, bars } = await page.evaluate(COLLECT, SELECTORS);
  return checkBars(bars, width || vw, height || vh);
};
