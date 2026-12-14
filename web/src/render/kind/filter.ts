import type { Filter, FilterClause } from "../../gen/types.ts";
import { filterStateEntries } from "../../core/kind/filter.ts";
import type { Ctx } from "../ctx.ts";
import { el } from "../dom.ts";
import { filterBar } from "../filter-bar.ts";

type St = { active: FilterClause[]; q: string; seen: string };
const states = new Map<string, St>();

const sig = (b: Filter) => JSON.stringify([b.active ?? [], b.query ?? ""]);

function state(b: Filter): St {
  const key = String(b.id ?? b.name ?? "");
  const s = sig(b);
  const prev = key ? states.get(key) : undefined;
  if (prev && prev.seen === s) return prev;
  const next: St = { active: (b.active ?? []).map((c) => ({ ...c, values: [...c.values] })), q: b.query ?? "", seen: s };
  if (key) states.set(key, next);
  return next;
}

type Clock = { timer?: ReturnType<typeof setTimeout> };

function searchInput(b: Filter, st: St): HTMLInputElement {
  const q = Object.assign(el("input", "fb-q"), { type: "search", value: st.q, placeholder: b.placeholder ?? "Search…" });
  q.setAttribute("aria-label", b.placeholder ?? "Filter search");
  return q;
}

const notifier = (b: Filter, c: Ctx, box: HTMLElement, st: St) => (fireAction: boolean) => {
  if (b.name) box.dispatchEvent(new CustomEvent("filterstate", { bubbles: true, detail: filterStateEntries(b.name, b.fields, st.active, st.q) }));
  if (fireAction && b.action) void c.act({ action: b.action, block: b.id, values: { query: st.q, filters: st.active } });
};

function wireSearch(q: HTMLInputElement, b: Filter, st: St, clock: Clock, notify: (fire: boolean) => void, draw: () => void): void {
  q.oninput = () => {
    const had = !!st.q;
    st.q = q.value;
    clearTimeout(clock.timer);
    if (b.name) notify(false);
    if (!st.q) notify(true);
    else if (b.action) clock.timer = setTimeout(() => notify(true), 250);
    if (had !== !!st.q) draw();
  };
  q.onkeydown = (e) => {
    if (e.key !== "Enter") return;
    clearTimeout(clock.timer);
    notify(true);
  };
}

/// Renders a standalone structured facet Filter Bar block (`type: "filter"`).
export function filter(b: Filter, c: Ctx): HTMLElement {
  const box = el("div", "fb fb-standalone as-surface");
  const st = state(b);
  const thai = c.locale?.lang === "th";
  const showSearch = b.search !== false;
  const qInput = searchInput(b, st);
  const clock: Clock = {};
  const notify = notifier(b, c, box, st);

  const draw = () => {
    const focused = document.activeElement === qInput;
    filterBar(
      {
        home: box,
        fields: b.fields,
        active: st.active,
        query: st.q,
        showSearch,
        searchInput: qInput,
        standalone: true,
        ...(b.action ? { action: b.action } : {}),
        label: "Filters",
        ...(b.count ? { countText: b.count } : {}),
        thai,
        onChange: (next) => {
          st.active = next;
          draw();
          notify(true);
        },
        onClear: () => {
          clearTimeout(clock.timer);
          st.active = [];
          st.q = qInput.value = "";
          draw();
          notify(true);
        },
      },
      box,
    );
    if (focused) qInput.focus();
  };

  wireSearch(qInput, b, st, clock, notify, draw);
  draw();
  return box;
}
