import type { ChangeEvent, KeyboardEvent, MouseEvent, ReactNode, RefObject } from "react";
import type { FilterClause, FilterField, Table } from "../../src/core/index.ts";
import { formatClauseValues, nextCompatibleOp, opLabel, opsFor } from "../../src/core/kind/filter.ts";
import { type FilterBarBase, focusAfterRemove, openAddPicker, openEditPicker, tableFilterSetup } from "../../src/filter-picker.ts";
import type { Ctx } from "./act.ts";
import { btn } from "./draw.ts";
import { type Attrs, h } from "./h.ts";

/// Configuration for rendering a structured facet Filter Bar in the React renderer.
export type ReactFilterBarOptions = FilterBarBase & {
  home: RefObject<HTMLElement | null>;
  rootAttrs?: Attrs;
  onQuery?: (q: string) => void;
  onSearchEnter?: () => void;
};

function addFilterButton(opts: Pick<ReactFilterBarOptions, "home" | "fields" | "active" | "counts" | "tones" | "onChange">): ReactNode {
  const onClick = (e: MouseEvent<HTMLButtonElement>) => openAddPicker(opts.home.current, e.currentTarget, opts);
  return h("button", "fb-add", { key: "fb-add", type: "button", "aria-haspopup": "dialog", "aria-expanded": "false", onClick }, "+ Add filter");
}

function renderChip(opts: ReactFilterBarOptions, field: FilterField, clause: FilterClause, index: number): ReactNode {
  const [shortVal, fullVal] = formatClauseValues(field, clause, opts.thai);
  const nextOp = nextCompatibleOp(field, clause);
  const edit = (opener: HTMLElement) => openEditPicker(opts.home.current, opener, opts, field, clause, index);
  const onOp = (e: MouseEvent<HTMLButtonElement>) => {
    if (nextOp) opts.onChange(opts.active.map((c, i) => (i === index ? nextOp : c)));
    else if (opsFor(field).length > 1) edit(e.currentTarget);
  };
  const onRemove = () => {
    opts.onChange(opts.active.filter((_, i) => i !== index));
    focusAfterRemove(opts.home.current, index);
  };
  const xAttrs = { "aria-label": `Remove ${field.label} filter`, onClick: onRemove };
  const xBtn = opts.action ? btn("×", "fbc-x", undefined, opts.action, xAttrs) : h("button", "fbc-x", { type: "button", ...xAttrs }, "×");
  return h(
    "span",
    "fbc",
    {
      key: `${clause.field}:${clause.op}:${index}`,
      role: "group",
      "aria-label": `Filter: ${field.label} ${opLabel(clause.op)} ${fullVal}`,
      "data-field": clause.field,
      "data-op": clause.op,
    },
    h("span", "fbc-f", null, field.label),
    h("button", "fbc-op", { type: "button", disabled: !nextOp && opsFor(field).length < 2, "aria-label": `${field.label} operator: ${opLabel(clause.op)}`, onClick: onOp }, opLabel(clause.op)),
    h("button", "fbc-v", { type: "button", title: fullVal, "aria-label": `Edit ${field.label} filter: ${fullVal}`, "aria-haspopup": "dialog", "aria-expanded": "false", onClick: (e: MouseEvent<HTMLButtonElement>) => edit(e.currentTarget) }, shortVal),
    xBtn,
  );
}

/// Renders a structured facet Filter Bar React region with chips, `+ Add filter`, optional search, and `Clear all`.
export function filterBar(opts: ReactFilterBarOptions): ReactNode {
  const chips = opts.active.map((clause, index) => {
    const field = opts.fields.find((f) => f.id === clause.field);
    return field ? renderChip(opts, field, clause, index) : null;
  }).filter(Boolean);
  const hasAny = opts.active.length > 0 || (opts.query ?? "").length > 0;
  const searchEl = opts.showSearch
    ? h("input", "fb-q", {
        key: "fb-q",
        type: "search",
        value: opts.query ?? "",
        placeholder: opts.searchPlaceholder ?? "Search…",
        "aria-label": opts.searchPlaceholder ?? "Filter search",
        onChange: (e: ChangeEvent<HTMLInputElement>) => opts.onQuery?.(e.target.value),
        onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
          if (e.key === "Enter") opts.onSearchEnter?.();
        },
      })
    : null;
  const onClear = () => (opts.onClear ? opts.onClear() : opts.onChange([]));
  const clearAll = () => (opts.action ? btn("Clear all", "fb-clr", undefined, opts.action, { key: "fb-clr", onClick: onClear }) : h("button", "fb-clr", { key: "fb-clr", type: "button", onClick: onClear }, "Clear all"));
  const clr = hasAny ? clearAll() : null;
  const trail = opts.countText || clr ? h("div", "fb-trail", { key: "fb-trail" }, opts.countText ? h("span", "fb-cnt", null, opts.countText) : null, clr) : null;
  return h(
    "div",
    opts.standalone ? "fb fb-standalone as-surface" : "fb",
    { key: "fb", role: "region", "aria-label": opts.label ?? "Filters", ...opts.rootAttrs },
    searchEl,
    chips.length ? h("div", "fb-rail", { key: "fb-rail" }, ...chips) : null,
    h("div", "fb-acts", { key: "fb-acts" }, opts.fields.length ? addFilterButton(opts) : null, trail),
  );
}

/// Builds inline `+ Add filter` trigger (when 0 active) or `.fb` strip (when 1+ active) for a React `Table`.
export function tableFilterUi(
  b: Table,
  cx: Ctx,
  home: RefObject<HTMLElement | null>,
  active: readonly FilterClause[],
  query: string,
  sel: number,
  n: number,
  onChange: (next: FilterClause[]) => void,
  onClear: () => void,
): { inline?: ReactNode; strip?: ReactNode } {
  const setup = tableFilterSetup(b, cx.locale.lang, active, query);
  if (sel > 0 || !setup.fields.length) return {};
  if (!active.length) return n ? { inline: addFilterButton({ home, ...setup, active, onChange }) } : {};
  return { strip: filterBar({ home, ...setup, active, query, ...(b.filters?.action ? { action: b.filters.action } : {}), label: `${b.title ?? "Table"} filters`, onChange, onClear }) };
}
