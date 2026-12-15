import { createElement, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { clock, secs } from "../../../src/core/clock.ts";
import { type Activity, type Attachment, autoGroupSummary, type Block, counted, ext, faceName, hue, initial, isSettledTool, linkable, type Message, messageRuns, type Reaction, reacted, reactionName, roleWord, shownReactions } from "../../../src/core/index.ts";
import { held, picker } from "../../../src/picker.ts";
import { Cx } from "../act.ts";
import { kids } from "../block.ts";
import { btn, out, sends, urlOf, useArrival, useMood, type V } from "../draw.ts";
import { type Attrs, h } from "../h.ts";
import { words } from "../../../src/gen/words.ts";
import { menu } from "../menu.ts";

function AutoTraceRail({ tools }: { tools: readonly Block[] }) {
  const [open, setOpen] = useState(false);
  const names = tools.map((t) => ("name" in t && typeof t.name === "string" ? t.name : ""));
  const [lead, meta] = autoGroupSummary(names, tools.length);
  const full = `${lead}${meta}`;
  return h(
    "div",
    "tr-rail",
    null,
    h(
      "button",
      "tr-head",
      { type: "button", "aria-label": full, "aria-expanded": String(open), onClick: () => setOpen((o) => !o) },
      h("i", "tr-g", { "data-state": "done", "aria-hidden": "true" }, "✓"),
      h("span", "tr-sum", null, lead, meta ? h("span", "tr-meta", null, meta) : null),
      h("span", "tr-chev", { "aria-hidden": "true" }, "›"),
    ),
    open ? h("div", "tr-list", null, ...kids(tools)) : null,
  );
}

const image = (f: Attachment) => f.src != null && linkable(f.src);

function Doing({ name, a }: { name: string; a: Activity }) {
  const [, tick] = useState(0);
  const [said, setSaid] = useState<string | null>(null);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setSaid(a.phrase), 1000);
    return () => clearTimeout(t);
  }, [a.phrase]);
  const s = secs(a.since);
  const swept = a.shimmer !== false;
  return h(
    "p",
    swept ? "mact msh" : "mact",
    { role: "status", "aria-live": "polite", "aria-atomic": "true", title: a.shimmer ? a.phrase : undefined },
    h("span", "b-sr", null, said === a.phrase ? `${name}: ${a.phrase}` : ""),
    h("span", "maw", null, h("span", "map", { title: a.phrase, "aria-hidden": "true" }, a.phrase), swept ? h("span", "msw", { "aria-hidden": "true", "data-p": a.phrase }) : null),
    h("span", "mat", { "aria-hidden": "true" }, s >= 10 && !a.shimmer ? `· ${clock(s)}` : ""),
  );
}

const SMILEY = ["M14.5 3.3A9 9 0 1 0 20.7 9.5", "M8.5 14.5a4.5 4.5 0 0 0 7 0", "M9 9.5h.01", "M15 9.5h.01", "M19 2v6", "M16 5h6"];

const seen = new Map<string, Map<string, number>>();

function Divider({ b, hooks }: V<Message>) {
  const cx = useContext(Cx);
  const ref = useRef<HTMLElement>(null);
  const tap = b.tap;
  const url = urlOf(tap);
  useEffect(() => {
    const m = ref.current;
    const more = m?.querySelector<HTMLElement>(":scope > .dvm");
    const pop = more?.nextElementSibling;
    if (m && more && pop instanceof HTMLElement) held(m, () => pop.showPopover({ source: more }));
  }, []);
  const line = (k: string) => h("span", "dvl", { key: k, "aria-hidden": "true" });
  const mid = tap ? btn(`${b.name} ›`, "dvt tap", url, sends(tap), { "aria-label": b.name, onClick: url ? undefined : () => cx.tap(tap) }) : h("span", "dvt", null, b.name);
  return h(
    "article",
    "msg dv",
    { ...hooks, ref },
    line("a"),
    mid,
    line("b"),
    menu("menu", "⋯", b.menu ?? [], "dvm", { block: b.id, said: `More: ${b.name}`, bare: true }),
    b.blocks?.length ? h("div", "mb", null, ...kids(b.blocks)) : null,
  );
}

