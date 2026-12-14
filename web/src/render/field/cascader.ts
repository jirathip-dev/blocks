import { casColumns, casEnds, casFound, casLabels, casOpens, casSearched, casSeparator, pathOf } from "../../core/field/cascader.ts";
import { fill } from "../../core/field/files.ts";
import type { CascaderOption, Field } from "../../gen/types.ts";
import { el, h } from "../dom.ts";
import { word, type FieldCtx, type FieldView } from "./_view.ts";

type CascaderOf = Extract<Field, { type: "cascader" }>;
type Box = { x: CascaderOf; c: FieldCtx; value: string[]; trail: string[]; q: string; id: string; root: HTMLElement; face: HTMLButtonElement; held: HTMLInputElement; menu: HTMLElement; find: HTMLInputElement | null; head: HTMLElement; body: HTMLElement; foot: HTMLElement };

const read = (s: string | null): string[] | null => {
  try {
    return s == null ? null : pathOf(JSON.parse(s));
  } catch {
    return null;
  }
};

function paint(b: Box) {
  const labels = casLabels(b.x, b.value);
  const shown = labels.flatMap((l, n) => [...(n ? [h("span", "css", casSeparator(b.x))] : []), h("span", n === labels.length - 1 ? "csn" : "csa", l)]);
  const empty = h("span", "csa", b.x.placeholder ?? word(b.c, "casPick"));
  b.face.replaceChildren(h("span", "csp", ...(labels.length ? shown : [empty])), h("span", "csv", "▾"));
  b.face.lastElementChild?.setAttribute("aria-hidden", "true");
  b.root.querySelector(".csx")?.toggleAttribute("hidden", !b.value.length);
}

function commit(b: Box, path: string[], close: boolean) {
  b.value = path;
  b.held.value = JSON.stringify(path);
  b.c.store.put(b.c.key + b.x.name, b.held.value === b.held.dataset["was"] ? null : b.held.value);
  paint(b);
  b.root.dispatchEvent(new CustomEvent("field", { bubbles: true, detail: { name: b.x.name, value: path } }));
  b.c.set?.(path);
  if (close) open(b, false);
}

function row(b: Box, o: CascaderOption, at: string[], on: boolean, text: string): HTMLElement {
  const path = [...at, o.value];
  const r = el("div", ["cso", on ? "on" : "", b.value.join("\u0000") === path.join("\u0000") ? "pick" : ""].filter(Boolean).join(" "));
  r.setAttribute("role", "option");
  r.setAttribute("aria-selected", String(on));
  r.tabIndex = -1;
  if (o.disabled) r.setAttribute("aria-disabled", "true");
  r.append(h("span", "", text), ...(casOpens(o) ? [h("span", "csv", "›")] : []));
  r.addEventListener("click", () => {
    if (o.disabled) return;
    if (casOpens(o)) {
      b.trail = path;
      if (casEnds(b.x, o)) commit(b, path, false);
      draw(b);
      b.menu.querySelector<HTMLElement>(".csl:last-of-type .cso")?.focus();
    } else commit(b, path, true);
  });
  return r;
}

function lists(b: Box): HTMLElement[] {
  if (b.q.trim()) {
    const hits = casFound(b.x, b.q);
    const list = el("div", "csl wide");
    list.setAttribute("role", "listbox");
    list.append(...hits.map((p) => row(b, { value: p.values[p.values.length - 1] ?? "", label: "" }, p.values.slice(0, -1), false, p.labels.join(casSeparator(b.x)))));
    return hits.length ? [list] : [h("p", "csz", word(b.c, "casNone"))];
  }
  return casColumns(b.x, b.trail).map((level, n) => {
    const at = b.trail.slice(0, n);
    const list = el("div", "csl");
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", [b.x.label ?? b.x.name, ...casLabels(b.x, at)].join(casSeparator(b.x)));
    list.append(...level.map((o) => row(b, o, at, b.trail[n] === o.value, o.label)));
    return list;
  });
}

function draw(b: Box) {
  const up = casLabels(b.x, b.trail);
  const back = Object.assign(el("button", "csb"), { type: "button", hidden: !b.trail.length || !!b.q.trim(), textContent: `‹ ${up[up.length - 2] ?? word(b.c, "casBack")}` });
  back.setAttribute("aria-label", word(b.c, "casBack"));
  back.addEventListener("click", () => ((b.trail = b.trail.slice(0, -1)), draw(b)));
  b.head.replaceChildren(back, h("span", "csn", up[up.length - 1] ?? b.x.label ?? b.x.name));
  const pick = Object.assign(el("button", "csk"), { type: "button", hidden: !b.x.change_on_select || !b.trail.length, textContent: fill(word(b.c, "casSelect"), { path: up.join(casSeparator(b.x)) }) });
  pick.addEventListener("click", () => commit(b, b.trail, true));
  b.body.replaceChildren(...lists(b));
  b.foot.replaceChildren(pick);
}

