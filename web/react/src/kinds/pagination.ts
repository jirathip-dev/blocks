import { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { type Pagination, pageAt, pageCount, pageFilled, pageOf, pageRange, pageSize, pageWindow } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { out, sends, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";

type At = { page: number; size: number; sized: boolean };

export function pagination({ b, hooks }: V<Pagination>) {
  const cx = useContext(Cx);
  const start = (): At => ({ page: b.page, size: pageSize(b), sized: b.per_page != null });
  const [at, setAt] = useState(start);
  useEffect(() => setAt(start()), [b.page, b.per_page]);
  const nav = useRef<HTMLElement>(null);
  const had = useRef<string | null>(null);
  useLayoutEffect(() => {
    const label = had.current;
    had.current = null;
    if (label == null || !nav.current) return;
    const same = Array.from(nav.current.querySelectorAll<HTMLElement>("[aria-label]")).filter((x) => !x.matches(":disabled"));
    (same.find((x) => x.getAttribute("aria-label") === label) ?? same.find((x) => x.classList.contains("pnb")))?.focus();
  }, [at]);
  const set = (to: At) => {
    const f = document.activeElement;
    had.current = f instanceof HTMLElement && nav.current?.contains(f) ? f.getAttribute("aria-label") : null;
    setAt(to);
    if (b.name) cx.put(b.name, to.page);
  };
  const send = (to: At) => {
    if (b.tap) return cx.tap(pageFilled(b.tap, to.page, to.size));
    if (b.action) return void cx.act({ action: b.action, block: b.id, values: { ...b.values, page: to.page, ...(to.sized ? { per_page: to.size } : {}) } });
    set(to);
  };
  const p = { page: at.page, pages: b.pages ?? null, total: b.total ?? null, per_page: at.size };
  const [cur, n] = [pageAt(p), pageCount(p)];
  const go = (page: number): At => ({ ...at, page });
  const link = (to: At, cls: string, label: string, text: string) => {
    const tap = b.tap ? pageFilled(b.tap, to.page, to.size) : null;
    const url = urlOf(tap);
    if (url) return h("a", cls, { "aria-label": label, ...out(url) }, text);
    return h("button", cls, { type: "button", "aria-label": label, "data-action": tap ? sends(tap) : (b.action ?? undefined), onClick: () => send(to) }, text);
  };
  const step = (to: At | null, label: string, text: string) => (to ? link(to, "pnb", label, text) : h("button", "pnb", { type: "button", "aria-label": label, disabled: true }, text));
  const slots = pageWindow(cur, n).map((k, i) => {
    if (k == null) return h("li", "pnz", { key: `g${i}`, "aria-hidden": "true" }, "…");
    return h("li", "", { key: k }, k === cur ? h("span", "pnp", { "aria-current": "page" }, String(k)) : link(go(k), "pnp", `Page ${k}`, String(k)));
  });
  const sizes = b.sizes ?? [];
  const pick = sizes.length
    ? h(
        "label",
        "pns",
        null,
        h("span", "", null, "Per page"),
        h("select", "", { name: "per_page", defaultValue: String(at.size), onChange: (e: { target: HTMLSelectElement }) => send({ page: 1, size: Number(e.target.value), sized: true }) }, ...sizes.map((s) => h("option", "", { key: s, value: String(s) }, String(s)))),
      )
    : null;
  return h(
    "nav",
    "pnv",
    { ...hooks, ref: nav },
    h("span", "pnr", null, pageRange(p)),
    h("div", "pnl", null, step(cur > 1 ? go(cur - 1) : null, "Previous page", "‹"), h("ol", "pnn", null, ...slots), h("span", "pno", null, pageOf(p)), step(cur < n ? go(cur + 1) : null, "Next page", "›")),
    pick,
  );
}