function file(f: Attachment, n: number, tap: (f: Attachment) => void) {
  const url = urlOf(f.tap);
  const [x, rest] = ext(f.name);
  const shown = image(f) ? [h("img", "", { key: "i", src: f.src, alt: f.name, loading: "lazy" })] : [h("span", "mfx", { key: "x" }, x), h("span", "mfn", { key: "n" }, rest)];
  const attrs = { key: n, title: f.name, "aria-label": f.name };
  const cls = image(f) ? "" : "mff";
  if (url) return h("a", cls, { ...attrs, ...out(url) }, ...shown);
  return h("button", cls, { ...attrs, type: "button", "data-action": sends(f.tap), onClick: () => tap(f) }, ...shown);
}

function box(files: Attachment[], tap: (f: Attachment) => void) {
  if (!files.length) return null;
  const images = files.filter(image);
  const one = (f: Attachment, n: number) => file(f, n, tap);
  return h("div", "mf b-message__files", null, images.length ? h("div", "mfi", null, ...images.map(one)) : null, ...files.filter((f) => !image(f)).map(one));
}

function face(b: Message, attrs: Attrs) {
  const group = b.look === "group";
  if (b.role === "system" || b.role === "owner") return null;
  if (group) return h("span", "gav", attrs, initial(b.name));
  if (b.avatar != null && linkable(b.avatar)) return h("img", "mav b-message__avatar", { ...attrs, src: b.avatar, alt: "" });
  return h("span", "mav ini", { ...attrs, "data-face": faceName(null, b.name) }, initial(b.name));
}

function head(b: Message, th: boolean) {
  const group = b.look === "group";
  if (b.activity?.shimmer || b.role === "owner") return null;
  const asks = b.mood === "needs-you" ? h("span", "b-sr", null, words["asks"]?.[th ? 1 : 0] ?? "") : null;
  return h("div", "mh", null, h("span", "mn b-message__name", null, b.name, asks), group ? null : h("span", "mr", null, roleWord(b.role)), b.time ? h("time", "mt", null, b.time) : null);
}

function chip(r: Reaction, was: Map<string, number> | undefined, live: boolean, send: (emoji: string, on: boolean) => void) {
  const before = was?.get(r.emoji);
  const moved = was == null ? "" : before == null ? " pop" : r.count > before ? " up" : "";
  const pill = h("span", "rxpill", null, r.mine ? h("span", "rxm", { "aria-hidden": "true" }, "✓") : null, h("span", "rxe", null, r.emoji), h("span", "rxn", null, counted(r.count)));
  const k = { key: r.emoji, "aria-label": reactionName(r) };
  return live ? h("button", `rxc${r.mine ? " mine" : ""}${moved}`, { ...k, type: "button", "aria-pressed": String(!!r.mine), onClick: () => send(r.emoji, !r.mine) }, pill) : h("span", `rxc${r.mine ? " mine" : ""}`, { ...k, role: "img" }, pill);
}

const smiley = () => h("svg", "rxi", { viewBox: "0 0 24 24", "aria-hidden": "true" }, ...SMILEY.map((d) => h("path", "", { key: d, d })));

function messageBlocks(b: Message): ReactNode[] {
  const blocks = b.blocks ?? [];
  return messageRuns(blocks, isSettledTool).flatMap(([start, end, grouped]): ReactNode[] => {
    const slice = blocks.slice(start, end);
    if (!grouped) return kids(slice);
    const first = slice[0];
    const tag = first && "id" in first && first.id ? String(first.id) : String(start);
    return [createElement(AutoTraceRail, { key: `trace:${b.id ?? ""}:${tag}`, tools: slice })];
  });
}