function open(b: Box, on: boolean) {
  b.menu.hidden = !on;
  b.face.setAttribute("aria-expanded", String(on));
  if (!on) return;
  b.trail = b.value;
  b.q = "";
  if (b.find) b.find.value = "";
  draw(b);
}

function step(b: Box, opt: HTMLElement | null, k: string): boolean {
  if (opt && (k === "ArrowDown" || k === "ArrowUp")) {
    const next = k === "ArrowDown" ? opt.nextElementSibling : opt.previousElementSibling;
    if (next instanceof HTMLElement) next.focus();
  } else if (k === "ArrowDown") b.menu.querySelector<HTMLElement>(".csl:last-of-type .cso")?.focus();
  else if (k === "ArrowLeft" && b.trail.length && !b.q.trim()) {
    b.trail = b.trail.slice(0, -1);
    draw(b);
    b.menu.querySelector<HTMLElement>(".csl:last-of-type .cso.on, .csl:last-of-type .cso")?.focus();
  } else return false;
  return true;
}

function keys(b: Box, e: KeyboardEvent) {
  const at = document.activeElement;
  const opt = at instanceof HTMLElement && at.classList.contains("cso") ? at : null;
  const k = e.key;
  const enter = opt && (k === "Enter" || k === " " || (k === "ArrowRight" && opt.querySelector(".csv")));
  if (k === "Escape") {
    open(b, false);
    b.face.focus();
  } else if (enter) opt.click();
  else if (!step(b, opt, k)) return;
  e.preventDefault();
  e.stopPropagation();
}

function parts(x: CascaderOf, c: FieldCtx): Box {
  const key = c.key + x.name;
  const was = JSON.stringify(x.value ?? []);
  const value = read(c.store.get(key)) ?? x.value ?? [];
  const id = `${key}:menu`;
  const face = Object.assign(el("button", "cst"), { type: "button" });
  const marks: [string, string][] = [["role", "combobox"], ["aria-haspopup", "listbox"], ["aria-expanded", "false"], ["aria-controls", id], ["aria-label", x.label ?? x.name]];
  for (const [k, v] of marks) face.setAttribute(k, v);
  const held = Object.assign(el("input"), { type: "hidden", hidden: true, value: JSON.stringify(value) });
  Object.assign(held.dataset, { draft: key, was });
  const menu = Object.assign(el("div", "csm"), { id, hidden: true });
  menu.setAttribute("role", "group");
  menu.setAttribute("aria-label", x.label ?? x.name);
  const find = casSearched(x) ? Object.assign(el("input", "csq"), { type: "search", placeholder: word(c, "casFind"), autocomplete: "off" }) : null;
  find?.setAttribute("aria-label", word(c, "casFind"));
  const [head, body, foot] = [el("div", "csh"), el("div", "csc"), el("div", "csf")];
  menu.append(head, ...(find ? [find] : []), body, foot);
  const root = h("span", "cs", face, held, menu, ...(x.error ? [h("span", "fe", x.error)] : []));
  root.dataset["field"] = x.name;
  return { x, c, value, trail: value, q: "", id, root, face, held, menu, find, head, body, foot };
}

/// A cascader: a trigger showing the picked path opens one column a level (a drill-down list with a back button on a phone), with an optional box that filters every path; it sends the picked path as a list.
export const cascader: FieldView<CascaderOf> = {
  row: " cd",
  group: () => true,
  draw(x, c) {
    const b = parts(x, c);
    if (x.clear) {
      const clear = Object.assign(el("button", "csx"), { type: "button", textContent: "✕" });
      clear.setAttribute("aria-label", word(c, "clear"));
      clear.addEventListener("click", () => commit(b, [], true));
      b.root.insertBefore(clear, b.held);
    }
    b.face.addEventListener("click", () => open(b, b.menu.hidden !== false));
    b.held.addEventListener("draft-reset", () => ((b.value = read(b.held.value) ?? []), paint(b)));
    b.root.addEventListener("keydown", (e) => keys(b, e));
    b.root.addEventListener("focusout", (e) => e.relatedTarget instanceof Node && !b.root.contains(e.relatedTarget) && open(b, false));
    b.find?.addEventListener("input", () => {
      b.q = b.find?.value ?? "";
      draw(b);
    });
    paint(b);
    return { el: b.root, sent: () => b.value };
  },
};
