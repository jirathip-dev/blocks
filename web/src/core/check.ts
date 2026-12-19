import { defs, type Fault, kinds, type Shape } from "../gen/shapes.ts";
import type { Built } from "./built.ts";
import { WORDS } from "./gesture.ts";
import { StoryRefs, storyUnfit } from "./kind/steps/play.ts";

type Obj = Record<string, unknown>;

const LISTS = ["blocks", "rows", "buttons", "cells", "detail"];
const LINKS = ["url", "href", "link", "open", "src"];
const KINDS = Object.keys(kinds);

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : undefined);
const sorted = (o: Obj) => Object.keys(o).sort();

/// Whether a link may be written or opened: http, https, mailto, tel, sms or relative, as the crate's `linkable`.
export const linkable = (url: string): boolean => {
  const head = url.replace(/[\u0000-\u0020\u007f-\u009f]/g, "").split(/[/?#]/, 1)[0] ?? "";
  const at = head.indexOf(":");
  return at < 0 || ["http", "https", "mailto", "tel", "sms"].includes(head.slice(0, at).toLowerCase());
};

/// Whether a string is an image URL or path (http, https, data:image/ or relative path), as the crate's `image_url`.
export const imageUrl = (url: string): boolean => {
  const s = url.trim();
  if (!s) return false;
  const clean = s.replace(/[\u0000-\u0020\u007f-\u009f]/g, "");
  const head = clean.split(/[/?#]/, 1)[0] ?? "";
  const at = head.indexOf(":");
  if (at < 0) return s.includes("/") || s.includes(".");
  const scheme = head.slice(0, at).toLowerCase();
  if (scheme === "http" || scheme === "https") return true;
  return scheme === "data" && head.slice(at + 1).toLowerCase() === "image" && clean[head.length] === "/";
};

const typed = (t: string, v: unknown) =>
  t === "null" ? v === null : t === "array" ? Array.isArray(v) : t === "object" ? isObj(v) : t === "integer" ? Number.isInteger(v) : typeof v === t;

function fits(s: Shape, v: unknown): boolean {
  if (typeof s === "boolean") return s;
  if (s.$ref !== undefined && !fits(defs[s.$ref.replace("#/$defs/", "")] ?? false, v)) return false;
  if (s.type !== undefined && ![s.type].flat().some((t) => typed(t, v))) return false;
  if ("const" in s && s.const !== v) return false;
  if (s.enum && !s.enum.includes(v)) return false;
  if (s.not !== undefined && fits(s.not, v)) return false;
  const alts = s.anyOf ?? s.oneOf;
  if (alts && !alts.some((a) => fits(a, v))) return false;
  if (typeof v === "number" && (v < (s.minimum ?? -Infinity) || v > (s.maximum ?? Infinity))) return false;
  if (Array.isArray(v)) {
    if (v.length < (s.minItems ?? 0) || v.length > (s.maxItems ?? Infinity)) return false;
    const items = s.items;
    return items === undefined || v.every((x) => fits(items, x));
  }
  if (!isObj(v)) return true;
  if (s.required?.some((k) => !(k in v))) return false;
  return Object.entries(v).every(([k, x]) => {
    const p = s.properties?.[k] ?? s.additionalProperties;
    return p === undefined || fits(p, x);
  });
}

function props(s: Shape, v: unknown): Record<string, Shape> {
  if (typeof s === "boolean") return {};
  const alt = (s.anyOf ?? s.oneOf)?.find((a) => fits(a, v));
  return { ...(s.$ref === undefined ? {} : props(defs[s.$ref.replace("#/$defs/", "")] ?? false, v)), ...s.properties, ...(alt === undefined ? {} : props(alt, v)) };
}

const stripTracks = (xs: unknown[]): unknown[] =>
  xs.map((r) => (isObj(r) ? { ...r, ...("detail" in r ? { detail: [] } : null), ...(Array.isArray(r["children"]) ? { children: stripTracks(r["children"]) } : null) } : r));

function shallow(o: Obj): Obj {
  const top: Obj = { ...o };
  for (const k of LISTS) if (k in top && !(k === "buttons" && top["type"] === "row") && !(k === "rows" && top["type"] === "skeleton") && (k !== "detail" || top["type"] === "row")) top[k] = [];
  if (Array.isArray(top["rounds"])) top["rounds"] = top["rounds"].map((r) => (isObj(r) && "blocks" in r ? { ...r, blocks: [] } : r));
  if (Array.isArray(top["tracks"])) top["tracks"] = stripTracks(top["tracks"]);
  return top;
}

function dedupWords(o: Obj): Obj {
  const seen = new Set<unknown>();
  const action = (w: string) => (isObj(o[w]) ? str(o[w]["action"]) : undefined);
  const twice = WORDS.filter((w) => {
    const a = action(w);
    return a !== undefined && (seen.has(a) || !seen.add(a));
  });
  const v = { ...o };
  for (const w of twice) delete v[w];
  return v;
}

const dedupTracks = (xs: unknown[]): unknown[] =>
  xs.map((r) => {
    if (!isObj(r)) return r;
    const v = dedupWords(r);
    if (Array.isArray(v["children"])) v["children"] = dedupTracks(v["children"]);
    return v;
  });

function sentOnce(top: Obj): Obj {
  const v = dedupWords(top);
  if (Array.isArray(v["tracks"])) v["tracks"] = dedupTracks(v["tracks"]);
  return v;
}

function trackDetails(xs: unknown[], prefix: string, lists: [string, unknown][]): void {
  xs.forEach((r, i) => {
    if (!isObj(r)) return;
    if ("detail" in r) lists.push([`${prefix}/${i}/detail`, r["detail"]]);
    if (Array.isArray(r["children"])) trackDetails(r["children"], `${prefix}/${i}/children`, lists);
  });
}

function placed(o: Obj): [string, unknown][] {
  const lists: [string, unknown][] = LISTS.filter((k) => ((o["type"] !== "table" && o["type"] !== "terminal") || k !== "rows") && (o["type"] !== "row" || k !== "buttons") && (k !== "detail" || o["type"] === "row") && k in o).map((k) => [k, o[k]]);
  const rounds = Array.isArray(o["rounds"]) ? o["rounds"] : [];
  rounds.forEach((r, i) => isObj(r) && "blocks" in r && lists.push([`rounds/${i}/blocks`, r["blocks"]]));
  const tracks = Array.isArray(o["tracks"]) ? o["tracks"] : [];
  trackDetails(tracks, "tracks", lists);
  return lists.flatMap(([at, l]) => (Array.isArray(l) ? l.map((v, i): [string, unknown] => [`${at}/${i}`, v]) : []));
}

const tracksHaveGesture = (xs: unknown[]): boolean =>
  xs.some((r) => isObj(r) && (WORDS.some((w) => isObj(r[w])) || (Array.isArray(r["children"]) && tracksHaveGesture(r["children"]))));

const hit = (v: unknown): boolean => (Array.isArray(v) ? v.some(hit) : isObj(v) && !("type" in v) && (("hits" in v && "text" in v) || Object.values(v).some(hit)));

function unrow(s: Obj, o: Obj): string | undefined {
  if (isObj(s["rail"]) && str(s["rail"]["label"])?.trim() === "") return "empty `rail.label`";
  if (Array.isArray(s["meta"]) && s["meta"].length > 2) return "more than two `meta` lines";
  if (Array.isArray(s["buttons"]) && s["buttons"].length > 3) return "more than three `buttons`";
  if (s["button"] != null && s["buttons"] != null) return "both `button` and `buttons`";
  const hitWhy = unhit(s);
  if (hitWhy !== undefined) return hitWhy;
  const cv = o["cells"];
  if (cv != null) {
    if (!Array.isArray(cv)) return "`cells` must be a list of rows";
    if (cv.length === 0 || cv.length > 2) return "`cells` must hold one or two rows";
    if (o["rounds"] != null) return "both `cells` and `rounds`";
    if (o["swipe"] != null) return "both `cells` and `swipe`";
    if (o["tap"] != null) return "both `cells` and `tap`";
    if (cv.some((c) => !isObj(c) || c["type"] !== "row")) return "a block other than a `row` in `cells`";
    if (cv.some((c) => isObj(c) && (c["cells"] != null || c["rail"] != null))) return "a cell row may not hold `cells` or `rail`";
  }
  return undefined;
}

function unhit(s: Obj): string | undefined {
  const l = s["subtitle"];
  if (!isObj(l) || !Array.isArray(l["hits"])) return undefined;
  const text = l["text"];
  if (typeof text !== "string") return "hits on a subtitle whose text is not a plain string";
  const n = Array.from(text).length;
  for (const r of l["hits"]) {
    const [from, to] = Array.isArray(r) ? r : [];
    if (typeof from !== "number" || typeof to !== "number") continue;
    if (from >= to) return `a hit [${from}, ${to}) that is empty or reversed`;
    if (to > n) return `a hit [${from}, ${to}) past the subtitle's ${n} characters`;
  }
  return undefined;
}

function unplaced(s: Obj): string | undefined {
  const steps = Array.isArray(s["steps"]) ? s["steps"] : [];
  if (steps.length === 0) return undefined;
  const at = s["current"] == null ? undefined : steps.some((x) => isObj(x) && x["id"] === s["current"]);
  const done = s["done"] === true;
  if (s["bars"] != null) return "a steps block with both steps and bars";
  if (at === false) return "a stepper whose current names no step";
  if (at === true && done) return "a stepper both done and at a current step";
  if (at === undefined && !done) return "a stepper with neither a current step nor done";
  return undefined;
}

function unstat(s: Obj): string | undefined {
  const pick = s["pick"];
  if (!isObj(pick)) return undefined;
  if (str(pick["name"]) === "") return "`pick.name` is empty";
  const items = s["items"];
  if (!Array.isArray(items)) return "`pick` requires `items`";
  const seen = new Set<string>();
  for (const tile of items) {
    const id = isObj(tile) ? str(tile["id"]) : undefined;
    if (!id) return "every tile needs a non-empty `id` when `pick` is set";
    if (seen.has(id)) return `duplicate tile id \`${id}\``;
    seen.add(id);
  }
  const def = str(pick["default"]);
  if (def !== undefined && !seen.has(def)) return `\`pick.default\` \`${def}\` names no tile`;
  return undefined;
}

function unscreen(s: Obj): string | undefined {
  const f = s["footer"];
  if (!isObj(f)) return undefined;
  const n = (Array.isArray(f["actions"]) ? f["actions"].length : 0) + (isObj(f["primary"]) ? 1 : 0);
  if (n === 0) return "a footer with no buttons";
  if (n > 3) return "a footer with more than three buttons";
  return undefined;
}

function unfilter(o: Obj): string | undefined {
  const action = str(o["action"]);
  const name = str(o["name"]);
  if (!action && !name) return "a filter needs `action` or `name`";
  const fields = Array.isArray(o["fields"]) ? o["fields"].filter(isObj) : [];
  const active = Array.isArray(o["active"]) ? o["active"].filter(isObj) : [];
  return unfilterClauses(fields, active);
}

function untable(o: Obj): string | undefined {
  const f = o["filters"];
  if (!isObj(f)) return undefined;
  const cols = Array.isArray(o["columns"]) ? o["columns"].filter(isObj) : [];
  const extra = Array.isArray(f["fields"]) ? f["fields"].filter(isObj) : [];
  const extraIds = new Set<string>();
  for (const x of extra) {
    const id = str(x["id"]) ?? "";
    if (extraIds.has(id)) return `two filter fields with the id ${id}`;
    extraIds.add(id);
  }
  const fields = facetFields(cols, extra);
  for (const x of extra) if (!fields.some((y) => y["id"] === x["id"])) fields.push(x);
  const active = Array.isArray(f["active"]) ? f["active"].filter(isObj) : [];
  return unfilterClauses(fields, active);
}

function facetFields(cols: Obj[], extra: Obj[]): Obj[] {
  const fields: Obj[] = [];
  for (const c of cols) {
    if (c["facet"] !== true) continue;
    const id = str(c["id"]) ?? "";
    const override = extra.find((x) => x["id"] === id);
    if (override) {
      fields.push(override);
      continue;
    }
    const kind = COLUMN_FILTER[str(c["kind"]) ?? ""];
    if (kind) fields.push({ id, kind });
  }
  return fields;
}

const COLUMN_FILTER: Record<string, string> = { tone: "pick", pick: "pick", text: "text", number: "number", money: "number", bar: "number", date: "date", check: "bool" };

const FILTER_OPS: Record<string, readonly string[]> = {
  pick: ["is", "is_not"],
  text: ["is", "is_not", "contains"],
  number: ["gt", "lt", "between", "is", "is_not"],
  date: ["between", "gt", "lt", "is"],
  bool: ["is"],
};

function unfilterClauses(fields: Obj[], active: Obj[]): string | undefined {
  const ids = new Set<string>();
  for (const f of fields) {
    const id = str(f["id"]) ?? "";
    if (!id.trim()) return "a filter field needs an `id`";
    if (ids.has(id)) return `two filter fields with the id ${id}`;
    ids.add(id);
  }
  for (const c of active) {
    const why = unclause(fields, c);
    if (why) return why;
  }
  return undefined;
}

const ARITY: Record<string, (n: number) => boolean> = { is: (n) => n > 0, is_not: (n) => n > 0, contains: (n) => n === 1, gt: (n) => n === 1, lt: (n) => n === 1, between: (n) => n === 2 };
const VALUE_OK: Record<string, [(v: string) => boolean, string]> = {
  number: [(v) => /^[+-]?([0-9]+\.?[0-9]*|\.[0-9]+)$/.test(v.replace(/[,\s]/g, "")) && Number.isFinite(Number(v.replace(/[,\s]/g, ""))), "has a non-numeric value"],
  date: [(v) => /^\d{4}-\d{2}-\d{2}$/.test(v.trim()), "requires ISO YYYY-MM-DD values"],
  bool: [(v) => ["true", "false", "yes", "no", "1", "0"].includes(v.trim().toLowerCase()), "requires boolean values"],
};

function unclause(fields: Obj[], c: Obj): string | undefined {
  const fid = str(c["field"]) ?? "";
  const f = fields.find((x) => x["id"] === fid);
  if (!f) return `filter clause names unknown field \`${fid}\``;
  const kind = str(f["kind"]) ?? "";
  const op = str(c["op"]) ?? "";
  const custom = Array.isArray(f["ops"]) ? f["ops"].filter((x): x is string => typeof x === "string") : undefined;
  if (!(FILTER_OPS[kind] ?? []).includes(op) || (custom && !custom.includes(op))) return `operator \`${op}\` is not allowed for field \`${fid}\``;
  const vals = Array.isArray(c["values"]) ? c["values"].filter((x): x is string => typeof x === "string") : [];
  if (!vals.every((v) => v.trim() !== "") || !(ARITY[op]?.(vals.length) ?? false)) return `operator \`${op}\` on \`${fid}\` has invalid values`;
  const check = VALUE_OK[kind];
  return check && !vals.every(check[0]) ? `${kind} filter \`${fid}\` ${check[1]}` : undefined;
}

function filterKeys(o: Obj): string[] {
  const name = str(o["name"]);
  if (!name) return [];
  const out = [name, `${name}.query`];
  if (Array.isArray(o["fields"])) {
    for (const f of o["fields"]) {
      const id = isObj(f) ? str(f["id"]) : undefined;
      if (id) out.push(`${name}.${id}`, `${name}.${id}.op`);
    }
  }
  return out;
}

function untimelineTracks(xs: unknown[]): string | undefined {
  for (const r of xs) {
    if (!isObj(r)) continue;
    if (Array.isArray(r["actions"])) {
      const menus = r["actions"].filter((a) => isObj(a) && Array.isArray(a["menu"]) && a["menu"].length > 0).length;
      const buttons = r["actions"].length - menus;
      if (buttons > 6) return "a timeline track takes at most six action buttons";
      if (menus > 1) return "a timeline track takes at most one action menu";
    }
    if (Array.isArray(r["children"])) {
      const why = untimelineTracks(r["children"]);
      if (why !== undefined) return why;
    }
  }
  return undefined;
}

function untimeline(s: Obj): string | undefined {
  return Array.isArray(s["tracks"]) ? untimelineTracks(s["tracks"]) : undefined;
}

class Walk {
  ids = new Map<string, string>();
  acts = new Map<string, string>();
  keys: string[] = [];
  rows = new Set<string>();
  aims: [string, string][] = [];
  stage = new StoryRefs();
  lands: [string, string, string][] = [];
  out: Fault[] = [];
  app: readonly string[];
  constructor(app: readonly string[]) {
    this.app = app;
  }

  block(v: unknown, at: string, scope: string): void {
    if (!isObj(v)) {
      this.out.push({ fault: "shape", kind: "", why: "a block that is no object" });
      return;
    }
    const kind = str(v["type"]) ?? "";
    const id = str(v["id"]);
    const tlNeed = kind === "timeline" && (v["fold"] === "one" || (Array.isArray(v["tracks"]) && tracksHaveGesture(v["tracks"])));
    if (id === "") this.out.push({ fault: "unnamed", kind });
    else if (id !== undefined) {
      const first = this.ids.get(id);
      this.ids.set(id, at);
      if (first !== undefined) this.out.push({ fault: "twice", id, at: [first, at] });
    } else if (kind === "island" || (kind === "steps" && v["style"] === "play") || tlNeed || WORDS.some((w) => isObj(v[w]))) this.out.push({ fault: "unnamed", kind });
    const core = KINDS.includes(kind);
    const fallback = isObj(v["fallback"]) ? str(v["fallback"]["title"]) : undefined;
    if ((kind === "island" || (this.app.includes(kind) && !core)) && !fallback) this.out.push({ fault: "bare", kind, id: id ?? "" });
    if (core) {
      const inner = id || scope;
      const top = shallow(v);
      if (kind === "tree") this.nodes(top, at, inner);
      else if (kind === "command") this.commands(top, at, inner);
      else this.sends(sentOnce(top), at, inner);
      this.core(kind, v, top);
      const items = isObj(v["backdrop"]) && Array.isArray(v["backdrop"]["items"]) ? v["backdrop"]["items"] : [];
      items.forEach((it, i) => isObj(it) && isObj(it["land"]) && typeof it["land"]["on"] === "string" && this.lands.push([at, `${at}/backdrop/items/${i}`, it["land"]["on"]]));
      const own = (kind === "screen" && v["focus"] !== true) || kind === "modal" || kind === "sheet";
      for (const [p, c] of placed(v)) {
        if (isObj(c) && c["type"] === "section" && c["side"] === true && !(own && p.startsWith("blocks/")))
          this.out.push({ fault: "shape", kind: "section", why: "side is set on a section that is not a non-focus screen's or a modal's own block" });
        this.block(c, `${at}/${p}`, inner);
      }
    } else if (!this.app.includes(kind)) this.out.push({ fault: "unknown", kind });
  }

  nodes(v: Obj, at: string, scope: string) {
    const held = ["nodes", "children"];
    this.sends(Object.fromEntries(Object.entries(v).filter(([k]) => !held.includes(k))), at, scope);
    for (const k of held) (Array.isArray(v[k]) ? v[k] : []).forEach((n, i) => isObj(n) && this.nodes(n, `${at}/${k}/${i}`, `${scope}/${str(n["id"]) ?? ""}`));
  }

  commands(v: Obj, at: string, scope: string) {
    const without = (o: Obj, k: string) => Object.fromEntries(Object.entries(o).filter(([f]) => f !== k));
    this.sends(without(v, "groups"), at, scope);
    (Array.isArray(v["groups"]) ? v["groups"] : []).forEach((g, i) => {
      if (!isObj(g)) return;
      this.sends(without(g, "items"), `${at}/groups/${i}`, scope);
      (Array.isArray(g["items"]) ? g["items"] : []).forEach((n, j) => isObj(n) && this.sends(n, `${at}/groups/${i}/items/${j}`, `${scope}/${str(n["id"]) ?? ""}`));
    });
  }

  sends(v: unknown, at: string, scope: string) {
    if (Array.isArray(v)) return v.forEach((x, i) => (isObj(x) || Array.isArray(x)) && this.sends(x, `${at}/${i}`, scope));
    if (!isObj(v)) return;
    if ((("values" in v && "menu" in v) || "bars" in v) && "id" in v) scope = `${scope}/${JSON.stringify(v["id"])}`;
    for (const k of LINKS) {
      const url = str(v[k]);
      if (url !== undefined && !linkable(url)) this.out.push({ fault: "link", at, url });
    }
    const action = str(v["action"]);
    if (action !== undefined) {
      const key = JSON.stringify([scope, action]);
      const first = this.acts.get(key);
      this.acts.set(key, at);
      if (first !== undefined) this.out.push({ fault: "act-twice", block: scope, action, at: [first, at] });
    }
    const value = str(v["value"]);
    for (const k of sorted(v)) if (k !== "fallback" && (isObj(v[k]) || Array.isArray(v[k]))) this.sends(v[k], `${at}/${k}`, (k === "acts" || k === "muted") && value !== undefined ? `${scope}/${value}` : scope);
  }

  core(kind: string, o: Obj, top: Obj) {
    const def = defs[kinds[kind] ?? ""];
    if (!fits({ $ref: "#/$defs/Block" }, top) || typeof def !== "object") {
      this.out.push({ fault: "shape", kind, why: "a block that does not fit its kind" });
    } else {
      const known = props(def, top);
      for (const field of sorted(top)) if (!(field in known) && field !== "type" && field !== "fallback") this.out.push({ fault: "extra", kind, field });
      const why =
        kind === "steps"
          ? (storyUnfit(top) ?? unplaced(top))
          : kind === "row"
            ? unrow(top, o)
            : kind === "stat"
              ? unstat(top)
              : kind === "screen"
                ? unscreen(top)
                : kind === "timeline"
                  ? untimeline(top)
                  : kind === "filter"
                    ? unfilter(o)
                    : kind === "table"
                      ? untable(o)
                      : undefined;
      if (why !== undefined) this.out.push({ fault: "shape", kind, why });
      if (Object.entries(o).some(([f, v]) => (kind !== "row" || f !== "subtitle") && hit(v))) this.out.push({ fault: "shape", kind, why: "hits on a label that is not a row's subtitle" });
    }
    const topFields = Array.isArray(o["fields"]) ? o["fields"] : [];
    const groupedFields = Array.isArray(o["groups"]) ? o["groups"].flatMap((g) => (isObj(g) && Array.isArray(g["fields"]) ? g["fields"] : [])) : [];
    const fields = kind === "form" || kind === "config" ? [...topFields, ...groupedFields] : [];
    const pick = kind === "stat" && isObj(o["pick"]) ? str(o["pick"]["name"]) : undefined;
    const tlKey = kind === "timeline" && o["fold"] === "one" ? str(o["id"]) : undefined;
    const names =
      kind === "chips" || kind === "choice"
        ? [o["name"]]
        : kind === "filter"
          ? filterKeys(o)
          : kind === "stat"
            ? pick
              ? [pick]
              : []
            : kind === "timeline"
              ? tlKey
                ? [tlKey]
                : []
              : fields.map((f) => (isObj(f) ? f["name"] : undefined));
    for (const n of names) if (typeof n === "string") this.keys.push(n);
    const id = str(o["id"]);
    if ((kind === "list" || kind === "table") && id !== undefined) this.rows.add(id);
    if (kind === "message" || kind === "steps") this.stage.walk(kind, o, id, this.keys);
    for (const f of fields) if (isObj(f) && f["type"] === "search" && typeof f["name"] === "string" && typeof f["filters"] === "string") this.aims.push([f["name"], f["filters"]]);
  }
}

function gets(v: unknown, out: string[]) {
  if (Array.isArray(v)) return v.forEach((x) => gets(x, out));
  if (!isObj(v)) return;
  const keys = Object.keys(v);
  const get = str(v["get"]);
  if (keys.length === 1 && get !== undefined) return out.push(get);
  for (const k of keys) if (k !== "calc") gets(v[k], out);
}

/// Every fault of the screen, given the app's own kinds, as the crate's `Built::check`; takes JSON from anywhere.
export function check(screen: unknown, app: readonly string[] = []): Fault[] {
  const w = new Walk(app);
  for (const kind of app) if (KINDS.includes(kind)) w.out.push({ fault: "clash", kind });
  if (isObj(screen) && isObj(screen["state"])) w.keys.push(...sorted(screen["state"]));
  w.block(screen, "", "");
  for (const [field, id] of w.aims) if (!w.rows.has(id)) w.out.push({ fault: "aim", field, id });
  w.out.push(...w.stage.faults(w.ids));
  for (const [holder, item, on] of w.lands) if (`${w.ids.get(on) ?? holder}/`.startsWith(`${holder}/`)) w.out.push({ fault: "land", item, on });
  const declared = new Set<string>();
  const twice = w.keys.filter((k) => declared.has(k) || !declared.add(k));
  const used: string[] = [];
  gets(screen, used);
  const state = new Set([...twice, ...used.filter((k) => !declared.has(k))]);
  for (const key of [...state].sort()) w.out.push({ fault: "state", key });
  return w.out;
}

function named(v: unknown, out: Set<string>) {
  if (Array.isArray(v)) return v.forEach((x) => named(x, out));
  if (!isObj(v)) return;
  const action = str(v["action"]);
  if (action !== undefined) out.add(action);
  for (const x of Object.values(v)) named(x, out);
}

/// Every action name the screen can send, sorted, each once.
export function actions(screen: Built): string[] {
  const out = new Set<string>();
  named(screen, out);
  return [...out].sort();
}
