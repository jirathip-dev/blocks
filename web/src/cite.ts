import { find } from "./core/eval.ts";
import { blks, isBlk } from "./core/tree.ts";

type Source = { title: string; subtitle: string; body: string };

const shut = new WeakMap<Element, unknown>();
const still = () => !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const fine = () => !!globalThis.matchMedia?.("(pointer: fine)").matches;
const str = (v: unknown): string => {
  if (typeof v === "string") return v;
  return isBlk(v) && typeof v["text"] === "string" ? v["text"] : "";
};
let pop: HTMLElement | null = null;

/// Records the folding section `s` as shut over `blocks`, or open with null, so a citation into a list it holds can open it.
export function shutOver(s: Element, blocks: unknown): void {
  if (blocks == null) shut.delete(s);
  else shut.set(s, blocks);
}

function aim(pill: Element): { list: string; n: number; id: string } | null {
  const id = pill.getAttribute("href")?.slice(1) ?? "";
  const n = Number(pill.textContent);
  const end = `-${n}`;
  return id.endsWith(end) && n > 0 ? { list: id.slice(0, -end.length), n, id } : null;
}

const holder = (list: string) => Array.from(document.querySelectorAll("section")).find((s) => find({ blocks: shut.get(s) }, list) !== undefined);

/// Follows the citation `pill`: scrolls to its source entry and marks it a moment, or, while a folding section holds it shut, asks that section open as its header does.
export function citeJump(pill: Element): void {
  const at = aim(pill);
  if (!at) return;
  const behavior: ScrollBehavior = still() ? "instant" : "smooth";
  const e = document.getElementById(at.id);
  if (e) {
    e.scrollIntoView({ block: "nearest", behavior });
    e.setAttribute("data-cited", "");
    setTimeout(() => e.removeAttribute("data-cited"), 1200);
    return;
  }
  const head = holder(at.list)?.querySelector<HTMLElement>(".sf");
  head?.click();
  head?.scrollIntoView({ block: "nearest", behavior });
}

function source(list: string, n: number, id: string): Source | null {
  const e = document.getElementById(id);
  const text = (c: string) => e?.querySelector(`.${c}`)?.textContent ?? "";
  if (e) return { title: text("srct").replace(/[↗›]$/, ""), subtitle: text("srcs"), body: text("srcb") };
  const s = holder(list);
  const row = blks(s ? find({ blocks: shut.get(s) }, list)?.["rows"] : null).filter((r) => r["type"] === "row")[n - 1];
  return row ? { title: str(row["title"]), subtitle: str(row["subtitle"]), body: str(row["body"]) } : null;
}

/// Hides the open citation preview.
export function citeUnpeek(): void {
  pop?.remove();
  pop = null;
}

/// Shows a citation preview by `pill` on a fine pointer once its text settled: the source's number, title, subtitle and snippet.
export function citePeek(pill: HTMLElement): void {
  const at = aim(pill);
  citeUnpeek();
  if (!at || !fine() || pill.closest("[aria-busy=true]")) return;
  const s = source(at.list, at.n, at.id);
  if (!s) return;
  const line = (cls: string, t: string) => Object.assign(document.createElement("span"), { className: cls, textContent: t });
  const box = Object.assign(document.createElement("div"), { className: "pcite-pop" });
  box.setAttribute("role", "tooltip");
  box.append(line("srcn", String(at.n)), line("srct", s.title), ...(s.subtitle ? [line("srcs", s.subtitle)] : []), ...(s.body ? [line("srcb", s.body)] : []));
  const r = pill.getBoundingClientRect();
  box.style.setProperty("left", `${Math.round(r.left)}px`);
  box.style.setProperty("top", `${Math.round(r.bottom)}px`);
  (pill.closest(".b-view") ?? document.body).append(box);
  pop = box;
}

/// Wires a drawn linked citation `pill`: a click or Enter follows it, a hover or focus previews it, Escape or leaving hides the preview.
export function wireCite(pill: HTMLElement): void {
  pill.onclick = (e) => (e.preventDefault(), citeJump(pill));
  pill.onpointerenter = pill.onfocus = () => citePeek(pill);
  pill.onpointerleave = pill.onblur = citeUnpeek;
  pill.onkeydown = (e) => e.key === "Escape" && citeUnpeek();
}
