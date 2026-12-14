import type { FilterClause, FilterField, Table } from "../gen/types.ts";
import { formatClauseValues, nextCompatibleOp, opLabel, opsFor } from "../core/kind/filter.ts";
import { applyTableSearch, type FilterBarBase, focusAfterRemove, openAddPicker, openEditPicker, submitTableSearchOnEnter, tableFilterSetup } from "../filter-picker.ts";
import type { Ctx } from "./ctx.ts";
import { btn, el, h } from "./dom.ts";

/// Configuration for rendering a structured facet Filter Bar in the DOM renderer.
export type FilterBarOptions = FilterBarBase & {
  home: HTMLElement;
  searchInput?: HTMLInputElement;
  onQuery?: (q: string, immediate: boolean) => void;
};

function addFilterButton(opts: Pick<FilterBarOptions, "home" | "fields" | "active" | "counts" | "tones" | "onChange">): HTMLButtonElement {
  const b = Object.assign(h("button", "fb-add", "+ Add filter"), { type: "button" });
  b.setAttribute("aria-haspopup", "dialog");
  b.setAttribute("aria-expanded", "false");
  b.onclick = () => openAddPicker(opts.home, b, opts);
  return b;
}

function renderChip(opts: FilterBarOptions, field: FilterField, clause: FilterClause, index: number): HTMLElement {
  const [shortVal, fullVal] = formatClauseValues(field, clause, opts.thai);
  const chip = el("span", "fbc");
  chip.setAttribute("role", "group");
  chip.setAttribute("aria-label", `Filter: ${field.label} ${opLabel(clause.op)} ${fullVal}`);
  chip.dataset["field"] = clause.field;
  chip.dataset["op"] = clause.op;
  const fSpan = h("span", "fbc-f", field.label);
  const nextOp = nextCompatibleOp(field, clause);
  const opEl = Object.assign(h("button", "fbc-op", opLabel(clause.op)), { type: "button", disabled: !nextOp && opsFor(field).length < 2 });
  opEl.setAttribute("aria-label", `${field.label} operator: ${opLabel(clause.op)}`);
  opEl.onclick = () => {
    if (nextOp) opts.onChange(opts.active.map((c, i) => (i === index ? nextOp : c)));
    else if (opsFor(field).length > 1) openEditPicker(opts.home, opEl, opts, field, clause, index);
  };
  const valBtn = Object.assign(h("button", "fbc-v", shortVal), { type: "button", title: fullVal });
  valBtn.setAttribute("aria-label", `Edit ${field.label} filter: ${fullVal}`);
  valBtn.setAttribute("aria-haspopup", "dialog");
  valBtn.setAttribute("aria-expanded", "false");
  valBtn.onclick = () => openEditPicker(opts.home, valBtn, opts, field, clause, index);
  const xBtn = opts.action ? btn("×", "fbc-x", undefined, opts.action) : Object.assign(h("button", "fbc-x", "×"), { type: "button" });
  xBtn.setAttribute("aria-label", `Remove ${field.label} filter`);
  xBtn.onclick = () => {
    opts.onChange(opts.active.filter((_, i) => i !== index));
    focusAfterRemove(opts.home, index);
  };
  chip.append(fSpan, opEl, valBtn, xBtn);
  return chip;
}

/// Renders a structured facet Filter Bar DOM region with chips, `+ Add filter`, optional search, and `Clear all`.
export function filterBar(opts: FilterBarOptions, target?: HTMLElement): HTMLElement {
  const bar = target ?? el("div", opts.standalone ? "fb fb-standalone as-surface" : "fb");
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", opts.label ?? "Filters");
  const kids: HTMLElement[] = [];
  if (opts.showSearch && opts.searchInput) kids.push(opts.searchInput);
  const rail = el("div", "fb-rail");
  opts.active.forEach((clause, index) => {
    const field = opts.fields.find((f) => f.id === clause.field);
    if (field) rail.append(renderChip(opts, field, clause, index));
  });
  if (rail.childElementCount) kids.push(rail);
  const acts = el("div", "fb-acts");
  if (opts.fields.length) acts.append(addFilterButton(opts));
  const trail = el("div", "fb-trail");
  if (opts.countText) trail.append(h("span", "fb-cnt", opts.countText));
  const hasAny = opts.active.length > 0 || (opts.query ?? "").length > 0;
  if (hasAny) {
    const clr = opts.action ? btn("Clear all", "fb-clr", undefined, opts.action) : Object.assign(h("button", "fb-clr", "Clear all"), { type: "button" });
    clr.onclick = () => (opts.onClear ? opts.onClear() : opts.onChange([]));
    trail.append(clr);
  }
  if (trail.childElementCount) acts.append(trail);
  kids.push(acts);
  bar.replaceChildren(...kids);
  return bar;
}

/// Builds inline `+ Add filter` button (when 0 active) or `.fb` strip (when 1+ active) for a `Table`.
export function tableFilterUi(
  b: Table,
  c: Ctx,
  home: HTMLElement,
  active: readonly FilterClause[],
  query: string,
  sel: number,
  n: number,
  onChange: (next: FilterClause[]) => void,
  onClear: () => void,
): { inline?: HTMLButtonElement; strip?: HTMLElement } {
  const setup = tableFilterSetup(b, c.locale?.lang, active, query);
  if (sel > 0 || !setup.fields.length) return {};
  if (!active.length) return n ? { inline: addFilterButton({ home, ...setup, active, onChange }) } : {};
  return { strip: filterBar({ home, ...setup, active, query, ...(b.filters?.action ? { action: b.filters.action } : {}), label: `${b.title ?? "Table"} filters`, onChange, onClear }) };
}

/// Wires search input events on a table, with 250 ms debounce and immediate Enter/Clear for server-driven filters.
export function wireTableSearch(
  q: HTMLInputElement,
  b: Table,
  st: { q: string; filters: FilterClause[]; qTimer?: ReturnType<typeof setTimeout> },
  draw: () => void,
  send: (action: string, values: Record<string, unknown>) => void,
): void {
  q.oninput = () => applyTableSearch(b, st, q.value, draw, send);
  q.onkeydown = (e) => submitTableSearchOnEnter(e.key, b, st, send);
}


