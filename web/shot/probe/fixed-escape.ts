const SELECTORS = {
  overlayRoot: "dialog.md, .sd, .tsts, .mdtab, .mdp, .mfv, .scd, .mklp",
  topBar: "header, nav, .tabh, .nav, [role=banner], [role=navigation]",
  sampleHost: "[data-preview], [data-sample], .preview, .sample, .gallery",
};

const COLLECT = ({ overlayRoot, topBar, sampleHost }) => {
  const overlayKinds = new Set(["screen", "modal", "sheet", "nav", "sidebar", "toast"]);
  const root = document.getElementById("root");
  if (!root) return { flows: [], fixed: [] };
  const rect = (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
  };
  const flowEls = Array.from(root.querySelectorAll("[data-block]")).filter(
    (b) => b.checkVisibility() && getComputedStyle(b).position !== "fixed",
  );
  const flows = flowEls.map((b, i) => ({ i, at: at(b), r: rect(b) }));
  const fixed = [];
  for (const el of root.querySelectorAll("*")) {
    if (!el.checkVisibility() || el.matches(":popover-open") || getComputedStyle(el).position !== "fixed") continue;
    const anc = [];
    for (let p = el.parentElement; p && p !== root; p = p.parentElement) anc.push(p);
    if (anc.some((p) => getComputedStyle(p).position === "fixed")) continue;
    const host = anc.find((p) => p.matches(sampleHost) || (p.matches("[data-block]") && !overlayKinds.has(p.dataset.block)));
    const related = flowEls.flatMap((b, i) => (el.contains(b) || b.contains(el) ? [i] : []));
    fixed.push({
      at: at(el),
      r: rect(el),
      overlayRoot: el.matches(overlayRoot),
      topBar: el.matches(topBar),
      host: host ? { at: at(host), tag: host.tagName.toLowerCase(), r: rect(host) } : null,
      related,
    });
  }
  return { flows, fixed };
};

const over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
const sized = (r) => r.width > 1 && r.height > 1;
const escapedHost = (r, hr) => r.left < hr.left - 2 || r.right > hr.right + 2 || r.top < hr.top - 2 || r.bottom > hr.bottom + 2;

const checkHosted = (item, covers) => {
  if (!escapedHost(item.r, item.host.r) && !covers) return [];
  const why = covers ? `covers ${covers.at}` : `escapes ${item.host.at || item.host.tag}`;
  return [{ at: item.at || item.host.at, detail: `position: fixed element inside non-overlay container ${why}` }];
};

const checkFixed = (item, flows) => {
  if (!sized(item.r)) return [];
  const skip = new Set(item.related);
  const covers = flows.find((f) => !skip.has(f.i) && over(item.r, f.r));
  if (item.host) return checkHosted(item, covers);
  if (!item.overlayRoot && !(item.r.top <= 2 && item.topBar) && covers) {
    return [{ at: item.at, detail: `uncontained position: fixed element covers ${covers.at}` }];
  }
  return [];
};

export const rule = "render/fixed-escape";
export const shot = async ({ page }) => {
  const { flows, fixed } = await page.evaluate(COLLECT, SELECTORS);
  const activeFlows = flows.filter((f) => sized(f.r));
  return fixed.flatMap((item) => checkFixed(item, activeFlows));
};
