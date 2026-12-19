import { hooks, names, roles } from "../gen/hooks.ts";
import { LOADING } from "./kind/skeleton.ts";
import { words } from "../gen/words.ts";
import { windowed } from "./windowed.ts";
import type { Block, Lit, Screen, TreeDrawn, TreeNode } from "../gen/types.ts";
import { evaluate, openParentId, type State, view } from "./eval.ts";
import { isSettledTool, messageRuns } from "./kind/message.ts";

export type Blk = { [k: string]: unknown };
export const isBlk = (v: unknown): v is Blk => typeof v === "object" && v !== null;
export const blks = (v: unknown): Blk[] => (Array.isArray(v) ? v.filter(isBlk) : []);
/// The accessible name of block `b` of kind `t`: its first set name field, else its id, else its kind; a muted row's says it is unavailable.
export const named = (b: Blk, t: string) => {
  const name = String(names.map((k) => b[k]).find((v) => typeof v === "string" && v) ?? (t === "skeleton" ? LOADING : typeof b["id"] === "string" && b["id"] ? b["id"] : t));
  return t === "row" && isBlk(b["muted"]) ? (words["unavailable"]?.[0] ?? "{label}").replace("{label}", () => name) : name;
};

const isLit = (v: unknown): v is Lit => v === null || ["boolean", "number", "string"].includes(typeof v);
const isExpr = (v: unknown) => v !== undefined && !Array.isArray(v);

const str = (b: Blk, k: string) => (typeof b[k] === "string" && b[k] !== "" ? String(b[k]) : null);

const edge = (x: Blk) => (x["type"] !== "section" ? null : x["side"] === true || x["side"] === "end" ? "end" : x["side"] === "start" ? "start" : null);

/// A screen's sidebars, kept out of the columns, then its start-side, main and end-side blocks when its side sections split it, each in source order, as the crate's `tree::columns`.
export function columns(b: Blk): [Blk[], Blk[], Blk[], Blk[]] | null {
  if (b["type"] !== "screen" || b["focus"] === true) return null;
  const all = blks(b["blocks"]);
  const rest = all.filter((x) => !edge(x));
  const rail = (x: Blk) => x["type"] === "sidebar" || (x["type"] === "nav" && x["variant"] !== "bar" && x["variant"] !== "trail");
  const main = rest.filter((x) => !rail(x));
  const [start, end] = (["start", "end"] as const).map((e) => all.filter((x) => edge(x) === e));
  return (start?.length || end?.length) && main.length ? [rest.filter(rail), start ?? [], main, end ?? []] : null;
}

const PHONE_TABS = 6;

/// The labels of the tab row a phone draws over split screen `b` with main blocks `main` and end side sections `end`, the main tab's first, or null when they stack or sit in a drawer or a pill's sheet, as the crate's `Screen::phone_tabs`.
export function phoneTabs(b: Blk, main: Blk[], end: Blk[]): string[] | null {
  if (isBlk(b["pill"]) || b["side_stack"] === true || !end.length || end.length > PHONE_TABS || end.some((x) => str(x, "drawer") !== null)) return null;
  const first = main[0]?.["type"] === "section" ? str(main[0], "header") : null;
  return [str(b, "main_tab") ?? first ?? str(b, "title") ?? "Main", ...end.map((x) => str(x, "tab") ?? str(x, "header") ?? "Details")];
}