function body(b: Message, attached: ReturnType<typeof box>, owner: boolean) {
  const parts = [...messageBlocks(b), owner ? null : attached, b.activity ? createElement(Doing, { name: b.name, a: b.activity }) : null];
  const time = owner && b.time && !b.activity?.shimmer ? h("time", "mt", null, b.time) : null;
  return [h("div", "mb", null, ...parts), owner ? attached : null, time];
}

function Said({ b, hooks }: V<Message>) {
  const cx = useContext(Cx);
  const key = `${cx.screen}:${String(b.id)}`;
  const arriving = useArrival(key, b.role !== "system" && !!b.arriving);
  const moved = useMood(b.mood, { "aria-hidden": "true", "data-arriving": arriving });
  const ref = useRef<HTMLElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const [list, setList] = useState<Reaction[]>(() => shownReactions(b.reactions));
  const raw = useRef(b.reactions);
  useEffect(() => {
    if (raw.current === b.reactions) return;
    raw.current = b.reactions;
    setList(shownReactions(b.reactions));
  }, [b.reactions]);
  const was = seen.get(key);
  useEffect(() => void seen.set(key, new Map(list.map((r) => [r.emoji, r.count]))), [key, list]);
  const action = b.react ?? null;
  const send = (emoji: string, on: boolean) => {
    if (!action) return;
    const before = list;
    setList(reacted(list, emoji, on));
    void cx.act({ action, block: b.id, values: { emoji, on } }).then((ok) => ok || setList(before));
  };
  const opener = () => {
    const m = ref.current;
    return (add.current?.isConnected && list.length ? add.current : m?.querySelector<HTMLElement>(":scope > .mmo")) ?? m;
  };
  const open = (o: HTMLElement | null | undefined) => {
    const m = ref.current;
    if (m && o) picker(m, o, { mine: (e) => list.some((r) => r.emoji === e && !!r.mine), pick: (e) => send(e, true) });
  };
  const openRef = useRef(open);
  openRef.current = open;
  useEffect(() => {
    const mb = ref.current?.querySelector<HTMLElement>(":scope > .mb");
    if (mb && action) held(mb, () => openRef.current(opener()));
  }, []);
  const group = b.look === "group";
  const shimmer = !!b.activity?.shimmer;
  const cls = ["msg", group ? "grp" : "", shimmer ? "shimmer" : ""].filter(Boolean).join(" ");
  const style = group ? { "--who": `var(--cat-${hue(b.name, b.color)})` } : undefined;
  const live = action != null;
  const plus = live ? h("button", "rxc rxa", { key: "add", ref: add, type: "button", "aria-label": "Add reaction", "aria-haspopup": "dialog", "aria-expanded": "false", onClick: () => open(add.current) }, h("span", "rxpill", null, smiley())) : null;
  const rx = b.role !== "system" && (b.reactions || b.react) ? h("div", "rxr", { role: "group", "aria-label": "Reactions", hidden: list.length ? undefined : true }, ...list.map((r) => chip(r, was, live, send)), list.length ? plus : null) : null;
  const more = b.role === "system" ? null : menu("menu", "⋯", b.menu ?? [], "mmo", { block: b.id, said: `More: ${b.name}`, bare: true, first: b.react ? { label: "Add reaction…", go: () => open(opener()) } : undefined });
  const merged = { ...hooks, ref, style, className: [hooks.className, cls].filter(Boolean).join(" ") };
  const attached = box(b.files ?? [], (f) => cx.tap(f.tap));
  return h("article", "", merged, face(b, moved), head(b, cx.locale.lang === "th"), ...body(b, attached, b.role === "owner" && !group), rx, more);
}

export function message({ b, hooks }: V<Message>) {
  return b.role === "system" && !b.activity ? createElement(Divider, { b, hooks }) : createElement(Said, { b, hooks });
}
