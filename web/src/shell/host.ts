import type { OnFile } from "../core/field/files.ts";
import { isBlk } from "../core/tree.ts";
import type { Held } from "../gesture.ts";
import type { Block, Kind, Locale } from "../gen/types.ts";
import { patcher } from "../patch.ts";
import { render } from "../render/block.ts";
import { type Ctx, obj, type OnMic, type Renderer, type Store } from "../render/ctx.ts";
import { h } from "../render/dom.ts";
import { sync } from "../render/kind/plot.ts";
import { sync as terminal } from "../render/kind/terminal.ts";
import { grow } from "../render/kind/prose.ts";
import type { Theme } from "../theme.ts";

/// An app's own block kinds: a core kind's name here does not compile.
export type AppBlocks = Record<string, Renderer> & { [K in Kind]?: never };
/// The page's parts every screen on it shares.
export type Own = { theme: Theme; store: Store; apps?: AppBlocks | undefined; file?: OnFile | undefined; mic?: OnMic | undefined; warned?: Set<string> | undefined; menu?: Ctx["menu"] };
/// What a screen hands `host`: its id and locale now, and what its blocks do when tapped or posted.
export type Screen = { screen: () => string; locale?: () => Locale | undefined; act: Ctx["act"]; tap: Ctx["tap"] };
/// A screen's drawing: its kept open set, its Ctx now, and a patcher over a root.
export type Host = ReturnType<typeof host>;

/// The one place a screen's Ctx, its patcher and its kept state are made.
export function host(own: Own, s: Screen) {
  const open = new Set<string>();
  const held = new Map<string, Held>();
  const view = new Map<string, Record<string, unknown>>();
  const ctx = (): Ctx => ({ screen: s.screen(), locale: s.locale?.(), act: s.act, tap: s.tap, open, theme: own.theme, store: own.store, apps: own.apps, held, view, file: own.file, mic: own.mic, warned: own.warned, menu: own.menu });
  const draw = (b: Block) => render(b, ctx());
  const patch = (root: HTMLElement, model: () => Block, saved?: () => void) =>
    patcher({ root, model, draw, grow: (el, op) => grow(el, op, ctx()), sync: { plot: sync, chart: sync, terminal }, ...(saved && { saved }) });
  return { open, ctx, draw, patch };
}

export const inner = (m: Block): Block => {
  const blocks: unknown = obj(m)["blocks"];
  return m.type === "modal" || m.type === "sheet" || m.type === "screen" ? { type: "screen", id: m.id ?? null, blocks: Array.isArray(blocks) ? blocks : null } : m;
};

export function inlineSheet(m: Block): Block {
  if (m.type !== "modal" && m.type !== "sheet") return m;
  const lead: Block[] = m.message ? [{ type: "text", markdown: m.message }] : [];
  const blocks: Block[] = Array.isArray(m.blocks) ? m.blocks : [];
  return { type: "screen", id: m.id ?? null, title: m.title, aside: m.meta ?? null, actions: m.actions ?? null, status: m.status ?? null, locale: m.locale ?? null, blocks: [...lead, ...blocks] };
}

export function isValidPane(allowsSheet: boolean, raw: unknown): raw is Block {
  if (!isBlk(raw) || Array.isArray(raw)) return false;
  const t = raw["type"];
  if (t === "screen") return true;
  return allowsSheet && (t === "sheet" || t === "modal");
}

function shapeOf(raw: unknown): string {
  if (raw === null) return "null";
  if (Array.isArray(raw)) return `array(length=${raw.length})`;
  if (typeof raw !== "object") return typeof raw;
  const t = obj(raw)["type"];
  if (typeof t === "string" && t) return `object(type="${t}")`;
  return `object(keys=[${Object.keys(raw).slice(0, 5).join(",")}])`;
}

export const invalidPaneMsg = (path: string, allowsSheet: boolean, raw: unknown) => `[blocks] pane ${path} expected ${allowsSheet ? "Screen or Sheet" : "Screen"}, received ${shapeOf(raw)}`;

export function paneError(msg: string): HTMLElement {
  const box = h("div", "b-pane-error txt bad", msg);
  box.setAttribute("role", "alert");
  box.setAttribute("aria-label", msg);
  return box;
}
