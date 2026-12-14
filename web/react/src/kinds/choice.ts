import { type FormEvent, useContext, useState } from "react";
import { type Choice, choiceForm, linkable, toneVar } from "../../../src/core/index.ts";
import { roam } from "../../../src/prompt.ts";
import { Cx, type Ctx } from "../act.ts";
import { btn, out, sends, tag, ticked, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";
import { iconMark } from "../icon.ts";
import { settled } from "../settled.ts";
import { chips, followUp } from "./chips.ts";

export function choice({ b, hooks }: V<Choice>) {
  const cx = useContext(Cx);
  const [v, setV] = useState("");
  const opts = [...b.options].sort((x, y) => Number(y.value === b.recommended) - Number(x.value === b.recommended));
  const shape = choiceForm(b);
  if (shape === "follow_up") return followUp({ b, hooks });
  if (shape === "chips") return chips({ b, hooks });
  const tiled = shape === "tiles";
  const picked = Array.isArray(b.selected) ? b.selected[0] : b.selected;
  const picks = shape === "cards" ? [cards(b, cx)] : opts.map((o) => {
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

function cards(b: Choice, cx: Ctx) {
  const key = b.name ?? "choice";
  const sel = [b.selected ?? []].flat();
  const card = (o: Choice["options"][number]) => {
    const on = sel.includes(o.value);
    const tv = toneVar(o.tone);
    const go = () => {
      if (o.tap) return cx.tap(o.tap);
      const next = on ? sel.filter((v) => v !== o.value) : [...sel, o.value];
      if (b.action) void cx.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [key]: b.multi ? next : o.value }, confirm: o.confirm });
    };
    const cls = ["pick oc-card", on ? "on" : "", o.tone ?? "", o.tone ? "toned" : ""].filter(Boolean).join(" ");
    const pressed = b.selected != null || b.multi ? String(on) : undefined;
    const kids = [
      iconMark(o.icon, "oc-i"),
      h("span", on ? "as-picked-label" : "oc-l", null, o.label),
      o.value === b.recommended ? tag("oc-rec", { text: "Recommended" }, cx, { key: "rec" }) : null,
      o.badge ? tag("oc-b", o.badge, cx, { key: "badge" }) : null,
      o.subtitle ? h("small", "oc-s", null, o.subtitle) : null,
    ];
    const own = { key: o.value, "aria-pressed": pressed, style: tv ? { "--t": tv } : undefined };
    const url = urlOf(o.tap);
    if (url) return h("a", `btn ${cls}`, { ...own, ...out(url) }, ...kids);
    return h("button", cls, { ...own, type: "button", "data-action": sends(o.tap, b.action) || undefined, onClick: go }, ...kids);
  };
  const keys = (e: { key: string; target: EventTarget | null; preventDefault(): void; currentTarget: HTMLElement }) => roam(e, e.currentTarget);
  return h("div", "oc", { onKeyDown: keys }, ...b.options.map(card));
}
