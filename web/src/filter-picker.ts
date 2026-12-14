import type { FilterClause, FilterField, FilterOp, Table } from "./gen/types.ts";
import { defaultOp, facetCounts, opLabel, opsFor, optionTones, parseFilterBool, parseFilterNumber, tableFilterFields, upsertClause } from "./core/kind/filter.ts";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const SIGNS: Record<string, string> = { THB: "฿", USD: "$", EUR: "€" };

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids);
  return e;
};

const btn = (cls: string, text: string, label?: string): HTMLButtonElement => {
  const b = Object.assign(h("button", cls, text), { type: "button" });
  if (label) b.setAttribute("aria-label", label);
  return b;
};

type FilterPickerOptions = {
  home: HTMLElement;
  opener: HTMLElement;
  fields: readonly FilterField[];
  active: readonly FilterClause[];
  initial?: { field: FilterField; clause?: FilterClause; index?: number };
  counts?: (field: FilterField) => Map<string, number>;
  tones?: (field: FilterField) => Map<string, string>;
  onApply: (clause: FilterClause, editIndex?: number) => void;
  onRemove?: (editIndex: number) => void;
};

type Draft = { op: FilterOp; picks: Set<string>; a: string; b: string };

function initDraft(field: FilterField, clause?: FilterClause): Draft {
  const op = clause?.op ?? defaultOp(field);
  const vals = clause?.values ?? [];
  const picks = new Set(vals);
  if (field.kind === "bool" && !vals.length) picks.add("true");
  return { op, picks, a: vals[0] ?? "", b: vals[1] ?? "" };
}

const usesOptions = (field: FilterField, op: FilterOp) => (field.kind === "pick" || (field.kind === "text" && (op === "is" || op === "is_not"))) && (field.options?.length ?? 0) > 0;

function rangeError(field: FilterField, a: string, b: string): string | null {
  if (!a || !b) return "Enter both start and end values.";
  if (field.kind === "number") {
    const na = parseFilterNumber(a);
    const nb = parseFilterNumber(b);
    if (na === null || nb === null) return "Enter valid numbers.";
    return na > nb ? "Minimum must be ≤ maximum." : null;
  }
  if (field.kind !== "date") return null;
  if (!ISO.test(a) || !ISO.test(b)) return "Use YYYY-MM-DD dates.";
  return a > b ? "Start date must be ≤ end date." : null;
}

function buildRange(field: FilterField, d: Draft): { clause?: FilterClause; err?: string } {
  const a = d.a.trim();
  const b = d.b.trim();
  const err = rangeError(field, a, b);
  return err ? { err } : { clause: { field: field.id, op: "between", values: [a, b] } };
}

function buildClause(field: FilterField, d: Draft): { clause?: FilterClause; err?: string } {
  const op = d.op;
  if (field.kind === "bool") {
    const v = [...d.picks][0] ?? "true";
    return parseFilterBool(v) === null ? { err: "Choose yes or no." } : { clause: { field: field.id, op, values: [v] } };
  }
  if (usesOptions(field, op)) {
    const values = [...d.picks].filter((v) => v.trim() !== "");
    return values.length ? { clause: { field: field.id, op, values } } : { err: "Select at least one option." };
  }
  if (op === "between") return buildRange(field, d);
  const v = d.a.trim();
  if (!v) return { err: "Enter a value." };
  if (field.kind === "number" && parseFilterNumber(v) === null) return { err: "Enter a valid number." };
  if (field.kind === "date" && !ISO.test(v)) return { err: "Use a YYYY-MM-DD date." };
  return { clause: { field: field.id, op, values: [v] } };
}

