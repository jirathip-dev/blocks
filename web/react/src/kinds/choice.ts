import { type FormEvent, useContext, useState } from "react";
import { type Choice, linkable } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { btn, out, sends, ticked, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";
import { settled } from "../settled.ts";
import { chips } from "./chips.ts";

export function choice({ b, hooks }: V<Choice>) {
  const cx = useContext(Cx);
  const [v, setV] = useState("");
  const opts = [...b.options].sort((x, y) => Number(y.value === b.recommended) - Number(x.value === b.recommended));
  const tiled = b.options.some((o) => o.src != null);
  if (b.name && !tiled) return chips({ b, hooks });
  const picked = Array.isArray(b.selected) ? b.selected[0] : b.selected;
  const picks = opts.map((o) => {
    const url = urlOf(o.tap);
    const go = () => (o.tap ? cx.tap(o.tap) : b.action && void cx.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [b.name ?? "choice"]: o.value }, confirm: o.confirm }));
    const on = o.value === picked;
    const label = h("span", on ? "as-picked-label" : "as-button-label", null, `${o.label}${o.value === b.recommended ? " · recommended" : ""}`);
    const pressed = b.selected == null ? undefined : String(on);
    const cls = on ? "pick on as-tint" : "pick";
    const face = tiled ? pic(o.src) : null;
    if (url) return h("a", `btn ${cls}`, { key: o.value, "aria-pressed": pressed, ...out(url) }, face, label);
    return h("button", cls, { key: o.value, type: "button", name: "choice", "data-action": sends(o.tap, b.action) || undefined, "aria-pressed": pressed, onClick: go }, face, label);
  });
  const other = b.other;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (other && b.action && v.trim()) void cx.act({ action: b.action, block: b.id, values: { ...b.values, choice: other.for ?? "", other: v } }).then((ok) => ok && setV(""));
  };
  const draft = `draft:${cx.screen}:${String(b.id)}:other`;
  const input = h("input", "", { name: "other", value: v, placeholder: other?.placeholder ?? "other…", autoComplete: "off", "data-draft": draft, onChange: (e: { target: { value: string } }) => setV(e.target.value) });
  const form = other ? h("form", "other", { onSubmit: submit }, input, btn("send", "", undefined, b.action, { type: "submit" })) : null;
  const d = b.default;
  return h("div", tiled ? "choice as-surface tiles" : "choice as-surface", hooks, ...settled(b.settled, [...picks, d ? h("p", "m", null, ticked({ until: d.until, label: d.label }, cx)) : null, form]));
}

const pic = (src: string | null | undefined) => (src && linkable(src) ? h("img", "pic", { src, alt: "", "aria-hidden": "true", loading: "lazy" }) : h("span", "pic", { "aria-hidden": "true" }));