/// A side column as drawn: its classes (`start`, `rail` when every section in it is folded shut, `insp` and `shut` for a header pill's inspector), the id its drawer opens by and the drawer button's label from its first section with `drawer` (empty under a pill, which opens it).
export function sideColumn(bs: Blk[], start: boolean, screen: string, pill?: { open?: boolean | null } | null): { cls: string; id: string; drawer: string | null; label: string } {
  const shut = (x: Blk) => isBlk(x["fold"]) && x["fold"]["open"] === false;
  const rail = bs.length > 0 && bs.every(shut);
  const insp = pill ? ["insp", ...(pill.open === true ? [] : ["shut"])] : [];
  const cls = ["scr-side", ...(start ? ["start"] : []), ...(rail ? ["rail"] : []), ...insp].join(" ");
  const drawer = pill ? "" : (bs.map((x) => str(x, "drawer")).find((d) => d !== null) ?? null);
  return { cls, id: `scr-${screen}-${start ? "start" : "end"}`, drawer, label: bs.map((x) => String(x["header"] ?? "")).join(", ") };
}

/// Whether `b` is a side nav drawn as a drawer on a phone, opened by a ☰ in its screen's top bar.
export const navDrawer = (b: Blk) => (b["type"] === "nav" || b["type"] === "sidebar") && b["variant"] !== "bar" && b["phone"] === "drawer";

function found(b: Blk): Blk[] | null {
  const s = b["type"] === "screen" && isBlk(b["search"]) ? b["search"] : null;
  return s && typeof s["value"] === "string" && s["value"] ? blks(s["results"]) : null;
}

function timelineDetails(tracks: Blk[], one: boolean, open: string | null): unknown[] {
  const out: unknown[] = [];
  for (const r of tracks) {
    const isOpen = isBlk(r["fold"]) && r["fold"]["open"] === true;
    if (isOpen && Array.isArray(r["detail"])) out.push(...r["detail"]);
    const cs = blks(r["children"]);
    const showKids = one ? open !== null && r["id"] === open : isOpen;
    if (cs.length > 0 && showKids) out.push(...timelineDetails(cs, false, null));
  }
  return out;
}

function isFoldedShut(b: Blk): boolean {
  if (b["type"] !== "section") return false;
  const open = isBlk(b["fold"]) ? b["fold"]["open"] : undefined;
  return b["look"] === "trace" ? open !== true : open === false;
}

function messageChildren(b: Blk): unknown[] {
  const blocks = Array.isArray(b["blocks"]) ? b["blocks"] : [];
  return messageRuns(blocks, isSettledTool)
    .filter(([, , grouped]) => !grouped)
    .map(([i]) => blocks[i]);
}

function timelineChildren(b: Blk): unknown[] {
  if (!isBlk(b["aside"])) return [];
  const ts = blks(b["tracks"]);
  const one = b["fold"] === "one";
  return timelineDetails(ts, one, one ? openParentId(ts) : null);
}

const front = (b: Blk): Blk[] => (b["type"] === "card" ? blks([b["front"]]) : []);

function genericChildren(b: Blk): unknown[] {
  const t = b["type"];
  const keys = ["blocks", t === "table" || t === "terminal" ? "" : "rows", t === "row" ? "" : "buttons", "cells", t === "row" && b["open"] === true ? "detail" : ""];
  const lists = [t === "hover_card" ? blks([b["trigger"]]) : front(b), ...keys.map((k) => (Array.isArray(b[k]) ? b[k] : []))].flat();
  const open = t === "table" ? blks(b["rows"]).flatMap((r) => blks(r["detail"]).filter((d) => d["open"] === true)) : [];
  return lists.concat([...blks(b["rounds"]), ...blks(b["items"]), ...open].flatMap((r) => (Array.isArray(r["blocks"]) ? r["blocks"] : [])));
}

function under(b: Blk, drawn: TreeDrawn, expanded: ReadonlySet<string>): unknown[] {
  if (drawn === "fallback") return Array.isArray(b["blocks"]) ? b["blocks"] : [];
  if (b["type"] === "card" && isBlk(b["fold"]) && !expanded.has(String(b["id"]))) return [];
  if (drawn === "hidden" || b["type"] === "tool" || isFoldedShut(b)) return [];
  if (b["type"] === "list" && b["across"] !== true && windowed(typeof b["virtualize"] === "boolean" ? b["virtualize"] : null, Array.isArray(b["rows"]) ? b["rows"].length : 0)) return [];
  if (b["type"] === "message") return messageChildren(b);
  if (b["type"] === "timeline") return timelineChildren(b);
  if (b["type"] === "card" && b["buttons_at"] === "header") return [...front(b), ...["buttons", "blocks"].flatMap((k) => (Array.isArray(b[k]) ? b[k] : []))];
  const hits = found(b);
  if (hits) return hits;
  const split = columns(b);
  if (split) return split.flat();
  return genericChildren(b);
}