function renderFieldStep(pop: HTMLElement, fields: readonly FilterField[], onPick: (f: FilterField) => void, onClose: () => void) {
  const grab = h("span", "fbp-grab");
  grab.setAttribute("aria-hidden", "true");
  const close = btn("fbp-close", "×", "Close");
  close.onclick = onClose;
  const hd = h("div", "fbp-hd", h("span", "fbp-title", "Add filter"), close);
  const search = Object.assign(h("input", "fbp-search"), { type: "search", placeholder: "Search fields" });
  search.setAttribute("aria-label", "Search fields");
  const list = h("div", "fbp-list");
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", "Filter fields");
  let shown: FilterField[] = [...fields];
  let sel = 0;
  const drawList = () => {
    const q = search.value.trim().toLowerCase();
    shown = fields.filter((f) => !q || f.label.toLowerCase().includes(q) || f.id.toLowerCase().includes(q));
    sel = Math.max(0, Math.min(sel, Math.max(0, shown.length - 1)));
    list.replaceChildren(
      ...shown.map((f, i) => {
        const b = btn("fbp-fld", "");
        b.setAttribute("role", "option");
        b.setAttribute("aria-selected", String(i === sel));
        b.append(h("span", "", f.label), h("span", "fbp-fld-kind", f.kind));
        b.onclick = () => onPick(f);
        return b;
      }),
    );
  };
  search.oninput = () => ((sel = 0), drawList());
  const onKey = (e: KeyboardEvent, focusOption: boolean) => {
    if (e.key === "ArrowDown" && shown.length) {
      e.preventDefault();
      sel = (sel + 1) % shown.length;
      drawList();
      if (focusOption) list.querySelectorAll<HTMLElement>(".fbp-fld")[sel]?.focus();
    } else if (e.key === "ArrowUp" && shown.length) {
      e.preventDefault();
      sel = (sel - 1 + shown.length) % shown.length;
      drawList();
      if (focusOption) list.querySelectorAll<HTMLElement>(".fbp-fld")[sel]?.focus();
    } else if (e.key === "Enter") {
      const picked = shown[sel];
      if (picked) {
        e.preventDefault();
        onPick(picked);
      }
    }
  };
  search.onkeydown = (e) => onKey(e, false);
  list.onkeydown = (e) => onKey(e, true);
  drawList();
  pop.replaceChildren(grab, hd, ...(fields.length > 4 ? [search] : []), list);
  (fields.length > 4 ? search : list.querySelector<HTMLElement>(".fbp-fld"))?.focus();
}

function renderOptionsBody(field: FilterField, d: Draft, opts: FilterPickerOptions, sync: () => void): HTMLElement[] {
  const all = field.options ?? [];
  const counts = opts.counts?.(field);
  const tones = opts.tones?.(field);
  const search = Object.assign(h("input", "fbp-search"), { type: "search", placeholder: `Search ${field.label.toLowerCase()}` });
  search.setAttribute("aria-label", `Search ${field.label}`);
  const list = h("div", "fbp-list");
  const draw = () => {
    const q = search.value.trim().toLowerCase();
    const kept = all.filter((o) => !q || o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q));
    list.replaceChildren(
      ...kept.map((o) => {
        const on = d.picks.has(o.value);
        const ck = Object.assign(h("input", ""), { type: "checkbox", checked: on });
        ck.setAttribute("aria-label", o.label);
        const tone = tones?.get(o.value) ?? tones?.get(o.label);
        const cnt = counts?.get(o.value) ?? counts?.get(o.label);
        const row = h(
          "label",
          `fbp-opt${on ? " on" : ""}`,
          ck,
          ...(tone ? [h("span", `fbp-dot ${tone}`)] : []),
          h("span", "fbp-lbl", o.label),
          ...(cnt !== undefined ? [h("span", "fbp-cnt", String(cnt))] : []),
        );
        ck.onchange = () => {
          if (ck.checked) d.picks.add(o.value);
          else d.picks.delete(o.value);
          row.classList.toggle("on", ck.checked);
          sync();
        };
        return row;
      }),
    );
  };
  search.oninput = draw;
  draw();
  return [...(all.length > 6 ? [search] : []), list];
}

