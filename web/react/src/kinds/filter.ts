import { useContext, useRef, useState } from "react";
import type { Filter, FilterClause } from "../../../src/core/index.ts";
import { filterStateEntries } from "../../../src/core/kind/filter.ts";
import { type Ctx, Cx } from "../act.ts";
import type { V } from "../draw.ts";
import { filterBar } from "../filter-bar.ts";

const sig = (b: Filter) => JSON.stringify([b.active ?? [], b.query ?? ""]);

const notifier = (b: Filter, cx: Ctx) => (nextActive: FilterClause[], nextQ: string, fireAction: boolean) => {
  if (b.name) for (const [k, v] of Object.entries(filterStateEntries(b.name, b.fields, nextActive, nextQ))) cx.put(k, v);
  if (fireAction && b.action) void cx.act({ action: b.action, block: b.id, values: { query: nextQ, filters: nextActive } });
};

/// Renders a standalone structured facet Filter Bar block (`type: "filter"`) in React.
export function filter({ b, hooks }: V<Filter>) {
  const cx = useContext(Cx);
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [seen, setSeen] = useState(() => sig(b));
  const [active, setActive] = useState<FilterClause[]>(() => (b.active ?? []).map((c) => ({ ...c, values: [...c.values] })));
  const [q, setQ] = useState<string>(() => b.query ?? "");

  const curSig = sig(b);
  if (curSig !== seen) {
    setSeen(curSig);
    setActive((b.active ?? []).map((c) => ({ ...c, values: [...c.values] })));
    setQ(b.query ?? "");
  }

  const notify = notifier(b, cx);
  const onChange = (next: FilterClause[]) => (setActive(next), notify(next, q, true));

  const onQuery = (nextQ: string) => {
    setQ(nextQ);
    clearTimeout(timer.current);
    if (b.name) notify(active, nextQ, false);
    if (!nextQ) notify(active, nextQ, true);
    else if (b.action) timer.current = setTimeout(() => notify(active, nextQ, true), 250);
  };

  const onSearchEnter = () => (clearTimeout(timer.current), notify(active, q, true));
  const onClear = () => (clearTimeout(timer.current), setActive([]), setQ(""), notify([], "", true));
  return filterBar({
    home: box,
    rootAttrs: { ...hooks, ref: box },
    fields: b.fields,
    active,
    query: q,
    showSearch: b.search !== false,
    ...(b.placeholder ? { searchPlaceholder: b.placeholder } : {}),
    ...(b.action ? { action: b.action } : {}),
    label: "Filters",
    ...(b.count ? { countText: b.count } : {}),
    standalone: true,
    thai: cx.locale.lang === "th",
    onChange,
    onQuery,
    onSearchEnter,
    onClear,
  });
}