const hasList = (b: Blk, k: string) => Array.isArray(b[k]) && b[k].length > 0;

function buttonRole(b: Blk, tap: Blk | null, wrapped: boolean): string {
  if (hasList(b, "menu") && (str(b, "action") != null || tap !== null)) return "group";
  return !wrapped && tap?.["url"] != null ? "link" : "button";
}

const tapOf = (b: Blk, kind: string): Blk | null => {
  const own = kind === "row" && isBlk(b["muted"]) ? b["muted"]["tap"] : b["tap"];
  return isBlk(own) ? own : null;
};

/// The role block `b` of `kind` is drawn with, as the crate's `tree::expect` reads it.
export function role(b: Blk, kind: string): string {
  const tap = tapOf(b, kind);
  const wrapped = ["rounds", "swipe", "cells"].some((k) => hasList(b, k));
  if (kind === "button") return buttonRole(b, tap, wrapped);
  if (kind === "row" && tap && !wrapped) return tap["url"] != null ? "link" : "button";
  if (kind === "editor") return "button";
  if ((kind === "modal" || kind === "sheet") && b["variant"] === "alert") return "alertdialog";
  if (kind === "alert" && b["tone"] === "bad") return "alert";
  if (kind === "toolbar" && b["style"] === "status") return "status";
  if (kind === "steps" && b["style"] === "play") return "region";
  return roles[kind] ?? "group";
}

function backOf(b: Blk, drawn: TreeDrawn, expanded: ReadonlySet<string>): unknown[] {
  return drawn === "native" && b["type"] === "card" && isBlk(b["front"]) ? under(b, drawn, expanded).filter((c) => c !== b["front"]) : [];
}

function node(v: unknown, kinds: readonly string[], state: State, hide: ReadonlySet<string>, expanded: ReadonlySet<string>): TreeNode {
  const b = isBlk(v) ? v : {};
  const kind = str(b, "type") ?? "";
  const field = Object.entries(hooks).find(([k]) => k === kind)?.[1].variant;
  const variant = field ? str(b, field) : null;
  const shown = "show" in b && isExpr(b["show"]) ? evaluate(b["show"], state) : true;
  const id = str(b, "id");
  const off = shown === null || shown === false || (id !== null && hide.has(id));
  const drawn: TreeDrawn = off ? "hidden" : kinds.includes(kind) ? "native" : "fallback";
  const split = drawn === "native" ? columns(b) : null;
  const veiled = split && isBlk(b["pill"]) && b["pill"]["open"] !== true ? split[3] : backOf(b, drawn, expanded);
  const entries = drawn === "native" && kind === "list" && b["style"] === "feed";
  const kid = (c: unknown): TreeNode => {
    const n = node(c, kinds, state, hide, expanded);
    const m = entries && n.kind === "row" ? { ...n, role: "group" } : n;
    return veiled.some((x) => x === c) ? { ...m, drawn: "hidden", children: [] } : m;
  };
  return { kind, id: str(b, "id"), variant, drawn, role: role(b, kind), name: named(b, kind), children: under(b, drawn, expanded).map(kid) };
}