function renderInputsBody(field: FilterField, d: Draft, sync: () => void, submit: () => void): HTMLElement[] {
  if (field.kind === "bool") {
    const box = h("div", "fbp-bool");
    const draw = () => {
      box.replaceChildren(
        ...(["true", "false"] as const).map((v) => {
          const b = btn("fbp-op", v === "true" ? "Yes" : "No");
          b.setAttribute("aria-pressed", String(d.picks.has(v)));
          b.onclick = () => ((d.picks = new Set([v])), draw(), sync());
          return b;
        }),
      );
    };
    draw();
    return [box];
  }
  const wrap = h("div", "fbp-inputs");
  const sign = field.currency ? (SIGNS[field.currency] ?? field.currency) : "";
  const unit = field.unit ?? "";
  const mk = (val: string, ph: string, aria: string, set: (s: string) => void) => {
    const i = Object.assign(h("input", "fbp-in"), {
      type: field.kind === "date" ? "date" : "text",
      inputMode: field.kind === "number" ? "decimal" : "text",
      value: val,
      placeholder: ph,
    });
    i.setAttribute("aria-label", aria);
    i.oninput = () => (set(i.value), sync());
    i.onkeydown = (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      submit();
    };
    return h("div", "fbp-row", ...(sign ? [h("span", "fbp-unit", sign)] : []), i, ...(unit ? [h("span", "fbp-unit", unit)] : []));
  };
  if (d.op === "between") {
    wrap.append(
      mk(d.a, field.kind === "date" ? "YYYY-MM-DD" : "Min", `${field.label} minimum`, (s) => (d.a = s)),
      mk(d.b, field.kind === "date" ? "YYYY-MM-DD" : "Max", `${field.label} maximum`, (s) => (d.b = s)),
    );
  } else {
    const hint = d.op === "contains" ? "Contains…" : "Value";
    const ph = field.kind === "date" ? "YYYY-MM-DD" : hint;
    wrap.append(mk(d.a, ph, field.label, (s) => (d.a = s)));
  }
  return [wrap];
}

function valueHeader(field: FilterField, onBack: (() => void) | null, onClose: () => void): [HTMLElement, HTMLElement] {
  const grab = h("span", "fbp-grab");
  grab.setAttribute("aria-hidden", "true");
  const close = btn("fbp-close", "×", "Close");
  close.onclick = onClose;
  const back = onBack ? btn("fbp-back", "‹ Fields", "Back to fields") : null;
  if (back && onBack) back.onclick = onBack;
  return [grab, h("div", "fbp-hd", ...(back ? [back] : []), h("span", "fbp-title", field.label), close)];
}

function renderValueStep(
  pop: HTMLElement,
  field: FilterField,
  clause: FilterClause | undefined,
  editIndex: number | undefined,
  opts: FilterPickerOptions,
  onBack: (() => void) | null,
  onClose: () => void,
) {
  const d = initDraft(field, clause);
  const ops = opsFor(field);
  const [grab, hd] = valueHeader(field, onBack, onClose);
  const opSeg = h("div", "fbp-seg");
  opSeg.setAttribute("role", "group");
  opSeg.setAttribute("aria-label", "Operator");
  const opRow = h("div", "fbp-ops", h("span", "fbp-ops-lbl", "Operator"), opSeg);
  const bodyHost = h("div", "");
  bodyHost.style.display = "contents";
  const errEl = h("p", "fbp-err");
  const applyBtn = btn("fbp-btn fbp-primary", "Apply");
  const remBtn = editIndex !== undefined && opts.onRemove ? btn("fbp-btn", "Remove") : null;
  if (remBtn && editIndex !== undefined && opts.onRemove) {
    remBtn.onclick = () => (onClose(), opts.onRemove?.(editIndex));
  }
  const sync = () => {
    const res = buildClause(field, d);
    applyBtn.disabled = !res.clause;
    errEl.textContent = res.err && (d.a || d.b || d.picks.size) ? res.err : "";
    errEl.hidden = !errEl.textContent;
  };
  const submit = () => {
    const res = buildClause(field, d);
    if (!res.clause) {
      errEl.textContent = res.err ?? "Invalid filter.";
      errEl.hidden = false;
      return;
    }
    onClose();
    opts.onApply(res.clause, editIndex);
  };
  applyBtn.onclick = submit;
  const drawBody = () => {
    opSeg.replaceChildren(
      ...ops.map((o) => {
        const b = btn("fbp-op", opLabel(o));
        b.setAttribute("aria-pressed", String(o === d.op));
        b.onclick = () => ((d.op = o), drawBody());
        return b;
      }),
    );
    bodyHost.replaceChildren(...(usesOptions(field, d.op) ? renderOptionsBody(field, d, opts, sync) : renderInputsBody(field, d, sync, submit)));
    sync();
  };
  drawBody();
  const ft = h("div", "fbp-ft", ...(remBtn ? [remBtn] : [h("span", "")]), applyBtn);
  pop.replaceChildren(grab, hd, ...(ops.length > 1 ? [opRow] : []), bodyHost, errEl, ft);
  (bodyHost.querySelector<HTMLElement>("input, button") ?? applyBtn).focus();
}

