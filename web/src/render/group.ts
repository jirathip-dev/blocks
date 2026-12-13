import { lit, start, view } from "../core/eval.ts";
import { groupCheck, groupKey, type GroupState } from "../core/kind/form.ts";
import type { Field, FieldGroup, Form } from "../gen/types.ts";
import type { Ctx } from "./ctx.ts";
import { el, h } from "./dom.ts";
import type { Drawn } from "./kind/form.ts";

function initialVal(x: Field): unknown {
  if (x.type === "toggle") return x.value === true;
  if (x.type === "tick") return x.on === true ? (x.value ?? "") : false;
  if ("value" in x && x.value !== undefined) return x.value;
  if ("values" in x && x.values !== undefined) return x.values;
  if (x.type === "slider") return x.min;
  return undefined;
}

const ARIA_CHECKED: Record<GroupState, string> = { all: "true", some: "mixed", none: "false" };

function applyTri(chk: HTMLInputElement, state: GroupState) {
  chk.checked = state === "all";
  chk.indeterminate = state === "some";
  chk.setAttribute("aria-checked", ARIA_CHECKED[state]);
  chk.toggleAttribute("data-mixed", state === "some");
}

function groupHead(b: Form, g: FieldGroup, c: Ctx, chk: HTMLInputElement | null): HTMLElement {
  const gt = h("span", "cfg-gt", h("span", "cfg-gl", g.label), ...(g.meta ? [h("span", "cfg-gm", g.meta)] : []));
  if (!g.fold) {
    const labelBox = h("div", "cfg-gt", h("span", "cfg-gl", g.label), ...(g.meta ? [h("span", "cfg-gm", g.meta)] : []));
    return h("div", "cfg-gh", ...(chk ? [chk] : []), labelBox);
  }
  const open = g.fold.open;
  const ch = el("span", "cfg-ch");
  ch.setAttribute("aria-hidden", "true");
  const foldBtn = h("button", "cfg-fold", gt, ch);
  foldBtn.type = "button";
  foldBtn.dataset["action"] = "fold";
  foldBtn.setAttribute("aria-expanded", open ? "true" : "false");
  foldBtn.onclick = () => void c.act({ action: "fold", block: b.id, values: { group: groupKey(g), open: !open } }, foldBtn);
  return h("div", "cfg-gh", ...(chk ? [chk] : []), foldBtn);
}

function makeTri(
  g: FieldGroup,
  read: (f: Field) => boolean,
  writeAll: (next: boolean) => Record<string, boolean>,
  hidden: () => ReadonlySet<string>,
  disabled: () => ReadonlySet<string>,
  onSend?: (patch: Record<string, boolean>) => void,
): [HTMLInputElement | null, () => void] {
  const initial = groupCheck(g, read, hidden());
  if (!initial) return [null, () => {}];
  const chk = el("input", "cfg-chk");
  chk.type = "checkbox";
  chk.setAttribute("aria-label", g.label);
  const sync = () => {
    const hSet = hidden();
    const dSet = disabled();
    const state = groupCheck(g, read, hSet);
    if (!state) return;
    applyTri(chk, state);
    const active = g.fields.some((f) => f.type === "toggle" && !hSet.has(f.name) && !dSet.has(f.name));
    chk.disabled = !active;
  };
  sync();
  chk.onchange = () => {
    const state = groupCheck(g, read, hidden()) ?? "none";
    const patch = writeAll(state !== "all");
    sync();
    if (Object.keys(patch).length) onSend?.(patch);
  };
  return [chk, sync];
}

function drawOpenGroup(b: Form, g: FieldGroup, c: Ctx, drawField: (x: Field) => Drawn, all: Drawn[], live?: string): HTMLElement {
  const items = g.fields.map((x) => {
    const d = drawField(x);
    all.push(d);
    return { x, d, box: x.type === "toggle" ? d.row.querySelector<HTMLInputElement>("input") : null };
  });
  const byName = new Map(items.map((it) => [it.x.name, it]));
  const hidden = () => new Set(items.filter((it) => it.d.row.hidden).map((it) => it.x.name));
  const disabled = () => new Set(items.filter((it) => it.box?.disabled || it.x.enabled === false).map((it) => it.x.name));
  const read = (f: Field) => Boolean(byName.get(f.name)?.box?.checked);
  const writeAll = (next: boolean) => {
    const patch: Record<string, boolean> = {};
    for (const it of items) {
      if (it.x.type !== "toggle" || !it.box || it.d.row.hidden || it.box.disabled || it.x.enabled === false) continue;
      it.box.checked = next;
      patch[it.x.name] = next;
      it.box.dispatchEvent(new Event("input", { bubbles: true }));
    }
    return patch;
  };
  const onSend = live ? (patch: Record<string, boolean>) => void c.act({ action: live, block: b.id, values: patch }) : undefined;
  const [chk, sync] = makeTri(g, read, writeAll, hidden, disabled, onSend);
  for (const it of items) {
    if (!it.box) continue;
    const prev = it.box.onchange;
    const box = it.box;
    box.onchange = (ev) => {
      prev?.call(box, ev);
      sync();
    };
  }
  const body = h("div", "cfg-gb", ...items.map((it) => it.d.row));
  body.addEventListener("change", sync);
  const box = h("div", "cfg-g", groupHead(b, g, c, chk), body);
  box.dataset["group"] = groupKey(g);
  return box;
}

function drawFoldedGroup(b: Form, g: FieldGroup, c: Ctx, all: Drawn[], live?: string): HTMLElement {
  const vals: Record<string, unknown> = {};
  for (const x of g.fields) {
    vals[x.name] = initialVal(x);
    all.push({ row: el("div", ""), name: x.name, sent: () => vals[x.name] });
  }
  const evalView = () => {
    const s = start(b);
    for (const [k, v] of Object.entries(vals)) s[k] = lit(null, v);
    return view(b, s);
  };
  const hidden = () => evalView().hidden;
  const disabled = () => evalView().disabled;
  const read = (f: Field) => vals[f.name] === true;
  let box: HTMLElement | null = null;
  const writeAll = (next: boolean) => {
    const hSet = hidden();
    const dSet = disabled();
    const patch: Record<string, boolean> = {};
    for (const f of g.fields) {
      if (f.type !== "toggle" || hSet.has(f.name) || dSet.has(f.name)) continue;
      vals[f.name] = next;
      patch[f.name] = next;
      box?.dispatchEvent(new CustomEvent("field", { bubbles: true, detail: { name: f.name, value: next } }));
    }
    return patch;
  };
  const onSend = live ? (patch: Record<string, boolean>) => void c.act({ action: live, block: b.id, values: patch }) : undefined;
  const [chk] = makeTri(g, read, writeAll, hidden, disabled, onSend);
  box = h("div", "cfg-g", groupHead(b, g, c, chk));
  box.dataset["group"] = groupKey(g);
  return box;
}

/// Renders a form or config block's `groups` and appends all their fields (including folded ones) to `all`.
export function groups(b: Form, c: Ctx, drawField: (x: Field) => Drawn, all: Drawn[], live?: string): HTMLElement[] {
  return (b.groups ?? []).map((g) => (g.fold?.open === false ? drawFoldedGroup(b, g, c, all, live) : drawOpenGroup(b, g, c, drawField, all, live)));
}
