import { createElement, type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { type Act, actionOf, type Affix, affixParts, type EmptyState, type Figure, figured, figureTile, haptic, iconFallback, imageUrl, kbdAriaLabel, kbdAriaShortcuts, kbdKey, type Label, linkable, splitFence, type Tap, tileTone, toneGlyph, toneVar, value } from "../../src/core/index.ts";
import { fill, hueClass } from "../../src/core/chip.ts";
import type { Ctx } from "./act.ts";
import { type Attrs, h, styled } from "./h.ts";
import { svgIcon } from "./icon.ts";
import { peeked } from "./menu.ts";
import { hue, initial } from "../../src/core/kind/message.ts";
import { arrival, arriving, said, stack } from "../../src/core/stack.ts";
import type { Chip, Person } from "../../src/gen/types.ts";
import { words } from "../../src/gen/words.ts";

/// A kind's view props: its block and the hooks for its root.
export type V<T> = { b: T; hooks: Attrs };

export const urlOf = (t?: Tap | null): string | undefined => (t?.url != null && linkable(t.url) ? t.url : undefined);
/// The action a tap sends: the tap's own when it goes nowhere else, else `action`.
export const sends = (t?: Tap | null, action?: unknown): string | undefined => {
  const a = t ? (t.url != null || t.open != null || t.sheet != null ? null : t.action) : action;
  return typeof a === "string" && a ? a : undefined;
};
export const out = (url: string) => ({ href: url, target: "_blank", rel: "noopener" });
/// What makes a non-button element pressable, by click or Enter.
export const press = (go: () => void) => ({ role: "button", tabIndex: 0, onClick: go, onKeyDown: (e: { key: string }) => e.key === "Enter" && go() });

/// A chord of keycap chips; `hidden` marks it `aria-hidden` for controls, otherwise gives it an accessible label for prose.
export function kbds(keys: readonly string[], hidden: boolean, proseLabel?: string): ReactNode {
  const attrs = hidden ? { "aria-hidden": "true" } : { "aria-label": proseLabel || kbdAriaLabel(keys) };
  return h("span", "b-kbds", attrs, ...keys.map((k, i) => h("kbd", "b-kbd", { key: i }, kbdKey(k))));
}

/// Normalizes an inline field affix into its rendered span and ARIA metadata for the paired input.
export function affixMeta(
  affix: Affix | null | undefined,
  side: "pre" | "suf",
  id: string,
  hidden = false,
): { node: ReactNode; describedBy?: string; keyShortcuts?: string } {
  const parts = affixParts(affix);
  if (!parts) return { node: null };
  if (parts.text) {
    return { node: h("span", `fda fda-${side}`, { id, hidden: hidden || undefined }, parts.text), describedBy: id };
  }
  if (parts.icon) {
    const svg = svgIcon(parts.icon);
    return svg ? { node: h("span", `fda fda-${side}`, { "aria-hidden": "true", hidden: hidden || undefined }, svg) } : { node: null };
  }
  if (parts.kbd) {
    return {
      node: h("span", `fda fda-${side}`, { "aria-hidden": "true", hidden: hidden || undefined }, kbds(parts.kbd, true)),
      keyShortcuts: kbdAriaShortcuts(parts.kbd),
    };
  }
  return { node: null };
}

/// Optional visual/a11y decorations on a button or act.
export type BtnOpt = { kbd?: string[] | null | undefined; pressed?: boolean | null | undefined; icon?: string | null | undefined; tail?: ReactNode };

/// ARIA attributes shared by buttons and menu triggers.
export function btnAria(hint?: string | null, pressed?: boolean | null, kbd?: readonly string[] | null): Attrs {
  return {
    "aria-description": hint || undefined,
    "aria-pressed": pressed != null ? String(pressed) : undefined,
    "aria-keyshortcuts": kbd?.length ? kbdAriaShortcuts(kbd) : undefined,
  };
}

/// Inner content nodes shared by buttons and menu triggers.
export function btnKids(label: unknown, part: string, hint?: string | null, opt?: BtnOpt): ReactNode[] {
  const k = opt?.kbd;
  return [
    opt?.icon ? svgIcon(opt.icon, "b-ic-btn") : null,
    h("span", part, null, String(label ?? "")),
    k?.length ? kbds(k, true) : null,
    opt?.tail ?? null,
    hint ? h("small", "b-hint", { "aria-hidden": "true" }, hint) : null,
  ];
}

/// A button as the HTML renderer's `btn` draws one: a link when it has a url, its label in a span, then its `hint` tip; `off` disables a button.
export const btn = (label: unknown, cls: string, url: string | undefined, action: unknown, attrs: Attrs, off = false, part = "as-button-label", hint?: string | null, opt?: BtnOpt) => {
  const own: Attrs = {
    "data-action": typeof action === "string" && action ? action : undefined,
    ...btnAria(hint, opt?.pressed, opt?.kbd),
    ...attrs,
  };
  const kids = btnKids(label, part, hint, opt);
  return url ? h("a", `btn ${cls}`, { ...own, ...out(url) }, ...kids) : h("button", cls, { type: "button", ...own, disabled: off || undefined }, ...kids);
};

/// An act's button, marked with the action its `enabled` turns off and off while it does.
export const act = (a: Act, cls: string, cx: Ctx, url: string | undefined, go: (() => void) | undefined) => {
  const k = actionOf(a);
  return btn(a.label, cls, url, sends(a.tap, a.action), { "data-act": k || undefined, onClick: go }, k !== undefined && cx.v.acts.has(k), undefined, undefined, { kbd: a.kbd, pressed: a.pressed });
};

const rec = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/// A value as `ticked` draws it: a `get` from local state, an age in a span the shell redraws, else its text.
export function ticked(v: unknown, cx: Ctx): ReactNode {
  if (rec(v) && typeof v["get"] === "string") return h("span", "", { "data-get": v["get"] }, cx.v.values[v["get"]] ?? "");
  return rec(v) && ("since" in v || "until" in v) ? h("span", "", { "data-tick": JSON.stringify(v) }, value(v)) : value(v);
}

/// A plain badge span without popover button wrapping, for use inside an interactive button.
export function tag(cls: string, l: Label, cx: Ctx, attrs: Attrs = {}): ReactNode {
  const g = l.glyph || toneGlyph.get(l.tone ?? "");
  const all = ["tag", cls, l.tone ?? "", l.mono ? "mono" : ""].filter(Boolean).join(" ");
  const tv = toneVar(l.tone);
  return h("span", all, styled(attrs, tv ? { "--tc": tv } : undefined), g ? h("i", "tgg", { key: "g", "aria-hidden": "true" }, g) : null, ticked(l.text, cx));
}

/// A row's or card's badge: its glyph (explicit or its tone's), hidden from a screen reader, then its text; with a preview, a button that opens it anchored beside it.
export function badge(cls: string, l: Label, cx: Ctx, attrs: Attrs = {}): ReactNode {
  const marked = (m: Label) => {
    const g = m.glyph || toneGlyph.get(m.tone ?? "");
    return [g ? h("i", "tgg", { key: "g", "aria-hidden": "true" }, g) : null, ticked(m.text, cx)];
  };
  const all = ["tag", cls, l.tone ?? "", l.mono ? "mono" : ""].filter(Boolean).join(" ");
  const tv = toneVar(l.tone);
  const own = styled(attrs, tv ? { "--tc": tv } : undefined);
  return peeked(all, l, marked, own) ?? h("span", all, own, ...marked(l));
}

const stop = (e: MouseEvent) => e.stopPropagation();

function chip(cls: string, b: Chip, cx: Ctx): ReactNode {
  const f = fill(b.color);
  const hued = [cls, hueClass(f)].filter(Boolean).join(" ");
  const tv = toneVar(b.tone);
  const style = f || tv ? { ...(f ? { "--hue": f.hue } : undefined), ...(tv ? { "--tc": tv } : undefined) } : undefined;
  const tap = b.tap;
  if (!tap) return badge(hued, b, cx, { style: f ? { "--hue": f.hue } : undefined });
  const g = b.glyph || toneGlyph.get(b.tone ?? "");
  const kids = [g ? h("i", "tgg", { "aria-hidden": "true" }, g) : null, ticked(b.text, cx)];
  const all = ["tag", hued, b.tone ?? "", b.mono ? "mono" : "", "tgp"].filter(Boolean).join(" ");
  const url = urlOf(tap);
  if (url) return h("a", all, { ...out(url), style, onClick: stop }, ...kids);
  const go = (e: MouseEvent) => (e.stopPropagation(), cx.tap(tap));
  return h("button", all, { type: "button", "data-action": sends(tap), style, onClick: go }, ...kids);
}

/// A wrapping line of chips in `tag`: each a badge filled with its valid `color`, its text kept readable, and a button or link of its own when it has a `tap`.
export const chips = (tag: "div" | "span", wrap: string, cls: string, items: Chip[] | null | undefined, cx: Ctx): ReactNode =>
  items?.length ? h(tag, wrap, null, ...items.map((b) => chip(cls, b, cx))) : null;

/// Whether the avatar under `at` arrives on this draw, counted once React commits it so a repeated render draws the same.
export function useArrival(at: string, on: boolean): "playing" | "done" | undefined {
  useEffect(() => {
    arrival(at, on);
  }, [at, on]);
  return arriving(at, on) ?? undefined;
}

function Face({ p, at }: { p: Person; at: string }) {
  return h("span", "b-avatar", { "aria-hidden": "true", style: { "--who": `var(--cat-${hue(p.name)})` }, "data-arriving": useArrival(at, !!p.arriving) }, p.image != null && linkable(p.image) ? h("img", "", { src: p.image, alt: "" }) : initial(p.name));
}

/// A figure's avatars as one stack named for all of them, as the HTML renderer draws it; each face keyed under `key` for its arrival.
export const avatars = (f: Figure, key: string, th: boolean, cls = "") => {
  const { faces, more } = stack(f);
  return h("span", `b-stack${cls}`, { role: "img", "aria-label": said(f, th) }, ...faces.map((p) => createElement(Face, { key: p.name, p, at: `${key}:${p.name}` })), more == null ? null : h("span", "b-avatar more", { "aria-hidden": "true" }, `+${more}`));
};

function iconTileView(icon: string, tone: string | null | undefined, bare: boolean, extra = ""): ReactNode {
  const tc = tileTone(tone);
  const cls = `itile${bare ? " bare" : ""}${tc ? ` ${tc}` : ""}${extra}`;
  const svg = svgIcon(icon, "it-svg");
  const inner = svg ?? (imageUrl(icon) ? h("img", "it-img", { src: icon, alt: "" }) : h("span", "it-gl", null, iconFallback(icon)));
  return h("span", cls, { "aria-hidden": "true" }, inner);
}

/// Renders a Figure's icon as an Icon Tile element for React, or null when the figure has no icon.
export function figureTileView(f: Figure | null | undefined, extra = ""): ReactNode | null {
  const spec = figureTile(f);
  return spec ? iconTileView(spec.icon, spec.tone, spec.bare, extra) : null;
}

/// A figure as the plain theme draws it: its avatar (image or initials), its icon tile, or its state's glyph, named by its word.
export const figure = (f: Figure, cls: string) => {
  const av = f.avatar?.trim();
  if (av) {
    if (imageUrl(av)) return h("img", cls ? `rfv ${cls}` : "rfv", { src: av, alt: "", "aria-hidden": "true" });
    return h("span", cls ? `rfv ini ${cls}` : "rfv ini", { "aria-hidden": "true" }, Array.from(av).slice(0, 2).join("").toUpperCase());
  }
  const tile = figureTileView(f, cls ? ` ${cls}` : "");
  if (tile) return tile;
  const s = String(f.state);
  const { glyph, word, tone } = figured(s);
  return h("span", cls ? `rsg ${s} ${cls}` : `rsg ${s}`, { role: "img", "aria-label": word, title: word }, h("i", `gl ${tone}`, null, glyph));
};

type Stage = [RegExp, (m: RegExpMatchArray, next: (s: string) => ReactNode[]) => ReactNode];

function inline(s: string, stages: Stage[]): ReactNode[] {
  const [stage, ...rest] = stages;
  if (!stage) return s ? [s] : [];
  const next = (t: string) => inline(t, rest);
  const got: ReactNode[] = [];
  let at = 0;
  for (const m of s.matchAll(stage[0])) {
    got.push(...next(s.slice(at, m.index)), stage[1](m, next));
    at = (m.index ?? 0) + m[0].length;
  }
  return [...got, ...next(s.slice(at))];
}

/// A code block's Copy button that writes `text` to the clipboard and shows Copied for a moment.
export function CodeCopy({ text, th }: { text: string; th: boolean }) {
  const [said, say] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = (e: MouseEvent) => {
    e.stopPropagation();
    void navigator.clipboard?.writeText(text).then(() => {
      say(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => say(false), 1500);
    });
  };
  return h("button", "cpy", { type: "button", onClick: copy }, h("span", "as-button-label", null, words[said ? "copied" : "copy"]?.[th ? 1 : 0] ?? ""));
}

/// Markdown as the HTML renderer's `md` writes it, drawn as elements: code blocks, `code`, **bold**, links and, with `refs`, thread refs.
export function md(s: unknown, refs: boolean, th = false): ReactNode[] {
  const link = new RegExp(String.raw`\[([^\]]+)\]\((https?:[^)\s]+)\)|(https?:\/\/[^\s<]*[^\s<.,;:!?)])|\b(${refs ? "t\\d+" : "(?!)"})\b`, "g");
  const stages: Stage[] = [
    [/`([^`]+)`/g, (m, n) => h("code", "", null, ...n(m[1] ?? ""))],
    [/\*\*([^*]+)\*\*/g, (m, n) => h("b", "", null, ...n(m[1] ?? ""))],
    [/~~([^~]+)~~/g, (m, n) => h("s", "", null, ...n(m[1] ?? ""))],
    [link, (m, n) => (m[4] ? h("a", "", { href: "#", "data-thread": m[4] }, m[4]) : h("a", "", out(m[2] ?? m[3] ?? ""), ...n(m[1] ?? m[3] ?? "")))],
    [/\n/g, () => h("br", "", null)],
  ];
  const cb = (part: string) => {
    const [lang, body] = splitFence(part);
    const head = h("div", "pcode-h", null, lang ? h("span", "pcode-l", null, lang) : null, createElement(CodeCopy, { text: body, th }));
    return h("div", "pcode", null, head, h("pre", "", null, h("code", lang ? `lang-${lang}` : "", null, body)));
  };
  return String(s ?? "")
    .split("```")
    .flatMap((part, i) => (i % 2 ? [cb(part)] : inline(i > 0 && part.startsWith("\n") ? part.slice(1) : part, stages)));
}

const emptyGo = (x: Act, blockId: string | null | undefined, cx: Ctx) => () =>
  x.tap ? (haptic(x.haptic), cx.tap(x.tap)) : void cx.act({ action: x.action ?? "", block: blockId ?? undefined, values: x.values ?? {}, confirm: x.confirm, haptic: x.haptic, form: x.form });

/// Renders a plain or structured empty state for a React list or table.
export function emptyView(e: EmptyState, cx: Ctx, blockId?: string | null): ReactNode {
  if (typeof e === "string") return h("p", "empty", null, e);
  const ic = e.icon?.trim();
  const a = e.action;
  let style = "primary";
  if (a?.style === "plain") style = "";
  else if (a?.style === "destructive") style = "destructive";
  const url = a ? urlOf(a.tap) : undefined;
  return h(
    "div",
    "empty empty-rich",
    null,
    ic ? iconTileView(ic, e.tone ?? null, false, " em-it") : null,
    e.title ? h("p", "empty-t", null, e.title) : null,
    e.detail ? h("p", "empty-d", null, e.detail) : null,
    a ? h("div", "empty-a", null, act(a, style, cx, url, url ? undefined : emptyGo(a, blockId, cx))) : null,
  );
}