function positionPicker(pop: HTMLElement, opener: HTMLElement) {
  if (matchMedia("(max-width: 599px)").matches) return;
  const a = opener.getBoundingClientRect();
  const { width: w, height: t } = pop.getBoundingClientRect();
  const gap = 4;
  const below = a.bottom + gap + t <= innerHeight - 8;
  const top = below ? a.bottom + gap : Math.max(8, a.top - gap - t);
  const left = Math.max(8, Math.min(a.left, innerWidth - w - 8));
  pop.style.top = `${top}px`;
  pop.style.left = `${left}px`;
}

function openFilterPicker(opts: FilterPickerOptions): void {
  const prev = opts.home.querySelector<HTMLElement>(":scope > .fbp");
  if (prev) prev.hidePopover?.();
  if (!opts.fields.length) return;
  const pop = Object.assign(h("div", "fbp"), { popover: "auto" });
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", opts.initial ? `Edit ${opts.initial.field.label} filter` : "Add filter");
  opts.home.querySelectorAll<HTMLElement>(".fbc.editing").forEach((c) => c.classList.remove("editing"));
  const chip = opts.opener.closest<HTMLElement>(".fbc");
  const finish = () => {
    chip?.classList.remove("editing");
    opts.opener.setAttribute("aria-expanded", "false");
  };
  const close = () => {
    finish();
    pop.hidePopover();
  };
  opts.home.append(pop);
  chip?.classList.add("editing");
  opts.opener.setAttribute("aria-expanded", "true");
  pop.addEventListener("toggle", () => {
    if (pop.matches(":popover-open")) return;
    finish();
    pop.remove();
    if (opts.opener.isConnected) opts.opener.focus();
  });
  const showField = (field: FilterField, clause?: FilterClause, editIndex?: number, allowBack = false) => {
    renderValueStep(pop, field, clause, editIndex, opts, allowBack ? () => renderFieldStep(pop, opts.fields, (f) => showField(f, undefined, undefined, true), close) : null, close);
    positionPicker(pop, opts.opener);
  };
  pop.showPopover();
  if (opts.initial) {
    showField(opts.initial.field, opts.initial.clause, opts.initial.index, false);
  } else if (opts.fields.length === 1 && opts.fields[0]) {
    showField(opts.fields[0], undefined, undefined, false);
  } else {
    renderFieldStep(pop, opts.fields, (f) => showField(f, undefined, undefined, true), close);
    positionPicker(pop, opts.opener);
  }
}

/// Common options shared by the DOM and React structured Filter Bar renderers.
export type FilterBarBase = {
  fields: readonly FilterField[];
  active: readonly FilterClause[];
  query?: string;
  showSearch?: boolean;
  searchPlaceholder?: string;
  standalone?: boolean;
  action?: string;
  label?: string;
  countText?: string;
  thai?: boolean;
  counts?: (field: FilterField) => Map<string, number>;
  tones?: (field: FilterField) => Map<string, string>;
  onChange: (next: FilterClause[]) => void;
  onClear?: () => void;
};

