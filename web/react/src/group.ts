import { useEffect, useRef } from "react";
import { type FieldGroup, type Form, type GroupState, groupCheck, groupKey, groupPatch } from "../../src/core/index.ts";
import type { Ctx } from "./act.ts";
import { h } from "./h.ts";
import { field, type Held } from "./kinds/form.ts";

const ARIA_CHECKED: Record<GroupState, "true" | "mixed" | "false"> = { all: "true", some: "mixed", none: "false" };

type Props = {
  b: Form;
  g: FieldGroup;
  cx: Ctx;
  held: Held;
  notes?: Record<string, [string, string]>;
  live?: string | undefined;
  onPatch?: ((patch: Record<string, boolean>) => void) | undefined;
};

/// Renders one `FieldGroup` with its tri-state header check, optional fold chevron and open field rows.
export function FieldGroupView({ b, g, cx, held, notes, live, onPatch }: Props) {
  const chk = useRef<HTMLInputElement>(null);
  const state = groupCheck(g, (f) => cx.held(f.name, held.form) === true, cx.v.hidden);
  useEffect(() => {
    if (chk.current) chk.current.indeterminate = state === "some";
  }, [state]);
  const key = `draft:${cx.screen}:${String(b.id)}:`;
  const active = g.fields.some((f) => f.type === "toggle" && !cx.v.hidden.has(f.name) && !cx.v.disabled.has(f.name));
  const toggle = () => {
    if (!state || !active) return;
    const patch = groupPatch(g, state !== "all", cx.v.hidden, cx.v.disabled);
    const entries = Object.entries(patch);
    if (!entries.length) return;
    for (const [name, val] of entries) cx.put(name, val, held.form);
    onPatch?.(patch);
    if (live) void cx.act({ action: live, block: b.id, values: patch });
  };
  const check = state
    ? h("input", "cfg-chk", {
        ref: chk,
        type: "checkbox",
        checked: state === "all",
        disabled: !active || undefined,
        "aria-label": g.label,
        "aria-checked": ARIA_CHECKED[state],
        "data-mixed": state === "some" ? "" : undefined,
        onChange: toggle,
      })
    : null;
  const title = h("span", "cfg-gt", null, h("span", "cfg-gl", null, g.label), g.meta ? h("span", "cfg-gm", null, g.meta) : null);
  const open = g.fold?.open;
  const head =
    open !== undefined
      ? h(
          "button",
          "cfg-fold",
          {
            type: "button",
            "data-action": "fold",
            "aria-expanded": open ? "true" : "false",
            onClick: () => void cx.act({ action: "fold", block: b.id, values: { group: groupKey(g), open: !open } }),
          },
          title,
          h("span", "cfg-ch", { "aria-hidden": "true" }),
        )
      : h("div", "cfg-gt", null, h("span", "cfg-gl", null, g.label), g.meta ? h("span", "cfg-gm", null, g.meta) : null);
  const body = open === false ? null : h("div", "cfg-gb", null, ...g.fields.map((x) => field(x, key, cx, held, notes?.[x.name])));
  return h("div", "cfg-g", { "data-group": groupKey(g) }, h("div", "cfg-gh", null, check, head), body);
}
