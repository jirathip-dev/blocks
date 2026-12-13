const TOL = 1.5;

const COLLECT = () => {
  const scrollsX = (el) => /auto|scroll/.test(getComputedStyle(el).overflowX);
  const root = document.getElementById("root");
  if (!root) return { vw: window.innerWidth, boxes: [] };
  const hasAncScroll = (el) => {
    for (let p = el.parentElement; p && p !== root; p = p.parentElement) if (scrollsX(p)) return true;
    return false;
  };
  const readPre = (pre) => {
    const rr = pre.getBoundingClientRect();
    const code = pre.querySelector("code");
    const cr = code && code.checkVisibility() ? code.getBoundingClientRect() : rr;
    return { at: at(pre), right: rr.right, scroll: scrollsX(pre), scrollWidth: pre.scrollWidth, clientWidth: pre.clientWidth, codeRight: cr.right };
  };
  const boxes = [];
  for (const box of root.querySelectorAll(".pcode")) {
    const br = box.getBoundingClientRect();
    if (!box.checkVisibility() || br.width <= 1) continue;
    const p = box.parentElement;
    const pr = p && p.checkVisibility() ? p.getBoundingClientRect() : null;
    const pres = Array.from(box.querySelectorAll("pre")).filter((e) => e.checkVisibility()).map(readPre);
    boxes.push({
      at: at(box),
      left: br.left,
      right: br.right,
      width: br.width,
      scroll: scrollsX(box),
      ancScroll: hasAncScroll(box),
      pr: pr ? { right: pr.right, width: pr.width } : null,
      pres,
    });
  }
  return { vw: window.innerWidth, boxes };
};

const checkPre = (box, pre) => {
  if (!box.scroll && pre.right > box.right + TOL) {
    return [{ at: pre.at, detail: `<pre> right edge (${Math.round(pre.right)} px) exceeds .pcode card (${Math.round(box.right)} px)` }];
  }
  if (!pre.scroll && !box.scroll && (pre.scrollWidth > pre.clientWidth + TOL || pre.codeRight > box.right + TOL)) {
    const content = Math.max(pre.scrollWidth, pre.codeRight - box.left);
    return [{ at: pre.at, detail: `code content (${Math.round(content)} px) overflows .pcode card (${Math.round(box.width)} px) without horizontal scroll` }];
  }
  return [];
};

const checkBox = (box, vw) => {
  const pr = box.pr;
  if (!box.ancScroll && pr && pr.width > 1 && (box.right > pr.right + TOL || box.right > vw + TOL)) {
    const cap = Math.min(pr.right, vw);
    return [{ at: box.at, detail: `code card right edge (${Math.round(box.right)} px) exceeds parent container (${Math.round(cap)} px)` }];
  }
  return box.pres.flatMap((pre) => checkPre(box, pre));
};

export const rule = "render/code-overflow";
export const shot = async ({ page }) => {
  const { vw, boxes } = await page.evaluate(COLLECT);
  return boxes.flatMap((box) => checkBox(box, vw));
};
