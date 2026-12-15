import { type KeyboardEvent, useContext, useRef, useState } from "react";
import { type Heat, toneVar } from "../../../src/core/index.ts";
import { NONE, num, peak, peakWord, picked, range, said, step, TONES, th, unit, values } from "../../../src/core/kind/heat.ts";
import { Cx } from "../act.ts";
import { sends, type V } from "../draw.ts";
import { h, styled } from "../h.ts";

type At = [number, number];
type St = { b: Heat; sel: At | null; tab: At; over: At | null };

const same = (a: At | null, ri: number, ci: number) => a?.[0] === ri && a[1] === ci;

function readout(b: Heat, at: At | null, how: string) {
  const row = at && b.grid[at[0]], col = at && b.columns[at[1]];
  if (!at || !row || col === undefined) return [];
  const c = row.cells[at[1]] ?? NONE;
  const n = c.value == null ? null : num(c.value), shown = n === null ? null : n + unit(b);
  const label = c.label && c.label !== n && c.label !== shown ? h("span", "", null, c.label) : null;
  return [how ? h("span", "", null, how) : null, h("span", "at", null, `${row.name} · ${col}`), h("b", "", null, shown ?? "—"), label];
}

function legend(b: Heat) {
  const [min, max] = range(b), vs = values(b), u = b.scale?.unit;
  const under = b.scale?.min != null && vs.some((v) => v < min), over = b.scale?.max != null && vs.some((v) => v > max);
  const marks = [0, 1, 2, 3, 4, 5].filter((i) => b.edges !== "ends" || i === 0 || i === 5);
  const edge = (i: number) => {
    if (i === 5 && over) return "≥";
    return i === 0 && under ? "≤" : "";
  };
  const mark = (i: number) => h("span", "", null, edge(i) + num(min + ((max - min) * i) / 5));
  const ramp = h("div", "ramp", null, ...[1, 2, 3, 4, 5].map((s) => h("i", `s${s}`, null)), h("div", "rx", null, ...marks.map(mark)));
  const gaps = b.grid.some((r) => r.cells.length < b.columns.length || r.cells.some((c) => c.value == null));
  const nd = gaps ? h("span", "nd", null, h("i", "", null), th(b) ? "ไม่มีข้อมูล" : "No data") : null;
  return h("div", "hml", { "aria-label": `Scale ${num(min)} to ${num(max)}${u ? ` ${u}` : ""}` }, u ? h("span", "u", null, u) : null, ramp, nd);
}

export function heat({ b, hooks }: V<Heat>) {
  const cx = useContext(Cx);
  const fresh = (): St => ({ b, sel: picked(b), tab: picked(b) ?? [0, 0], over: null });
  const [mine, setMine] = useState(fresh);
  const st = mine.b === b ? mine : fresh();
  const set = (o: Partial<St>) => setMine((m) => ({ ...(m.b === b ? m : fresh()), ...o }));
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const tone = b.tone && TONES.includes(b.tone) ? ` hk-${b.tone}` : "";
  const tv = toneVar(b.tone, "var(--c)");
  const root = styled(hooks, tv ? { "--k": tv } : undefined);
  const at = st.over ?? st.sel;
  const o = h("div", "hmo", { "aria-live": "polite" }, ...(at ? readout(b, at, "") : readout(b, peak(b), peakWord(b))));
  const title = h("div", "hmt", null, b.title);
  if (!b.grid.some((r) => r.cells.some((c) => c.value != null || c.label != null))) return h("div", `card heat as-surface${tone}`, root, title, o, h("div", "hme", null, b.empty ?? "No data yet"));
  const r = range(b), action = sends(b.tap);
  const cell = (row: Heat["grid"][number], ri: number, col: string, ci: number) => {
    const c = row.cells[ci] ?? NONE;
    const on = same(st.sel, ri, ci);
    const lb = h("span", "lb", { "aria-hidden": "true" }, c.label ?? (c.value == null ? "–" : ""));
    const attrs = (action: string) => ({
      type: "button",
      ref: (e: HTMLButtonElement | null) => void (e ? buttons.current.set(`${ri},${ci}`, e) : buttons.current.delete(`${ri},${ci}`)),
      "aria-label": said(b, row.name, col, c),
      "data-action": action,
      tabIndex: same(st.tab, ri, ci) ? 0 : -1,
      "aria-pressed": on ? "true" : undefined,
      onMouseEnter: () => set({ over: [ri, ci] }),
      onMouseLeave: () => set({ over: null }),
      onFocus: () => set({ over: [ri, ci] }),
      onBlur: () => set({ over: null }),
      onClick: () => {
        set({ sel: [ri, ci] });
        void cx.act({ action, block: b.id, values: { ...b.tap?.values, row: row.name, column: col } });
      },
    });
    const inner = action === undefined ? h("span", "v", null, lb, h("span", "b-sr", null, said(b, row.name, col, c))) : h("button", "", attrs(action), lb);
    return h("td", `${c.value == null ? "e" : `s${step(c.value, r)}`}${on ? " sel" : ""}`, { key: col, title: said(b, row.name, col, c) }, inner);
  };
  const keys = (e: KeyboardEvent) => {
    const [dr, dc] = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key] ?? [];
    const at = [...buttons.current].find(([, x]) => x === e.target)?.[0].split(",").map(Number);
    const to: At | null = at && dr !== undefined && dc !== undefined ? [(at[0] ?? 0) + dr, (at[1] ?? 0) + dc] : null;
    const next = to && buttons.current.get(`${to[0]},${to[1]}`);
    if (!to || !next) return;
    set({ tab: to });
    next.focus();
    e.preventDefault();
  };
  const head = h("tr", "", null, h("td", "", null), ...b.columns.map((c) => h("th", "", { key: c, scope: "col" }, c)));
  const body = b.grid.map((row, ri) => h("tr", "", { key: row.name }, h("th", "", { scope: "row" }, row.name), ...b.columns.map((col, ci) => cell(row, ri, col, ci))));
  const table = h("table", "", null, h("thead", "", null, head), h("tbody", "", null, ...body));
  return h("div", `card heat as-surface${tone}`, { ...root, onKeyDown: keys }, title, o, h("div", "hmw", null, table), legend(b));
}
