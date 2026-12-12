/// The rounded bounding box of the first element `sel` matches on `page`, and whether it is an open popover, or null when none matches.
export const box = (page, sel) =>
  page.evaluate((sel) => {
    const e = document.querySelector(sel);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width), height: Math.round(r.height), open: e.matches(":popover-open") };
  }, sel);