/// Moves focus to the next chip remove button (or `+ Add filter`) after removing a chip.
export function focusAfterRemove(home: HTMLElement | null, removedIndex: number): void {
  queueMicrotask(() => {
    if (!home) return;
    const xs = Array.from(home.querySelectorAll<HTMLElement>(".fbc-x"));
    const target = xs[removedIndex] ?? xs[removedIndex - 1] ?? home.querySelector<HTMLElement>(".fb-add");
    target?.focus();
  });
}

/// Opens the filter picker in "add" mode from a `+ Add filter` button.
export function openAddPicker(
  home: HTMLElement | null,
  opener: HTMLElement,
  opts: Pick<FilterBarBase, "fields" | "active" | "counts" | "tones" | "onChange">,
): void {
  if (!home) return;
  openFilterPicker({
    home,
    opener,
    fields: opts.fields,
    active: opts.active,
    ...(opts.counts ? { counts: opts.counts } : {}),
    ...(opts.tones ? { tones: opts.tones } : {}),
    onApply: (clause) => opts.onChange(upsertClause(opts.active, clause)),
  });
}

/// Opens the filter picker in "edit" mode for an existing filter chip.
export function openEditPicker(
  home: HTMLElement | null,
  opener: HTMLElement,
  opts: Pick<FilterBarBase, "fields" | "active" | "counts" | "tones" | "onChange">,
  field: FilterField,
  clause: FilterClause,
  index: number,
): void {
  if (!home) return;
  openFilterPicker({
    home,
    opener,
    fields: opts.fields,
    active: opts.active,
    initial: { field, clause, index },
    ...(opts.counts ? { counts: opts.counts } : {}),
    ...(opts.tones ? { tones: opts.tones } : {}),
    onApply: (next, editIndex) => {
      if (editIndex === undefined) opts.onChange(upsertClause(opts.active, next));
      else opts.onChange(opts.active.map((c, i) => (i === editIndex ? next : c)));
    },
    onRemove: (editIndex) => {
      opts.onChange(opts.active.filter((_, i) => i !== editIndex));
      focusAfterRemove(home, editIndex);
    },
  });
}

/// Builds the common table filter-bar metadata (fields, locale, counts, tones) for DOM and React tables.
export function tableFilterSetup(
  b: Table,
  lang: string | null | undefined,
  active: readonly FilterClause[],
  query: string,
): { fields: FilterField[]; thai: boolean; counts: (f: FilterField) => Map<string, number>; tones: (f: FilterField) => Map<string, string> } {
  const fields = tableFilterFields(b);
  const thai = lang === "th";
  const counts = (f: FilterField) => facetCounts(b, f, fields, active, query, thai);
  const tones = (f: FilterField) => optionTones(b, f);
  return { fields, thai, counts, tones };
}

/// Applies a table search input change with 250 ms debounce for server-driven filters.
export function applyTableSearch(
  b: Table,
  st: { q: string; filters: FilterClause[]; qTimer?: ReturnType<typeof setTimeout> },
  value: string,
  draw: () => void,
  send: (action: string, values: Record<string, unknown>) => void,
): void {
  st.q = value;
  clearTimeout(st.qTimer);
  const act = b.filters?.action;
  if (act) {
    if (!st.q) send(act, { query: "", filters: st.filters });
    else st.qTimer = setTimeout(() => send(act, { query: st.q, filters: st.filters }), 250);
  }
  draw();
}

/// Immediately flushes a server-driven table search when Enter is pressed.
export function submitTableSearchOnEnter(
  key: string,
  b: Table,
  st: { q: string; filters: FilterClause[]; qTimer?: ReturnType<typeof setTimeout> },
  send: (action: string, values: Record<string, unknown>) => void,
): void {
  if (key === "Enter" && b.filters?.action) {
    clearTimeout(st.qTimer);
    send(b.filters.action, { query: st.q, filters: st.filters });
  }
}

