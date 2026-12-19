import type { Of } from "../gen/builders.ts";
import { hooks } from "../gen/hooks.ts";
import type { Boxplot, Command, Fallback, Filter, Gauge, Plot, Table, Tree } from "../gen/types.ts";
import { boxFallback } from "./kind/boxplot.ts";
import { filterFallback } from "./kind/filter.ts";
import { gaugeFallback } from "./kind/gauge.ts";
import { LOADING } from "./kind/skeleton.ts";
import { isPlotted, fallback as plotted } from "./kind/plot.ts";
import { fallback as termed, isTerminal } from "./kind/terminal.ts";
import { worked } from "./kind/table.ts";
import { treeFallback } from "./kind/tree.ts";
import { commandFallback } from "./kind/command.ts";
import { total, unit } from "./table.ts";

const checked: unique symbol = Symbol("built");
/// A screen with its fallbacks written, as the crate's `Built::of`; only this goes into a view.
export type Built = Of<"screen"> & { readonly [checked]: true };

type Obj = Record<string, unknown>;

const KINDS = Object.keys(hooks);
const LISTS = ["blocks", "rows", "buttons", "peek", "cells", "detail"];
const DRAWN = ["row", "text", "island"];
const NAMED = ["title", "label", "header", "question", "name", "file", "command", "source", "src"];

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const isTable = (o: Obj): o is Obj & Table => o["type"] === "table" && Array.isArray(o["columns"]) && Array.isArray(o["rows"]);
const isFilter = (o: Obj): o is Obj & Filter => o["type"] === "filter" && Array.isArray(o["fields"]);
const isPlot = (o: Obj): o is Obj & Plot => isPlotted(o) && typeof o["title"] === "string" && Array.isArray(o["series"]);
const isBoxplot = (o: Obj): o is Obj & Boxplot => (o["type"] === "boxplot" || (o["type"] === "chart" && o["chart"] === "box")) && typeof o["title"] === "string" && Array.isArray(o["boxes"]);
const isGauge = (o: Obj): o is Obj & Gauge => o["type"] === "gauge" && typeof o["title"] === "string";
const isTree = (o: Obj): o is Obj & Tree => o["type"] === "tree" && Array.isArray(o["nodes"]);
const isCommand = (o: Obj): o is Obj & Command => o["type"] === "command" && Array.isArray(o["groups"]);
const text = (o: Obj, k: string) => (typeof o[k] === "string" && o[k] !== "" ? o[k] : undefined);

function tabled(t: Table): Fallback {
  const rows = t.rows.filter((r) => !r.group).map((r) => worked(t, r));
  const n = rows.length;
  const sum = t.columns.find((c) => c.total === "sum");
  const v = sum && total(sum, rows);
  const count = `${n} row${n === 1 ? "" : "s"}`;
  const sub = sum && v ? `${count} · total ${sum.label.toLowerCase()} ${unit(sum) ?? ""}${v[1]}` : count;
  return { title: t.title ?? "Table", subtitle: sub };
}

function plain(o: Obj, kind: string): Fallback {
  if (isTable(o)) return tabled(o);
  if (isFilter(o)) return filterFallback(o);
  if (isPlot(o)) return plotted(o);
  if (isBoxplot(o)) return boxFallback(o);
  if (isGauge(o)) return gaugeFallback(o);
  if (isTerminal(o)) return termed(o);
  if (isTree(o)) return treeFallback(o);
  if (isCommand(o)) return commandFallback(o);
  if (kind === "skeleton") return { title: text(o, "label") ?? LOADING };
  const subtitle = text(o, kind === "alert" ? "body" : "subtitle");
  const f: Fallback = { title: NAMED.map((k) => text(o, k)).find((t) => t !== undefined) ?? kind };
  if (subtitle !== undefined) f.subtitle = subtitle;
  if (isObj(o["tap"])) f.tap = o["tap"];
  return f;
}

const copy = (v: unknown) => (isObj(v) ? fill({ ...v }) : v);
const each = (l: unknown) => (Array.isArray(l) ? l.map(copy) : l);

const fillTracks = (xs: unknown[]): unknown[] =>
  xs.map((r) => (isObj(r) ? { ...r, ...("detail" in r ? { detail: each(r["detail"]) } : null), ...(Array.isArray(r["children"]) ? { children: fillTracks(r["children"]) } : null) } : r));

function fill(o: Obj): Obj {
  const kind = typeof o["type"] === "string" ? o["type"] : "";
  if (KINDS.includes(kind) && !DRAWN.includes(kind) && o["fallback"] === undefined) o["fallback"] = plain(o, kind);
  for (const k of LISTS) if (k in o && !(k === "buttons" && kind === "row") && (k !== "detail" || kind === "row")) o[k] = each(o[k]);
  if (kind === "hover_card" && isObj(o["trigger"])) o["trigger"] = copy(o["trigger"]);
  if (kind === "card" && isObj(o["front"])) o["front"] = copy(o["front"]);
  if (Array.isArray(o["rounds"])) o["rounds"] = o["rounds"].map((r) => (isObj(r) && "blocks" in r ? { ...r, blocks: each(r["blocks"]) } : r));
  if (Array.isArray(o["tracks"])) o["tracks"] = fillTracks(o["tracks"]);
  return o;
}

/// Writes each fallback a client may need, as the crate's `Built::of` does, and brands the screen.
export function built(screen: Of<"screen">): Built {
  const out = { ...screen, [checked]: true as const };
  fill(out);
  return out;
}
