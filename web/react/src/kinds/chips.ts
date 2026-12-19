import { type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { type Act, actionOf, type Choice, haptic, imageUrl, type Muted, toneVar, word } from "../../../src/core/index.ts";
import { scrollFade } from "../../../src/fade.ts";
import { fill, roam } from "../../../src/prompt.ts";
import { Cx, type Ctx } from "../act.ts";
import { btn, out, sends, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";
import { iconMark, svgIcon } from "../icon.ts";
import { settled } from "../settled.ts";

export function chips({ b, hooks }: V<Choice>) {
  const cx = useContext(Cx);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (b.across && ref.current ? scrollFade(ref.current, "x") : undefined), [b.across]);
  const [mine, setMine] = useState<string[] | null>(null);
  const sel = mine ?? (b.selected == null ? [] : Array.isArray(b.selected) ? b.selected : [b.selected]);
  const pick = (o: Choice["options"][number]) => {
    const v = o.value;
    const next = v === "all" ? [v] : sel.includes(v) ? sel.filter((x) => x !== v) : [...sel.filter((x) => x !== "all"), v];
    if (b.action) void cx.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [b.name ?? "choice"]: b.multi ? next : v } });
    else setMine(b.multi ? (sel.includes(v) ? sel.filter((x) => x !== v) : [...sel, v]) : [v]);
  };
  const chip = (o: Choice["options"][number]) => {
    const mark = o.image && imageUrl(o.image) ? h("img", "chip-icon", { src: o.image, alt: "" }) : iconMark(o.icon, "chip-icon");
    if (o.muted) return muted(o.label, o.value, o.muted, mark, cx);
    const tv = toneVar(o.tone, "var(--l)");
    const cls = [sel.includes(o.value) ? "on as-tint" : "", o.tone ?? "", tv ? "toned" : ""].join(" ").trim();
    const own = { key: o.value, "aria-pressed": String(sel.includes(o.value)), style: tv ? { "--t": tv } : undefined, onClick: () => pick(o) };
    const x = mark ? h("button", cls, { ...own, type: "button", "data-action": b.action ?? undefined }, mark, h("span", "as-chip-label", null, o.label)) : btn(o.label, cls, undefined, b.action, own, false, "as-chip-label");
    return o.acts?.length ? h("span", "tab", { key: o.value }, x, ...o.acts.map((a, i) => act(a, i, b, cx))) : x;
  };
  return h("div", b.across ? "chips across" : "chips", { ...hooks, ref }, ...settled(b.settled, b.options.map(chip)));
}

function muted(label: string, key: string, m: Muted, mark: ReactNode, cx: Ctx) {
  const tap = m.tap;
  const url = urlOf(tap);
  const own = { key, "aria-label": word(cx.locale.lang, "unavailable", { label }), "data-action": sends(tap) || undefined };
  const face = [mark, h("span", "as-chip-label", null, label)];
  if (url) return h("a", "btn muted", { ...own, ...out(url) }, ...face);
  return h("button", "muted", { ...own, type: "button", onClick: tap ? () => cx.tap(tap) : undefined }, ...face);
}

const glyph = /^[\w-]+$/;

function act(a: Act, i: number, b: Choice, cx: Ctx) {
  const url = urlOf(a.tap);
  const go = () => (a.tap ? (haptic(a.haptic), cx.tap(a.tap)) : void cx.act({ action: a.action ?? "", block: b.id, values: a.values ?? {}, confirm: a.confirm, haptic: a.haptic, form: a.form }));
  const k = actionOf(a);
  const face = svgIcon(a.icon) ?? h("span", "", null, a.icon && !glyph.test(a.icon) ? a.icon : a.label);
  const own = { key: i, "aria-label": a.label, title: a.label, "data-action": sends(a.tap, a.action), "data-act": k || undefined };
  if (url) return h("a", "btn ia", { ...own, ...out(url) }, face);
  return h("button", "ia", { ...own, type: "button", disabled: (k !== undefined && cx.v.acts.has(k)) || undefined, onClick: go }, face);
}

/// A choice's `style: follow_up`: one pill per suggested prompt that sends it, or with `mode: fill` puts it in the composer.
export function followUp({ b, hooks }: V<Choice>) {
  const cx = useContext(Cx);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (b.across && ref.current ? scrollFade(ref.current, "x") : undefined), [b.across]);
  const fills = b.mode === "fill";
  const pill = (o: Choice["options"][number]) => {
    const tv = toneVar(o.tone);
    const go = (e: { currentTarget: HTMLElement }) => {
      if (fills && fill(e.currentTarget, o.value)) return;
      if (b.action) void cx.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [b.name ?? "choice"]: o.value } });
    };
    const own = { key: o.value, type: "button", "data-action": (!fills && b.action) || undefined, style: tv ? { "--t": tv } : undefined, onClick: go };
    return h("button", o.tone ? `${o.tone} toned` : "", own, iconMark(o.icon, "fup-i"), h("span", "as-chip-label", null, o.label));
  };
  const keys = (e: { key: string; target: EventTarget | null; preventDefault(): void; currentTarget: HTMLElement }) => roam(e, e.currentTarget);
  return h("div", b.across ? "fup across" : "fup", { ...hooks, ref, onKeyDown: keys }, ...b.options.map(pill));
}
