import { section as rules } from "./core/kind/section.ts";
import type { Section, SectionColumn } from "./gen/types.ts";
import { type Driven, gestured } from "./gesture.ts";

/// A column's width as CSS variables: `--cw` and no growth for a fixed width, else `--cg` its fill share; `--cm` its least width, a fixed one's own; `--cx` its most.
export function colStyle(c: SectionColumn): Record<string, string> {
  const out: Record<string, string> = {};
  if (c.width != null) Object.assign(out, { "--cw": `${c.width}px`, "--cg": "0" });
  else out["--cg"] = String(c.fill ?? 1);
  const min = c.min ?? c.width;
  if (min != null) out["--cm"] = `${min}px`;
  if (c.max != null) out["--cx"] = `${c.max}px`;
  return out;
}

/// Puts the stretch handle on column `col` drawn from `b`: a separator on the edge facing its neighbour (the start edge on the last column) whose drag, keys and named steps run the gesture machine and send the width once.
export function grip(col: HTMLElement, b: Section, c: Driven): void {
  const g = b.stretch;
  const id = b.id;
  const from = id ? rules.start(b, id) : null;
  if (!g || !id || from === null) return;
  const e = Object.assign(document.createElement("span"), { className: "cz", tabIndex: 0 });
  const at = { role: "separator", "aria-orientation": "vertical", "aria-label": `resize ${b.header ?? id}`, "aria-valuemin": String(b.column?.min ?? 0), "aria-valuemax": String(b.column?.max ?? from), "aria-valuenow": String(from) };
  for (const [k, v] of Object.entries(at)) e.setAttribute(k, v);
  e.dataset["action"] = g.action;
  col.append(e);
  const sign = () => (col.nextElementSibling ? 1 : -1) * (getComputedStyle(col).direction === "rtl" ? -1 : 1);
  const show = (w: number | null) => {
    for (const v of ["--cw", "--cm"]) col.style.setProperty(v, `${w ?? from}px`);
    e.setAttribute("aria-valuenow", String(w ?? from));
  };
  gestured(e, c, { block: b, gesture: g, rules, grab: id, item: id, reach: (dx) => Math.round(sign() * dx), show });
}
