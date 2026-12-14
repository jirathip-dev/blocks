import type { Pagination } from "../../gen/types.ts";

/// One of a pager's seven slots: a page number, or null for a gap.
export type PageSlot = number | null;

/// The seven-slot window over `pages` at `page`: every page when there are seven or fewer, else `1 … 4 5 6 … 20` with the ends fixed.
export function pageWindow(page: number, pages: number): PageSlot[] {
  const n = Math.max(1, pages);
  const cur = Math.min(Math.max(page, 1), n);
  const run = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  if (n <= 7) return run(1, n);
  let mid = run(cur - 1, cur + 1);
  if (cur <= 4) mid = run(2, 5);
  else if (cur >= n - 3) mid = run(n - 4, n - 1);
  const out: PageSlot[] = [1];
  if ((mid[0] ?? 0) > 2) out.push(null);
  out.push(...mid);
  if (out[out.length - 1] !== n - 1) out.push(null);
  out.push(n);
  return out;
}

type Pager = Pick<Pagination, "page" | "pages" | "total" | "per_page">;

/// The items a page holds: `per_page`, else 20.
export const pageSize = (p: Pager): number => (p.per_page != null && p.per_page > 0 ? p.per_page : 20);

/// How many pages: `pages`, else `total` over the page size, at least 1.
export const pageCount = (p: Pager): number => Math.max(1, p.pages ?? (p.total != null ? Math.ceil(p.total / pageSize(p)) : 1));

/// The current page, inside `1..=pageCount`.
export const pageAt = (p: Pager): number => Math.min(Math.max(p.page, 1), pageCount(p));

/// The compact readout, `Page 5 of 20`.
export const pageOf = (p: Pager): string => `Page ${pageAt(p)} of ${pageCount(p)}`;

/// The range readout, `81–100 of 384` with a `total`, else the compact one.
export function pageRange(p: Pager): string {
  if (p.total == null) return pageOf(p);
  if (p.total === 0) return "0 of 0";
  const size = pageSize(p);
  const first = (pageAt(p) - 1) * size + 1;
  return `${Math.min(first, p.total)}–${Math.min(first + size - 1, p.total)} of ${p.total}`;
}

/// `v` with `{page}` and `{per_page}` filled in every string inside it.
export function pageFilled<T>(v: T, page: number, size: number): T;
export function pageFilled(v: unknown, page: number, size: number): unknown {
  if (typeof v === "string") return v.split("{page}").join(String(page)).split("{per_page}").join(String(size));
  if (Array.isArray(v)) return v.map((x) => pageFilled(x, page, size));
  if (typeof v === "object" && v !== null) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pageFilled(x, page, size)]));
  return v;
}