/// The tree a renderer drawing `kinds` natively must draw for `screen`, roles and names included, as the crate's `tree::expect`: no rect, no text.
export function tree(screen: Block, kinds: readonly string[], state?: State, expanded: ReadonlySet<string> = new Set()): TreeNode {
  const b: Blk = screen;
  const own: State = {};
  for (const [k, v] of Object.entries(isBlk(b["state"]) ? b["state"] : {})) if (isLit(v)) own[k] = v;
  const st = state ?? own;
  return node(b, kinds, st, view(b, st).hidden, expanded);
}

const who = (n: TreeNode) => `${n.kind}${n.id ? `#${n.id}` : ""}`;

/// Where `got` differs from `want` in kind, id, drawn, role, name or child count, as the crate's `tree::check` words it.
export function expect(got: TreeNode | undefined, want: TreeNode, at = "tree", out: string[] = []): string[] {
  if (!got || want.kind !== got.kind || (want.id ?? null) !== (got.id ?? null) || want.drawn !== got.drawn) {
    out.push(`${at}: drew ${got ? `${who(got)} ${got.drawn}` : "nothing"}, expected ${who(want)} ${want.drawn}`);
    return out;
  }
  const here = `${at}/${who(got)}`;
  if (want.role !== got.role || want.name !== got.name) out.push(`${here}: drew ${got.role} "${got.name}", expected ${want.role} "${want.name}"`);
  if (want.children.length !== got.children.length) out.push(`${here}: ${got.children.length} children, expected ${want.children.length}`);
  want.children.forEach((c, i) => expect(got.children[i], c, here, out));
  return out;
}

/// Minimum hidden overflow in pixels before an edge fade draws.
export const FADE_EPS = 2;

/// Distance from the bottom within which a following viewport stays anchored.
export const FOLLOW_NEAR = 48;

/// Which edges on one axis have hidden scrolled-off content.
export type FadeEdge = "none" | "start" | "end" | "both";

/// Bottom-follow state of a streaming viewport.
export type FollowState = { following: boolean; unread: boolean };

/// Returns which edges along an axis have hidden content beyond `eps`.
export function fadeEdge(offset: number, client: number, scroll: number, eps = FADE_EPS): FadeEdge {
  const overflow = scroll - client;
  if (overflow <= eps) return "none";
  const at = Math.min(overflow, Math.max(0, Math.abs(offset)));
  const start = at > eps;
  const end = overflow - at > eps;
  if (start && end) return "both";
  if (start) return "start";
  if (end) return "end";
  return "none";
}

/// Returns how many pixels remain below the visible viewport.
export function bottomGap(top: number, client: number, scroll: number): number {
  return Math.max(0, scroll - client - top);
}

/// Computes the next follow state after a scroll check, content arrival, or jump.
export function followStep(state: FollowState, event: "scroll" | "arrive" | "jump", gap = 0, near = FOLLOW_NEAR): FollowState {
  if (event === "jump") return { following: true, unread: false };
  if (event === "arrive") return state.following ? state : { following: false, unread: true };
  if (gap <= near) return { following: true, unread: false };
  return { following: false, unread: state.unread };
}

function blockStreams(b: unknown): boolean {
  if (typeof b !== "object" || b === null) return false;
  const x: Record<string, unknown> = { ...b };
  if (x["type"] === "message") return true;
  if (x["type"] === "text" || x["type"] === "prose") return x["streaming"] === true;
  if (x["type"] === "list") return hasStream(x["rows"]);
  if (x["type"] === "card") return hasStream(x["blocks"]);
  if (x["type"] === "section") return !x["side"] && x["frame"] !== "window" && x["frame"] !== "phone" && hasStream(x["blocks"]);
  return false;
}

function hasStream(blocks: unknown): boolean {
  return Array.isArray(blocks) && blocks.some(blockStreams);
}

/// Returns whether a screen's main viewport follows new content at the bottom.
export function screenFollows(b: Screen): boolean {
  if (b.follow != null) return b.follow;
  if (b.focus === true || b.header?.look === "floating") return true;
  return hasStream(b.blocks);
}
