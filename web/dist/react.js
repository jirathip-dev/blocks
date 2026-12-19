// react/src/arrange.ts
import { useLayoutEffect, useRef, useState } from "react";

// src/core/gesture.ts
var WORDS = ["reorder", "move", "stretch", "edit", "draw", "remove"];
var same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function step(p, e, start2) {
  const live3 = p.at === "pressed" || p.at === "dragging" || p.at === "previewing";
  if (p.at === "idle" && e.on === "press") return [{ at: "pressed" }, null];
  if (p.at === "pressed" && e.on === "release") return [{ at: "idle" }, "tap"];
  if (live3 && e.on === "move") return e.c == null ? [{ at: "dragging" }, null] : [{ at: "previewing", c: e.c }, null];
  if (live3 && e.on === "cancel" || p.at === "dragging" && e.on === "release") return [{ at: "idle" }, null];
  if (p.at === "previewing" && e.on === "release") return same(p.c, start2) ? [{ at: "idle" }, null] : [{ at: "sent", c: p.c }, { send: p.c }];
  if (p.at === "sent" && e.on === "answer") return e.ok ? [{ at: "confirmed" }, null] : [{ at: "refused", why: e.why ?? "" }, null];
  if ((p.at === "confirmed" || p.at === "refused") && e.on === "settled") return [{ at: "idle" }, null];
  return [p, null];
}

// src/core/layout.ts
var MAX_DEPTH = 6;
var kids = (n) => Object.values(n.slots ?? {}).flat();
var height = (n) => 1 + Math.max(0, ...kids(n).map(height));
var move = (id, into, slot2, before2) => ({ edit: "move", id, into, slot: slot2, before: before2 });
function path(n, id) {
  if (n.id === id) return [n.id];
  for (const k of kids(n)) {
    const p = path(k, id);
    if (p) return [n.id, ...p];
  }
  return null;
}
function stay(n, grabbed) {
  for (const [slot2, list5] of Object.entries(n.slots ?? {})) {
    const i = list5.findIndex((k) => k.id === grabbed);
    if (i >= 0) return move(grabbed, n.id, slot2, list5[i + 1]?.id ?? null);
  }
  for (const k of kids(n)) {
    const s = stay(k, grabbed);
    if (s) return s;
  }
  return null;
}
function places(tree, slots, grabbed) {
  const at3 = path(tree, grabbed);
  const g = at3 && at3.length > 1 ? walkTo(tree, grabbed) : void 0;
  if (!at3 || !g) return [];
  const [h5, depth, above] = [height(g), at3.length, at3.slice(0, -1)];
  const out2 = [];
  const walk = (host, d3) => {
    if (host.type === "screen") return;
    const fits2 = d3 + h5 <= MAX_DEPTH;
    for (const slot2 of [...slots[host.type] ?? []].sort()) {
      for (const k of host.slots?.[slot2] ?? []) {
        if (k.id === grabbed) continue;
        if (fits2) out2.push(move(grabbed, host.id, slot2, k.id));
        if (fits2 && !above.includes(k.id) && depth + height(k) <= MAX_DEPTH + 1) out2.push({ edit: "swap", a: grabbed, b: k.id });
        walk(k, d3 + 1);
      }
      if (fits2) out2.push(move(grabbed, host.id, slot2, null));
    }
  };
  walk(tree, 1);
  return out2;
}
function walkTo(n, id) {
  if (n.id === id) return n;
  for (const k of kids(n)) {
    const f = walkTo(k, id);
    if (f) return f;
  }
  return void 0;
}

// src/core/kind/steps/play.ts
var isStory = (o) => o["type"] === "steps" && o["style"] === "play" && Array.isArray(o["stories"]);
var storyNamed = (b) => new Set(b.stories.flatMap((s) => s.steps.flatMap((x) => [...x.show ?? [], ...x.hide ?? []])));
function storyAt(b, held6) {
  if (typeof held6 === "string") {
    const cut = held6.lastIndexOf("/");
    const i = b.stories.findIndex((s) => s.id === held6.slice(0, cut));
    const n = Number(held6.slice(cut + 1));
    const len = b.stories[i]?.steps.length ?? 0;
    if (cut >= 0 && i >= 0 && /^\+?\d+$/.test(held6.slice(cut + 1)) && n >= 1 && n <= len) return [i, n];
  }
  return [0, b.stories[0]?.steps.length ?? 0];
}
function storyHidden(b, [i, n]) {
  const out2 = storyNamed(b);
  for (const s of (b.stories[i]?.steps ?? []).slice(0, n)) {
    for (const id of s.show ?? []) out2.delete(id);
    for (const id of s.hide ?? []) out2.add(id);
  }
  return out2;
}
function storyHides(b, s, id, hidden4) {
  if (!isStory(b) || id === void 0) return;
  for (const x of storyHidden(b, storyAt(b, s[id]))) hidden4.add(x);
}

// src/core/eval.ts
var own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
var rec = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var UNKNOWN = { "?": null };
var PAIRS = { eq: 2, lt: 2, has: 2, add: 2, sub: 2, mul: 2, div: 2, pick: 3 };
var PATTERNS = ["filled", "email", "url", "number"];
function read(v) {
  if (Array.isArray(v)) return void 0;
  if (!rec(v)) return v;
  const keys4 = Object.keys(v);
  const k = keys4[0] ?? "";
  const a = v[k];
  const one = (x) => x === void 0 ? UNKNOWN : { [k]: x };
  const list5 = (n) => {
    if (!Array.isArray(a) || n !== void 0 && a.length !== n) return UNKNOWN;
    const xs = a.map(read);
    return xs.includes(void 0) ? UNKNOWN : { [k]: xs };
  };
  if (keys4.length !== 1) return UNKNOWN;
  if (k === "get") return typeof a === "string" ? v : UNKNOWN;
  if (k === "not" || k === "len") return one(read(a));
  if (k === "all" || k === "any" || k === "cat") return list5();
  if (own(PAIRS, k)) return list5(PAIRS[k]);
  if (k === "is" && rec(a) && typeof a["pattern"] === "string" && "value" in a) {
    const x = read(a["value"]);
    return x === void 0 ? UNKNOWN : { is: { value: x, pattern: a["pattern"] } };
  }
  return UNKNOWN;
}
function sound(e) {
  if (!rec(e)) return true;
  const [k = "", a] = Object.entries(e)[0] ?? [];
  if (k === "?") return false;
  if (k === "is") return rec(a) && PATTERNS.includes(String(a["pattern"])) && sound(a["value"]);
  return Array.isArray(a) ? a.every(sound) : k === "get" || sound(a);
}
var flag = (l) => l === null ? false : typeof l === "boolean" ? l : void 0;
var or = (b) => b ?? null;
var num = (f) => Number.isFinite(f) ? f : null;
var text = (l) => l === null ? "" : String(l);
var blank = /\p{White_Space}/u;
var trim = (s) => s.replace(/^\p{White_Space}+|\p{White_Space}+$/gu, "");
var points = (s) => Array.from(s, (c) => c.codePointAt(0) ?? 0);
function before(a, b) {
  const [x, y] = [points(a), points(b)];
  const i = x.findIndex((c, j) => c !== y[j]);
  return i < 0 ? x.length < y.length : i < y.length && (x[i] ?? 0) < (y[i] ?? 0);
}
function email(s) {
  const at3 = s.indexOf("@");
  if (at3 < 0) return false;
  const [user, host] = [s.slice(0, at3), s.slice(at3 + 1)];
  const dot2 = host.indexOf(".");
  return user !== "" && dot2 > 0 && dot2 + 1 < host.length && !host.endsWith(".") && !host.includes("@") && !blank.test(s);
}
function url(s) {
  const rest = s.startsWith("https://") ? s.slice(8) : s.startsWith("http://") ? s.slice(7) : void 0;
  return rest !== void 0 && rest !== "" && !rest.startsWith("/") && !blank.test(s);
}
function is(l, p) {
  if (p === "filled") return typeof l === "string" ? trim(l) !== "" : l !== null;
  if (p === "number" && typeof l === "number") return true;
  if (typeof l !== "string") return null;
  const t = trim(l);
  if (p === "number") return /^[+-]?([0-9]+\.?[0-9]*|\.[0-9]+)([eE][+-]?[0-9]+)?$/.test(t) && Number.isFinite(Number(t));
  return p === "email" ? email(l) : p === "url" ? url(l) : null;
}
function ev(e, s) {
  if (!rec(e)) return e === null || typeof e === "boolean" || typeof e === "number" || typeof e === "string" ? e : null;
  const [k = "", a] = Object.entries(e)[0] ?? [];
  const xs = (Array.isArray(a) ? a : [a]).map((x2) => k === "is" ? null : ev(x2, s));
  const [x = null, y = null] = xs;
  const n = typeof x === "number" && typeof y === "number" ? { x, y } : void 0;
  const flags = xs.map(flag);
  switch (k) {
    case "get":
      return typeof a === "string" && own(s, a) ? s[a] ?? null : null;
    case "not":
      return or(flag(x) === void 0 ? void 0 : !flag(x));
    case "all":
      return or(flags.includes(void 0) ? void 0 : flags.every(Boolean));
    case "any":
      return or(flags.includes(void 0) ? void 0 : flags.some(Boolean));
    case "eq":
      return x === y;
    case "lt":
      return n ? n.x < n.y : typeof x === "string" && typeof y === "string" ? before(x, y) : null;
    case "len":
      return typeof x === "string" ? points(x).length : null;
    case "has":
      return typeof x === "string" && typeof y === "string" ? x.includes(y) : null;
    case "is":
      return rec(a) ? is(ev(a["value"], s), a["pattern"]) : null;
    case "add":
      return n ? num(n.x + n.y) : null;
    case "sub":
      return n ? num(n.x - n.y) : null;
    case "mul":
      return n ? num(n.x * n.y) : null;
    case "div":
      return n ? num(n.x / n.y) : null;
    case "cat":
      return xs.map(text).join("");
    case "pick":
      return flags[0] === void 0 ? null : xs[flags[0] ? 1 : 2] ?? null;
  }
  return null;
}
function evaluate(e, s) {
  const x = read(e);
  return x === void 0 ? null : ev(x, s);
}
function holds(e, s) {
  const x = e == null ? void 0 : read(e);
  return x === void 0 || !sound(x) ? void 0 : ev(x, s) === true;
}
var list = (v) => Array.isArray(v) ? v.filter(rec) : [];
var trackDetails = (ts) => ts.flatMap((r) => [...list(r["detail"]), ...trackDetails(list(r["children"]))]);
var trackActs = (ts) => ts.flatMap((r) => [...list(r["actions"]), ...WORDS.map((w2) => r[w2]).filter(rec), ...trackActs(list(r["children"]))]);
var kids2 = (b) => [...list(b["blocks"]), ...list(b["rows"]), ...list(b["cells"]), ...b["type"] === "row" ? [] : list(b["buttons"]), ...[...list(b["rounds"]), ...list(b["items"])].flatMap((r) => list(r["blocks"])), ...b["type"] === "row" ? list(b["detail"]) : [], ...trackDetails(list(b["tracks"]))];
var named = (b) => [...list(b["fields"]), ...list(b["groups"]).flatMap((g) => list(g["fields"]))].filter((f) => typeof f["name"] === "string");
var actionOf = (a) => {
  const k = a["action"] ?? (rec(a["tap"]) ? a["tap"]["action"] : void 0);
  return typeof k === "string" ? k : void 0;
};
var acts = (b) => {
  const foot3 = rec(b["footer"]) ? [...list(b["footer"]["actions"]), ...rec(b["footer"]["primary"]) ? [b["footer"]["primary"]] : []] : [];
  const all = [...list(b["actions"]), ...list(b["swipe"]), ...list(b["menu"]), ...b["type"] === "row" ? list(b["buttons"]) : [], ...list(b["footer"]).flatMap((f) => list(f["menu"])), ...foot3, ...trackActs(list(b["tracks"])), ...[b["button"], ...WORDS.map((w2) => b[w2])].filter(rec)];
  return [...all, ...all.flatMap((a) => list(a["menu"]))];
};
function view(screen2, s) {
  const v = { hidden: /* @__PURE__ */ new Set(), disabled: /* @__PURE__ */ new Set(), says: {}, acts: /* @__PURE__ */ new Set(), values: {} };
  const walk = (b) => {
    const id = typeof b["id"] === "string" ? b["id"] : void 0;
    if (holds(b["show"], s) === false) {
      if (id !== void 0) v.hidden.add(id);
      return;
    }
    storyHides(b, s, id, v.hidden);
    if (holds(b["enabled"], s) === false && id !== void 0) v.disabled.add(id);
    let failing = false;
    for (const f of named(b)) {
      const name = String(f["name"]);
      if (holds(f["show"], s) === false) {
        v.hidden.add(name);
        continue;
      }
      if (holds(f["enabled"], s) === false) v.disabled.add(name);
      const bad = list(f["checks"]).find((c) => typeof c["say"] === "string" && holds(c["ok"], s) === false);
      if (bad) {
        failing = true;
        v.says[name] = String(bad["say"]);
      }
    }
    if (failing && id !== void 0) v.disabled.add(id);
    for (const a of acts(b)) {
      const k = actionOf(a);
      if (k !== void 0 && holds(a["enabled"], s) === false) v.acts.add(k);
    }
    for (const i of [b, ...list(b["items"])]) {
      const k = rec(i["value"]) ? i["value"]["get"] : void 0;
      if (typeof k === "string") v.values[k] = text(own(s, k) ? s[k] ?? null : null);
    }
    kids2(b).forEach(walk);
  };
  if (rec(screen2)) walk(screen2);
  return v;
}
var find = (b, id) => b["id"] === id ? b : kids2(b).reduce((got, c) => got ?? find(c, id), void 0);

// src/core/table.ts
var SIGN = { THB: "\u0E3F", USD: "$", EUR: "\u20AC" };
var at = (r, id) => r.cells[id];
var isDressed = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && "value" in v;
var isAct = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && "label" in v;
var cellValue = (v) => isDressed(v) ? v.value : v;
var cellBadge = (v) => isDressed(v) ? v.badge ?? void 0 : void 0;
var cellSub = (v) => isDressed(v) ? v.sub ?? void 0 : void 0;
var keepDress = (was, next) => {
  const v = cellValue(next);
  return isDressed(was) && v !== void 0 ? { ...was, value: v } : next;
};
var unit = (c) => c.kind === "money" ? c.currency ? SIGN[c.currency] ?? c.currency : null : c.unit;
var grouped = (v, d3, fixed3) => v.toLocaleString("en-US", { minimumFractionDigits: fixed3 ? d3 : 0, maximumFractionDigits: d3 });
var number = (c, v) => grouped(v, c.digits ?? 2, c.kind === "money");
function total(c, rows5) {
  const cells = rows5.map((r) => cellValue(at(r, c.id))).filter((v) => v !== void 0);
  const vs = cells.filter((v) => typeof v === "number");
  const sum = vs.reduce((a, v) => a + v, 0);
  if (!c.total) return null;
  if (c.total === "count") return ["count", String(cells.length)];
  if (!vs.length) return ["", "\u2014"];
  return c.total === "avg" ? ["avg", grouped(sum / vs.length, 1, false)] : ["", number(c, sum)];
}

// src/gen/words.ts
var words = {
  was: ["was", "\u0E40\u0E14\u0E34\u0E21"],
  changed: ["changed", "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E25\u0E49\u0E27"],
  default: ["default", "\u0E04\u0E48\u0E32\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19"],
  and: [" and ", " \u0E41\u0E25\u0E30 "],
  more: [" and {n} more", " \u0E41\u0E25\u0E30\u0E2D\u0E35\u0E01 {n} \u0E04\u0E19"],
  unread: ["{n} unread", "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E2D\u0E48\u0E32\u0E19 {n}"],
  dot: ["Unread", "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E2D\u0E48\u0E32\u0E19"],
  asks: [", needs you", " \u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E04\u0E38\u0E13"],
  copy: ["Copy", "\u0E04\u0E31\u0E14\u0E25\u0E2D\u0E01"],
  copied: ["Copied", "\u0E04\u0E31\u0E14\u0E25\u0E2D\u0E01\u0E41\u0E25\u0E49\u0E27"],
  reveal: ["Show", "\u0E41\u0E2A\u0E14\u0E07"],
  conceal: ["Hide", "\u0E0B\u0E48\u0E2D\u0E19"],
  pin: ["pin", "\u0E1B\u0E31\u0E01\u0E2B\u0E21\u0E38\u0E14"],
  unpin: ["unpin", "\u0E40\u0E25\u0E34\u0E01\u0E1B\u0E31\u0E01\u0E2B\u0E21\u0E38\u0E14"],
  pinSide: ["pin sidebar", "\u0E1B\u0E31\u0E01\u0E2B\u0E21\u0E38\u0E14\u0E41\u0E16\u0E1A\u0E02\u0E49\u0E32\u0E07"],
  unpinSide: ["unpin sidebar", "\u0E40\u0E25\u0E34\u0E01\u0E1B\u0E31\u0E01\u0E2B\u0E21\u0E38\u0E14\u0E41\u0E16\u0E1A\u0E02\u0E49\u0E32\u0E07"],
  into: ["into", "\u0E25\u0E07\u0E01\u0E25\u0E38\u0E48\u0E21"],
  intoGroup: ["Into group", "\u0E25\u0E07\u0E01\u0E25\u0E38\u0E48\u0E21"],
  columns: ["columns", "\u0E04\u0E2D\u0E25\u0E31\u0E21\u0E19\u0E4C"],
  density: ["density", "\u0E04\u0E27\u0E32\u0E21\u0E2B\u0E19\u0E32\u0E41\u0E19\u0E48\u0E19"],
  densityAt: ["density \xB7 {d}", "\u0E04\u0E27\u0E32\u0E21\u0E2B\u0E19\u0E32\u0E41\u0E19\u0E48\u0E19 \xB7 {d}"],
  rowDensity: ["Row density", "\u0E04\u0E27\u0E32\u0E21\u0E2B\u0E19\u0E32\u0E41\u0E19\u0E48\u0E19\u0E02\u0E2D\u0E07\u0E41\u0E16\u0E27"],
  compact: ["Compact", "\u0E01\u0E23\u0E30\u0E0A\u0E31\u0E1A"],
  densityDefault: ["Default", "\u0E04\u0E48\u0E32\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19"],
  comfortable: ["Comfortable", "\u0E42\u0E1B\u0E23\u0E48\u0E07"],
  colsHidden: ["columns \xB7 {n} hidden", "\u0E04\u0E2D\u0E25\u0E31\u0E21\u0E19\u0E4C \xB7 \u0E0B\u0E48\u0E2D\u0E19 {n}"],
  row1: ["{n} row", "{n} \u0E41\u0E16\u0E27"],
  rowsN: ["{n} rows", "{n} \u0E41\u0E16\u0E27"],
  rowsOf: ["{n} of {m} rows", "{n} \u0E08\u0E32\u0E01 {m} \u0E41\u0E16\u0E27"],
  sort: ["sort", "\u0E40\u0E23\u0E35\u0E22\u0E07"],
  sortLabel: ["Sort", "\u0E40\u0E23\u0E35\u0E22\u0E07"],
  asSent: ["as sent", "\u0E15\u0E32\u0E21\u0E40\u0E14\u0E34\u0E21"],
  sortSent: ["sort: as sent", "\u0E40\u0E23\u0E35\u0E22\u0E07: \u0E15\u0E32\u0E21\u0E40\u0E14\u0E34\u0E21"],
  sortBy: ["sort: {col} {dir}", "\u0E40\u0E23\u0E35\u0E22\u0E07: {col} {dir}"],
  selected: ["{n} selected", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E41\u0E25\u0E49\u0E27 {n}"],
  export: ["export", "\u0E2A\u0E48\u0E07\u0E2D\u0E2D\u0E01"],
  exportSel: ["{n} selected rows", "\u0E41\u0E16\u0E27\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01 {n} \u0E41\u0E16\u0E27"],
  exportAll: ["{n} rows, as sorted and shown", "{n} \u0E41\u0E16\u0E27 \u0E15\u0E32\u0E21\u0E17\u0E35\u0E48\u0E40\u0E23\u0E35\u0E22\u0E07\u0E41\u0E25\u0E30\u0E41\u0E2A\u0E14\u0E07"],
  filter: ["filter", "\u0E01\u0E23\u0E2D\u0E07"],
  total: ["Total", "\u0E23\u0E27\u0E21"],
  dismissNamed: ["Dismiss {title}", "\u0E1B\u0E34\u0E14 {title}"],
  turnEdit: ["Edit", "\u0E41\u0E01\u0E49\u0E44\u0E02"],
  turnDone: ["Done", "\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E34\u0E49\u0E19"],
  numpad: ["Number pad", "\u0E41\u0E1B\u0E49\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02"],
  padMinus: ["Minus", "\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E2B\u0E21\u0E32\u0E22\u0E25\u0E1A"],
  padPoint: ["Decimal point", "\u0E08\u0E38\u0E14\u0E17\u0E28\u0E19\u0E34\u0E22\u0E21"],
  padUndo: ["Undo", "\u0E40\u0E25\u0E34\u0E01\u0E17\u0E33"],
  padNext: ["Next", "\u0E16\u0E31\u0E14\u0E44\u0E1B"],
  unavailable: ["{label}, unavailable", "{label}, \u0E44\u0E21\u0E48\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19"],
  bold: ["Bold", "\u0E15\u0E31\u0E27\u0E2B\u0E19\u0E32"],
  italic: ["Italic", "\u0E15\u0E31\u0E27\u0E40\u0E2D\u0E35\u0E22\u0E07"],
  underline: ["Underline", "\u0E02\u0E35\u0E14\u0E40\u0E2A\u0E49\u0E19\u0E43\u0E15\u0E49"],
  bullets: ["Bulleted list", "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E31\u0E0D\u0E25\u0E31\u0E01\u0E29\u0E13\u0E4C"],
  numbers: ["Numbered list", "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02"],
  plain: ["Clear formatting", "\u0E25\u0E49\u0E32\u0E07\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A"],
  format: ["Formatting", "\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A"],
  write: ["Write", "\u0E40\u0E02\u0E35\u0E22\u0E19"],
  preview: ["Preview", "\u0E14\u0E39\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07"],
  pickFind: ["Type to search", "\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E04\u0E49\u0E19\u0E2B\u0E32"],
  pickAdd: ["Add \u201C{q}\u201D", "\u0E40\u0E1E\u0E34\u0E48\u0E21 \u201C{q}\u201D"],
  pickDrop: ["Remove {x}", "\u0E40\u0E2D\u0E32 {x} \u0E2D\u0E2D\u0E01"],
  set: ["set \u2713 \xB7 type to replace", "\u0E15\u0E31\u0E49\u0E07\u0E44\u0E27\u0E49\u0E41\u0E25\u0E49\u0E27 \u2713 \xB7 \u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E41\u0E17\u0E19\u0E17\u0E35\u0E48"],
  unset: ["not set", "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E31\u0E49\u0E07"],
  clear: ["clear", "\u0E25\u0E49\u0E32\u0E07"],
  hits: ["{n} of {m}", "{n} \u0E08\u0E32\u0E01 {m}"],
  none: ["no match", "\u0E44\u0E21\u0E48\u0E1E\u0E1A"],
  busy: ["searching", "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E04\u0E49\u0E19\u0E2B\u0E32"],
  nomatch: ["No rows match \u201C{q}\u201D.", "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E41\u0E16\u0E27\u0E17\u0E35\u0E48\u0E15\u0E23\u0E07\u0E01\u0E31\u0E1A \u201C{q}\u201D"],
  file1: ["choose file", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E44\u0E1F\u0E25\u0E4C"],
  fileN: ["add files", "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E44\u0E1F\u0E25\u0E4C"],
  photo1: ["choose photo", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E23\u0E39\u0E1B"],
  photoN: ["add photos", "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E23\u0E39\u0E1B"],
  camera: ["take photo", "\u0E16\u0E48\u0E32\u0E22\u0E23\u0E39\u0E1B"],
  replace: ["replace", "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19"],
  remove: ["remove", "\u0E25\u0E1A"],
  retry: ["retry", "\u0E25\u0E2D\u0E07\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07"],
  dismiss: ["dismiss", "\u0E1B\u0E34\u0E14"],
  image: ["images", "\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E"],
  photo: ["photo", "\u0E23\u0E39\u0E1B\u0E16\u0E48\u0E32\u0E22"],
  pdf: ["PDF", "PDF"],
  sheet: ["sheets", "\u0E44\u0E1F\u0E25\u0E4C\u0E15\u0E32\u0E23\u0E32\u0E07"],
  or: [" or ", " \u0E2B\u0E23\u0E37\u0E2D "],
  upTo: ["up to {mb} MB", "\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 {mb} MB"],
  each: ["up to {mb} MB each", "\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 {mb} MB \u0E15\u0E48\u0E2D\u0E44\u0E1F\u0E25\u0E4C"],
  uploading: ["uploading {p} %", "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14 {p} %"],
  failed: ["upload failed", "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08"],
  onlyType: ["refused: only {types}", "\u0E44\u0E21\u0E48\u0E23\u0E31\u0E1A: \u0E23\u0E31\u0E1A\u0E40\u0E09\u0E1E\u0E32\u0E30{types}"],
  tooBig: ["refused: {size} is over {mb} MB", "\u0E44\u0E21\u0E48\u0E23\u0E31\u0E1A: {size} \u0E40\u0E01\u0E34\u0E19 {mb} MB"],
  off: ["uploads are off here", "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48"],
  wait1: ["waiting for {n} upload", "\u0E23\u0E2D\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14 {n} \u0E44\u0E1F\u0E25\u0E4C"],
  waitN: ["waiting for {n} uploads", "\u0E23\u0E2D\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14 {n} \u0E44\u0E1F\u0E25\u0E4C"],
  stuck: ["an upload failed: retry or remove it", "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08: \u0E25\u0E2D\u0E07\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07\u0E2B\u0E23\u0E37\u0E2D\u0E25\u0E1A"],
  files: ["{label}, {n} files", "{label}, {n} \u0E44\u0E1F\u0E25\u0E4C"],
  ghost: ["before photo", "\u0E23\u0E39\u0E1B\u0E01\u0E48\u0E2D\u0E19"],
  before: ["before", "\u0E01\u0E48\u0E2D\u0E19"],
  after: ["after", "\u0E2B\u0E25\u0E31\u0E07"],
  usePhoto: ["use photo", "\u0E43\u0E0A\u0E49\u0E23\u0E39\u0E1B\u0E19\u0E35\u0E49"],
  close: ["close", "\u0E1B\u0E34\u0E14"],
  camBlocked: ["the camera is blocked here", "\u0E01\u0E25\u0E49\u0E2D\u0E07\u0E16\u0E39\u0E01\u0E1B\u0E34\u0E14\u0E2D\u0E22\u0E39\u0E48"],
  camNone: ["no camera here", "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E01\u0E25\u0E49\u0E2D\u0E07\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48"],
  camPick: ["the device's own camera or photo picker opens instead, with no before photo over it", "\u0E08\u0E30\u0E40\u0E1B\u0E34\u0E14\u0E01\u0E25\u0E49\u0E2D\u0E07\u0E2B\u0E23\u0E37\u0E2D\u0E04\u0E25\u0E31\u0E07\u0E23\u0E39\u0E1B\u0E02\u0E2D\u0E07\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E41\u0E17\u0E19 \u0E42\u0E14\u0E22\u0E44\u0E21\u0E48\u0E21\u0E35\u0E23\u0E39\u0E1B\u0E01\u0E48\u0E2D\u0E19\u0E0B\u0E49\u0E2D\u0E19"],
  camOpen: ["open camera", "\u0E40\u0E1B\u0E34\u0E14\u0E01\u0E25\u0E49\u0E2D\u0E07"],
  scan: ["scan pages", "\u0E2A\u0E41\u0E01\u0E19\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23"],
  rescan: ["scan again", "\u0E2A\u0E41\u0E01\u0E19\u0E43\u0E2B\u0E21\u0E48"],
  scanHint: ["makes one A4 PDF \xB7 up to {max} pages", "\u0E44\u0E14\u0E49 PDF \u0E02\u0E19\u0E32\u0E14 A4 \u0E2B\u0E19\u0E36\u0E48\u0E07\u0E44\u0E1F\u0E25\u0E4C \xB7 \u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 {max} \u0E2B\u0E19\u0E49\u0E32"],
  editPages: ["edit pages", "\u0E41\u0E01\u0E49\u0E2B\u0E19\u0E49\u0E32"],
  scanned1: ["1 page \xB7 A4 \xB7 {kb} KB", "1 \u0E2B\u0E19\u0E49\u0E32 \xB7 A4 \xB7 {kb} KB"],
  scannedN: ["{n} pages \xB7 A4 \xB7 {kb} KB", "{n} \u0E2B\u0E19\u0E49\u0E32 \xB7 A4 \xB7 {kb} KB"],
  scanOff: ["scanning is off here", "\u0E2A\u0E41\u0E01\u0E19\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48"],
  cancel: ["cancel", "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01"],
  pickImages: ["pick images", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E23\u0E39\u0E1B"],
  pageN: ["page {n}", "\u0E2B\u0E19\u0E49\u0E32 {n}"],
  pageOf: ["page {n} of {of}", "\u0E2B\u0E19\u0E49\u0E32 {n} \u0E08\u0E32\u0E01 {of}"],
  seek: ["looking for the page's edges", "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E2B\u0E32\u0E02\u0E2D\u0E1A\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29"],
  found: ["page found: hold still and take it", "\u0E1E\u0E1A\u0E2B\u0E19\u0E49\u0E32\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29: \u0E16\u0E37\u0E2D\u0E19\u0E34\u0E48\u0E07\u0E46 \u0E41\u0E25\u0E49\u0E27\u0E16\u0E48\u0E32\u0E22"],
  noEdge: ["no page edge found: fill the frame with the page, or take it and set the corners by hand", "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E2D\u0E1A\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29: \u0E43\u0E2B\u0E49\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29\u0E40\u0E15\u0E47\u0E21\u0E01\u0E23\u0E2D\u0E1A \u0E2B\u0E23\u0E37\u0E2D\u0E16\u0E48\u0E32\u0E22\u0E41\u0E25\u0E49\u0E27\u0E15\u0E31\u0E49\u0E07\u0E21\u0E38\u0E21\u0E40\u0E2D\u0E07"],
  take: ["take page {n}", "\u0E16\u0E48\u0E32\u0E22\u0E2B\u0E19\u0E49\u0E32 {n}"],
  done1: ["done \xB7 1 page", "\u0E40\u0E2A\u0E23\u0E47\u0E08 \xB7 1 \u0E2B\u0E19\u0E49\u0E32"],
  doneN: ["done \xB7 {n} pages", "\u0E40\u0E2A\u0E23\u0E47\u0E08 \xB7 {n} \u0E2B\u0E19\u0E49\u0E32"],
  retake: ["retake", "\u0E16\u0E48\u0E32\u0E22\u0E43\u0E2B\u0E21\u0E48"],
  usePage: ["use page", "\u0E43\u0E0A\u0E49\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49"],
  reset: ["reset corners", "\u0E04\u0E37\u0E19\u0E21\u0E38\u0E21\u0E40\u0E14\u0E34\u0E21"],
  drag: ["drag a corner onto the page's edge, or press space on it and move it with the arrow keys", "\u0E25\u0E32\u0E01\u0E21\u0E38\u0E21\u0E44\u0E1B\u0E17\u0E35\u0E48\u0E02\u0E2D\u0E1A\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29"],
  tl: ["top-left corner", "\u0E21\u0E38\u0E21\u0E1A\u0E19\u0E0B\u0E49\u0E32\u0E22"],
  tr: ["top-right corner", "\u0E21\u0E38\u0E21\u0E1A\u0E19\u0E02\u0E27\u0E32"],
  br: ["bottom-right corner", "\u0E21\u0E38\u0E21\u0E25\u0E48\u0E32\u0E07\u0E02\u0E27\u0E32"],
  bl: ["bottom-left corner", "\u0E21\u0E38\u0E21\u0E25\u0E48\u0E32\u0E07\u0E0B\u0E49\u0E32\u0E22"],
  corners: ["corners", "\u0E21\u0E38\u0E21"],
  rotate: ["rotate", "\u0E2B\u0E21\u0E38\u0E19"],
  delete: ["delete", "\u0E25\u0E1A"],
  earlier: ["move earlier", "\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E02\u0E36\u0E49\u0E19"],
  later: ["move later", "\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E25\u0E07"],
  addPage: ["add page", "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E2B\u0E19\u0E49\u0E32"],
  making: ["making the PDF \xB7 page {n} of {of}", "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E17\u0E33 PDF \xB7 \u0E2B\u0E19\u0E49\u0E32 {n} \u0E08\u0E32\u0E01 {of}"],
  noCam: ["no camera here", "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E01\u0E25\u0E49\u0E2D\u0E07"],
  noCamWhy: ["pick photos of the pages instead: each one gets its corners found the same way", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E23\u0E39\u0E1B\u0E02\u0E2D\u0E07\u0E41\u0E15\u0E48\u0E25\u0E30\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E17\u0E19"],
  limit: ["{n} of {n} pages: the most one scan takes", "{n} \u0E08\u0E32\u0E01 {n} \u0E2B\u0E19\u0E49\u0E32: \u0E2A\u0E41\u0E01\u0E19\u0E44\u0E14\u0E49\u0E21\u0E32\u0E01\u0E17\u0E35\u0E48\u0E2A\u0E38\u0E14\u0E40\u0E17\u0E48\u0E32\u0E19\u0E35\u0E49"],
  review: ["review", "\u0E15\u0E23\u0E27\u0E08"],
  strip: ["pages, in order", "\u0E2B\u0E19\u0E49\u0E32\u0E15\u0E32\u0E21\u0E25\u0E33\u0E14\u0E31\u0E1A"],
  denied: ["the camera is blocked for this site", "\u0E01\u0E25\u0E49\u0E2D\u0E07\u0E16\u0E39\u0E01\u0E1B\u0E34\u0E14\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E40\u0E27\u0E47\u0E1A\u0E19\u0E35\u0E49"],
  deniedWhy: ["allow it in the browser's settings, or pick photos of the pages", "\u0E40\u0E1B\u0E34\u0E14\u0E44\u0E14\u0E49\u0E43\u0E19\u0E01\u0E32\u0E23\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C \u0E2B\u0E23\u0E37\u0E2D\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E23\u0E39\u0E1B\u0E02\u0E2D\u0E07\u0E41\u0E15\u0E48\u0E25\u0E30\u0E2B\u0E19\u0E49\u0E32"],
  day: ["Pick a day", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E27\u0E31\u0E19"],
  to: ["to", "\u0E16\u0E36\u0E07"],
  dpToday: ["Today", "\u0E27\u0E31\u0E19\u0E19\u0E35\u0E49"],
  dpYesterday: ["Yesterday", "\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E27\u0E32\u0E19"],
  dpLast7: ["Last 7 days", "7 \u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E1C\u0E48\u0E32\u0E19\u0E21\u0E32"],
  dpLast30: ["Last 30 days", "30 \u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E1C\u0E48\u0E32\u0E19\u0E21\u0E32"],
  dpThisMonth: ["This month", "\u0E40\u0E14\u0E37\u0E2D\u0E19\u0E19\u0E35\u0E49"],
  dpLastMonth: ["Last month", "\u0E40\u0E14\u0E37\u0E2D\u0E19\u0E17\u0E35\u0E48\u0E41\u0E25\u0E49\u0E27"],
  dpThisQuarter: ["This quarter", "\u0E44\u0E15\u0E23\u0E21\u0E32\u0E2A\u0E19\u0E35\u0E49"],
  dtPrev: ["Previous month", "\u0E40\u0E14\u0E37\u0E2D\u0E19\u0E01\u0E48\u0E2D\u0E19\u0E2B\u0E19\u0E49\u0E32"],
  dtNext: ["Next month", "\u0E40\u0E14\u0E37\u0E2D\u0E19\u0E16\u0E31\u0E14\u0E44\u0E1B"],
  dtDone: ["Done", "\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E34\u0E49\u0E19"],
  dtClear: ["Clear", "\u0E25\u0E49\u0E32\u0E07"],
  dtDays: ["{n} days", "{n} \u0E27\u0E31\u0E19"],
  dtWeek: ["Su Mo Tu We Th Fr Sa", "\u0E2D\u0E32 \u0E08 \u0E2D \u0E1E \u0E1E\u0E24 \u0E28 \u0E2A"],
  time: ["Pick a time", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E40\u0E27\u0E25\u0E32"],
  signHere: ["sign here", "\u0E40\u0E0B\u0E47\u0E19\u0E0A\u0E37\u0E48\u0E2D\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48"],
  signPad: ["signature pad", "\u0E0A\u0E48\u0E2D\u0E07\u0E40\u0E0B\u0E47\u0E19\u0E0A\u0E37\u0E48\u0E2D"],
  signEmpty: ["empty", "\u0E27\u0E48\u0E32\u0E07"],
  signed: ["signed", "\u0E40\u0E0B\u0E47\u0E19\u0E41\u0E25\u0E49\u0E27"],
  signClear: ["clear", "\u0E25\u0E49\u0E32\u0E07"],
  signDone: ["done", "\u0E40\u0E2A\u0E23\u0E47\u0E08"],
  signChange: ["change", "\u0E40\u0E0B\u0E47\u0E19\u0E43\u0E2B\u0E21\u0E48"],
  sideways: ["turn your phone sideways for more room", "\u0E2B\u0E21\u0E38\u0E19\u0E42\u0E17\u0E23\u0E28\u0E31\u0E1E\u0E17\u0E4C\u0E40\u0E1B\u0E47\u0E19\u0E41\u0E19\u0E27\u0E19\u0E2D\u0E19\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E43\u0E2B\u0E49\u0E21\u0E35\u0E17\u0E35\u0E48\u0E21\u0E32\u0E01\u0E02\u0E36\u0E49\u0E19"],
  signOff: ["signing is off here", "\u0E40\u0E0B\u0E47\u0E19\u0E0A\u0E37\u0E48\u0E2D\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48"],
  signType: ["type your name instead", "\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E0A\u0E37\u0E48\u0E2D\u0E41\u0E17\u0E19"],
  signDraw: ["draw instead", "\u0E27\u0E32\u0E14\u0E41\u0E17\u0E19"],
  signName: ["your name", "\u0E0A\u0E37\u0E48\u0E2D\u0E02\u0E2D\u0E07\u0E04\u0E38\u0E13"],
  numDec: ["Decrease {label}", "\u0E25\u0E14 {label}"],
  numInc: ["Increase {label}", "\u0E40\u0E1E\u0E34\u0E48\u0E21 {label}"],
  casPick: ["Select\u2026", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u2026"],
  casFind: ["Type to filter paths\u2026", "\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E01\u0E23\u0E2D\u0E07\u2026"],
  casNone: ["No matching paths", "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E15\u0E23\u0E07\u0E01\u0E31\u0E19"],
  casBack: ["Back", "\u0E22\u0E49\u0E2D\u0E19\u0E01\u0E25\u0E31\u0E1A"],
  casSelect: ["Select {path}", "\u0E40\u0E25\u0E37\u0E2D\u0E01 {path}"]
};

// src/core/clock.ts
var now = () => Date.now();
var secs = (since) => Math.max(0, Math.floor((now() - Date.parse(since)) / 1e3));
var clock = (s) => `${s >= 60 ? `${Math.floor(s / 60)}m ` : ""}${s % 60}s`;
var today = () => {
  const d3 = new Date(now());
  return `${String(d3.getFullYear()).padStart(4, "0")}-${String(d3.getMonth() + 1).padStart(2, "0")}-${String(d3.getDate()).padStart(2, "0")}`;
};

// src/gen/hooks.ts
var names = ["label", "title", "header", "question", "alt", "file", "command", "placeholder", "name"];

// src/core/kind/skeleton.ts
var LOADING = "Loading\u2026";

// src/core/windowed.ts
var VIRTUAL_THRESHOLD = 200;
var windowed = (virtualize, n) => virtualize ?? n > VIRTUAL_THRESHOLD;

// src/core/kind/emoji.ts
var quickEmoji = ["\u{1F44D}", "\u2764\uFE0F", "\u{1F602}", "\u{1F389}", "\u{1F62E}", "\u{1F64F}"];
var groups = [
  ["Smileys & people", "\u{1F600} grinning face|\u{1F603} grinning face with big eyes|\u{1F604} grinning face with smiling eyes|\u{1F601} beaming face with smiling eyes|\u{1F606} grinning squinting face|\u{1F979} face holding back tears|\u{1F605} grinning face with sweat|\u{1F923} rolling on the floor laughing|\u{1F602} face with tears of joy|\u{1F642} slightly smiling face|\u{1F609} winking face|\u{1F60A} smiling face with smiling eyes|\u{1F607} smiling face with halo|\u{1F970} smiling face with hearts|\u{1F60D} smiling face with heart-eyes|\u{1F929} star-struck|\u{1F618} face blowing a kiss|\u{1F60B} face savoring food|\u{1F61B} face with tongue|\u{1F914} thinking face|\u{1FAE1} saluting face|\u{1F917} smiling face with open hands|\u{1F610} neutral face|\u{1F636} face without mouth|\u{1F644} face with rolling eyes|\u{1F60F} smirking face|\u{1F634} sleeping face|\u{1F913} nerd face|\u{1F60E} smiling face with sunglasses|\u{1F973} partying face|\u{1F60C} relieved face|\u{1F92F} exploding head|\u{1F62D} loudly crying face|\u{1F62E} face with open mouth|\u{1F622} crying face|\u{1F621} enraged face|\u{1F44D} thumbs up|\u{1F44E} thumbs down|\u{1F44F} clapping hands|\u{1F64C} raising hands|\u{1F64F} folded hands|\u{1F44B} waving hand|\u{1F4AA} flexed biceps|\u{1F440} eyes"],
  ["Animals & nature", "\u{1F436} dog face|\u{1F431} cat face|\u{1F98A} fox|\u{1F43B} bear|\u{1F43C} panda|\u{1F438} frog|\u{1F435} monkey face|\u{1F984} unicorn|\u{1F41D} honeybee|\u{1F98B} butterfly|\u{1F331} seedling|\u{1F338} cherry blossom|\u{1F33B} sunflower|\u{1F308} rainbow|\u2600\uFE0F sun|\u{1F319} crescent moon"],
  ["Food & drink", "\u2615 hot beverage|\u{1F355} pizza|\u{1F354} hamburger|\u{1F32E} taco|\u{1F363} sushi|\u{1F369} doughnut|\u{1F36A} cookie|\u{1F382} birthday cake|\u{1F34E} red apple|\u{1F34C} banana|\u{1F353} strawberry|\u{1F951} avocado|\u{1F37F} popcorn|\u{1F37A} beer mug|\u{1F377} wine glass|\u{1F942} clinking glasses"],
  ["Activities", "\u{1F389} party popper|\u{1F38A} confetti ball|\u{1F388} balloon|\u{1F381} wrapped gift|\u{1F3C6} trophy|\u{1F947} 1st place medal|\u26BD soccer ball|\u{1F3AE} video game"],
  ["Objects", "\u{1F4A1} light bulb|\u{1F4CC} pushpin|\u{1F4CE} paperclip|\u{1F512} locked|\u{1F511} key|\u{1F6E0}\uFE0F hammer and wrench|\u{1F4BB} laptop|\u{1F680} rocket"],
  ["Symbols", "\u2764\uFE0F red heart|\u{1F4AF} hundred points|\u{1F525} fire|\u2728 sparkles|\u2B50 star|\u2705 check mark button|\u274C cross mark|\u26A0\uFE0F warning|\u2753 red question mark|\u2795 plus"]
];
var pair = (s) => {
  const at3 = s.indexOf(" ");
  return [s.slice(0, at3), s.slice(at3 + 1)];
};
var emojiGroups = groups.map(([name, all]) => ({ name, emoji: all.split("|").map(pair) }));
var names2 = new Map(emojiGroups.flatMap((g) => g.emoji));
var emojiName = (e) => names2.get(e) ?? "";
var emojiFound = (q) => {
  const k = q.trim().toLowerCase();
  if (!k) return emojiGroups;
  return emojiGroups.map((g) => ({ name: g.name, emoji: g.emoji.filter(([e, n]) => n.includes(k) || e === k) })).filter((g) => g.emoji.length > 0);
};

// src/gen/schemes.ts
var termColours = ["--bg", "--r", "--g", "--a", "--link", "--p", "--c", "--fg", "--mute", "--r", "--g", "--a", "--link", "--p", "--c", "--fg", "#000000", "#00005f", "#000087", "#0000af", "#0000d7", "#0000ff", "#005f00", "#005f5f", "#005f87", "#005faf", "#005fd7", "#005fff", "#008700", "#00875f", "#008787", "#0087af", "#0087d7", "#0087ff", "#00af00", "#00af5f", "#00af87", "#00afaf", "#00afd7", "#00afff", "#00d700", "#00d75f", "#00d787", "#00d7af", "#00d7d7", "#00d7ff", "#00ff00", "#00ff5f", "#00ff87", "#00ffaf", "#00ffd7", "#00ffff", "#5f0000", "#5f005f", "#5f0087", "#5f00af", "#5f00d7", "#5f00ff", "#5f5f00", "#5f5f5f", "#5f5f87", "#5f5faf", "#5f5fd7", "#5f5fff", "#5f8700", "#5f875f", "#5f8787", "#5f87af", "#5f87d7", "#5f87ff", "#5faf00", "#5faf5f", "#5faf87", "#5fafaf", "#5fafd7", "#5fafff", "#5fd700", "#5fd75f", "#5fd787", "#5fd7af", "#5fd7d7", "#5fd7ff", "#5fff00", "#5fff5f", "#5fff87", "#5fffaf", "#5fffd7", "#5fffff", "#870000", "#87005f", "#870087", "#8700af", "#8700d7", "#8700ff", "#875f00", "#875f5f", "#875f87", "#875faf", "#875fd7", "#875fff", "#878700", "#87875f", "#878787", "#8787af", "#8787d7", "#8787ff", "#87af00", "#87af5f", "#87af87", "#87afaf", "#87afd7", "#87afff", "#87d700", "#87d75f", "#87d787", "#87d7af", "#87d7d7", "#87d7ff", "#87ff00", "#87ff5f", "#87ff87", "#87ffaf", "#87ffd7", "#87ffff", "#af0000", "#af005f", "#af0087", "#af00af", "#af00d7", "#af00ff", "#af5f00", "#af5f5f", "#af5f87", "#af5faf", "#af5fd7", "#af5fff", "#af8700", "#af875f", "#af8787", "#af87af", "#af87d7", "#af87ff", "#afaf00", "#afaf5f", "#afaf87", "#afafaf", "#afafd7", "#afafff", "#afd700", "#afd75f", "#afd787", "#afd7af", "#afd7d7", "#afd7ff", "#afff00", "#afff5f", "#afff87", "#afffaf", "#afffd7", "#afffff", "#d70000", "#d7005f", "#d70087", "#d700af", "#d700d7", "#d700ff", "#d75f00", "#d75f5f", "#d75f87", "#d75faf", "#d75fd7", "#d75fff", "#d78700", "#d7875f", "#d78787", "#d787af", "#d787d7", "#d787ff", "#d7af00", "#d7af5f", "#d7af87", "#d7afaf", "#d7afd7", "#d7afff", "#d7d700", "#d7d75f", "#d7d787", "#d7d7af", "#d7d7d7", "#d7d7ff", "#d7ff00", "#d7ff5f", "#d7ff87", "#d7ffaf", "#d7ffd7", "#d7ffff", "#ff0000", "#ff005f", "#ff0087", "#ff00af", "#ff00d7", "#ff00ff", "#ff5f00", "#ff5f5f", "#ff5f87", "#ff5faf", "#ff5fd7", "#ff5fff", "#ff8700", "#ff875f", "#ff8787", "#ff87af", "#ff87d7", "#ff87ff", "#ffaf00", "#ffaf5f", "#ffaf87", "#ffafaf", "#ffafd7", "#ffafff", "#ffd700", "#ffd75f", "#ffd787", "#ffd7af", "#ffd7d7", "#ffd7ff", "#ffff00", "#ffff5f", "#ffff87", "#ffffaf", "#ffffd7", "#ffffff", "#080808", "#121212", "#1c1c1c", "#262626", "#303030", "#3a3a3a", "#444444", "#4e4e4e", "#585858", "#626262", "#6c6c6c", "#767676", "#808080", "#8a8a8a", "#949494", "#9e9e9e", "#a8a8a8", "#b2b2b2", "#bcbcbc", "#c6c6c6", "#d0d0d0", "#dadada", "#e4e4e4", "#eeeeee"];
var seriesNames = ["blue", "teal", "green", "olive", "amber", "orange", "red", "rose", "purple", "indigo", "brown", "slate"];

// src/core/kind/timeline.ts
var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
var MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var ZOOM_STEPS = [48, 32, 24, 16, 8, 4];
var WEEKDAYS = "SMTWTFS";
var MS = 864e5;
var STEPS = [
  ["body", "One day earlier", { dir: "left" }],
  ["body", "One day later", { dir: "right" }],
  ["body", "One week earlier", { dir: "left", big: true }],
  ["body", "One week later", { dir: "right", big: true }],
  ["start", "Start one day earlier", { dir: "left" }],
  ["start", "Start one day later", { dir: "right" }],
  ["end", "End one day earlier", { dir: "left" }],
  ["end", "End one day later", { dir: "right" }]
];
function day(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const n = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / MS;
  return iso(n) === s ? n : null;
}
var iso = (n) => new Date(n * MS).toISOString().slice(0, 10);
var parts = (n) => {
  const d3 = new Date(n * MS);
  return { date: d3.getUTCDate(), month: d3.getUTCMonth(), year: d3.getUTCFullYear(), weekday: d3.getUTCDay() };
};
var short = (n) => `${parts(n).date} ${MONTHS[parts(n).month] ?? ""}`;
function words2(start2, end) {
  const [a, b] = [day(start2), day(end)];
  if (a === null || b === null) return `${start2} to ${end}`;
  const k = b - a + 1;
  return `${a === b ? short(a) : `${short(a)} to ${short(b)}`}, ${k} ${k === 1 ? "day" : "days"}`;
}
var covers = (b, a, z) => {
  const [s, e] = [day(b.start), day(b.end)];
  return s !== null && e !== null && s <= z && e >= a;
};
var range = (t) => {
  const [f, z] = [day(t.from), day(t.to)];
  return f === null || z === null ? null : { f, z };
};
var findTrack = (tracks, id) => {
  for (const r of tracks) {
    if (r.id === id) return r;
    const hit = r.children ? findTrack(r.children, id) : void 0;
    if (hit) return hit;
  }
  return void 0;
};
var findBar = (tracks, id) => {
  for (const r of tracks) {
    for (const b of r.bars) if (b.id === id) return [r, b];
    const hit = r.children ? findBar(r.children, id) : null;
    if (hit) return hit;
  }
  return null;
};
var openParent = (tracks) => {
  for (const r of tracks) {
    if (r.children?.length && r.fold?.open === true) return r.id;
  }
  return null;
};
var collectOpen = (tracks, out2 = /* @__PURE__ */ new Set()) => {
  for (const r of tracks) {
    if (r.children?.length && r.fold?.open === true) out2.add(r.id);
    if (r.children?.length) collectOpen(r.children, out2);
  }
  return out2;
};
var anyActions = (tracks) => tracks.some((r) => (r.actions?.length ?? 0) > 0 || (r.children ? anyActions(r.children) : false));
var hasGestures = (t) => {
  const walk = (xs) => xs.some((r) => r.move != null || r.stretch != null || r.draw != null || (r.children ? walk(r.children) : false));
  return t.move != null || t.stretch != null || t.draw != null || walk(t.tracks);
};
var track = (t, id) => findTrack(t.tracks, id);
var bar = (t, id) => findBar(t.tracks, id);
function firstFree(t, r) {
  const at3 = range(t);
  for (let d3 = at3?.f ?? 0; at3 && d3 <= at3.z; d3++) if (!r.bars.some((b) => covers(b, d3, d3))) return d3;
  return null;
}
var span = (a, b, id) => ({ ...id, start: iso(a), end: iso(b) });
function fits(t, g, a, b) {
  const at3 = range(t);
  if (!at3 || a > b) return null;
  if ("row" in g) {
    const r = track(t, g.row);
    return r && a >= at3.f && b <= at3.z && !r.bars.some((o) => covers(o, a, b)) ? span(a, b, { row: g.row }) : null;
  }
  const found = bar(t, g.bar);
  const [s, e] = found ? [day(found[1].start), day(found[1].end)] : [null, null];
  if (!found || s === null || e === null) return null;
  const past = a !== s && a < at3.f || b !== e && b > at3.z;
  const onto = found[0].bars.some((o) => o.id !== g.bar && o.fixed === true && covers(o, a, b));
  return past || onto ? null : span(a, b, { id: g.bar });
}
function edit(t, g, from, by) {
  const [a, b] = [day(from.start), day(from.end)];
  if (a === null || b === null) return null;
  if ("row" in g) return by >= 0 ? fits(t, g, a, a + by) : fits(t, g, a + by, a);
  if (g.part === "body") return fits(t, g, a + by, b + by);
  return g.part === "start" ? fits(t, g, Math.min(a + by, b), b) : fits(t, g, a, Math.max(b + by, a));
}
var same2 = (x, y) => x.id === y.id && x.row === y.row && x.start === y.start && x.end === y.end;
var timeline = {
  word: (t, g) => {
    if ("row" in g) {
      const r2 = track(t, g.row);
      const draw3 = r2?.draw ?? t.draw;
      return draw3 != null && r2 && firstFree(t, r2) !== null ? "draw" : null;
    }
    const hit = bar(t, g.bar);
    const [r, x] = hit ?? [];
    if (!r || !x || x.fixed === true || day(x.start) === null || day(x.end) === null) return null;
    if (g.part === "body") return (r.move ?? t.move) != null ? "move" : null;
    return (r.stretch ?? t.stretch) != null ? "stretch" : null;
  },
  start: (t, g) => {
    if (!timeline.word(t, g)) return null;
    if ("bar" in g) {
      const x = bar(t, g.bar)?.[1];
      return x ? { id: x.id, start: x.start, end: x.end } : null;
    }
    const r = track(t, g.row);
    const d3 = r ? firstFree(t, r) : null;
    return d3 === null ? null : { start: iso(d3), end: iso(d3) };
  },
  candidate: (t, g, r) => {
    const s = timeline.start(t, g);
    if (!s) return null;
    return edit(t, g, "row" in g && r.from != null ? { start: r.from, end: r.from } : s, r.days);
  },
  nudge: (t, g, from, n) => {
    if (n.dir === "up" || n.dir === "down") return null;
    const by = (n.dir === "left" ? -1 : 1) * (n.big ? 7 : 1);
    const [a, b] = [day(from.start), day(from.end)];
    let next;
    if ("row" in g && from.row == null) next = edit(t, g, from, Math.min(Math.abs(by) - 1, 6));
    else if ("row" in g) next = a === null || b === null ? null : fits(t, g, a, Math.max(b + by, a));
    else next = edit(t, g, from, by);
    return next && !same2(next, from) ? next : null;
  },
  steps: (t, g) => {
    const s = timeline.start(t, g);
    if (!s) return [];
    if ("row" in g) return [["Add a bar", { dir: "right" }]];
    return STEPS.filter(([p, , n]) => p === g.part && timeline.nudge(t, g, s, n) !== null).map(([, name, n]) => [name, n]);
  },
  says: (_, __, c) => words2(c.start, c.end)
};
function lanes(bars2) {
  const ends3 = [];
  const of2 = /* @__PURE__ */ new Map();
  for (const x of [...bars2].sort((p, q) => (day(p.start) ?? 0) - (day(q.start) ?? 0))) {
    const s = day(x.start) ?? 0;
    let i = ends3.findIndex((e) => e < s);
    if (i < 0) i = ends3.push(0) - 1;
    ends3[i] = day(x.end) ?? s;
    of2.set(x.id, i);
  }
  return { of: of2, n: Math.max(1, ends3.length) };
}
var barName = (x) => `${x.label ?? "Bar"}, ${words2(x.start, x.end)}${x.progress != null ? `, ${x.progress} % done` : ""}${x.fixed ? ", fixed" : ""}`;
var slot = (c) => {
  if (typeof c === "number") return Number.isFinite(c) ? (Math.trunc(c) % seriesNames.length + seriesNames.length) % seriesNames.length : null;
  const i = seriesNames.indexOf(c);
  return i < 0 ? null : i;
};
var barSeries = (s) => s == null ? [] : (Array.isArray(s) ? s : [s]).flatMap((c) => slot(c) ?? []);
function todayDay(t, locale) {
  const at3 = range(t);
  if (!at3 || at3.z < at3.f) return null;
  const d3 = day(t.today ?? locale?.today ?? today());
  return d3 !== null && d3 >= at3.f && d3 <= at3.z ? d3 : null;
}

// src/core/kind/message.ts
var initial = (name) => [...name.trim()][0] ?? "";
var hue = (name, color) => barSeries(color)[0] ?? [...name].reduce((a, ch) => (a + (ch.codePointAt(0) ?? 0) % 12) % 12, 0);

// src/core/tree.ts
var isBlk = (v) => typeof v === "object" && v !== null;
var blks = (v) => Array.isArray(v) ? v.filter(isBlk) : [];
var named2 = (b, t) => {
  const name = String(names.map((k) => b[k]).find((v) => typeof v === "string" && v) ?? (t === "skeleton" ? LOADING : typeof b["id"] === "string" && b["id"] ? b["id"] : t));
  return t === "row" && isBlk(b["muted"]) ? (words["unavailable"]?.[0] ?? "{label}").replace("{label}", () => name) : name;
};
var FADE_EPS = 2;
var FOLLOW_NEAR = 48;
function fadeEdge(offset2, client, scroll, eps = FADE_EPS) {
  const overflow = scroll - client;
  if (overflow <= eps) return "none";
  const at3 = Math.min(overflow, Math.max(0, Math.abs(offset2)));
  const start2 = at3 > eps;
  const end = overflow - at3 > eps;
  if (start2 && end) return "both";
  if (start2) return "start";
  if (end) return "end";
  return "none";
}
function bottomGap(top4, client, scroll) {
  return Math.max(0, scroll - client - top4);
}
function followStep(state3, event, gap = 0, near = FOLLOW_NEAR) {
  if (event === "jump") return { following: true, unread: false };
  if (event === "arrive") return state3.following ? state3 : { following: false, unread: true };
  if (gap <= near) return { following: true, unread: false };
  return { following: false, unread: state3.unread };
}

// src/core/text.ts
var word = (lang, key4, vars2) => {
  const s = words[key4]?.[lang === "th" ? 1 : 0] ?? "";
  return vars2 ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars2[k] ?? "")) : s;
};
var BUILTIN_TONES = /* @__PURE__ */ new Set(["ok", "warn", "bad", "info", "mute", "accent", "working", "needs", "done", "fail", "idle", "ink", "merged"]);
var TONE_NAME = /^[a-z][a-z0-9-]{0,31}$/;
var isCustomTone = (tone3) => typeof tone3 === "string" && TONE_NAME.test(tone3) && !BUILTIN_TONES.has(tone3);
var toneVar = (tone3, fallback) => isCustomTone(tone3) ? fallback ? `var(--tone-${tone3},${fallback})` : `var(--tone-${tone3})` : void 0;
function value(v) {
  if (isBlk(v) && "until" in v) return String(v["label"] ?? "").replace("{rel}", `${Math.max(0, Math.round((Date.parse(String(v["until"])) - now()) / 6e4))}m`);
  if (isBlk(v) && "since" in v) {
    const s = Math.max(0, (now() - Date.parse(String(v["since"]))) / 1e3);
    if (v["label"] != null) return String(v["label"]).replace("{}", s < 120 ? `${Math.floor(s)}s` : s < 7200 ? `${Math.floor(s / 60)}m` : s < 172800 ? `${Math.floor(s / 3600)}h` : `${Math.floor(s / 86400)}d`);
    return s < 60 ? "now" : s < 3600 ? `${Math.floor(s / 60)}m` : s < 86400 ? `${Math.floor(s / 3600)}h ${Math.floor(s / 60) % 60}m` : `${Math.floor(s / 86400)}d`;
  }
  return String(v ?? "");
}

// src/core/kind/table.ts
var STEPS2 = [
  ["Move up", { dir: "up" }],
  ["Move down", { dir: "down" }],
  ["Move to top", { dir: "up", big: true }],
  ["Move to bottom", { dir: "down", big: true }]
];
var MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
var THAI = "\u0E21.\u0E04. \u0E01.\u0E1E. \u0E21\u0E35.\u0E04. \u0E40\u0E21.\u0E22. \u0E1E.\u0E04. \u0E21\u0E34.\u0E22. \u0E01.\u0E04. \u0E2A.\u0E04. \u0E01.\u0E22. \u0E15.\u0E04. \u0E1E.\u0E22. \u0E18.\u0E04.".split(" ");
var option = (c, value7) => c.options?.find((o) => o.value === value7);
function shown(c, v, thai2 = false) {
  const u = cellValue(v);
  if (u === void 0) return "";
  if (typeof u === "boolean") return u ? "yes" : "no";
  if (Array.isArray(u)) return u.map((n) => number(c, n)).join(", ");
  if (isAct(u)) return u.label;
  if (typeof u === "object") return typeof u.text === "string" ? u.text : typeof u.text === "number" ? String(u.text) : "";
  if (typeof u === "number") return number(c, u);
  if (c.kind === "pick") return option(c, u)?.label ?? u;
  return c.kind === "date" ? dated(u, c.era === "be", thai2) : u;
}
function dated(v, be, thai2) {
  const d3 = /^(\d+)-(\d+)-(\d+)$/.exec(v);
  const month = d3 && (be && thai2 ? THAI : MON)[Number(d3[2]) - 1];
  return d3 && month ? `${Number(d3[3])} ${month} ${Number(d3[1]) + (be ? 543 : 0)}` : v;
}
function parse(c, text5) {
  if (c.kind === "number" || c.kind === "money") {
    const t = text5.replace(/[,\s]/g, "");
    return /^[+-]?([0-9]+\.?[0-9]*|\.[0-9]+)$/.test(t) ? Number(t) : null;
  }
  if (c.kind === "date") return /^\d{4}-\d{2}-\d{2}$/.test(text5.trim()) ? text5.trim() : null;
  if (c.kind === "check") return text5.trim() === "true" ? true : text5.trim() === "false" ? false : null;
  if (c.kind === "pick") return option(c, text5.trim())?.value ?? null;
  return c.kind === "text" ? text5 : null;
}
var editable = (b, c) => c.edit === true && b.calc?.[c.id] == null && ["text", "number", "money", "date", "check", "pick"].includes(c.kind);
var fillable = (b, c) => editable(b, c) && c.fill !== false;
var fillScope = (b, c) => fillable(b, c) ? c.fill === "all" ? "all" : "group" : null;
function fillTargets(b, rows5, rowId, colId) {
  const col = column(b, colId);
  if (!col || !fillable(b, col)) return [];
  const atRow = rows5.findIndex((r) => r.id === rowId);
  if (atRow < 0) return [];
  const src = rows5[atRow];
  if (!src || src.group === true || src.fixed === true || src.cells[colId] === void 0) return [];
  const all = col.fill === "all";
  const out2 = [];
  let isShut = false;
  for (let i = atRow + 1; i < rows5.length; i++) {
    const r = rows5[i];
    if (!r) continue;
    if (r.group === true) {
      if (!all) break;
      isShut = shut(r);
      continue;
    }
    if (isShut || r.fixed === true) continue;
    out2.push(r.id);
  }
  return out2;
}
var fillStatus = (c, v, count, thai2 = false) => `${shown(c, v, thai2)} \u2192 ${count} ${count === 1 ? "row" : "rows"} \xB7 release to fill \xB7 Escape cancels`;
var named3 = (b, r) => {
  const c = b.columns[0];
  return r.head?.label || c && shown(c, r.cells[c.id]) || r.id;
};
function worked(b, r) {
  if (!b.calc || r.group) return r;
  const cells = { ...r.cells };
  for (const c of b.columns) {
    const e = b.calc[c.id];
    if (e == null) continue;
    const s = Object.fromEntries(
      Object.entries(cells).map(([k, v2]) => {
        const u = cellValue(v2);
        return [k, u === void 0 || Array.isArray(u) || isAct(u) ? null : typeof u !== "object" ? u : typeof u.text === "string" || typeof u.text === "number" ? u.text : null];
      })
    );
    const v = evaluate(e, s);
    if (typeof v === "number" || typeof v === "string") cells[c.id] = keepDress(cells[c.id], v);
    else delete cells[c.id];
  }
  return { ...r, cells };
}
var head = (b, id) => b.rows.some((r) => r.id === id && r.group === true);
var shut = (r) => r.group === true && r.fold?.open === false;
function folded(b, from, g) {
  const seen3 = [];
  const hid = /* @__PURE__ */ new Map();
  let under2 = null;
  for (const id of from) {
    const r = b.rows.find((x) => x.id === id);
    if (head(b, id)) under2 = r && shut(r) ? id : null, seen3.push(id);
    else if (under2 !== null && id !== g) hid.set(under2, [...hid.get(under2) ?? [], id]);
    else seen3.push(id);
  }
  return [seen3, hid];
}
var unfolded = (out2, hid) => out2 && out2.flatMap((id) => [id, ...hid.get(id) ?? []]);
var tone = (r) => r.tone ? `tn tn-${r.tone}` : "";
var drawn = (rows5) => {
  let off2 = false;
  return rows5.filter((r) => r.group ? (off2 = shut(r), true) : !off2);
};
var along = (rows5, col) => drawn(rows5).flatMap((r) => !r.group || r.cells[col] !== void 0 ? [r.id] : []);
var row = (b, id) => b.rows.find((r) => r.id === id);
var column = (b, id) => b.columns.find((c) => c.id === id);
function chunks(order2, isHead) {
  const prefix = [];
  const out2 = [];
  for (const id of order2) {
    const last = out2[out2.length - 1];
    if (isHead(id)) out2.push([id]);
    else if (last) last.push(id);
    else prefix.push(id);
  }
  return [prefix, out2];
}
function itemTo(b, from, g, to2) {
  const rest = from.filter((i) => i !== g);
  const at3 = Math.min(to2, rest.length);
  const first3 = rest.findIndex((i) => head(b, i));
  if (first3 >= 0 && at3 <= first3) return null;
  rest.splice(at3, 0, g);
  return rest;
}
function groupTo(b, from, g, to2) {
  const [prefix, all] = chunks(from, (i) => head(b, i));
  const at3 = all.findIndex((c) => c[0] === g);
  if (at3 < 0) return null;
  const [it = []] = all.splice(at3, 1);
  all.splice(Math.min(to2, all.length), 0, it);
  return [...prefix, ...all.flat()];
}
function rowsTo(b, from, g, n) {
  const at3 = from.indexOf(g);
  if (at3 < 0) return null;
  const t = Math.max(0, at3 + n);
  if (!head(b, g)) return itemTo(b, from, g, t);
  const [prefix, all] = chunks(from, (i) => head(b, i));
  let start2 = prefix.length;
  let best = [Infinity, 0];
  const pick2 = (d3, j) => d3 < best[0] || d3 === best[0] && j < best[1] ? [d3, j] : best;
  all.filter((c) => c[0] !== g).forEach((c, j) => {
    best = pick2(Math.abs(start2 - t), j);
    start2 += c.length;
  });
  best = pick2(Math.abs(start2 - t), Math.max(0, all.length - 1));
  return groupTo(b, from, g, best[1]);
}
function nudged(b, from, g, by) {
  if (by.dir === "left" || by.dir === "right") return null;
  const up = by.dir === "up";
  let out2;
  if (head(b, g)) {
    const [, all] = chunks(from, (i) => head(b, i));
    const at3 = all.findIndex((c) => c[0] === g);
    if (at3 < 0 || up && !by.big && at3 === 0) return null;
    out2 = groupTo(b, from, g, up ? by.big ? 0 : at3 - 1 : by.big ? all.length - 1 : at3 + 1);
  } else {
    const at3 = from.indexOf(g);
    if (at3 < 0 || up && !by.big && at3 === 0) return null;
    out2 = itemTo(b, from, g, up ? by.big ? from.findIndex((i) => head(b, i)) + 1 : at3 - 1 : by.big ? from.length : at3 + 1);
  }
  return out2 && out2.join("\n") !== from.join("\n") ? out2 : null;
}
function place(b, g, order2) {
  const r = row(b, g);
  const name = r ? named3(b, r) : g;
  const [, all] = chunks(order2, (i) => head(b, i));
  if (head(b, g)) return `${name}, ${all.findIndex((c) => c[0] === g) + 1} of ${all.length}`;
  const mine = all.find((c) => c.includes(g));
  const hr = mine?.[0] === void 0 ? void 0 : row(b, mine[0]);
  return mine && hr ? `${name}, ${mine.indexOf(g)} of ${mine.length - 1} in ${named3(b, hr)}` : `${name}, ${order2.indexOf(g) + 1} of ${order2.length}`;
}
var free = (b, id) => {
  const r = row(b, id);
  return r && r.fixed !== true ? r : void 0;
};
var grid = {
  word: (b, g) => {
    if (typeof g === "string") return b.reorder != null && free(b, g) ? "reorder" : null;
    const c = column(b, g.column);
    const r = free(b, g.row);
    return b.edit != null && r && c && editable(b, c) ? "edit" : null;
  },
  start: (b, g) => {
    if (!grid.word(b, g)) return null;
    if (typeof g === "string") return b.rows.map((r) => r.id);
    return { row: g.row, column: g.column, value: cellValue(row(b, g.row)?.cells[g.column]) ?? "" };
  },
  candidate: (b, g, reach2) => {
    const s = grid.start(b, g);
    if (s === null) return null;
    if (typeof g === "string") {
      if (!Array.isArray(s) || typeof reach2 !== "number") return null;
      const [seen3, hid] = folded(b, s, g);
      return unfolded(rowsTo(b, seen3, g, reach2), hid);
    }
    const c = column(b, g.column);
    const value7 = c && typeof reach2 === "string" ? parse(c, reach2) : null;
    return value7 === null ? null : { row: g.row, column: g.column, value: value7 };
  },
  nudge: (b, g, from, by) => {
    if (!grid.word(b, g) || typeof g !== "string" || !Array.isArray(from)) return null;
    const [seen3, hid] = folded(b, from, g);
    return unfolded(nudged(b, seen3, g, by), hid);
  },
  steps: (b, g) => {
    const s = grid.start(b, g);
    return s ? STEPS2.filter(([, n]) => grid.nudge(b, g, s, n) !== null) : [];
  },
  says: (b, g, ch) => {
    if (Array.isArray(ch)) return typeof g === "string" ? place(b, g, ch) : "";
    const r = row(b, ch.row);
    const c = column(b, ch.column);
    return `${c?.label ?? ch.column}, ${r ? named3(b, r) : ch.row}, ${c ? shown(c, ch.value) : ""}`;
  }
};
var numeric = (c) => c.kind === "number" || c.kind === "money" || c.kind === "bar";
var atEnd = (c) => (c.align ?? (numeric(c) ? "end" : "start")) === "end";
var cellText = (c, v, thai2) => {
  const u = cellValue(v);
  if (isAct(u)) return u.label;
  return typeof u === "object" && !Array.isArray(u) ? value(u.text) : shown(c, v, thai2);
};
function spark(v) {
  const lo = Math.min(...v), hi = Math.max(...v), last = v.length - 1;
  return v.map((n, i) => [last > 0 ? i / last : 0.5, hi > lo ? (n - lo) / (hi - lo) : 0.5]);
}
var sparkPoints = (v) => spark(v).map(([x, y]) => `${(x * 100).toFixed(1)},${((1 - y) * 24).toFixed(1)}`).join(" ");
var sortKey = (c, v) => {
  const u = cellValue(v);
  return c.kind === "date" && typeof u === "string" ? u : cellText(c, v, false).toLowerCase();
};
var cmp = (c, a, b) => {
  const ua = cellValue(a), ub = cellValue(b);
  return numeric(c) && typeof ua === "number" && typeof ub === "number" ? ua - ub : sortKey(c, a) < sortKey(c, b) ? -1 : sortKey(c, a) > sortKey(c, b) ? 1 : 0;
};
function sorted(rows5, c, dir) {
  if (!c) return rows5;
  const by = (r, s) => {
    const a = at(r, c.id), b = at(s, c.id);
    if (a === void 0 || b === void 0) return Number(a === void 0) - Number(b === void 0);
    return dir === "desc" ? cmp(c, b, a) : cmp(c, a, b);
  };
  const out2 = [];
  let run3 = [];
  for (const r of rows5) {
    if (!r.group) run3.push(r);
    else out2.push(...run3.sort(by), r), run3 = [];
  }
  return [...out2, ...run3.sort(by)];
}
var itemsOf = (rows5, i) => {
  const n = rows5.slice(i + 1).findIndex((r) => r.group);
  return rows5.slice(i + 1, n < 0 ? void 0 : i + 1 + n);
};
function roles2(cols2) {
  const r = cols2.map((c) => c.phone ?? void 0);
  const claim = (part3, ok, pick2) => {
    const i = r.includes(part3) ? void 0 : pick2(cols2.flatMap((c, i2) => r[i2] === void 0 && ok(c) ? [i2] : []));
    if (i !== void 0) r[i] = part3;
  };
  claim("title", (c) => c.kind === "text", (f) => f[0]);
  claim("tag", (c) => c.kind === "tone", (f) => f[0]);
  claim("tag", (c) => c.kind === "pick", (f) => f[0]);
  claim("value", (c) => c.kind === "act", (f) => f[0]);
  claim("value", (c) => c.kind === "number" || c.kind === "money", (f) => f.filter((i) => cols2[i]?.total).pop() ?? f.pop());
  return r.map((x) => x ?? "meta");
}
var cellRole = (b, x) => b.edit && editable(b, x) ? "ed" : b.calc?.[x.id] != null ? "fx" : x.kind === "number" || x.kind === "money" ? "app" : "";
var WIDTH_MIN = 72;
var WIDTH_MAX = 640;
var DENSITIES = [
  ["compact", "compact"],
  ["default", "densityDefault"],
  ["comfortable", "comfortable"]
];
var clampWidth = (px5) => Math.max(WIDTH_MIN, Math.min(WIDTH_MAX, Math.round(px5)));
var isDensity = (v) => v === "compact" || v === "default" || v === "comfortable";
var densityOf = (b, l) => l?.density ?? (isDensity(b.density) ? b.density : "default");
function pinEdges(cols2) {
  let start2 = null;
  let end = null;
  for (const c of cols2) {
    if (c.pin === "start") start2 = c.id;
    if (c.pin === "end" && end === null) end = c.id;
  }
  return { start: start2, end };
}
var edge = (c) => c.pin === "start" ? 0 : c.pin === "end" ? 2 : 1;
var layoutOf = (b) => ({ hidden: b.columns.filter((x) => x.hide).map((x) => x.id), order: [] });
function readWidths(v) {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return void 0;
  const out2 = {};
  for (const [k, raw] of Object.entries(v)) if (typeof raw === "number" && Number.isFinite(raw)) out2[k] = clampWidth(raw);
  return Object.keys(out2).length ? out2 : void 0;
}
function readLayout(s) {
  try {
    const v = s ? JSON.parse(s) : null;
    if (typeof v !== "object" || v === null) return null;
    const ids3 = (k) => {
      const x = Reflect.get(v, k);
      return Array.isArray(x) ? x.filter((i) => typeof i === "string") : [];
    };
    const rawDensity = Reflect.get(v, "density");
    const widths2 = readWidths(Reflect.get(v, "widths"));
    return { hidden: ids3("hidden"), order: ids3("order"), ...isDensity(rawDensity) ? { density: rawDensity } : {}, ...widths2 ? { widths: widths2 } : {} };
  } catch {
    return null;
  }
}
function arranged(b, l) {
  const rank2 = (c) => {
    const i = l.order.indexOf(c.id);
    return i < 0 ? Infinity : i;
  };
  return b.columns.map((c, i) => ({ c, k: i === 0 ? -1 : rank2(c), i })).sort((x, y) => x.k - y.k || x.i - y.i).map((x) => x.c);
}
function laid(b, l) {
  const first3 = b.columns[0]?.id;
  const cols2 = arranged(b, l).filter((c) => c.id === first3 || !l.hidden.includes(c.id));
  return cols2.map((c, i) => ({ c, i })).sort((x, y) => edge(x.c) - edge(y.c) || x.i - y.i).map((x) => x.c);
}
function moved(b, l, id, by) {
  const ids3 = arranged(b, l).map((c) => c.id);
  const at3 = ids3.indexOf(id), to2 = at3 + by;
  if (at3 > 0 && to2 > 0 && to2 < ids3.length) ids3.splice(to2, 0, ...ids3.splice(at3, 1));
  return { ...l, order: ids3 };
}
function banded(b, cols2) {
  if (!b.bands?.length) return [];
  const out2 = [];
  for (const c of cols2) {
    const band = b.bands.find((x) => x.columns.includes(c.id))?.label ?? null;
    const last = out2[out2.length - 1];
    if (last && band !== null && last[0] === band) last[1] += 1;
    else out2.push([band, 1]);
  }
  return out2;
}
function facets(b, c) {
  const cells = b.rows.flatMap((r) => r.group || r.cells[c.id] === void 0 ? [] : [r.cells[c.id]]).filter((v) => v !== void 0);
  return [...new Set(cells.sort((x, y) => cmp(c, x, y)).map((v) => cellText(c, v, false)))];
}

// src/gesture.ts
var ARROWS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
var key = (b, item5) => `${b.id ?? ""}
${item5}`;
var speaker;
function say(text5) {
  if (!speaker?.isConnected) {
    speaker = Object.assign(document.createElement("div"), { className: "b-sr" });
    speaker.setAttribute("aria-live", "polite");
    document.body.append(speaker);
  }
  speaker.textContent = text5;
}
var beside = (el4, steps3, run3) => el4.parentElement?.append(
  ...steps3.map(([name, n]) => {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "b-sr", tabIndex: -1, textContent: name });
    b.onclick = () => run3(n);
    return b;
  })
);
function held(c, o) {
  const h5 = c.held?.get(key(o.block, o.item));
  return h5 && same(h5.start, o.rules.start(o.block, o.grab)) ? h5.c : void 0;
}
function gestured(el4, c, o) {
  const start2 = o.rules.word(o.block, o.grab) ? o.rules.start(o.block, o.grab) : null;
  if (start2 === null) return () => {
  };
  const k = key(o.block, o.item);
  el4.dataset["grab"] = JSON.stringify(o.grab);
  const out2 = c.held?.get(k);
  let p = out2 ? { at: "sent", c: start2 } : { at: "idle" };
  let x0 = 0;
  let y0 = 0;
  const mark5 = () => {
    el4.dataset["phase"] = p.at;
    el4.setAttribute("aria-pressed", String(o.picked === true || p.at === "pressed" || p.at === "dragging" || p.at === "previewing"));
  };
  const back2 = (ok) => {
    go3({ on: "answer", ok });
    go3({ on: "settled" });
  };
  if (out2) out2.back = back2;
  const send5 = async (cand) => {
    const h5 = { start: start2, c: cand, back: back2 };
    c.held?.set(k, h5);
    say("sending");
    const ok = await c.act({ action: o.gesture.action, block: o.block.id, values: { [o.gesture.name]: cand }, ...o.confirm ? { confirm: o.confirm } : {} }, el4).catch(() => false);
    c.held?.delete(k);
    h5.back(ok);
    say(ok ? o.rules.says(o.block, o.grab, cand) : "not changed");
  };
  const go3 = (e) => {
    const [next, fx] = step(p, e, start2);
    if (next.at === p.at && e.on !== "move") return;
    p = next;
    mark5();
    if (p.at === "previewing") o.show(p.c);
    if (p.at === "idle" || p.at === "dragging") o.show(null);
    if (p.at === "pressed") say(`${el4.getAttribute("aria-label") ?? ""}, grabbed, ${o.rules.says(o.block, o.grab, start2)}. Arrows move, Enter drops, Escape cancels`);
    if (p.at === "dragging") say("no drop here");
    if (p.at === "previewing") say(o.rules.says(o.block, o.grab, p.c));
    if (fx && fx !== "tap") void send5(fx.send);
  };
  const phase = () => p.at;
  const live3 = () => p.at === "pressed" || p.at === "dragging" || p.at === "previewing";
  const nudge = (n) => {
    const next = o.rules.nudge(o.block, o.grab, p.at === "previewing" ? p.c : start2, n);
    if (next !== null) go3({ on: "move", c: next });
  };
  el4.style.touchAction = "none";
  el4.addEventListener("pointerdown", (e) => {
    if (p.at !== "idle" || e.button !== 0) return;
    el4.setPointerCapture(e.pointerId);
    [x0, y0] = [e.clientX, e.clientY];
    go3({ on: "press" });
  });
  el4.addEventListener("pointermove", (e) => {
    const [dx, dy] = [e.clientX - x0, e.clientY - y0];
    if (live3() && (p.at !== "pressed" || Math.hypot(dx, dy) >= 4)) go3({ on: "move", c: o.rules.candidate(o.block, o.grab, o.reach(dx, dy, x0, y0)) });
  });
  el4.addEventListener("pointerup", () => live3() && go3({ on: "release" }));
  el4.addEventListener("pointercancel", () => go3({ on: "cancel" }));
  el4.addEventListener("blur", () => go3({ on: "cancel" }));
  el4.addEventListener("keydown", (e) => {
    const dir = ARROWS[e.key];
    if (p.at === "idle" && e.key === " ") go3({ on: "press" });
    else if (!live3()) return;
    else if (dir) nudge({ dir, big: e.shiftKey });
    else if (e.key === "Enter" || e.key === " ") go3({ on: p.at === "pressed" ? "cancel" : "release" });
    else if (e.key === "Escape") go3({ on: "cancel" });
    else return;
    e.preventDefault();
  });
  const run3 = (n) => {
    if (p.at !== "idle") return;
    go3({ on: "press" });
    nudge(n);
    go3({ on: phase() === "pressed" ? "cancel" : "release" });
  };
  beside(el4, o.rules.steps(o.block, o.grab), run3);
  mark5();
  return run3;
}
function zoomed(el4, keep2, o) {
  const at3 = /* @__PURE__ */ new Map();
  const z = () => typeof keep2["zoom"] === "number" ? keep2["zoom"] : o.min;
  const to2 = (k, live3 = false) => o.apply(keep2["zoom"] = Math.min(o.max, Math.max(o.min, k)), live3);
  const span3 = () => {
    const [a, b] = [...at3.values()];
    return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
  };
  let d0 = 0;
  let z0 = 1;
  el4.style.touchAction = "none";
  el4.addEventListener("pointerdown", (e) => {
    at3.set(e.pointerId, [e.clientX, e.clientY]);
    if (at3.size === 2) [d0, z0] = [span3(), z()];
  });
  el4.addEventListener("pointermove", (e) => {
    if (!at3.has(e.pointerId)) return;
    at3.set(e.pointerId, [e.clientX, e.clientY]);
    if (at3.size === 2 && d0) to2(z0 * span3() / d0, true);
  });
  const up = (e) => {
    at3.delete(e.pointerId);
    if (at3.size < 2 && d0) to2(z());
    if (at3.size < 2) d0 = 0;
  };
  let still4;
  el4.addEventListener("pointerup", up);
  el4.addEventListener("pointercancel", up);
  const wheel = (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    to2(z() * Math.exp(-e.deltaY / 100), true);
    clearTimeout(still4);
    still4 = setTimeout(() => to2(z()), 150);
  };
  el4.addEventListener("wheel", wheel, { passive: false });
  el4.addEventListener("dblclick", () => to2(z() > o.min ? o.min : 2.5));
  el4.addEventListener("keydown", (e) => {
    const k = { "+": z() * 1.25, "=": z() * 1.25, "-": z() / 1.25, "0": o.min };
    if (k[e.key] === void 0) return;
    e.preventDefault();
    to2(k[e.key] ?? o.min);
  });
  to2(z());
}
function sends(el4, c, o) {
  const start2 = o.rules.word(o.block, o.grab) ? o.rules.start(o.block, o.grab) : null;
  if (start2 === null) return null;
  const k = key(o.block, o.item);
  let p = { at: "idle" };
  let inflight = Promise.resolve(false);
  const go3 = (e) => {
    const [next, fx] = step(p, e, start2);
    p = next;
    o.show(p.at, p.at === "previewing" ? p.c : null);
    if (!fx || fx === "tap") return;
    const back2 = (ok) => (go3({ on: "answer", ok }), go3({ on: "settled" }));
    const h5 = { start: start2, c: fx.send, back: back2 };
    c.held?.set(k, h5);
    say("sending");
    inflight = c.act({ action: o.gesture.action, block: o.block.id, values: { [o.gesture.name]: fx.send } }, el4).catch(() => false).then((ok) => {
      c.held?.delete(k);
      h5.back(ok);
      say(ok ? o.rules.says(o.block, o.grab, fx.send) : "not changed");
      return ok;
    });
  };
  return { go: go3, idle: () => p.at === "idle", done: () => inflight };
}
function ticked(el4, c, o, reach2) {
  const m = sends(el4, c, o);
  if (!m) return Promise.resolve(false);
  m.go({ on: "press" });
  m.go({ on: "move", c: o.rules.candidate(o.block, o.grab, reach2) });
  m.go({ on: "release" });
  return m.done();
}
function edited(input4, c, o) {
  const m = sends(input4, c, o);
  if (!m) return;
  const { go: go3 } = m;
  let gone2 = false;
  const leave2 = (e, how) => {
    if (gone2) return;
    gone2 = true;
    go3(e);
    o.left(how);
  };
  input4.addEventListener("focus", () => m.idle() && (go3({ on: "press" }), go3({ on: "move", c: o.rules.candidate(o.block, o.grab, input4.value) })));
  input4.addEventListener("input", () => go3({ on: "move", c: o.rules.candidate(o.block, o.grab, input4.value) }));
  input4.addEventListener("blur", () => leave2({ on: "release" }, "blur"));
  input4.addEventListener("keydown", (e) => {
    const how = e.key === "Enter" ? "down" : e.key === "Tab" ? e.shiftKey ? "left" : "right" : e.key === "Escape" ? "stay" : "";
    if (!how) return;
    e.preventDefault();
    leave2({ on: how === "stay" ? "cancel" : "release" }, how);
  });
}
function steered(el4, o) {
  let p = { at: "idle" };
  let b = o.now();
  let start2 = null;
  let [x0, y0] = [0, 0];
  const go3 = (e) => {
    if (start2 === null) return;
    const [next, fx] = step(p, e, start2);
    p = next;
    (o.mark ?? el4).dataset["phase"] = p.at;
    if (p.at === "previewing") o.show(p.c);
    if (p.at === "idle" || p.at === "dragging") o.show(null);
    if (fx === "tap") o.tap?.();
    if (!fx || fx === "tap") return;
    const ok = o.send(fx.send);
    say(o.rules.says(b, o.grab, ok ? fx.send : start2));
    go3({ on: "answer", ok });
    go3({ on: "settled" });
  };
  const press3 = () => {
    b = o.now();
    start2 = o.rules.start(b, o.grab);
    if (start2 !== null) go3({ on: "press" });
    return start2 !== null;
  };
  const live3 = () => p.at === "pressed" || p.at === "dragging" || p.at === "previewing";
  el4.style.touchAction = "none";
  el4.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || p.at !== "idle" || o.skip?.(e) || !press3()) return;
    el4.setPointerCapture(e.pointerId);
    [x0, y0] = [e.clientX, e.clientY];
  });
  el4.addEventListener("pointermove", (e) => {
    const [dx, dy] = [e.clientX - x0, e.clientY - y0];
    if (live3() && (p.at !== "pressed" || Math.hypot(dx, dy) >= 4)) go3({ on: "move", c: o.rules.candidate(b, o.grab, o.reach(dx, dy)) });
  });
  el4.addEventListener("pointerup", () => live3() && go3({ on: "release" }));
  el4.addEventListener("pointercancel", () => go3({ on: "cancel" }));
  o.keys?.addEventListener("keydown", (e) => {
    const dir = ARROWS[e.key];
    if (!dir || p.at !== "idle" || o.skip?.(e) || !press3() || start2 === null) return;
    e.preventDefault();
    const c = o.rules.nudge(b, o.grab, start2, { dir, big: e.shiftKey });
    if (c === null) return go3({ on: "cancel" });
    go3({ on: "move", c });
    go3({ on: "release" });
  });
}
function pulled(el4, o) {
  let p = { at: "idle" };
  let [x0, y0] = [0, 0];
  const esc = (e) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    go3({ on: "cancel" });
  };
  const go3 = (e) => {
    const [next, fx] = step(p, e, o.start);
    p = next;
    el4.dataset["phase"] = p.at;
    if (p.at === "previewing") o.show(p.c);
    if (p.at === "idle" || p.at === "dragging") o.show(null);
    if (p.at === "idle") document.removeEventListener("keydown", esc, true);
    if (!fx || fx === "tap") return;
    document.removeEventListener("keydown", esc, true);
    o.send(fx.send);
    go3({ on: "answer", ok: true });
    go3({ on: "settled" });
  };
  const live3 = () => p.at === "pressed" || p.at === "dragging" || p.at === "previewing";
  el4.style.touchAction = "none";
  el4.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || p.at !== "idle") return;
    e.stopPropagation();
    e.preventDefault();
    el4.setPointerCapture(e.pointerId);
    [x0, y0] = [e.clientX, e.clientY];
    document.addEventListener("keydown", esc, true);
    go3({ on: "press" });
  });
  el4.addEventListener("pointermove", (e) => {
    const [dx, dy] = [e.clientX - x0, e.clientY - y0];
    if (live3() && (p.at !== "pressed" || Math.hypot(dx, dy) >= 4)) go3({ on: "move", c: o.reach(e.clientX, e.clientY, dy) });
  });
  el4.addEventListener("pointerup", () => live3() && go3({ on: "release" }));
  el4.addEventListener("pointercancel", () => go3({ on: "cancel" }));
}
var isFillKey = (e) => (e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "d" || e.altKey && !e.ctrlKey && !e.metaKey && e.key === "ArrowDown";
function commitFill(b, row7, col, inp, targets, send5) {
  if (!row7 || !col || !targets.length) return false;
  const saved = cellValue(b.rows.find((r) => r.id === row7.id)?.cells[col.id]);
  const val = (inp ? parse(col, inp.value) : null) ?? cellValue(at(row7, col.id));
  if (val === void 0) return false;
  if (inp) inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  send5(val, inp && val !== saved ? [row7.id, ...targets] : targets);
  return true;
}
function tryFillKey(e, b, rows5, p, send5) {
  if (!isFillKey(e)) return false;
  const x = b.columns.find((c) => c.id === p.col), src = rows5.find((r) => r.id === p.row);
  const inp = e.target instanceof HTMLInputElement && e.target.classList.contains("tbi") ? e.target : null;
  if (!commitFill(b, src, x, inp, fillTargets(b, rows5, p.row, p.col), send5)) return false;
  e.preventDefault();
  return true;
}
var cellReach = (v) => {
  const u = cellValue(v);
  return typeof u === "string" ? u : typeof u === "number" || typeof u === "boolean" ? String(u) : "";
};
function fillCount(tbody, targets, y, dy) {
  if (!targets.length) return 0;
  const byId = new Map(Array.from(tbody?.querySelectorAll("tr[data-id]") ?? []).map((tr) => [tr.dataset["id"] ?? "", tr]));
  let measured = 0;
  let hit = 0;
  for (const id of targets) {
    const r = byId.get(id)?.getBoundingClientRect();
    if (!r || r.height <= 0) continue;
    measured++;
    if (y >= r.top) hit++;
  }
  return measured > 0 ? hit : dy <= 0 ? 0 : Math.min(targets.length, Math.round(dy / 44));
}
async function applyFill(b, c, col, value7, ids3, onCell, cellEl) {
  const gesture = b.edit;
  if (!gesture || !ids3.length) return;
  const reach2 = cellReach(value7);
  for (const row7 of ids3) {
    const p = { row: row7, col };
    await ticked(cellEl(p), c, { block: b, gesture, rules: grid, grab: { row: row7, column: col }, item: `${p.row}
${p.col}`, show: (at3) => onCell(p, at3) }, reach2);
  }
}
function wireFill(el4, o) {
  let active = null;
  const load = () => {
    const b = o.b(), rows5 = o.rows(), r = rows5.find((x) => x.id === o.row), v = cellValue(r?.cells[o.col]);
    return v === void 0 ? null : { value: v, targets: fillTargets(b, rows5, o.row, o.col) };
  };
  pulled(el4, {
    start: [],
    reach: (_x, y, dy) => {
      active ??= load();
      const k = active ? fillCount(o.box()?.querySelector("tbody") ?? null, active.targets, y, dy) : 0;
      return active && k > 0 ? active.targets.slice(0, k) : null;
    },
    show: (ids3) => {
      if (!ids3 || !ids3.length) return active = null, o.show(null);
      active ??= load();
      o.show(active ? { row: o.row, col: o.col, value: active.value, rows: ids3 } : null);
    },
    send: (ids3) => {
      const cur = active ?? load();
      active = null;
      o.show(null);
      if (cur && ids3.length) o.send(cur.value, ids3);
    }
  });
}

// src/edits.ts
var PLACES = ["push", "sheet", "panel", "column", "strip", "cards", "menu", "inline", "hidden"];
var STEPS3 = [
  ["Move earlier", { dir: "up" }],
  ["Move later", { dir: "down" }],
  ["Swap with the previous", { dir: "left" }],
  ["Swap with the next", { dir: "right" }],
  ["Move to the previous slot", { dir: "up", big: true }],
  ["Move to the next slot", { dir: "down", big: true }]
];
var read2 = (n, depth = 0) => [[n, depth], ...Object.keys(n.slots ?? {}).sort().flatMap((k) => (n.slots?.[k] ?? []).flatMap((c) => read2(c, depth + 1)))];
var slotOf = (e) => e.edit === "move" ? `${e.into}
${e.slot}` : "";
var rows = (tree) => read2(tree).map(([n, depth]) => ({ id: n.id, depth, label: n.label ?? n.id, places: PLACES.filter((p) => depth > 0 || p !== "hidden") }));
function rules(tree, slots, name) {
  const walk = (g, from, step6, ok) => {
    const all = places(tree, slots, g);
    for (let i = all.findIndex((p) => same(p, from)) + step6; i >= 0 && i < all.length; i += step6) {
      const e = all[i];
      if (e && ok(e)) return e;
    }
    return null;
  };
  return {
    word: (_, g) => stay(tree, g) ? "move" : null,
    start: (_, g) => stay(tree, g),
    candidate: (_, g, r) => {
      const s = stay(tree, g);
      const all = places(tree, slots, g);
      return s ? all[all.findIndex((p) => same(p, s)) + r] ?? null : null;
    },
    nudge: (_, g, from, n) => {
      const step6 = n.dir === "up" || n.dir === "left" ? -1 : 1;
      if (n.dir === "left" || n.dir === "right") return walk(g, from, step6, (e) => e.edit === "swap");
      return walk(g, from, step6, (e) => e.edit === "move" && (!n.big || slotOf(e) !== slotOf(from)));
    },
    steps: () => STEPS3,
    says: (_, __, c) => c.edit === "swap" ? `swapped with ${name(c.b)}` : c.edit === "move" ? `${c.before ? `before ${name(c.before)}` : "last"} in ${c.slot} of ${name(c.into)}` : c.place
  };
}
function wire(list5, tree, size, o, refuse, done) {
  const nodes2 = read2(tree);
  const name = (id) => nodes2.find(([n]) => n.id === id)?.[0].label ?? id;
  const rows5 = new Map(Array.from(list5.children).flatMap((e) => e instanceof HTMLElement && e.dataset["id"] ? [[e.dataset["id"], e]] : []));
  const r = rules(tree, o.slots, name);
  let out2 = null;
  const deliver = async (e) => {
    const got = await o.save(e).catch((x) => String(x));
    if (got !== true) refuse(typeof got === "string" ? got : "not saved");
    return got === true;
  };
  const ctx = { act: () => out2 ? deliver(out2) : Promise.resolve(false) };
  const end = (host, slot2) => {
    const kids4 = nodes2.find(([n]) => n.id === host)?.[0].slots?.[slot2] ?? [];
    const last = kids4[kids4.length - 1];
    const deep = last ? read2(last) : [];
    return rows5.get(deep[deep.length - 1]?.[0].id ?? host);
  };
  const show3 = (g) => (e) => {
    out2 = e;
    for (const x of rows5.values()) {
      x.style.transform = "";
      x.removeAttribute("data-drop");
    }
    const me = rows5.get(g);
    const at3 = !e || e.edit === "show" ? void 0 : e.edit === "swap" ? rows5.get(e.b) : e.before ? rows5.get(e.before) : end(e.into, e.slot);
    if (!me || !at3 || !e) return;
    at3.dataset["drop"] = e.edit === "swap" ? "onto" : e.edit === "move" && e.before ? "before" : "after";
    me.style.transform = `translateY(${at3.offsetTop + (at3.dataset["drop"] === "after" ? at3.offsetHeight : 0) - me.offsetTop}px)`;
  };
  const esc = (e) => e.key === "Escape" && !e.defaultPrevented && done();
  list5.addEventListener("keydown", esc);
  const added = [];
  for (const [n, depth] of nodes2) {
    const row7 = rows5.get(n.id);
    const pick2 = row7?.querySelector("select");
    if (!row7 || !pick2) continue;
    pick2.value = n.place;
    pick2.onchange = () => {
      const place4 = PLACES.find((p) => p === pick2.value);
      if (place4) void deliver({ edit: "show", id: n.id, size, place: place4 }).then((ok) => ok || (pick2.value = n.place));
    };
    if (depth === 0) continue;
    const hd = Object.assign(document.createElement("button"), { className: "b-hd", type: "button", textContent: "\u2261" });
    hd.setAttribute("aria-label", `Move ${n.label ?? n.id}`);
    const mine = row7.children.length;
    row7.append(hd);
    gestured(hd, ctx, { block: { id: "layout" }, gesture: { action: "layout", name: "edit" }, rules: r, grab: n.id, item: n.id, reach: (_, dy) => Math.round(dy / ((row7.offsetHeight || 2) / 2)), show: show3(n.id) });
    added.push(...Array.from(row7.children).slice(mine));
  }
  return () => {
    list5.removeEventListener("keydown", esc);
    added.forEach((x) => x.remove());
    for (const x of rows5.values()) x.style.transform = "";
  };
}

// react/src/h.ts
import { createElement } from "react";
var h = (tag2, cls, attrs, ...kids4) => createElement(tag2, { ...attrs, className: [attrs?.className, cls].filter(Boolean).join(" ") || void 0 }, ...kids4);
var isStyle = (v) => typeof v === "object" && v !== null;
var styled = (attrs, add) => add ? { ...attrs, style: { ...isStyle(attrs["style"]) ? attrs["style"] : void 0, ...add } } : attrs;

// react/src/arrange.ts
function Arrange(p) {
  const ref3 = useRef(null);
  const [why, setWhy] = useState("");
  const live3 = useRef(p);
  live3.current = p;
  const { tree, size } = p;
  useLayoutEffect(() => {
    const l = ref3.current;
    if (!l) return;
    const o = { slots: live3.current.edit.slots, save: (e) => live3.current.edit.save(e) };
    return wire(l, tree, size, o, setWhy, () => live3.current.onDone?.());
  }, [tree, size]);
  const row7 = (r) => h(
    "div",
    "row as-surface",
    { key: r.id, "data-id": r.id, style: { paddingInlineStart: `calc(var(--s3) * ${r.depth + 1})` } },
    h("span", "rm", null, h("span", "rt as-title-label", null, r.label)),
    h("select", "", { "aria-label": `${r.label} shows on ${size} as` }, ...r.places.map((x) => h("option", "", { key: x, value: x }, x)))
  );
  return h("div", "b-sheet__body", null, h("div", "list b-arrange", { ref: ref3, "aria-label": `layout on ${size}` }, ...rows(tree).map(row7)), h("p", "m", { role: "alert" }, why));
}

// react/src/view.ts
import { createElement as createElement50, useMemo as useMemo5, useRef as useRef51, useSyncExternalStore } from "react";
import { hooks as hooks3, share } from "./core.js";

// react/src/act.ts
import { createContext, useEffect, useMemo, useRef as useRef2, useState as useState2 } from "react";
import { check, evaluate as evaluate2, find as find2, haptic, linkable, seeks, start, view as view2 } from "./core.js";
var memory = /* @__PURE__ */ new Map();
var kept = { get: (k) => memory.get(k) ?? null, put: (k, v) => void (v === null ? memory.delete(k) : memory.set(k, v)) };
var none = { hidden: /* @__PURE__ */ new Set(), disabled: /* @__PURE__ */ new Set(), says: {}, acts: /* @__PURE__ */ new Set(), values: {} };
var Cx = createContext({ screen: "", locale: {}, v: none, state: {}, edits: {}, put: () => {
}, held: () => null, forms: /* @__PURE__ */ new Map(), busy: /* @__PURE__ */ new Set(), act: async () => false, tap: () => {
}, report: () => {
}, kinds: {}, islands: {}, seek: {}, store: kept });
var has = (s, k) => Object.prototype.hasOwnProperty.call(s, k);
var drop = (s, k) => Object.fromEntries(Object.entries(s ?? {}).filter(([x]) => x !== k));
var goOf = (t) => t.open != null ? { open: t.open } : t.sheet != null ? { sheet: t.sheet } : t.thread != null ? { thread: t.thread } : null;
var top = (d3) => {
  if (!d3 || d3.open) return;
  const back2 = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  try {
    d3.showModal();
  } catch {
    d3.setAttribute("open", "");
  }
  d3.querySelector(".bar button:last-child")?.focus();
  return () => {
    if (back2?.isConnected) back2.focus();
  };
};
var confirmBox = (c, end) => {
  const button4 = (label6, ok, cls = "") => h("button", cls, { type: "button", onClick: () => end(ok) }, h("span", "as-button-label", null, label6));
  return h("dialog", "b-confirm as-surface", { role: "alertdialog", "aria-label": c.title, ref: top, onCancel: (e) => (e.preventDefault(), end(false)) }, h("p", "", null, h("b", "", null, c.title)), c.message ? h("p", "m", null, c.message) : null, h("div", "bar", null, button4("cancel", false), button4(c.ok ?? "ok", true, c.destructive ? "bad" : "")));
};
function useCx(p, screen2) {
  const props = useRef2(p);
  props.current = p;
  const [edits, setEdits] = useState2({});
  const [busy2, setBusy] = useState2(/* @__PURE__ */ new Set());
  const [asking, setAsking] = useState2(null);
  const forms = useRef2(/* @__PURE__ */ new Map());
  const state3 = start(screen2);
  for (const own5 of Object.values(edits)) for (const [k, x] of Object.entries(own5)) if (has(state3, k)) state3[k] = x;
  const v = view2(screen2, state3);
  const live3 = useRef2({ screen: screen2, state: state3, v, busy: /* @__PURE__ */ new Set() });
  live3.current = { ...live3.current, screen: screen2, state: state3, v };
  useEffect(() => {
    const out2 = props.current.onReport;
    if (out2) for (const fault of check(screen2, Object.keys(props.current.kinds ?? {}))) out2({ what: "fault", fault });
  }, [screen2]);
  const key4 = JSON.stringify([[...v.hidden], [...v.disabled], v.says, [...v.acts], v.values, [...busy2], state3, edits]);
  const cx = useMemo(() => {
    const report = (r) => props.current.onReport?.(r);
    const mark5 = (k, on) => {
      const b = live3.current.busy;
      if (on) b.add(k);
      else b.delete(k);
      setBusy(new Set(b));
    };
    const act3 = async (a) => {
      const k = a.block ?? a.action;
      if (live3.current.busy.has(k) || a.block != null && live3.current.v.disabled.has(a.block)) return false;
      const ref3 = a.form ? forms.current.get(a.form) : void 0;
      const carry = ref3 ? ref3.read() : void 0;
      if (carry === null) return false;
      const c = a.confirm;
      if (c && !await new Promise((done) => setAsking({ c, done }))) return false;
      haptic(a.haptic);
      mark5(k, true);
      try {
        const values4 = carry ? { ...a.values, ...carry } : a.values ?? null;
        const sent4 = { screen: String(live3.current.screen.id ?? ""), action: a.action, block: a.block ?? null, values: values4 };
        const ok = await props.current.onAction(sent4) !== false;
        if (ok) ref3?.clear();
        return ok;
      } catch (error) {
        report({ what: "failed", action: a.action, error });
        return false;
      } finally {
        mark5(k, false);
      }
    };
    const put = (k, to2, form2) => setEdits((e) => {
      const at3 = form2 ?? "";
      const next = form2 === void 0 ? Object.fromEntries(Object.entries(e).map(([f, s]) => [f, drop(s, k)])) : { ...e, [at3]: drop(e[at3], k) };
      if (to2 !== void 0) next[at3] = { ...next[at3], [k]: to2 };
      return next;
    });
    const tap = (t) => {
      const go3 = goOf(t);
      if (go3) props.current.onOpen?.(go3);
      if (t.url != null && linkable(t.url)) window.open(t.url, "_blank", "noopener");
      if (t.copy != null) void navigator.clipboard?.writeText(t.copy);
      const sets = {};
      for (const x of t.set ?? []) sets[x.key] = evaluate2(x.to, live3.current.state);
      for (const [k, x] of Object.entries(sets)) put(k, x);
      if (!go3 && t.action) void act3({ action: t.action, values: t.values });
    };
    const held6 = (k, form2) => {
      const own5 = [edits[form2], edits[""]].find((s) => s && has(s, k));
      if (own5) return own5[k] ?? null;
      const b = form2 ? find2(screen2, form2) : void 0;
      return (b ? start(b) : state3)[k] ?? null;
    };
    return { screen: String(screen2.id ?? ""), locale: screen2.locale ?? {}, v, state: state3, edits, put, held: held6, forms: forms.current, busy: busy2, act: act3, tap, report, kinds: p.kinds ?? {}, islands: p.islands ?? {}, file: p.onFile, seek: seeks(screen2, state3), store: p.store ?? kept };
  }, [key4, screen2.id, screen2.locale?.lang, screen2.locale?.today, p.kinds, p.islands, p.onFile, p.store]);
  const ask = asking ? confirmBox(asking.c, (ok) => (asking.done(ok), setAsking(null))) : null;
  return { cx, ask };
}

// react/src/block.ts
import { Component, createElement as createElement48, memo as memo2, useContext as useContext58 } from "react";
import { buttonGroup, hooks as hooks2, named as named7, role } from "./core.js";

// react/src/draw.ts
import { createContext as createContext2, createElement as createElement3, useContext as useContext2, useEffect as useEffect3, useRef as useRef4, useState as useState4 } from "react";
import { actionOf as actionOf3, affixParts, codeFold, figured, figureTile, haptic as haptic3, highlightSet, iconFallback, imageUrl, kbdAriaLabel, kbdAriaShortcuts, kbdKey, linkable as linkable2, splitFence, swatchOf, tileTone, toneGlyph, toneVar as toneVar3, value as value3 } from "./core.js";

// src/core/chip.ts
var linear = (c) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
function fill(color) {
  if (!color || !/^#[\da-f]{6}$/i.test(color)) return null;
  const n = parseInt(color.slice(1), 16);
  const lum = 0.2126 * linear(n >> 16) + 0.7152 * linear(n >> 8 & 255) + 0.0722 * linear(n & 255);
  return { hue: color.toLowerCase(), dark: lum < 0.19 };
}
function hueClass(f) {
  if (!f) return "";
  return f.dark ? "hue dk" : "hue";
}

// src/gen/syntax.ts
var roles3 = { keyword: { shade: "--fk-p", class: "sx-k" }, string: { shade: "--fk-g", class: "sx-s" }, comment: { shade: "--mute", class: "sx-c" }, number: { shade: "--fk-a", class: "sx-n" }, type: { shade: "--fk-c", class: "sx-t" } };
var langs = [
  {
    "names": [
      "rust",
      "rs"
    ],
    "words": [
      "as",
      "async",
      "await",
      "break",
      "const",
      "continue",
      "crate",
      "dyn",
      "else",
      "enum",
      "extern",
      "false",
      "fn",
      "for",
      "if",
      "impl",
      "in",
      "let",
      "loop",
      "match",
      "mod",
      "move",
      "mut",
      "pub",
      "ref",
      "return",
      "self",
      "Self",
      "static",
      "struct",
      "super",
      "trait",
      "true",
      "type",
      "unsafe",
      "use",
      "where",
      "while"
    ],
    "line": [
      "//"
    ],
    "block": [
      "/*",
      "*/"
    ],
    "quotes": '"',
    "multi": '"',
    "lead": [],
    "caps": true,
    "calls": true,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "ts",
      "typescript",
      "tsx",
      "js",
      "javascript",
      "jsx",
      "mjs",
      "cjs"
    ],
    "words": [
      "as",
      "async",
      "await",
      "break",
      "case",
      "catch",
      "class",
      "const",
      "continue",
      "debugger",
      "default",
      "delete",
      "do",
      "else",
      "enum",
      "export",
      "extends",
      "false",
      "finally",
      "for",
      "from",
      "function",
      "if",
      "implements",
      "import",
      "in",
      "instanceof",
      "interface",
      "let",
      "new",
      "null",
      "of",
      "private",
      "protected",
      "public",
      "readonly",
      "return",
      "static",
      "super",
      "switch",
      "this",
      "throw",
      "true",
      "try",
      "type",
      "typeof",
      "undefined",
      "var",
      "void",
      "while",
      "yield"
    ],
    "line": [
      "//"
    ],
    "block": [
      "/*",
      "*/"
    ],
    "quotes": "\"'`",
    "multi": "`",
    "lead": [],
    "caps": true,
    "calls": true,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "json",
      "jsonc",
      "json5"
    ],
    "words": [
      "true",
      "false",
      "null"
    ],
    "line": [
      "//"
    ],
    "block": null,
    "quotes": '"',
    "multi": "",
    "lead": [],
    "caps": false,
    "calls": false,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "markdown",
      "md"
    ],
    "words": [],
    "line": [],
    "block": null,
    "quotes": "`",
    "multi": "",
    "lead": [
      [
        "#",
        "keyword"
      ],
      [
        ">",
        "comment"
      ]
    ],
    "caps": false,
    "calls": false,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": false
  },
  {
    "names": [
      "toml"
    ],
    "words": [
      "true",
      "false"
    ],
    "line": [
      "#"
    ],
    "block": null,
    "quotes": `"'`,
    "multi": "",
    "lead": [
      [
        "[",
        "type"
      ]
    ],
    "caps": false,
    "calls": false,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "sh",
      "shell",
      "bash",
      "zsh",
      "console"
    ],
    "words": [
      "if",
      "then",
      "else",
      "elif",
      "fi",
      "for",
      "while",
      "until",
      "do",
      "done",
      "case",
      "esac",
      "function",
      "in",
      "return",
      "export",
      "local",
      "set"
    ],
    "line": [
      "#"
    ],
    "block": null,
    "quotes": `"'`,
    "multi": "",
    "lead": [],
    "caps": false,
    "calls": false,
    "vars": true,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "swift"
    ],
    "words": [
      "actor",
      "any",
      "as",
      "async",
      "await",
      "break",
      "case",
      "catch",
      "class",
      "continue",
      "default",
      "defer",
      "do",
      "else",
      "enum",
      "extension",
      "false",
      "fileprivate",
      "for",
      "func",
      "guard",
      "if",
      "import",
      "in",
      "init",
      "internal",
      "let",
      "nil",
      "private",
      "protocol",
      "public",
      "return",
      "self",
      "Self",
      "some",
      "static",
      "struct",
      "switch",
      "throw",
      "throws",
      "true",
      "try",
      "var",
      "where",
      "while"
    ],
    "line": [
      "//"
    ],
    "block": [
      "/*",
      "*/"
    ],
    "quotes": '"',
    "multi": "",
    "lead": [],
    "caps": true,
    "calls": true,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "python",
      "py"
    ],
    "words": [
      "and",
      "as",
      "assert",
      "async",
      "await",
      "break",
      "class",
      "continue",
      "def",
      "del",
      "elif",
      "else",
      "except",
      "False",
      "finally",
      "for",
      "from",
      "global",
      "if",
      "import",
      "in",
      "is",
      "lambda",
      "None",
      "nonlocal",
      "not",
      "or",
      "pass",
      "raise",
      "return",
      "True",
      "try",
      "while",
      "with",
      "yield"
    ],
    "line": [
      "#"
    ],
    "block": null,
    "quotes": `"'`,
    "multi": "",
    "lead": [],
    "caps": true,
    "calls": true,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "sql"
    ],
    "words": [
      "select",
      "from",
      "where",
      "insert",
      "into",
      "values",
      "update",
      "set",
      "delete",
      "create",
      "table",
      "drop",
      "alter",
      "index",
      "join",
      "left",
      "right",
      "inner",
      "outer",
      "on",
      "and",
      "or",
      "not",
      "null",
      "as",
      "order",
      "by",
      "group",
      "having",
      "limit",
      "offset",
      "primary",
      "key",
      "references",
      "default",
      "distinct",
      "union",
      "all",
      "case",
      "when",
      "then",
      "else",
      "end",
      "is",
      "in",
      "like",
      "exists"
    ],
    "line": [
      "--"
    ],
    "block": [
      "/*",
      "*/"
    ],
    "quotes": "'",
    "multi": "",
    "lead": [],
    "caps": false,
    "calls": false,
    "vars": false,
    "tags": false,
    "nocase": true,
    "numbers": true
  },
  {
    "names": [
      "css",
      "scss"
    ],
    "words": [],
    "line": [],
    "block": [
      "/*",
      "*/"
    ],
    "quotes": `"'`,
    "multi": "",
    "lead": [],
    "caps": false,
    "calls": true,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "html",
      "xml",
      "svg"
    ],
    "words": [],
    "line": [],
    "block": [
      "<!--",
      "-->"
    ],
    "quotes": '"',
    "multi": "",
    "lead": [],
    "caps": false,
    "calls": false,
    "vars": false,
    "tags": true,
    "nocase": false,
    "numbers": false
  },
  {
    "names": [
      "yaml",
      "yml"
    ],
    "words": [
      "true",
      "false",
      "null"
    ],
    "line": [
      "#"
    ],
    "block": null,
    "quotes": '"',
    "multi": "",
    "lead": [],
    "caps": false,
    "calls": false,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  }
];

// src/core/syntax.ts
var codeLang = (name) => {
  const n = name?.trim().toLowerCase();
  return n ? langs.find((l) => l.names.includes(n)) : void 0;
};
var roleClass = (r) => roles3[r].class;
var wordy = (c) => /^[A-Za-z0-9_]$/.test(c);
var Scan = class {
  constructor(lang, text5) {
    this.i = 0;
    this.out = [];
    this.lang = lang;
    this.c = Array.from(text5);
  }
  at(i) {
    return this.c[i] ?? "\0";
  }
  starts(i, s) {
    return s !== "" && Array.from(s).every((ch, k) => this.c[i + k] === ch);
  }
  afterWord(i) {
    return i > 0 && (wordy(this.at(i - 1)) || this.at(i - 1) === "$");
  }
  find(from, to2, f) {
    for (let j = from; j < to2; j++) if (f(j)) return j;
    return void 0;
  }
  lineEnd(i) {
    return this.find(i, this.c.length, (j) => this.at(j) === "\n") ?? this.c.length;
  }
  push(role2, to2) {
    const end = Math.max(Math.min(to2, this.c.length), this.i);
    const text5 = this.c.slice(this.i, end).join("");
    this.i = end;
    if (!text5) return;
    const last = this.out[this.out.length - 1];
    if (last && last[0] === role2) last[1] += text5;
    else this.out.push([role2, text5]);
  }
  runs() {
    while (this.i < this.c.length) this.step();
    return this.out;
  }
  step() {
    const { lang, i } = this;
    const n = this.c.length;
    if (this.lead()) return;
    if (!this.afterWord(i) && lang.line.some((m) => this.starts(i, m))) return this.push("comment", this.lineEnd(i));
    if (lang.block && this.starts(i, lang.block[0])) {
      const [open2, shut5] = lang.block;
      const end = this.find(i + Array.from(open2).length, n, (j) => this.starts(j, shut5));
      return this.push("comment", end === void 0 ? n : end + Array.from(shut5).length);
    }
    const ch = this.at(i);
    if (lang.quotes.includes(ch)) return this.string(ch);
    if (lang.numbers && /^[0-9]$/.test(ch) && !this.afterWord(i)) return this.push("number", this.find(i, n, (j) => !(wordy(this.at(j)) || this.at(j) === ".")) ?? n);
    if (lang.vars && ch === "$" && (wordy(this.at(i + 1)) || this.at(i + 1) === "{")) return this.push("type", this.varEnd(i));
    if (lang.tags && ch === "<" && this.tag()) return;
    if (/^[A-Za-z_]$/.test(ch)) return this.word();
    this.push(null, i + 1);
  }
  lead() {
    const i = this.i;
    if (i !== 0 && this.at(i - 1) !== "\n") return false;
    const lead2 = this.find(i, this.c.length, (j) => this.at(j) !== " " && this.at(j) !== "	") ?? i;
    const hit = this.lang.lead.find(([p]) => this.starts(lead2, p));
    if (!hit) return false;
    this.push(null, lead2);
    this.push(hit[1], this.lineEnd(lead2));
    return true;
  }
  varEnd(i) {
    if (this.at(i + 1) !== "{") return this.find(i + 1, this.c.length, (j) => !wordy(this.at(j))) ?? this.c.length;
    const le = this.lineEnd(i);
    const brace = this.find(i, le, (j) => this.at(j) === "}");
    return brace === void 0 ? le : brace + 1;
  }
  tag() {
    const name = this.at(this.i + 1) === "/" ? this.i + 2 : this.i + 1;
    if (!/^[A-Za-z]$/.test(this.at(name))) return false;
    this.push(null, name);
    this.push("keyword", this.find(name, this.c.length, (j) => !(wordy(this.at(j)) || this.at(j) === "-" || this.at(j) === ":")) ?? this.c.length);
    return true;
  }
  string(quote) {
    let j = this.i + 1;
    while (j < this.c.length) {
      const ch = this.at(j);
      if (ch === "\\") {
        j += 2;
        continue;
      }
      if (ch === quote) {
        j += 1;
        break;
      }
      if (ch === "\n" && !this.lang.multi.includes(quote)) break;
      j += 1;
    }
    this.push("string", j);
  }
  word() {
    const { lang, i } = this;
    const n = this.c.length;
    const end = this.find(i, n, (j) => !wordy(this.at(j))) ?? n;
    const w2 = this.c.slice(i, end).join("");
    const key4 = lang.nocase ? w2.toLowerCase() : w2;
    const next = this.at(end);
    const called = next === "(" || next === "!" && "([{".includes(this.at(end + 1));
    let role2 = null;
    if (lang.words.includes(key4)) role2 = "keyword";
    else if (lang.caps && /^[A-Z]/.test(w2) || lang.calls && called) role2 = "type";
    this.push(role2, end);
  }
};
function codeLines(lang, text5) {
  const l = codeLang(lang);
  const runs = l ? new Scan(l, text5).runs() : [[null, text5]];
  const lines4 = [[]];
  for (const [role2, t] of runs) {
    t.split("\n").forEach((piece, i) => {
      if (i > 0) lines4.push([]);
      if (piece) lines4[lines4.length - 1]?.push([role2, piece]);
    });
  }
  return lines4;
}

// react/src/icon.ts
import { lineIcon } from "./core.js";
function svgIcon(name, cls = "") {
  const parts2 = lineIcon(name);
  if (!parts2) return null;
  return h("svg", cls ? `${cls} b-ic` : "b-ic", { viewBox: "0 0 16 16", "aria-hidden": "true" }, ...parts2.map(([tag2, at3], i) => h(tag2, "", { key: i, ...at3 })));
}
function iconMark(name, cls = "") {
  if (!name) return null;
  return svgIcon(name, cls) ?? h("i", cls, { "aria-hidden": "true" }, name);
}

// react/src/menu.ts
import { createElement as createElement2, Fragment, useContext, useEffect as useEffect2, useRef as useRef3, useState as useState3 } from "react";
import { actionOf as actionOf2, haptic as haptic2, toneVar as toneVar2, value as value2 } from "./core.js";

// src/menu.ts
var MOVES = {
  ArrowDown: (at3, last) => at3 >= last ? 0 : at3 + 1,
  ArrowUp: (at3, last) => at3 <= 0 ? last : at3 - 1,
  Home: () => 0,
  End: (_, last) => last
};
var popoverId = (screen2, name) => `m-${screen2}-${name}`.replace(/[^\w-]/g, "-");
function arrows(box4) {
  return (e) => {
    const move2 = MOVES[e.key];
    const all = Array.from(box4.querySelectorAll("[role=menuitem], [role=menuitemradio]")).filter((x) => !x.matches(":disabled"));
    if (!move2 || !all.length) return;
    e.preventDefault();
    all[move2(all.findIndex((x) => x === document.activeElement), all.length - 1)]?.focus();
  };
}
function wired(button4, popover) {
  const items = () => Array.from(popover.querySelectorAll("[role=menuitem], [role=menuitemradio]")).filter((e) => !e.matches(":disabled"));
  const toggled3 = () => {
    const open2 = popover.matches(":popover-open");
    button4.setAttribute("aria-expanded", String(open2));
    if (open2) items()[0]?.focus();
  };
  const opens2 = (e) => {
    if (e.key !== "ArrowDown" || popover.matches(":popover-open")) return;
    e.preventDefault();
    popover.showPopover();
  };
  const moves3 = arrows(popover);
  const keys4 = (e) => {
    if (e.key === "Escape" && popover.matches(":popover-open")) {
      e.preventDefault();
      e.stopPropagation();
      popover.hidePopover();
      button4.focus();
      return;
    }
    moves3(e);
  };
  const picks = (e) => {
    if (!(e.target instanceof Element) || !e.target.closest("[role=menuitem], [role=menuitemradio]")) return;
    popover.hidePopover();
    button4.focus();
  };
  popover.addEventListener("toggle", toggled3);
  popover.addEventListener("keydown", keys4);
  popover.addEventListener("click", picks, true);
  button4.addEventListener("keydown", opens2);
  return () => {
    popover.removeEventListener("toggle", toggled3);
    popover.removeEventListener("keydown", keys4);
    popover.removeEventListener("click", picks, true);
    button4.removeEventListener("keydown", opens2);
  };
}
function peek(button4, pop2) {
  let hovered = false;
  const open2 = () => pop2.matches(":popover-open");
  const enter = (e) => {
    if (e.pointerType !== "mouse" || open2()) return;
    hovered = true;
    pop2.showPopover({ source: button4 });
  };
  const leave2 = (e) => {
    const to2 = e.relatedTarget;
    if (e.pointerType !== "mouse" || !hovered || to2 instanceof Node && (button4.contains(to2) || pop2.contains(to2))) return;
    pop2.hidePopover();
  };
  const pin2 = (e) => {
    if (!hovered || !open2()) return;
    hovered = false;
    e.preventDefault();
  };
  const toggled3 = () => {
    if (!open2()) hovered = false;
    button4.setAttribute("aria-expanded", String(open2()));
  };
  button4.addEventListener("pointerenter", enter);
  button4.addEventListener("pointerleave", leave2);
  button4.addEventListener("click", pin2);
  pop2.addEventListener("pointerleave", leave2);
  pop2.addEventListener("toggle", toggled3);
  return () => {
    button4.removeEventListener("pointerenter", enter);
    button4.removeEventListener("pointerleave", leave2);
    button4.removeEventListener("click", pin2);
    pop2.removeEventListener("pointerleave", leave2);
    pop2.removeEventListener("toggle", toggled3);
  };
}

// react/src/menu.ts
function entries(acts3, cx, block, first3 = false) {
  const rule = acts3.findIndex((a) => a.tone === "bad");
  const entry3 = (a, i) => {
    const k = actionOf2(a);
    const go3 = () => a.tap ? (haptic2(a.haptic), cx.tap(a.tap)) : void cx.act({ action: a.action ?? "", block, values: a.values, confirm: a.confirm, haptic: a.haptic, form: a.form });
    const x = btn(a.label, a.tone === "bad" ? "mni bad" : "mni", urlOf(a.tap), sends2(a.tap, a.action), { key: i, role: "menuitem", "data-act": k || void 0, onClick: urlOf(a.tap) ? void 0 : go3 }, k !== void 0 && cx.v.acts.has(k), void 0, void 0, { kbd: a.kbd, pressed: a.pressed });
    return i === rule && (i > 0 || first3) ? [h("span", "mnr", { key: "rule", role: "separator" }), x] : [x];
  };
  return acts3.flatMap(entry3);
}
function Menu({ name, label: label6, acts: acts3, cls, on }) {
  const cx = useContext(Cx);
  const button4 = useRef3(null);
  const pop2 = useRef3(null);
  const [opened3, open2] = useState3(false);
  useEffect2(() => button4.current && pop2.current ? wired(button4.current, pop2.current) : void 0, []);
  useEffect2(() => {
    const p = pop2.current;
    if (!p || !on.first) return;
    const first3 = () => open2(true);
    p.addEventListener("beforetoggle", first3);
    return () => p.removeEventListener("beforetoggle", first3);
  }, [on.first]);
  const id = popoverId(cx.screen, on.block ? `${on.block}-${name}` : name);
  const body6 = on.kids ?? btnKids(label6, "as-button-label", on.hint, on);
  const trigger = {
    ...on.attrs,
    type: "button",
    ref: button4,
    disabled: on.disabled || void 0,
    popoverTarget: id,
    "aria-haspopup": "menu",
    "aria-expanded": on.title || on.expanded ? "false" : void 0,
    "aria-label": on.said ?? on.attrs?.["aria-label"],
    ...btnAria(on.hint, on.pressed, on.kbd),
    title: on.title,
    "data-menu": name
  };
  const firstItem = on.first && opened3 ? btn(on.first.label, "mni mnf", void 0, void 0, { key: "first", role: "menuitem", onClick: on.first.go }) : null;
  return createElement2(
    Fragment,
    null,
    h("button", `${cls} mnb`.trim(), trigger, ...body6),
    h("span", on.bare ? "mnu" : "mnu as-surface", { id, ref: pop2, popover: "auto", role: "menu", "aria-label": on.said ?? label6 }, firstItem, ...entries(acts3, cx, on.block, !!on.first))
  );
}
var menu = (name, label6, acts3, cls, on = {}) => acts3.length || on.first ? createElement2(Menu, { key: name, name, label: label6, acts: acts3, cls, on }) : null;
var opened = /* @__PURE__ */ new WeakSet();
function options(name, said9, all, now2, pick2, closed, beside3) {
  const wire3 = (e) => {
    const button4 = (beside3 ? e?.previousElementSibling : e?.parentElement) ?? null;
    if (!e || !(button4 instanceof HTMLElement) || opened.has(e)) return;
    opened.add(e);
    const stop3 = wired(button4, e);
    const focus = () => (e.querySelector("[aria-checked=true]") ?? e.querySelector(".mni"))?.focus();
    e.addEventListener("toggle", () => {
      if (e.matches(":popover-open")) return focus();
      if (e.contains(document.activeElement)) button4.focus();
      stop3();
      closed();
    });
    e.showPopover();
    focus();
  };
  const items = all.map((o) => h("button", "mni", { key: o.value, type: "button", role: "menuitemradio", "data-value": o.value, "aria-checked": String(o.value === now2), onClick: () => pick2(o.value) }, h("span", "", null, o.label)));
  return h("span", "mnu as-surface", { key: "pick", id: popoverId("t", name), ref: wire3, popover: "auto", role: "menu", "aria-label": said9 }, ...items);
}
var opener = (e) => {
  const pop2 = e?.nextElementSibling;
  if (!e || !(pop2 instanceof HTMLElement)) return;
  e.popoverTargetElement = pop2;
  return peek(e, pop2);
};
function peeked(cls, l, mark5, attrs = {}) {
  const p = l.popover;
  if (!p) return null;
  const items = p.items.map((i, n) => {
    const tv = toneVar2(i.tone);
    return h("span", `pvi ${i.tone ?? ""}`.trim(), { key: n, style: tv ? { "--tc": tv } : void 0 }, ...mark5(i));
  });
  return createElement2(
    Fragment,
    null,
    h("button", `${cls} pvo`, { onClick: (e) => e.stopPropagation(), ...attrs, type: "button", ref: opener, "aria-haspopup": "dialog", "aria-expanded": "false" }, ...mark5(l)),
    h("span", "pov as-surface", { popover: "auto", role: "dialog", "aria-label": p.title || value2(l.text) }, p.title ? h("b", "pvt", null, p.title) : null, ...items)
  );
}
var asDrawer = (on, id) => on ? { id, popover: "auto" } : {};
var drawerShown = (d3) => d3.matches(":popover-open");
var drawerOpener = (cls, id, name, ...kids4) => h("button", cls, { type: "button", popoverTarget: id, "aria-label": name ?? void 0, "aria-haspopup": "dialog" }, ...kids4);

// src/core/stack.ts
function stack(f) {
  const all = f.avatars ?? [];
  const limit = Math.max(2, f.limit ?? 3);
  const total3 = Math.max(all.length, f.count ?? 0);
  if (total3 <= limit) return { faces: all, more: null };
  const faces2 = all.slice(0, limit - 1);
  return { faces: faces2, more: total3 - faces2.length };
}
function said(f, th3 = false) {
  const word11 = (k) => words[k]?.[th3 ? 1 : 0] ?? "";
  const { faces: faces2, more } = stack(f);
  const names3 = faces2.map((p) => p.name);
  if (more != null) return names3.join(", ") + word11("more").replace("{n}", String(more));
  const last = names3.pop() ?? "";
  return names3.length ? names3.join(", ") + word11("and") + last : last;
}
function unread(r, th3 = false) {
  const n = r.badge == null ? "" : value(r.badge.text);
  return n ? (words["unread"]?.[th3 ? 1 : 0] ?? "{n}").replace("{n}", n) : "";
}
var played = /* @__PURE__ */ new Set();
function arrival(key4, on) {
  if (!on) {
    played.delete(key4);
    return null;
  }
  const first3 = !played.has(key4);
  played.add(key4);
  return first3 ? "playing" : "done";
}
function arriving(key4, on) {
  if (!on) return null;
  return played.has(key4) ? "done" : "playing";
}
function drawn2(f) {
  if (!f?.avatars?.length) return 0;
  const { faces: faces2, more } = stack(f);
  return faces2.length + (more == null ? 0 : 1);
}

// react/src/draw.ts
var urlOf = (t) => t?.url != null && linkable2(t.url) ? t.url : void 0;
var sends2 = (t, action) => {
  const a = t ? t.url != null || t.open != null || t.sheet != null ? null : t.action : action;
  return typeof a === "string" && a ? a : void 0;
};
var out = (url2) => ({ href: url2, target: "_blank", rel: "noopener" });
var press = (go3) => ({ role: "button", tabIndex: 0, onClick: go3, onKeyDown: (e) => e.key === "Enter" && go3() });
function kbds(keys4, hidden4, proseLabel) {
  const attrs = hidden4 ? { "aria-hidden": "true" } : { "aria-label": proseLabel || kbdAriaLabel(keys4) };
  return h("span", "b-kbds", attrs, ...keys4.map((k, i) => h("kbd", "b-kbd", { key: i }, kbdKey(k))));
}
function affixMeta(affix, side2, id, hidden4 = false) {
  const parts2 = affixParts(affix);
  if (!parts2) return { node: null };
  if (parts2.text) {
    return { node: h("span", `fda fda-${side2}`, { id, hidden: hidden4 || void 0 }, parts2.text), describedBy: id };
  }
  if (parts2.icon) {
    const svg2 = svgIcon(parts2.icon);
    return svg2 ? { node: h("span", `fda fda-${side2}`, { "aria-hidden": "true", hidden: hidden4 || void 0 }, svg2) } : { node: null };
  }
  if (parts2.kbd) {
    return {
      node: h("span", `fda fda-${side2}`, { "aria-hidden": "true", hidden: hidden4 || void 0 }, kbds(parts2.kbd, true)),
      keyShortcuts: kbdAriaShortcuts(parts2.kbd)
    };
  }
  return { node: null };
}
function btnAria(hint3, pressed5, kbd) {
  return {
    "aria-description": hint3 || void 0,
    "aria-pressed": pressed5 != null ? String(pressed5) : void 0,
    "aria-keyshortcuts": kbd?.length ? kbdAriaShortcuts(kbd) : void 0
  };
}
function btnKids(label6, part3, hint3, opt) {
  const k = opt?.kbd;
  return [
    opt?.icon ? svgIcon(opt.icon, "b-ic-btn") : null,
    h("span", part3, null, String(label6 ?? "")),
    k?.length ? kbds(k, true) : null,
    opt?.tail ?? null,
    hint3 ? h("small", "b-hint", { "aria-hidden": "true" }, hint3) : null
  ];
}
var btn = (label6, cls, url2, action, attrs, off2 = false, part3 = "as-button-label", hint3, opt) => {
  const own5 = {
    "data-action": typeof action === "string" && action ? action : void 0,
    ...btnAria(hint3, opt?.pressed, opt?.kbd),
    ...attrs
  };
  const kids4 = btnKids(label6, part3, hint3, opt);
  return url2 ? h("a", `btn ${cls}`, { ...own5, ...out(url2) }, ...kids4) : h("button", cls, { type: "button", ...own5, disabled: off2 || void 0 }, ...kids4);
};
var act = (a, cls, cx, url2, go3) => {
  const k = actionOf3(a);
  return btn(a.label, cls, url2, sends2(a.tap, a.action), { "data-act": k || void 0, onClick: go3 }, k !== void 0 && cx.v.acts.has(k), void 0, void 0, { kbd: a.kbd, pressed: a.pressed });
};
var rec2 = (v) => typeof v === "object" && v !== null;
function ticked2(v, cx) {
  if (rec2(v) && typeof v["get"] === "string") return h("span", "", { "data-get": v["get"] }, cx.v.values[v["get"]] ?? "");
  return rec2(v) && ("since" in v || "until" in v) ? h("span", "", { "data-tick": JSON.stringify(v) }, value3(v)) : value3(v);
}
function tag(cls, l, cx, attrs = {}) {
  const g = l.glyph || toneGlyph.get(l.tone ?? "");
  const all = ["tag", cls, l.tone ?? "", l.mono ? "mono" : ""].filter(Boolean).join(" ");
  const tv = toneVar3(l.tone);
  return h("span", all, styled(attrs, tv ? { "--tc": tv } : void 0), g ? h("i", "tgg", { key: "g", "aria-hidden": "true" }, g) : null, ticked2(l.text, cx));
}
function badge(cls, l, cx, attrs = {}) {
  const marked4 = (m) => {
    const g = m.glyph || toneGlyph.get(m.tone ?? "");
    return [g ? h("i", "tgg", { key: "g", "aria-hidden": "true" }, g) : null, ticked2(m.text, cx)];
  };
  const all = ["tag", cls, l.tone ?? "", l.mono ? "mono" : ""].filter(Boolean).join(" ");
  const tv = toneVar3(l.tone);
  const own5 = styled(attrs, tv ? { "--tc": tv } : void 0);
  return peeked(all, l, marked4, own5) ?? h("span", all, own5, ...marked4(l));
}
var stop = (e) => e.stopPropagation();
function chip(cls, b, cx) {
  const f = fill(b.color);
  const hued = [cls, hueClass(f)].filter(Boolean).join(" ");
  const tv = toneVar3(b.tone);
  const style = f || tv ? { ...f ? { "--hue": f.hue } : void 0, ...tv ? { "--tc": tv } : void 0 } : void 0;
  const tap = b.tap;
  if (!tap) return badge(hued, b, cx, { style: f ? { "--hue": f.hue } : void 0 });
  const g = b.glyph || toneGlyph.get(b.tone ?? "");
  const kids4 = [g ? h("i", "tgg", { "aria-hidden": "true" }, g) : null, ticked2(b.text, cx)];
  const all = ["tag", hued, b.tone ?? "", b.mono ? "mono" : "", "tgp"].filter(Boolean).join(" ");
  const url2 = urlOf(tap);
  if (url2) return h("a", all, { ...out(url2), style, onClick: stop }, ...kids4);
  const go3 = (e) => (e.stopPropagation(), cx.tap(tap));
  return h("button", all, { type: "button", "data-action": sends2(tap), style, onClick: go3 }, ...kids4);
}
var chips = (tag2, wrap, cls, items, cx) => items?.length ? h(tag2, wrap, null, ...items.map((b) => chip(cls, b, cx))) : null;
function useArrival(at3, on) {
  useEffect3(() => {
    arrival(at3, on);
  }, [at3, on]);
  return arriving(at3, on) ?? void 0;
}
function useMood(mood, attrs) {
  const node3 = useRef4(null);
  const last = useRef4({ mood, was: null });
  if (last.current.mood !== mood) {
    const f = node3.current;
    const pose2 = f?.isConnected ? getComputedStyle(f).transform || "none" : "none";
    last.current = { mood, was: last.current.mood == null ? null : pose2 };
  }
  const was = last.current.was;
  if (mood == null) return attrs;
  const moved6 = { ...attrs, ref: node3, key: mood, "data-mood": mood, "data-chg": was == null ? void 0 : "" };
  return styled(moved6, was == null ? void 0 : { "--was": was });
}
function Face({ p, at: at3 }) {
  return h("span", "b-avatar", useMood(p.mood, { "aria-hidden": "true", style: { "--who": `var(--cat-${hue(p.name)})` }, "data-arriving": useArrival(at3, !!p.arriving) }), p.image != null && linkable2(p.image) ? h("img", "", { src: p.image, alt: "" }) : initial(p.name));
}
var avatars = (f, key4, th3, cls = "") => {
  const { faces: faces2, more } = stack(f);
  return h("span", `b-stack${cls}`, { role: "img", "aria-label": said(f, th3) }, ...faces2.map((p) => createElement3(Face, { key: p.name, p, at: `${key4}:${p.name}` })), more == null ? null : h("span", "b-avatar more", { "aria-hidden": "true" }, `+${more}`));
};
function iconTileView(icon3, tone3, bare, extra = "") {
  const tc = tileTone(tone3);
  const cls = `itile${bare ? " bare" : ""}${tc ? ` ${tc}` : ""}${extra}`;
  const svg2 = svgIcon(icon3, "it-svg");
  const inner = svg2 ?? (imageUrl(icon3) ? h("img", "it-img", { src: icon3, alt: "" }) : h("span", "it-gl", null, iconFallback(icon3)));
  return h("span", cls, { "aria-hidden": "true" }, inner);
}
function figureTileView(f, extra = "") {
  const spec = figureTile(f);
  return spec ? iconTileView(spec.icon, spec.tone, spec.bare, extra) : null;
}
var figure = (f, cls) => {
  const sw = swatchOf(f);
  if (sw) return h("span", cls ? `rsw ${cls}` : "rsw", { role: "img", "aria-label": sw.said, title: sw.said, style: { "--sw": sw.fill } });
  const av = f.avatar?.trim();
  if (av) {
    if (imageUrl(av)) return h("img", cls ? `rfv ${cls}` : "rfv", { src: av, alt: "", "aria-hidden": "true" });
    return h("span", cls ? `rfv ini ${cls}` : "rfv ini", { "aria-hidden": "true" }, Array.from(av).slice(0, 2).join("").toUpperCase());
  }
  const tile = figureTileView(f, cls ? ` ${cls}` : "");
  if (tile) return tile;
  const s = String(f.state);
  const { glyph: glyph3, word: word11, tone: tone3 } = figured(s);
  return h("span", cls ? `rsg ${s} ${cls}` : `rsg ${s}`, { role: "img", "aria-label": word11, title: word11 }, h("i", `gl ${tone3}`, null, glyph3));
};
function inline(s, stages) {
  const [stage2, ...rest] = stages;
  if (!stage2) return s ? [s] : [];
  const next = (t) => inline(t, rest);
  const got = [];
  let at3 = 0;
  for (const m of s.matchAll(stage2[0])) {
    got.push(...next(s.slice(at3, m.index)), stage2[1](m, next));
    at3 = (m.index ?? 0) + m[0].length;
  }
  return [...got, ...next(s.slice(at3))];
}
function CodeCopy({ text: text5, th: th3 }) {
  const [said9, say2] = useState4(false);
  const timer = useRef4(void 0);
  useEffect3(() => () => clearTimeout(timer.current), []);
  const copy = (e) => {
    e.stopPropagation();
    void navigator.clipboard?.writeText(text5).then(() => {
      say2(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => say2(false), 1500);
    });
  };
  return h("button", "cpy", { type: "button", onClick: copy }, h("span", "ctl-pill as-button-label", null, words[said9 ? "copied" : "copy"]?.[th3 ? 1 : 0] ?? ""));
}
function md(s, refs, th3 = false) {
  const link3 = new RegExp(String.raw`\[([^\]]+)\]\((https?:[^)\s]+)\)|(https?:\/\/[^\s<]*[^\s<.,;:!?)])|\b(${refs ? "t\\d+" : "(?!)"})\b`, "g");
  const stages = [
    [/`([^`]+)`/g, (m, n) => h("code", "", null, ...n(m[1] ?? ""))],
    [/\*\*([^*]+)\*\*/g, (m, n) => h("b", "", null, ...n(m[1] ?? ""))],
    [/~~([^~]+)~~/g, (m, n) => h("s", "", null, ...n(m[1] ?? ""))],
    [link3, (m, n) => m[4] ? h("a", "", { href: "#", "data-thread": m[4] }, m[4]) : h("a", "", out(m[2] ?? m[3] ?? ""), ...n(m[1] ?? m[3] ?? ""))],
    [/\n/g, () => h("br", "", null)]
  ];
  const cb = (part3) => {
    const [lang, body6] = splitFence(part3);
    const head7 = h("div", "pcode-h", null, lang ? h("span", "pcode-l", null, lang) : null, createElement3(CodeCopy, { text: body6, th: th3 }));
    const runs = coloured(lang, body6);
    const drawn5 = runs ? runs.flatMap((r, i) => i ? ["\n", ...drawRuns(r)] : drawRuns(r)) : [body6];
    return h("div", "pcode", null, head7, h("pre", "", null, h("code", [lang ? `lang-${lang}` : "", runs ? "sx" : ""].filter(Boolean).join(" "), null, ...drawn5)));
  };
  return String(s ?? "").split("```").flatMap((part3, i) => i % 2 ? [cb(part3)] : inline(i > 0 && part3.startsWith("\n") ? part3.slice(1) : part3, stages));
}
var SourceIndexContext = createContext2(/* @__PURE__ */ new Map());
var drawRuns = (runs) => runs.map(([r, t]) => r ? h("span", roleClass(r), null, t) : t);
var coloured = (lang, text5) => codeLang(lang) ? codeLines(lang, text5) : void 0;
function lineNo(n, g) {
  const tap = g.tap;
  if (!tap) return h("span", "cno", { "aria-hidden": "true" }, String(n));
  const go3 = (e) => (e.stopPropagation(), tap(n));
  return h("button", "cno", { type: "button", "aria-label": `Line ${n}`, onClick: go3 }, String(n));
}
function renderCode(text5, lang, hl, startLine, wrapCode, runs, g, digits = 0) {
  const sx = runs ? [lang, "sx"].filter(Boolean).join(" ") : lang;
  if (!hl.size && !g) {
    if (!runs) return wrapCode ? h("code", lang, null, text5) : text5;
    const shown9 = runs.slice(0, text5.split("\n").length);
    return h("code", sx, null, ...shown9.flatMap((r, i) => i ? ["\n", ...drawRuns(r)] : drawRuns(r)));
  }
  const cls = sx ? `${sx} clns` : "clns";
  const rows5 = text5.split("\n").map((line5, i) => {
    const at3 = startLine + i;
    const lit3 = hl.has(at3) || g?.mark != null && g.mark === g.first + at3 - 1;
    const r = runs?.[i];
    const body6 = r ? drawRuns(r) : [line5];
    const c = lit3 ? "cln hl" : "cln";
    return g ? h("span", c, { key: at3 }, lineNo(g.first + at3 - 1, g), h("span", "ctx", null, ...body6)) : h("span", c, { key: at3 }, ...body6);
  });
  return h("code", cls, g ? { style: { "--gw": String(digits) } } : null, ...rows5);
}
function measurePreWidths(box4, wrapped) {
  let avail = 0;
  let need = 0;
  for (const p of box4.querySelectorAll("pre")) {
    if (p.clientWidth > avail) avail = p.clientWidth;
    if (!wrapped && p.scrollWidth > need) need = p.scrollWidth;
  }
  return [avail, need];
}
function useCodeOverflow(text5, fold5, streaming) {
  const boxRef = useRef4(null);
  const unwrappedWidth = useRef4(0);
  const [wrapped, setWrapped] = useState4(false);
  const [over2, setOver] = useState4(false);
  const wrappedRef = useRef4(wrapped);
  wrappedRef.current = wrapped;
  useEffect3(() => {
    const box4 = boxRef.current;
    if (!box4) return;
    const measure = () => {
      const [avail, need] = measurePreWidths(box4, wrappedRef.current);
      if (avail <= 0) return;
      if (!wrappedRef.current) unwrappedWidth.current = need;
      const next = unwrappedWidth.current > avail + 1;
      setOver(next);
      if (!next && wrappedRef.current) setWrapped(false);
    };
    const onToggle = () => queueMicrotask(measure);
    box4.addEventListener("toggle", onToggle, true);
    const obs = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    obs?.observe(box4);
    const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame(measure) : 0;
    queueMicrotask(measure);
    return () => {
      box4.removeEventListener("toggle", onToggle, true);
      obs?.disconnect();
      if (raf && typeof cancelAnimationFrame === "function") cancelAnimationFrame(raf);
    };
  }, [text5, fold5, streaming]);
  return { boxRef, wrapped, over: over2, toggleWrap: () => setWrapped((w2) => !w2) };
}
function wrapButton(wrapped, toggle3) {
  return h(
    "button",
    "wrp",
    {
      key: "wrp",
      type: "button",
      "aria-label": "Wrap lines",
      "aria-pressed": String(wrapped),
      onClick: (e) => {
        e.stopPropagation();
        toggle3();
      }
    },
    h("span", "ctl-pill", null, wrapped ? "\u2713 Wrap" : "Wrap")
  );
}
function CodeBox({ text: text5, lang, label: label6, boxClass, headClass, labelClass, preClass, fold: fold5, highlight, streaming, gutter, th: th3 }) {
  const cx = useContext2(Cx);
  const { boxRef, wrapped, over: over2, toggleWrap } = useCodeOverflow(text5, fold5, streaming);
  const hl = highlightSet(highlight);
  const lines4 = text5.split("\n");
  const n = boxClass === "pcode" ? codeFold(fold5, lines4.length, !!streaming) : null;
  const langCls = lang ? `lang-${lang}` : "";
  const wrapCode = boxClass === "pcode";
  const runs = coloured(lang, text5);
  const first3 = gutter?.first ?? 1;
  const action = gutter?.line;
  const g = gutter && { first: first3, mark: gutter.mark, tap: action ? (line5) => void cx.act({ action, block: gutter.block ?? void 0, values: { line: line5 } }) : void 0 };
  const digits = String(first3 + lines4.length - 1).length;
  const mark5 = gutter?.mark;
  useEffect3(() => {
    if (mark5 != null) boxRef.current?.querySelector(".cln.hl")?.scrollIntoView?.({ block: "nearest", inline: "start" });
  }, [mark5, boxRef]);
  const pre = (chunk, startLine, key4) => h("pre", preClass ?? "", { key: key4 }, renderCode(chunk, langCls, hl, startLine, wrapCode, runs?.slice(startLine - 1), g, digits));
  const shownLabel = label6 ?? lang ?? null;
  const head7 = h(
    "div",
    headClass,
    { key: "h" },
    shownLabel ? h("span", labelClass, { key: "l" }, shownLabel) : null,
    over2 ? wrapButton(wrapped, toggleWrap) : null,
    createElement3(CodeCopy, { key: "c", text: text5, th: th3 })
  );
  const cls = [boxClass, n != null ? "pfolded" : "", wrapped ? "is-wrapped" : "", g ? "lined" : ""].filter(Boolean).join(" ");
  const box4 = { ref: boxRef, ...fold5 != null && fold5 > 0 ? { "data-fold": "" } : null };
  if (n == null) return h("div", cls, box4, head7, pre(text5, 1, "p"));
  const more = h("details", "", { key: "m" }, h("summary", "pfold", null, `Show all ${lines4.length} lines`), pre(lines4.slice(n).join("\n"), n + 1, "t"));
  return h("div", cls, box4, head7, pre(lines4.slice(0, n).join("\n"), 1, "p"), more);
}
var emptyGo = (x, blockId, cx) => () => x.tap ? (haptic3(x.haptic), cx.tap(x.tap)) : void cx.act({ action: x.action ?? "", block: blockId ?? void 0, values: x.values ?? {}, confirm: x.confirm, haptic: x.haptic, form: x.form });
function emptyView(e, cx, blockId) {
  if (typeof e === "string") return h("p", "empty", null, e);
  const ic = e.icon?.trim();
  const a = e.action;
  let style = "primary";
  if (a?.style === "plain") style = "";
  else if (a?.style === "destructive") style = "destructive";
  const url2 = a ? urlOf(a.tap) : void 0;
  return h(
    "div",
    "empty empty-rich",
    null,
    ic ? iconTileView(ic, e.tone ?? null, false, " em-it") : null,
    e.title ? h("p", "empty-t", null, e.title) : null,
    e.detail ? h("p", "empty-d", null, e.detail) : null,
    a ? h("div", "empty-a", null, act(a, style, cx, url2, url2 ? void 0 : emptyGo(a, blockId, cx))) : null
  );
}

// react/src/kinds/alert.ts
import { useContext as useContext3, useState as useState5 } from "react";
import { alertDismiss, alertDismissible, alertMark, word as word2 } from "./core.js";
function alert({ b, hooks: hooks4 }) {
  const cx = useContext3(Cx);
  const [gone2, hide] = useState5(false);
  const lang = cx.locale.lang;
  const acts3 = (b.actions ?? []).map((a, i) => {
    const tap = a.tap;
    const go3 = tap ? () => cx.tap(tap) : () => void cx.act({ action: a.action ?? "", block: b.id, values: a.values ?? {}, confirm: a.confirm, haptic: a.haptic, form: a.form });
    const url2 = urlOf(tap);
    return act(a, i === 0 ? "primary" : "", cx, url2, url2 ? void 0 : go3);
  });
  const send5 = alertDismiss(b);
  const dismiss3 = () => send5 ? void cx.act({ action: send5, block: b.id, values: { id: b.id ?? null } }).then((ok) => ok && hide(true)) : hide(true);
  const x = alertDismissible(b) ? h("button", "alx", { type: "button", "aria-label": word2(lang, "dismissNamed", { title: b.title }), "data-action": send5 ?? void 0, onClick: dismiss3 }) : null;
  const body6 = b.body ? h("div", "alb b-alert__body", null, ...md(b.body, false, lang === "th")) : null;
  const bar6 = acts3.length ? h("div", "bar ala b-alert__actions", null, ...acts3) : null;
  return h(
    "div",
    `al ${b.tone ?? "info"}`,
    { ...hooks4, hidden: gone2 || void 0 },
    h("i", "alg", { "aria-hidden": "true" }, alertMark(b)),
    h("div", "alc", null, h("div", "alt b-alert__title", null, b.title), body6, bar6),
    x
  );
}

// react/src/kinds/boxplot.ts
import { useContext as useContext4, useState as useState6 } from "react";

// src/core/kind/boxplot.ts
var TONES = { ok: "--g", warn: "--a", bad: "--r", info: "--c", accent: "--p", mute: "--mute" };
var close = (v) => Math.abs(v - Math.round(v)) < 1e-6;
var decimals = (v) => [0, 1].find((d3) => close(v * 10 ** d3)) ?? 2;
var colour = (tone3) => TONES[tone3 ?? ""] ? `var(${TONES[tone3 ?? ""]})` : toneVar(tone3, "var(--l)") ?? "var(--l)";
var values = (x) => [x.min, x.q1, x.median, x.q3, x.max, ...x.outliers ?? []];
function places2(p) {
  return p.boxes.reduce((d3, x) => Math.max(d3, ...values(x).map(decimals)), 0);
}
function axis(p) {
  const all = p.boxes.flatMap((x) => [x.min, x.max, ...x.outliers ?? []]);
  if (!all.length) return null;
  const lo = Math.min(...all), hi = Math.max(...all);
  const raw = hi > lo ? (hi - lo) / 4 : 0.25, pow = 10 ** Math.floor(Math.log10(raw));
  const step6 = pow * ([1, 2, 2.5, 5].find((m) => raw / pow <= m) ?? 10);
  let bottom = Math.floor(lo / step6) * step6, top4 = Math.ceil(hi / step6) * step6;
  if (close((top4 - hi) / step6)) top4 += step6;
  if (close((bottom - lo) / step6) && lo > 0) bottom -= step6;
  return [bottom, top4, step6];
}
function says(p, x) {
  const d3 = places2(p), s = (v) => v.toFixed(d3), u = p.unit ? ` ${p.unit}` : "", o = x.outliers ?? [];
  const more = o.length ? `, ${o.length} outlier${o.length > 1 ? "s" : ""}: ${o.map(s).join(", ")}` : "";
  return `${x.name}: median ${s(x.median)}${u}, quartiles ${s(x.q1)} to ${s(x.q3)}, range ${s(x.min)} to ${s(x.max)}${more}`;
}
function readings(p, x) {
  const d3 = places2(p), s = (v) => v.toFixed(d3), u = p.unit ? ` ${p.unit}` : "", o = x.outliers ?? [];
  const items = [["median", s(x.median) + u], ["Q1\u2013Q3", `${s(x.q1)} \u2013 ${s(x.q3)}`], ["min\u2013max", `${s(x.min)} \u2013 ${s(x.max)}`]];
  if (o.length) items.push(["outliers", o.map(s).join(", ")]);
  return items;
}
function ticks([lo, hi, step6]) {
  const out2 = [];
  for (let i = 0; lo + i * step6 <= hi + step6 / 2; i++) out2.push(lo + i * step6);
  return out2;
}
function grid2(p) {
  const d3 = places2(p), s = (v) => v.toFixed(d3);
  return [["", "Min", "Q1", "Median", "Q3", "Max", "Outliers"], ...p.boxes.map((x) => [x.name, ...[x.min, x.q1, x.median, x.q3, x.max].map(s), (x.outliers ?? []).map(s).join(", ") || "\u2014"])];
}

// react/src/kinds/boxplot.ts
var num2 = (x) => String(Math.round(x * 100) / 100 + 0);
var mark = (cls, style) => h("i", cls, style ? { style } : null);
function readout(p, x) {
  if (!x) {
    const key4 = (cls, t) => h("span", "", null, mark(`bxk ${cls}`, null), t);
    return h("div", "chl bxl", null, key4("kr", "min to max"), key4("kb", "Q1 to Q3"), key4("km", "median"), key4("ko", "outlier"));
  }
  return h("div", "chl bxl", null, h("span", "chx", null, mark("chk", { "--k": colour(x.tone) }), x.name), ...readings(p, x).map(([k, v]) => h("span", "", null, k, h("b", "", null, v))));
}
function plot(p, at3, ax, pick2) {
  const [lo, hi, step6] = ax, ts = ticks(ax);
  const n = p.boxes.length, top4 = (v) => `${num2((hi - v) / (hi - lo) * 100)}%`, up = (v) => `${num2((v - lo) / (hi - lo) * 100)}%`;
  const td = decimals(step6), mid = (i) => `${num2((i + 0.5) / n * 100)}%`;
  const ya = h("div", "chy", null, ...ts.map((v) => h("span", "", { style: { top: top4(v) } }, v.toFixed(td))));
  const box4 = (x, i) => h(
    "div",
    "bx",
    { style: { left: mid(i), "--k": colour(x.tone) }, "aria-hidden": "true" },
    mark("w", { top: top4(x.max), bottom: up(x.min) }),
    mark("q", { top: top4(x.q3), bottom: up(x.q1) }),
    mark("m", { top: top4(x.median) }),
    x.max !== x.q3 ? mark("cap", { top: top4(x.max) }) : null,
    x.min !== x.q1 ? mark("cap", { top: top4(x.min) }) : null,
    ...(x.outliers ?? []).map((o) => mark("o", { top: top4(o) }))
  );
  const a = sends2(p.tap);
  const tap = (x, i) => h("button", "chc", { type: "button", style: { left: `${num2(i / n * 100)}%`, width: `${num2(100 / n)}%` }, "aria-label": says(p, x), "aria-pressed": i === at3 ? "true" : void 0, "data-action": a, onClick: () => pick2(i) });
  const pl = h("div", "chp", null, ...ts.map((v, i) => mark(i === 0 ? "bxg base" : "bxg", { top: top4(v) })), at3 >= 0 ? mark("chb bxb", { left: mid(at3) }) : null, ...p.boxes.map(box4), ...p.boxes.map(tap));
  const wide2 = Math.max(1, Math.ceil(n / 12)), phone2 = Math.max(1, Math.ceil(n / 8));
  const cls = (i) => [i % wide2 === 0 ? "w" : "", i % phone2 === 0 ? "p" : "", i === at3 ? "sel" : ""].filter(Boolean).join(" ");
  const xa = h("div", "chx2 bxx", null, ...p.boxes.map((x, i) => h("span", cls(i), { style: { left: mid(i) } }, x.name)));
  return [ya, pl, xa];
}
function table(p) {
  const [head7 = [], ...rows5] = grid2(p);
  const row7 = (t, cells) => h("tr", "", null, ...cells.map((c) => h(t, "", null, c)));
  return h("details", "", null, h("summary", "", null, "Table"), h("div", "tw", null, h("table", "", null, h("tbody", "", null, row7("th", head7), ...rows5.map((r) => row7("td", r))))));
}
function boxplot({ b, hooks: hooks4 }) {
  const cx = useContext4(Cx);
  const [mine, setMine] = useState6({ b, selected: b.selected });
  const selected = mine.b === b ? mine.selected : b.selected;
  const n = b.boxes.length;
  const at3 = b.boxes.findIndex((x) => x.name === selected);
  const pick2 = (i) => {
    const x = b.boxes[i]?.name ?? "";
    setMine({ b, selected: x });
    const a = sends2(b.tap);
    if (a) void cx.act({ action: a, block: b.id, values: { ...b.tap?.values, x } });
  };
  const ax = axis(b);
  const style = { "--n": Math.max(n, 1), "--sw": Math.max(1, Math.ceil(n / 12)), "--sp": Math.max(1, Math.ceil(n / 8)) };
  const body6 = ax ? plot(b, at3, ax, pick2) : [h("div", "chy", null), h("div", "chp", null, h("div", "che", null, b.empty ?? "No data yet")), h("div", "chx2 bxx", null)];
  const g = h("div", "chg", { style }, h("div", "bxa", null, b.axis + (b.unit ? ` (${b.unit})` : "")), ...body6);
  return h("div", "card chart bxp as-surface", hooks4, h("div", "cht", null, b.title), readout(b, b.boxes[at3]), g, table(b));
}

// react/src/kinds/button.ts
import { useContext as useContext5 } from "react";
function button({ b, hooks: hooks4 }) {
  const cx = useContext5(Cx);
  const cls = b.style ?? "";
  const acts3 = b.menu ?? [];
  const main = Boolean(b.action || b.tap);
  const off2 = b.id != null && cx.v.disabled.has(b.id);
  if (acts3.length && !main) {
    return menu("menu", b.label, acts3, cls, {
      block: b.id,
      kbd: b.kbd,
      pressed: b.pressed,
      icon: b.icon,
      tail: svgIcon("chevron-down", "b-ic-end"),
      hint: b.hint,
      attrs: { ...hooks4, "data-id": b.id ?? "" },
      disabled: off2
    });
  }
  const url2 = urlOf(b.tap);
  const go3 = () => b.tap ? cx.tap(b.tap) : void cx.act({ action: b.action ?? "", block: b.id, values: b.values ?? {}, confirm: b.confirm, form: b.form });
  const opt = { kbd: b.kbd, pressed: b.pressed, icon: b.icon };
  if (!acts3.length) {
    const round4 = b.icon_only && svgIcon(b.icon);
    const name = round4 ? { "aria-label": b.label, title: b.label } : {};
    return btn(b.label, round4 ? `${cls} b-round`.trim() : cls, url2, sends2(b.tap, b.action), { ...hooks4, ...name, "data-id": b.id ?? "", onClick: url2 ? void 0 : go3 }, off2, void 0, b.hint, opt);
  }
  const primary = btn(b.label, cls, url2, sends2(b.tap, b.action), { "data-id": b.id ?? "", onClick: url2 ? void 0 : go3 }, off2, void 0, b.hint, opt);
  const chev = svgIcon("chevron-down") ?? h("span", "", null, "\u25BE");
  const trigger = menu("menu", "", acts3, `${cls} b-split__menu`.trim(), {
    block: b.id,
    said: `More ${b.label}`.trim(),
    expanded: true,
    kids: [chev],
    disabled: off2
  });
  return h("div", "b-btng b-split", { ...hooks4, role: "group" }, primary, trigger);
}

// react/src/kinds/card.ts
import { useContext as useContext6, useLayoutEffect as useLayoutEffect2, useRef as useRef5, useState as useState7 } from "react";
import { toneVar as toneVar4, word as word3 } from "./core.js";

// src/turn.ts
function settle(k, back2) {
  const up = k.querySelector(back2 ? ":scope>.b-card__back" : ":scope>.b-card__front");
  const away2 = k.querySelector(back2 ? ":scope>.b-card__front" : ":scope>.b-card__back");
  up?.classList.remove("away");
  up?.querySelector(back2 ? ":scope>.b-card__turnbar>.b-card__turn" : ":scope>.b-card__turn")?.focus({ preventScroll: true });
  if (!away2) return;
  void Promise.allSettled(away2.getAnimations().map((a) => a.finished)).then(() => away2.classList.toggle("away", k.classList.contains("turned") === back2));
}

// react/src/kinds/card.ts
function card({ b, hooks: hooks4 }) {
  const cx = useContext6(Cx);
  const [open2, setOpen] = useState7(false);
  const [turned, setTurned] = useState7(false);
  const sided = useRef5(null);
  const moved6 = useRef5(false);
  useLayoutEffect2(() => {
    if (moved6.current && sided.current) settle(sided.current, turned);
  }, [turned]);
  const tv = toneVar4(b.tone);
  const cls = `card as-surface ${b.tone ?? ""}${tv ? " toned" : ""} k-${b.kind ?? ""}`;
  const attrs = styled({ ...hooks4, "data-id": b.id ?? "" }, tv ? { "--cd-t": tv } : void 0);
  const fold5 = b.fold ?? null;
  const main = fold5?.main ?? null;
  const shut5 = fold5 !== null && !open2;
  const send5 = main && (() => void cx.act({ action: main.action, block: main.block, values: { ...main.values, choice: main.value } }));
  const flip2 = (e) => e.target instanceof Element && e.target.closest("button") || setOpen((o) => !o);
  const mainBtn = main && shut5 ? btn(main.label, "main", void 0, main.action, { onClick: send5 }) : null;
  const line5 = fold5 ? h("div", "fold", { tabIndex: 0, role: "button", "aria-expanded": String(!shut5), onClick: flip2 }, h("span", "fl", null, fold5.line), mainBtn) : null;
  if (shut5) return h("div", cls, attrs, line5);
  const avatars2 = (b.avatars ?? []).filter(Boolean);
  const badges = b.badges ?? [];
  const dtv = toneVar4(b.dot);
  const dot2 = b.dot ? h("i", `b-card__dot ${b.dot}`, { "aria-hidden": "true", style: dtv ? { "--tc": dtv } : void 0 }) : null;
  const avs = avatars2.length ? h("div", "b-card__avatars", null, ...avatars2.map((a) => h("span", "b-card__avatar", null, a))) : null;
  const badge4 = b.badge ? [" ", badge("b-card__badge", b.badge, cx)] : [];
  const meta2 = b.meta ? [" ", h("span", "m", null, ticked2(b.meta, cx))] : [];
  const buttons2 = b.buttons ?? [];
  const headButtons = b.buttons_at === "header" && buttons2.length > 0;
  const joined = Boolean(b.buttons_joined) && buttons2.length >= 2;
  const bar6 = buttons2.length ? h(
    "div",
    joined ? "bar b-card__actions b-btng" : "bar b-card__actions",
    joined ? { role: "group", "aria-label": b.title || "Actions" } : null,
    ...kids3(buttons2, !joined)
  ) : null;
  const head7 = b.title || b.badge || b.dot || avatars2.length || headButtons ? h("div", "ch", null, dot2, h("b", "b-card__title as-title-label", null, b.title ?? ""), ...badge4, ...meta2, avs, headButtons ? bar6 : null) : null;
  const pills2 = chips("div", "b-card__badges", "b-card__badge", badges, cx);
  const s = !b.subtitle ? null : typeof b.subtitle === "string" ? { text: b.subtitle, tone: null } : b.subtitle;
  const stv = toneVar4(s?.tone);
  const sub = s ? h("p", `m b-card__subtitle ${s.tone ?? ""}`.trimEnd(), stv ? { style: { "--tc": stv } } : null, ticked2(s.text, cx)) : null;
  const headed = Boolean(b.title || b.badge || b.dot || avatars2.length || headButtons || badges.length || b.subtitle);
  const rule = b.divider && headed && b.blocks?.length ? h("hr", "b-card__divider", null) : null;
  const back2 = [line5, head7, pills2, sub, rule, ...kids3(b.blocks), headButtons ? null : bar6];
  if (!b.front || fold5) return h("div", cls, attrs, ...back2);
  const lang = cx.locale.lang;
  const turn = (to2) => () => {
    moved6.current = true;
    setTurned(to2);
  };
  const edit2 = btn(word3(lang, "turnEdit"), "b-card__turn", void 0, void 0, { onClick: turn(true) });
  const done = h("div", "bar b-card__turnbar", null, btn(word3(lang, "turnDone"), "b-card__turn primary", void 0, void 0, { onClick: turn(false) }));
  const front = h("div", "b-card__face b-card__front as-surface", null, ...kids3([b.front]), edit2);
  const sides = cls.replace("as-surface", `b-card--turn${turned ? " turned" : ""}`);
  return h("div", sides, { ...attrs, ref: sided }, front, h("div", "b-card__face b-card__back as-surface away", null, ...back2, done));
}

// react/src/kinds/carousel.ts
import { useContext as useContext7, useLayoutEffect as useLayoutEffect3, useRef as useRef6 } from "react";

// src/core/kind/carousel.ts
var MAX_DOTS = 8;
function carouselIndicator(b) {
  const n = b.blocks.length;
  const want = b.indicators ?? "dots";
  if (n < 2) return "none";
  return want === "dots" && n > MAX_DOTS ? "counter" : want;
}
var slideSaid = (i, n) => `Item ${i + 1} of ${n}`;

// src/pin.ts
var pinClass = { start: " pin-s", end: " pin-e" };
function pin(c, edges) {
  if (!c.pin) return "";
  const edge2 = c.pin === "start" ? edges?.start === c.id && " pin-s-edge" : edges?.end === c.id && " pin-e-edge";
  return `${pinClass[c.pin]}${edge2 || ""}`;
}
function bandPin(run3, edges) {
  const side2 = run3[0]?.pin;
  if (!side2 || !run3.every((c) => c.pin === side2)) return "";
  if (side2 === "start" && run3.some((c) => c.id === edges.start)) return `${pinClass.start} pin-s-edge`;
  if (side2 === "end" && run3.some((c) => c.id === edges.end)) return `${pinClass.end} pin-e-edge`;
  return pinClass[side2];
}
var densityLabel = (d3, lang) => d3 === "default" ? word(lang, "density") : word(lang, "densityAt", { d: word(lang, d3).toLowerCase() });
function colWidthCss(px5, fallbackCh) {
  if (px5 != null) return `${px5}px`;
  return fallbackCh ? `${fallbackCh}ch` : void 0;
}
function slideRows(b, box4, order2, g) {
  const trs = Array.from(box4?.querySelectorAll("tbody>tr") ?? []);
  const [, all] = chunks(order2 ?? [], (i) => b.rows.some((r) => r.id === i && r.group));
  const lifted = order2 ? all.find((c) => c[0] === g) ?? [g] : [];
  let y = trs[0]?.offsetTop ?? 0;
  for (const e of trs) {
    e.style.transform = "";
    e.classList.toggle("lift", lifted.includes(e.dataset["id"] ?? ""));
  }
  for (const e of (order2 ?? []).flatMap((id) => trs.find((t) => t.dataset["id"] === id) ?? [])) {
    e.style.transform = `translateY(${y - e.offsetTop}px)`;
    y += e.offsetHeight;
  }
}
function colIndexOf(tr, target2) {
  let at3 = 0;
  for (const c of Array.from(tr.cells)) {
    if (c === target2) return at3;
    at3 += c.colSpan;
  }
  return -1;
}
function pinState(wrap, t) {
  const off2 = /* @__PURE__ */ new Set();
  const rows5 = t.tHead?.rows;
  const head7 = rows5 && rows5.length ? rows5[rows5.length - 1] : null;
  if (!head7) return { off: off2, startEdge: null, endEdge: null };
  const cells = Array.from(head7.cells);
  const starts = [];
  const ends3 = [];
  let idx = 0;
  for (const c of cells) {
    if (c.classList.contains("pin-s")) starts.push({ idx, w: c.offsetWidth });
    if (c.classList.contains("pin-e")) ends3.push({ idx, w: c.offsetWidth });
    idx += c.colSpan;
  }
  const endsRev = [...ends3].reverse();
  const wide2 = wrap ? wrap.clientWidth : 0;
  const overflows = wide2 > 0 && t.scrollWidth > wide2 + 1;
  if (overflows && starts.length + ends3.length > 0) {
    const budget = wide2 * 0.5;
    let used = 0;
    const kept4 = /* @__PURE__ */ new Set();
    const order2 = [starts[0], endsRev[0], ...starts.slice(1), ...endsRev.slice(1)].filter((x) => x !== void 0);
    for (const item5 of order2) {
      if (used + item5.w <= budget) {
        kept4.add(item5.idx);
        used += item5.w;
      } else {
        off2.add(item5.idx);
      }
    }
  }
  const activeStart = starts.filter((s) => !off2.has(s.idx));
  const activeEnd = ends3.filter((e) => !off2.has(e.idx));
  return {
    off: off2,
    startEdge: activeStart.length ? activeStart[activeStart.length - 1]?.idx ?? null : null,
    endEdge: activeEnd[0]?.idx ?? null
  };
}
function syncRowPins(tr, st) {
  let at3 = 0;
  for (const c of Array.from(tr.cells)) {
    const span3 = c.colSpan;
    const indices = [];
    for (let k = 0; k < span3; k += 1) indices.push(at3 + k);
    at3 += span3;
    const isStart = c.classList.contains("pin-s");
    const isEnd = c.classList.contains("pin-e");
    if (!isStart && !isEnd) continue;
    const released = indices.every((i) => st.off.has(i));
    c.classList.toggle("pin-off", released);
    c.classList.toggle("pin-s-edge", isStart && !released && st.startEdge !== null && indices.includes(st.startEdge));
    c.classList.toggle("pin-e-edge", isEnd && !released && st.endEdge !== null && indices.includes(st.endEdge));
  }
}
function scrollEdges(wrap) {
  wrap.dataset["scroll"] = "live";
  const max = Math.max(0, (wrap.scrollWidth || 0) - (wrap.clientWidth || 0));
  if (max <= 1) {
    delete wrap.dataset["scrollStart"];
    delete wrap.dataset["scrollEnd"];
    return;
  }
  const rtl2 = typeof getComputedStyle === "function" && getComputedStyle(wrap).direction === "rtl";
  const fromStart = rtl2 ? Math.abs(wrap.scrollLeft) : wrap.scrollLeft;
  const fromEnd = max - fromStart;
  if (fromStart > 1) wrap.dataset["scrollStart"] = "true";
  else delete wrap.dataset["scrollStart"];
  if (fromEnd > 1) wrap.dataset["scrollEnd"] = "true";
  else delete wrap.dataset["scrollEnd"];
}
function stick(t) {
  if (!("rows" in t)) return;
  const wrap = t.closest(".tbw");
  const holder3 = wrap instanceof HTMLElement ? wrap : null;
  const st = pinState(holder3, t);
  for (const tr of Array.from(t.rows)) {
    syncRowPins(tr, st);
    const lay = (all, cls) => all.reduce((x, e) => {
      if (e.classList.contains(cls) && !e.classList.contains("pin-off")) e.style.setProperty("--at", `${x}px`);
      return x + e.offsetWidth;
    }, 0);
    lay(Array.from(tr.cells), "pin-s");
    lay(Array.from(tr.cells).reverse(), "pin-e");
  }
  if (holder3) scrollEdges(holder3);
}
function observePins(wrap, t) {
  if (!("rows" in t)) return () => {
  };
  const onScroll = () => scrollEdges(wrap);
  const onResize = () => stick(t);
  stick(t);
  wrap.addEventListener("scroll", onScroll, { passive: true });
  const ro2 = new ResizeObserver(onResize);
  ro2.observe(t);
  ro2.observe(wrap);
  return () => {
    wrap.removeEventListener("scroll", onScroll);
    ro2.disconnect();
  };
}
var colWidthValue = (c, px5) => px5 ?? (c.width ? clampWidth(c.width * 8) : 120);
function applyColWidth(t, colIdx, px5, fallbackCh) {
  const cols2 = t.querySelectorAll("colgroup > col");
  const colEl = cols2[colIdx];
  if (colEl instanceof HTMLElement) colEl.style.width = colWidthCss(px5, fallbackCh) ?? "";
  for (const tr of Array.from(t.rows)) {
    if (tr.classList.contains("tbbd") || tr.classList.contains("tbmo")) continue;
    let at3 = 0;
    for (const c of Array.from(tr.cells)) {
      if (at3 === colIdx && c.colSpan === 1) {
        if (px5 !== null) {
          c.classList.add("w", "rw");
          c.style.setProperty("--w", `${px5}px`);
        } else if (fallbackCh) {
          c.classList.add("w");
          c.classList.remove("rw");
          c.style.setProperty("--w", `${fallbackCh}ch`);
        } else {
          c.classList.remove("w", "rw");
          c.style.removeProperty("--w");
        }
        break;
      }
      at3 += c.colSpan;
    }
  }
  stick(t);
}
function contentWidth(cell4) {
  const cs = getComputedStyle(cell4);
  const pad3 = (Number.parseFloat(cs.paddingLeft) || 0) + (Number.parseFloat(cs.paddingRight) || 0);
  const range3 = document.createRange();
  let inner = 0;
  for (const node3 of Array.from(cell4.childNodes)) {
    if (node3 instanceof HTMLElement && node3.classList.contains("tbrs")) continue;
    if (node3 instanceof HTMLElement) {
      if (node3.scrollWidth > node3.clientWidth + 1) inner += node3.scrollWidth;
      else if (getComputedStyle(node3).display === "block") {
        range3.selectNodeContents(node3);
        inner += range3.getBoundingClientRect().width;
      } else inner += Math.max(node3.scrollWidth, node3.getBoundingClientRect().width);
    } else if (node3.textContent && node3.textContent.trim()) {
      range3.selectNodeContents(node3);
      inner += range3.getBoundingClientRect().width;
    }
  }
  return Math.ceil(inner + pad3 + 8);
}
function measureAutoFit(t, th3) {
  const tr = th3.parentElement;
  if (!(tr instanceof HTMLTableRowElement)) return 120;
  const colIdx = colIndexOf(tr, th3);
  if (colIdx < 0) return 120;
  let best = WIDTH_MIN;
  for (const row7 of Array.from(t.rows)) {
    if (row7.classList.contains("tbbd") || row7.classList.contains("tbmo")) continue;
    let at3 = 0;
    for (const c of Array.from(row7.cells)) {
      if (at3 === colIdx && c.colSpan === 1) {
        best = Math.max(best, contentWidth(c));
        break;
      }
      at3 += c.colSpan;
    }
  }
  return clampWidth(best);
}
function autoFitResize(t, th3, currentPx, onCommit) {
  const fit6 = measureAutoFit(t, th3);
  if (currentPx !== null && Math.abs(currentPx - fit6) <= 2) onCommit(null);
  else onCommit(fit6);
}
function startResize(e, handle, startPx, fallbackCh, onCommit) {
  if (e.button !== 0) return;
  const th3 = handle.closest("th");
  const tr = th3?.parentElement;
  const t = th3?.closest("table");
  if (!(th3 instanceof HTMLTableCellElement) || !(tr instanceof HTMLTableRowElement) || !(t instanceof HTMLTableElement)) return;
  const colIdx = colIndexOf(tr, th3);
  if (colIdx < 0) return;
  e.preventDefault();
  e.stopPropagation();
  const initial6 = startPx ?? Math.round(th3.getBoundingClientRect().width || 120);
  const dir = getComputedStyle(t).direction === "rtl" ? -1 : 1;
  const wrap = t.closest(".tbw");
  const guideH = Math.min(t.offsetHeight, wrap instanceof HTMLElement ? wrap.clientHeight : t.offsetHeight);
  handle.dataset["resizing"] = "true";
  handle.style.setProperty("--guide-h", `${guideH}px`);
  let live3 = initial6;
  let moved6 = false;
  const done = (save2) => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    window.removeEventListener("keydown", onKey);
    delete handle.dataset["resizing"];
    handle.style.removeProperty("--guide-h");
    if (save2 && moved6) onCommit(live3);
    else if (!save2) applyColWidth(t, colIdx, startPx, fallbackCh);
  };
  const onMove = (ev2) => {
    moved6 = true;
    live3 = clampWidth(initial6 + (ev2.clientX - e.clientX) * dir);
    handle.setAttribute("aria-valuenow", String(live3));
    handle.setAttribute("aria-valuetext", `${live3} px`);
    applyColWidth(t, colIdx, live3, fallbackCh);
  };
  const onUp = () => done(true);
  const onCancel = () => done(false);
  const onKey = (ev2) => {
    if (ev2.key === "Escape") {
      ev2.preventDefault();
      done(false);
    }
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  window.addEventListener("keydown", onKey);
}
function keyResize(e, handle, currentPx, onCommit) {
  const th3 = handle.closest("th");
  const t = th3?.closest("table");
  if (!(th3 instanceof HTMLTableCellElement) || !(t instanceof HTMLTableElement)) return;
  const base = currentPx ?? Math.round(th3.getBoundingClientRect().width || 120);
  const rtl2 = getComputedStyle(t).direction === "rtl";
  const step6 = e.shiftKey ? 48 : 16;
  if (e.key === "ArrowRight") {
    e.preventDefault();
    onCommit(clampWidth(base + (rtl2 ? -step6 : step6)));
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    onCommit(clampWidth(base + (rtl2 ? step6 : -step6)));
  } else if (e.key === "Enter") {
    e.preventDefault();
    autoFitResize(t, th3, currentPx, onCommit);
  } else if (e.key === "Home") {
    e.preventDefault();
    onCommit(null);
  }
}
var RESIZE_BOUNDS = { min: String(WIDTH_MIN), max: String(WIDTH_MAX) };

// src/fade.ts
function reducedMotion() {
  return !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}
function isPinning(el4) {
  const raw = el4?.dataset["pinning"];
  if (!el4 || raw == null) return false;
  return Math.abs(el4.scrollTop - Number(raw)) <= FADE_EPS;
}
function isTableCtrl(cell4) {
  return !!cell4 && (cell4.classList.contains("tbg") || cell4.classList.contains("tbc"));
}
function pinnedStartWidth(cells) {
  let width = 0;
  let stuckLead = true;
  for (let i = 0; i < cells.length; i++) {
    const cell4 = cells[i];
    if (!cell4) continue;
    const sticky = cell4.classList.contains("pin-s") && !cell4.classList.contains("pin-off") || stuckLead && (i === 0 || isTableCtrl(cell4) || isTableCtrl(cells[i - 1]));
    if (sticky) width += cell4.offsetWidth;
    else stuckLead = false;
  }
  return width;
}
function pinnedEndWidth(cells) {
  let width = 0;
  for (let i = cells.length - 1; i >= 0; i--) {
    const cell4 = cells[i];
    if (!cell4 || !cell4.classList.contains("pin-e") || cell4.classList.contains("pin-off")) break;
    width += cell4.offsetWidth;
  }
  return width;
}
function tableSeams(table5, host) {
  const row7 = table5.tHead?.rows.item(table5.tHead.rows.length - 1) ?? table5.tBodies.item(0)?.rows.item(0);
  const cells = row7 ? Array.from(row7.cells) : [];
  host.style.setProperty("--tb-pin-s", `${pinnedStartWidth(cells)}px`);
  host.style.setProperty("--tb-pin-e", `${pinnedEndWidth(cells)}px`);
  host.style.setProperty("--tb-head-h", `${table5.tHead?.offsetHeight ?? 0}px`);
  host.style.setProperty("--tb-foot-h", `${table5.tFoot?.offsetHeight ?? 0}px`);
}
function scrollFade(el4, axis4, opts) {
  const target2 = opts?.host ?? el4;
  let live3 = true;
  const update = () => {
    if (!live3 || !el4.isConnected || el4.clientWidth === 0 && el4.clientHeight === 0) return;
    if (axis4 === "x" || axis4 === "xy") {
      const edge2 = fadeEdge(el4.scrollLeft, el4.clientWidth, el4.scrollWidth);
      el4.dataset["fadeX"] = edge2;
      if (target2 !== el4) target2.dataset["fadeX"] = edge2;
    }
    if (axis4 === "y" || axis4 === "xy") {
      const edge2 = fadeEdge(el4.scrollTop, el4.clientHeight, el4.scrollHeight);
      el4.dataset["fadeY"] = edge2;
      if (target2 !== el4) target2.dataset["fadeY"] = edge2;
    }
    if (opts?.table && opts.host) tableSeams(opts.table, opts.host);
  };
  el4.addEventListener("scroll", update, { passive: true });
  const ro2 = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
  ro2?.observe(el4);
  if (opts?.table) ro2?.observe(opts.table);
  const mo = typeof MutationObserver === "function" ? new MutationObserver(update) : null;
  mo?.observe(el4, { childList: true });
  update();
  if (!el4.isConnected) queueMicrotask(update);
  return () => {
    live3 = false;
    el4.removeEventListener("scroll", update);
    ro2?.disconnect();
    mo?.disconnect();
  };
}
function frameFades(frame4, pins) {
  const wrap = frame4?.querySelector(".tbw"), t = wrap?.querySelector("table");
  if (!frame4 || !wrap || !t) return void 0;
  const stopFade = scrollFade(wrap, "xy", { host: frame4, table: t });
  const stopPins = pins ? observePins(wrap, t) : void 0;
  return () => (stopFade(), stopPins?.());
}
function visibleAnchor(scroller3) {
  if (typeof scroller3.getBoundingClientRect !== "function") return null;
  const edge2 = scroller3.getBoundingClientRect().top;
  let fallback = null;
  for (const child of Array.from(scroller3.children)) {
    if (!(child instanceof HTMLElement) || child.hidden || typeof child.getBoundingClientRect !== "function") continue;
    const rect = child.getBoundingClientRect();
    if (rect.height <= 0) continue;
    const rel = rect.top - edge2;
    if (rel >= -1) return { el: child, top: rel };
    if (!fallback && rect.bottom > edge2 + 1) fallback = { el: child, top: rel };
  }
  return fallback;
}
function pinBottom(scroller3, smooth) {
  const target2 = Math.max(0, scroller3.scrollHeight - scroller3.clientHeight);
  if (Math.abs(scroller3.scrollTop - target2) <= 1) {
    delete scroller3.dataset["pinning"];
    return false;
  }
  scroller3.dataset["pinning"] = String(Math.round(target2));
  if (smooth && !reducedMotion() && typeof scroller3.scrollTo === "function") {
    scroller3.scrollTo({ top: target2, behavior: "smooth" });
  } else {
    scroller3.scrollTop = target2;
  }
  return true;
}
function adjustAnchor(scroller3, anchor) {
  if (typeof scroller3.getBoundingClientRect !== "function") return null;
  if (!anchor || !anchor.el.isConnected || typeof anchor.el.getBoundingClientRect !== "function") return visibleAnchor(scroller3);
  const now2 = anchor.el.getBoundingClientRect().top - scroller3.getBoundingClientRect().top;
  const delta = now2 - anchor.top;
  if (Math.abs(delta) >= 1) scroller3.scrollTop += delta;
  return visibleAnchor(scroller3);
}
function followEvents(screenEl, scroller3, handlers) {
  const ro2 = typeof ResizeObserver === "function" ? new ResizeObserver(() => handlers.onGrowth(false)) : null;
  const observeKids = () => {
    if (!ro2) return;
    for (const child of Array.from(scroller3.children)) ro2.observe(child);
  };
  ro2?.observe(scroller3);
  observeKids();
  const mo = typeof MutationObserver === "function" ? new MutationObserver((records) => {
    observeKids();
    handlers.onGrowth(records.some((r) => r.type === "characterData" || r.addedNodes.length > 0));
  }) : null;
  mo?.observe(scroller3, { childList: true, subtree: true, characterData: true });
  scroller3.addEventListener("scroll", handlers.onScroll, { passive: true });
  scroller3.addEventListener("wheel", handlers.cancelJump, { passive: true });
  scroller3.addEventListener("touchstart", handlers.cancelJump, { passive: true });
  scroller3.addEventListener("pointerdown", handlers.cancelJump, { passive: true });
  screenEl.addEventListener("blocks-sent", handlers.jump);
  return () => {
    ro2?.disconnect();
    mo?.disconnect();
    scroller3.removeEventListener("scroll", handlers.onScroll);
    scroller3.removeEventListener("wheel", handlers.cancelJump);
    scroller3.removeEventListener("touchstart", handlers.cancelJump);
    scroller3.removeEventListener("pointerdown", handlers.cancelJump);
    screenEl.removeEventListener("blocks-sent", handlers.jump);
  };
}
function emitFollow(ctx) {
  ctx.scroller.dataset["following"] = ctx.state.following ? "1" : "0";
  const show3 = !ctx.state.following && ctx.scroller.scrollHeight - ctx.scroller.clientHeight > FADE_EPS;
  const unread2 = show3 && ctx.state.unread;
  if (show3 === ctx.lastView.show && unread2 === ctx.lastView.unread) return;
  ctx.lastView = { show: show3, unread: unread2 };
  ctx.onChange(ctx.lastView);
}
function followGrowth(ctx, arrived) {
  const { scroller: scroller3 } = ctx;
  const grew = scroller3.scrollHeight > ctx.lastHeight + 1;
  if (ctx.state.following) {
    if (!pinBottom(scroller3, false)) ctx.jumping = false;
  } else {
    ctx.anchor = adjustAnchor(scroller3, ctx.anchor);
    if (arrived && (grew || scroller3.scrollHeight - scroller3.clientHeight > FADE_EPS)) ctx.state = followStep(ctx.state, "arrive");
  }
  ctx.lastScrollTop = scroller3.scrollTop;
  ctx.lastHeight = scroller3.scrollHeight;
  emitFollow(ctx);
}
function followScroll(ctx) {
  const { scroller: scroller3 } = ctx;
  const gap = bottomGap(scroller3.scrollTop, scroller3.clientHeight, scroller3.scrollHeight);
  if (isPinning(scroller3)) {
    delete scroller3.dataset["pinning"];
    ctx.jumping = false;
    ctx.lastScrollTop = scroller3.scrollTop;
    return emitFollow(ctx);
  }
  if (ctx.jumping) {
    if (gap <= FOLLOW_NEAR) {
      ctx.jumping = false;
      delete scroller3.dataset["pinning"];
      ctx.state = followStep(ctx.state, "jump");
      ctx.lastScrollTop = scroller3.scrollTop;
      emitFollow(ctx);
    }
    return;
  }
  delete scroller3.dataset["pinning"];
  const moved6 = Math.abs(scroller3.scrollTop - ctx.lastScrollTop) > 1;
  if (!moved6 && ctx.state.following && scroller3.scrollHeight > ctx.lastHeight + 1) {
    pinBottom(scroller3, false);
    ctx.lastScrollTop = scroller3.scrollTop;
    ctx.lastHeight = scroller3.scrollHeight;
    return emitFollow(ctx);
  }
  if (moved6 || !ctx.state.following || gap <= FOLLOW_NEAR) ctx.state = followStep(ctx.state, "scroll", gap);
  if (ctx.state.following) ctx.anchor = null;
  else if (!ctx.anchor || moved6) ctx.anchor = visibleAnchor(scroller3);
  ctx.lastScrollTop = scroller3.scrollTop;
  ctx.lastHeight = scroller3.scrollHeight;
  emitFollow(ctx);
}
function scrollFollow(screenEl, scroller3, opts) {
  const opened3 = !!opts.at && !!screenEl.querySelector(".msg.lit");
  const ctx = {
    scroller: scroller3,
    onChange: opts.onChange,
    state: { following: opts.held ? opts.held.following : !opened3, unread: false },
    jumping: false,
    anchor: null,
    lastHeight: scroller3.scrollHeight,
    lastScrollTop: scroller3.scrollTop,
    lastView: { show: false, unread: false }
  };
  const cancelJump = () => {
    if (!ctx.jumping) return;
    ctx.jumping = false;
    delete scroller3.dataset["pinning"];
  };
  const jump = () => {
    ctx.state = followStep(ctx.state, "jump");
    ctx.jumping = !reducedMotion();
    ctx.anchor = null;
    emitFollow(ctx);
    if (!pinBottom(scroller3, true)) ctx.jumping = false;
    ctx.lastScrollTop = scroller3.scrollTop;
  };
  const stop3 = followEvents(screenEl, scroller3, {
    onGrowth: (arrived) => followGrowth(ctx, arrived),
    onScroll: () => followScroll(ctx),
    cancelJump,
    jump
  });
  const held6 = opts.held;
  if (held6 && !held6.following) queueMicrotask(() => (scroller3.scrollTop = held6.top, ctx.lastScrollTop = scroller3.scrollTop, ctx.anchor = visibleAnchor(scroller3)));
  else if (ctx.state.following) pinBottom(scroller3, false);
  else ctx.anchor = visibleAnchor(scroller3);
  ctx.lastScrollTop = scroller3.scrollTop;
  emitFollow(ctx);
  return { jump, stop: stop3 };
}

// src/carousel.ts
var still = () => !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
var rtl = (e) => globalThis.getComputedStyle?.(e).direction === "rtl";
function stride(track3) {
  const [a, b] = Array.from(track3.children).filter((e) => e instanceof HTMLElement);
  if (a && b) return Math.abs(b.offsetLeft - a.offsetLeft) || a.offsetWidth;
  return a?.offsetWidth || track3.clientWidth;
}
function wireCarousel(root) {
  const track3 = root.querySelector(".car-track");
  if (!track3) return () => {
  };
  const n = track3.children.length;
  const [prev, next] = Array.from(root.querySelectorAll(".car-b"));
  const dots3 = Array.from(root.querySelectorAll(".car-ind i"));
  const count = root.querySelector(".car-ind.ct");
  const live3 = root.querySelector(":scope > .b-sr");
  const behavior = still() ? "instant" : "smooth";
  const go3 = (d3) => track3.scrollBy({ left: d3 * stride(track3) * (rtl(track3) ? -1 : 1), behavior });
  const to2 = (end) => track3.scrollTo({ left: end ? (rtl(track3) ? -1 : 1) * track3.scrollWidth : 0, behavior });
  const update = () => {
    if (!track3.clientWidth) return;
    const edge2 = fadeEdge(track3.scrollLeft, track3.clientWidth, track3.scrollWidth);
    const fits2 = track3.scrollWidth - track3.clientWidth <= 2;
    const at3 = edge2 === "start" ? n - 1 : Math.min(n - 1, Math.round(Math.abs(track3.scrollLeft) / (stride(track3) || 1)));
    for (const [b, off2] of [[prev, edge2 === "none" || edge2 === "end"], [next, edge2 === "none" || edge2 === "start"]]) {
      if (!b) continue;
      b.disabled = off2;
      b.hidden = fits2;
    }
    dots3.forEach((d3, i) => d3.classList.toggle("on", i === at3));
    if (count) count.textContent = `${at3 + 1} / ${n}`;
    if (live3) live3.textContent = slideSaid(at3, n);
  };
  if (prev) prev.onclick = () => go3(-1);
  if (next) next.onclick = () => go3(1);
  track3.onkeydown = (e) => {
    const flip2 = rtl(track3) ? -1 : 1;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") go3((e.key === "ArrowRight" ? 1 : -1) * flip2);
    else if (e.key === "Home" || e.key === "End") to2(e.key === "End");
    else return;
    e.preventDefault();
  };
  track3.addEventListener("scroll", update, { passive: true });
  const ro2 = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
  ro2?.observe(track3);
  const stop3 = scrollFade(track3, "x");
  update();
  return () => {
    stop3();
    ro2?.disconnect();
    track3.removeEventListener("scroll", update);
  };
}

// react/src/kinds/carousel.ts
var step2 = (dir) => h("button", "car-b", { type: "button", "data-dir": dir, "aria-label": dir === "prev" ? "Previous item" : "Next item" }, dir === "prev" ? "\u2039" : "\u203A");
function indicator(b) {
  const n = b.blocks.length;
  const ind = carouselIndicator(b);
  if (ind === "counter") return [h("div", "car-ind ct", { key: "ct" }, `1 / ${n}`)];
  if (ind === "none") return [];
  return [h("div", "car-ind", { key: "dots", "aria-hidden": "true" }, ...b.blocks.map((_, i) => h("i", i ? "" : "on", { key: i }))), h("span", "b-sr", { key: "live", "aria-live": "polite" }, slideSaid(0, n))];
}
function carousel({ b, hooks: hooks4 }) {
  const cx = useContext7(Cx);
  const ref3 = useRef6(null);
  const n = b.blocks.length;
  const ind = carouselIndicator(b);
  useLayoutEffect3(() => ref3.current ? wireCarousel(ref3.current) : void 0, [n, ind]);
  const at3 = { ...hooks4, ref: ref3, role: "region", "aria-roledescription": "carousel", "data-width": b.item_width ?? "medium", ...b.peek ? { "data-peek": "" } : null };
  const head7 = b.label || n > 1 ? h("div", "car-h", null, b.label ? h("span", "car-l", null, b.label) : null, ...n > 1 ? [step2("prev"), step2("next")] : []) : null;
  if (!n) return h("section", "car", at3, head7, emptyView(b.empty || "No items", cx, b.id));
  const items = kids3(b.blocks, false).map((k, i) => h("div", "car-item", { key: i }, k));
  return h("section", "car", at3, head7, h("div", "car-track", { tabIndex: 0 }, ...items), ...indicator(b));
}

// react/src/kinds/chart.ts
import { createElement as createElement4, useContext as useContext9, useRef as useRef8, useState as useState9 } from "react";

// src/core/kind/chart.ts
var round = (v) => Math.floor(v + 0.5);
function nice(v) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return p * ([1, 2, 2.5, 5].find((m) => v / p <= m) ?? 10);
}
function decimals2(x) {
  for (let d3 = 0; d3 < 6; d3++) {
    const v = x * Math.pow(10, d3);
    if (Math.abs(v - round(v)) < 1e-6) return d3;
  }
  return 6;
}
function fixed(v, d3) {
  const p = Math.pow(10, d3);
  const n = round(v * p);
  const whole = Math.floor(n / p);
  const out2 = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return d3 > 0 ? `${out2}.${String(n - whole * p).padStart(d3, "0")}` : out2;
}
var isLine = (c, s) => c.chart === "line" || c.chart === "combo" && s.as === "line";
function lineAxis(c) {
  const all = c.series.flatMap((s) => s.values);
  if (!all.length) return [0, 1];
  const lo = Math.min(...all), hi = Math.max(...all);
  const step6 = nice(hi > lo ? (hi - lo) / 2 : Math.max(Math.abs(hi), 1) / 2);
  const low2 = Math.floor(lo / step6) * step6;
  let top4 = Math.max(Math.ceil(hi / step6) * step6, low2 + step6);
  if (Math.round((top4 - low2) / step6) % 2 === 1) top4 += step6;
  return [low2, top4];
}
function axis2(c) {
  if (c.chart === "line") return lineAxis(c);
  let min = 0, max = 0;
  for (let i = 0; i < c.x.length; i++) {
    const at3 = (line5) => c.series.filter((s) => isLine(c, s) === line5).flatMap((s) => s.values[i] === void 0 ? [] : [s.values[i] ?? 0]);
    const bars2 = at3(false), lines4 = at3(true);
    const bMax = c.chart !== "bar" ? bars2.filter((v) => v > 0).reduce((a, v) => a + v, 0) : Math.max(0, ...bars2);
    const bMin = c.chart !== "bar" ? bars2.filter((v) => v < 0).reduce((a, v) => a + v, 0) : Math.min(0, ...bars2);
    max = Math.max(max, bMax, ...lines4);
    min = Math.min(min, bMin, ...lines4);
  }
  if (min >= 0) return [0, nice(max * 1.04)];
  const loRaw = min * 1.04, hiRaw = max * 1.04;
  const step6 = nice((hiRaw - loRaw) / 4);
  let lo = Math.floor(loRaw / step6) * step6;
  let hi = Math.ceil(hiRaw / step6) * step6;
  if (Math.round((hi - lo) / step6) % 2 === 1) {
    if (max > 0) hi += step6;
    else lo -= step6;
  }
  return [lo, hi];
}
function yTicks(lo, hi) {
  const rawMid = (lo + hi) / 2;
  const mid = Math.abs(rawMid) < 1e-12 ? 0 : rawMid;
  const out2 = [[0, lo], [0.5, mid], [1, hi]];
  if (lo < 0 && hi > 0) {
    const z = -lo / (hi - lo);
    if (Math.abs(z - 0.5) > 0.05) {
      out2.push([z, 0]);
      out2.sort((a, b) => a[0] - b[0]);
    }
  }
  return out2;
}
function stepOf(c, s) {
  if (s.step != null && s.step > 0) return s.step;
  if (c.format === "money") return 1e5;
  return c.format === "percent" ? 0.1 : 1;
}
var money = (c) => c.currency ? SIGN[c.currency] ?? `${c.currency} ` : "";
function shown2(c, s, v) {
  const sign2 = v < 0 ? "-" : "", a = Math.abs(v), st = stepOf(c, s);
  const m = money(c);
  if (c.format === "money" && a >= 1e6) return `${sign2}${m}${fixed(a / 1e6, Math.max(1, decimals2(st / 1e6)))}M`;
  if (c.format === "money" && a >= 1e3) return `${sign2}${m}${fixed(a / 1e3, decimals2(st / 1e3))}K`;
  if (c.format === "money") return `${sign2}${m}${fixed(a, decimals2(st))}`;
  return `${sign2}${fixed(a, decimals2(st))}${c.format === "percent" ? "%" : ""}`;
}
var point = (c, g) => {
  const i = c.x.indexOf(g.at);
  const s = c.series.find((x) => x.name === g.series);
  const v = s?.values[i];
  return s && i >= 0 && v !== void 0 ? [s, v] : null;
};
function moved2(c, g, from, by) {
  const p = point(c, g);
  if (!p) return null;
  const st = stepOf(c, p[0]), [lo, hi] = axis2(c), k = 10 ** decimals2(st);
  const n = Math.min(Math.floor(hi / st + 1e-9), Math.max(Math.ceil(lo / st - 1e-9), round(from / st) + by));
  return { series: g.series, at: g.at, y: round(n * st * k) / k };
}
var chart = {
  word: (c, g) => {
    const p = point(c, g);
    return p && c.move != null && p[0].fixed !== true && (c.chart === "line" || c.chart === "bar" || c.chart === "combo") ? "move" : null;
  },
  start: (c, g) => {
    const p = point(c, g);
    return p && chart.word(c, g) ? { series: g.series, at: g.at, y: p[1] } : null;
  },
  candidate: (c, g, r) => {
    const s = chart.start(c, g);
    return s && r.steps !== 0 ? moved2(c, g, s.y, r.steps) : s;
  },
  nudge: (c, g, from, n) => {
    if (!chart.word(c, g) || n.dir === "left" || n.dir === "right") return null;
    const next = moved2(c, g, from.y, (n.dir === "up" ? 1 : -1) * (n.big ? 10 : 1));
    return next && next.y !== from.y ? next : null;
  },
  steps: (c, g) => {
    const s = chart.start(c, g);
    const all = [["Raise", { dir: "up" }], ["Lower", { dir: "down" }]];
    return s ? all.filter(([, n]) => chart.nudge(c, g, s, n) !== null) : [];
  },
  says: (c, g, m) => {
    const p = point(c, g);
    return p ? `${p[0].name}: ${shown2(c, p[0], m.y)}` : String(m.y);
  }
};
var ORDER = ["--l", "--c", "--a", "--p", "--g"];
var EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
var TH = ["\u0E21.\u0E04.", "\u0E01.\u0E1E.", "\u0E21\u0E35.\u0E04.", "\u0E40\u0E21.\u0E22.", "\u0E1E.\u0E04.", "\u0E21\u0E34.\u0E22.", "\u0E01.\u0E04.", "\u0E2A.\u0E04.", "\u0E01.\u0E22.", "\u0E15.\u0E04.", "\u0E1E.\u0E22.", "\u0E18.\u0E04."];
var TONES2 = { ok: "--g", warn: "--a", bad: "--r", info: "--c", accent: "--p", mute: "--mute" };
var th = (c) => c.lang === "th";
function group(v, tenths) {
  const scaled = Math.round(v * (tenths ? 10 : 1));
  const whole = tenths ? Math.trunc(scaled / 10) : scaled;
  const tenth = scaled - whole * 10;
  return whole.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (tenths && tenth > 0 ? `.${tenth}` : "");
}
function value4(v, c) {
  if (v === void 0) return "\u2014";
  const a = Math.abs(v), f = c.format, m = money(c);
  const sign2 = v < 0 ? "-" : "";
  if (f === "percent") return `${sign2}${group(a, true)}%`;
  if (f !== "money") return sign2 + group(a, false);
  if (a >= 1e6) return `${sign2}${m}${group(a / 1e6, true)}M`;
  if (a >= 1e3) return `${sign2}${m}${group(a / 1e3, false)}K`;
  return `${sign2}${m}${group(a, false)}`;
}
function label(c, x, long) {
  const m = /^(\d{4})-(\d{2})$/.exec(x);
  const name = m ? (th(c) ? TH : EN)[Number(m[2]) - 1] : void 0;
  if (!m || name === void 0) return x;
  const y = Number(m[1]) + (c.era === "be" ? 543 : 0);
  return `${name} ${long ? y : String(y % 100).padStart(2, "0")}`;
}
var tint = (tone3, i) => {
  const fb = `var(${ORDER[i % ORDER.length]})`;
  return TONES2[tone3 ?? ""] ? `var(${TONES2[tone3 ?? ""]})` : toneVar(tone3, fb) ?? fb;
};
var at2 = (s, i) => s.values[i];
var isEmpty = (c) => c.x.length === 0 || c.series.every((s) => !s.values.length);
var pickOf = (c) => isEmpty(c) || c.x.indexOf(c.selected ?? "") < 0 ? null : c.x.indexOf(c.selected ?? "");
var readout2 = (c, hover) => isEmpty(c) ? null : hover ?? pickOf(c) ?? Math.max(0, c.x.length - 1);
var toggled = (c, x) => c.selected === x ? null : x;
function slices(c) {
  const s = c.series[0];
  const parts2 = c.x.map((name, i) => ({ name, v: (s && at2(s, i)) ?? 0 }));
  parts2.sort((a, b) => b.v - a.v);
  if (parts2.length <= 5) return parts2;
  const rest = parts2.slice(4);
  return [...parts2.slice(0, 4), { name: `${th(c) ? "\u0E2D\u0E37\u0E48\u0E19\u0E46" : "Other"} (${rest.length})`, v: rest.reduce((a, p) => a + p.v, 0), tone: "mute" }];
}
var H = 180;
var num3 = (x) => String(Math.round(x * 100) / 100 + 0);
var tall = (v, lo, hi) => H - (v - lo) / (hi - lo) * H;
function guides(lo, hi) {
  const hasZero = lo < 0 && hi >= 0;
  const base = hasZero ? tall(0, lo, hi) : H;
  const grid5 = (hasZero ? [0, 0.5, 1] : [0.5, 1]).map((t) => H - t * H).filter((y) => Math.abs(y - base) > 0.01);
  return { grid: grid5, base };
}
function rects(c, lo, hi) {
  const n = c.x.length, gap = n > 16 ? 1.5 : 2.5, out2 = [];
  const bars2 = c.series.map((s, i) => [s, i]).filter(([s]) => !isLine(c, s));
  const rect = (x, width, top4, bottom, s, si) => out2.push({ x, width, y: top4, height: Math.max(0, bottom - top4), tone: s.tone, si });
  const zero = tall(Math.max(0, lo), lo, hi);
  for (let i = 0; i < n; i++) {
    const left = i * 10 + gap;
    if (c.chart === "bar") {
      const each = (10 - 2 * gap) / Math.max(1, bars2.length), thin = bars2.length > 1 ? 0.4 : 0;
      bars2.forEach(([s, si], j) => {
        const v = at2(s, i);
        if (v === void 0) return;
        const atV = tall(Math.min(Math.max(v, lo), hi), lo, hi);
        rect(left + j * each, Math.max(0.2, each - thin), Math.min(atV, zero), Math.max(atV, zero), s, si);
      });
      continue;
    }
    let pos = 0, neg = 0;
    for (const [s, si] of bars2) {
      const v = at2(s, i);
      if (v === void 0) continue;
      if (v > 0) {
        rect(left, 10 - 2 * gap, tall(pos + v, lo, hi), tall(pos, lo, hi) - (pos > 0 ? 2 : 0), s, si);
        pos += v;
      } else if (v < 0) {
        rect(left, 10 - 2 * gap, tall(neg, lo, hi) + (neg < 0 ? 2 : 0), tall(neg + v, lo, hi), s, si);
        neg += v;
      }
    }
  }
  return out2;
}
function trace(c, s, lo, hi) {
  const pts = c.x.flatMap((_, i) => {
    const v = at2(s, i);
    return v === void 0 ? [] : [`${num3(i * 10 + 5)} ${num3(tall(v, lo, hi))}`];
  });
  return `M${pts.join("L")}`;
}

// react/src/kinds/heat.ts
import { useContext as useContext8, useRef as useRef7, useState as useState8 } from "react";
import { toneVar as toneVar5 } from "./core.js";

// src/core/kind/heat.ts
var num4 = (x) => String(Math.round(x * 100) / 100 + 0);
var th2 = (b) => b.lang === "th";
var noData = (b) => th2(b) ? "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25" : "no data";
var peakWord = (b) => th2(b) ? "\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14" : "Peak";
var NONE = {};
var TONES3 = ["ok", "warn", "bad", "accent", "mute"];
function unit2(b) {
  const u = b.scale?.unit ?? "";
  return u === "%" || !u ? u : ` ${u}`;
}
function nice2(raw) {
  const p = 10 ** Math.floor(Math.log10(raw));
  return Math.ceil(raw / p) * p;
}
function values2(b) {
  return b.grid.flatMap((r) => r.cells.flatMap((c) => c.value == null ? [] : [c.value]));
}
function range2(b) {
  const vs = values2(b);
  const lo = Math.min(...vs), hi = Math.max(...vs);
  const min = b.scale?.min ?? (lo < 0 ? lo : 0);
  const raw = (hi - min) / 5;
  return [min, b.scale?.max ?? (vs.length && raw > 0 ? min + 5 * nice2(raw) : min + 1)];
}
function step3(v, [min, max]) {
  if (max <= min) return 3;
  const at3 = (v - min) / (max - min) * 5;
  return [1, 2, 3, 4].reduce((s, k) => at3 >= k ? k + 1 : s, 1);
}
function said2(b, row7, col, c) {
  const v = c.value == null ? noData(b) : num4(c.value) + unit2(b);
  return `${row7}, ${col}: ${v}${c.label ? `, ${c.label}` : ""}`;
}
function peak(b) {
  let out2 = null;
  b.grid.forEach((r, ri) => r.cells.forEach((c, ci) => {
    if (c.value != null && (!out2 || c.value > out2[2])) out2 = [ri, ci, c.value];
  }));
  return out2 ? [out2[0], out2[1]] : null;
}
function picked(b) {
  const ri = b.grid.findIndex((r) => r.name === b.selected?.row), ci = b.columns.indexOf(b.selected?.column ?? "");
  return ri < 0 || ci < 0 ? null : [ri, ci];
}

// react/src/kinds/heat.ts
var same3 = (a, ri, ci) => a?.[0] === ri && a[1] === ci;
function readout3(b, at3, how) {
  const row7 = at3 && b.grid[at3[0]], col = at3 && b.columns[at3[1]];
  if (!at3 || !row7 || col === void 0) return [];
  const c = row7.cells[at3[1]] ?? NONE;
  const n = c.value == null ? null : num4(c.value), shown9 = n === null ? null : n + unit2(b);
  const label6 = c.label && c.label !== n && c.label !== shown9 ? h("span", "", null, c.label) : null;
  return [how ? h("span", "", null, how) : null, h("span", "at", null, `${row7.name} \xB7 ${col}`), h("b", "", null, shown9 ?? "\u2014"), label6];
}
function legend(b) {
  const [min, max] = range2(b), vs = values2(b), u = b.scale?.unit;
  const under2 = b.scale?.min != null && vs.some((v) => v < min), over2 = b.scale?.max != null && vs.some((v) => v > max);
  const marks4 = [0, 1, 2, 3, 4, 5].filter((i) => b.edges !== "ends" || i === 0 || i === 5);
  const edge2 = (i) => {
    if (i === 5 && over2) return "\u2265";
    return i === 0 && under2 ? "\u2264" : "";
  };
  const mark5 = (i) => h("span", "", null, edge2(i) + num4(min + (max - min) * i / 5));
  const ramp = h("div", "ramp", null, ...[1, 2, 3, 4, 5].map((s) => h("i", `s${s}`, null)), h("div", "rx", null, ...marks4.map(mark5)));
  const gaps = b.grid.some((r) => r.cells.length < b.columns.length || r.cells.some((c) => c.value == null));
  const nd = gaps ? h("span", "nd", null, h("i", "", null), th2(b) ? "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25" : "No data") : null;
  return h("div", "hml", { "aria-label": `Scale ${num4(min)} to ${num4(max)}${u ? ` ${u}` : ""}` }, u ? h("span", "u", null, u) : null, ramp, nd);
}
function heat({ b, hooks: hooks4 }) {
  const cx = useContext8(Cx);
  const fresh = () => ({ b, sel: picked(b), tab: picked(b) ?? [0, 0], over: null });
  const [mine, setMine] = useState8(fresh);
  const st = mine.b === b ? mine : fresh();
  const set = (o2) => setMine((m) => ({ ...m.b === b ? m : fresh(), ...o2 }));
  const buttons2 = useRef7(/* @__PURE__ */ new Map());
  const tone3 = b.tone && TONES3.includes(b.tone) ? ` hk-${b.tone}` : "";
  const tv = toneVar5(b.tone, "var(--c)");
  const root = styled(hooks4, tv ? { "--k": tv } : void 0);
  const at3 = st.over ?? st.sel;
  const o = h("div", "hmo", { "aria-live": "polite" }, ...at3 ? readout3(b, at3, "") : readout3(b, peak(b), peakWord(b)));
  const title3 = h("div", "hmt", null, b.title);
  if (!b.grid.some((r2) => r2.cells.some((c) => c.value != null || c.label != null))) return h("div", `card heat as-surface${tone3}`, root, title3, o, h("div", "hme", null, b.empty ?? "No data yet"));
  const r = range2(b), action = sends2(b.tap);
  const cell4 = (row7, ri, col, ci) => {
    const c = row7.cells[ci] ?? NONE;
    const on = same3(st.sel, ri, ci);
    const lb = h("span", "lb", { "aria-hidden": "true" }, c.label ?? (c.value == null ? "\u2013" : ""));
    const attrs = (action2) => ({
      type: "button",
      ref: (e) => void (e ? buttons2.current.set(`${ri},${ci}`, e) : buttons2.current.delete(`${ri},${ci}`)),
      "aria-label": said2(b, row7.name, col, c),
      "data-action": action2,
      tabIndex: same3(st.tab, ri, ci) ? 0 : -1,
      "aria-pressed": on ? "true" : void 0,
      onMouseEnter: () => set({ over: [ri, ci] }),
      onMouseLeave: () => set({ over: null }),
      onFocus: () => set({ over: [ri, ci] }),
      onBlur: () => set({ over: null }),
      onClick: () => {
        set({ sel: [ri, ci] });
        void cx.act({ action: action2, block: b.id, values: { ...b.tap?.values, row: row7.name, column: col } });
      }
    });
    const inner = action === void 0 ? h("span", "v", null, lb, h("span", "b-sr", null, said2(b, row7.name, col, c))) : h("button", "", attrs(action), lb);
    return h("td", `${c.value == null ? "e" : `s${step3(c.value, r)}`}${on ? " sel" : ""}`, { key: col, title: said2(b, row7.name, col, c) }, inner);
  };
  const keys4 = (e) => {
    const [dr, dc] = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key] ?? [];
    const at4 = [...buttons2.current].find(([, x]) => x === e.target)?.[0].split(",").map(Number);
    const to2 = at4 && dr !== void 0 && dc !== void 0 ? [(at4[0] ?? 0) + dr, (at4[1] ?? 0) + dc] : null;
    const next = to2 && buttons2.current.get(`${to2[0]},${to2[1]}`);
    if (!to2 || !next) return;
    set({ tab: to2 });
    next.focus();
    e.preventDefault();
  };
  const head7 = h("tr", "", null, h("td", "", null), ...b.columns.map((c) => h("th", "", { key: c, scope: "col" }, c)));
  const body6 = b.grid.map((row7, ri) => h("tr", "", { key: row7.name }, h("th", "", { scope: "row" }, row7.name), ...b.columns.map((col, ci) => cell4(row7, ri, col, ci))));
  const table5 = h("table", "", null, h("thead", "", null, head7), h("tbody", "", null, ...body6));
  return h("div", `card heat as-surface${tone3}`, { ...root, onKeyDown: keys4 }, title3, o, h("div", "hmw", null, table5), legend(b));
}

// src/core/kind/plot.ts
var TIME_STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200];
var step4 = (span3, most, time2) => time2 ? TIME_STEPS.find((s) => span3 / s <= most) ?? 3600 * Math.ceil(span3 / most / 3600) : nice(span3 / most);
function signed(v, d3) {
  const s = fixed(Math.abs(v), d3);
  return v < 0 && /[1-9]/.test(s) ? `-${s}` : s;
}
function clock2(v, hours) {
  const t = Math.floor(Math.abs(v) + 0.5);
  const [h5, m, s] = [Math.floor(t / 3600), Math.floor(t % 3600 / 60), t % 60];
  const two = (n) => String(n).padStart(2, "0");
  const sign2 = v < 0 && t > 0 ? "-" : "";
  return hours ? `${sign2}${h5}:${two(m)}:${two(s)}` : `${sign2}${h5 * 60 + m}:${two(s)}`;
}
function ticks2(range3, st, time2) {
  const out2 = [];
  for (let k = Math.ceil(range3[0] / st - 1e-9); k * st <= range3[1] + 1e-9; k++) {
    const v = k * st;
    out2.push({ at: v, text: time2 ? clock2(v, range3[1] >= 3600) : signed(v, decimals2(st)), odd: Math.abs(k % 2) > 0.5 });
  }
  return out2;
}
var shown3 = (v) => signed(v, Math.min(decimals2(v), 2));
var unit3 = (text5, u) => u ? `${text5} ${u}` : text5;
var isTime = (a) => a?.scale === "time";
function first(xs, below) {
  let [lo, hi] = [0, xs.length];
  while (lo < hi) {
    const mid = lo + hi >> 1;
    if (below(xs[mid] ?? 0)) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
function auto(start2, newest, w2) {
  if (start2 > newest) return [0, w2 ?? 1];
  if (w2 == null) return [start2, newest];
  return newest - w2 < start2 ? [start2, start2 + w2] : [newest - w2, newest];
}
function xRange(p) {
  const held6 = p.series.filter((s) => s.x.length);
  const start2 = Math.min(Infinity, ...held6.map((s) => s.x[0] ?? 0));
  const newest = Math.max(-Infinity, ...held6.map((s) => s.x[s.x.length - 1] ?? 0));
  const [a, b] = auto(start2, newest, p.window);
  const [lo, hi] = [p.x?.min ?? a, p.x?.max ?? b];
  return [lo, hi > lo ? hi : lo + 1];
}
function line(s, [lo, hi]) {
  const n = Math.min(s.x.length, s.y.length);
  const a = Math.min(first(s.x, (v) => v < lo), n);
  const b = Math.min(first(s.x, (v) => v <= hi), n);
  const [from, to2] = [Math.max(a - 1, 0), Math.min(b + 1, n)];
  const out2 = [];
  if (to2 - from <= 2e3) {
    for (let i = from; i < to2; i++) out2.push(i);
    return out2;
  }
  const y = (i) => s.y[i] ?? 0;
  let c = -1, a0 = 0, lo0 = 0, hi0 = 0, z = 0;
  const add = (i) => {
    if (out2[out2.length - 1] !== i) out2.push(i);
  };
  const flush = () => {
    if (c < 0) return;
    add(a0);
    add(Math.min(lo0, hi0));
    add(Math.max(lo0, hi0));
    add(z);
  };
  for (let i = from; i < to2; i++) {
    const at3 = Math.min(499, Math.max(0, Math.floor(((s.x[i] ?? 0) - lo) / (hi - lo) * 500)));
    if (Math.abs(c - at3) < 0.5) {
      if (y(i) < y(lo0)) lo0 = i;
      if (y(i) > y(hi0)) hi0 = i;
      z = i;
    } else {
      flush();
      c = at3;
      a0 = lo0 = hi0 = z = i;
    }
  }
  flush();
  return out2;
}
function yRange(p, lines4, time2) {
  let [l, h5] = [Infinity, -Infinity];
  const see = (v) => (l = Math.min(l, v), h5 = Math.max(h5, v));
  p.series.forEach((s, i) => {
    for (const j of lines4[i] ?? []) see(s.y[j] ?? 0);
  });
  if (p.target) [p.target.min, p.target.max].forEach(see);
  if (p.peak) see(p.peak.y);
  let [lo, hi] = [0, 1];
  if (l <= h5) {
    const st2 = step4(h5 > l ? h5 - l : 1, 4, time2);
    [lo, hi] = [Math.floor(l / st2) * st2, Math.ceil(h5 / st2) * st2];
    if (!(hi > lo)) hi = lo + st2;
  }
  const [min, max] = [p.y?.min, p.y?.max];
  lo = min ?? lo;
  hi = max ?? hi;
  if (!(hi > lo)) hi = lo + 1;
  const st = step4(hi - lo, 4, time2);
  return [[min != null ? lo : Math.floor(lo / st) * st, max != null ? hi : Math.ceil(hi / st) * st], st];
}
function drawn3(p) {
  const [xt, yt] = [isTime(p.x), isTime(p.y)];
  const x = xRange(p);
  const lines4 = p.series.map((s) => line(s, x));
  const [y, ys] = yRange(p, lines4, yt);
  const u = p.y?.unit ?? "";
  return {
    x,
    y,
    xTicks: ticks2(x, step4(x[1] - x[0], 6, xt), xt),
    yTicks: ticks2(y, ys, yt),
    lines: lines4,
    last: p.series.map((s) => s.y.length ? unit3(shown3(s.y[s.y.length - 1] ?? 0), u) : ""),
    band: p.target ? unit3(`${shown3(p.target.min)}\u2013${shown3(p.target.max)}`, u) : null
  };
}
var px = (f) => String(Math.floor(f * 1e4 + 0.5) + 0);
var axisLabel = (a) => [a?.label ?? "", a?.unit ? `(${a.unit})` : ""].filter(Boolean).join(" ");
var empty = (p) => p.series.every((s) => !s.x.length);
var frame = (d3) => ({ xf: (v) => (v - d3.x[0]) / (d3.x[1] - d3.x[0]), yf: (v) => 1 - (v - d3.y[0]) / (d3.y[1] - d3.y[0]) });
function edgeOf(at3) {
  if (at3 < 1e-3) return "lo";
  if (at3 > 0.999) return "hi";
  return at3 < 0.04 || at3 > 0.96 ? "near" : "";
}
function path2(p, d3, f, i) {
  const [s, line5] = [p.series[i], d3.lines[i] ?? []];
  let out2 = "";
  for (const j of line5) out2 += `${out2 ? "L" : "M"}${px(f.xf(s?.x[j] ?? 0))} ${px(f.yf(s?.y[j] ?? 0))}`;
  return out2;
}

// react/src/kinds/plot.ts
var num5 = (x) => String(Math.floor(x * 100 + 0.5) / 100 + 0);
var pc = (f) => `${num5(f * 100)}%`;
var across = (cls, y) => h("line", cls, { x1: "0", x2: "10000", y1: y, y2: y });
function grid3(d3, f) {
  const ys = d3.yTicks.map((t) => across(Math.abs(t.at - d3.y[0]) < 1e-9 ? "base" : "grid", px(f.yf(t.at))));
  const xs = d3.xTicks.map((t) => f.xf(t.at)).filter((at3) => at3 > 1e-3 && at3 < 0.999).map((at3) => h("line", "grid", { x1: px(at3), x2: px(at3), y1: "0", y2: "10000" }));
  return [...ys, ...xs];
}
function marks(p, f) {
  const t = p.target;
  const [top4, bottom] = t ? [f.yf(t.max), f.yf(t.min)] : [0, 0];
  const band = t ? [h("rect", "plb", { x: "0", width: "10000", y: px(top4), height: px(Math.max(0, bottom - top4)) }), across("plbe", px(top4)), across("plbe", px(bottom))] : [];
  return [...band, p.peak ? across("peak", px(f.yf(p.peak.y))) : null];
}
var dots = (p, f) => p.series.flatMap((s, i) => {
  const [x, y] = [s.x[s.x.length - 1], s.y[s.y.length - 1]];
  if (x === void 0 || y === void 0 || f.xf(x) < 0 || f.xf(x) > 1.0001) return [];
  return [h("i", "pld", { style: { left: pc(f.xf(x)), top: pc(f.yf(y)), ...colour2(s.tone, i) } })];
});
function plot2({ b, hooks: hooks4 }) {
  const d3 = drawn3(b);
  const f = frame(d3);
  const key4 = (s, i) => h("span", "", null, h("i", "plk", { style: colour2(s.tone, i) }), s.name, d3.last[i] ? h("b", "", null, d3.last[i]) : null);
  const band = d3.band !== null ? h("span", "", null, h("i", "plk band", null), "Target", h("b", "", null, d3.band)) : null;
  const peak2 = b.peak ? h("span", "", null, h("i", "plk peak", null), h("b", "", null, b.peak.label)) : null;
  const ys = d3.yTicks.map((t) => h("span", "", { style: { top: pc(f.yf(t.at)) } }, t.text));
  const xs = d3.xTicks.map((t) => {
    const at3 = f.xf(t.at);
    return h("span", [edgeOf(at3), t.odd ? "odd" : ""].filter(Boolean).join(" "), { style: { left: pc(at3) } }, t.text);
  });
  const paths = b.series.map((s, i) => h("path", "s", { d: path2(b, d3, f, i), style: colour2(s.tone, i) }));
  const svg2 = h("svg", "", { viewBox: "0 0 10000 10000", preserveAspectRatio: "none", "aria-hidden": "true" }, h("g", "plgr", null, ...grid3(d3, f)), ...marks(b, f), ...paths);
  const none2 = empty(b) ? h("div", "ple", null, h("span", "", null, b.empty ?? "No data yet")) : null;
  const xl = axisLabel(b.x);
  const g = h(
    "div",
    "plg",
    null,
    h("div", "plu", null, h("span", "", null, axisLabel(b.y))),
    h("div", "ply", null, ...ys),
    h("div", "plp", null, svg2, ...dots(b, f), none2),
    h("div", "plx", null, ...xs),
    xl ? h("div", "plu x", null, h("span", "", null, xl)) : null
  );
  return h("div", "card plot as-surface", hooks4, h("div", "plt", null, b.title), h("div", "pll", null, ...b.series.map(key4), band, peak2), g);
}

// react/src/kinds/chart.ts
var num6 = (x) => String(Math.round(x * 100) / 100 + 0);
var pc2 = (x) => `${num6(x)}%`;
var colour2 = (tone3, i) => ({ "--k": tint(tone3, i) });
var top2 = (v, lo, hi) => (1 - (v - lo) / (hi - lo)) * 100;
var pct = (share2) => `${Math.round(share2).toFixed(0)}%`;
var isMove = (v) => typeof v === "object" && v !== null && "y" in v && typeof v.y === "number";
var withY = (c, si, i, y) => ({ ...c, series: c.series.map((o, k) => k === si ? { ...o, values: o.values.map((v, j) => j === i ? y : v) } : o) });
function svg(c, lo, hi) {
  const n = c.x.length, w2 = num6(n * 10);
  const { grid: grid5, base } = guides(lo, hi);
  const line5 = (cls, at3) => h("line", cls, { x1: "0", x2: w2, y1: num6(at3), y2: num6(at3) });
  const bars2 = rects(c, lo, hi).map((r) => h("rect", "s", { x: num6(r.x), width: num6(r.width), y: num6(r.y), height: num6(r.height), style: colour2(r.tone, r.si) }));
  const paths = c.series.flatMap((s, si) => isLine(c, s) ? [h("path", `s${s.dash === true ? " dash" : ""}`, { d: trace(c, s, lo, hi), style: colour2(s.tone, si) })] : []);
  return h("svg", "", { viewBox: `0 0 ${w2} ${num6(H)}`, preserveAspectRatio: "none", "aria-hidden": "true" }, ...grid5.map((y) => line5("grid", y)), ...bars2, line5("base", base), ...paths);
}
var key2 = (c, s, si) => h("i", `chk${isLine(c, s) ? " chkl" : ""}${s.dash === true ? " chkd" : ""}`, { style: colour2(s.tone, si) });
function legend2(c, i, drag) {
  const x = i === null ? void 0 : c.x[i];
  const item5 = (s, si) => {
    const own5 = drag?.si === si ? drag : null;
    const b = i !== null ? h("b", "", null, own5 ? own5.b : value4(at2(s, i), c)) : null;
    return h("span", "", null, key2(c, s, si), s.name, b, own5?.em ? h("em", "chq-d", null, own5.em) : null);
  };
  return h("div", "chl", null, x !== void 0 ? h("span", "chx", null, label(c, x, true)) : null, ...c.series.map(item5));
}
function float(c, i) {
  const x = c.x[i], n = c.x.length, before2 = i < n / 2;
  if (x === void 0 || c.series.length < 2) return null;
  const rows5 = c.series.map((s, si) => h("span", "", null, key2(c, s, si), s.name, h("b", "", null, value4(at2(s, i), c))));
  return h("div", "chtip", { "aria-hidden": "true", style: before2 ? { left: pc2((i + 1) / n * 100) } : { right: pc2((n - i) / n * 100) } }, h("b", "", null, label(c, x, true)), ...rows5);
}
function table2(c, head7, rows5) {
  const tr = (r, t) => h("tr", "", null, ...r.map((x) => h(t, "", null, x)));
  return h("details", "", null, h("summary", "", null, th(c) ? "\u0E15\u0E32\u0E23\u0E32\u0E07" : "Table"), h("div", "tw", null, h("table", "", null, h("tbody", "", null, tr(head7, "th"), ...rows5.map((r) => tr(r, "td"))))));
}
function donut({ c, over: over2, hover, tap }) {
  const parts2 = slices(c);
  const total3 = parts2.reduce((a, p) => a + p.v, 0);
  const share2 = (v) => total3 > 0 ? v / total3 * 100 : 0;
  const sel = parts2.find((p) => p.name === c.selected);
  let off2 = 0;
  const arcs = parts2.map((p, i) => {
    const len = share2(p.v);
    const arc = h("circle", [sel === p ? "sel" : "", sel !== p && over2 === i ? "on" : ""].join(""), { onMouseEnter: () => hover(i), onMouseLeave: () => hover(null), cx: "50", cy: "50", r: "40", pathLength: "100", strokeDasharray: `${num6(Math.max(0, len - 0.8))} ${num6(100 - len + 0.8)}`, strokeDashoffset: num6(-off2), style: colour2(p.tone, i) });
    off2 += len;
    return arc;
  });
  const sum = th(c) ? "\u0E23\u0E27\u0E21" : "Total";
  const shown9 = (over2 === null ? void 0 : parts2[over2]) ?? sel;
  const mid = h("div", "mid", null, h("b", "", null, value4(shown9 ? shown9.v : total3, c)), h("span", "", null, shown9 ? shown9.name : sum));
  const ring = h("div", "ring", null, h("svg", "", { viewBox: "0 0 100 100", "aria-hidden": "true" }, ...arcs), mid);
  const row7 = (p, i) => tap(sel === p ? "chr sel" : "chr", { "aria-label": `${p.name}: ${value4(p.v, c)}, ${pct(share2(p.v))}` }, p.name, i, h("i", "chk", { style: colour2(p.tone, i) }), h("span", "nm", null, p.name), h("b", "", null, value4(p.v, c)), h("i", "pc", null, pct(share2(p.v))));
  const rows5 = parts2.map((p) => [p.name, value4(p.v, c), pct(share2(p.v))]);
  return [h("div", "chn", null, ring, h("div", "rows", null, ...parts2.map(row7))), table2(c, ["", c.series[0]?.name ?? "", "%"], rows5)];
}
function bars({ c, over: over2, drag, tap, point: point2 }) {
  const n = c.x.length, empty3 = isEmpty(c), picked3 = pickOf(c);
  const [lo, hi] = axis2(c);
  const s = drag ? c.series[drag.si] : void 0;
  const start2 = drag && s ? at2(s, drag.i) : void 0;
  const moving = drag && s && start2 !== void 0 && drag.m.y !== start2 ? { ...drag, s, start: start2 } : null;
  const shownC = drag ? withY(c, drag.si, drag.i, drag.m.y) : c;
  const delta = moving ? `${moving.m.y - moving.start > 0 ? "+" : "\u2212"}${shown2(c, moving.s, Math.abs(moving.m.y - moving.start))} from ${shown2(c, moving.s, moving.start)}` : null;
  const lg = legend2(shownC, drag ? drag.i : readout2(c, over2), moving ? { si: moving.si, b: shown2(c, moving.s, moving.m.y), em: delta } : null);
  const ys = yTicks(lo, hi).map(([t, v]) => h("span", "", { style: { top: pc2(100 - t * 100) } }, empty3 ? "" : value4(v, c)));
  const tip = moving ? h("span", "chq-t", { style: { top: pc2(top2(moving.m.y, lo, hi)) } }, shown2(c, moving.s, moving.m.y)) : null;
  const band = (i) => ({ left: pc2(i / n * 100), width: pc2(100 / n) });
  const dots3 = c.series.flatMap((s2, si) => {
    const v = picked3 === null || !isLine(c, s2) ? void 0 : at2(s2, picked3);
    if (picked3 === null || v === void 0) return [];
    return [h("i", "chd", { style: { left: pc2((picked3 + 0.5) / n * 100), top: pc2((H - (v - lo) / (hi - lo) * H) / H * 100), ...colour2(s2.tone, si) } })];
  });
  const cols2 = empty3 ? [h("div", "che", null, c.empty ?? "No data yet")] : c.x.map((x, i) => {
    const name = `${label(c, x, true)}: ${c.series.map((s2) => `${s2.name} ${value4(at2(s2, i), c)}`).join(", ")}`;
    return tap("chc", { style: band(i), "aria-label": name, "aria-pressed": picked3 === i ? "true" : void 0 }, x, i);
  });
  const points2 = c.series.flatMap(
    (s2, si) => s2.values.flatMap((v, i) => {
      const x = c.x[i];
      if (x === void 0 || !chart.word(c, { series: s2.name, at: x })) return [];
      const y = drag?.si === si && drag.i === i ? drag.m.y : v;
      const guide = moving?.si === si && moving.i === i ? h("i", "chq-g", { style: { left: pc2((i + 0.5) / n * 100), top: pc2(top2(moving.start, lo, hi)) } }) : null;
      const name = `${s2.name}, ${label(c, x, true)}: ${shown2(c, s2, v)}`;
      const q = h("span", "chq", { role: "button", "data-si": si, "data-i": i, "aria-roledescription": "editable point", "aria-label": name, tabIndex: -1, style: { ...band(i), top: pc2(top2(y, lo, hi)), ...colour2(s2.tone, si) }, ...point2(si, i) });
      return [h("span", "chqw", { key: `${si}:${i}:${v}` }, guide, q)];
    })
  );
  const wide2 = Math.max(1, Math.ceil(n / 12)), phone2 = Math.max(1, Math.ceil(n / 6));
  const xs = c.x.map((x, i) => h("span", [i % wide2 === 0 ? "w" : "", i % phone2 === 0 ? "p" : "", picked3 === i ? "sel" : ""].filter(Boolean).join(" "), { style: { left: pc2((i + 0.5) / n * 100) } }, label(c, x, false)));
  const plot3 = h("div", "chp", null, picked3 !== null ? h("i", "chb", { style: band(picked3) }) : null, svg(shownC, lo, hi), ...dots3, ...cols2, ...points2, over2 !== null && !drag ? float(c, over2) : null);
  const rows5 = c.x.map((x, i) => [label(c, x, true), ...c.series.map((s2) => value4(at2(s2, i), c))]);
  return [lg, h("div", "chg", null, h("div", "chy", null, ...ys, tip), plot3, h("div", "chx2", null, ...xs)), table2(c, ["", ...c.series.map((s2) => s2.name)], rows5)];
}
function named4({ b, hooks: hooks4 }) {
  const cx = useContext9(Cx);
  const [mine, setMine] = useState9({ b, selected: b.selected ?? null, over: null, drag: null });
  const st = mine.b === b ? mine : { b, selected: b.selected ?? null, over: null, drag: null };
  const set = (o) => setMine((m) => ({ ...m.b === b ? m : { b, selected: b.selected ?? null, over: null, drag: null }, ...o }));
  const root = useRef8(null);
  const keep2 = useRef8(/* @__PURE__ */ new Map());
  const wired2 = useRef8(/* @__PURE__ */ new WeakSet());
  const dragged = useRef8(false);
  const c = { ...b, selected: st.selected };
  const driven = { act: (a) => cx.act(a), held: keep2.current };
  const item5 = (s, x) => `${s.name}
${x}`;
  const kept4 = c.series.flatMap((s, si) => c.x.flatMap((x, i) => {
    const out2 = held(driven, { block: b, rules: chart, grab: { series: s.name, at: x }, item: item5(s, x) });
    return isMove(out2) ? [{ si, i, m: out2 }] : [];
  }))[0];
  const drag = st.drag ?? kept4 ?? null;
  const tap = (cls, attrs, x, i, ...kids4) => {
    const go3 = () => {
      const selected = toggled(c, x);
      set({ selected });
      const a = sends2(b.tap);
      if (a && selected !== null) void cx.act({ action: a, block: b.id, values: { ...b.tap?.values, x } });
    };
    const on = () => set({ over: i }), off2 = () => set({ over: null });
    return h("button", cls, { ...attrs, type: "button", "data-action": sends2(b.tap), onClick: go3, onMouseEnter: on, onMouseLeave: off2, onFocus: on, onBlur: off2 }, ...kids4);
  };
  const point2 = (si, i) => {
    const s = c.series[si], x = c.x[i], move2 = b.move;
    if (!s || x === void 0 || !move2) return {};
    const grab = { series: s.name, at: x };
    const [lo, hi] = axis2(c);
    const first3 = c.series[si]?.values.findIndex((_, j) => c.x[j] !== void 0 && chart.word(c, { series: s.name, at: c.x[j] ?? "" })) === i;
    const px5 = () => (root.current?.querySelector(".chp")?.offsetHeight ?? H) * stepOf(c, s) / (hi - lo);
    const show3 = (m) => {
      dragged.current ||= m !== null;
      set({ drag: m ? { si, i, m } : null });
    };
    const ref3 = (e) => {
      if (!e || wired2.current.has(e)) return;
      wired2.current.add(e);
      gestured(e, driven, { block: b, gesture: move2, rules: chart, grab, item: item5(s, x), reach: (_, dy) => ({ steps: Math.round(-dy / px5()) }), show: show3 });
    };
    const click = () => {
      if (!dragged.current) root.current?.querySelectorAll(".chc")[i]?.click();
    };
    return { ref: ref3, tabIndex: first3 ? 0 : -1, onPointerDown: () => dragged.current = false, onClick: click };
  };
  const d3 = { c, over: st.over, hover: (over2) => set({ over: over2 }), drag, tap, point: point2 };
  const body6 = c.chart === "donut" ? donut(d3) : bars(d3);
  return h("div", "card chart as-surface", { ...hooks4, ref: root, onPointerDownCapture: rove, onKeyDown: roam }, h("div", "cht", null, c.title), ...body6);
}
var chq = (t) => t instanceof HTMLElement && t.classList.contains("chq") ? t : null;
var centre = (q) => {
  const r = q.getBoundingClientRect();
  return r.top + r.height / 2;
};
function rove(e) {
  const q = chq(e.target);
  const near = Array.from(e.currentTarget.querySelectorAll(`.chq[data-i="${q?.dataset["i"] ?? ""}"]`)).sort((a, b) => Math.abs(centre(a) - e.clientY) - Math.abs(centre(b) - e.clientY))[0];
  if (!q || !near || near === q || !e.isTrusted) return;
  e.stopPropagation();
  near.dispatchEvent(new PointerEvent("pointerdown", e.nativeEvent));
}
var steps = /* @__PURE__ */ new Map([
  ["ArrowLeft", -1],
  ["ArrowRight", 1]
]);
function roam(e) {
  const by = steps.get(e.key);
  const q = chq(e.target);
  if (!q || by === void 0 || e.defaultPrevented) return;
  const all = Array.from(e.currentTarget.querySelectorAll(`.chq[data-si="${q.dataset["si"] ?? ""}"]`));
  const next = all[all.indexOf(q) + by];
  if (!next) return;
  all.forEach((x) => x.tabIndex = x === next ? 0 : -1);
  next.focus();
  e.preventDefault();
}
function chart2({ b, hooks: hooks4 }) {
  if (b.chart === "plot") return createElement4(plot2, { b, hooks: hooks4 });
  if (b.chart === "box") return createElement4(boxplot, { b, hooks: hooks4 });
  return b.chart === "heat" ? createElement4(heat, { b, hooks: hooks4 }) : createElement4(named4, { b, hooks: hooks4 });
}

// react/src/kinds/chips.ts
import { useContext as useContext10, useEffect as useEffect4, useRef as useRef9, useState as useState10 } from "react";
import { actionOf as actionOf4, haptic as haptic4, imageUrl as imageUrl2, toneVar as toneVar7, word as word4 } from "./core.js";

// src/prompt.ts
var FILL = "blocks-fill";
function fill2(from, text5) {
  let top4 = from;
  while (top4.parentElement) top4 = top4.parentElement;
  const cmp2 = top4.querySelector(".cmp");
  cmp2?.dispatchEvent(new CustomEvent(FILL, { detail: text5 }));
  return cmp2 != null;
}
var filled = (e) => e instanceof CustomEvent && typeof e.detail === "string" ? e.detail : null;
function onFill(at3, put) {
  const on = (e) => {
    const t = filled(e);
    if (t != null) put(t);
  };
  at3?.addEventListener(FILL, on);
  return () => at3?.removeEventListener(FILL, on);
}
var STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
function roam2(e, box4) {
  const all = [...box4.querySelectorAll("button, a")];
  const at3 = all.findIndex((x2) => x2 === e.target);
  const across2 = e.key === "ArrowLeft" || e.key === "ArrowRight";
  const flip2 = across2 && box4.closest("[dir=rtl]") ? -1 : 1;
  const step6 = (STEP[e.key] ?? 0) * flip2;
  let to2 = step6 && at3 >= 0 ? (at3 + step6 + all.length) % all.length : -1;
  if (e.key === "Home") to2 = 0;
  if (e.key === "End") to2 = all.length - 1;
  const x = all[to2];
  if (!x) return;
  e.preventDefault();
  x.focus();
}

// react/src/settled.ts
import { settledGlyph, toneVar as toneVar6 } from "./core.js";
function settled(s, kids4) {
  if (!s) return kids4;
  const tv = toneVar6(s.tone);
  const line5 = [h("i", "stm", { key: "m", "aria-hidden": "true", "data-tone": s.tone ?? void 0, style: tv ? { "--tc": tv } : void 0 }, settledGlyph(s.tone)), h("span", "stt", { key: "t" }, s.text)];
  if (s.reopen == null) return [h("div", "stl", { key: "stl" }, ...line5)];
  return [h("details", "stx", { key: "stx" }, h("summary", "stl", null, ...line5, h("span", "sto", { key: "o" }, s.reopen)), h("div", "stb", null, ...kids4))];
}

// react/src/kinds/chips.ts
function chips2({ b, hooks: hooks4 }) {
  const cx = useContext10(Cx);
  const ref3 = useRef9(null);
  useEffect4(() => b.across && ref3.current ? scrollFade(ref3.current, "x") : void 0, [b.across]);
  const [mine, setMine] = useState10(null);
  const sel = mine ?? (b.selected == null ? [] : Array.isArray(b.selected) ? b.selected : [b.selected]);
  const pick2 = (o) => {
    const v = o.value;
    const next = v === "all" ? [v] : sel.includes(v) ? sel.filter((x) => x !== v) : [...sel.filter((x) => x !== "all"), v];
    if (b.action) void cx.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [b.name ?? "choice"]: b.multi ? next : v } });
    else setMine(b.multi ? sel.includes(v) ? sel.filter((x) => x !== v) : [...sel, v] : [v]);
  };
  const chip3 = (o) => {
    const mark5 = o.image && imageUrl2(o.image) ? h("img", "chip-icon", { src: o.image, alt: "" }) : iconMark(o.icon, "chip-icon");
    if (o.muted) return muted(o.label, o.value, o.muted, mark5, cx);
    const tv = toneVar7(o.tone, "var(--l)");
    const cls = [sel.includes(o.value) ? "on as-tint" : "", o.tone ?? "", tv ? "toned" : ""].join(" ").trim();
    const own5 = { key: o.value, "aria-pressed": String(sel.includes(o.value)), style: tv ? { "--t": tv } : void 0, onClick: () => pick2(o) };
    const x = mark5 ? h("button", cls, { ...own5, type: "button", "data-action": b.action ?? void 0 }, mark5, h("span", "as-chip-label", null, o.label)) : btn(o.label, cls, void 0, b.action, own5, false, "as-chip-label");
    return o.acts?.length ? h("span", "tab", { key: o.value }, x, ...o.acts.map((a, i) => act2(a, i, b, cx))) : x;
  };
  return h("div", b.across ? "chips across" : "chips", { ...hooks4, ref: ref3 }, ...settled(b.settled, b.options.map(chip3)));
}
function muted(label6, key4, m, mark5, cx) {
  const tap = m.tap;
  const url2 = urlOf(tap);
  const own5 = { key: key4, "aria-label": word4(cx.locale.lang, "unavailable", { label: label6 }), "data-action": sends2(tap) || void 0 };
  const face7 = [mark5, h("span", "as-chip-label", null, label6)];
  if (url2) return h("a", "btn muted", { ...own5, ...out(url2) }, ...face7);
  return h("button", "muted", { ...own5, type: "button", onClick: tap ? () => cx.tap(tap) : void 0 }, ...face7);
}
var glyph = /^[\w-]+$/;
function act2(a, i, b, cx) {
  const url2 = urlOf(a.tap);
  const go3 = () => a.tap ? (haptic4(a.haptic), cx.tap(a.tap)) : void cx.act({ action: a.action ?? "", block: b.id, values: a.values ?? {}, confirm: a.confirm, haptic: a.haptic, form: a.form });
  const k = actionOf4(a);
  const face7 = svgIcon(a.icon) ?? h("span", "", null, a.icon && !glyph.test(a.icon) ? a.icon : a.label);
  const own5 = { key: i, "aria-label": a.label, title: a.label, "data-action": sends2(a.tap, a.action), "data-act": k || void 0 };
  if (url2) return h("a", "btn ia", { ...own5, ...out(url2) }, face7);
  return h("button", "ia", { ...own5, type: "button", disabled: k !== void 0 && cx.v.acts.has(k) || void 0, onClick: go3 }, face7);
}
function followUp({ b, hooks: hooks4 }) {
  const cx = useContext10(Cx);
  const ref3 = useRef9(null);
  useEffect4(() => b.across && ref3.current ? scrollFade(ref3.current, "x") : void 0, [b.across]);
  const fills = b.mode === "fill";
  const pill3 = (o) => {
    const tv = toneVar7(o.tone);
    const go3 = (e) => {
      if (fills && fill2(e.currentTarget, o.value)) return;
      if (b.action) void cx.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [b.name ?? "choice"]: o.value } });
    };
    const own5 = { key: o.value, type: "button", "data-action": !fills && b.action || void 0, style: tv ? { "--t": tv } : void 0, onClick: go3 };
    return h("button", o.tone ? `${o.tone} toned` : "", own5, iconMark(o.icon, "fup-i"), h("span", "as-chip-label", null, o.label));
  };
  const keys4 = (e) => roam2(e, e.currentTarget);
  return h("div", b.across ? "fup across" : "fup", { ...hooks4, ref: ref3, onKeyDown: keys4 }, ...b.options.map(pill3));
}

// react/src/kinds/choice.ts
import { useContext as useContext11, useState as useState11 } from "react";
import { choiceForm, linkable as linkable3, toneVar as toneVar8 } from "./core.js";
function choice({ b, hooks: hooks4 }) {
  const cx = useContext11(Cx);
  const [v, setV] = useState11("");
  const opts = [...b.options].sort((x, y) => Number(y.value === b.recommended) - Number(x.value === b.recommended));
  const shape3 = choiceForm(b);
  if (shape3 === "follow_up") return followUp({ b, hooks: hooks4 });
  if (shape3 === "chips") return chips2({ b, hooks: hooks4 });
  const tiled = shape3 === "tiles";
  const picked3 = Array.isArray(b.selected) ? b.selected[0] : b.selected;
  const picks = shape3 === "cards" ? [cards(b, cx)] : opts.map((o) => {
    const url2 = urlOf(o.tap);
    const go3 = () => o.tap ? cx.tap(o.tap) : b.action && void cx.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [b.name ?? "choice"]: o.value }, confirm: o.confirm });
    const on = o.value === picked3;
    const label6 = h("span", on ? "as-picked-label" : "as-button-label", null, `${o.label}${o.value === b.recommended ? " \xB7 recommended" : ""}`);
    const pressed5 = b.selected == null ? void 0 : String(on);
    const cls = on ? "pick on as-tint" : "pick";
    const face7 = tiled ? pic(o.src) : null;
    if (url2) return h("a", `btn ${cls}`, { key: o.value, "aria-pressed": pressed5, ...out(url2) }, face7, label6);
    return h("button", cls, { key: o.value, type: "button", name: "choice", "data-action": sends2(o.tap, b.action) || void 0, "aria-pressed": pressed5, onClick: go3 }, face7, label6);
  });
  const other = b.other;
  const submit = (e) => {
    e.preventDefault();
    if (other && b.action && v.trim()) void cx.act({ action: b.action, block: b.id, values: { ...b.values, choice: other.for ?? "", other: v } }).then((ok) => ok && setV(""));
  };
  const draft = `draft:${cx.screen}:${String(b.id)}:other`;
  const input4 = h("input", "", { name: "other", value: v, placeholder: other?.placeholder ?? "other\u2026", autoComplete: "off", "data-draft": draft, onChange: (e) => setV(e.target.value) });
  const form2 = other ? h("form", "other", { onSubmit: submit }, input4, btn("send", "", void 0, b.action, { type: "submit" })) : null;
  const d3 = b.default;
  return h("div", tiled ? "choice as-surface tiles" : "choice as-surface", hooks4, ...settled(b.settled, [...picks, d3 ? h("p", "m", null, ticked2({ until: d3.until, label: d3.label }, cx)) : null, form2]));
}
var pic = (src) => src && linkable3(src) ? h("img", "pic", { src, alt: "", "aria-hidden": "true", loading: "lazy" }) : h("span", "pic", { "aria-hidden": "true" });
function cards(b, cx) {
  const key4 = b.name ?? "choice";
  const sel = [b.selected ?? []].flat();
  const card2 = (o) => {
    const on = sel.includes(o.value);
    const tv = toneVar8(o.tone);
    const go3 = () => {
      if (o.tap) return cx.tap(o.tap);
      const next = on ? sel.filter((v) => v !== o.value) : [...sel, o.value];
      if (b.action) void cx.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [key4]: b.multi ? next : o.value }, confirm: o.confirm });
    };
    const cls = ["pick oc-card", on ? "on" : "", o.tone ?? "", o.tone ? "toned" : ""].filter(Boolean).join(" ");
    const pressed5 = b.selected != null || b.multi ? String(on) : void 0;
    const kids4 = [
      iconMark(o.icon, "oc-i"),
      h("span", on ? "as-picked-label" : "oc-l", null, o.label),
      o.value === b.recommended ? tag("oc-rec", { text: "Recommended" }, cx, { key: "rec" }) : null,
      o.badge ? tag("oc-b", o.badge, cx, { key: "badge" }) : null,
      o.subtitle ? h("small", "oc-s", null, o.subtitle) : null
    ];
    const own5 = { key: o.value, "aria-pressed": pressed5, style: tv ? { "--t": tv } : void 0 };
    const url2 = urlOf(o.tap);
    if (url2) return h("a", `btn ${cls}`, { ...own5, ...out(url2) }, ...kids4);
    return h("button", cls, { ...own5, type: "button", "data-action": sends2(o.tap, b.action) || void 0, onClick: go3 }, ...kids4);
  };
  const keys4 = (e) => roam2(e, e.currentTarget);
  return h("div", "oc", { onKeyDown: keys4 }, ...b.options.map(card2));
}

// react/src/kinds/command.ts
import { useContext as useContext12, useEffect as useEffect5, useId, useMemo as useMemo2, useRef as useRef10, useState as useState12 } from "react";
import { apple, hitRuns, kbdAriaShortcuts as kbdAriaShortcuts2, typing } from "./core.js";

// src/core/kind/command.ts
var fold = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
function substring(label6, q) {
  const cps = Array.from(label6).map(fold);
  const want = Array.from(q);
  for (let i = 0; i + want.length <= cps.length; i++) if (want.every((c, j) => cps[i + j] === c)) return [[i, i + want.length]];
  return null;
}
function subsequence(label6, q) {
  const cps = Array.from(label6).map(fold);
  const out2 = [];
  let i = 0;
  for (const c of Array.from(q.replace(/\s+/g, ""))) {
    while (i < cps.length && cps[i] !== c) i++;
    if (i >= cps.length) return null;
    const last = out2[out2.length - 1];
    if (last && last[1] === i) last[1] = i + 1;
    else out2.push([i, i + 1]);
    i++;
  }
  return out2;
}
function rank(c, q) {
  const own5 = substring(c.label, q);
  if (own5) return { first: true, hits: own5 };
  const said9 = [c.subtitle ?? "", ...c.keywords ?? []].map(fold);
  if (said9.some((s) => s.includes(q))) return { first: true, hits: [] };
  const loose = subsequence(c.label, q);
  return loose ? { first: false, hits: loose } : null;
}
function commandSeen(groups2, q) {
  const want = fold(q.trim());
  return groups2.map((g) => {
    if (!want) return { heading: g.heading ?? null, items: g.items.map((item5) => ({ item: item5, hits: [] })) };
    const ranked = g.items.flatMap((item5) => {
      const r = rank(item5, want);
      return r ? [{ item: item5, hits: r.hits, first: r.first }] : [];
    });
    const items = [...ranked.filter((r) => r.first), ...ranked.filter((r) => !r.first)].map(({ item: item5, hits: hits3 }) => ({ item: item5, hits: hits3 }));
    return { heading: g.heading ?? null, items };
  }).filter((g) => g.items.length);
}
var commandOn = (c) => c.disabled !== true;
var STEPS4 = ["Home", "End", "ArrowDown", "ArrowUp"];
function commandStep(items, at3, key4) {
  const on = items.flatMap((c, i) => commandOn(c) ? [i] : []);
  const first3 = on[0];
  const last = on[on.length - 1];
  if (first3 === void 0 || last === void 0) return STEPS4.includes(key4) ? -1 : null;
  if (key4 === "Home") return first3;
  if (key4 === "End") return last;
  if (key4 === "ArrowDown") return on.find((i) => i > at3) ?? (at3 < first3 ? first3 : at3);
  if (key4 === "ArrowUp") return [...on].reverse().find((i) => i < at3) ?? (at3 > last ? last : at3);
  return null;
}
var commandFirst = (items) => items.findIndex(commandOn);
var commandEmpty = (b) => b.empty ?? "No results";
var MODS = { mod: "mod", "\u2318": "mod", cmd: "mod", command: "mod", meta: "mod", ctrl: "ctrl", "\u2303": "ctrl", control: "ctrl", alt: "alt", "\u2325": "alt", opt: "alt", option: "alt", shift: "shift", "\u21E7": "shift" };
function commandPressed(keys4, e, mac) {
  const held6 = new Set(keys4.map((k2) => MODS[k2.toLowerCase()]).filter((m) => m !== void 0));
  const key4 = keys4.find((k2) => MODS[k2.toLowerCase()] === void 0);
  if (!key4) return false;
  const meta2 = held6.has("mod") && mac;
  const ctrl = held6.has("mod") && !mac || held6.has("ctrl");
  if (e.metaKey !== meta2 || e.ctrlKey !== ctrl || e.altKey !== held6.has("alt") || e.shiftKey !== held6.has("shift")) return false;
  const k = key4.toLowerCase();
  return e.key.toLowerCase() === k || e.code === `Key${k.toUpperCase()}` || e.code === `Digit${k}`;
}
function commandTyping(t) {
  if (typeof Element === "undefined" || !(t instanceof Element)) return false;
  if (t instanceof HTMLTextAreaElement || t instanceof HTMLElement && t.isContentEditable) return true;
  return t instanceof HTMLInputElement && !["button", "checkbox", "radio", "range", "color", "file", "submit", "reset", "image"].includes(t.type);
}

// react/src/kinds/command.ts
var label2 = (f) => h("span", "cmdn", null, ...hitRuns(f.item.label, f.hits).map((r, i) => r.hit ? h("b", "", { key: i }, r.text) : r.text));
function useShortcuts(root, b, run3) {
  const live3 = useRef10({ b, run: run3 });
  live3.current = { b, run: run3 };
  useEffect5(() => {
    const hear = (e) => {
      const el4 = root.current;
      const d3 = el4?.closest("dialog");
      if (!el4 || e.defaultPrevented || d3 && !d3.open || el4.closest("[hidden]")) return;
      if (commandTyping(e.target) && !(e.target instanceof Element && el4.contains(e.target))) return;
      const c = live3.current.b.groups.flatMap((g) => g.items).find((x) => x.shortcut?.length && commandPressed(x.shortcut, e, apple()));
      if (!c) return;
      e.preventDefault();
      live3.current.run(c);
    };
    addEventListener("keydown", hear);
    return () => removeEventListener("keydown", hear);
  }, [root]);
}
function option2(f, id, on, run3, cx) {
  const c = f.item;
  const keys4 = c.shortcut ?? [];
  const href2 = commandOn(c) ? urlOf(c.tap) : void 0;
  return h(
    href2 ? "a" : "button",
    "cmdo",
    {
      key: c.id,
      id,
      ...href2 ? { href: href2, target: "_blank", rel: "noopener" } : { type: "button" },
      tabIndex: -1,
      role: "option",
      "aria-selected": String(on),
      "aria-disabled": commandOn(c) ? void 0 : "true",
      "aria-keyshortcuts": keys4.length ? kbdAriaShortcuts2(keys4) : void 0,
      "data-action": c.tap ? sends2(c.tap) : void 0,
      onMouseDown: (e) => e.preventDefault(),
      onClick: (e) => (e.preventDefault(), run3(c))
    },
    c.icon?.trim() ? iconTileView(c.icon, null, false, " cmdt") : null,
    h("span", "cmdb", null, label2(f), c.subtitle ? h("span", "cmds", null, c.subtitle) : null),
    c.badge ? tag("cmdbd", c.badge, cx) : null,
    keys4.length ? h("span", "cmdk", null, kbds(keys4, true)) : null
  );
}
function groupsView(seen3, ids3, at3, run3, cx) {
  let n = -1;
  return seen3.map((g, k) => {
    const head7 = `${ids3}-g${k}`;
    const items = g.items.map((f) => {
      n += 1;
      return option2(f, `${ids3}-${n}`, n === at3, run3, cx);
    });
    return h("div", "cmdg", { key: k, role: "group", "aria-labelledby": g.heading ? head7 : void 0 }, g.heading ? h("div", "cmdh", { id: head7, role: "presentation" }, g.heading) : null, ...items);
  });
}
function fieldView(name, ids3, q, at3, type, keyed3) {
  return h("input", "cmdq", {
    type: "text",
    value: q,
    placeholder: name,
    autoComplete: "off",
    spellCheck: false,
    role: "combobox",
    "aria-expanded": "true",
    "aria-controls": `${ids3}-l`,
    "aria-autocomplete": "list",
    "aria-label": name,
    "aria-activedescendant": at3 >= 0 ? `${ids3}-${at3}` : void 0,
    onChange: (e) => type(e.target.value),
    onKeyDown: keyed3
  });
}
function command({ b, hooks: hooks4 }) {
  const cx = useContext12(Cx);
  const ids3 = useId().replace(/:/g, "");
  const root = useRef10(null);
  const [q, setQ] = useState12("");
  const seen3 = useMemo2(() => commandSeen(b.groups, q), [b.groups, q]);
  const order2 = seen3.flatMap((g) => g.items.map((f) => f.item));
  const [at3, setAt] = useState12(() => commandFirst(order2));
  const query = b.query;
  const ask = useMemo2(() => query ? typing((v) => cx.act({ action: query, block: b.id ?? void 0, values: { q: v } }), () => {
  }, 120) : void 0, [query, b.id, cx]);
  const run3 = (c) => {
    if (!commandOn(c) || !c.tap) return;
    const d3 = root.current?.closest("dialog");
    cx.tap(c.tap);
    if (d3?.open) d3.dispatchEvent(new Event("cancel", { cancelable: true }));
  };
  useShortcuts(root, b, run3);
  useEffect5(() => setAt(commandFirst(order2)), [seen3]);
  useEffect5(() => {
    if (at3 >= 0) document.getElementById(`${ids3}-${at3}`)?.scrollIntoView?.({ block: "nearest" });
  }, [at3, ids3]);
  const type = (v) => {
    setQ(v);
    ask?.key(v);
  };
  const keyed3 = (e) => {
    const to2 = commandStep(order2, at3, e.key);
    if (to2 !== null) {
      e.preventDefault();
      setAt(to2);
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      const c = order2[at3];
      if (c) run3(c);
    } else if (e.key === "Escape" && !root.current?.closest("dialog") && q) {
      e.preventDefault();
      type("");
    }
  };
  const name = b.placeholder || "Search commands";
  const groups2 = groupsView(seen3, ids3, at3, run3, cx);
  const field4 = fieldView(name, ids3, q, at3, type, keyed3);
  return h(
    "div",
    "cmd",
    { ...hooks4, ref: root, "data-cmd": `${cx.screen}/${b.id ?? ""}`, "data-query": query ?? void 0 },
    h("div", "cmdf", null, svgIcon("search", "cmdi"), field4),
    h("div", "cmdl", { id: `${ids3}-l`, role: "listbox", "aria-label": name, hidden: seen3.length ? void 0 : true }, ...groups2),
    h("div", "cmde", { role: "status", hidden: seen3.length ? true : void 0 }, emptyView(commandEmpty(b), cx, b.id)),
    b.footer?.length ? h("div", "cmdx", null, ...b.footer.map((f, i) => h("span", "cmdxh", { key: i }, kbds(f.kbd, false), f.label))) : null
  );
}

// react/src/kinds/composer.ts
import { createElement as createElement5, useContext as useContext13, useEffect as useEffect6, useLayoutEffect as useLayoutEffect4, useRef as useRef11, useState as useState13 } from "react";
import { nonce as mint, send as upload } from "./core.js";

// src/core/kind/dictating.ts
var dictated = (typed4, d3) => [typed4.trim(), (d3.heard ?? "").trim()].filter(Boolean).join(" ");
var dictationHeard = (d3) => !!d3.heard?.trim();
var dictationLevel = (d3) => Math.min(1, Math.max(0, d3.level ?? 0));

// react/src/kinds/composer/dictating.ts
function dictating(b, row7, typed4, post2, nonce) {
  const d3 = b.look === "pill" ? b.dictating : null;
  if (!d3) return row7;
  const text5 = dictated(typed4, d3);
  const heard = dictationHeard(d3);
  const halt = () => void post2(d3.stop, { text: text5 });
  const send5 = () => void (heard && post2(d3.send, { text: text5, nonce: nonce() }));
  const key4 = (e) => {
    if (e.key === "Escape") halt();
    else if (e.key === "Enter" && !e.shiftKey) send5();
    else return;
    e.preventDefault();
  };
  const said9 = h("p", "cpd-t", null, ...typed4.trim() ? [h("span", "cpd-f", null, typed4.trim()), " "] : [], h("span", "cpd-h", null, (d3.heard ?? "").trim()));
  const wave = h("span", "cpd-w", { "aria-hidden": "true", style: { "--lv": String(dictationLevel(d3)) } }, ...Array.from({ length: 7 }, (_, i) => h("i", "", { key: i })));
  const stop3 = btn("Stop", "cpd-s", void 0, d3.stop, { "aria-label": "Stop and edit", onClick: halt }, false, void 0, void 0, { kbd: ["Esc"] });
  const go3 = btn("Send", "primary cpd-g", void 0, d3.send, { onClick: send5 }, !heard, void 0, void 0, { kbd: ["\u21A9"] });
  return h("div", "cpd as-surface", { key: "cpd", role: "group", "aria-label": "Dictating", tabIndex: -1, onKeyDown: key4 }, h("div", "cpd-l", null, said9), h("div", "cpd-r", null, wave, stop3, go3));
}

// react/src/kinds/composer.ts
var SAID = { sending: "sending\u2026", sent: "\u2713 sent", failed: "not sent" };
function Pill({ b, post: post2 }) {
  const [, tick4] = useState13(0);
  const [stopping, setStopping] = useState13(false);
  useEffect6(() => {
    const t = setInterval(() => tick4((n) => n + 1), 1e3);
    return () => clearInterval(t);
  }, []);
  const stop3 = b.acts?.["stop"] ?? "";
  const halt = async (e) => {
    e.stopPropagation();
    if (await post2(stop3, {})) setStopping(true);
  };
  if (!navigator.onLine) return h("div", "pill", { onClick: () => tick4((n) => n + 1) }, h("span", "r", null, "offline \xB7 tap to retry"));
  const said9 = stopping ? "stopping\u2026" : `working ${clock(secs(String(b.working?.since)))}`;
  return h("div", "pill", null, figure({ state: "working" }, ""), h("span", "pt", null, said9), stop3 && !stopping ? btn("stop", "bad", void 0, stop3, { onClick: halt }) : null);
}
function queued({ q, text: text5 }, steer, unqueue, post2, edit2) {
  const now2 = btn("send now", "primary", void 0, steer, { onClick: () => void post2(steer, { q }) });
  const rm = btn("remove", "bad", void 0, unqueue, { onClick: () => void post2(unqueue, { q }) });
  return h("div", "qd", { key: `q${q}`, "data-q": String(q) }, h("span", "qt", null, text5), now2, btn("edit", "", void 0, void 0, { onClick: edit2 }), rm);
}
function Attached({ files, drop: drop3 }) {
  const ref3 = useRef11(null);
  useEffect6(() => ref3.current ? scrollFade(ref3.current, "x") : void 0, [files.length]);
  const tile = (a, i) => h("span", `tb ${a.state}`, { key: i }, a.src ? h("img", "", { alt: a.name, src: a.src }) : h("span", "", null, a.name), btn("\xD7", "", void 0, void 0, { "aria-label": `remove ${a.name}`, onClick: () => drop3(a) }));
  return h("div", "th", { ref: ref3 }, ...files.map(tile));
}
function chips3(b, picks, pick2, post2) {
  const all = (b.chips ?? []).map(({ name: n, ...ch }) => {
    const cur = String(picks[n] ?? ch.cur ?? "");
    const opts = [...cur ? [] : [h("option", "", { key: "", value: "" }, n)], ...ch.all.map((o) => h("option", "", { key: o, value: o }, o))];
    const model = b.acts?.["model"];
    const s = !ch.all.length && model ? btn(cur || n, "", void 0, model, { key: n, onClick: () => void post2(model, { open: n }) }) : h("select", "", { key: n, "aria-label": n, value: cur, onChange: (e) => pick2(n, e.target.value) }, ...opts);
    return ch.icon ? h("span", "pkc", { key: n }, h("span", "pki", { "aria-hidden": "true" }, ch.icon), s) : s;
  });
  return all.length ? h("div", "pk", null, ...all) : null;
}
function useSend(b, cx) {
  const [files, setFiles] = useState13([]);
  const live3 = useRef11(files);
  const set = (next) => setFiles(live3.current = next);
  const add = (blobs) => {
    const fresh = blobs.map((blob) => ({ name: blob.name, size: blob.size, mime: blob.type, state: "uploading", part: 0, blob })).slice(0, 10 - live3.current.length);
    set([...live3.current, ...fresh]);
    for (const r of fresh) if (cx.file) upload(r, cx.file, { screen: cx.screen, block: b.id ?? void 0, field: "files" }, () => set([...live3.current]));
  };
  const drop3 = (r) => {
    r.stop?.abort();
    set(live3.current.filter((x) => x !== r));
  };
  return { files, add, drop: drop3, clear: () => set([]) };
}
function useHold(tap, hold) {
  const h5 = useRef11({ held: false, t: 0 });
  const up = () => clearTimeout(h5.current.t);
  const down = () => {
    h5.current.held = false;
    h5.current.t = window.setTimeout(() => {
      h5.current.held = true;
      hold();
    }, 500);
  };
  const onClick = () => {
    if (!h5.current.held) tap();
    h5.current.held = false;
  };
  return { onPointerDown: down, onPointerUp: up, onPointerLeave: up, onContextMenu: (e) => e.preventDefault(), onClick };
}
function plus(b, pick2, took, off2) {
  if (b.add?.menu?.length) return [menu("add", "+", b.add.menu, b.look === "pill" ? "cpa" : "", { block: b.id, said: "More" })];
  return [btn("+", "", void 0, void 0, { "aria-label": "attach", onClick: () => pick2.current?.click() }, off2), h("input", "", { ref: pick2, type: "file", multiple: true, hidden: true, onChange: took })];
}
function composer({ b, hooks: hooks4 }) {
  const cx = useContext13(Cx);
  const act3 = (k) => b.acts?.[k] ?? "";
  const [text5, setText] = useState13("");
  const [picks, setPicks] = useState13({});
  const [q, setQ] = useState13(void 0);
  const [st, setSt] = useState13("");
  const [steering, setSteering] = useState13(false);
  const nonce = useRef11(void 0);
  const { files, add, drop: drop3, clear } = useSend(b, cx);
  const root = useRef11(null);
  const ta = useRef11(null);
  const pick2 = useRef11(null);
  useLayoutEffect4(() => {
    const t = ta.current;
    if (t) t.style.height = "auto";
    if (t) t.style.height = `${t.scrollHeight}px`;
  }, [text5]);
  useEffect6(() => onFill(root.current, (t) => (setText(t), ta.current?.focus())), []);
  const post2 = (action, values4) => cx.act({ action, block: b.id, values: { ...b.values, ...values4 } });
  const send5 = async (steer = false) => {
    const done = files.filter((r) => r.state === "done");
    if (!text5.trim() && !done.length || files.some((r) => r.state === "uploading")) return;
    const queue = !steer && (b.working || q != null) ? act3("queue") : "";
    nonce.current ??= mint();
    const v = { ...picks, text: text5, files: done.map(({ id, name, src }) => ({ id, name, src: src ?? null })), nonce: nonce.current, ...queue && q != null ? { q } : null };
    setSt("sending");
    setSteering(false);
    const ok = await post2(steer ? act3("steer") : queue || b.action, v);
    if (ok) {
      nonce.current = void 0;
      clear();
      setQ(void 0);
      setText("");
      root.current?.dispatchEvent(new CustomEvent("blocks-sent", { bubbles: true }));
    }
    setSt(ok ? "sent" : "failed");
  };
  const key4 = (e) => {
    if (e.key !== "Enter" || !(e.metaKey || e.ctrlKey)) return;
    e.preventDefault();
    void send5();
  };
  const held6 = useHold(() => void send5(), () => b.working && act3("steer") && setSteering(true));
  const edit2 = (x) => () => {
    setQ(x.q);
    setText(x.text);
    nonce.current = void 0;
    ta.current?.focus();
  };
  const said9 = q != null ? "save" : b.working ? "queue" : b.label ?? "";
  const go3 = btn(said9, "primary", void 0, b.action, { "aria-label": said9 || "send", "aria-busy": st === "sending" || void 0, ...held6 });
  const typed4 = (e) => {
    setText(e.target.value);
    nonce.current = void 0;
    if (st === "sent") setSt("");
  };
  const took = (e) => {
    add(Array.from(e.target.files ?? []));
    e.target.value = "";
    nonce.current = void 0;
    setSt("");
  };
  const [caret2] = barSeries(b.caret);
  const row7 = h(
    "div",
    b.look === "pill" ? "cr cpr as-surface" : "cr",
    { key: "cr" },
    ...plus(b, pick2, took, !cx.file),
    h("textarea", "", { ref: ta, name: "text", rows: 1, value: text5, placeholder: b.placeholder ?? "", "aria-label": b.placeholder || "Message", onChange: typed4, onKeyDown: key4, ...caret2 == null ? {} : { style: { caretColor: `var(--cat-${caret2})` } } }),
    go3,
    b.working && steering ? btn("steer", "", void 0, void 0, { onClick: () => void send5(true) }) : null
  );
  const retry = st === "failed" ? [" ", btn("retry", "bad", void 0, void 0, { onClick: () => void send5() })] : [];
  const status3 = st ? h("p", `cs ${st === "failed" ? "r" : "m"}`, null, SAID[st] ?? "", ...retry) : null;
  const top4 = [b.working ? createElement5(Pill, { key: "pill", b, post: post2 }) : null, ...(b.queued ?? []).map((x) => queued(x, act3("steer"), act3("unqueue"), post2, edit2(x))), files.length ? createElement5(Attached, { key: "th", files, drop: drop3 }) : null, status3];
  const chose = (n, v) => act3("model") ? void post2(act3("model"), { [n]: v }) : setPicks((p) => ({ ...p, [n]: v }));
  const main = dictating(b, row7, text5, post2, () => nonce.current ??= mint());
  return h("div", "cmp", { ...hooks4, ref: root, "data-id": b.id ?? "" }, ...top4, main, chips3(b, picks, chose, post2));
}

// react/src/kinds/config.ts
import { createElement as createElement24, useContext as useContext17, useEffect as useEffect12, useRef as useRef23, useState as useState27 } from "react";
import { formFields as formFields2, groupKey as groupKey3 } from "./core.js";

// react/src/save.ts
import { useEffect as useEffect7, useRef as useRef12, useState as useState14 } from "react";

// src/core/kind/form.ts
var SAID2 = { dirty: "Unsaved changes", saving: "Saving\u2026", saved: "Saved", conflict: "Not saved: changed elsewhere, reload to see it" };
var said3 = (s) => s ? SAID2[s] ?? s : "";

// react/src/save.ts
function useAutosave(a, cx, block, values4) {
  const [state3, set] = useState14(a?.state ?? null);
  const now2 = useRef12(state3);
  const latest = useRef12({ cx, values: values4 });
  latest.current = { cx, values: values4 };
  const timer = useRef12(void 0);
  const go3 = (s) => {
    now2.current = s;
    set(s);
  };
  useEffect7(() => go3(a?.state ?? null), [a?.state, a?.version]);
  useEffect7(() => () => clearTimeout(timer.current), []);
  if (!a) return [null, () => {
  }];
  const send5 = () => {
    go3("saving");
    const v = { ...latest.current.values(), ...a.version != null ? { version: a.version } : {} };
    void latest.current.cx.act({ action: a.action, block, values: v }).catch(() => false).then((ok) => now2.current === "saving" && go3(ok ? "saved" : "conflict"));
  };
  const edited2 = () => {
    if (now2.current === "conflict") return;
    go3("dirty");
    clearTimeout(timer.current);
    timer.current = setTimeout(send5, a.wait ?? 800);
  };
  return [h("p", "save", { role: "status", "data-state": state3 ?? "" }, said3(state3)), edited2];
}

// react/src/kinds/form.ts
import { createElement as createElement23, isValidElement, useContext as useContext16, useEffect as useEffect11, useRef as useRef22, useState as useState26 } from "react";
import { defaultNote, fill as fill10, formColumns, formFields, groupKey as groupKey2, haptic as haptic5, isChanged, lit } from "./core.js";

// react/src/fields/_view.ts
var word5 = (c, key4) => words[key4]?.[c.locale.lang === "th" ? 1 : 0] ?? "";

// react/src/fields/_rich.ts
import { useLayoutEffect as useLayoutEffect5, useRef as useRef13 } from "react";

// src/core/field/rich.ts
function marked(t, open2, close3 = open2) {
  const start2 = t.start + open2.length;
  const end = t.end + open2.length;
  return { value: t.value.slice(0, t.start) + open2 + t.value.slice(t.start, t.end) + close3 + t.value.slice(t.end), start: start2, end };
}
var ITEM = /^(\s*)(?:[-*+]|\d+[.)])\s+/;
function listed(t, numbered) {
  return lines(t, (line5, i) => line5.replace(ITEM, "$1").replace(/^(\s*)/, `$1${numbered ? `${i + 1}. ` : "- "}`));
}
function plain(t) {
  return lines(t, (line5) => line5.replace(ITEM, "$1").replace(/<\/?ins>|\*\*|~~|\*/g, ""));
}
function lines(t, f) {
  const from = t.start > 0 ? t.value.lastIndexOf("\n", t.start - 1) + 1 : 0;
  const stop3 = t.value.indexOf("\n", t.end);
  const to2 = stop3 < 0 ? t.value.length : stop3;
  const out2 = t.value.slice(from, to2).split("\n").map(f).join("\n");
  return { value: t.value.slice(0, from) + out2 + t.value.slice(to2), start: from, end: from + out2.length };
}

// react/src/fields/_rich.ts
var tools = [
  ["bold", "B", (v) => marked(v, "**")],
  ["italic", "I", (v) => marked(v, "*")],
  ["underline", "U", (v) => marked(v, "<ins>", "</ins>")],
  ["bullets", "\u2022", (v) => listed(v, false)],
  ["numbers", "1.", (v) => listed(v, true)],
  ["plain", "\u232B", plain]
];
var listTag = (match) => {
  if (!match) return "p";
  return match[1] ? "ul" : "ol";
};
function formatted(value7, locale) {
  const output = [];
  let group3 = "";
  let items = [];
  const flush = () => {
    if (items.length) output.push(h(group3, "", null, ...items));
    items = [];
  };
  for (const line5 of value7.split("\n")) {
    const match = /^\s*(?:([-*+])|\d+[.)])\s+(.*)$/.exec(line5);
    const tag2 = listTag(match);
    if (tag2 !== group3 || !line5.trim()) flush();
    group3 = tag2;
    if (!line5.trim()) continue;
    const pieces = (match?.[2] ?? line5).split(/(<ins>.*?<\/ins>|\*\*[^*]+\*\*|\*[^*]+\*)/g).flatMap((s, i) => {
      if (i % 2 === 0 || s.startsWith("**")) return md(s, false, locale.lang === "th");
      const under2 = s.startsWith("<ins>");
      return [h(under2 ? "ins" : "i", "", null, ...md(under2 ? s.slice(5, -6) : s.slice(1, -1), false, locale.lang === "th"))];
    });
    if (match) items.push(h("li", "", null, ...pieces));
    else {
      if (items.length) items.push(h("br", "", null));
      items.push(...pieces);
    }
  }
  flush();
  return h("div", "rtv", null, ...output);
}
function Editor({ locale, attrs, value: value7, put, rich, hidden: hidden4 }) {
  const ref3 = useRef13(null);
  const selection = useRef13(null);
  useLayoutEffect5(() => {
    const e = ref3.current;
    if (!e || hidden4) return;
    const at3 = selection.current;
    if (at3) {
      e.focus();
      e.setSelectionRange(at3.start, at3.end);
      selection.current = null;
    }
    e.style.height = "auto";
    if (e.offsetHeight) e.style.height = `${Math.min(e.scrollHeight + e.offsetHeight - e.clientHeight, e.offsetHeight * 2)}px`;
  }, [value7, hidden4]);
  const bar6 = rich ? h("span", "rtb", { role: "toolbar", "aria-label": word5({ locale }, "format") }, ...tools.map(([key4, face7, edit2]) => h("button", `rtk rt-${key4}`, {
    type: "button",
    key: key4,
    "aria-label": word5({ locale }, key4),
    onMouseDown: (e) => e.preventDefault(),
    onClick: () => {
      const t = ref3.current;
      if (!t) return;
      const result = edit2({ value: value7, start: t.selectionStart, end: t.selectionEnd });
      if (t.maxLength >= 0 && result.value.length > t.maxLength) return;
      selection.current = result;
      put(result.value);
    }
  }, face7))) : null;
  return h("span", "ml rt", { hidden: hidden4 }, bar6, h("textarea", "", { ...attrs, value: value7, ref: ref3, onChange: (e) => put(e.target.value) }));
}

// react/src/fields/text.ts
import { createElement as createElement7, useEffect as useEffect8, useLayoutEffect as useLayoutEffect6, useRef as useRef14, useState as useState16 } from "react";
import { caret, codeDigits, grouped as grouped2, kept as kept2, ungrouped } from "./core.js";

// react/src/fields/_input.ts
import { createElement as createElement6, useState as useState15 } from "react";
var affixId = (key4, name, side2) => `fda-${`${key4}${name}`.replace(/[^A-Za-z0-9_-]/g, "-")}-${side2}`;
function focusFrame(e) {
  const target2 = e.target;
  if (!(target2 instanceof Element) || target2.tagName === "INPUT" || target2.closest("button")) return;
  const i = e.currentTarget.querySelector("input");
  if (!i) return;
  e.preventDefault();
  i.focus();
}
function affixPair(x, c, attrs, hideSuf = false) {
  const pre = affixMeta(x.prefix, "pre", affixId(c.key, x.name, "pre"));
  const suf = affixMeta(x.suffix, "suf", affixId(c.key, x.name, "suf"), hideSuf);
  const ids3 = [typeof attrs["aria-describedby"] === "string" ? attrs["aria-describedby"] : "", pre.describedBy ?? "", suf.describedBy ?? ""].filter(Boolean).join(" ");
  const kbd = suf.keyShortcuts ?? pre.keyShortcuts;
  return {
    pre: pre.node,
    suf: suf.node,
    attrs: {
      ...attrs,
      ...ids3 ? { "aria-describedby": ids3 } : null,
      ...kbd ? { "aria-keyshortcuts": kbd } : null
    }
  };
}
function input(x, c, attrs, password, placeholder) {
  const kb = x.keyboard ?? "default";
  const was = password ? "" : String(x.value ?? "");
  const own5 = { type: password ? "password" : kb === "url" ? "url" : "text", inputMode: kb === "default" ? void 0 : kb === "number" ? "decimal" : "url" };
  const draft = password ? void 0 : c.key + x.name;
  const value7 = c.value == null ? "" : String(c.value);
  return createElement6("input", { ...attrs, ...own5, value: value7, placeholder, autoComplete: "off", "data-was": was, "data-draft": draft, onChange: (e) => c.put(e.target.value) });
}
function Copy({ text: text5, c }) {
  const [said9, say2] = useState15(false);
  const copy = () => void navigator.clipboard?.writeText(text5).then(() => {
    say2(true);
    setTimeout(() => say2(false), 1500);
  });
  return h("button", "fet", { type: "button", onClick: copy }, h("span", "as-button-label", null, word5(c, said9 ? "copied" : "copy")));
}
var edged = (t, text5, c, pre, suf, invalid, ...tools3) => h("span", "fed", { "aria-invalid": invalid, onMouseDown: focusFrame }, pre, t, suf, ...tools3, text5 !== null ? createElement6(Copy, { text: text5, c }) : null);

// react/src/fields/text.ts
function Box({ x, c, attrs, lines: lines4 }) {
  const [preview, setPreview] = useState16(false);
  const t = useRef14(null);
  const value7 = c.value == null ? "" : String(c.value);
  useLayoutEffect6(() => {
    const e = t.current;
    if (!e) return;
    const grow2 = () => {
      e.style.height = "auto";
      if (!e.offsetHeight) return false;
      e.style.height = `${Math.min(e.scrollHeight + e.offsetHeight - e.clientHeight, e.offsetHeight * 2)}px`;
      return true;
    };
    if (grow2() || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(() => {
      if (grow2()) observer.disconnect();
    });
    observer.observe(e);
    return () => observer.disconnect();
  }, [value7, lines4]);
  const own5 = { ref: t, rows: Math.max(1, lines4), maxLength: x.max ?? void 0, value: value7, placeholder: x.placeholder ?? "", autoComplete: "off", "data-was": String(x.value ?? ""), "data-draft": c.key + x.name };
  if (x.rich || x.preview) {
    if (x.rich && x.enabled === false) return h("span", "ml rt", null, formatted(value7, c.locale));
    const tabs = x.preview ? h(
      "span",
      "sgt rtp",
      { role: "radiogroup", "aria-label": x.label ?? x.name },
      ...["write", "preview"].map((key4) => h("label", "", { key: key4 }, h("input", "", { type: "radio", name: `${c.key}${x.name}~view`, value: key4, checked: preview === (key4 === "preview"), onChange: () => setPreview(key4 === "preview") }), h("span", "", null, word5(c, key4))))
    ) : null;
    return h(
      "span",
      "ml rt",
      null,
      tabs,
      createElement7(Editor, { locale: c.locale, attrs: { ...attrs, ...own5, "aria-label": x.label ?? x.name }, value: value7, put: c.put, rich: !!x.rich, hidden: preview }),
      preview ? formatted(value7, c.locale) : null,
      x.max == null ? null : h("span", "mc", null, `${value7.length}/${String(x.max)}`)
    );
  }
  const typed4 = (e) => c.put(e.target.value);
  return h(
    "span",
    "ml",
    { "aria-invalid": attrs["aria-invalid"] },
    h("textarea", "", { ...attrs, ...own5, onChange: typed4, onInput: () => t.current?.scrollIntoView({ block: "nearest" }) }),
    x.max == null ? null : h("span", "mc", null, `${value7.length}/${String(x.max)}`)
  );
}
function Money({ x, c, attrs, code: code2 }) {
  const t = useRef14(null);
  const at3 = useRef14(null);
  const value7 = grouped2(c.value == null ? "" : String(c.value));
  useLayoutEffect6(() => {
    if (at3.current != null) t.current?.setSelectionRange(at3.current, at3.current);
    at3.current = null;
  }, [value7]);
  const typed4 = (e) => {
    const i = e.target;
    const shown9 = grouped2(i.value);
    at3.current = caret(shown9, kept2(i.value, i.selectionStart ?? i.value.length));
    c.put(shown9);
  };
  const { "aria-invalid": bad, ...own5 } = attrs;
  const pair2 = affixPair({ name: x.name, suffix: x.suffix }, c, own5);
  const box4 = { ...pair2.attrs, "aria-invalid": bad, ref: t, type: "text", inputMode: "decimal", value: value7, placeholder: x.placeholder ?? "", autoComplete: "off", "data-was": grouped2(String(x.value ?? "")), "data-draft": c.key + x.name, onChange: typed4 };
  if (!pair2.suf) return h("span", "cur", { "aria-invalid": bad }, h("span", "cuc", null, code2), h("input", "", box4));
  return h("span", "fed cur", { "aria-invalid": bad, onMouseDown: focusFrame }, h("span", "cuc", null, code2), h("input", "", box4), pair2.suf);
}
function Code({ x, c, attrs, count }) {
  const len = Math.max(1, count);
  const [focused, setFocused] = useState16(false);
  const value7 = codeDigits(c.value == null ? "" : String(c.value), len);
  const prev = useRef14(value7);
  const pending = useRef14(null);
  useEffect8(() => {
    prev.current = value7;
    if (pending.current !== null && pending.current === value7) {
      const to2 = pending.current;
      pending.current = null;
      if (c.submit) c.submit(to2);
      else c.send?.(to2);
    }
  }, [value7]);
  const apply = (raw) => {
    const next = codeDigits(raw, len);
    c.put(next);
    const filled2 = next.length === len && next !== prev.current;
    prev.current = next;
    if (filled2) pending.current = next;
  };
  const onPaste = (e) => {
    const pasted = e.clipboardData?.getData("text");
    if (pasted == null) return;
    e.preventDefault();
    const i = e.currentTarget;
    const digits = codeDigits(pasted, len);
    const start2 = i.selectionStart ?? value7.length;
    const end = i.selectionEnd ?? value7.length;
    apply(digits.length >= len ? digits : value7.slice(0, start2) + digits + value7.slice(end));
  };
  const { "aria-invalid": bad, ...own5 } = attrs;
  const at3 = Math.min(value7.length, len - 1);
  const cells = Array.from({ length: len }, (_, i) => h("span", focused && i === at3 ? "otc on" : "otc", { key: i }, value7[i] ?? ""));
  const box4 = {
    ...own5,
    type: "text",
    inputMode: "numeric",
    autoComplete: "one-time-code",
    pattern: "[0-9]*",
    value: value7,
    "data-was": codeDigits(String(x.value ?? ""), len),
    "data-draft": c.key + x.name,
    onChange: (e) => apply(e.target.value),
    onPaste,
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false)
  };
  return h("span", "otp", { "data-code": String(len), "aria-invalid": bad }, h("span", "otb", { "aria-hidden": "true" }, ...cells), h("input", "", box4));
}
var text2 = {
  draw: (x, c, attrs) => {
    if (x.code != null && x.code > 0) return createElement7(Code, { x, c, attrs, count: x.code });
    if (x.currency) return createElement7(Money, { x, c, attrs, code: x.currency });
    if (x.lines != null) return createElement7(Box, { x, c, attrs, lines: x.lines });
    const pair2 = affixPair(x, c, attrs);
    const one = input(x, c, pair2.attrs, false, x.placeholder ?? "");
    const kept4 = String(x.value ?? "");
    const copy = x.enabled === false && kept4 ? kept4 : null;
    return copy !== null || pair2.pre || pair2.suf ? edged(one, copy, c, pair2.pre, pair2.suf, attrs["aria-invalid"]) : one;
  },
  sent: (x, v) => {
    if (x.code != null && x.code > 0) return codeDigits(v == null ? "" : String(v), Math.max(1, x.code));
    return x.currency ? ungrouped(v == null ? "" : String(v)) ?? void 0 : v;
  }
};

// react/src/fields/cascader.ts
import { createElement as createElement8, useState as useState17 } from "react";
import { casColumns, casEnds, casFound, casLabels, casOpens, casSearched, casSeparator, fill as fill3 } from "./core.js";
function row2(b, o, at3, on, text5) {
  const path3 = [...at3, o.value];
  const pick2 = b.value.join("\0") === path3.join("\0");
  const click = () => {
    if (o.disabled) return;
    if (!casOpens(o)) return b.commit(path3, true);
    b.setTrail(path3);
    if (casEnds(b.x, o)) b.commit(path3, false);
  };
  const cls = ["cso", on ? "on" : "", pick2 ? "pick" : ""].filter(Boolean).join(" ");
  return h("div", cls, { key: path3.join("/"), role: "option", tabIndex: -1, "aria-selected": String(on), "aria-disabled": o.disabled ? "true" : void 0, onClick: click }, h("span", "", null, text5), casOpens(o) ? h("span", "csv", null, "\u203A") : null);
}
function lists(b) {
  const { x, c, q, sep, trail: trail3 } = b;
  if (q.trim()) {
    const hits3 = casFound(x, q);
    if (!hits3.length) return [h("p", "csz", { key: "none" }, word5(c, "casNone"))];
    return [h("div", "csl wide", { key: "hits", role: "listbox" }, ...hits3.map((p) => row2(b, { value: p.values[p.values.length - 1] ?? "", label: "" }, p.values.slice(0, -1), false, p.labels.join(sep))))];
  }
  return casColumns(x, trail3).map((level2, n) => {
    const at3 = trail3.slice(0, n);
    return h("div", "csl", { key: `c${n}`, role: "listbox", "aria-label": [x.label ?? x.name, ...casLabels(x, at3)].join(sep) }, ...level2.map((o) => row2(b, o, at3, trail3[n] === o.value, o.label)));
  });
}
function keyed(b, e) {
  const at3 = e.target instanceof HTMLElement && e.target.classList.contains("cso") ? e.target : null;
  const k = e.key;
  if (k === "Escape") b.setOpen(false);
  else if (at3 && (k === "ArrowDown" || k === "ArrowUp")) {
    const next = k === "ArrowDown" ? at3.nextElementSibling : at3.previousElementSibling;
    if (next instanceof HTMLElement) next.focus();
  } else if (at3 && (k === "Enter" || k === " " || k === "ArrowRight" && at3.querySelector(".csv"))) at3.click();
  else if (k === "ArrowLeft" && b.trail.length && !b.q.trim()) b.setTrail(b.trail.slice(0, -1));
  else return false;
  return true;
}
function menu2(b, id, open2, find4) {
  const { x, c, q, sep, trail: trail3 } = b;
  if (!open2) return h("div", "csm", { id, role: "group", "aria-label": x.label ?? x.name, hidden: true }, h("div", "csh", null), find4, h("div", "csc", null), h("div", "csf", null));
  const up = casLabels(x, trail3);
  const back2 = h("button", "csb", { type: "button", hidden: !trail3.length || !!q.trim(), "aria-label": word5(c, "casBack"), onClick: () => b.setTrail(trail3.slice(0, -1)) }, `\u2039 ${up[up.length - 2] ?? word5(c, "casBack")}`);
  const pick2 = h("button", "csk", { type: "button", hidden: !x.change_on_select || !trail3.length, onClick: () => b.commit(trail3, true) }, fill3(word5(c, "casSelect"), { path: up.join(sep) }));
  return h("div", "csm", { id, role: "group", "aria-label": x.label ?? x.name, hidden: !open2 }, h("div", "csh", null, back2, h("span", "csn", null, up[up.length - 1] ?? x.label ?? x.name)), find4, h("div", "csc", null, ...lists(b)), h("div", "csf", null, pick2));
}
function Cascade({ x, c, attrs }) {
  const [value7, setValue] = useState17(x.value ?? []);
  const [trail3, setTrail] = useState17(value7);
  const [q, setQ] = useState17("");
  const [open2, setOpen] = useState17(false);
  const commit = (path3, close3) => {
    setValue(path3);
    c.hold(path3, { up: 0, failed: 0 });
    if (close3) setOpen(false);
  };
  const b = { x, c, value: value7, trail: trail3, q, sep: casSeparator(x), commit, setTrail, setOpen };
  const id = `${c.key + x.name}:menu`;
  const labels = casLabels(x, value7);
  const shown9 = labels.length ? labels.flatMap((l, n) => [n ? h("span", "css", { key: `s${n}` }, b.sep) : null, h("span", n === labels.length - 1 ? "csn" : "csa", { key: `l${n}` }, l)]) : [h("span", "csa", { key: "e" }, x.placeholder ?? word5(c, "casPick"))];
  const find4 = casSearched(x) ? h("input", "csq", { type: "search", value: q, placeholder: word5(c, "casFind"), "aria-label": word5(c, "casFind"), autoComplete: "off", onChange: (e) => setQ(e.target.value) }) : null;
  const keys4 = (e) => keyed(b, e) && (e.preventDefault(), e.stopPropagation());
  const face7 = h("button", "cst", { type: "button", disabled: attrs["disabled"], role: "combobox", "aria-haspopup": "listbox", "aria-expanded": String(open2), "aria-controls": id, "aria-label": x.label ?? x.name, "aria-description": attrs["aria-description"], onClick: () => (setTrail(value7), setQ(""), setOpen(!open2)) }, h("span", "csp", null, ...shown9), h("span", "csv", { "aria-hidden": "true" }, "\u25BE"));
  const clear = x.clear && value7.length ? h("button", "csx", { type: "button", "aria-label": word5(c, "clear"), onClick: () => commit([], true) }, "\u2715") : null;
  const held6 = createElement8("input", { type: "hidden", hidden: true, value: JSON.stringify(value7), "data-draft": c.key + x.name, "data-was": JSON.stringify(x.value ?? []) });
  return h("span", "cs", { "data-field": x.name, "aria-invalid": attrs["aria-invalid"], onKeyDown: keys4 }, face7, clear, held6, menu2(b, id, open2, find4), x.error ? h("span", "fe", null, x.error) : null);
}
var cascader = {
  row: " cd",
  group: () => true,
  draw: (x, c, attrs) => createElement8(Cascade, { x, c, attrs }),
  sent: (x) => x.value ?? []
};

// react/src/fields/colour.ts
import { createElement as createElement9 } from "react";
import { swatches } from "./core.js";
var colour3 = {
  row: " co",
  group: () => true,
  draw(x, c, attrs) {
    const now2 = typeof c.value === "string" ? c.value : x.value ?? "";
    const { "aria-invalid": bad, ...each } = attrs;
    const sw = ([k, n]) => h("label", "", { key: n, style: { "--sw": `var(--cat-${k})` } }, createElement9("input", { ...each, type: "radio", value: n, checked: n === now2, "aria-label": n, onChange: () => c.put(n) }));
    return h("span", "swb", { "aria-invalid": bad }, h("span", "sw", { role: "radiogroup", "aria-label": x.label ?? x.name }, ...swatches(x).map(sw)), x.error ? h("span", "fe", null, x.error) : null);
  },
  sent: (x, v) => typeof v === "string" && v ? v : x.value ?? void 0
};

// react/src/fields/date.ts
import { createElement as createElement10, useState as useState18 } from "react";
import { dayClicked, dayGrid, dayShown, dayStart, daySpan, fill as fill4, monthHeading, monthOf, presetLabel, presetSpan } from "./core.js";
var day2 = (x, c, attrs, value7, was, put) => {
  const face7 = h("span", value7 ? "dtv" : "dtv none", { "aria-hidden": "true" }, value7 ? dayShown(value7, c.locale) : word5(c, "day"));
  const at3 = { type: "date", min: x.min ?? void 0, max: x.max ?? void 0, value: value7, "data-was": was, "data-draft": c.key + x.name };
  const i = createElement10("input", { ...attrs, ...at3, onClick: (e) => e.currentTarget.showPicker(), onChange: (e) => put(e.target.value) });
  return h("span", "dtf", { "aria-invalid": attrs["aria-invalid"] }, face7, i);
};
var ends = (v) => {
  const [a = "", b = ""] = v.split("/");
  return a && b ? [a, b] : null;
};
function Range({ x, c, attrs }) {
  const value7 = typeof c.value === "string" ? c.value : dayStart(x, c.locale);
  const [open2, setOpen] = useState18(false);
  const [first3, setFirst] = useState18("");
  const [pending, setPending] = useState18(null);
  const w2 = (k) => word5(c, k);
  const e = ends(value7);
  const span3 = (p) => presetSpan(p, c.locale.today, x.min, x.max)?.join("/");
  const commit = (v) => (c.put(v), setPending(null), setOpen(false));
  const toggle3 = () => {
    setPending(null);
    setFirst(monthOf(e?.[0] ?? c.locale.today ?? x.min ?? x.max ?? "", 0) ?? "");
    setOpen(!open2);
  };
  const shown9 = e ? `${dayShown(e[0], c.locale)} \u2013 ${dayShown(e[1], c.locale)}` : w2("day");
  const tag2 = (x.presets ?? []).find((p) => span3(p) === value7);
  const cell4 = (d3, n) => {
    if (!d3) return h("span", "", { key: `b${n}` });
    const cap = pending ? d3 === pending : !!e && (d3 === e[0] || d3 === e[1]);
    const inside = !pending && !!e && e[0] < d3 && d3 < e[1];
    const cls = ["dd", cap ? "cap" : "", inside ? "in" : "", d3 === c.locale.today ? "now" : ""].filter(Boolean).join(" ");
    const click = () => {
      const got = dayClicked(pending, d3);
      if (got.range) commit(got.range);
      else setPending(got.pending);
    };
    return h("button", cls, { key: d3, type: "button", "aria-label": dayShown(d3, c.locale), "aria-pressed": String(cap || inside), disabled: !!x.min && d3 < x.min || !!x.max && d3 > x.max, onClick: click }, String(Number(d3.slice(8))));
  };
  const arrow = (on, glyph3, k, by) => h("button", "dtn", { type: "button", hidden: !on, "aria-label": w2(k), onClick: () => setFirst(monthOf(first3, by) ?? first3) }, glyph3);
  const month = (start2, prev, next) => h(
    "div",
    "dtmo",
    { key: start2 },
    h("div", "dth", null, arrow(prev, "\u2039", "dtPrev", -1), h("span", "", null, monthHeading(start2, c.locale)), arrow(next, "\u203A", "dtNext", 1)),
    h("div", "dtw", { "aria-hidden": "true" }, ...w2("dtWeek").split(" ").map((d3, n) => h("span", "", { key: n }, d3))),
    h("div", "dtd", null, ...dayGrid(start2).map(cell4))
  );
  const rail2 = h("div", "dtps", { hidden: !x.presets?.length }, ...(x.presets ?? []).map((p, n) => h("button", "dtp", { key: n, type: "button", "aria-pressed": String(span3(p) === value7), disabled: span3(p) == null, onClick: () => commit(span3(p) ?? "") }, presetLabel(p, w2))));
  const said9 = e ? `${shown9} \xB7 ${fill4(w2("dtDays"), { n: daySpan(e[0], e[1]) })}` : "";
  const foot3 = h("div", "dtx", null, h("span", "dto", null, said9), h("button", "dtk", { type: "button", disabled: !e, onClick: () => commit("") }, w2("dtClear")), h("button", "dtk done", { type: "button", onClick: () => setOpen(false) }, w2("dtDone")));
  const pop2 = open2 && first3 ? h("div", "dtm", { role: "dialog", "aria-label": x.label ?? x.name, onKeyDown: (k) => k.key === "Escape" && setOpen(false) }, rail2, h("div", "dtb", null, h("div", "dtc", null, month(first3, true, false), month(monthOf(first3, 1) ?? first3, false, true)), foot3)) : h("div", "dtm", { role: "dialog", "aria-label": x.label ?? x.name, hidden: true });
  const face7 = h("button", "dtt", { type: "button", disabled: attrs["disabled"], "aria-haspopup": "dialog", "aria-expanded": String(open2), "aria-label": x.label ?? x.name, "aria-invalid": attrs["aria-invalid"], "aria-description": attrs["aria-description"], onClick: toggle3 }, h("span", e ? "dtv" : "dtv none", null, shown9), tag2 ? h("span", "dtg", null, presetLabel(tag2, w2)) : null, h("span", "csv", { "aria-hidden": "true" }, "\u25BE"));
  const held6 = createElement10("input", { type: "hidden", hidden: true, name: x.name, value: value7, "data-was": dayStart(x, c.locale), "data-draft": c.key + x.name });
  return h("span", "dtq", { "data-field": x.name, "aria-invalid": attrs["aria-invalid"] }, face7, held6, pop2, x.error ? h("span", "fe", null, x.error) : null);
}
var date = {
  row: " dt",
  group: (x) => !!x.range,
  draw(x, c, attrs) {
    if (x.range) return createElement10(Range, { x, c, attrs });
    const start2 = dayStart(x, c.locale);
    const now2 = typeof c.value === "string" ? c.value : start2;
    return day2(x, c, attrs, now2, start2, (v) => c.put(v));
  },
  sent: (x, v, locale) => typeof v === "string" ? v : dayStart(x, locale)
};

// react/src/fields/number.ts
import { createElement as createElement11, useState as useState19 } from "react";
import { fill as fill5, numCan, numCommitted, numKeyed, numShown, numStepped } from "./core.js";
function held2(x, v) {
  if (typeof v === "number") return v;
  return v === "" ? null : x.value ?? null;
}
function Stepper({ x, c, attrs }) {
  const now2 = held2(x, c.value);
  const [text5, setText] = useState19(null);
  const label6 = x.label ?? x.name;
  const off2 = x.disabled === true || attrs["disabled"] === true;
  const still4 = off2 || x.read_only === true;
  const put = (n) => (setText(null), c.put(n ?? ""));
  const commit = () => {
    const n = text5 == null ? now2 : numCommitted(x, text5, now2);
    if (n === now2) setText(null);
    else put(n);
  };
  const base = now2 ?? x.min ?? 0;
  const cap = (up) => h("button", "nb", { type: "button", disabled: still4 || !numCan(x, base, up), "aria-label": fill5(word5(c, up ? "numInc" : "numDec"), { label: label6 }), onClick: () => put(numStepped(x, base, up ? 1 : -1)) }, up ? "+" : "\u2212");
  const keys4 = (e) => {
    const n = still4 ? null : numKeyed(x, e.key, e.shiftKey, base);
    if (n != null) {
      e.preventDefault();
      put(n);
    } else if (e.key === "Enter") commit();
  };
  const own5 = {
    type: "text",
    inputMode: x.precision === 0 ? "numeric" : "decimal",
    autoComplete: "off",
    role: "spinbutton",
    value: text5 ?? (now2 == null ? "" : numShown(x, now2)),
    placeholder: x.placeholder ?? void 0,
    disabled: off2,
    readOnly: x.read_only === true,
    required: x.required === true,
    "aria-label": label6,
    "aria-valuemin": x.min ?? void 0,
    "aria-valuemax": x.max ?? void 0,
    "aria-valuenow": now2 ?? void 0,
    "aria-required": x.required ? "true" : void 0,
    "aria-readonly": x.read_only ? "true" : void 0,
    "data-was": x.value == null ? "" : numShown(x, x.value),
    "data-draft": c.key + x.name,
    onChange: (e) => setText(e.target.value),
    onBlur: commit,
    onKeyDown: keys4
  };
  const affix = (t) => t ? h("span", "nx", null, t) : null;
  const well = h("span", "nw", null, affix(x.prefix), createElement11("input", { ...attrs, ...own5 }), affix(x.suffix));
  return h("span", "nmf", { "data-field": x.name, "aria-invalid": attrs["aria-invalid"] }, h("span", off2 ? "num off" : "num", null, cap(false), well, cap(true)), x.error ? h("span", "fe", null, x.error) : null);
}
var number2 = {
  row: " nm",
  group: () => true,
  draw: (x, c, attrs) => createElement11(Stepper, { x, c, attrs }),
  sent: (x, v) => held2(x, v) ?? void 0
};

// react/src/fields/picker.ts
import { createElement as createElement12 } from "react";
import { choices, searched, segments } from "./core.js";

// react/src/fields/_combo.ts
import { useContext as useContext14, useRef as useRef15, useState as useState20 } from "react";
import { fill as fill6, shortlist, typing as typing2 } from "./core.js";
function useCombo(x, c) {
  const cx = useContext14(Cx);
  const multi = !!x.multi;
  const value7 = c.value == null ? String(x.value ?? "") : String(c.value);
  const [picked3, setPicked] = useState20(x.values ?? []);
  const [text5, setText] = useState20(multi ? "" : value7);
  const [q, setQ] = useState20("");
  const [at3, setAt] = useState20(-1);
  const [open2, setOpen] = useState20(false);
  const [busy2, setBusy] = useState20(false);
  const ask = useRef15(x.query);
  ask.current = x.query;
  const sender = useRef15(null);
  const send5 = sender.current ??= typing2((s) => ask.current && cx.act({ action: ask.current, values: { [x.name]: s } }), setBusy);
  const { hits: hits3, add } = shortlist(x, q, picked3);
  const rows5 = [...hits3, ...add == null ? [] : [add]];
  const on = Math.min(at3, rows5.length - 1);
  const keep2 = (next) => (setPicked(next), c.hold(next, { up: 0, failed: 0 }));
  const pick2 = (o) => {
    setQ("");
    setAt(-1);
    if (multi) return keep2([...picked3, o]), setText("");
    c.put(o);
    setText(o);
    setOpen(false);
  };
  const drop3 = (o) => keep2(picked3.filter((p) => p !== o));
  const keys4 = (e) => {
    const k = e.key;
    if (k === "ArrowDown" || k === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setAt(rows5.length ? (on + (k === "ArrowDown" ? 1 : rows5.length - 1)) % rows5.length : -1);
    } else if (k === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      const o = rows5[on];
      if (open2 && on >= 0 && o != null) pick2(o);
    } else if (k === "Escape" && open2) {
      e.preventDefault();
      if (!multi) setText(value7);
      setOpen(false);
      setAt(-1);
    } else if (k === "Backspace" && multi && !text5 && picked3.length) drop3(picked3[picked3.length - 1] ?? "");
  };
  const typed4 = (t) => (setText(t), setQ(t), setAt(0), setOpen(true), send5.key(t));
  const focus = () => (setQ(multi || text5 !== value7 ? text5 : ""), setOpen(true));
  const blur = () => (multi || setText(value7), setOpen(false), setAt(-1));
  return { multi, value: value7, picked: picked3, text: text5, open: open2, busy: busy2, hits: hits3, rows: rows5, on, pick: pick2, drop: drop3, keys: keys4, typed: typed4, focus, blur };
}
function Combo({ x, c, attrs }) {
  const s = useCombo(x, c);
  const w2 = (k) => word5(c, k);
  const id = `${c.key + x.name}:list`;
  const chip3 = (o) => h("span", "chip", { key: o }, h("span", "", null, o), h("button", "cbx", { type: "button", "aria-label": fill6(w2("pickDrop"), { x: o }), onClick: () => s.drop(o) }));
  const add = (n) => n === s.hits.length;
  const row7 = (o, n) => h("div", [add(n) ? "add" : "", n === s.on ? "on" : ""].filter(Boolean).join(" "), { key: `${n}:${o}`, id: `${id}:${n}`, role: "option", "aria-selected": String(n === s.on), onMouseDown: (e) => e.preventDefault(), onClick: () => s.pick(o) }, add(n) ? fill6(w2("pickAdd"), { q: o }) : o);
  const own5 = { name: `${x.name}:q`, value: s.text, placeholder: w2("pickFind"), autoComplete: "off", disabled: attrs["disabled"], role: "combobox", "aria-label": x.label ?? x.name, "aria-autocomplete": "list", "aria-description": attrs["aria-description"] };
  const live3 = { "aria-expanded": String(s.open), "aria-controls": id, "aria-activedescendant": s.open && s.on >= 0 ? `${id}:${s.on}` : void 0 };
  const on = { onFocus: s.focus, onBlur: s.blur, onChange: (e) => s.typed(e.target.value), onKeyDown: s.keys };
  const held6 = { type: "hidden", hidden: true, value: JSON.stringify(s.multi ? s.picked : s.value), "data-draft": c.key + x.name, "data-was": s.multi ? JSON.stringify(x.values ?? []) : JSON.stringify(String(x.value ?? "")) };
  return h(
    "span",
    "cb",
    { "data-field": x.name, "aria-invalid": attrs["aria-invalid"], "aria-busy": s.busy ? "true" : void 0 },
    s.multi ? h("span", "cbc", null, ...s.picked.map(chip3)) : null,
    h("input", "", { ...own5, ...live3, ...on }),
    h("input", "", held6),
    h("div", "cbl", { id, role: "listbox", "aria-label": x.label ?? x.name, hidden: !s.open }, ...s.rows.map(row7)),
    x.error ? h("span", "fe", null, x.error) : null
  );
}

// react/src/fields/picker.ts
var empty2 = (v) => v == null || v === "";
var picker = {
  group: (x) => segments(x) != null || searched(x),
  draw(x, c, attrs) {
    if (searched(x)) return createElement12(Combo, { x, c, attrs });
    const segs = segments(x);
    if (!segs && x.clear) {
      const now3 = c.value == null ? String(x.value ?? "") : String(c.value);
      const s = createElement12("select", { ...attrs, value: now3, onChange: (e) => c.put(e.target.value) }, ...["", ...choices(x)].map((o) => createElement12("option", { key: o, value: o }, o)));
      return h("span", "pk", { "aria-invalid": attrs["aria-invalid"] }, s, createElement12("button", { type: "button", className: "fx", "aria-label": word5(c, "clear"), onClick: () => c.put("") }));
    }
    if (!segs) return createElement12("select", { ...attrs, value: empty2(c.value) ? choices(x)[0] : String(c.value), onChange: (e) => c.put(e.target.value) }, ...choices(x).map((o) => createElement12("option", { key: o, value: o }, o)));
    const now2 = empty2(c.value) ? String(x.value ?? "") : String(c.value);
    const { "aria-invalid": bad, ...each } = attrs;
    const seg = (o) => h("label", "", { key: o }, createElement12("input", { ...each, type: "radio", value: o, checked: o === now2, onChange: () => c.put(o) }), h("span", "", null, o));
    return h("span", "sg", { "aria-invalid": bad }, h("span", "sgt", { role: "radiogroup", "aria-label": x.label ?? x.name }, ...segs.map(seg)), x.error ? h("span", "fe", null, x.error) : null);
  },
  sent(x, v) {
    if (x.multi) return x.values ?? [];
    if (searched(x) && !empty2(v)) return String(v);
    if (searched(x)) return empty2(x.value) ? void 0 : String(x.value);
    if (!empty2(v)) return v;
    if (x.clear && !segments(x)) return v === "" ? "" : String(x.value ?? "");
    if (!segments(x)) return choices(x)[0] ?? "";
    return empty2(x.value) ? void 0 : x.value;
  }
};

// react/src/fields/scan.ts
import { createElement as createElement14, useRef as useRef17, useState as useState22 } from "react";
import { ids as ids2, scanHeld, scanHint, scanLine, scanned, scanner, send as send2, waits as waits2 } from "./core.js";

// react/src/fields/upload.ts
import { createElement as createElement13, useRef as useRef16, useState as useState21 } from "react";
import { accepts, fill as fill7, ghostShot, held as held3, hint, ids, pick, picked as picked2, send, status, taken, waits } from "./core.js";
function item(line5, r, w2, drop3, again, more = []) {
  const hide = { "aria-hidden": "true" };
  const head7 = r.src && r.state !== "refused" ? h("img", "fut", { ...hide, src: r.src, alt: "" }) : h("span", "fux", hide, r.state === "refused" ? "!" : (r.name.split(".").pop() ?? "").slice(0, 4));
  const p = Math.round(r.part * 100);
  const bar6 = { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(p), "aria-label": r.name, style: { "--v": p } };
  const b = (k, f, cls = "") => btn(w2(k), cls, void 0, void 0, { "aria-label": `${w2(k)} ${r.name}`, onClick: f });
  const acts3 = r.state === "failed" ? [b("retry", () => again(r)), ...more, b("remove", () => drop3(r), "bad")] : [...more, b(r.state === "refused" ? "dismiss" : "remove", () => drop3(r))];
  const m = h("span", "fum", null, h("span", "fun", null, r.name), r.state === "uploading" ? h("span", "pgt", bar6, h("b", "", null)) : null, h("span", "fus", null, line5));
  return h("li", `fui ${r.state}`, { key: r.id ?? `${r.name}~${r.size}`, "aria-label": `${r.name}, ${line5}` }, head7, m, h("span", "fua", null, ...acts3));
}
function Upload({ x: field4, c, attrs }) {
  const photo = field4.style === "photo";
  const x = photo ? { ...field4, many: false, accept: field4.accept?.length ? field4.accept : ["image"] } : field4;
  const w2 = (k) => word5(c, k);
  const [rows5, setRows] = useState21(() => held3(x));
  const live3 = useRef16(rows5);
  const input4 = useRef16(null);
  const changed = (next) => {
    live3.current = next;
    setRows(next);
    c.hold(ids(next), waits(next));
  };
  const go3 = (r) => c.file && send(r, c.file, { screen: c.screen, block: c.block, field: x.name }, () => changed([...live3.current]));
  const drop3 = (r) => {
    r.stop?.abort();
    changed(live3.current.filter((o) => o !== r));
  };
  const open2 = (camera2) => {
    const i = input4.current;
    if (camera2 || photo) i?.setAttribute("capture", "environment");
    else i?.removeAttribute("capture");
    i?.click();
  };
  const took = (files, names3) => {
    const next = picked2(x, live3.current, files, names3);
    if (photo) for (const r of next.send) r.src ??= r.blob && URL.createObjectURL(r.blob);
    changed(next.rows);
    next.send.forEach(go3);
  };
  const take = (e) => took(...taken(e.target));
  const label6 = x.label ?? x.name;
  const shoot = () => photo && x.ghost ? ghostShot(x, w2, () => open2(true)).then((t) => t && took(...t)) : open2(true);
  const choice2 = pick(x, rows5, w2);
  const tip = hint(x, w2, !!c.file);
  const off2 = !c.file;
  const shot = rows5.some((r) => r.state !== "refused");
  const camera = photo ? !shot && btn(w2("camera"), "fpb", void 0, void 0, { "aria-label": `${w2("camera")}: ${label6}`, onClick: shoot }, off2) : x.capture && btn(w2("camera"), "fuc", void 0, void 0, { onClick: () => open2(true) }, off2);
  const retake = (r) => photo && r.state !== "refused" ? [btn(w2("retake"), "", void 0, void 0, { "aria-label": `${w2("retake")} ${r.name}`, onClick: shoot }, off2)] : [];
  const fub = h(
    "div",
    "fub",
    null,
    camera || null,
    photo ? null : btn(choice2, "", void 0, void 0, { "aria-label": `${choice2}: ${label6}`, onClick: () => open2(false) }, off2),
    tip ? h("span", "fuh", null, tip) : null,
    h("input", "", { ref: input4, type: "file", tabIndex: -1, multiple: !!x.many, accept: accepts(x.accept ?? []), capture: photo ? "environment" : void 0, "aria-hidden": "true", onChange: take })
  );
  const named8 = { role: "group", "data-field": x.name, "aria-label": fill7(w2("files"), { label: label6, n: rows5.filter((r) => r.state !== "refused").length }), "aria-invalid": attrs["aria-invalid"] };
  return h("div", photo ? "fu fp" : "fu", named8, x.error ? h("span", "fe", null, x.error) : null, rows5.length ? h("ul", "fuf", null, ...rows5.map((r) => item(status(x, r, w2), r, w2, drop3, go3, retake(r)))) : null, fub);
}
var upload2 = {
  row: " up",
  group: () => true,
  waits: true,
  draw: (x, c, attrs) => createElement13(Upload, { x, c, attrs }),
  sent: (x) => ids(held3(x))
};

// react/src/fields/scan.ts
function Scan2({ x, c, attrs }) {
  const w2 = (k) => word5(c, k), label6 = x.label ?? x.name, off2 = !c.file;
  const [rows5, setRows] = useState22(() => scanHeld(x));
  const live3 = useRef17(rows5), kept4 = useRef17(void 0);
  const changed = (next) => {
    live3.current = next;
    setRows(next);
    c.hold(ids2(next), waits2(next));
  };
  const go3 = (r) => c.file && send2(r, c.file, { screen: c.screen, block: c.block, field: x.name }, () => changed([...live3.current]));
  const drop3 = () => {
    live3.current.forEach((r) => r.stop?.abort());
    kept4.current = void 0;
    changed([]);
  };
  const open2 = async (again2) => {
    const out2 = await (await scanner()).scan({ label: label6, max: x.max ?? 20, w: w2, pages: again2 ? kept4.current : void 0 });
    if (!out2) return;
    live3.current.forEach((r2) => r2.stop?.abort());
    kept4.current = out2.pages;
    const r = scanned(x, out2.pdf, out2.pages.length, out2.pages[0]?.url);
    changed([r]);
    go3(r);
  };
  const named8 = (k, name, f) => btn(w2(k), "", void 0, void 0, { "aria-label": `${w2(k)}: ${name}`, onClick: f }, off2);
  const list5 = rows5.map((r) => item(scanLine(r, w2), r, w2, drop3, go3, kept4.current ? [named8("editPages", r.name, () => open2(true))] : []));
  const again = rows5.length ? "rescan" : "scan";
  const group3 = { role: "group", "data-field": x.name, "aria-label": label6, "aria-invalid": attrs["aria-invalid"] };
  return h("div", "fu", group3, x.error ? h("span", "fe", null, x.error) : null, list5.length ? h("ul", "fuf", null, ...list5) : null, h("div", "fub", null, named8(again, label6, () => open2(false)), h("span", "fuh", null, scanHint(x, w2, !off2))));
}
var scan = {
  row: " up",
  group: () => true,
  waits: true,
  draw: (x, c, attrs) => createElement14(Scan2, { x, c, attrs }),
  sent: (x) => ids2(scanHeld(x))
};

// react/src/fields/search.ts
import { createElement as createElement15, useRef as useRef18, useState as useState23 } from "react";
import { affixParts as affixParts2, fill as fill8, typing as typing3 } from "./core.js";
function Search({ x, c, attrs }) {
  const w2 = (k) => word5(c, k);
  const [busy2, setBusy] = useState23(false);
  const out2 = useRef18(c.send);
  out2.current = c.send;
  const sender = useRef18(null);
  const send5 = sender.current ??= typing3((q2) => out2.current?.(q2), setBusy);
  const input4 = useRef18(null);
  const live3 = !!c.send && x.filters == null;
  const q = c.value == null ? "" : String(c.value);
  const f = c.found;
  const hit = f && q && (f.n ? fill8(w2("hits"), { n: f.n, m: f.m }) : w2("none"));
  const line5 = busy2 ? w2("busy") : hit || "";
  const wipe = () => {
    c.put("");
    if (live3) send5.now("");
    input4.current?.focus();
  };
  const enter = (e) => {
    if (e.key !== "Enter" || !live3) return;
    e.preventDefault();
    send5.now(q);
  };
  const hideKbd = Boolean(q) && Boolean(affixParts2(x.suffix)?.kbd);
  const pair2 = affixPair(x, c, attrs, hideKbd);
  const own5 = { ref: input4, type: "search", value: q, placeholder: x.placeholder ?? "", autoComplete: "off", "data-draft": c.key + x.name, "data-was": String(x.value ?? "") };
  const typed4 = (e) => (c.put(e.target.value), live3 && send5.key(e.target.value));
  return h(
    "span",
    "sb",
    { "aria-busy": busy2 ? "true" : void 0, "aria-invalid": attrs["aria-invalid"], onMouseDown: focusFrame },
    pair2.pre,
    h("input", "", { ...pair2.attrs, ...own5, onChange: typed4, onKeyDown: enter }),
    h("span", "sbn", { "aria-live": "polite" }, line5),
    btn(w2("clear"), "sbx", void 0, void 0, { hidden: !q, onClick: wipe }),
    pair2.suf
  );
}
var search = { row: " sr", draw: (x, c, attrs) => createElement15(Search, { x, c, attrs }) };

// react/src/fields/secret.ts
import { createElement as createElement16, useState as useState24 } from "react";
function Shown({ x, c, attrs }) {
  const [shown9, show3] = useState24(false);
  const value7 = c.value == null ? "" : String(c.value);
  const pair2 = affixPair(x, c, attrs);
  const t = h("input", "", { ...pair2.attrs, type: shown9 ? "text" : "password", value: value7, placeholder: word5(c, "set"), autoComplete: "off", "data-was": "", onChange: (e) => c.put(e.target.value) });
  const eye = h("button", "fet", { type: "button", "aria-pressed": String(shown9), onClick: () => show3(!shown9) }, h("span", "as-button-label", null, word5(c, shown9 ? "conceal" : "reveal")));
  return edged(t, value7, c, pair2.pre, pair2.suf, attrs["aria-invalid"], eye);
}
var secret = {
  draw: (x, c, attrs) => {
    if (x.set && x.reveal && x.value) return createElement16(Shown, { x, c, attrs });
    const pair2 = affixPair(x, c, attrs);
    const t = input({ name: x.name }, c, pair2.attrs, true, x.set ? word5(c, "set") : x.placeholder ?? word5(c, "unset"));
    return pair2.pre || pair2.suf ? edged(t, null, c, pair2.pre, pair2.suf, attrs["aria-invalid"]) : t;
  },
  sent: (_x, v) => v === "" || v == null ? void 0 : v
};

// react/src/fields/signature.ts
import { createElement as createElement17, useRef as useRef19 } from "react";

// src/core/field/files.ts
var fill9 = (text5, v) => text5.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
var sized = (n) => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
function send3(r, file2, about, again) {
  if (!r.blob) return;
  const stop3 = new AbortController();
  Object.assign(r, { state: "uploading", part: 0, stop: stop3 });
  const progress2 = (p) => (r.part = Math.min(1, Math.max(0, p)), again());
  file2(r.blob, { ...about, name: r.name, mime: r.mime, size: r.size, progress: progress2, signal: stop3.signal }).then(
    (ref3) => !stop3.signal.aborted && (Object.assign(r, { state: "done", part: 1, id: ref3.id, src: ref3.src ?? r.src, name: ref3.name ?? r.name, blob: void 0 }), again()),
    () => !stop3.signal.aborted && (r.state = "failed", again())
  );
}
var slug = (label6, or2) => label6.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || or2;

// src/sign/index.ts
var WIDE = 600;
var MARGIN = 16;
var MAX = [1200, 400];
var el = (tag2, cls = "", ...kids4) => {
  const e = document.createElement(tag2);
  e.className = cls;
  e.append(...kids4);
  return e;
};
var btn2 = (label6, f, cls = "", name = "", off2 = false) => {
  const b = Object.assign(el("button", cls, el("span", "", label6)), { type: "button", disabled: off2, onclick: f });
  if (name) b.setAttribute("aria-label", name);
  return b;
};
var hidden = (e) => (e.setAttribute("aria-hidden", "true"), e);
function ink(x, strokes, k, dx, dy) {
  x.lineCap = "round";
  x.lineJoin = "round";
  const at3 = (p) => [(p.x - dx) * k, (p.y - dy) * k];
  for (const s of strokes) {
    const first3 = s[0];
    if (!first3) continue;
    if (s.length === 1) {
      x.beginPath();
      x.arc(...at3(first3), first3.w * k / 2, 0, Math.PI * 2);
      x.fill();
      continue;
    }
    let from = at3(first3);
    s.forEach((p, i) => {
      const next = s[i + 1];
      if (!i) return;
      const to2 = next ? at3({ x: (p.x + next.x) / 2, y: (p.y + next.y) / 2, w: p.w }) : at3(p);
      x.beginPath();
      x.moveTo(...from);
      x.quadraticCurveTo(...at3(p), ...to2);
      x.lineWidth = p.w * k;
      x.stroke();
      from = to2;
    });
  }
}
function png(strokes) {
  const all = strokes.flat();
  if (!all.length) return Promise.resolve(null);
  const x0 = Math.min(...all.map((p) => p.x - p.w)) - MARGIN, y0 = Math.min(...all.map((p) => p.y - p.w)) - MARGIN;
  const bw = Math.max(...all.map((p) => p.x + p.w)) + MARGIN - x0, bh = Math.max(...all.map((p) => p.y + p.w)) + MARGIN - y0;
  const k = Math.min(2, MAX[0] / bw, MAX[1] / bh);
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(bw * k), height: Math.round(bh * k) });
  const x = c.getContext("2d");
  if (x) ink(x, strokes, k, x0, y0);
  return new Promise((done) => c.toBlob(done, "image/png"));
}
function lettered(name, face7) {
  const size = 64, c = document.createElement("canvas"), x = c.getContext("2d");
  if (!x || !name) return Promise.resolve(null);
  x.font = `${size}px ${face7}`;
  const bw = x.measureText(name).width + MARGIN * 2, bh = size * 1.5 + MARGIN * 2, k = Math.min(2, MAX[0] / bw, MAX[1] / bh);
  Object.assign(c, { width: Math.round(bw * k), height: Math.round(bh * k) });
  x.font = `${size * k}px ${face7}`;
  x.textBaseline = "middle";
  x.fillText(name, MARGIN * k, c.height / 2);
  return new Promise((done) => c.toBlob(done, "image/png"));
}
function pad(w2, o) {
  const canvas = hidden(el("canvas"));
  const box4 = el("div", o.off ? "sigp off" : "sigp", canvas, hidden(el("span", "sigx", "\xD7")), hidden(el("span", "sigh", w2(o.off ? "signOff" : "signHere"))));
  box4.setAttribute("role", "img");
  const strokes = [];
  let last;
  const name = () => box4.setAttribute("aria-label", `${w2("signPad")}: ${w2(strokes.length ? "signed" : "signEmpty")}`);
  const paint = (live3) => {
    const r = window.devicePixelRatio || 1, cw = Math.round(box4.clientWidth * r), ch = Math.round(box4.clientHeight * r);
    if (canvas.width !== cw || canvas.height !== ch) Object.assign(canvas, { width: cw, height: ch });
    const x = canvas.getContext("2d");
    box4.classList.toggle("ink", strokes.length > 0 || !!live3);
    name();
    if (!x) return;
    x.clearRect(0, 0, cw, ch);
    x.strokeStyle = x.fillStyle = getComputedStyle(box4).color;
    ink(x, live3 ? [...strokes, live3] : strokes, r, 0, 0);
  };
  const point2 = (e) => {
    const b = box4.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    const pen2 = e.pointerType === "pen" && e.pressure > 0;
    const speed = last && e.timeStamp > last.t ? Math.hypot(x - last.x, y - last.y) / (e.timeStamp - last.t) : 0;
    last = { x, y, t: e.timeStamp };
    return { x, y, w: pen2 ? 1.5 + 1.5 * e.pressure : 3 - 1.5 * Math.min(1, speed / 2) };
  };
  const opens2 = () => !!o.open && !(o.inPlace?.() ?? false);
  if (o.open && !o.off) {
    box4.tabIndex = 0;
    box4.onclick = () => opens2() && o.open?.();
    box4.onkeydown = (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      o.open?.();
    };
  }
  if (!o.off) {
    let cur = [];
    const done = (s) => (strokes.push(s), cur = [], paint(null), o.drawn?.(), true);
    box4.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || opens2()) return;
      last = void 0;
      cur = [point2(e)];
    });
    box4.addEventListener("pointermove", (e) => {
      if (!cur.length || !e.buttons) return;
      const all = e.getCoalescedEvents?.() ?? [];
      for (const c of all.length ? all : [e]) cur.push(point2(c));
    });
    const rules2 = { word: () => "draw", start: () => [], candidate: (_b, _g, r) => r, nudge: () => null, steps: () => [], says: () => w2("signed") };
    steered(box4, { rules: rules2, grab: null, now: () => null, reach: () => [...cur], show: (c) => paint(c), send: done, tap: () => cur.length && done(cur), skip: opens2 });
  }
  name();
  return { el: box4, clear: () => (strokes.length = 0, paint(null)), png: () => png(strokes) };
}
function sign(label6, w2) {
  const dlg = el("dialog", "sigd");
  dlg.setAttribute("aria-label", label6);
  return new Promise((done) => {
    const close3 = (out2) => (dlg.close(), dlg.remove(), done(out2));
    const ok = btn2(w2("signDone"), async () => close3(await p.png() ?? void 0), "primary", "", true);
    const clear = btn2(w2("signClear"), () => (p.clear(), ok.disabled = clear.disabled = true), "", "", true);
    const p = pad(w2, { off: false, drawn: () => ok.disabled = clear.disabled = false });
    const head7 = el("div", "sign", btn2(w2("cancel"), () => close3()), el("span", "tw", label6));
    dlg.append(el("div", "sigw", head7, el("p", "sigt", w2("sideways")), p.el, el("div", "sigb", clear, ok)));
    dlg.addEventListener("cancel", (e) => (e.preventDefault(), close3()));
    document.body.append(dlg);
    dlg.showModal();
  });
}
function inked(src, label6) {
  const i = el("span", "sigi");
  i.setAttribute("role", "img");
  i.setAttribute("aria-label", label6);
  i.style.setProperty("--sig", `url("${src.replace(/"/g, "%22")}")`);
  return i;
}
function signing(box4, x, o) {
  const w2 = o.w, label6 = x.label ?? x.name, off2 = !o.file, locked = x.enabled === false;
  let row7 = x.file ? { name: x.file.name ?? x.file.id, size: 0, mime: "image/png", state: "done", part: 1, id: x.file.id, src: x.file.src ?? void 0 } : void 0;
  let kept4, editing = !row7, p, typing8 = false, alt;
  const typed4 = Object.assign(el("input", "sigy"), { type: "text", autocomplete: "name" });
  typed4.setAttribute("aria-label", `${w2("signName")}: ${label6}`);
  typed4.onchange = async () => {
    const name = typed4.value.trim();
    if (!name) return clear();
    const blob = await lettered(name, getComputedStyle(typed4).fontFamily);
    if (typed4.value.trim() === name) take(blob, false, name);
  };
  const ids3 = () => row7?.state === "done" && row7.id != null ? [row7.id] : [];
  const busy2 = () => ({ up: row7?.state === "uploading" ? 1 : 0, failed: row7?.state === "failed" ? 1 : 0 });
  const changed = (commit) => (paint(), o.changed(ids3(), busy2(), commit));
  const go3 = (r) => o.file && send3(r, o.file, o.about, () => row7 === r && changed(r.state === "done"));
  const take = (blob, inPlace, name) => {
    if (!blob) return;
    alt = name;
    if (row7 !== kept4) row7?.stop?.abort();
    const r = { name: `${slug(label6, "signature")}.png`, size: blob.size, mime: "image/png", state: "uploading", part: 0, blob, src: URL.createObjectURL(blob) };
    [row7, kept4, editing] = [r, void 0, inPlace];
    if (!inPlace) p = void 0;
    changed(false);
    go3(r);
  };
  const wide2 = () => box4.clientWidth >= WIDE;
  const full2 = async () => take(await sign(label6, w2), false);
  const line5 = (r) => {
    if (r.state === "uploading") return fill9(w2("uploading"), { p: Math.round(r.part * 100) });
    if (r.state === "failed") return w2("failed");
    return [r.name, r.size ? sized(r.size) : ""].filter(Boolean).join(" \xB7 ");
  };
  const shown9 = (r) => r.src ? inked(r.src, alt ?? label6) : el("span", "fun", r.name);
  const named8 = (k, f, dim = off2) => btn2(w2(k), f, "", `${w2(k)}: ${label6}`, dim);
  const clear = () => (p?.clear(), typed4.value = "", row7 !== kept4 && row7?.stop?.abort(), row7 = kept4, changed(true));
  const paint = (to2) => {
    const held6 = document.activeElement instanceof HTMLElement && box4.contains(document.activeElement) ? document.activeElement.getAttribute("aria-label") : null;
    draw3();
    const focus = to2 ?? held6;
    if (focus) ([...box4.querySelectorAll("[aria-label]")].find((e) => e.getAttribute("aria-label") === focus) ?? box4.querySelector("button"))?.focus();
  };
  const draw3 = () => {
    const error = x.error ? [el("span", "fe", x.error)] : [];
    if (locked) return box4.replaceChildren(...error, ...row7 ? [shown9(row7)] : []);
    const status3 = row7 && (!editing || row7.state !== "done") ? [el("span", row7.state === "failed" ? "fus bad" : "fus", line5(row7))] : [];
    const retry = row7?.state === "failed" ? [named8("retry", () => row7 && go3(row7), false)] : [];
    if (row7 && !editing) {
      const change = named8("signChange", () => wide2() || typing8 ? ([kept4, editing, p] = [row7, true, void 0], paint()) : full2());
      return box4.replaceChildren(...error, shown9(row7), el("div", "fub", ...status3, ...retry, change));
    }
    const at3 = p ??= pad(w2, { off: off2, open: full2, inPlace: wide2, drawn: async () => take(await at3.png(), true) });
    const swap = x.typed === false || off2 ? [] : [named8(typing8 ? "signDraw" : "signType", () => (typing8 = !typing8, paint(typing8 ? `${w2("signName")}: ${label6}` : `${w2("signType")}: ${label6}`)))];
    const back2 = kept4 ? [named8("cancel", () => ([row7, kept4, editing, p] = [kept4, void 0, false, void 0], paint()), false)] : [];
    box4.replaceChildren(...error, typing8 ? typed4 : at3.el, el("div", "fub", named8("signClear", clear), ...swap, ...back2, ...status3, ...retry));
  };
  paint();
  return { sent: ids3, busy: busy2 };
}

// react/src/fields/signature.ts
function Signature({ x, c, attrs }) {
  const made2 = useRef19(false);
  const mount = (box4) => {
    if (!box4 || made2.current) return;
    made2.current = true;
    signing(box4, x, { w: (k) => word5(c, k), file: c.file, about: { screen: c.screen, block: c.block, field: x.name }, changed: (sent4, busy2) => c.hold(sent4, busy2) });
  };
  return h("div", "fu sig", { ref: mount, role: "group", "data-field": x.name, "aria-label": x.label ?? x.name, "aria-invalid": attrs["aria-invalid"] });
}
var signature = {
  row: " up",
  group: () => true,
  waits: true,
  draw: (x, c, attrs) => createElement17(Signature, { x, c, attrs }),
  sent: (x) => x.file ? [x.file.id] : []
};

// react/src/fields/slider.ts
import { createElement as createElement18 } from "react";
import { along as along2, reads } from "./core.js";
var slider = {
  row: " sl",
  group: () => true,
  draw(x, c, attrs) {
    const n = typeof c.value === "number" ? c.value : x.value ?? x.min;
    const [hide, t] = [{ "aria-hidden": "true" }, reads(x, n)];
    const own5 = { type: "range", min: x.min, max: x.max, step: x.step ?? 1, value: n, "aria-label": x.label ?? x.name, "aria-valuetext": t, "data-was": String(x.value ?? x.min), "data-draft": c.key + x.name };
    const i = createElement18("input", { ...attrs, ...own5, onChange: (e) => c.put(e.target.valueAsNumber) });
    const ends3 = h("span", "fse", hide, h("span", "", null, reads(x, x.min)), h("span", "", null, reads(x, x.max)));
    return h("div", "fs", { "data-field": x.name, "aria-invalid": attrs["aria-invalid"], style: { "--v": along2(x, n) } }, i, h("output", "fsv", hide, t), h("span", "fst", hide, h("b", "", null)), h("span", "fsb", hide), ends3, x.error ? h("span", "fe", null, x.error) : null);
  },
  sent: (x, v) => typeof v === "number" ? v : x.value ?? x.min
};

// react/src/fields/tick.ts
import { createElement as createElement19, Fragment as Fragment2 } from "react";
import { tickHeld } from "./core.js";
var tick = {
  row: " tk",
  whole: true,
  draw(x, c, attrs) {
    const label6 = x.label ?? x.name;
    const on = c.value !== false;
    const box4 = createElement19("input", { type: "checkbox", checked: on, "aria-label": label6, onChange: (e) => c.put(e.target.checked ? x.value ?? "" : false) });
    const amount = input(x, { ...c, value: on ? c.value : x.value ?? null }, { ...attrs, "aria-label": label6, "data-off": on ? void 0 : "", disabled: attrs["disabled"] ?? (on ? void 0 : true) }, false, x.placeholder ?? "");
    const head7 = h("span", "fl", null, h("span", "fk", null, label6), c.badge ? " " : null, c.badge, x.sub ? h("span", "fu", null, x.sub) : null);
    return createElement19(Fragment2, null, box4, head7, h("span", "ta", null, amount, c.note));
  },
  held: tickHeld
};

// react/src/fields/time.ts
import { createElement as createElement20 } from "react";
var time = {
  row: " time-field",
  draw(x, c, attrs) {
    const start2 = x.value ?? "";
    const now2 = typeof c.value === "string" ? c.value : start2;
    const face7 = h("span", now2 ? "dtv" : "dtv none", { "aria-hidden": "true" }, now2 || word5(c, "time"));
    const at3 = {
      type: "time",
      min: x.min ?? void 0,
      max: x.max ?? void 0,
      step: x.step != null && x.step > 0 ? x.step * 60 : void 0,
      value: now2,
      "data-was": start2,
      "data-draft": c.key + x.name
    };
    const i = createElement20("input", {
      ...attrs,
      ...at3,
      onClick: (e) => e.currentTarget.showPicker(),
      onChange: (e) => c.put(e.target.value)
    });
    return h("span", "dtf", { "aria-invalid": attrs["aria-invalid"] }, face7, i);
  },
  sent: (x, v) => typeof v === "string" ? v : x.value ?? ""
};

// react/src/fields/toggle.ts
import { createElement as createElement21 } from "react";
var toggle = {
  row: " tg",
  draw: (x, c, attrs) => createElement21("input", { ...attrs, type: "checkbox", role: x.as === "check" ? void 0 : "switch", checked: !!c.value, onChange: (e) => c.put(e.target.checked) }),
  sent: (_x, v) => !!v
};

// react/src/gen/fields.ts
var views = { cascader, colour: colour3, date, number: number2, picker, scan, search, secret, signature, slider, text: text2, tick, time, toggle, upload: upload2 };

// react/src/group.ts
import { useEffect as useEffect9, useRef as useRef20 } from "react";
import { groupCheck, groupKey, groupPatch } from "./core.js";
var ARIA_CHECKED = { all: "true", some: "mixed", none: "false" };
function FieldGroupView({ b, g, cx, held: held6, notes, live: live3, onPatch }) {
  const chk = useRef20(null);
  const state3 = groupCheck(g, (f) => cx.held(f.name, held6.form) === true, cx.v.hidden);
  useEffect9(() => {
    if (chk.current) chk.current.indeterminate = state3 === "some";
  }, [state3]);
  const key4 = `draft:${cx.screen}:${String(b.id)}:`;
  const active = g.fields.some((f) => f.type === "toggle" && !cx.v.hidden.has(f.name) && !cx.v.disabled.has(f.name));
  const toggle3 = () => {
    if (!state3 || !active) return;
    const patch = groupPatch(g, state3 !== "all", cx.v.hidden, cx.v.disabled);
    const entries3 = Object.entries(patch);
    if (!entries3.length) return;
    for (const [name, val] of entries3) cx.put(name, val, held6.form);
    onPatch?.(patch);
    if (live3) void cx.act({ action: live3, block: b.id, values: patch });
  };
  const check2 = state3 ? h("input", "cfg-chk", {
    ref: chk,
    type: "checkbox",
    checked: state3 === "all",
    disabled: !active || void 0,
    "aria-label": g.label,
    "aria-checked": ARIA_CHECKED[state3],
    "data-mixed": state3 === "some" ? "" : void 0,
    onChange: toggle3
  }) : null;
  const title3 = h("span", "cfg-gt", null, h("span", "cfg-gl", null, g.label), g.meta ? h("span", "cfg-gm", null, g.meta) : null);
  const open2 = g.fold?.open;
  const head7 = open2 !== void 0 ? h(
    "button",
    "cfg-fold",
    {
      type: "button",
      "data-action": "fold",
      "aria-expanded": open2 ? "true" : "false",
      onClick: () => void cx.act({ action: "fold", block: b.id, values: { group: groupKey(g), open: !open2 } })
    },
    title3,
    h("span", "cfg-ch", { "aria-hidden": "true" })
  ) : h("div", "cfg-gt", null, h("span", "cfg-gl", null, g.label), g.meta ? h("span", "cfg-gm", null, g.meta) : null);
  const body6 = open2 === false ? null : h("div", "cfg-gb", null, ...g.fields.map((x) => field(x, key4, cx, held6, notes?.[x.name])));
  return h("div", "cfg-g", { "data-group": groupKey(g) }, h("div", "cfg-gh", null, check2, head7), body6);
}

// react/src/numpad.ts
import { createElement as createElement22, useContext as useContext15, useEffect as useEffect10, useRef as useRef21, useState as useState25 } from "react";
import { padFields, padKeys, padNext, padTyped } from "./core.js";
var typeInto = (i, v) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(i, v);
  i.dispatchEvent(new Event("input", { bubbles: true }));
};
var keep = (e) => e.preventDefault();
var inputsOf = (box4, named8) => {
  const drawn5 = [...box4.current?.parentElement?.querySelectorAll("input") ?? []];
  return named8.split("\n").map((n) => drawn5.find((i) => i.name === n)).filter((i) => i !== void 0 && !i.disabled && !i.readOnly);
};
function press2(p, all, key4) {
  if (key4 === "undo") {
    const e = p.edits.current.pop();
    const i = e ? all[e.at] : void 0;
    if (!e || !i) return;
    typeInto(i, e.was);
    i.focus();
  } else if (key4 === "next") {
    const n = padNext(all.map((i) => i.value), p.at.current);
    if (n != null) all[n]?.focus();
  } else {
    const i = all[p.at.current];
    if (!i) return;
    p.edits.current.push({ at: p.at.current, was: i.value });
    typeInto(i, padTyped(i.value, key4));
    if (document.activeElement !== i) i.focus();
  }
}
function usePadWatch(box4, named8, p, paint) {
  useEffect10(() => {
    const all = inputsOf(box4, named8);
    for (const i of all) i.inputMode = "none";
    if (p.at.current < 0 && all.length) p.at.current = Math.max(0, all.findIndex((i) => !i.value.trim()));
  });
  useEffect10(() => {
    const f = box4.current?.parentElement;
    if (!f) return;
    const focus = (e) => {
      const n = inputsOf(box4, named8).findIndex((i) => i === e.target);
      if (n < 0) return;
      p.at.current = n;
      paint();
    };
    f.addEventListener("focusin", focus);
    f.addEventListener("input", paint);
    paint();
    return () => {
      f.removeEventListener("focusin", focus);
      f.removeEventListener("input", paint);
    };
  }, [named8]);
}
function Numpad({ b }) {
  const cx = useContext15(Cx);
  const box4 = useRef21(null);
  const p = { at: useRef21(-1), edits: useRef21([]) };
  const [can, setCan] = useState25({ undo: false, next: true });
  const named8 = padFields(b).map((x) => x.name).join("\n");
  const paint = () => setCan({ undo: p.edits.current.length > 0, next: padNext(inputsOf(box4, named8).map((i) => i.value), p.at.current) != null });
  usePadWatch(box4, named8, p, paint);
  const w2 = (k) => word5(cx, k);
  const off2 = (key4) => key4 === "undo" && !can.undo || key4 === "next" && !can.next || void 0;
  const tap = (key4) => (press2(p, inputsOf(box4, named8), key4), paint());
  return h(
    "div",
    "numpad",
    { ref: box4, role: "group", "aria-label": w2("numpad") },
    ...padKeys.map(
      ([key4, glyph3, say2]) => h("button", `pk${glyph3 ? "" : ` ${key4}`}`, { key: key4, type: "button", "aria-label": say2 ? w2(say2) : void 0, disabled: off2(key4), onMouseDown: keep, onClick: () => tap(key4) }, h("span", "as-button-label", null, glyph3 ?? w2(say2 ?? "")))
    )
  );
}
var numpad = (b) => padFields(b).length ? createElement22(Numpad, { b, key: "numpad" }) : null;

// react/src/kinds/form.ts
var viewOf = (x) => views[x.type] ?? text2;
var note = (x, def, was) => x.error ? ["fn err", x.error] : def != null ? ["fn def", def] : x.was != null ? ["fn was", `${was} ${x.was}`] : ["fn", x.doc ?? ""];
function controlCx(x, key4, cx, held6) {
  const hold = (sent4, w2) => {
    held6.sent[x.name] = sent4;
    held6.wait(x.name, w2);
    cx.put(x.name, lit(x, sent4), held6.form);
  };
  return { locale: cx.locale, key: key4, value: cx.held(x.name, held6.form), put: (to2) => cx.put(x.name, to2, held6.form), screen: cx.screen, block: held6.block, file: cx.file, hold, send: held6.send && ((v) => held6.send?.(x.name, v)), submit: held6.submit && ((v) => held6.submit?.(x.name, v)), found: "filters" in x && typeof x.filters === "string" ? cx.seek[x.filters] : void 0 };
}
var rowClass = (x, row7, solo, chg) => `fd${row7 ?? ""}${solo ? " solo" : ""}${x.error ? " err" : ""}${chg ? " chg" : ""}${x.open ? " open" : ""}${x.divider ? " dv" : ""}`;
function fieldHead(x, cx, label6, chg, changedWord, cls, say2, whole) {
  const tag2 = x.badge ? badge("b-field__badge", x.badge, cx) : null;
  const pop2 = isValidElement(tag2) && tag2.type !== "span";
  if (whole) return [tag2, pop2, null];
  const dot2 = x.type === "toggle" && chg ? h("span", "b-changed", { role: "img", "aria-label": changedWord, title: changedWord }) : null;
  return [tag2, pop2, h("span", "fl", null, h("span", "fk", null, label6, dot2), tag2 ? " " : null, tag2, h("span", cls, null, say2))];
}
var fieldAttrs = (x, cx, label6, nameIt, desc) => ({
  name: x.name,
  disabled: cx.v.disabled.has(x.name) || void 0,
  "aria-invalid": x.error ? "true" : void 0,
  "aria-label": nameIt ? label6 : void 0,
  "aria-description": desc
});
function field(x, key4, cx, held6, shown9) {
  const v = viewOf(x);
  const w2 = (k) => word5(cx, k);
  const now2 = cx.held(x.name, held6.form);
  const chg = isChanged(x, now2);
  const def = defaultNote(x, now2, w2);
  const group3 = Boolean(v.group?.(x));
  const label6 = x.label ?? x.name;
  const [cls, say2] = shown9 ?? note(group3 ? { ...x, error: null } : x, def, w2("was"));
  const said9 = Object.prototype.hasOwnProperty.call(cx.edits[held6.form] ?? {}, x.name) ? cx.v.says[x.name] : void 0;
  const [tag2, pop2, head7] = fieldHead(x, cx, label6, chg, w2("changed"), cls, say2, v.whole);
  const desc = chg ? def ?? w2("changed") : void 0;
  const attrs = fieldAttrs(x, cx, label6, !group3 && pop2, desc);
  const control2 = v.draw(x, { ...controlCx(x, key4, cx, held6), note: h("span", cls, null, say2), badge: tag2 }, attrs);
  return h(group3 || v.whole || pop2 ? "div" : "label", rowClass(x, v.row, held6.solo, chg), { key: x.name, hidden: cx.v.hidden.has(x.name) || void 0 }, head7, control2, said9 ? h("span", "fe", null, said9) : null);
}
var holding = (fields2, cx, form2) => fields2.some((x) => viewOf(x).held?.(x, cx.held(x.name, form2)) === true);
function values3(fields2, sent4, cx, form2) {
  const v = {};
  for (const x of fields2) {
    const own5 = viewOf(x).sent;
    const now2 = cx.held(x.name, form2);
    const got = Object.prototype.hasOwnProperty.call(sent4, x.name) ? sent4[x.name] : own5 ? own5(x, now2, cx.locale) : now2;
    if (typeof got === "string" || typeof got === "boolean" || typeof got === "number" || Array.isArray(got)) v[x.name] = got;
  }
  return v;
}
function useFormRef(id, read5, clear) {
  const cx = useContext16(Cx);
  const now2 = useRef22({ read: read5, clear });
  now2.current = { read: read5, clear };
  useEffect11(() => {
    if (!id) return;
    const ref3 = { read: () => now2.current.read(), clear: () => now2.current.clear() };
    cx.forms.set(id, ref3);
    return () => {
      if (cx.forms.get(id) === ref3) cx.forms.delete(id);
    };
  }, [cx.forms, id]);
}
var liveAction = (b) => b.submit || b.autosave ? void 0 : b.action ?? void 0;
var isSolo = (b) => !b.submit && (b.fields?.length ?? 0) === 1 && !b.groups?.length;
var onEnter = (send5) => (e) => {
  if (e.key !== "Enter" || !(e.target instanceof HTMLInputElement) || e.target.type === "checkbox") return;
  e.preventDefault();
  send5();
};
function formRows(b, cx, held6, live3) {
  const top4 = (b.fields ?? []).map((x) => field(x, `draft:${cx.screen}:${String(b.id)}:`, cx, held6));
  const groups2 = (b.groups ?? []).map((g, i) => createElement23(FieldGroupView, { key: `${groupKey2(g)}:${i}`, b, g, cx, held: held6, live: live3 }));
  return [...top4, ...groups2];
}
function submitButton(b, s, cx, off2, send5) {
  const busy2 = cx.busy.has(b.id ?? s.action);
  return btn(busy2 ? "sending\u2026" : s.label, "", void 0, s.action, { "data-submit": "", onClick: send5 }, off2);
}
function form({ b, hooks: hooks4 }) {
  const cx = useContext16(Cx);
  const s = b.submit;
  const sent4 = useRef22({});
  const [waits4, setWaits] = useState26({});
  const all = formFields(b);
  const live3 = liveAction(b);
  const formId = b.id ?? "";
  const [stop3, wait] = waiting(b, all, cx, waits4);
  useFormRef(b.id, () => stop3 ? null : values3(all, sent4.current, cx, formId), () => all.forEach((x) => cx.put(x.name, void 0, formId)));
  const [saved, edited2] = useAutosave(b.autosave, cx, b.id, () => values3(all, sent4.current, cx, formId));
  const heard = b.autosave ? { onInput: edited2, onChange: edited2 } : null;
  const out2 = live3 ? (name, v) => cx.act({ action: live3, block: b.id, values: { [name]: v } }) : void 0;
  const off2 = b.id != null && cx.v.disabled.has(b.id) || stop3;
  const send5 = (extra) => {
    if (!s || off2 || s.off || holding(all, cx, formId)) return;
    const v = { ...values3(all, sent4.current, cx, formId), ...extra };
    if (!s.empty && Object.values(v).every((x) => !String(x || "").trim())) return;
    void cx.act({ action: s.action, block: b.id, values: { ...s.values, ...v } }).then((ok) => ok && all.forEach((x) => cx.put(x.name, void 0, formId)));
  };
  const held6 = {
    sent: sent4.current,
    wait: (n, w2) => setWaits((o) => ({ ...o, [n]: w2 })),
    form: formId,
    block: b.id ?? void 0,
    send: out2,
    submit: s ? (n, v) => send5({ [n]: v }) : void 0,
    solo: isSolo(b)
  };
  const rows5 = [...formRows(b, cx, held6, live3), numpad(b)];
  const [cls, grid5] = cols(b);
  const wide2 = `${cls}${b.inline ? " inline" : ""}`;
  if (!s) return h("div", `form as-surface${wide2}`, { ...hooks4, ...heard, "data-id": formId, style: grid5 }, ...rows5, saved);
  const go3 = submitButton(b, s, cx, off2, () => send5());
  return h("div", wide2 || b.numpad ? `form as-surface${wide2}` : "form say", { ...hooks4, ...heard, "data-id": formId, style: grid5, "data-busy": stop3 ? "" : void 0, onKeyDown: onEnter(() => send5()) }, ...rows5, wait, saved, footer(b, cx, go3));
}
function waiting(b, allFields, cx, waits4) {
  const all = Object.values(waits4), up = all.reduce((n, w2) => n + w2.up, 0), bad = all.some((w2) => w2.failed > 0);
  const line5 = bad ? word5(cx, "stuck") : up ? fill10(word5(cx, up > 1 ? "waitN" : "wait1"), { n: up }) : "";
  const wait = allFields.some((x) => viewOf(x).waits) ? h("span", `say-busy${bad ? " bad" : ""}`, null, line5) : null;
  return [up > 0 || bad || holding(allFields, cx, b.id ?? ""), wait];
}
var cols = (b) => {
  const n = formColumns(b);
  return n ? [" cols", { "--cols": n }] : ["", void 0];
};
function footer(b, cx, go3, cls = "") {
  const a = b.beside;
  if (!a) return cls ? h("div", cls, null, go3) : go3;
  const url2 = urlOf(a.tap);
  const run3 = () => a.tap ? (haptic5(a.haptic), cx.tap(a.tap)) : void cx.act({ action: a.action ?? "", values: a.values, confirm: a.confirm, haptic: a.haptic, form: a.form });
  return h("div", `${cls} foot`.trim(), null, act(a, a.tone === "bad" ? "bad" : "", cx, url2, url2 ? void 0 : run3), go3);
}

// react/src/kinds/config.ts
var typed = (i) => {
  if (i instanceof HTMLSelectElement) return i.value;
  const tick4 = i.closest(".tk")?.querySelector(":scope > input[type=checkbox]");
  if (tick4 instanceof HTMLInputElement) return tick4.checked && i.value;
  if (i.type === "checkbox") return i.checked;
  return i.type === "range" ? Number(i.value) : i.value;
};
var useHeard = (b, root, commit, last) => useEffect12(() => {
  const f = root.current;
  const open2 = formFields2(b).find((x) => x.open);
  if (open2) f?.querySelector(`[name="${CSS.escape(open2.name)}"]`)?.focus();
  const due = {};
  const send5 = (t) => {
    clearTimeout(due[t.name]);
    const v = typed(t);
    if (b.live && t.name in last.current && last.current[t.name] === v) return;
    last.current[t.name] = v;
    commit.current(t.name, v);
  };
  const control2 = (e) => {
    if (e.target instanceof HTMLInputElement && e.target.classList.contains("cfg-chk")) return null;
    const t = e.target instanceof HTMLInputElement && !e.target.name ? e.target.closest(".tk")?.querySelector("input[name]") : e.target;
    return t instanceof HTMLSelectElement || t instanceof HTMLInputElement && t.type !== "file" ? t : null;
  };
  const heard = (e) => {
    const t = control2(e);
    if (t) send5(t);
  };
  const typing8 = (e) => {
    const t = control2(e);
    if (!t) return;
    clearTimeout(due[t.name]);
    due[t.name] = setTimeout(() => send5(t), 300);
  };
  f?.addEventListener("change", heard);
  if (b.live) f?.addEventListener("input", typing8);
  return () => {
    f?.removeEventListener("change", heard);
    f?.removeEventListener("input", typing8);
    Object.values(due).forEach(clearTimeout);
  };
}, []);
function config({ b, hooks: hooks4 }) {
  const cx = useContext17(Cx);
  const live3 = useRef23(cx);
  live3.current = cx;
  const root = useRef23(null);
  const sent4 = useRef23({});
  const last = useRef23({});
  const all = formFields2(b);
  const top4 = b.fields ?? [];
  const groups2 = b.groups ?? [];
  const form2 = b.id ?? "";
  useFormRef(b.id, () => holding(all, live3.current, form2) ? null : values3(all, sent4.current, live3.current, form2), () => all.forEach((x) => live3.current.put(x.name, void 0, form2)));
  const [notes, setNotes] = useState27({});
  const [saved, edited2] = useAutosave(b.autosave, cx, b.id, () => values3(all, sent4.current, live3.current, form2));
  const save2 = (name, v) => {
    const a = b.autosave ? void 0 : b.action;
    if (!a || v === void 0) return;
    const x = all.find((f) => f.name === name);
    const say2 = (n) => setNotes((o) => ({ ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== name)), ...n ? { [name]: n } : null }));
    say2(["fn", "saving\u2026"]);
    void live3.current.act({ action: a, block: b.id, values: { [name]: v === "" && x?.type === "text" && x.keyboard === "number" ? null : v } }).then((ok) => ok ? (say2(null), live3.current.put(name, void 0, form2)) : say2(["fn err", "not saved"]));
  };
  const commit = useRef23(save2);
  commit.current = save2;
  useHeard(b, root, commit, last);
  const s = b.submit;
  const go3 = (extra) => {
    if (!s || s.off || holding(all, cx, form2)) return;
    const v = { ...values3(all, sent4.current, cx, form2), ...extra };
    void cx.act({ action: s.action, block: b.id, values: { ...s.values, ...v } }).then((ok) => ok && all.forEach((x) => cx.put(x.name, void 0, form2)));
  };
  const held6 = {
    sent: sent4.current,
    wait: (n, w2) => w2.up + w2.failed === 0 && save2(n, sent4.current[n]),
    form: form2,
    block: b.id ?? void 0,
    send: !s && b.action && !b.autosave ? save2 : void 0,
    submit: s ? (n, v) => go3({ [n]: v }) : void 0
  };
  const rows5 = top4.map((x) => field(x, `draft:${cx.screen}:${String(b.id)}:`, cx, held6, notes[x.name]));
  const liveGroup = b.submit || b.autosave ? void 0 : b.action ?? void 0;
  const syncLast = (patch) => {
    for (const [k, v] of Object.entries(patch)) last.current[k] = v;
  };
  const groupRows = groups2.map((g, i) => createElement24(FieldGroupView, { key: `${groupKey3(g)}:${i}`, b, g, cx, held: held6, notes, live: liveGroup, onPatch: syncLast }));
  const bar6 = s ? footer(b, cx, btn(s.label, "", void 0, s.action, { onClick: () => go3() }, !!s.off || holding(all, cx, form2)), "bar") : null;
  const [wide2, grid5] = cols(b);
  const heard = b.autosave ? { onInput: edited2, onChange: edited2 } : null;
  return h("div", `form cfg as-surface${wide2}`, { ...hooks4, ...heard, ref: root, "data-id": b.id ?? "", style: grid5 }, ...rows5, ...groupRows, numpad(b), saved, bar6);
}

// react/src/kinds/diagram.ts
import { createElement as createElement25, useContext as useContext18, useMemo as useMemo3 } from "react";

// src/core/kind/layers.ts
var WIDE2 = { cls: "wide layers", width: 168, height: 54, gap: 28, rowGap: 40, gutter: 18 };
var PHONE = { cls: "phone layers", width: 100, height: 50, gap: 12, rowGap: 32, gutter: 12 };
var TOP = 28;
var LIFT = 28;
var LOOP = 14;
var isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var obj = (v) => isObj(v) ? v : {};
var words3 = (v) => Array.isArray(v) ? v.map(String) : [];
function read3(b) {
  const raw = b["nodes"];
  const list5 = Array.isArray(raw) ? raw.map(obj).filter((n) => typeof n["id"] === "string") : Object.keys(obj(raw)).sort().map((k) => ({ ...obj(obj(raw)[k]), id: k }));
  const nodes2 = /* @__PURE__ */ new Map();
  for (const n of list5) if (!nodes2.has(String(n["id"]))) nodes2.set(String(n["id"]), n);
  const links = [];
  for (const e of Array.isArray(b["edges"]) ? b["edges"].map(obj) : []) {
    const from = String(e["from"]), to2 = String(e["to"]);
    if (nodes2.has(from) && nodes2.has(to2) && !links.some((l) => l.from === from && l.to === to2)) links.push({ from, to: to2, cycle: false });
  }
  const reaches = (a, z) => {
    const seen3 = /* @__PURE__ */ new Set(), todo = [a];
    for (let n = todo.pop(); n !== void 0; n = todo.pop())
      for (const l of links)
        if (l.from === n && !seen3.has(l.to)) {
          if (l.to === z) return true;
          seen3.add(l.to);
          todo.push(l.to);
        }
    return false;
  };
  for (const l of links) l.cycle = l.from === l.to || reaches(l.to, l.from);
  return { ids: [...nodes2.keys()], nodes: nodes2, links };
}
function layer(ids3, links) {
  const at3 = (id) => ids3.indexOf(id);
  const down = links.filter((l) => !l.cycle || at3(l.from) < at3(l.to));
  const depth = new Map(ids3.map((id) => [id, 0]));
  for (let i = 0; i < ids3.length; i += 1) for (const l of down) depth.set(l.to, Math.max(depth.get(l.to) ?? 0, (depth.get(l.from) ?? 0) + 1));
  const rows5 = Array.from({ length: Math.max(0, ...depth.values()) + 1 }, (_, i) => ids3.filter((id) => depth.get(id) === i));
  const pos = (id) => {
    const row7 = rows5[depth.get(id) ?? 0] ?? [];
    return row7.indexOf(id) - (row7.length - 1) / 2;
  };
  for (let pass = 0; pass < 4; pass += 1) {
    const up = pass % 2 === 1;
    const order2 = rows5.map((_, i) => i).filter((i) => up ? i < rows5.length - 1 : i > 0);
    for (const i of up ? order2.reverse() : order2) {
      const row7 = rows5[i] ?? [];
      const key4 = (id) => {
        const near = down.filter((l) => up ? l.from === id : l.to === id).map((l) => pos(up ? l.to : l.from));
        return near.length ? near.reduce((s, x) => s + x, 0) / near.length : pos(id);
      };
      const keyed3 = row7.map((id, n) => ({ id, n, k: key4(id) }));
      keyed3.sort((a, z) => a.k - z.k || a.n - z.n);
      rows5[i] = keyed3.map((x) => x.id);
    }
  }
  return { rows: rows5, depth };
}
var d = (pts) => `M${pts.map((p) => p.join(" ")).join("L")}`;
var curve = (s, c1, c2, e) => `M${s.join(" ")}C${[c1, c2, e].map((p) => p.join(" ")).join(" ")}`;
var head2 = (tip, back2, cls) => {
  const a = Math.atan2(tip[1] - back2[1], tip[0] - back2[0]);
  return { d: d([-0.45, 0, 0.45].map((t) => t ? [tip[0] - 8 * Math.cos(a + t), tip[1] - 8 * Math.sin(a + t)] : tip)), cls };
};
function plan(g, b, m) {
  const { rows: rows5, depth } = layer(g.ids, g.links);
  const span3 = (n) => n * m.width + Math.max(0, n - 1) * m.gap;
  const width = Math.max(0, ...rows5.map((r) => span3(r.length))) + 2 * m.gutter;
  const box4 = /* @__PURE__ */ new Map();
  rows5.forEach(
    (row7, i) => row7.forEach((id, n) => {
      const x = (width - span3(row7.length)) / 2 + n * (m.width + m.gap), y = TOP + i * (m.height + m.rowGap);
      box4.set(id, { x, y, w: m.width, h: m.height, mx: x + m.width / 2, my: y + m.height / 2 });
    })
  );
  const looped = new Set(g.links.filter((l) => l.cycle).flatMap((l) => [l.from, l.to]));
  const paths = [];
  for (const l of g.links) {
    const f = box4.get(l.from), t = box4.get(l.to);
    if (!f || !t) continue;
    const cls = l.cycle ? "dge bad" : "dge";
    const fx = f.mx, tx = t.mx, below = (depth.get(l.to) ?? 0) > (depth.get(l.from) ?? 0);
    let pts;
    if (l.from === l.to) {
      const r = f.x + f.w;
      pts = [[r, f.my - 8], [r + LOOP, f.my - 8], [r + LOOP, f.my + 8], [r, f.my + 8]];
    } else if (below) {
      const mid = (f.y + f.h + t.y) / 2;
      pts = [[fx, f.y + f.h], [fx, mid], [tx, mid], [tx, t.y]];
    } else {
      const sx = fx + f.w / 4, ex = tx + t.w / 4, same6 = depth.get(l.to) === depth.get(l.from), ey = same6 ? t.y : t.y + t.h;
      pts = [[sx, f.y], [sx, f.y - LIFT], [ex, same6 ? ey - LIFT : ey + LIFT], [ex, ey]];
    }
    paths.push({ d: curve(...pts), cls }, head2(pts[3], pts[2], cls === "dge" ? "dgh" : "dgh bad"));
  }
  const places4 = g.ids.map((id) => {
    const n = g.nodes.get(id) ?? {}, look = n["look"], chips4 = words3(n["chips"]);
    const name = String(n["label"] ?? id), ghost = look === "ghost", dim = look === "dim", cyc = looped.has(id);
    const cls = `dgn ${String(n["state"] ?? "idle")}${ghost ? " ghost" : ""}${dim ? " dim" : ""}${cyc ? " cyc" : ""}${b["selected"] === id ? " picked" : ""}`;
    const aria2 = [name, ...chips4, ...ghost ? ["outside the filter"] : [], ...dim ? ["done"] : [], ...cyc ? ["in a cycle"] : []].join(", ");
    const at3 = box4.get(id) ?? { x: 0, y: 0, w: 0, h: 0, mx: 0, my: 0 };
    return { id, cls, at: at3, name, title: name, aria: aria2, tap: n["tap"], timer: null, count: null, chips: chips4 };
  });
  const height2 = TOP + rows5.length * (m.height + m.rowGap) - m.rowGap + 12;
  return { cls: m.cls, width, height: height2, dot: null, flag: looped.size ? "Cycle" : null, paths, places: places4 };
}
function layers(b) {
  const g = read3(b);
  return g.ids.length ? [WIDE2, PHONE].map((m) => plan(g, b, m)) : [];
}

// src/core/kind/diagram.ts
var WIDE3 = { cls: "wide", widths: [156, 176, 140], gap: 40, gutter: 18, height: 54, rowGap: 22 };
var PHONE2 = { cls: "phone", widths: [108, 100, 78], gap: 22, gutter: 12, height: 46, rowGap: 20 };
var TOP2 = 34;
var seen = /* @__PURE__ */ new Map();
var same4 = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
var isObj2 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var obj2 = (v) => isObj2(v) ? v : {};
var node = (b, id) => {
  const nodes2 = b["nodes"];
  return obj2(Array.isArray(nodes2) ? nodes2.find((n) => obj2(n)["id"] === id) : obj2(nodes2)[id]);
};
function chart3(source2) {
  const order2 = [], spine = [], parsed2 = [], edges = [];
  const names3 = /* @__PURE__ */ new Map(), row7 = /* @__PURE__ */ new Map(), side2 = /* @__PURE__ */ new Map(), optional = /* @__PURE__ */ new Set();
  const add = (id2) => void (id2 !== "[*]" && !order2.includes(id2) && order2.push(id2));
  for (const line5 of source2.split("\n").map((l) => l.trim())) {
    const [, label6, id2] = /^state\s+"([^"]+)"\s+as\s+(\w+)$/.exec(line5) ?? [];
    const [, alone] = /^state\s+(\w+)$/.exec(line5) ?? [];
    const [, from, into] = /^(\[\*\]|\w+)\s*-->\s*(\[\*\]|\w+)/.exec(line5) ?? [];
    if (label6 && id2) {
      names3.set(id2, label6);
      add(id2);
    } else if (alone) add(alone);
    else if (from && into) {
      add(from);
      add(into);
      parsed2.push({ from, into, both: false });
    }
  }
  const at3 = (id2) => order2.indexOf(id2);
  const forward = parsed2.filter((e) => at3(e.from) >= 0 && at3(e.from) < at3(e.into));
  const length = /* @__PURE__ */ new Map(), next = /* @__PURE__ */ new Map();
  const len = (id2) => length.get(id2) ?? 1;
  for (const id2 of [...order2].reverse())
    for (const e of forward)
      if (e.from === id2 && len(e.into) + 1 > len(id2)) {
        length.set(id2, len(e.into) + 1);
        next.set(id2, e.into);
      }
  let id = parsed2.find((e) => e.from === "[*]")?.into ?? order2[0];
  while (id !== void 0 && !spine.includes(id)) {
    row7.set(id, spine.length);
    side2.set(id, 0);
    spine.push(id);
    id = next.get(id);
  }
  for (const e of forward) {
    const a = spine.indexOf(e.from), z = spine.indexOf(e.into);
    if (a >= 0 && z > a + 1) spine.slice(a + 1, z).forEach((s) => optional.add(s));
  }
  for (const id2 of order2.filter((o) => !side2.has(o))) {
    const touching = parsed2.flatMap((e) => e.from === id2 ? [e.into] : e.into === id2 ? [e.from] : []).filter((n) => side2.get(n) === 0);
    const before2 = parsed2.filter((e) => e.into === id2 && row7.has(e.from)).map((e) => e.from);
    let column2 = 1, place4 = 0;
    if (touching.length) {
      place4 = Math.min(...touching.map((n) => row7.get(n) ?? 0));
      column2 = parsed2.some((e) => e.from === id2 && side2.get(e.into) === 0) ? 1 : -1;
    } else if (before2.length) {
      place4 = Math.max(...before2.map((b) => row7.get(b) ?? 0)) + 1;
      column2 = before2.map((b) => side2.get(b)).find((s) => s !== 0) ?? 1;
    }
    while ([...side2].some(([k, s]) => s === column2 && row7.get(k) === place4)) place4 += 1;
    row7.set(id2, place4);
    side2.set(id2, column2);
  }
  for (const e of parsed2) {
    const a = row7.get(e.from), z = row7.get(e.into);
    if (a === void 0 || z === void 0 || side2.get(e.from) === 0 && side2.get(e.into) === 0 && Math.abs(a - z) > 1) continue;
    const twin = edges.find((t) => t.from === e.into && t.into === e.from);
    if (twin) twin.both = true;
    else edges.push({ ...e });
  }
  return { order: order2, names: names3, spine, row: row7, side: side2, optional, edges, rows: Math.max(-1, ...row7.values()) + 1 };
}
var d2 = (pts) => `M${pts.map((p) => p.join(" ")).join("L")}`;
var head3 = (tip, back2) => {
  const a = Math.atan2(tip[1] - back2[1], tip[0] - back2[0]);
  return { d: d2([-0.45, 0, 0.45].map((t) => t ? [tip[0] - 8 * Math.cos(a + t), tip[1] - 8 * Math.sin(a + t)] : tip)), cls: "dgh" };
};
function route(f, t, s, m) {
  const down = t.my > f.my;
  if (f.my === t.my) return f.mx < t.mx ? [[f.x + f.w, f.my], [t.x, t.my]] : [[f.x, f.my], [t.x + t.w, t.my]];
  if (f.mx === t.mx && Math.abs(f.my - t.my) <= m.height + m.rowGap + 1) return [[f.mx, down ? f.y + f.h : f.y], [t.mx, down ? t.y : t.y + t.h]];
  if (f.mx === t.mx) {
    const ex = s < 0 ? f.x : f.x + f.w, gx = ex + (s < 0 ? -1 : 1) * (m.gutter - 3);
    return [[ex, f.my], [gx, f.my], [gx, t.my], [ex, t.my]];
  }
  if (s === 0) return [[t.mx > f.mx ? f.x + f.w : f.x, f.my], [t.mx, f.my], [t.mx, down ? t.y : t.y + t.h]];
  return [[f.mx, down ? f.y + f.h : f.y], [f.mx, t.my], [t.mx > f.mx ? t.x : t.x + t.w, t.my]];
}
function place2(g, b, id, at3, counts, was) {
  const n = node(b, id);
  const name = g.names.get(id) ?? id, label6 = String(n["label"] ?? name), tap = n["tap"];
  const base = { id, at: at3, title: label6, tap, chips: [] };
  if (n["limit"] != null) {
    const value7 = String(n["value"] ?? "");
    return { ...base, name: label6, cls: "dgn timer", aria: `${label6} ${value7}, opens its setting`, timer: { value: value7 }, count: null };
  }
  const count = counts[id] ?? 0, before2 = was[id], moved6 = before2 !== void 0 && before2 !== count, opt = g.optional.has(id);
  const cls = `dgn ${String(n["state"] ?? "idle")}${count === 0 ? " zero" : ""}${moved6 ? " moved" : ""}${b["selected"] === id ? " picked" : ""}`;
  const note3 = moved6 ? { cls: "", text: `was ${before2}` } : opt ? { cls: "opt", text: "optional" } : null;
  return { ...base, name, cls, aria: `${name}, ${count} issue${count === 1 ? "" : "s"}${opt ? ", optional" : ""}`, timer: null, count: { n: String(count), note: note3 } };
}
function plan2(g, b, m, counts, was) {
  const centre2 = /* @__PURE__ */ new Map(), used = new Set(g.side.values());
  let left = m.gutter;
  for (const s of [-1, 0, 1].filter((s2) => used.has(s2))) {
    const w2 = m.widths[s + 1] ?? 0;
    centre2.set(s, left + w2 / 2);
    left += w2 + m.gap;
  }
  const box4 = (id) => {
    const s = g.side.get(id) ?? 0, w2 = m.widths[s + 1] ?? 0, y = TOP2 + (g.row.get(id) ?? 0) * (m.height + m.rowGap), mx = centre2.get(s) ?? 0;
    return { x: mx - w2 / 2, y, w: w2, h: m.height, mx, my: y + m.height / 2 };
  };
  const limited = (id) => node(b, id)["limit"] != null;
  const paths = [];
  const first3 = g.spine[0] === void 0 ? null : box4(g.spine[0]);
  if (first3) paths.push({ d: d2([[first3.mx, 16], [first3.mx, first3.y]]), cls: "dge" });
  for (const e of g.edges) {
    const pts = route(box4(e.from), box4(e.into), g.side.get(e.from) ?? 0, m);
    paths.push({ d: d2(pts), cls: limited(e.from) || limited(e.into) ? "dge timer" : "dge" });
    const [tip, back2] = [pts[pts.length - 1], pts[pts.length - 2]];
    if (tip && back2) paths.push(head3(tip, back2));
    const [start2, after] = pts;
    if (e.both && start2 && after) paths.push(head3(start2, after));
  }
  const height2 = TOP2 + g.rows * (m.height + m.rowGap) - m.rowGap + 12;
  return { cls: m.cls, width: left - m.gap + m.gutter, height: height2, dot: first3 ? { cx: first3.mx, cy: 10 } : null, flag: null, paths, places: g.order.map((id) => place2(g, b, id, box4(id), counts, was)) };
}
function diagrams(b) {
  const want = b;
  if (want.layout === "layers") return layers(b);
  const g = chart3(String(b["source"] ?? ""));
  if (!g.order.length) return [];
  const counts = Object.fromEntries(Object.entries(obj2(b["counts"])).map(([k, v]) => [k, Number(v)]));
  const key4 = String(b["id"] ?? ""), prev = seen.get(key4);
  const was = !prev ? {} : same4(prev.counts, counts) ? prev.was : prev.counts;
  seen.set(key4, { counts, was });
  return [WIDE3, PHONE2].map((m) => plan2(g, b, m, counts, was));
}

// react/src/kinds/diagram.ts
var isTap = (v) => typeof v === "object" && v !== null;
function state(p, cx) {
  const note3 = p.count?.note;
  const label6 = h("span", p.cls.split(" ").includes("picked") ? "dgl as-picked-label" : "dgl", null, p.name);
  const chips4 = p.chips.length ? h("span", "dgk", null, ...p.chips.map((t, i) => h("small", "", { key: i }, t))) : null;
  const counted3 = p.count ? [label6, h("span", "dgc", null, p.count.n, note3 ? h("small", note3.cls, null, note3.text) : null)] : [label6, chips4];
  const body6 = p.timer ? [h("span", "", { "aria-hidden": "true" }, "\u29D7"), h("span", "", null, h("span", "dgl", null, p.name), h("span", "dgv", null, p.timer.value))] : counted3;
  const tap = p.tap;
  const own5 = { key: p.id, "aria-label": p.aria, title: p.title, style: { left: p.at.x, top: p.at.y, width: p.at.w, height: p.at.h } };
  return h("div", `${p.cls}${tap ? " tap" : ""}`, { ...own5, ...isTap(tap) ? press(() => cx.tap(tap)) : null }, ...body6);
}
function map(p, cx) {
  const dot2 = p.dot ? h("circle", "dgs", { ...p.dot, r: 6 }) : null;
  const svg2 = h("svg", "", { width: p.width, height: p.height, "aria-hidden": "true" }, dot2, ...p.paths.map((x, i) => h("path", x.cls, { key: i, d: x.d })));
  return h("div", `dgm ${p.cls}`, { key: p.cls, style: { width: p.width, height: p.height } }, svg2, ...p.places.map((x) => state(x, cx)));
}
function diagram({ b, hooks: hooks4 }) {
  const cx = useContext18(Cx);
  const plans = useMemo3(() => diagrams(b), [b]);
  const flag2 = plans[0]?.flag;
  return plans.length ? h("div", "dg", hooks4, flag2 ? h("div", "dgf", { key: "flag" }, flag2) : null, ...plans.map((p) => map(p, cx))) : createElement25(Fallen, { b });
}

// react/src/kinds/diff.ts
import { createElement as createElement26 } from "react";
import { diffFolds, diffHead, diffMark, diffNumbers } from "./core.js";
var line2 = (l, at3) => h("div", `dfl ${diffMark(l)}`, null, ...at3 ? at3.map((n) => h("i", "dfn", null, n)) : [], h("i", "dfm", null, l.slice(0, 1) || " "), l.slice(1));
function hunk(k) {
  const at3 = diffNumbers(k.old, k.new, k.lines);
  const rows5 = k.lines.map((l, i2) => line2(l, at3?.[i2]));
  const out2 = [h("div", "dfk", null, k.at)];
  let i = 0;
  for (const [from, to2] of diffFolds(k.lines)) {
    out2.push(...rows5.slice(i, from), h("details", "dfu", null, h("summary", "dfz", null, `${to2 - from} unchanged lines`), ...rows5.slice(from, to2)));
    i = to2;
  }
  return [...out2, ...rows5.slice(i)];
}
function diff({ b, hooks: hooks4 }) {
  if (typeof b.file !== "string" || !Array.isArray(b.hunks)) return createElement26(Fallen, { b });
  const v = diffHead(b);
  const parts2 = [
    h("span", "dff", null, v.file),
    ...v.tags.map((t) => h("span", "dft", null, t)),
    v.counts.length ? h("span", "dfc", null, ...v.counts.map(([k, t]) => h("i", k, null, t))) : null,
    b.summary != null ? h("span", "dfs", null, b.summary) : null
  ];
  if (!v.hunks) return h("div", "df", hooks4, h("div", "dfh", null, ...parts2));
  const box4 = h("div", "dfb", null, ...b.hunks.flatMap(hunk));
  return h("div", "df", hooks4, h("details", "dfd", { open: b.folded !== true }, h("summary", "dfh", null, ...parts2), box4));
}

// react/src/kinds/editor.ts
import { useContext as useContext19, useEffect as useEffect13, useRef as useRef24, useState as useState28 } from "react";
function editor({ b, hooks: hooks4 }) {
  const cx = useContext19(Cx);
  const [text5, setText] = useState28(null);
  const live3 = useRef24({ b, cx });
  live3.current = { b, cx };
  const timer = useRef24(void 0);
  const area = useRef24(null);
  useEffect13(() => area.current?.focus(), [text5 === null]);
  useEffect13(() => () => clearTimeout(timer.current), []);
  const first3 = b.first ?? 1;
  const lines4 = b.text.split("\n");
  const errs = /* @__PURE__ */ new Map();
  for (const e of b.errors ?? []) if (!errs.has(e.line)) errs.set(e.line, e.message);
  const notes = (cls, keep2) => [...errs].filter(([n]) => keep2(n)).sort((x, y) => x[0] - y[0]).map(([n, m]) => h("p", cls, { key: `e${n}` }, `line ${n} \xB7 ${m}`));
  if (text5 !== null) {
    const edit2 = (e) => {
      const v = e.target.value;
      setText(v);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        const o = live3.current;
        if (v !== o.b.text) void o.cx.act({ action: o.b.action, block: o.b.id, values: { [o.b.name]: v } });
      }, 400);
    };
    const ta = h("textarea", "", { ref: area, name: b.name, value: text5, spellCheck: false, "aria-label": b.name, onChange: edit2 });
    return h("div", "ed on", { ...hooks4, role: "group" }, ta, ...notes("ede", () => true));
  }
  const start2 = () => setText(b.text);
  const key4 = (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    start2();
  };
  const rows5 = lines4.flatMap((t, i) => {
    const m = errs.get(first3 + i);
    return [h("div", m == null ? "edl" : "edl err", null, h("i", "", null, String(first3 + i)), h("span", "", null, t || " ")), m == null ? null : h("p", "ede", null, m)];
  });
  const far = notes("ede far", (n) => n < first3 || n >= first3 + lines4.length);
  return h("div", "ed", { ...hooks4, role: "button", tabIndex: 0, onClick: start2, onKeyDown: key4 }, ...rows5, ...far);
}

// react/src/kinds/face.ts
import { faceFrames, faceName, faceState } from "./core.js";
function face({ b, hooks: hooks4 }) {
  const state3 = faceState(b.state);
  const frames2 = faceFrames(b.face, b.name, state3).map((t, i) => h("i", "", { key: i }, t));
  return h("span", "face", { ...hooks4, "data-face": faceName(b.face, b.name), "data-state": state3 }, ...frames2);
}

// react/src/kinds/filter.ts
import { useContext as useContext20, useRef as useRef25, useState as useState29 } from "react";

// src/core/kind/filter.ts
var OPS = {
  pick: ["is", "is_not"],
  text: ["is", "is_not", "contains"],
  number: ["gt", "lt", "between", "is", "is_not"],
  date: ["between", "gt", "lt", "is"],
  bool: ["is"]
};
var SIGNS = { THB: "\u0E3F", USD: "$", EUR: "\u20AC" };
var isRec = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var isClause = (v) => isRec(v) && typeof v["field"] === "string" && typeof v["op"] === "string" && Array.isArray(v["values"]) && v["values"].every((x) => typeof x === "string");
var allowedOps = (kind) => OPS[kind];
function opLabel(op) {
  if (op === "is_not") return "is not";
  if (op === "gt") return ">";
  if (op === "lt") return "<";
  return op;
}
function opsFor(field4) {
  const base = allowedOps(field4.kind);
  if (!field4.ops?.length) return base;
  const kept4 = field4.ops.filter((o) => base.includes(o));
  return kept4.length ? kept4 : base;
}
function allowsOp(field4, op) {
  if (!allowedOps(field4.kind).includes(op)) return false;
  return !field4.ops || field4.ops.includes(op);
}
function defaultOp(field4) {
  const first3 = field4.ops?.[0];
  if (first3 && allowsOp(field4, first3)) return first3;
  if (field4.kind === "pick" || field4.kind === "bool") return "is";
  if (field4.kind === "text") return field4.options?.length ? "is" : "contains";
  if (field4.kind === "number") return "gt";
  if (field4.kind === "date") return "between";
  return "is";
}
function nextCompatibleOp(field4, clause) {
  const ops = opsFor(field4);
  if (ops.length < 2) return null;
  const start2 = Math.max(0, ops.indexOf(clause.op));
  const compat = (op) => {
    if (op === clause.op || op === "between") return null;
    if ((op === "contains" || op === "gt" || op === "lt") && clause.values.length > 1) {
      return clause.op === "between" && clause.values[0] ? { ...clause, op, values: [clause.values[0]] } : null;
    }
    if (clause.op === "between" && clause.values[0]) return { ...clause, op, values: [clause.values[0]] };
    return { ...clause, op };
  };
  for (let step6 = 1; step6 < ops.length; step6++) {
    const candidate = ops[(start2 + step6) % ops.length];
    if (!candidate) continue;
    const next = compat(candidate);
    if (next) return next;
  }
  return null;
}
function parseFilterNumber(raw) {
  const cleaned = raw.replace(/[,\s]/g, "");
  if (!/^[+-]?([0-9]+\.?[0-9]*|\.[0-9]+)$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}
function parseFilterBool(raw) {
  const s = raw.trim().toLowerCase();
  if (s === "true" || s === "yes" || s === "1") return true;
  if (s === "false" || s === "no" || s === "0") return false;
  return null;
}
function groupedNum(v, digits, fixed3) {
  const s = Math.abs(v).toFixed(digits);
  const [intPart = "0", fracRaw = ""] = s.split(".");
  const frac = fixed3 ? fracRaw : fracRaw.replace(/0+$/, "");
  const intGrouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const out2 = frac ? `${intGrouped}.${frac}` : intGrouped;
  return v < 0 && /[1-9]/.test(out2) ? `-${out2}` : out2;
}
function formatFilterValue(field4, value7, thai2 = false) {
  if (field4.kind === "pick" || field4.kind === "text") {
    return field4.options?.find((o) => o.value === value7)?.label ?? value7;
  }
  if (field4.kind === "bool") {
    const b = parseFilterBool(value7);
    if (b === null) return value7;
    return b ? "yes" : "no";
  }
  if (field4.kind === "date") return dated(value7, field4.era === "be", thai2);
  if (field4.kind === "number") {
    const n = parseFilterNumber(value7);
    if (n === null) return value7;
    if (field4.currency) {
      const fixed3 = Math.abs(n - Math.trunc(n)) > 1e-9;
      return `${SIGNS[field4.currency] ?? field4.currency}${groupedNum(n, 2, fixed3)}`;
    }
    const fmt = groupedNum(n, 2, false);
    return field4.unit ? `${fmt} ${field4.unit}` : fmt;
  }
  return value7;
}
function formatClauseValues(field4, clause, thai2 = false) {
  if (clause.op === "between" && clause.values.length >= 2) {
    const a = formatFilterValue(field4, clause.values[0] ?? "", thai2);
    const b = formatFilterValue(field4, clause.values[1] ?? "", thai2);
    const both = `${a} \u2013 ${b}`;
    return [both, both];
  }
  const parts2 = clause.values.map((v) => formatFilterValue(field4, v, thai2));
  const full2 = parts2.join(", ");
  const short2 = parts2.length > 2 ? `${parts2[0] ?? ""}, ${parts2[1] ?? ""} +${parts2.length - 2}` : full2;
  return [short2, full2];
}
function upsertClause(active, next) {
  const idx = active.findIndex((c) => c.field === next.field && c.op === next.op);
  if (idx < 0) return [...active, next];
  return active.map((c, i) => {
    if (i !== idx) return c;
    if (next.op === "is" || next.op === "is_not") {
      const merged2 = [...c.values];
      for (const v of next.values) if (!merged2.includes(v)) merged2.push(v);
      return { ...c, values: merged2 };
    }
    return { ...c, values: [...next.values] };
  });
}
function legacyFacets(active) {
  const out2 = {};
  for (const c of active) {
    if (c.op !== "is") continue;
    const list5 = out2[c.field] ?? (out2[c.field] = []);
    for (const v of c.values) if (!list5.includes(v)) list5.push(v);
  }
  return out2;
}
function fieldFromColumn(b, col) {
  let kind;
  if (col.kind === "tone" || col.kind === "pick") kind = "pick";
  else if (col.kind === "text") kind = "text";
  else if (col.kind === "number" || col.kind === "money" || col.kind === "bar") kind = "number";
  else if (col.kind === "date") kind = "date";
  else if (col.kind === "check") kind = "bool";
  else return null;
  let options3;
  if (col.kind === "pick") options3 = col.options ?? void 0;
  else if (col.kind === "tone" || col.kind === "text") {
    const vals = facets(b, col);
    if (vals.length) options3 = vals.map((v) => ({ value: v, label: v }));
  }
  return {
    id: col.id,
    label: col.label,
    kind,
    ...options3 ? { options: options3 } : {},
    ...col.unit ? { unit: col.unit } : {},
    ...col.currency ? { currency: col.currency } : {},
    ...col.era ? { era: col.era } : {}
  };
}
function tableFilterFields(b) {
  const extra = b.filters?.fields ?? [];
  const out2 = [];
  for (const c of b.columns) {
    if (c.facet !== true) continue;
    const override = extra.find((f) => f.id === c.id);
    const derived = override ?? fieldFromColumn(b, c);
    if (derived) out2.push(derived);
  }
  for (const f of extra) {
    if (!out2.some((x) => x.id === f.id)) out2.push(f);
  }
  return out2;
}
function matchPick(col, cell4, clause) {
  const plain3 = cellValue(cell4);
  const raw = typeof plain3 === "string" ? plain3 : "";
  const disp = shown(col, cell4, false);
  const hit = (v) => {
    const lo = v.toLowerCase();
    return lo === raw.toLowerCase() || lo === disp.toLowerCase();
  };
  if (clause.op === "is") return clause.values.some(hit);
  if (clause.op === "is_not") return !clause.values.some(hit);
  return false;
}
function matchText(col, cell4, clause) {
  const disp = shown(col, cell4, false).toLowerCase();
  if (clause.op === "is") return clause.values.some((v) => v.toLowerCase() === disp);
  if (clause.op === "is_not") return !clause.values.some((v) => v.toLowerCase() === disp);
  if (clause.op === "contains") return disp.includes((clause.values[0] ?? "").toLowerCase());
  return false;
}
function matchNumber(cell4, clause) {
  const plain3 = cellValue(cell4);
  if (typeof plain3 !== "number" || !Number.isFinite(plain3)) return false;
  if (clause.op === "gt") {
    const b = parseFilterNumber(clause.values[0] ?? "");
    return b !== null && plain3 > b;
  }
  if (clause.op === "lt") {
    const b = parseFilterNumber(clause.values[0] ?? "");
    return b !== null && plain3 < b;
  }
  if (clause.op === "between") {
    const lo = parseFilterNumber(clause.values[0] ?? "");
    const hi = parseFilterNumber(clause.values[1] ?? "");
    return lo !== null && hi !== null && plain3 >= lo && plain3 <= hi;
  }
  const targets = clause.values.map(parseFilterNumber).filter((n) => n !== null);
  if (clause.op === "is") return targets.some((t) => Math.abs(plain3 - t) <= Number.EPSILON);
  if (clause.op === "is_not") return !targets.some((t) => Math.abs(plain3 - t) <= Number.EPSILON);
  return false;
}
function matchDate(cell4, clause) {
  const plain3 = cellValue(cell4);
  if (typeof plain3 !== "string") return false;
  const d3 = plain3.trim();
  if (!d3) return false;
  if (clause.op === "between") {
    const lo = (clause.values[0] ?? "").trim();
    const hi = (clause.values[1] ?? "").trim();
    return lo !== "" && hi !== "" && d3 >= lo && d3 <= hi;
  }
  if (clause.op === "gt") return d3 > (clause.values[0] ?? "").trim();
  if (clause.op === "lt") return d3 < (clause.values[0] ?? "").trim();
  if (clause.op === "is") return clause.values.some((v) => d3 === v.trim());
  return false;
}
function matchBool(cell4, clause) {
  const plain3 = cellValue(cell4);
  if (typeof plain3 !== "boolean" || clause.op !== "is") return false;
  return clause.values.map(parseFilterBool).some((t) => t === plain3);
}
function cellMatchesClause(col, cell4, field4, clause) {
  if (cell4 === void 0) return false;
  if (field4.kind === "pick") return matchPick(col, cell4, clause);
  if (field4.kind === "text") return matchText(col, cell4, clause);
  if (field4.kind === "number") return matchNumber(cell4, clause);
  if (field4.kind === "date") return matchDate(cell4, clause);
  if (field4.kind === "bool") return matchBool(cell4, clause);
  return true;
}
function matchesClauses(b, r, fields2, active) {
  return active.every((clause) => {
    const col = b.columns.find((c) => c.id === clause.field);
    const field4 = fields2.find((f) => f.id === clause.field);
    if (!col || !field4) return true;
    return cellMatchesClause(col, r.cells[col.id], field4, clause);
  });
}
function matchesTable(b, r, fields2, active, query, thai2 = false) {
  if (!matchesClauses(b, r, fields2, active)) return false;
  const words5 = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!words5.length) return true;
  const line5 = b.columns.map((c) => shown(c, r.cells[c.id], thai2).toLowerCase()).join(" ");
  return words5.every((w2) => line5.includes(w2));
}
function facetCounts(b, field4, fields2, active, query, thai2 = false) {
  const out2 = /* @__PURE__ */ new Map();
  const col = b.columns.find((c) => c.id === field4.id);
  if (!col) return out2;
  const others = active.filter((c) => c.field !== field4.id);
  for (const row7 of b.rows) {
    if (row7.group) continue;
    const r = worked(b, row7);
    if (!matchesTable(b, r, fields2, others, query, thai2)) continue;
    const cell4 = r.cells[col.id];
    if (cell4 === void 0) continue;
    const plain3 = cellValue(cell4);
    const key4 = col.kind === "pick" && typeof plain3 === "string" ? plain3 : shown(col, cell4, false);
    out2.set(key4, (out2.get(key4) ?? 0) + 1);
  }
  return out2;
}
function optionTones(b, field4) {
  const out2 = /* @__PURE__ */ new Map();
  const col = b.columns.find((c) => c.id === field4.id);
  if (!col || col.kind !== "tone") return out2;
  for (const row7 of b.rows) {
    const cell4 = row7.cells[col.id];
    const plain3 = cellValue(cell4);
    if (plain3 && typeof plain3 === "object" && !Array.isArray(plain3) && typeof plain3.tone === "string") {
      out2.set(shown(col, cell4, false), plain3.tone);
    }
  }
  return out2;
}
function filterStateEntries(name, fields2, active, query) {
  const out2 = {
    [name]: active.length > 0 ? active.length : null,
    [`${name}.query`]: query ? query : null
  };
  for (const f of fields2) {
    const clause = active.find((c) => c.field === f.id);
    out2[`${name}.${f.id}.op`] = clause ? clause.op : null;
    if (!clause) {
      out2[`${name}.${f.id}`] = null;
    } else if (f.kind === "bool") {
      out2[`${name}.${f.id}`] = parseFilterBool(clause.values[0] ?? "");
    } else if (f.kind === "number" && clause.values.length === 1) {
      const n = parseFilterNumber(clause.values[0] ?? "");
      out2[`${name}.${f.id}`] = n !== null ? n : clause.values.join(",");
    } else {
      out2[`${name}.${f.id}`] = clause.values.join(",");
    }
  }
  return out2;
}
function readStoredFilters(raw) {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) && v.every(isClause) ? v : null;
  } catch {
    return null;
  }
}
function saveTableFilters(b, store, screen2, active) {
  if (b.id && !b.filters?.action) store.put(`b:table-filters:${screen2}:${b.id}`, active.length ? JSON.stringify(active) : null);
}
function initialFilters(b, store, screen2) {
  if (b.filters?.active) return b.filters.active;
  if (!b.id || b.filters?.action) return [];
  return readStoredFilters(store.get(`b:table-filters:${screen2}:${b.id}`)) ?? [];
}
function syncTableFilters(b, store, screen2, prev) {
  const fSeen = JSON.stringify([b.filters?.active ?? null, b.filters?.query ?? null]);
  if (!prev) return { filters: initialFilters(b, store, screen2).map((x) => ({ ...x, values: [...x.values] })), q: b.filters?.query ?? "", fSeen };
  if (prev.fSeen !== fSeen) {
    prev.fSeen = fSeen;
    if (b.filters?.active != null) prev.filters = b.filters.active.map((x) => ({ ...x, values: [...x.values] }));
    if (b.filters?.query != null) prev.q = b.filters.query;
  }
  return prev;
}
function liveTableRow(b, r, sent4, typed4, fill12) {
  const cells = { ...r.cells };
  for (const x of b.columns) {
    const s = sent4(r.id, x.id);
    if (s !== void 0) cells[x.id] = keepDress(r.cells[x.id], s);
  }
  if (typed4?.row === r.id) cells[typed4.col] = keepDress(r.cells[typed4.col], typed4.value);
  if (fill12 && fill12.rows.includes(r.id)) cells[fill12.col] = keepDress(r.cells[fill12.col], fill12.value);
  return r.group ? { ...r, cells } : worked(b, { ...r, cells });
}
function projectTableRows(b, cols2, all, filters, q, sortCol, dir, sel, cellText2) {
  const fields2 = tableFilterFields(b);
  const words5 = q.toLowerCase().split(/\s+/).filter(Boolean);
  const server = !!b.filters?.action;
  const hit = (r) => server || matchesClauses(b, r, fields2, filters) && words5.every((w2) => cols2.some((x) => cellText2(x, at(r, x.id)).toLowerCase().includes(w2)));
  const kept4 = all.filter((r, i) => r.group ? itemsOf(all, i).some(hit) : hit(r));
  const rows5 = sorted(kept4, sortCol, dir);
  const items = rows5.filter((r) => !r.group);
  for (const s of sel) if (!items.some((r) => r.id === s)) sel.delete(s);
  return { rows: rows5, items, sel: sel.size };
}

// src/filter-picker.ts
var ISO = /^\d{4}-\d{2}-\d{2}$/;
var SIGNS2 = { THB: "\u0E3F", USD: "$", EUR: "\u20AC" };
var h2 = (tag2, cls, ...kids4) => {
  const e = document.createElement(tag2);
  if (cls) e.className = cls;
  e.append(...kids4);
  return e;
};
var btn3 = (cls, text5, label6) => {
  const b = Object.assign(h2("button", cls, text5), { type: "button" });
  if (label6) b.setAttribute("aria-label", label6);
  return b;
};
function initDraft(field4, clause) {
  const op = clause?.op ?? defaultOp(field4);
  const vals = clause?.values ?? [];
  const picks = new Set(vals);
  if (field4.kind === "bool" && !vals.length) picks.add("true");
  return { op, picks, a: vals[0] ?? "", b: vals[1] ?? "" };
}
var usesOptions = (field4, op) => (field4.kind === "pick" || field4.kind === "text" && (op === "is" || op === "is_not")) && (field4.options?.length ?? 0) > 0;
function rangeError(field4, a, b) {
  if (!a || !b) return "Enter both start and end values.";
  if (field4.kind === "number") {
    const na = parseFilterNumber(a);
    const nb = parseFilterNumber(b);
    if (na === null || nb === null) return "Enter valid numbers.";
    return na > nb ? "Minimum must be \u2264 maximum." : null;
  }
  if (field4.kind !== "date") return null;
  if (!ISO.test(a) || !ISO.test(b)) return "Use YYYY-MM-DD dates.";
  return a > b ? "Start date must be \u2264 end date." : null;
}
function buildRange(field4, d3) {
  const a = d3.a.trim();
  const b = d3.b.trim();
  const err = rangeError(field4, a, b);
  return err ? { err } : { clause: { field: field4.id, op: "between", values: [a, b] } };
}
function buildClause(field4, d3) {
  const op = d3.op;
  if (field4.kind === "bool") {
    const v2 = [...d3.picks][0] ?? "true";
    return parseFilterBool(v2) === null ? { err: "Choose yes or no." } : { clause: { field: field4.id, op, values: [v2] } };
  }
  if (usesOptions(field4, op)) {
    const values4 = [...d3.picks].filter((v2) => v2.trim() !== "");
    return values4.length ? { clause: { field: field4.id, op, values: values4 } } : { err: "Select at least one option." };
  }
  if (op === "between") return buildRange(field4, d3);
  const v = d3.a.trim();
  if (!v) return { err: "Enter a value." };
  if (field4.kind === "number" && parseFilterNumber(v) === null) return { err: "Enter a valid number." };
  if (field4.kind === "date" && !ISO.test(v)) return { err: "Use a YYYY-MM-DD date." };
  return { clause: { field: field4.id, op, values: [v] } };
}
function renderFieldStep(pop2, fields2, onPick, onClose) {
  const grab = h2("span", "fbp-grab");
  grab.setAttribute("aria-hidden", "true");
  const close3 = btn3("fbp-close", "\xD7", "Close");
  close3.onclick = onClose;
  const hd = h2("div", "fbp-hd", h2("span", "fbp-title", "Add filter"), close3);
  const search2 = Object.assign(h2("input", "fbp-search"), { type: "search", placeholder: "Search fields" });
  search2.setAttribute("aria-label", "Search fields");
  const list5 = h2("div", "fbp-list");
  list5.setAttribute("role", "listbox");
  list5.setAttribute("aria-label", "Filter fields");
  let shown9 = [...fields2];
  let sel = 0;
  const drawList = () => {
    const q = search2.value.trim().toLowerCase();
    shown9 = fields2.filter((f) => !q || f.label.toLowerCase().includes(q) || f.id.toLowerCase().includes(q));
    sel = Math.max(0, Math.min(sel, Math.max(0, shown9.length - 1)));
    list5.replaceChildren(
      ...shown9.map((f, i) => {
        const b = btn3("fbp-fld", "");
        b.setAttribute("role", "option");
        b.setAttribute("aria-selected", String(i === sel));
        b.append(h2("span", "", f.label), h2("span", "fbp-fld-kind", f.kind));
        b.onclick = () => onPick(f);
        return b;
      })
    );
  };
  search2.oninput = () => (sel = 0, drawList());
  const onKey = (e, focusOption) => {
    if (e.key === "ArrowDown" && shown9.length) {
      e.preventDefault();
      sel = (sel + 1) % shown9.length;
      drawList();
      if (focusOption) list5.querySelectorAll(".fbp-fld")[sel]?.focus();
    } else if (e.key === "ArrowUp" && shown9.length) {
      e.preventDefault();
      sel = (sel - 1 + shown9.length) % shown9.length;
      drawList();
      if (focusOption) list5.querySelectorAll(".fbp-fld")[sel]?.focus();
    } else if (e.key === "Enter") {
      const picked3 = shown9[sel];
      if (picked3) {
        e.preventDefault();
        onPick(picked3);
      }
    }
  };
  search2.onkeydown = (e) => onKey(e, false);
  list5.onkeydown = (e) => onKey(e, true);
  drawList();
  pop2.replaceChildren(grab, hd, ...fields2.length > 4 ? [search2] : [], list5);
  (fields2.length > 4 ? search2 : list5.querySelector(".fbp-fld"))?.focus();
}
function renderOptionsBody(field4, d3, opts, sync) {
  const all = field4.options ?? [];
  const counts = opts.counts?.(field4);
  const tones = opts.tones?.(field4);
  const search2 = Object.assign(h2("input", "fbp-search"), { type: "search", placeholder: `Search ${field4.label.toLowerCase()}` });
  search2.setAttribute("aria-label", `Search ${field4.label}`);
  const list5 = h2("div", "fbp-list");
  const draw3 = () => {
    const q = search2.value.trim().toLowerCase();
    const kept4 = all.filter((o) => !q || o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q));
    list5.replaceChildren(
      ...kept4.map((o) => {
        const on = d3.picks.has(o.value);
        const ck = Object.assign(h2("input", ""), { type: "checkbox", checked: on });
        ck.setAttribute("aria-label", o.label);
        const tone3 = tones?.get(o.value) ?? tones?.get(o.label);
        const cnt = counts?.get(o.value) ?? counts?.get(o.label);
        const row7 = h2(
          "label",
          `fbp-opt${on ? " on" : ""}`,
          ck,
          ...tone3 ? [h2("span", `fbp-dot ${tone3}`)] : [],
          h2("span", "fbp-lbl", o.label),
          ...cnt !== void 0 ? [h2("span", "fbp-cnt", String(cnt))] : []
        );
        ck.onchange = () => {
          if (ck.checked) d3.picks.add(o.value);
          else d3.picks.delete(o.value);
          row7.classList.toggle("on", ck.checked);
          sync();
        };
        return row7;
      })
    );
  };
  search2.oninput = draw3;
  draw3();
  return [...all.length > 6 ? [search2] : [], list5];
}
function renderInputsBody(field4, d3, sync, submit) {
  if (field4.kind === "bool") {
    const box4 = h2("div", "fbp-bool");
    const draw3 = () => {
      box4.replaceChildren(
        ...["true", "false"].map((v) => {
          const b = btn3("fbp-op", v === "true" ? "Yes" : "No");
          b.setAttribute("aria-pressed", String(d3.picks.has(v)));
          b.onclick = () => (d3.picks = /* @__PURE__ */ new Set([v]), draw3(), sync());
          return b;
        })
      );
    };
    draw3();
    return [box4];
  }
  const wrap = h2("div", "fbp-inputs");
  const sign2 = field4.currency ? SIGNS2[field4.currency] ?? field4.currency : "";
  const unit4 = field4.unit ?? "";
  const mk = (val, ph, aria2, set) => {
    const i = Object.assign(h2("input", "fbp-in"), {
      type: field4.kind === "date" ? "date" : "text",
      inputMode: field4.kind === "number" ? "decimal" : "text",
      value: val,
      placeholder: ph
    });
    i.setAttribute("aria-label", aria2);
    i.oninput = () => (set(i.value), sync());
    i.onkeydown = (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      submit();
    };
    return h2("div", "fbp-row", ...sign2 ? [h2("span", "fbp-unit", sign2)] : [], i, ...unit4 ? [h2("span", "fbp-unit", unit4)] : []);
  };
  if (d3.op === "between") {
    wrap.append(
      mk(d3.a, field4.kind === "date" ? "YYYY-MM-DD" : "Min", `${field4.label} minimum`, (s) => d3.a = s),
      mk(d3.b, field4.kind === "date" ? "YYYY-MM-DD" : "Max", `${field4.label} maximum`, (s) => d3.b = s)
    );
  } else {
    const hint3 = d3.op === "contains" ? "Contains\u2026" : "Value";
    const ph = field4.kind === "date" ? "YYYY-MM-DD" : hint3;
    wrap.append(mk(d3.a, ph, field4.label, (s) => d3.a = s));
  }
  return [wrap];
}
function valueHeader(field4, onBack, onClose) {
  const grab = h2("span", "fbp-grab");
  grab.setAttribute("aria-hidden", "true");
  const close3 = btn3("fbp-close", "\xD7", "Close");
  close3.onclick = onClose;
  const back2 = onBack ? btn3("fbp-back", "\u2039 Fields", "Back to fields") : null;
  if (back2 && onBack) back2.onclick = onBack;
  return [grab, h2("div", "fbp-hd", ...back2 ? [back2] : [], h2("span", "fbp-title", field4.label), close3)];
}
function renderValueStep(pop2, field4, clause, editIndex, opts, onBack, onClose) {
  const d3 = initDraft(field4, clause);
  const ops = opsFor(field4);
  const [grab, hd] = valueHeader(field4, onBack, onClose);
  const opSeg = h2("div", "fbp-seg");
  opSeg.setAttribute("role", "group");
  opSeg.setAttribute("aria-label", "Operator");
  const opRow = h2("div", "fbp-ops", h2("span", "fbp-ops-lbl", "Operator"), opSeg);
  const bodyHost = h2("div", "");
  bodyHost.style.display = "contents";
  const errEl = h2("p", "fbp-err");
  const applyBtn = btn3("fbp-btn fbp-primary", "Apply");
  const remBtn = editIndex !== void 0 && opts.onRemove ? btn3("fbp-btn", "Remove") : null;
  if (remBtn && editIndex !== void 0 && opts.onRemove) {
    remBtn.onclick = () => (onClose(), opts.onRemove?.(editIndex));
  }
  const sync = () => {
    const res = buildClause(field4, d3);
    applyBtn.disabled = !res.clause;
    errEl.textContent = res.err && (d3.a || d3.b || d3.picks.size) ? res.err : "";
    errEl.hidden = !errEl.textContent;
  };
  const submit = () => {
    const res = buildClause(field4, d3);
    if (!res.clause) {
      errEl.textContent = res.err ?? "Invalid filter.";
      errEl.hidden = false;
      return;
    }
    onClose();
    opts.onApply(res.clause, editIndex);
  };
  applyBtn.onclick = submit;
  const drawBody = () => {
    opSeg.replaceChildren(
      ...ops.map((o) => {
        const b = btn3("fbp-op", opLabel(o));
        b.setAttribute("aria-pressed", String(o === d3.op));
        b.onclick = () => (d3.op = o, drawBody());
        return b;
      })
    );
    bodyHost.replaceChildren(...usesOptions(field4, d3.op) ? renderOptionsBody(field4, d3, opts, sync) : renderInputsBody(field4, d3, sync, submit));
    sync();
  };
  drawBody();
  const ft = h2("div", "fbp-ft", ...remBtn ? [remBtn] : [h2("span", "")], applyBtn);
  pop2.replaceChildren(grab, hd, ...ops.length > 1 ? [opRow] : [], bodyHost, errEl, ft);
  (bodyHost.querySelector("input, button") ?? applyBtn).focus();
}
function positionPicker(pop2, opener3) {
  if (matchMedia("(max-width: 599px)").matches) return;
  const a = opener3.getBoundingClientRect();
  const { width: w2, height: t } = pop2.getBoundingClientRect();
  const gap = 4;
  const below = a.bottom + gap + t <= innerHeight - 8;
  const top4 = below ? a.bottom + gap : Math.max(8, a.top - gap - t);
  const left = Math.max(8, Math.min(a.left, innerWidth - w2 - 8));
  pop2.style.top = `${top4}px`;
  pop2.style.left = `${left}px`;
}
function openFilterPicker(opts) {
  const prev = opts.home.querySelector(":scope > .fbp");
  if (prev) prev.hidePopover?.();
  if (!opts.fields.length) return;
  const pop2 = Object.assign(h2("div", "fbp"), { popover: "auto" });
  pop2.setAttribute("role", "dialog");
  pop2.setAttribute("aria-label", opts.initial ? `Edit ${opts.initial.field.label} filter` : "Add filter");
  opts.home.querySelectorAll(".fbc.editing").forEach((c) => c.classList.remove("editing"));
  const chip3 = opts.opener.closest(".fbc");
  const finish = () => {
    chip3?.classList.remove("editing");
    opts.opener.setAttribute("aria-expanded", "false");
  };
  const close3 = () => {
    finish();
    pop2.hidePopover();
  };
  opts.home.append(pop2);
  chip3?.classList.add("editing");
  opts.opener.setAttribute("aria-expanded", "true");
  pop2.addEventListener("toggle", () => {
    if (pop2.matches(":popover-open")) return;
    finish();
    pop2.remove();
    if (opts.opener.isConnected) opts.opener.focus();
  });
  const showField = (field4, clause, editIndex, allowBack = false) => {
    renderValueStep(pop2, field4, clause, editIndex, opts, allowBack ? () => renderFieldStep(pop2, opts.fields, (f) => showField(f, void 0, void 0, true), close3) : null, close3);
    positionPicker(pop2, opts.opener);
  };
  pop2.showPopover();
  if (opts.initial) {
    showField(opts.initial.field, opts.initial.clause, opts.initial.index, false);
  } else if (opts.fields.length === 1 && opts.fields[0]) {
    showField(opts.fields[0], void 0, void 0, false);
  } else {
    renderFieldStep(pop2, opts.fields, (f) => showField(f, void 0, void 0, true), close3);
    positionPicker(pop2, opts.opener);
  }
}
function focusAfterRemove(home, removedIndex) {
  queueMicrotask(() => {
    if (!home) return;
    const xs = Array.from(home.querySelectorAll(".fbc-x"));
    const target2 = xs[removedIndex] ?? xs[removedIndex - 1] ?? home.querySelector(".fb-add");
    target2?.focus();
  });
}
function openAddPicker(home, opener3, opts) {
  if (!home) return;
  openFilterPicker({
    home,
    opener: opener3,
    fields: opts.fields,
    active: opts.active,
    ...opts.counts ? { counts: opts.counts } : {},
    ...opts.tones ? { tones: opts.tones } : {},
    onApply: (clause) => opts.onChange(upsertClause(opts.active, clause))
  });
}
function openEditPicker(home, opener3, opts, field4, clause, index) {
  if (!home) return;
  openFilterPicker({
    home,
    opener: opener3,
    fields: opts.fields,
    active: opts.active,
    initial: { field: field4, clause, index },
    ...opts.counts ? { counts: opts.counts } : {},
    ...opts.tones ? { tones: opts.tones } : {},
    onApply: (next, editIndex) => {
      if (editIndex === void 0) opts.onChange(upsertClause(opts.active, next));
      else opts.onChange(opts.active.map((c, i) => i === editIndex ? next : c));
    },
    onRemove: (editIndex) => {
      opts.onChange(opts.active.filter((_, i) => i !== editIndex));
      focusAfterRemove(home, editIndex);
    }
  });
}
function tableFilterSetup(b, lang, active, query) {
  const fields2 = tableFilterFields(b);
  const thai2 = lang === "th";
  const counts = (f) => facetCounts(b, f, fields2, active, query, thai2);
  const tones = (f) => optionTones(b, f);
  return { fields: fields2, thai: thai2, counts, tones };
}
function applyTableSearch(b, st, value7, draw3, send5) {
  st.q = value7;
  clearTimeout(st.qTimer);
  const act3 = b.filters?.action;
  if (act3) {
    if (!st.q) send5(act3, { query: "", filters: st.filters });
    else st.qTimer = setTimeout(() => send5(act3, { query: st.q, filters: st.filters }), 250);
  }
  draw3();
}
function submitTableSearchOnEnter(key4, b, st, send5) {
  if (key4 === "Enter" && b.filters?.action) {
    clearTimeout(st.qTimer);
    send5(b.filters.action, { query: st.q, filters: st.filters });
  }
}

// react/src/filter-bar.ts
function addFilterButton(opts) {
  const onClick = (e) => openAddPicker(opts.home.current, e.currentTarget, opts);
  return h("button", "fb-add", { key: "fb-add", type: "button", "aria-haspopup": "dialog", "aria-expanded": "false", onClick }, "+ Add filter");
}
function renderChip(opts, field4, clause, index) {
  const [shortVal, fullVal] = formatClauseValues(field4, clause, opts.thai);
  const nextOp = nextCompatibleOp(field4, clause);
  const edit2 = (opener3) => openEditPicker(opts.home.current, opener3, opts, field4, clause, index);
  const onOp = (e) => {
    if (nextOp) opts.onChange(opts.active.map((c, i) => i === index ? nextOp : c));
    else if (opsFor(field4).length > 1) edit2(e.currentTarget);
  };
  const onRemove = () => {
    opts.onChange(opts.active.filter((_, i) => i !== index));
    focusAfterRemove(opts.home.current, index);
  };
  const xAttrs = { "aria-label": `Remove ${field4.label} filter`, onClick: onRemove };
  const xBtn = opts.action ? btn("\xD7", "fbc-x", void 0, opts.action, xAttrs) : h("button", "fbc-x", { type: "button", ...xAttrs }, "\xD7");
  return h(
    "span",
    "fbc",
    {
      key: `${clause.field}:${clause.op}:${index}`,
      role: "group",
      "aria-label": `Filter: ${field4.label} ${opLabel(clause.op)} ${fullVal}`,
      "data-field": clause.field,
      "data-op": clause.op
    },
    h("span", "fbc-f", null, field4.label),
    h("button", "fbc-op", { type: "button", disabled: !nextOp && opsFor(field4).length < 2, "aria-label": `${field4.label} operator: ${opLabel(clause.op)}`, onClick: onOp }, opLabel(clause.op)),
    h("button", "fbc-v", { type: "button", title: fullVal, "aria-label": `Edit ${field4.label} filter: ${fullVal}`, "aria-haspopup": "dialog", "aria-expanded": "false", onClick: (e) => edit2(e.currentTarget) }, shortVal),
    xBtn
  );
}
function filterBar(opts) {
  const chips4 = opts.active.map((clause, index) => {
    const field4 = opts.fields.find((f) => f.id === clause.field);
    return field4 ? renderChip(opts, field4, clause, index) : null;
  }).filter(Boolean);
  const hasAny = opts.active.length > 0 || (opts.query ?? "").length > 0;
  const searchEl = opts.showSearch ? h("input", "fb-q", {
    key: "fb-q",
    type: "search",
    value: opts.query ?? "",
    placeholder: opts.searchPlaceholder ?? "Search\u2026",
    "aria-label": opts.searchPlaceholder ?? "Filter search",
    onChange: (e) => opts.onQuery?.(e.target.value),
    onKeyDown: (e) => {
      if (e.key === "Enter") opts.onSearchEnter?.();
    }
  }) : null;
  const onClear = () => opts.onClear ? opts.onClear() : opts.onChange([]);
  const clearAll = () => opts.action ? btn("Clear all", "fb-clr", void 0, opts.action, { key: "fb-clr", onClick: onClear }) : h("button", "fb-clr", { key: "fb-clr", type: "button", onClick: onClear }, "Clear all");
  const clr = hasAny ? clearAll() : null;
  const trail3 = opts.countText || clr ? h("div", "fb-trail", { key: "fb-trail" }, opts.countText ? h("span", "fb-cnt", null, opts.countText) : null, clr) : null;
  return h(
    "div",
    opts.standalone ? "fb fb-standalone as-surface" : "fb",
    { key: "fb", role: "region", "aria-label": opts.label ?? "Filters", ...opts.rootAttrs },
    searchEl,
    chips4.length ? h("div", "fb-rail", { key: "fb-rail" }, ...chips4) : null,
    h("div", "fb-acts", { key: "fb-acts" }, opts.fields.length ? addFilterButton(opts) : null, trail3)
  );
}
function tableFilterUi(b, cx, home, active, query, sel, n, onChange, onClear) {
  const setup = tableFilterSetup(b, cx.locale.lang, active, query);
  if (sel > 0 || !setup.fields.length) return {};
  if (!active.length) return n ? { inline: addFilterButton({ home, ...setup, active, onChange }) } : {};
  return { strip: filterBar({ home, ...setup, active, query, ...b.filters?.action ? { action: b.filters.action } : {}, label: `${b.title ?? "Table"} filters`, onChange, onClear }) };
}

// react/src/kinds/filter.ts
var sig = (b) => JSON.stringify([b.active ?? [], b.query ?? ""]);
var notifier = (b, cx) => (nextActive, nextQ, fireAction) => {
  if (b.name) for (const [k, v] of Object.entries(filterStateEntries(b.name, b.fields, nextActive, nextQ))) cx.put(k, v);
  if (fireAction && b.action) void cx.act({ action: b.action, block: b.id, values: { query: nextQ, filters: nextActive } });
};
function filter({ b, hooks: hooks4 }) {
  const cx = useContext20(Cx);
  const box4 = useRef25(null);
  const timer = useRef25(void 0);
  const [seen3, setSeen] = useState29(() => sig(b));
  const [active, setActive] = useState29(() => (b.active ?? []).map((c) => ({ ...c, values: [...c.values] })));
  const [q, setQ] = useState29(() => b.query ?? "");
  const curSig = sig(b);
  if (curSig !== seen3) {
    setSeen(curSig);
    setActive((b.active ?? []).map((c) => ({ ...c, values: [...c.values] })));
    setQ(b.query ?? "");
  }
  const notify = notifier(b, cx);
  const onChange = (next) => (setActive(next), notify(next, q, true));
  const onQuery = (nextQ) => {
    setQ(nextQ);
    clearTimeout(timer.current);
    if (b.name) notify(active, nextQ, false);
    if (!nextQ) notify(active, nextQ, true);
    else if (b.action) timer.current = setTimeout(() => notify(active, nextQ, true), 250);
  };
  const onSearchEnter = () => (clearTimeout(timer.current), notify(active, q, true));
  const onClear = () => (clearTimeout(timer.current), setActive([]), setQ(""), notify([], "", true));
  return filterBar({
    home: box4,
    rootAttrs: { ...hooks4, ref: box4 },
    fields: b.fields,
    active,
    query: q,
    showSearch: b.search !== false,
    ...b.placeholder ? { searchPlaceholder: b.placeholder } : {},
    ...b.action ? { action: b.action } : {},
    label: "Filters",
    ...b.count ? { countText: b.count } : {},
    standalone: true,
    thai: cx.locale.lang === "th",
    onChange,
    onQuery,
    onSearchEnter,
    onClear
  });
}

// src/core/kind/gauge.ts
var clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
var has2 = (v) => typeof v === "number";
var gaugeEmpty = (g) => g.empty || "No data yet";
var gaugeNumber = (g) => has2(g.value) ? String(clamp(g.value)) : "\u2013";
var gaugeFraction = (v) => has2(v) ? clamp(v) / 100 : null;
function gaugeMark(g) {
  const v = g.value;
  if (!has2(v)) return null;
  return (g.marks ?? []).reduce((on, m) => m.at <= v && (!on || m.at > on.at) ? m : on, null);
}
function gaugeReading(g) {
  if (!has2(g.value)) return null;
  const m = gaugeMark(g);
  return m ? `${gaugeNumber(g)}, ${m.label}` : gaugeNumber(g);
}
var sideFigure = (s) => s.text ?? (has2(s.value) ? String(clamp(s.value)) : "\u2013");
var sideReading = (s) => s.sub ? `${sideFigure(s)}, ${s.sub}` : sideFigure(s);
function dialAttrs(name, value7, says2) {
  const f = gaugeFraction(value7);
  if (f === null) return { role: "img", "aria-label": `${name}, ${says2}` };
  return { role: "meter", "aria-label": name, "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(clamp(value7 ?? 0)), "aria-valuetext": says2 };
}

// react/src/kinds/gauge.ts
var dial = (tag2, name, value7, says2, face7, ...kids4) => {
  const f = gaugeFraction(value7);
  return h(tag2, "gd", { ...f === null ? {} : { style: { "--fraction": f } }, ...dialAttrs(name, value7, says2) }, h("i", face7, null), ...kids4);
};
var side = (s) => h("li", "", null, dial("span", s.label, s.value, sideReading(s), "gf as-gauge"), h("span", "gn", null, s.label), h("b", "", null, sideFigure(s)), s.sub ? h("span", "m", null, s.sub) : null);
function gauge({ b, hooks: hooks4 }) {
  const on = gaugeMark(b);
  const marks4 = b.marks ?? [];
  const mark5 = (m) => h("li", m === on ? "on" : "", { "aria-current": m === on ? "true" : void 0 }, m.label);
  const markList = marks4.length ? h("ol", "gk", null, ...marks4.map(mark5)) : null;
  const below = b.value == null ? h("div", "ge", null, gaugeEmpty(b)) : markList;
  const main = h("div", "gm", null, dial("div", b.title, b.value, gaugeReading(b) ?? gaugeEmpty(b), "gf as-gauge primary", h("b", "b-gauge__value", null, gaugeNumber(b))), below);
  const sides = b.sides?.length ? h("ul", "gs", null, ...b.sides.map(side)) : null;
  return h("div", "gg as-surface", hooks4, h("div", "gt b-gauge__title as-title-label", null, b.title), h("div", "gb", null, main, sides));
}

// react/src/kinds/hero.ts
import { useContext as useContext22, useRef as useRef27, useState as useState31 } from "react";
import { haptic as haptic6, heroArt, heroMask } from "./core.js";

// react/src/kinds/media.ts
import { createElement as createElement27, Fragment as Fragment3, useContext as useContext21, useLayoutEffect as useLayoutEffect7, useReducer, useRef as useRef26, useState as useState30 } from "react";
import { toneVar as toneVar9, word as word6 } from "./core.js";

// src/core/kind/media.ts
var SMALL = 0.02;
var SIDE = 0.05;
var MIDDLE = [0.5, 0.5];
var WORDS2 = { arrow: "Arrow", box: "Box", ellipse: "Ellipse", text: "Text", pin: "Pin", highlight: "Highlight", line: "Line" };
var TWO = /* @__PURE__ */ new Set(["arrow", "box", "ellipse", "highlight", "line"]);
var round2 = (x) => Math.round(Math.min(1, Math.max(0, x)) * 1e4) / 1e4 + 0;
var snap = ([x, y]) => [round2(x), round2(y)];
var spot = (p) => p?.length === 2 && p[0] !== void 0 && p[1] !== void 0 ? [p[0], p[1]] : null;
var ends2 = (c) => {
  const at3 = spot(c.at);
  const to2 = c.to === void 0 ? null : spot(c.to);
  return at3 && (c.to === void 0 || to2) ? [at3, to2] : null;
};
var big = ([ax, ay], [tx, ty]) => Math.max(Math.abs(tx - ax), Math.abs(ty - ay)) >= SMALL;
var placed = (c, at3, to2) => {
  const { to: _, ...rest } = c;
  return to2 ? { ...rest, at: snap(at3), to: snap(to2) } : { ...rest, at: snap(at3) };
};
var moved3 = (c, [dx, dy]) => {
  const e = ends2(c);
  if (!e) return null;
  const [[ax, ay], to2] = e;
  const [tx, ty] = to2 ?? [ax, ay];
  const x = Math.min(Math.max(dx, -Math.min(ax, tx)), 1 - Math.max(ax, tx));
  const y = Math.min(Math.max(dy, -Math.min(ay, ty)), 1 - Math.max(ay, ty));
  return placed(c, [ax + x, ay + y], to2 && [tx + x, ty + y]);
};
var stretched = (c, end, [dx, dy]) => {
  const e = ends2(c);
  if (!e?.[1]) return null;
  const [at3, to2] = [e[0], e[1]];
  const [[x, y], fixed3] = end ? [to2, at3] : [at3, to2];
  const pulled2 = snap([x + dx, y + dy]);
  const [a, t] = end ? [fixed3, pulled2] : [pulled2, fixed3];
  return big(a, t) ? placed(c, a, t) : null;
};
var made = (p, at3, to2) => {
  const text5 = p.tool === "text" ? p.text?.trim() && p.text : void 0;
  if (p.tool === "text" && !text5) return null;
  const c = { kind: p.tool };
  if (text5) c.text = text5;
  if (p.group != null) c.group = p.group;
  return placed(c, at3, to2);
};
var drawn4 = (p, from, to2) => {
  const [f, t] = [snap(from), snap(to2)];
  if (p.tool === "pin" || p.tool === "text") return made(p, t, null);
  return TWO.has(p.tool) && big(f, t) ? made(p, f, t) : null;
};
var keyed2 = (p) => {
  const [x, y] = p.at ?? MIDDLE;
  return TWO.has(p.tool) ? made(p, [x - SIDE, y - SIDE], [x + SIDE, y + SIDE]) : made(p, [x, y], null);
};
var toward = ([dx, dy]) => Math.abs(dx) >= Math.abs(dy) ? dx >= 0 ? "right" : "left" : dy >= 0 ? "down" : "up";
var BACK = { left: "right", right: "left", up: "down", down: "up" };
var idOf = (g) => "body" in g ? g.body : "start" in g ? g.start : "end" in g ? g.end : "remove" in g ? g.remove : null;
var of = (b, id) => b.marks?.find((m) => m.id === id);
var live = (b, id, g) => g ? of(b, id) : void 0;
var said4 = (k) => WORDS2[k] ?? k;
var toolKind = (t) => typeof t === "string" ? t : t.kind;
var toolLabel = (t) => (typeof t === "string" ? null : t.label) ?? said4(toolKind(t));
var ninth = ([x, y]) => {
  const row7 = y < 1 / 3 ? "upper" : y < 2 / 3 ? "middle" : "lower";
  const col = x < 1 / 3 ? "left" : x < 2 / 3 ? "centre" : "right";
  return row7 === "middle" && col === "centre" ? "centre" : `${row7} ${col}`;
};
var named5 = (b, id) => {
  const m = of(b, id);
  if (!m) return null;
  const n = (b.marks ?? []).filter((o) => o.kind === m.kind).findIndex((o) => o.id === id) + 1;
  const group3 = m.group != null ? `${m.group}, ` : "";
  const place4 = ninth(spot(m.at) ?? MIDDLE);
  const text5 = m.text ?? "";
  if (m.kind === "text") return `${group3}Text \u201C${text5}\u201D, ${place4}`;
  if (m.kind === "pin" && text5) return `${group3}Pin ${text5}, ${place4}`;
  return `${group3}${said4(m.kind)} ${n}, ${place4}`;
};
var media = {
  word: (b, g) => {
    const id = idOf(g);
    const m = id === null ? null : live(b, id, "body" in g ? b.move : "remove" in g ? b.remove : b.stretch);
    if ("draw" in g) return b.draw != null && b.tools?.some((t) => toolKind(t) === g.draw.tool) && g.draw.tool in WORDS2 ? "draw" : null;
    if (!m || m.fixed === true) return null;
    if ("body" in g) return "move";
    if ("remove" in g) return "remove";
    return m.to != null ? "stretch" : null;
  },
  start: (b, g) => {
    if (!media.word(b, g)) return null;
    const m = of(b, idOf(g) ?? "");
    if (!m) return {};
    const c = m.to != null ? { id: m.id, at: m.at, to: m.to } : { id: m.id, at: m.at };
    const e = ends2(c);
    return e && placed(c, e[0], e[1]);
  },
  candidate: (b, g, r) => {
    const s = media.start(b, g);
    if (!s) return null;
    const d3 = [r.to[0] - r.from[0], r.to[1] - r.from[1]];
    if ("body" in g) return moved3(s, d3);
    if ("start" in g) return stretched(s, false, d3);
    if ("end" in g) return stretched(s, true, d3);
    if ("remove" in g) return { id: g.remove };
    return r.from.every((v) => v >= 0 && v <= 1) ? drawn4(g.draw, r.from, r.to) : null;
  },
  nudge: (b, g, from, by) => {
    const s = media.start(b, g);
    if (!s) return null;
    const k = by.big ? 0.1 : 0.01;
    const d3 = by.dir === "left" ? [-k, 0] : by.dir === "right" ? [k, 0] : by.dir === "up" ? [0, -k] : [0, k];
    const next = "draw" in g && JSON.stringify(from) === JSON.stringify(s) ? keyed2(g.draw) : "body" in g || "draw" in g ? moved3(from, d3) : "start" in g ? stretched(from, false, d3) : "end" in g ? stretched(from, true, d3) : { id: g.remove };
    return next && JSON.stringify(next) !== JSON.stringify(from) ? next : null;
  },
  steps: (b, g) => {
    const s = media.start(b, g);
    if (!s) return [];
    let ways;
    if ("body" in g) ways = [["Move up", "up"], ["Move down", "down"], ["Move left", "left"], ["Move right", "right"]];
    else if ("remove" in g) ways = [["Delete", "right"]];
    else if ("draw" in g) ways = [[`Add ${said4(g.draw.tool).toLowerCase()}`, "right"]];
    else {
      const e = ends2(s);
      if (!e?.[1]) return [];
      const [[ax, ay], [tx, ty]] = [e[0], e[1]];
      const d3 = toward("end" in g ? [tx - ax, ty - ay] : [ax - tx, ay - ty]);
      ways = [["Longer", d3], ["Shorter", BACK[d3]]];
    }
    return ways.map(([n, dir]) => [n, { dir }]).filter(([, n]) => media.nudge(b, g, s, n) !== null);
  },
  says: (b, g, c) => {
    const id = idOf(g);
    const m = id === null ? void 0 : of(b, id);
    if ("remove" in g && c.at === void 0) return `Delete ${named5(b, g.remove) ?? ""}`;
    const kind = c.kind ?? m?.kind ?? "arrow";
    const text5 = c.text ?? m?.text;
    const what = kind === "text" && text5 != null ? `Text \u201C${text5}\u201D` : said4(kind);
    const e = ends2(c);
    if (!e) return what;
    return e[1] ? `${what}, ${ninth(e[0])} to ${ninth(e[1])}` : `${what}, ${ninth(e[0])}`;
  }
};

// src/full.ts
var el2 = (tag2, cls, ...kids4) => {
  const e = document.createElement(tag2);
  e.className = cls;
  e.append(...kids4);
  return e;
};
var SWIPE = 80;
var shown4 = /* @__PURE__ */ new WeakMap();
var button2 = (cls, glyph3, label6) => {
  const b = Object.assign(el2("button", cls, glyph3), { type: "button" });
  b.setAttribute("aria-label", label6);
  return b;
};
var opens = (o, m) => void shown4.set(o, m);
function full(from) {
  const root = from.closest("[data-place]") ?? document;
  const set = Array.from(root.querySelectorAll(".mfo")).filter((e) => shown4.has(e));
  if (!set.includes(from)) set.push(from);
  let at3 = set.indexOf(from);
  const d3 = el2("dialog", "mfv");
  const img = el2("img", "mfi");
  const cap = el2("p", "mfc");
  const x = button2("mfx", "\u2715", "Close");
  const prev = button2("mfp", "\u2039", "Previous");
  const next = button2("mfn", "\u203A", "Next");
  const go3 = (to2) => {
    const e = set[to2];
    const m = e && shown4.get(e);
    if (!m) return;
    at3 = to2;
    Object.assign(img, { src: m.src, alt: m.alt });
    cap.textContent = m.caption ?? "";
    cap.hidden = !m.caption;
    d3.setAttribute("aria-label", m.alt);
    prev.disabled = at3 === 0;
    next.disabled = at3 === set.length - 1;
  };
  d3.append(img, cap, x, ...set.length > 1 ? [prev, next] : []);
  x.onclick = () => d3.close();
  prev.onclick = () => go3(at3 - 1);
  next.onclick = () => go3(at3 + 1);
  d3.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") go3(at3 - 1);
    else if (e.key === "ArrowRight") go3(at3 + 1);
  });
  let y = null;
  d3.addEventListener("pointerdown", (e) => y = e.pointerType === "mouse" ? null : e.clientY);
  d3.addEventListener("pointerup", (e) => {
    if (y !== null && e.clientY - y > SWIPE) d3.close();
    y = null;
  });
  d3.addEventListener("pointercancel", () => y = null);
  d3.addEventListener("close", () => {
    d3.remove();
    const back2 = set[at3];
    if (back2 instanceof HTMLElement) back2.focus();
  });
  go3(at3);
  document.body.append(d3);
  d3.showModal();
  x.focus();
  return d3;
}

// src/loupe.ts
var NS = "http://www.w3.org/2000/svg";
var ZOOM = 4;
var GAP = 28;
var PAD = 8;
var ARMS = [
  [10, 50, 44, 50],
  [56, 50, 90, 50],
  [50, 10, 50, 44],
  [50, 56, 50, 90]
];
var clamp2 = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function xhair() {
  const s = document.createElementNS(NS, "svg");
  for (const [k, v] of Object.entries({ class: "mklpx", viewBox: "0 0 100 100", "aria-hidden": "true" })) s.setAttribute(k, v);
  for (const cls of ["mkh", "mki"]) {
    for (const [x1, y1, x2, y2] of ARMS) {
      const l = document.createElementNS(NS, "line");
      for (const [k, v] of Object.entries({ class: cls, x1, y1, x2, y2 })) l.setAttribute(k, String(v));
      s.append(l);
    }
  }
  return s;
}
function build(z, skip) {
  const box4 = document.createElement("div");
  box4.className = "mklp";
  box4.setAttribute("aria-hidden", "true");
  const stage2 = document.createElement("div");
  stage2.className = "mklps";
  const src = z.querySelector("img")?.getAttribute("src");
  if (src != null) {
    const pic2 = document.createElement("img");
    pic2.setAttribute("src", src);
    pic2.setAttribute("alt", "");
    stage2.append(pic2);
  }
  const art = z.querySelector("svg.mkv");
  if (art) stage2.append(art.cloneNode(true));
  const mko = z.querySelector(".mko");
  if (mko) {
    const top4 = document.createElement("div");
    top4.className = "mko";
    for (const child of Array.from(mko.children)) {
      if (!(child instanceof HTMLElement) || !child.classList.contains("mkla")) continue;
      const mark5 = child.dataset["mark"];
      if (!mark5 || mark5 === skip) continue;
      top4.append(child.cloneNode(true));
    }
    stage2.append(top4);
  }
  box4.append(stage2, xhair());
  return { box: box4, stage: stage2 };
}
function loupe(el4, w2, z, o) {
  let id = null;
  let [x0, y0] = [0, 0];
  let live3 = null;
  const close3 = () => {
    live3?.box.remove();
    live3 = null;
    id = null;
  };
  const place4 = (cx, cy) => {
    if (!live3) return;
    const r = z.getBoundingClientRect();
    const [rw, rh] = [r.width || 1, r.height || 1];
    const [sx, sy] = o?.at ? [clamp2(o.at[0] + (cx - x0) / rw, 0, 1), clamp2(o.at[1] + (cy - y0) / rh, 0, 1)] : [clamp2((cx - r.left) / rw, 0, 1), clamp2((cy - r.top) / rh, 0, 1)];
    const outer = live3.box.offsetWidth || 96;
    const inner = live3.box.clientWidth || outer;
    const [vw, vh] = [window.innerWidth || outer + PAD * 2, window.innerHeight || outer + PAD * 2];
    const above = cy - outer - GAP;
    const top4 = above >= PAD ? above : clamp2(cy + GAP, PAD, Math.max(PAD, vh - outer - PAD));
    const left = clamp2(cx - outer / 2, PAD, Math.max(PAD, vw - outer - PAD));
    Object.assign(live3.box.style, { left: `${left}px`, top: `${top4}px` });
    Object.assign(live3.stage.style, {
      width: `${rw * ZOOM}px`,
      height: `${rh * ZOOM}px`,
      transform: `translate(${inner / 2 - sx * rw * ZOOM}px, ${inner / 2 - sy * rh * ZOOM}px)`
    });
  };
  el4.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || id !== null || el4.dataset["phase"] !== "pressed") return;
    id = e.pointerId;
    [x0, y0] = [e.clientX, e.clientY];
    live3 = build(z, o?.skip);
    w2.append(live3.box);
    place4(e.clientX, e.clientY);
  });
  el4.addEventListener("pointermove", (e) => {
    if (e.pointerId !== id) return;
    const phase = el4.dataset["phase"];
    if (phase !== "pressed" && phase !== "dragging" && phase !== "previewing") return close3();
    place4(e.clientX, e.clientY);
  });
  el4.addEventListener("pointerup", (e) => e.pointerId === id && close3());
  el4.addEventListener("pointercancel", (e) => e.pointerId === id && close3());
  el4.addEventListener("lostpointercapture", (e) => e.pointerId === id && close3());
  el4.addEventListener("blur", close3);
}

// react/src/kinds/media.ts
var TONES4 = ["ok", "warn", "bad", "info", "accent", "ink"];
var HINT = "pick a tool, then drag on the photo";
var ref = () => ({ current: null });
var pc3 = (v) => `${(v ?? 0) * 100}%`;
var tone2 = (m) => typeof m.tone === "string" && TONES4.includes(m.tone) ? ` mk-${m.tone}` : "";
var markTone = (m) => toneVar9(m.tone, "var(--r)");
var str = (v) => typeof v === "string" ? v : void 0;
var idle = (e) => (e.dataset["phase"] ?? "idle") === "idle";
var merged = (m, c) => c?.at ? { ...m, at: c.at, ...c.to ? { to: c.to } : {} } : m;
var isChange = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var places3 = (m) => [m.at, ...m.to ? [m.to] : [], ...m.path ?? []].map((p) => [p[0] ?? 0, p[1] ?? 0]);
var mirror = (from, g) => new MutationObserver(() => from.dataset["phase"] && g.setAttribute("data-phase", from.dataset["phase"])).observe(from, { attributeFilter: ["data-phase"] });
function beside2(el4, wire3) {
  const n = el4.parentElement?.children.length ?? 0;
  wire3();
  el4.after(...Array.from(el4.parentElement?.children ?? []).slice(n));
}
function shape(m, w2, ht) {
  const [x1, y1] = [(m.at[0] ?? 0) * w2, (m.at[1] ?? 0) * ht];
  const [x2, y2] = [(m.to?.[0] ?? m.at[0] ?? 0) * w2, (m.to?.[1] ?? m.at[1] ?? 0) * ht];
  const both = (t, a2) => [h(t, "mkh", a2), h(t, "mki", a2)];
  const r = { x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.abs(x2 - x1), height: Math.abs(y2 - y1) };
  const body6 = m.path ? both("polyline", { points: m.path.map((p) => `${(p[0] ?? 0) * w2},${(p[1] ?? 0) * ht}`).join(" ") }) : m.kind === "line" || m.kind === "arrow" ? both("line", { x1, y1, x2, y2 }) : m.kind === "box" ? both("rect", r) : m.kind === "highlight" ? [h("rect", "mkl", r)] : m.kind === "ellipse" ? both("ellipse", { cx: (x1 + x2) / 2, cy: (y1 + y2) / 2, rx: r.width / 2, ry: r.height / 2 }) : [];
  if (m.kind !== "arrow" || m.path) return body6;
  const [a, len] = [Math.atan2(y2 - y1, x2 - x1), Math.max(w2, ht) * 0.025];
  const [bx, by, s, co] = [x2 - len * Math.cos(a), y2 - len * Math.sin(a), len / 2 * Math.sin(a), len / 2 * Math.cos(a)];
  return [...body6, ...both("polygon", { points: `${x2},${y2} ${bx + s},${by - co} ${bx - s},${by + co}` })];
}
function label3(m) {
  if (m.kind !== "pin" && m.kind !== "text") return null;
  const kids4 = m.kind === "pin" ? [h("i", "mkpd", null), m.text ? h("span", "mkn", null, m.text) : null] : [h("span", "mkt", null, m.text ?? "")];
  const tv = markTone(m);
  return h("span", `mkla${tone2(m)}`, { "aria-hidden": "true", "data-mark": m.id || void 0, style: { left: pc3(m.at[0]), top: pc3(m.at[1]), ...tv ? { "--mk": tv } : void 0 } }, ...kids4);
}
var painted = (b, m, cls = "", g) => {
  const tv = markTone(m);
  const attrs = g || tv ? { ...g ? { ref: g } : void 0, ...tv ? { style: { "--mk": tv } } : void 0 } : null;
  return { art: h("g", `mkd${tone2(m)}${m.fixed ? " fixed" : ""}${cls}`, attrs, ...shape(m, b.width, b.height)), top: label3(m) };
};
function frame2(b, img, art, top4, o = {}) {
  const svg2 = h("svg", "mkv", { viewBox: `0 0 ${b.width} ${b.height}`, preserveAspectRatio: "none", "aria-hidden": "true" }, ...art);
  const z = h("div", "mkz", { ref: o.z, style: { aspectRatio: `${b.width} / ${b.height}` } }, img, svg2, o.under, h("div", "mko", null, ...top4));
  return h("div", `mkw${o.cls ?? ""}`, { ref: o.w, style: { width: `${b.width}px` } }, z);
}
function still2(b, hooks4, open2 = false) {
  const marks4 = b.marks ?? [];
  const alt = marks4.length ? `${b.alt}. ${marks4.length} marks: ${marks4.map((x) => named5(b, x.id)).join("; ")}` : b.alt;
  const size = { width: b.width, height: b.height };
  const v = b.video ? h("video", "", { src: b.src, "aria-label": b.alt, controls: true, preload: "metadata", ...size, poster: b.poster ?? void 0 }) : h("img", "", { src: b.src, alt, loading: "lazy", style: b.width && b.height ? { aspectRatio: `${b.width} / ${b.height}`, contain: "inline-size" } : void 0, ...size });
  const drawn5 = marks4.map((m) => painted(b, m));
  const pic2 = !marks4.length || b.video ? v : frame2(b, v, drawn5.map((p) => p.art), drawn5.map((p) => p.top));
  const body6 = b.video || b.tools?.length || b.draw || !open2 ? pic2 : h("button", "mfo", { type: "button", "aria-label": `Open full screen: ${b.alt}`, ref: (e) => {
    if (e) opens(e, b);
  }, onClick: (e) => full(e.currentTarget) }, pic2);
  return h("figure", "media", hooks4, body6, b.caption ? h("figcaption", "", null, b.caption) : null);
}
function media2({ b, hooks: hooks4 }) {
  const cx = useContext21(Cx);
  const live3 = useRef26(cx);
  live3.current = cx;
  const keep2 = useRef26(/* @__PURE__ */ new Map());
  const v = useRef26({}).current;
  const [, redraw] = useReducer((n) => n + 1, 0);
  const [now2, show3] = useState30(null);
  const [root, z] = [useRef26(null), useRef26(null)];
  const after = useRef26({});
  const k = JSON.stringify([b, cx.locale.lang, v["tool"], v["into"], v["sel"], v["typing"]]);
  const c = { act: (a) => live3.current.act(a), held: keep2.current };
  const wires = [];
  useLayoutEffect7(() => {
    for (const w2 of wires) w2(c);
  }, [k]);
  useLayoutEffect7(() => {
    const { focus, press: press3 } = after.current;
    after.current = {};
    const at3 = (key4) => key4 ? root.current?.querySelector(`[data-key="${CSS.escape(key4)}"]`) : null;
    at3(focus)?.focus();
    at3(press3)?.click();
  });
  if (b.video || b.id == null || !(b.draw ?? b.move ?? b.stretch ?? b.remove)) return still2(b, hooks4, true);
  const again = (press3) => {
    const a = document.activeElement;
    after.current = { focus: a instanceof HTMLElement && root.current?.contains(a) ? a.dataset["key"] : void 0, press: press3 };
    redraw();
  };
  const reach2 = (dx, dy, x, y) => {
    const r = z.current?.getBoundingClientRect() ?? { left: 0, top: 0, width: 1, height: 1 };
    const at3 = (px5, py) => [(px5 - r.left) / (r.width || 1), (py - r.top) / (r.height || 1)];
    return { from: at3(x, y), to: at3(x + dx, y + dy) };
  };
  const o = { b, lang: cx.locale.lang, k, v, shown: now2?.k === k ? now2 : null, show: show3, reach: reach2, again, wires };
  return h("figure", "media mkm", { ...hooks4, ref: root }, createElement27(Fragment3, { key: k }, ...marked2(o, c, z)));
}
function marked2(o, c, z) {
  const { b, v, shown: shown9 } = o;
  const marks4 = b.marks ?? [];
  const kinds2 = (b.tools ?? []).map(toolKind);
  const tool2 = kinds2.find((t) => t === str(v["tool"])) ?? (kinds2.length === 1 ? kinds2[0] : void 0);
  const groups2 = [...new Set(marks4.filter((m) => !m.fixed && m.group != null).map((m) => m.group ?? ""))];
  const into = groups2.find((g) => g === str(v["into"])) ?? groups2[groups2.length - 1];
  const sel = marks4.find((m) => m.id === str(v["sel"]) && !m.fixed);
  const pen2 = (t) => ({ tool: t, ...into != null ? { group: into } : {} });
  const [art, top4, late] = [[], [], []];
  const paint = (m, cls, g) => {
    const p = painted(b, m, cls, g);
    art.push(p.art);
    top4.push(p.top);
  };
  const w2 = ref();
  const out2 = held(c, { block: b, rules: media, grab: { draw: pen2(tool2 ?? kinds2[0] ?? "pin") }, item: "draw" });
  for (const m of marks4) {
    const g = [{ body: m.id }, { end: m.id }, { remove: m.id }].find((x) => media.word(b, x));
    const h0 = g ? held(c, { block: b, rules: media, grab: g, item: m.id }) : void 0;
    const mine = shown9?.item === m.id;
    const d3 = mine ? shown9.c : isChange(h0) ? h0 : null;
    const gr = ref();
    paint(merged(m, d3), !mine && isChange(h0) ? " sent" : "", gr);
    if (mine) late.push(painted(b, m, " ghost").art);
    if (!m.fixed) stops(o, { m, d: d3, gr, sel: m.id === sel?.id, top: top4, w: w2, z });
  }
  if (isChange(out2) && out2.kind) paint({ id: "", kind: out2.kind, at: out2.at ?? [], to: out2.to ?? null, text: out2.text ?? null }, " sent");
  if (shown9?.item === "draw" && shown9.kind && shown9.c.at) paint(merged({ id: "", kind: shown9.kind, at: [] }, shown9.c), " new");
  art.push(...late);
  const zooms2 = b.draw && b.tools?.length === 1 && tool2 === "pin";
  const tools3 = b.draw && b.tools?.length ? bar2(o, { tool: tool2, groups: groups2, into, sel, pen: pen2, zoom: zooms2 ? { w: w2, z } : null }) : null;
  const under2 = b.draw && tool2 ? surface(o, { tool: tool2, pen: pen2(tool2), w: w2, z }) : null;
  if (b.draw && tool2 === "text" && Array.isArray(v["typing"])) top4.push(typing4(o, { at: v["typing"], pen: pen2("text") }));
  const parts2 = [tools3, frame2(b, h("img", "", { src: b.src, alt: b.alt, width: b.width, height: b.height }), art, top4, { w: w2, z, cls: zooms2 ? " zoom" : "", under: under2 })];
  if (!marks4.length && b.draw && b.hint !== false) parts2.push(h("p", "mkhint", null, HINT));
  if (b.caption) parts2.push(h("figcaption", "", null, b.caption));
  return parts2;
}
function over(m) {
  const ps = places3(m);
  const [xs, ys] = [ps.map((p) => p[0]), ps.map((p) => p[1])];
  const [l, t, r, d3] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  return { left: pc3((l + r) / 2), top: pc3((t + d3) / 2), width: `calc(${pc3(r - l)} + 12px)`, height: `calc(${pc3(d3 - t)} + 12px)` };
}
function stops(o, s) {
  const { b, k, v } = o;
  const { m } = s;
  const name = named5(b, m.id) ?? m.id;
  const at3 = merged(m, s.d);
  const follow = (d3) => o.show(d3 && { k, item: m.id, c: d3 });
  const stop3 = ref();
  const pick2 = (e) => {
    if (!idle(e)) return;
    v["sel"] = s.sel ? void 0 : m.id;
    o.again();
  };
  const key4 = (e) => {
    if (e.key === "Enter" && idle(e.currentTarget)) pick2(e.currentTarget);
    else if ((e.key === "Delete" || e.key === "Backspace") && b.remove) {
      v["sel"] = m.id;
      o.again("rm");
    } else return;
    e.preventDefault();
  };
  const own5 = { ref: stop3, role: "button", tabIndex: 0, "aria-roledescription": "mark", "aria-label": name, "data-key": m.id, style: over(at3) };
  s.top.push(h("span", `mk${s.sel ? " sel" : ""}`, { ...own5, onClick: (e) => pick2(e.currentTarget), onKeyDown: key4 }));
  o.wires.push((c) => {
    const [el4, g] = [stop3.current, s.gr.current];
    if (!el4 || !g) return;
    mirror(el4, g);
    const move2 = b.move;
    if (move2) {
      beside2(el4, () => gestured(el4, c, { block: b, gesture: move2, rules: media, grab: { body: m.id }, item: m.id, reach: o.reach, show: follow }));
      if (m.kind === "pin" && s.w.current && s.z.current) loupe(el4, s.w.current, s.z.current, { at: [m.at[0] ?? 0, m.at[1] ?? 0], skip: m.id });
    }
  });
  const to2 = m.to;
  const stretch = b.stretch;
  if (!s.sel || !to2 || !stretch) return;
  for (const end of ["start", "end"]) {
    const grip3 = ref();
    const p = end === "start" ? at3.at : at3.to ?? to2;
    s.top.push(h("span", "mkg", { ref: grip3, role: "button", tabIndex: 0, "aria-label": `${end === "start" ? "Start" : "End"} of ${name}`, "data-key": `${m.id}:${end}`, style: { left: pc3(p[0]), top: pc3(p[1]) } }));
    const grab = end === "start" ? { start: m.id } : { end: m.id };
    o.wires.push((c) => {
      const [el4, g] = [grip3.current, s.gr.current];
      if (!el4 || !g) return;
      mirror(el4, g);
      beside2(el4, () => gestured(el4, c, { block: b, gesture: stretch, rules: media, grab, item: m.id, reach: o.reach, show: follow }));
    });
  }
}
function bar2(o, t) {
  const { b, k, v } = o;
  const draw3 = b.draw;
  const tools3 = (b.tools ?? []).map((one) => {
    const kind = toolKind(one);
    const icon3 = typeof one === "string" ? null : one.icon;
    const r = ref();
    const pick2 = (e) => {
      if (!idle(e.currentTarget)) return;
      [v["tool"], v["typing"]] = [t.tool === kind ? "" : kind, void 0];
      o.again();
    };
    if (draw3) {
      const show3 = (d3) => o.show(d3 && { k, item: "draw", kind, c: d3 });
      const grab = { draw: { ...t.pen(kind), at: [0.5, 0.5] } };
      o.wires.push((c) => {
        const el4 = r.current;
        if (el4) beside2(el4, () => gestured(el4, c, { block: b, gesture: draw3, rules: media, grab, item: "draw", reach: o.reach, show: show3, picked: t.tool === kind }));
      });
    }
    const own5 = { ref: r, type: "button", "aria-label": `${toolLabel(one)} tool`, "aria-pressed": String(t.tool === kind), "data-key": `tool:${kind}`, onClick: pick2 };
    return h("button", "", own5, icon3 ? h("span", "mkti", { "aria-hidden": "true" }, icon3) : null, h("span", "", null, toolLabel(one)));
  });
  const into = (e) => {
    v["into"] = e.currentTarget.value;
    o.again();
  };
  const options3 = t.groups.map((g) => h("option", "", { value: g }, g));
  const groups2 = t.groups.length ? h("label", "mkgp", null, h("span", "m", null, word6(o.lang, "into")), h("select", "", { "aria-label": word6(o.lang, "intoGroup"), value: t.into, onChange: into }, ...options3)) : null;
  const right = h("div", "mkr", null, b.remove ? remove(o, t.sel) : null, ...t.zoom ? zoom(o, t.zoom) : []);
  return h("div", "mkbar", null, h("div", "mktl", { role: "toolbar", "aria-label": "Marks" }, ...tools3), groups2, right);
}
function remove(o, sel) {
  const { b } = o;
  const id = sel && media.word(b, { remove: sel.id }) ? sel.id : null;
  const r = ref();
  const gone2 = b.remove;
  if (id !== null && gone2)
    o.wires.push((c) => {
      const el4 = r.current;
      if (!el4) return;
      let run3 = (_) => {
      };
      beside2(el4, () => run3 = gestured(el4, c, { block: b, gesture: gone2, rules: media, grab: { remove: id }, item: id, reach: o.reach, show: () => {
      } }));
      el4.addEventListener("click", () => run3({ dir: "right" }));
    });
  return h("button", "bad", { ref: r, type: "button", "data-key": "rm", disabled: id === null || void 0 }, h("span", "", null, word6(o.lang, "delete")));
}
function surface(o, s) {
  const { b, k, v } = o;
  const draw3 = b.draw;
  const r = ref();
  if (draw3)
    o.wires.push((c) => {
      const el4 = r.current;
      if (!el4) return;
      const show3 = (d3) => o.show(d3 && { k, item: "draw", kind: s.tool, c: d3 });
      const run3 = gestured(el4, c, { block: b, gesture: draw3, rules: media, grab: { draw: s.pen }, item: "draw", reach: o.reach, show: show3 });
      if (s.tool === "pin" && s.w.current && s.z.current) loupe(el4, s.w.current, s.z.current);
      el4.addEventListener("click", (e) => {
        if (!idle(el4)) return;
        const { to: to2 } = o.reach(0, 0, e.clientX, e.clientY);
        if (s.tool === "text") {
          v["typing"] = to2;
          o.again();
        } else if (s.tool === "pin") {
          s.pen.at = to2;
          run3({ dir: "right" });
        }
      });
    });
  return h("div", "mks", { ref: r });
}
function typing4(o, t) {
  const { b, v } = o;
  const draw3 = b.draw;
  const at3 = [Number(t.at[0]) || 0, Number(t.at[1]) || 0];
  const pen2 = { ...t.pen, at: at3, text: str(v["words"]) ?? "" };
  const [i, add] = [ref(), ref()];
  if (draw3)
    o.wires.push((c) => {
      const [input4, el4] = [i.current, add.current];
      if (!input4 || !el4) return;
      input4.addEventListener("input", () => pen2.text = v["words"] = input4.value);
      const run3 = gestured(el4, c, { block: b, gesture: draw3, rules: media, grab: { draw: pen2 }, item: "draw", reach: () => ({ from: [-1, -1], to: [-1, -1] }), show: () => {
      } });
      const done = () => {
        run3({ dir: "right" });
        [v["typing"], v["words"]] = [void 0, void 0];
      };
      el4.addEventListener("click", done);
      input4.addEventListener("keydown", (e) => {
        if (e.key === "Enter") done();
        if (e.key !== "Escape") return;
        v["typing"] = void 0;
        o.again();
      });
      queueMicrotask(() => input4.isConnected && input4.focus());
    });
  const style = { left: pc3(at3[0]), top: pc3(at3[1]) };
  return h("span", "mkin", { style }, h("input", "", { ref: i, defaultValue: pen2.text, "aria-label": "Text of the new mark" }), h("button", "", { ref: add, type: "button", "data-key": "add" }, h("span", "", null, "add")));
}
function zoom(o, at3) {
  const { v } = o;
  const pct2 = ref();
  const ways = [
    ["\u2212", "Zoom out", (n) => n / 1.25],
    ["", "Fit", () => 1],
    ["+", "Zoom in", (n) => n * 1.25]
  ];
  const refs = ways.map(() => ref());
  o.wires.push(() => {
    const [w2, z, p] = [at3.w.current, at3.z.current, pct2.current];
    if (!w2 || !z || !p) return;
    const apply = (n) => {
      z.style.width = `${n * 100}%`;
      p.textContent = `${Math.round(n * 100)}%`;
    };
    zoomed(w2, v, { min: 1, max: 3, apply });
    const now2 = () => typeof v["zoom"] === "number" ? v["zoom"] : 1;
    ways.forEach(([, , go3], n) => refs[n]?.current?.addEventListener("click", () => apply(v["zoom"] = Math.min(3, Math.max(1, go3(now2()))))));
  });
  return ways.map(([t, name], n) => h("button", "", { ref: refs[n], type: "button", "aria-label": name }, t ? h("span", "", null, t) : h("span", "mkzm", { ref: pct2 })));
}

// react/src/backdrop.ts
import { useLayoutEffect as useLayoutEffect8 } from "react";

// src/gen/shapes.ts
var kinds = {
  "alert": "Alert",
  "boxplot": "Boxplot",
  "button": "Button",
  "card": "Card",
  "carousel": "Carousel",
  "chart": "Chart",
  "chips": "Choice",
  "choice": "Choice",
  "command": "Command",
  "composer": "Composer",
  "config": "Form",
  "diagram": "Diagram",
  "diff": "Diff",
  "editor": "Editor",
  "face": "Face",
  "filter": "Filter",
  "form": "Form",
  "gauge": "Gauge",
  "glance": "Glance",
  "heat": "Heat",
  "hero": "Hero",
  "hover_card": "HoverCard",
  "images": "Images",
  "import": "Import",
  "island": "Island",
  "keyrow": "Keyrow",
  "lines": "Lines",
  "list": "List",
  "media": "Media",
  "message": "Message",
  "modal": "Modal",
  "nav": "Nav",
  "pages": "Pages",
  "pagination": "Pagination",
  "plot": "Plot",
  "prose": "Text",
  "row": "Row",
  "run": "Run",
  "scene": "Scene",
  "screen": "Screen",
  "secret": "Secret",
  "section": "Section",
  "sheet": "Modal",
  "sidebar": "Nav",
  "skeleton": "Skeleton",
  "stat": "Stat",
  "steps": "Steps",
  "table": "Table",
  "terminal": "Terminal",
  "text": "Text",
  "timeline": "Timeline",
  "toast": "Toast",
  "tokens": "Tokens",
  "tool": "Tool",
  "toolbar": "Toolbar",
  "tree": "Tree",
  "web": "Web"
};

// src/core/check.ts
var KINDS = Object.keys(kinds);
var imageUrl3 = (url2) => {
  const s = url2.trim();
  if (!s) return false;
  const clean = s.replace(/[\u0000-\u0020\u007f-\u009f]/g, "");
  const head7 = clean.split(/[/?#]/, 1)[0] ?? "";
  const at3 = head7.indexOf(":");
  if (at3 < 0) return s.includes("/") || s.includes(".");
  const scheme = head7.slice(0, at3).toLowerCase();
  if (scheme === "http" || scheme === "https") return true;
  return scheme === "data" && head7.slice(at3 + 1).toLowerCase() === "image" && clean[head7.length] === "/";
};

// src/core/backdrop.ts
var TILT = 12;
var WAYS = ["right", "down-right", "down", "down-left", "left", "up-left", "up", "up-right"];
var clamp3 = (v, lo = -1, hi = 1) => Math.min(hi, Math.max(lo, v));
var ease = (t) => 1 - (1 - t) ** 3;
function progress(scrollTop, box4) {
  return box4.h > 0 ? clamp3(scrollTop / (0.75 * box4.h), 0, 1) : 0;
}
var flight = (p) => ease(clamp3((p - 0.25) / 0.75, 0, 1));
function face2(item5, box4, dx, dy) {
  const tilt = TILT * clamp3(dx / (0.4 * box4.w));
  if (Math.abs(dx) < 0.05 * box4.w && item5.looks.includes("front")) return { frame: "front", mirror: false, tilt };
  const way = WAYS[Math.round(Math.atan2(dy, dx) / (Math.PI / 4) + 8) % 8] ?? "right";
  if (item5.looks.includes(way)) return { frame: way, mirror: false, tilt };
  const away2 = item5.faces === "right" && dx < 0 || item5.faces === "left" && dx > 0;
  return { frame: "rest", mirror: away2, tilt };
}
function pose(item5, box4, p, pointer, perch2) {
  const d3 = item5.depth / 100;
  const e = ease(p);
  const out2 = clamp3((item5.x - box4.w / 2) / (box4.w / 2));
  let x = out2 * e * box4.w * (0.12 + 0.36 * d3);
  let y = -e * box4.h * (0.07 + 0.63 * d3);
  let scale2 = 1 + 0.35 * d3 * e;
  if (perch2) {
    const t = flight(p);
    x += (perch2.x - x) * t;
    y += (perch2.y - y) * t - Math.sin(Math.PI * t) * 0.1 * box4.h;
    scale2 += (perch2.scale - scale2) * t;
  }
  const look = pointer ? face2(item5, box4, pointer.x - item5.x - x, pointer.y - item5.y - y) : { frame: "rest", mirror: false, tilt: 0 };
  return { x, y, scale: scale2, ...look };
}
var transform = (p) => `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.tilt.toFixed(1)}deg) scale(${(p.mirror ? -p.scale : p.scale).toFixed(3)},${p.scale.toFixed(3)})`;
function blinks(seed) {
  let s = (seed + 1) * 2654435761;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return 3e3 + s / 2147483648 * 4e3;
  };
}
function frames(f) {
  const all = [["rest", f.rest], ...(f.looks ?? []).map((l) => [l.toward, l.src]), ["blink", f.blink]];
  return all.flatMap(([n, s]) => {
    const src = s?.trim();
    return src && imageUrl3(src) ? [[n, src]] : [];
  });
}
function itemAttrs(it) {
  const vars2 = { "--x": `${it.at.x}`, "--y": `${it.at.y}` };
  if (it.compact) Object.assign(vars2, { "--cx": `${it.compact.x}`, "--cy": `${it.compact.y}` });
  vars2["--depth"] = `${it.depth}`;
  if (it.land) vars2["--lx"] = `${it.land.x}`;
  const data2 = {};
  if (it.land) data2["land"] = it.land.on;
  if (it.image.faces) data2["faces"] = it.image.faces;
  if (!it.compact) data2["wide"] = "";
  return { vars: vars2, data: data2 };
}

// src/backdrop.ts
function frame3([name, src]) {
  const i = Object.assign(document.createElement("img"), { src, alt: "" });
  i.setAttribute("aria-hidden", "true");
  i.dataset["frame"] = name;
  i.hidden = name !== "rest";
  return i;
}
var BLINK_MS = 140;
var reduce = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;
var px2 = (e, name) => Number.parseFloat(getComputedStyle(e).getPropertyValue(name)) || 0;
function scroller(e) {
  for (let p = e.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight) return p;
  }
  return document.scrollingElement instanceof HTMLElement ? document.scrollingElement : document.documentElement;
}
function framesOf(slot2) {
  const imgs = Array.from(slot2.querySelectorAll(":scope > img"));
  if (imgs.length) return imgs;
  let data2 = [];
  try {
    data2 = JSON.parse(slot2.dataset["frames"] ?? "[]");
  } catch {
    data2 = [];
  }
  const pairs2 = Array.isArray(data2) ? data2.filter((p) => Array.isArray(p) && typeof p[0] === "string" && typeof p[1] === "string") : [];
  return pairs2.map(frame3);
}
function bird(slot2, i) {
  const land2 = slot2.dataset["land"] ?? null;
  let node3 = slot2;
  let moved6 = false;
  if (land2 !== null) {
    moved6 = slot2.querySelector(":scope > img") !== null;
    node3 = document.createElement("div");
    node3.className = "bd-f";
    node3.style.setProperty("--lx", slot2.style.getPropertyValue("--lx"));
    node3.append(...framesOf(slot2));
    slot2.append(node3);
  }
  const frames2 = new Map(Array.from(node3.querySelectorAll(":scope > img")).map((f) => [f.dataset["frame"] ?? "", f]));
  return { slot: slot2, node: node3, placed: null, land: land2, moved: moved6, target: null, perch: null, frames: frames2, shown: "rest", blink: false, timer: null, next: blinks(i) };
}
function show(b, name) {
  const want = b.frames.has(name) ? name : "rest";
  if (want === b.shown) return;
  const was = b.frames.get(b.shown);
  const now2 = b.frames.get(want);
  if (was) was.hidden = true;
  if (now2) now2.hidden = false;
  b.shown = want;
}
function perchIn(t, owner, perches) {
  const have = Array.from(t.children).find((c) => c instanceof HTMLElement && c.classList.contains("bd-perch") && c.dataset["bdOwner"] === owner);
  if (have) return have;
  const p = document.createElement("div");
  p.className = "bd-perch";
  p.dataset["bdOwner"] = owner;
  if (getComputedStyle(t).position === "static") t.classList.add("has-perch");
  t.append(p);
  perches.add(p);
  return p;
}
function perch(b, at3, target2, r) {
  const tr = target2.getBoundingClientRect();
  const w2 = b.slot.offsetWidth || 1;
  const near = px2(b.slot, "--bd-hi") || w2;
  const tall3 = near * ((b.node.offsetHeight || w2) / w2);
  const x = tr.left - r.left + tr.width * px2(b.slot, "--lx") / 100;
  return { x: x - at3.x, y: tr.top - r.top - tall3 / 2 - at3.y, scale: near / w2 };
}
var Flock = class {
  constructor(holder3, layer3) {
    this.media = reduce();
    this.perches = /* @__PURE__ */ new Set();
    this.shown = /* @__PURE__ */ new Map();
    this.resize = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.relayout()) : null;
    this.io = typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => this.onSeen(es)) : null;
    this.mo = new MutationObserver(() => this.onMutate());
    this.still = false;
    this.box = { w: 0, h: 0 };
    this.left = 0;
    this.top = 0;
    this.edge = 0;
    this.scroll = document.documentElement;
    this.pointer = null;
    this.frameId = 0;
    this.laid = false;
    this.seen = true;
    this.live = true;
    this.mark = () => {
      if (this.live && this.seen && !this.frameId) this.frameId = requestAnimationFrame(() => this.laid ? this.draw() : this.layout());
    };
    this.awake = () => {
      this.rest();
      if (this.still || !this.seen || document.visibilityState === "hidden") return;
      for (const b of this.birds) if (b.frames.has("blink")) this.blink(b);
    };
    this.onPointer = (e) => {
      if (e.pointerType === "touch") return;
      this.pointer = { x: e.clientX, y: e.clientY };
      this.mark();
    };
    this.onMedia = () => {
      this.still = !!this.media?.matches;
      this.layer.toggleAttribute("data-live", !this.still);
      this.listen(!this.still);
      this.awake();
      this.relayout();
    };
    this.holder = holder3;
    this.layer = layer3;
    this.birds = Array.from(layer3.querySelectorAll(":scope > .bd-i")).map(bird);
    this.landers = this.birds.filter((b) => b.land !== null);
    this.owner = holder3.dataset["id"] ?? holder3.id;
    this.root = holder3.closest('[data-block="screen"]') ?? document.body;
    this.still = !!this.media?.matches;
    this.media?.addEventListener("change", this.onMedia);
    this.mo.observe(this.root, { childList: true, subtree: true });
    this.onMedia();
  }
  find(id) {
    return this.root.querySelector(`[data-id="${CSS.escape(id)}"]`) ?? document.getElementById(id);
  }
  target(b) {
    const t = b.land === null ? null : this.find(b.land);
    return !t || t === this.holder || this.holder.contains(t) || t.offsetParent === null ? null : t;
  }
  layout() {
    this.laid = true;
    if (!this.holder.isConnected) return this.stop();
    const r = this.holder.getBoundingClientRect();
    this.scroll = scroller(this.holder);
    this.box = { w: r.width, h: r.height };
    this.left = r.left;
    this.edge = this.scroll === document.scrollingElement ? 0 : this.scroll.getBoundingClientRect().top;
    this.top = r.top - this.edge + this.scroll.scrollTop;
    for (const b of this.birds) {
      const s = b.slot;
      b.placed = s.offsetParent === null ? null : { x: s.offsetLeft, y: s.offsetTop, depth: px2(s, "--depth"), faces: s.dataset["faces"] ?? null, looks: [...b.frames.keys()] };
      b.target = this.target(b);
      b.perch = b.target && b.placed ? perch(b, b.placed, b.target, r) : null;
    }
    this.draw();
  }
  draw() {
    this.frameId = 0;
    if (!this.holder.isConnected) return this.stop();
    const p = this.still ? 0 : progress(this.scroll.scrollTop - this.top, this.box);
    const at3 = this.pointer && !this.still ? { x: this.pointer.x - this.left, y: this.pointer.y - (this.edge + this.top - this.scroll.scrollTop) } : null;
    for (const b of this.birds) if (b.placed) this.drawOne(b, b.placed, p, at3);
  }
  drawOne(b, placed4, p, at3) {
    const perched = b.perch !== null && (this.still || p >= 1);
    if (b.land !== null) {
      const into = perched && b.target ? perchIn(b.target, this.owner, this.perches) : b.slot;
      if (b.node.parentElement !== into) into.append(b.node);
    }
    const near = at3 && perched && b.perch ? { x: at3.x - b.perch.x, y: at3.y - b.perch.y } : at3;
    const pz = pose(placed4, this.box, perched ? 0 : p, near, perched ? null : b.perch);
    b.node.style.transform = this.still ? "" : transform(perched ? { ...pz, x: 0, y: 0, scale: 1 } : pz);
    show(b, b.blink ? "blink" : pz.frame);
  }
  relayout() {
    this.laid = false;
    this.mark();
  }
  blink(b) {
    if (b.timer) clearTimeout(b.timer);
    b.timer = setTimeout(() => {
      b.blink = true;
      this.mark();
      b.timer = setTimeout(() => {
        b.blink = false;
        this.mark();
        this.blink(b);
      }, BLINK_MS);
    }, b.next());
  }
  rest() {
    for (const b of this.birds) {
      if (b.timer) clearTimeout(b.timer);
      b.timer = null;
      b.blink = false;
    }
  }
  onSeen(es) {
    for (const e of es) this.shown.set(e.target, e.isIntersecting);
    this.seen = [...this.shown.values()].some(Boolean);
    this.awake();
    this.mark();
  }
  onMutate() {
    if (!this.holder.isConnected) return this.stop();
    if (this.landers.some((b) => b.target ? !b.target.isConnected : this.target(b) !== null)) this.relayout();
  }
  listen(on) {
    if (on) {
      addEventListener("pointermove", this.onPointer, { passive: true });
      addEventListener("scroll", this.mark, { passive: true, capture: true });
      document.addEventListener("visibilitychange", this.awake);
    } else {
      removeEventListener("pointermove", this.onPointer);
      removeEventListener("scroll", this.mark, { capture: true });
      document.removeEventListener("visibilitychange", this.awake);
    }
    this.resize?.disconnect();
    this.io?.disconnect();
    this.shown.clear();
    this.seen = true;
    if (!on) return;
    const watched = [this.holder, ...this.landers.map((b) => b.land === null ? null : this.find(b.land))];
    for (const t of watched) {
      if (!t) continue;
      this.resize?.observe(t);
      this.io?.observe(t);
    }
  }
  stop() {
    if (!this.live) return;
    this.live = false;
    if (this.frameId) cancelAnimationFrame(this.frameId);
    this.listen(false);
    this.rest();
    this.mo.disconnect();
    this.media?.removeEventListener("change", this.onMedia);
    for (const b of this.landers) {
      if (b.moved) b.slot.append(...b.frames.values());
      b.node.remove();
    }
    for (const p of this.perches) {
      p.parentElement?.classList.remove("has-perch");
      p.remove();
    }
  }
};
function backdrop(holder3) {
  const layer3 = holder3.querySelector(":scope > .bd");
  if (!layer3) return () => {
  };
  const flock = new Flock(holder3, layer3);
  return () => flock.stop();
}

// react/src/backdrop.ts
var data = (d3) => Object.fromEntries(Object.entries(d3).map(([k, v]) => [`data-${k}`, v]));
function layer2(b) {
  if (!b) return null;
  const items = b.items.map((it, i) => {
    const { vars: vars2, data: d3 } = itemAttrs(it);
    const at3 = { key: i, style: vars2, ...data(d3) };
    const all = frames(it.image);
    if (it.land) return h("div", "bd-i", { ...at3, "data-slot": "", "data-frames": JSON.stringify(all) });
    return h("div", "bd-i", at3, ...all.map(([n, src]) => h("img", "", { key: n, src, alt: "", "aria-hidden": "true", "data-frame": n, hidden: n !== "rest" })));
  });
  return h("div", "bd", { role: "img", "aria-label": b.label }, ...items);
}
var holder = (cls, b) => b ? `${cls} has-bd` : cls;
function useBackdrop(ref3, b) {
  useLayoutEffect8(() => ref3.current && b ? backdrop(ref3.current) : void 0, [ref3, b]);
}

// react/src/kinds/hero.ts
var hidden2 = { alt: "", "aria-hidden": "true" };
function hero({ b, hooks: hooks4 }) {
  const cx = useContext22(Cx);
  const [broken, setBroken] = useState31(false);
  const ref3 = useRef27(null);
  useBackdrop(ref3, b.backdrop);
  const acts3 = (b.actions ?? []).map((a, i) => {
    const tap = a.tap;
    const go3 = tap ? () => (haptic6(a.haptic), cx.tap(tap)) : () => void cx.act({ action: a.action ?? "", block: b.id, values: a.values ?? {}, confirm: a.confirm, haptic: a.haptic, form: a.form });
    const url2 = urlOf(tap);
    return act(a, i === 0 ? "primary" : "", cx, url2, url2 ? void 0 : go3);
  });
  const logo = heroArt(b.logo);
  const mark5 = broken ? void 0 : heroArt(b.wordmark);
  const title3 = mark5 ? h("h1", "b-hero__title has-wordmark", null, h("span", "b-sr", null, b.title), h("span", "b-hero__wordmark", { "aria-hidden": "true", style: { "--wm": heroMask(mark5) } }, h("img", "", { src: mark5, ...hidden2, onError: () => setBroken(true) }))) : h("h1", "b-hero__title", null, b.title);
  const sub = b.subtitle ? h("p", "b-hero__subtitle", null, b.subtitle) : null;
  return h("header", holder("hero", b.backdrop), { ...hooks4, ref: ref3 }, layer2(b.backdrop), logo ? h("img", "b-hero__logo", { src: logo, ...hidden2 }) : null, title3, sub, b.media ? still2(b.media, {}) : null, acts3.length ? h("div", "bar b-hero__actions", null, ...acts3) : null);
}

// react/src/kinds/hover_card.ts
import { createElement as createElement28, Fragment as Fragment4, useContext as useContext23, useLayoutEffect as useLayoutEffect9, useRef as useRef28 } from "react";

// src/hover.ts
var OPEN_MS = 300;
var CLOSE_MS = 150;
var WARM_MS = 400;
var FOCUSABLE = "a[href],button,input,select,textarea,[tabindex]";
var PHONE3 = "(max-width: 599px)";
var named6 = (b) => b.title ?? ["title", "label", "markdown"].map((k) => k in b.trigger ? Reflect.get(b.trigger, k) : null).find((v) => typeof v === "string" && v !== "") ?? "Preview";
var navigates = (b) => ["tap", "action", "url"].some((k) => k in b && Reflect.get(b, k) != null);
function placed2(t, w2, h5, vw, vh, side2, rtl2, off2, gap) {
  const clamp5 = (v, lo, hi) => Math.max(lo, Math.min(v, Math.max(lo, hi)));
  const across2 = side2 === "start" || side2 === "end";
  if (across2) {
    const after = side2 === "end" !== rtl2;
    const right = t.x + t.w + off2, left = t.x - off2 - w2;
    const fitsRight = right + w2 <= vw - gap, fitsLeft = left >= gap;
    const goRight = after ? fitsRight || !fitsLeft : !fitsLeft && fitsRight;
    const x2 = clamp5(goRight ? right : left, gap, vw - gap - w2);
    return { x: x2, y: clamp5(t.y, gap, vh - gap - h5), side: goRight === !rtl2 ? "end" : "start" };
  }
  const below = t.y + t.h + off2, above = t.y - off2 - h5;
  const fitsBelow = below + h5 <= vh - gap, fitsAbove = above >= gap;
  const down = side2 === "top" ? !fitsAbove && fitsBelow : fitsBelow || !fitsAbove;
  const x = clamp5(rtl2 ? t.x + t.w - w2 : t.x, gap, vw - gap - w2);
  return { x, y: clamp5(down ? below : above, gap, vh - gap - h5), side: down ? "bottom" : "top" };
}
var warm = Number.NEGATIVE_INFINITY;
var shut2 = null;
var px3 = (e, name) => parseFloat(getComputedStyle(e).getPropertyValue(name)) || 0;
var inert = (b) => !navigates(b) && !["button", "choice", "chips", "form", "config"].includes(b.type);
function position(trigger, pop2, side2) {
  if (matchMedia(PHONE3).matches) return pop2.style.removeProperty("translate"), void delete pop2.dataset["side"];
  const r = trigger.getBoundingClientRect();
  const rtl2 = getComputedStyle(trigger).direction === "rtl";
  const p = placed2({ x: r.left, y: r.top, w: r.width, h: r.height }, pop2.offsetWidth, pop2.offsetHeight, innerWidth, innerHeight, side2, rtl2, px3(pop2, "--s2"), px3(pop2, "--s3"));
  pop2.style.setProperty("translate", `${p.x}px ${p.y}px`);
  pop2.dataset["side"] = p.side;
}
function control(trigger, pop2, o) {
  let timer;
  const open2 = () => pop2.matches(":popover-open");
  const stop3 = () => clearTimeout(timer);
  const c = {
    open: open2,
    stop: stop3,
    touched: false,
    inside: (n) => n instanceof Node && (trigger.contains(n) || pop2.contains(n) || !!o.preview?.contains(n)),
    home: () => (trigger.matches(FOCUSABLE) ? trigger : trigger.querySelector(FOCUSABLE))?.focus(),
    show: () => {
      stop3();
      if (open2()) return;
      if (shut2 && shut2 !== c.hide) shut2();
      pop2.showPopover();
      position(trigger, pop2, o.side);
    },
    hide: () => {
      stop3();
      if (open2()) pop2.hidePopover();
    },
    later: (f, ms) => {
      stop3();
      timer = setTimeout(f, ms);
    }
  };
  return c;
}
function toggled2(trigger, pop2, c, keys4, scrolled) {
  const now2 = c.open();
  trigger.setAttribute("aria-expanded", String(now2));
  if (now2) {
    shut2 = c.hide;
    addEventListener("scroll", scrolled, { capture: true, passive: true });
    document.addEventListener("keydown", keys4);
    return;
  }
  if (shut2 === c.hide) shut2 = null;
  warm = performance.now();
  removeEventListener("scroll", scrolled, { capture: true });
  document.removeEventListener("keydown", keys4);
  if (pop2.contains(document.activeElement)) c.home();
}
function hovering(trigger, pop2, o) {
  const c = control(trigger, pop2, o);
  const enter = (e) => {
    if (e.pointerType === "touch") return;
    if (c.open()) return c.stop();
    c.later(c.show, shut2 !== null && shut2 !== c.hide || performance.now() - warm < WARM_MS ? 0 : OPEN_MS);
  };
  const leave2 = (e) => e.pointerType === "touch" || c.inside(e.relatedTarget) || c.later(c.hide, c.open() ? CLOSE_MS : 0);
  const focused = (e) => e.target instanceof Element && e.target.matches(":focus-visible") && trigger.contains(e.target) && !c.open() && c.later(c.show, OPEN_MS);
  const keys4 = (e) => {
    if (!(e instanceof KeyboardEvent) || e.key !== "Escape" || !c.open()) return;
    e.preventDefault();
    e.stopPropagation();
    c.hide();
    c.home();
  };
  const tapped = (e) => {
    if (o.navigates && e.currentTarget !== o.preview) return c.hide();
    e.preventDefault();
    if (c.open() && c.touched) c.hide();
    else c.show();
  };
  const scrolled = (e) => e.target instanceof Node && pop2.contains(e.target) || matchMedia(PHONE3).matches || c.hide();
  const pressed5 = (e) => (c.touched = e.pointerType !== "mouse", c.open() && !c.inside(e.target) && c.hide());
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-expanded", "false");
  const pointer = (f) => (e) => void (e instanceof PointerEvent && f(e));
  const focus = (f) => (e) => void (e instanceof FocusEvent && f(e));
  const blurred = focus((e) => c.inside(e.relatedTarget) || c.hide());
  const on = [
    [trigger, "pointerenter", pointer(enter)],
    [trigger, "pointerleave", pointer(leave2)],
    [pop2, "pointerenter", pointer(enter)],
    [pop2, "pointerleave", pointer(leave2)],
    [trigger, "focusin", focus(focused)],
    [trigger, "focusout", blurred],
    [pop2, "focusout", blurred],
    [document, "pointerdown", pointer(pressed5)],
    [trigger, "click", tapped],
    [pop2, "toggle", () => toggled2(trigger, pop2, c, keys4, scrolled)],
    ...o.preview ? [[o.preview, "click", tapped]] : []
  ];
  for (const [t, k, f] of on) t.addEventListener(k, f);
  return () => {
    c.stop();
    for (const [t, k, f] of on) t.removeEventListener(k, f);
    removeEventListener("scroll", scrolled, { capture: true });
    document.removeEventListener("keydown", keys4);
  };
}
var panel = (screen2, key4, said9) => ({ id: popoverId(screen2, `hover-${key4}`), popover: "manual", role: "dialog", "aria-label": said9 });

// src/tip.ts
var tipPanel = (screen2, key4, said9, dismiss3) => ({
  id: popoverId(screen2, `tip-${key4}`),
  popover: dismiss3?.tap_outside === false ? "manual" : "auto",
  role: "dialog",
  "aria-label": said9
});
var px4 = (e, name) => parseFloat(getComputedStyle(e).getPropertyValue(name)) || 0;
function place3(anchor, pop2) {
  const r = anchor.getBoundingClientRect();
  const rtl2 = getComputedStyle(anchor).direction === "rtl";
  const w2 = pop2.offsetWidth, gap = px4(pop2, "--s3"), mid = r.left + r.width / 2;
  const p = placed2({ x: r.left, y: r.top, w: r.width, h: r.height }, w2, pop2.offsetHeight, innerWidth, innerHeight, null, rtl2, px4(pop2, "--s2"), gap);
  const x = Math.max(gap, Math.min(mid - w2 / 2, innerWidth - gap - w2));
  const edge2 = px4(pop2, "--radius") + px4(pop2, "--s2");
  pop2.style.setProperty("translate", `${x}px ${p.y}px`);
  pop2.style.setProperty("--tp-at", `${Math.max(edge2, Math.min(mid - x, w2 - edge2))}px`);
  pop2.dataset["side"] = p.side;
}
function tipping(anchor, pop2, after) {
  let timer;
  let was = false;
  const open2 = () => pop2.matches(":popover-open");
  const sized3 = new ResizeObserver(() => open2() && place3(anchor, pop2));
  const pressed5 = () => void (was = open2());
  const tapped = () => {
    const shut5 = was;
    was = false;
    if (shut5) return void (open2() && pop2.hidePopover());
    if (!open2()) pop2.showPopover();
  };
  const keyed3 = (e) => {
    if (e.target !== anchor || e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    pressed5();
    tapped();
  };
  const toggled3 = () => {
    const now2 = open2();
    anchor.setAttribute("aria-expanded", String(now2));
    clearTimeout(timer);
    if (!now2) return sized3.disconnect();
    place3(anchor, pop2);
    sized3.observe(pop2);
    if (after != null) timer = setTimeout(() => open2() && pop2.hidePopover(), after);
  };
  const keys4 = (e) => e instanceof KeyboardEvent && keyed3(e);
  anchor.setAttribute("aria-expanded", "false");
  anchor.addEventListener("pointerdown", pressed5);
  anchor.addEventListener("click", tapped);
  anchor.addEventListener("keydown", keys4);
  pop2.addEventListener("toggle", toggled3);
  return () => {
    clearTimeout(timer);
    sized3.disconnect();
    anchor.removeEventListener("pointerdown", pressed5);
    anchor.removeEventListener("click", tapped);
    anchor.removeEventListener("keydown", keys4);
    pop2.removeEventListener("toggle", toggled3);
  };
}
var shell = (tap, key4, screen2, said9, dismiss3) => tap ? { cls: "tpc as-surface", mark: "tpw", at: tipPanel(screen2, key4, said9, dismiss3) } : { cls: "hvc as-surface", mark: "hvg", at: panel(screen2, key4, said9) };
var alive = (tap, trigger, pop2, after, o) => tap ? tipping(trigger, pop2, after) : hovering(trigger, pop2, o);

// react/src/kinds/hover_card.ts
var toned = (s) => typeof s === "string" ? { text: s, tone: null } : s;
function hoverCard({ b, hooks: hooks4 }) {
  const cx = useContext23(Cx);
  const at3 = useRef28(null);
  const pop2 = useRef28(null);
  const pv = useRef28(null);
  const tap = b.open === "tap";
  const nav2 = !tap && navigates(b.trigger);
  const after = b.dismiss?.after_ms;
  const side2 = b.side;
  useLayoutEffect9(() => {
    const t = at3.current, p = pop2.current;
    return t && p ? alive(tap, t, p, after, { side: side2, navigates: nav2, preview: pv.current }) : void 0;
  }, [side2, nav2, tap, after]);
  const said9 = named6(b);
  const hide = () => pop2.current?.hidePopover();
  const s = b.subtitle ? toned(b.subtitle) : null;
  const acts3 = (b.actions ?? []).map((a, n) => {
    const tap2 = a.tap;
    const go3 = () => (tap2 ? cx.tap(tap2) : void cx.act({ action: a.action ?? "", block: b.id, values: a.values ?? {}, confirm: a.confirm, form: a.form }), hide());
    const url2 = urlOf(tap2);
    return createElement28(Fragment4, { key: n }, act(a, "", cx, url2, url2 ? void 0 : go3));
  });
  const sh = shell(tap, b.id ?? said9, cx.screen, said9, b.dismiss);
  const own5 = tap || inert(b.trigger) ? { tabIndex: 0, role: "button", "aria-label": said9 } : {};
  return h(
    "div",
    "hva",
    hooks4,
    h("div", "hvt", { ref: at3, ...own5 }, createElement28(Block, { b: b.trigger })),
    nav2 ? btn("\u22EF", "hvp", void 0, void 0, { ref: pv, "aria-label": `Preview ${said9}` }) : null,
    h(
      "div",
      sh.cls,
      { ref: pop2, ...sh.at },
      h("span", sh.mark, { "aria-hidden": "true" }),
      head4(b, cx, said9, hide),
      s ? h("p", `hvs ${s.tone ?? ""}`.trimEnd(), null, ticked2(s.text, cx)) : null,
      ...kids3(b.blocks),
      acts3.length ? h("div", "bar hvf", null, ...acts3) : null
    )
  );
}
function head4(b, cx, said9, hide) {
  return h(
    "div",
    "hvh",
    null,
    b.figure ? avatars(b.figure, b.id ?? said9, cx.locale?.lang === "th") : null,
    b.title ? h("b", "hvn", null, b.title) : null,
    b.badge ? badge("hvb", b.badge, cx) : null,
    btn("\xD7", "hvx", void 0, void 0, { "aria-label": "Close", onClick: hide })
  );
}

// react/src/kinds/images.ts
import { useContext as useContext24 } from "react";
import { linkable as linkable4 } from "./core.js";
function images({ b, hooks: hooks4 }) {
  const cx = useContext24(Cx);
  const picture = (i) => {
    if (!linkable4(i.src)) return h("span", "", null, i.alt ?? "");
    const src = i.src.replace(/^[/]/, "");
    return h("a", "", out(src), h("img", "", { src, alt: i.alt ?? "", loading: "lazy" }));
  };
  const item5 = (i, n) => h("figure", "b-images__item", { key: n }, picture(i), ...i.badge ? [" ", badge("b-images__badge", i.badge, cx)] : [], i.caption ? h("figcaption", "m b-images__caption", null, i.caption) : null);
  return h("div", "imgs", hooks4, ...b.items.map(item5));
}

// react/src/kinds/import.ts
import { useContext as useContext25, useLayoutEffect as useLayoutEffect10, useRef as useRef29 } from "react";
function import_({ b, hooks: hooks4 }) {
  const cx = useContext25(Cx);
  const root = useRef29(null);
  useLayoutEffect10(() => {
    const box4 = root.current;
    if (box4) void import("./import.js").then((m) => m.draw(box4, b, cx));
  }, [b, cx]);
  return h("section", "im", { ...hooks4, ref: root });
}

// react/src/kinds/keyrow.ts
import { useContext as useContext26, useState as useState32 } from "react";
import { keyrowKeys } from "./core.js";
function keyrow({ b, hooks: hooks4 }) {
  const cx = useContext26(Cx);
  const [ctrl, latch] = useState32(false);
  const tap = (key4) => () => {
    if (key4 !== "ctrl") void cx.act({ action: b.action, block: b.id, values: { key: key4, ctrl } });
    latch(key4 === "ctrl" && !ctrl);
  };
  const keys4 = keyrowKeys.map(([label6, key4]) => btn(label6, "key", void 0, key4 === "ctrl" ? null : b.action, { key: key4, "aria-label": key4, "aria-pressed": key4 === "ctrl" ? String(ctrl) : void 0, onClick: tap(key4) }));
  return h("div", "keys", hooks4, ...keys4);
}

// react/src/kinds/lines.ts
import { createElement as createElement29, useContext as useContext27, useLayoutEffect as useLayoutEffect11, useReducer as useReducer2, useRef as useRef30 } from "react";

// src/core/kind/lines.ts
function minor(v, scale2) {
  const s = typeof v === "number" || typeof v === "string" ? String(v) : "";
  const m = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(s.replace(/[,\s]/g, ""));
  const [int, frac] = [m?.[2] ?? "", m?.[3] ?? ""];
  if (!m || !int && !frac) return null;
  const n = Number(int + frac.padEnd(scale2, "0").slice(0, scale2)) + (frac.charAt(scale2) >= "5" ? 1 : 0);
  return m[1] === "-" ? -n : n;
}
function money2(m, scale2) {
  const d3 = String(Math.abs(m)).padStart(scale2 + 1, "0");
  const int = d3.slice(0, d3.length - scale2).replace(/\B(?=(\d{3})+$)/g, ",");
  return `${m < 0 ? "-" : ""}${int}${scale2 ? "." + d3.slice(d3.length - scale2) : ""}`;
}
var lit2 = (v) => {
  const t = typeof v === "string" ? v.replace(/[,\s]/g, "") : "";
  if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) return Number(t);
  return typeof v === "string" || typeof v === "number" || typeof v === "boolean" ? v : null;
};
var hint2 = (x) => "placeholder" in x && typeof x.placeholder === "string" ? x.placeholder : void 0;
var label4 = (x) => x.label ?? x.name;
var num7 = (k, x) => k.sums.has(x.name) || "keyboard" in x && x.keyboard === "number";
var ro = (k, x) => x.enabled === false || k.b.calc?.[x.name] != null;
var fixed2 = (k) => k.b.add == null;
var errors = (k) => (k.b.errors ?? []).filter((e) => e.row == null || k.d.rows.some((r) => r.id === e.row));
var note2 = (r) => r.kind === "note";
var folds = (k, r) => !note2(r) && Boolean(k.b.detail?.length || r.blocks?.length);
var tools2 = (k) => !fixed2(k) || k.d.rows.some((r) => note2(r) || folds(k, r) || Boolean(r.menu?.length));
var mark2 = (es, name) => {
  const on = es.filter((e) => name == null || e.name === name);
  if (on.some((e) => e.tone !== "warn")) return "err";
  return on.length ? "warn" : "";
};
function drop2(rows5, id) {
  const gone2 = /* @__PURE__ */ new Set([id]);
  for (const r of rows5) if (r.parent != null && gone2.has(r.parent)) gone2.add(r.id);
  return rows5.filter((r) => !gone2.has(r.id));
}
function cell(k, r, x) {
  const calc = k.b.calc?.[x.name];
  if (calc == null) return r.values[x.name];
  const state3 = {};
  for (const [n, v] of Object.entries(r.values)) state3[n] = lit2(v);
  return evaluate(calc, state3);
}
function shown5(k, r, x) {
  const v = cell(k, r, x);
  const m = minor(v, k.scale);
  if (k.sums.has(x.name) && m !== null) return money2(m, k.scale);
  return v == null || v === "" ? "\u2014" : String(v);
}
var under = (x) => x.type === "text" && "under" in x && typeof x.under === "string" ? x.under : null;
function sent(k, r) {
  const own5 = { id: r.id, ...r.parent == null ? {} : { parent: r.parent } };
  if (note2(r)) return { ...own5, kind: "note", values: { note: r.values["note"] ?? "" } };
  const all = [...k.b.columns, ...k.b.detail ?? []];
  const stacked = all.flatMap((x) => under(x) ?? []).map((n) => [n, r.values[n] ?? ""]);
  return { ...own5, values: Object.fromEntries([...all.map((x) => [x.name, cell(k, r, x) ?? ""]), ...stacked]) };
}
var rows2 = (k) => k.d.rows.map((r) => sent(k, r));
var total2 = (k, n) => k.d.rows.filter((r) => !note2(r)).reduce((t, r) => t + (minor(cell(k, r, k.b.columns.find((x) => x.name === n) ?? { type: "text", name: n }), k.scale) ?? 0), 0);
function balance(k, [dr = "", cr = ""]) {
  const name = (n) => (k.b.columns.find((x) => x.name === n)?.label ?? n).toLowerCase();
  const gap = total2(k, dr) - total2(k, cr);
  return { off: gap !== 0, say: gap ? `out of balance \xB7 ${name(gap > 0 ? cr : dr)} short by ${money2(Math.abs(gap), k.scale)}` : `balanced \xB7 ${name(dr)} = ${name(cr)}` };
}
function holds2(k, off2) {
  const errs = errors(k).filter((e) => e.tone !== "warn");
  const bad = new Set(errs.flatMap((e) => e.row == null ? [] : [e.row])).size;
  const fix = bad === 1 ? "fix 1 line" : `fix ${bad} lines`;
  const err = errs.length ? "fix the error" : "";
  return [bad ? fix : err, off2 ? "balance the entry" : ""].filter(Boolean).join(" and ");
}

// react/src/kinds/lines.ts
var drafts = /* @__PURE__ */ new Map();
var timers = /* @__PURE__ */ new Map();
function totals(k) {
  let named8 = false;
  const each = k.b.columns.map((x) => {
    if (k.sums.has(x.name)) return h("span", "num", null, h("span", "tk", null, label4(x)), h("b", "", null, money2(total2(k, x.name), k.scale)));
    const first3 = !named8;
    named8 = true;
    return first3 ? h("span", "tl", null, "total") : h("span", "", null);
  });
  return h("div", "lqt", null, h("span", "", null), ...each, tools2(k) ? h("span", "", null) : null);
}
var text3 = (v) => typeof v === "string" || typeof v === "number" ? String(v) : "";
function input2(k, r, i, x, bad) {
  const v = r.values[x.name];
  const m = k.sums.has(x.name) ? minor(v, k.scale) : null;
  const put = (e) => {
    r.values[x.name] = e.currentTarget.value;
    k.redraw();
    k.check();
  };
  const own5 = {
    key: `${k.d.gen}:${x.name}`,
    name: `${k.b.name}.${i}.${x.name}`,
    defaultValue: m === null ? text3(v) : money2(m, k.scale),
    "aria-label": `${label4(x)}, line ${i + 1}`,
    "aria-invalid": bad === "err" ? "true" : void 0,
    onChange: put
  };
  if (x.type !== "picker") return h("input", "", { ...own5, type: "text", autoComplete: "off", placeholder: hint2(x) ?? "", inputMode: num7(k, x) ? "decimal" : "text" });
  const options3 = "options" in x && Array.isArray(x.options) ? x.options.map(String) : [];
  return h("select", "", own5, ...["", ...options3].map((o) => h("option", "", { key: o, value: o }, o || (hint2(x) ?? "choose\u2026"))));
}
function box(k, r, i, x, bad) {
  const rich = x.type === "text" && x.rich;
  const second = under(x);
  const write = (name, value7) => {
    r.values[name] = value7;
    k.redraw();
    k.check();
  };
  const cell4 = () => {
    if (ro(k, x)) return h("span", "lqv", { "data-row": r.id, "data-cell": x.name }, rich ? formatted(shown5(k, r, x), k.cx.locale) : shown5(k, r, x));
    if (!rich) return input2(k, r, i, x, bad);
    return createElement29(Editor, { locale: k.cx.locale, attrs: { name: `${k.b.name}.${i}.${x.name}`, "aria-label": `${label4(x)}, line ${i + 1}`, rows: x.type === "text" && typeof x.lines === "number" ? Math.max(1, x.lines) : 2, "aria-invalid": bad === "err" ? true : void 0, placeholder: hint2(x) ?? "", autoComplete: "off" }, rich: true, value: text3(r.values[x.name]), put: (s) => write(x.name, s) });
  };
  const v = cell4();
  const more = second == null ? null : h("input", "", { type: "text", name: `${k.b.name}.${i}.${second}`, "aria-label": `${second}, line ${i + 1}`, readOnly: ro(k, x), value: text3(r.values[second]), onChange: (e) => write(second, e.target.value) });
  return h(rich || second ? "div" : "label", `lqc${num7(k, x) ? " num" : ""}${ro(k, x) ? " ro" : ""}${bad ? ` ${bad}` : ""}`, { key: x.name }, h("span", "lqk", null, label4(x)), v, more);
}
function noted(k, r, i) {
  const put = (e) => {
    r.values["note"] = e.currentTarget.value;
    k.check();
  };
  const f = h("input", "", { key: `${k.d.gen}:note`, type: "text", autoComplete: "off", name: `${k.b.name}.${i}.note`, defaultValue: text3(r.values["note"]), "aria-label": `Note, line ${i + 1}`, onChange: put });
  return h("label", "lqc lqnote", null, h("span", "lqtag", null, "Note"), f);
}
function tail(k, r, i, fold5) {
  const open2 = k.d.open.has(r.id);
  const flip2 = () => {
    if (open2) k.d.open.delete(r.id);
    else k.d.open.add(r.id);
    k.redraw();
  };
  const chev = folds(k, r) ? btn(open2 ? "\u25BE" : "\u25B8", "lqch", void 0, void 0, { "aria-expanded": String(open2), "aria-controls": fold5, "aria-label": `details, line ${i + 1}`, onClick: flip2 }) : null;
  const acts3 = (r.menu ?? []).map((a) => ({ ...a, values: { ...a.values, row: r.id } }));
  const more = menu(`row-${r.id}`, "\u22EF", acts3, "lqm", { block: k.b.id, said: `More, line ${i + 1}` });
  const gone2 = () => {
    k.d.rows = drop2(k.d.rows, r.id);
    k.change((e) => e.querySelectorAll(".lqx")[i] ?? e.querySelector(".lqa button"));
  };
  const x = fixed2(k) ? null : btn("\xD7", "lqx", void 0, void 0, { "aria-label": `remove line ${i + 1}`, onClick: gone2 }, k.d.rows.length <= (k.b.min ?? 0));
  return h("span", "lqo", null, chev, more, x);
}
function line3(k, r, i) {
  const mine = errors(k).filter((e) => e.row === r.id);
  const fold5 = `${k.cx.screen}-${String(k.b.id)}-${r.id}-detail`.replace(/[^\w-]/g, "-");
  const cls = ["lqr", mark2(mine), note2(r) ? "note" : "", r.parent == null ? "" : "sub"].filter(Boolean).join(" ");
  const cols2 = note2(r) ? [noted(k, r, i)] : k.b.columns.map((x) => box(k, r, i, x, mark2(mine, x.name)));
  const row7 = h("div", cls, { key: r.id, role: "group", "aria-label": `line ${i + 1}` }, h("i", "lqn", null, String(i + 1)), ...cols2, tools2(k) ? tail(k, r, i, fold5) : null);
  const said9 = mine.filter((e) => e.message).map((e, j) => h("p", e.tone === "warn" ? "lqe warn" : "lqe", { key: `${r.id}:e${j}` }, e.message));
  if (!folds(k, r)) return [row7, ...said9];
  const more = h("div", "lqd", { key: `${r.id}:d`, id: fold5, hidden: !k.d.open.has(r.id), role: "group", "aria-label": `details, line ${i + 1}` }, ...(k.b.detail ?? []).map((x) => box(k, r, i, x, "")), ...kids3(r.blocks ?? []));
  return [row7, ...said9, more];
}
function foot(k) {
  const { b, cx } = k;
  const bal = b.balance ? balance(k, b.balance) : null;
  const s = b.submit;
  const note3 = holds2(k, bal?.off === true);
  const send5 = () => {
    if (s) void cx.act({ action: s.action, block: b.id, values: { ...s.values, [b.name]: rows2(k) } }).then((ok) => ok && drafts.delete(k.key));
  };
  const go3 = s ? h("div", "ra", null, note3 ? h("p", "m lqw", null, `${note3} to ${s.label}`) : null, btn(s.label, "", void 0, s.action, { onClick: send5 }, Boolean(note3) || s.off === true)) : null;
  const said9 = bal ? h("p", bal.off ? "lqb off" : "lqb ok", { role: "status" }, bal.say) : null;
  return h("div", "lqf", null, k.sums.size ? totals(k) : null, said9, go3);
}
function lines2({ b, hooks: hooks4 }) {
  const cx = useContext27(Cx);
  const [, redraw] = useReducer2((n) => n + 1, 0);
  const focus = useRef30(null);
  const root = useRef30(null);
  const key4 = `${cx.screen}:${String(b.id)}`;
  const base = JSON.stringify(b.items);
  const was = drafts.get(key4);
  const d3 = was?.base === base ? was : { base, rows: b.items.map((r) => ({ ...r, values: { ...r.values } })), gen: 0, open: new Set(b.items.filter((r) => r.open).map((r) => r.id)) };
  drafts.set(key4, d3);
  useLayoutEffect11(() => {
    const f = focus.current;
    focus.current = null;
    if (f && root.current) f(root.current)?.focus();
  });
  const [saved, edited2] = useAutosave(b.autosave, cx, b.id, () => ({ [b.name]: rows2(k) }));
  const check2 = () => {
    edited2();
    const a = b.action;
    if (!a) return;
    clearTimeout(timers.get(key4));
    timers.set(key4, setTimeout(() => void cx.act({ action: a, block: b.id, values: { [b.name]: rows2(k) } }), 400));
  };
  const change = (then) => {
    d3.gen += 1;
    focus.current = then;
    redraw();
    check2();
  };
  const k = { b, cx, d: d3, scale: b.scale ?? 2, sums: new Set(b.sum ?? []), key: key4, redraw, check: check2, change };
  const add = () => {
    let n = d3.rows.length + 1;
    while (d3.rows.some((r) => r.id === `new-${n}`)) n++;
    d3.rows.push({ id: `new-${n}`, values: {} });
    change((e) => [...e.querySelectorAll(".lqr")].pop()?.querySelector("input, select"));
  };
  const head7 = h("div", "lqh", { "aria-hidden": "true" }, h("span", "", null), ...b.columns.map((x) => h("span", num7(k, x) ? "num" : "", null, label4(x))), tools2(k) ? h("span", "", null) : null);
  const width = (x) => {
    if (k.sums.has(x.name)) return "14ch";
    if (num7(k, x)) return "10ch";
    return x.type === "picker" ? "minmax(0,1.4fr)" : "minmax(0,2fr)";
  };
  const cols2 = ["3ch", ...b.columns.map(width), ...tools2(k) ? [d3.rows.some((r) => folds(k, r) || r.menu?.length) ? "auto" : "32px"] : []];
  const adder = fixed2(k) ? null : h("div", "lqa", null, btn(b.add ?? "", "", void 0, void 0, { onClick: add }, b.max != null && d3.rows.length >= b.max));
  const loose = errors(k).filter((e) => e.row == null && e.message).map((e, j) => h("p", e.tone === "warn" ? "lqe warn" : "lqe", { key: `e${j}` }, e.message));
  const empty3 = d3.rows.length ? null : h("p", "empty", null, b.empty ?? "no lines yet");
  return h("div", "lq", { ...hooks4, ref: root, style: { "--lq-cols": cols2.join(" ") } }, head7, empty3, ...d3.rows.flatMap((r, i) => line3(k, r, i)), ...loose, adder, foot(k), saved);
}

// react/src/kinds/list.ts
import { createContext as createContext3, createElement as createElement31, useContext as useContext30, useEffect as useEffect14, useLayoutEffect as useLayoutEffect12, useReducer as useReducer3, useRef as useRef31 } from "react";
import { fill as fill11, hits as hits2, said as said6 } from "./core.js";

// src/core/kind/list.ts
var STEPS5 = [
  ["Move up", { dir: "up" }],
  ["Move down", { dir: "down" }],
  ["Move to top", { dir: "up", big: true }],
  ["Move to bottom", { dir: "down", big: true }]
];
var order = (b) => b.rows.flatMap((r) => typeof r.id === "string" ? [r.id] : []);
var row3 = (b, id) => b.rows.find((r) => r.type === "row" && r.id === id);
var moved4 = (ids3, id, to2) => {
  const from = ids3.indexOf(id);
  if (from < 0) return null;
  const out2 = ids3.filter((i) => i !== id);
  out2.splice(Math.min(Math.max(to2, 0), out2.length), 0, id);
  return out2;
};
var list2 = {
  word: (b, g) => b.reorder != null && row3(b, g)?.handle === true ? "reorder" : null,
  start: (b, g) => list2.word(b, g) ? order(b) : null,
  candidate: (b, g, r) => {
    const ids3 = list2.start(b, g);
    return ids3 && moved4(ids3, g, ids3.indexOf(g) + r);
  },
  nudge: (b, g, from, by) => {
    const at3 = from.indexOf(g);
    const last = from.length - 1;
    if (!list2.word(b, g) || at3 < 0 || by.dir === "left" || by.dir === "right") return null;
    if (by.dir === "up") return at3 === 0 ? null : moved4(from, g, by.big ? 0 : at3 - 1);
    return at3 === last ? null : moved4(from, g, by.big ? last : at3 + 1);
  },
  steps: (b, g) => {
    const s = list2.start(b, g);
    return s ? STEPS5.filter(([, n]) => list2.nudge(b, g, s, n) !== null) : [];
  },
  says: (b, g, c) => `${row3(b, g)?.title ?? g}, ${c.indexOf(g) + 1} of ${c.length}`
};

// src/virtual.ts
var OVERSCAN = 8;
function span2(n, height2, at3, view3) {
  let y = 0, i = 0;
  while (i < n && y + height2(i) <= at3) y += height2(i++);
  const first3 = i;
  while (i < n && y < at3 + view3) y += height2(i++);
  const start2 = Math.max(0, first3 - OVERSCAN), end = Math.min(n, i + OVERSCAN);
  let top4 = 0, bottom = 0;
  for (let k = 0; k < start2; k++) top4 += height2(k);
  for (let k = end; k < n; k++) bottom += height2(k);
  return { start: start2, end, top: top4, bottom };
}
var viewHeight = (px5) => px5 || (typeof innerHeight === "number" ? innerHeight : 0);
function offset(i, height2) {
  let y = 0;
  for (let k = 0; k < i; k++) y += height2(k);
  return y;
}
var Heights = class {
  constructor(guess) {
    this.seen = /* @__PURE__ */ new Map();
    this.guess = guess;
  }
  of(key4) {
    return this.seen.get(key4) ?? this.guess;
  }
  measure(rows5, at3, top4) {
    let y = top4, grew = 0;
    for (const { key: key4, e } of rows5) {
      const h5 = e.offsetHeight;
      if (!h5) continue;
      const was = this.of(key4);
      if (y + was <= at3) grew += h5 - was;
      this.seen.set(key4, h5);
      y += was;
    }
    return grew;
  }
};
var MOVES2 = {
  ArrowDown: (at3, last) => Math.min(last, at3 + 1),
  ArrowUp: (at3) => Math.max(0, at3 - 1),
  PageDown: (at3, last, page) => Math.min(last, at3 + page),
  PageUp: (at3, _, page) => Math.max(0, at3 - page),
  Home: () => 0,
  End: (_, last) => last
};
var FOCUSABLE2 = "a[href],button,input,select,textarea,[tabindex]";
var focusRow = (e) => (e?.matches(FOCUSABLE2) ? e : e?.querySelector(FOCUSABLE2) ?? e)?.focus({ preventScroll: true });

// react/src/kinds/row/feed.ts
import { createElement as createElement30, useContext as useContext28, useState as useState33 } from "react";
import { hue as hue2, initial as initial2, linkable as linkable5 } from "./core.js";

// src/core/field/match.ts
function hits(text5, q) {
  const t = text5.toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w2) => t.includes(w2));
}

// src/core/kind/tree.ts
var WORDS3 = { ok: "ok", working: "working", done: "done", warn: "warning", needs: "needs you", bad: "error", fail: "failed", info: "info", mute: "muted", idle: "idle", accent: "accent" };
var toneWord = (t) => WORDS3[t] ?? t;
var isBranch = (n) => n.children != null || n.more != null;
var treeEmpty = (t) => t.empty || "Nothing here";
var said5 = (n) => [n.label, n.subtitle == null ? "" : value(typeof n.subtitle === "string" ? n.subtitle : n.subtitle.text)].join(" ");
function treeSeen(nodes2, q, open2) {
  const all = (n) => {
    const on = isBranch(n) && open2(n);
    return { node: n, open: on, kids: on ? (n.children ?? []).map(all) : [], more: on && n.more != null };
  };
  if (!q.trim()) return nodes2.map(all);
  return nodes2.flatMap((n) => {
    if (hits(said5(n), q)) return [all(n)];
    const kids4 = treeSeen(n.children ?? [], q, open2);
    return kids4.length ? [{ node: n, open: true, kids: kids4, more: false }] : [];
  });
}

// react/src/kinds/row/feed.ts
function node2(i, compact) {
  const t = i.tone ?? "mute";
  const svg2 = compact ? null : svgIcon(i.icon);
  return h("span", "fdr", null, h("i", svg2 ? `fdn ${t} ic` : `fdn ${t}`, { role: "img", "aria-label": toneWord(t) }, svg2));
}
function Face2({ a }) {
  const [broken, setBroken] = useState33(false);
  const svg2 = a.avatar ? null : svgIcon(a.icon);
  const img = a.avatar && linkable5(a.avatar) && !broken;
  const face7 = img ? h("img", "", { src: a.avatar, alt: "", onError: () => setBroken(true) }) : svg2 ?? initial2(a.name);
  return h("span", svg2 ? "fdav ic" : "fdav", { "aria-hidden": "true", style: { "--who": `var(--cat-${hue2(a.name)})` } }, face7);
}
function actor(a, compact) {
  const name = h("span", "fdan", null, a.name);
  return h("span", "feed-author", null, compact ? null : createElement30(Face2, { a }), name);
}
var meta = (i) => (i.meta ?? []).map((m) => typeof m === "string" ? m : value(m.text)).filter((m) => m !== "").join(" \xB7 ");
function title(i, cx) {
  const t = i.tap;
  if (!t) return h("span", "fdt", null, i.title ?? "");
  const url2 = urlOf(t);
  const tap = t.action != null ? { ...t, values: { id: i.id ?? "", ...t.values } } : t;
  const kids4 = [i.title ?? "", h("span", "fdtc", { "aria-hidden": "true" }, "\u203A")];
  return url2 ? h("a", "fdt tap", out(url2), ...kids4) : h("button", "fdt tap", { type: "button", "data-action": sends2(tap), onClick: () => cx.tap(tap) }, ...kids4);
}
function entry(i, compact, open2, flip2, cx) {
  const head7 = h("div", "fdh", null, i.actor ? actor(i.actor, compact) : null, title(i, cx), i.badge ? tag("fdbd", i.badge, cx) : null, i.time != null ? h("span", "fdtm", null, ticked2(i.time, cx)) : null);
  const detail = i.detail ?? [];
  const box4 = detail.length ? h("div", "fdd", null, h("button", "fdx", { type: "button", "aria-expanded": String(open2), onClick: flip2 }, svgIcon("chevron-left"), h("span", "", null, i.detail_label || "Details")), open2 ? h("div", "fdp", null, ...kids3(detail)) : null) : null;
  const m = meta(i);
  const main = h("div", "fdm", null, head7, m && !compact ? h("div", "fdmt", null, m) : null, i.body ? h("p", "fdb", null, i.body) : null, box4);
  const at3 = { key: i.id ?? "", "data-block": "row", "data-id": i.id ?? void 0, "data-tone": i.tone ?? void 0, role: "group", "aria-label": named2(i, "row") };
  return h("div", `fdi ${i.tone ?? "mute"} b b-row`, at3, node2(i, compact), main);
}
function feed({ b, hooks: hooks4, compact }) {
  const cx = useContext28(Cx);
  const [opened3, setOpened] = useState33({});
  const isOpen = (i) => opened3[i.id ?? ""] ?? i.open === true;
  const rows5 = b.rows.filter((r) => r.type === "row");
  const list5 = h("div", b.more != null ? "fdl more" : "fdl", null, ...rows5.map((i) => entry(i, compact, isOpen(i), () => setOpened((o) => ({ ...o, [i.id ?? ""]: !isOpen(i) })), cx)));
  const more = b.more;
  const url2 = typeof more === "string" && linkable5(more) ? more : void 0;
  const label6 = "Load earlier\u2026";
  const load = more == null || !url2 && typeof more === "string" ? null : h(
    "div",
    "fdmo",
    null,
    h("i", "fdmd", { "aria-hidden": "true" }),
    url2 || typeof more === "string" ? h("a", "fdmb", out(url2 ?? ""), label6) : h("button", "fdmb", { type: "button", "data-action": more.action || void 0, onClick: () => void cx.act({ action: more.action, block: b.id, values: { cursor: more.cursor } }) }, label6)
  );
  return h("div", compact ? "fdw compact" : "fdw", hooks4, list5, load);
}

// react/src/kinds/row/sources.ts
import { useContext as useContext29 } from "react";
function title2(i, cx) {
  const t = i.tap;
  if (!t) return h("span", "srct", null, i.title ?? "");
  const url2 = urlOf(t);
  const tap = t.action != null ? { ...t, values: { id: i.id ?? "", ...t.values } } : t;
  const kids4 = [i.title ?? "", h("span", "srcx", { "aria-hidden": "true" }, url2 ? "\u2197" : "\u203A")];
  return url2 ? h("a", "srct tap", out(url2), ...kids4) : h("button", "srct tap", { type: "button", "data-action": sends2(tap), onClick: () => cx.tap(tap) }, ...kids4);
}
function entry2(i, n, list5, cx) {
  const sub = typeof i.subtitle === "string" ? i.subtitle : value(i.subtitle?.text ?? "");
  return h(
    "li",
    "srci",
    { key: n, id: list5 ? `${list5}-${n}` : void 0 },
    h("span", "srcn", { "aria-hidden": "true" }, String(n)),
    h("div", "srcm", null, title2(i, cx), sub ? h("span", "srcs", null, sub) : null, i.body ? h("span", "srcb", null, i.body) : null)
  );
}
function sources({ b, hooks: hooks4 }) {
  const cx = useContext29(Cx);
  const rows5 = b.rows.filter((r) => r.type === "row");
  return h("div", "srcw", hooks4, h("ol", "srcl", null, ...rows5.map((r, i) => entry2(r, i + 1, b.id, cx))));
}

// react/src/kinds/list.ts
var rec3 = (v) => typeof v === "object" && v !== null;
var Tiles = createContext3([]);
var Across = createContext3(false);
function list3(p) {
  if (p.b.style === "feed" && p.b.rows.some((r) => r.type === "row")) return createElement31(feed, { ...p, compact: p.b.density === "compact" });
  if (p.b.style === "sources" && p.b.rows.some((r) => r.type === "row")) return createElement31(sources, p);
  return createElement31(!p.b.across && windowed(p.b.virtualize, p.b.rows.length) ? windowedRows : rows3, p);
}
function useReorder(ref3, b, on) {
  const cx = useContext30(Cx);
  const act3 = useRef31(cx.act);
  act3.current = cx.act;
  useLayoutEffect12(() => {
    const l = ref3.current;
    const g = b.reorder;
    if (!l || !g) return;
    const drawn5 = () => Array.from(l.children).filter((e) => e instanceof HTMLElement && !e.classList.contains("vpad"));
    const at3 = (id) => drawn5().find((e) => e.dataset["id"] === id);
    const show3 = (order2) => {
      const d3 = drawn5();
      const gap = d3.length > 1 && d3[0] && d3[1] ? d3[1].offsetTop - d3[0].offsetTop - d3[0].offsetHeight : 0;
      let y = d3[0]?.offsetTop ?? 0;
      for (const e of (order2 ?? []).flatMap((id) => at3(id) ?? [])) {
        e.style.transform = `translateY(${y - e.offsetTop}px)`;
        y += e.offsetHeight + gap;
      }
      if (!order2) d3.forEach((e) => e.style.transform = "");
    };
    const c = { act: (a) => act3.current({ action: g.action, block: b.id, values: rec3(a.values) ? a.values : null }) };
    const added = [];
    for (const r of b.rows) {
      const e = r.id ? at3(r.id) : void 0;
      if (!e || !r.id || r.type !== "row" || !list2.word(b, r.id)) continue;
      const hd = Object.assign(document.createElement("button"), { className: "b-hd", type: "button", textContent: "\u2261" });
      hd.setAttribute("aria-label", `Move ${r.title}`);
      hd.dataset["act"] = g.action;
      e.append(hd);
      gestured(hd, c, { block: b, gesture: g, rules: list2, grab: r.id, item: r.id, reach: (_, dy) => Math.round(dy / (e.offsetHeight || 1)), show: show3 });
      for (let n = hd; n; n = n.nextElementSibling) added.push(n);
    }
    return () => {
      added.forEach((n) => n.remove());
      show3(null);
    };
  }, [b, ...on]);
}
function shape2(b, cx) {
  const s = cx.seek[b.id ?? ""];
  const rows5 = s?.q ? b.rows.filter((r) => hits2(said6(r), s.q)) : b.rows;
  const none2 = s?.q && !s.n ? h("div", "lsm sm", null, fill11(word5(cx, "nomatch"), { q: s.q }), " ", btn(word5(cx, "clear"), "", void 0, void 0, { onClick: () => cx.put(s.name, "") })) : null;
  const wide2 = Math.max(0, ...b.rows.filter((r) => r.type === "row").map((r) => drawn2(r.figure)));
  const pairs2 = b.style === "pairs";
  const faces2 = wide2 > 1 ? { "--faces": String(wide2) } : void 0;
  const style = pairs2 ? { "--cols": String(Math.min(3, Math.max(1, b.columns ?? 2))) } : faces2;
  return { rows: rows5, none: none2, pairs: pairs2, style };
}
function rows3({ b, hooks: hooks4 }) {
  const cx = useContext30(Cx);
  const ref3 = useRef31(null);
  useEffect14(() => b.across && ref3.current ? scrollFade(ref3.current, "x") : void 0, [b.across]);
  useReorder(ref3, b, []);
  const { rows: rows5, none: none2, pairs: pairs2, style } = shape2(b, cx);
  const empty3 = !b.rows.length && b.empty ? emptyView(b.empty, cx, b.id) : null;
  const across2 = b.across ? "list across" : "list";
  const tiles = createElement31(Across.Provider, { value: !!b.across }, createElement31(Tiles.Provider, { value: rows5 }, ...kids3(rows5)));
  return h("div", pairs2 ? "list prs" : across2, { ...hooks4, ref: ref3, style }, empty3, tiles, none2);
}
function settle2(l, w2, win, n, key4, tall3) {
  const mounted = Array.from(l.children).filter((e) => e instanceof HTMLElement && !e.classList.contains("vpad") && !e.classList.contains("lsm"));
  mounted.forEach((e, k) => {
    e.dataset["vi"] = String(win.start + k);
    e.setAttribute("aria-posinset", String(win.start + k + 1));
    e.setAttribute("aria-setsize", String(n));
  });
  const grew = w2.hs.measure(mounted.map((e, k) => ({ key: key4(win.start + k), e })), l.scrollTop, win.top);
  if (grew) l.scrollTop += grew;
  w2.top = l.scrollTop;
  w2.view = l.clientHeight;
  if (w2.go >= 0) {
    focusRow(mounted[w2.go - win.start]);
    w2.go = -1;
  }
  const now2 = span2(n, tall3, l.scrollTop, w2.view);
  return now2.start !== win.start || now2.end !== win.end || Math.abs(now2.top - win.top) > 1;
}
function reach(l, w2, win, i, tall3) {
  const y = offset(i, tall3);
  if (y < l.scrollTop) l.scrollTop = y;
  else if (y + tall3(i) > l.scrollTop + l.clientHeight) l.scrollTop = y + tall3(i) - l.clientHeight;
  w2.top = l.scrollTop;
  w2.go = i;
  if (i < win.start + OVERSCAN || i >= win.end - OVERSCAN) return false;
  w2.go = -1;
  focusRow(l.querySelector(`:scope > [data-vi="${i}"]`));
  return true;
}
function windowedRows({ b, hooks: hooks4 }) {
  const cx = useContext30(Cx);
  const ref3 = useRef31(null);
  const w2 = useRef31({ top: 0, view: 0, hs: new Heights(56), go: -1 }).current;
  const [, draw3] = useReducer3((n) => n + 1, 0);
  const { rows: rows5, none: none2, pairs: pairs2, style } = shape2(b, cx);
  const key4 = (i) => rows5[i]?.id ?? `#${i}`;
  const tall3 = (i) => w2.hs.of(key4(i));
  const win = span2(rows5.length, tall3, w2.top, viewHeight(w2.view));
  useReorder(ref3, b, [win.start, win.end]);
  useLayoutEffect12(() => void (ref3.current && settle2(ref3.current, w2, win, rows5.length, key4, tall3) && draw3()));
  const scroll = () => {
    const l = ref3.current;
    if (!l) return;
    w2.top = l.scrollTop;
    w2.view = l.clientHeight;
    const now2 = span2(rows5.length, tall3, w2.top, w2.view);
    if (now2.start !== win.start || now2.end !== win.end) draw3();
  };
  const keyed3 = (e) => {
    const l = ref3.current, move2 = MOVES2[e.key];
    const row7 = e.target instanceof Element ? e.target.closest("[data-vi]") : null;
    if (!l || !move2 || !row7 || row7.parentElement !== l) return;
    e.preventDefault();
    if (!reach(l, w2, win, move2(Number(row7.dataset["vi"]), rows5.length - 1, Math.max(1, Math.floor(l.clientHeight / 56))), tall3)) draw3();
  };
  const pad3 = (k, px5) => h("div", "vpad", { key: k, "aria-hidden": "true", style: { blockSize: `${px5}px` } });
  const shown9 = rows5.slice(win.start, win.end);
  const body6 = createElement31(Across.Provider, { value: false }, createElement31(Tiles.Provider, { value: shown9 }, ...kids3(shown9)));
  return h("div", pairs2 ? "list prs" : "list", { ...hooks4, ref: ref3, style, tabIndex: -1, "data-virtual": "true", onScroll: scroll, onKeyDown: keyed3 }, pad3("~top", win.top), body6, pad3("~bottom", win.bottom), none2);
}

// react/src/kinds/message.ts
import { createElement as createElement32, useContext as useContext31, useEffect as useEffect15, useRef as useRef32, useState as useState34 } from "react";
import { autoGroupSummary, counted, ext, faceName as faceName2, hue as hue3, initial as initial3, isSettledTool as isSettledTool2, linkable as linkable6, messageRuns as messageRuns2, reacted, reactionName, roleWord, shownReactions } from "./core.js";

// src/picker.ts
var hidden3 = (e) => (e.setAttribute("aria-hidden", "true"), e);
var h3 = (tag2, cls, ...kids4) => {
  const e = document.createElement(tag2);
  e.className = cls;
  e.append(...kids4);
  return e;
};
function held4(e, go3) {
  let wait;
  let at3 = [0, 0];
  let down = false;
  let due = false;
  const stop3 = () => clearTimeout(wait);
  const off2 = () => (down = false, due = false, stop3());
  e.addEventListener("contextmenu", (x) => {
    x.preventDefault();
    stop3();
    if (down) due = true;
    else go3();
  });
  e.addEventListener("pointerdown", (x) => {
    [down, due, at3] = [true, false, [x.clientX, x.clientY]];
    stop3();
    if (x.button === 0) wait = setTimeout(() => due = true, 500);
  });
  e.addEventListener("pointermove", (x) => Math.hypot(x.clientX - (at3[0] ?? 0), x.clientY - (at3[1] ?? 0)) > 10 && stop3());
  e.addEventListener("pointerup", () => {
    const run3 = due;
    off2();
    if (run3) go3();
  });
  for (const k of ["pointercancel", "pointerleave"]) e.addEventListener(k, off2);
}
var NS2 = "http://www.w3.org/2000/svg";
var icon = (cls, paths) => {
  const s = document.createElementNS(NS2, "svg");
  for (const [k, v] of Object.entries({ viewBox: "0 0 24 24", class: cls, "aria-hidden": "true" })) s.setAttribute(k, v);
  for (const d3 of paths) {
    const p = document.createElementNS(NS2, "path");
    p.setAttribute("d", d3);
    s.append(p);
  }
  return s;
};
var emojiButton = (e, cls, mine) => {
  const x = Object.assign(h3("button", cls, e), { type: "button" });
  x.setAttribute("aria-label", `${e} ${emojiName(e)}`.trim());
  if (mine) x.classList.add("mine");
  return x;
};
var COLS = 8;
var STEPS6 = {
  ArrowRight: (at3, n) => Math.min(at3 + 1, n - 1),
  ArrowLeft: (at3) => Math.max(at3 - 1, 0),
  ArrowDown: (at3, n) => at3 + COLS < n ? at3 + COLS : at3,
  ArrowUp: (at3) => at3 - COLS >= 0 ? at3 - COLS : at3,
  Home: () => 0,
  End: (_, n) => n - 1
};
function grid4(name, all, pick2) {
  const head7 = h3("p", "rxgh", name);
  head7.id = `rxg-${name.replace(/\W+/g, "-")}-${Math.random().toString(36).slice(2, 8)}`;
  const g = h3("div", "rxg");
  g.setAttribute("role", "grid");
  g.setAttribute("aria-labelledby", head7.id);
  const cells = all.map(([e], i) => {
    const x = emojiButton(e, "rxk", false);
    x.tabIndex = i === 0 ? 0 : -1;
    x.onclick = () => pick2(e);
    return x;
  });
  for (let i = 0; i < cells.length; i += COLS) {
    const r = h3("div", "rxgr");
    r.setAttribute("role", "row");
    r.append(
      ...cells.slice(i, i + COLS).map((x) => {
        const cell4 = h3("span", "rxgc", x);
        cell4.setAttribute("role", "gridcell");
        return cell4;
      })
    );
    g.append(r);
  }
  g.addEventListener("keydown", (k) => {
    const step6 = STEPS6[k.key];
    const at3 = cells.findIndex((x) => x === document.activeElement);
    if (!step6 || at3 < 0) return;
    k.preventDefault();
    const to2 = cells[step6(at3, cells.length)];
    for (const x of cells) x.tabIndex = x === to2 ? 0 : -1;
    to2?.focus();
  });
  return [head7, g];
}
function picker2(home, opener3, r) {
  if (home.querySelector(":scope > .rxp")) return;
  const pop2 = Object.assign(h3("div", "rxp"), { popover: "auto" });
  pop2.setAttribute("role", "dialog");
  pop2.setAttribute("aria-label", "Add reaction");
  const pick2 = (e) => {
    pop2.hidePopover();
    if (!r.mine(e)) r.pick(e);
  };
  const close3 = Object.assign(h3("button", "rxx", "\xD7"), { type: "button" });
  close3.setAttribute("aria-label", "Close");
  close3.onclick = () => pop2.hidePopover();
  const quick = h3("div", "rxq");
  quick.setAttribute("role", "group");
  quick.setAttribute("aria-label", "Quick reactions");
  quick.append(
    ...quickEmoji.map((e) => {
      const x = emojiButton(e, "rxk", r.mine(e));
      x.replaceChildren(h3("span", "rxqd", e));
      x.setAttribute("aria-pressed", String(r.mine(e)));
      x.onclick = () => pick2(e);
      return x;
    })
  );
  const input4 = Object.assign(h3("input", ""), { type: "search", placeholder: "Search emoji" });
  input4.setAttribute("aria-label", "Search emoji");
  const groups2 = h3("div", "rxgs");
  const fill12 = () => {
    const found = emojiFound(input4.value);
    groups2.replaceChildren(...found.length ? found.flatMap((g) => grid4(g.name, g.emoji, pick2)) : [h3("p", "rxgh", "No emoji found")]);
  };
  input4.addEventListener("input", fill12);
  input4.addEventListener("keydown", (k) => {
    if (k.key !== "Enter") return;
    k.preventDefault();
    const first3 = emojiFound(input4.value)[0]?.emoji[0]?.[0];
    if (first3) pick2(first3);
  });
  fill12();
  pop2.append(hidden3(h3("span", "rxgrip")), h3("div", "rxph", h3("span", "rxt", "Add reaction"), close3), quick, h3("label", "rxs", icon("rxi rxsi", ["M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13", "M15.5 15.5 20 20"]), input4), groups2);
  home.append(pop2);
  opener3.setAttribute("aria-expanded", "true");
  pop2.addEventListener("toggle", () => {
    if (pop2.matches(":popover-open")) return;
    opener3.setAttribute("aria-expanded", "false");
    pop2.remove();
    if (opener3.isConnected) opener3.focus();
  });
  pop2.showPopover();
  if (!matchMedia("(max-width: 600px)").matches) {
    const a = opener3.getBoundingClientRect();
    const { width: w2, height: t } = pop2.getBoundingClientRect();
    pop2.style.top = `${Math.max(0, Math.min(a.bottom, innerHeight - t))}px`;
    pop2.style.left = `${Math.max(0, Math.min(a.left, innerWidth - w2))}px`;
  }
  input4.focus();
}

// react/src/kinds/message.ts
function AutoTraceRail({ tools: tools3 }) {
  const [open2, setOpen] = useState34(false);
  const names3 = tools3.map((t) => "name" in t && typeof t.name === "string" ? t.name : "");
  const [lead2, meta2] = autoGroupSummary(names3, tools3.length);
  const full2 = `${lead2}${meta2}`;
  return h(
    "div",
    "tr-rail",
    null,
    h(
      "button",
      "tr-head",
      { type: "button", "aria-label": full2, "aria-expanded": String(open2), onClick: () => setOpen((o) => !o) },
      h("i", "tr-g", { "data-state": "done", "aria-hidden": "true" }, "\u2713"),
      h("span", "tr-sum", null, lead2, meta2 ? h("span", "tr-meta", null, meta2) : null),
      h("span", "tr-chev", { "aria-hidden": "true" }, "\u203A")
    ),
    open2 ? h("div", "tr-list", null, ...kids3(tools3)) : null
  );
}
var image = (f) => f.src != null && linkable6(f.src);
function Doing({ name, a }) {
  const [, tick4] = useState34(0);
  const [said9, setSaid] = useState34(null);
  useEffect15(() => {
    const t = setInterval(() => tick4((n) => n + 1), 1e3);
    return () => clearInterval(t);
  }, []);
  useEffect15(() => {
    const t = setTimeout(() => setSaid(a.phrase), 1e3);
    return () => clearTimeout(t);
  }, [a.phrase]);
  const s = secs(a.since);
  const swept = a.shimmer !== false;
  return h(
    "p",
    swept ? "mact msh" : "mact",
    { role: "status", "aria-live": "polite", "aria-atomic": "true", title: a.shimmer ? a.phrase : void 0 },
    h("span", "b-sr", null, said9 === a.phrase ? `${name}: ${a.phrase}` : ""),
    h("span", "maw", null, h("span", "map", { title: a.phrase, "aria-hidden": "true" }, a.phrase), swept ? h("span", "msw", { "aria-hidden": "true", "data-p": a.phrase }) : null),
    h("span", "mat", { "aria-hidden": "true" }, s >= 10 && !a.shimmer ? `\xB7 ${clock(s)}` : "")
  );
}
var SMILEY = ["M14.5 3.3A9 9 0 1 0 20.7 9.5", "M8.5 14.5a4.5 4.5 0 0 0 7 0", "M9 9.5h.01", "M15 9.5h.01", "M19 2v6", "M16 5h6"];
var seen2 = /* @__PURE__ */ new Map();
function Divider({ b, hooks: hooks4 }) {
  const cx = useContext31(Cx);
  const ref3 = useRef32(null);
  const tap = b.tap;
  const url2 = urlOf(tap);
  useEffect15(() => {
    const m = ref3.current;
    const more = m?.querySelector(":scope > .dvm");
    const pop2 = more?.nextElementSibling;
    if (m && more && pop2 instanceof HTMLElement) held4(m, () => pop2.showPopover({ source: more }));
  }, []);
  const line5 = (k) => h("span", "dvl", { key: k, "aria-hidden": "true" });
  const mid = tap ? btn(`${b.name} \u203A`, "dvt tap", url2, sends2(tap), { "aria-label": b.name, onClick: url2 ? void 0 : () => cx.tap(tap) }) : h("span", "dvt", null, b.name);
  return h(
    "article",
    "msg dv",
    { ...hooks4, ref: ref3 },
    line5("a"),
    mid,
    line5("b"),
    menu("menu", "\u22EF", b.menu ?? [], "dvm", { block: b.id, said: `More: ${b.name}`, bare: true }),
    b.blocks?.length ? h("div", "mb", null, ...kids3(b.blocks)) : null
  );
}
function file(f, n, tap) {
  const url2 = urlOf(f.tap);
  const [x, rest] = ext(f.name);
  const shown9 = image(f) ? [h("img", "", { key: "i", src: f.src, alt: f.name, loading: "lazy" })] : [h("span", "mfx", { key: "x" }, x), h("span", "mfn", { key: "n" }, rest)];
  const attrs = { key: n, title: f.name, "aria-label": f.name };
  const cls = image(f) ? "" : "mff";
  if (url2) return h("a", cls, { ...attrs, ...out(url2) }, ...shown9);
  return h("button", cls, { ...attrs, type: "button", "data-action": sends2(f.tap), onClick: () => tap(f) }, ...shown9);
}
function box2(files, tap) {
  if (!files.length) return null;
  const images2 = files.filter(image);
  const one = (f, n) => file(f, n, tap);
  return h("div", "mf b-message__files", null, images2.length ? h("div", "mfi", null, ...images2.map(one)) : null, ...files.filter((f) => !image(f)).map(one));
}
function face3(b, attrs) {
  const group3 = b.look === "group";
  if (b.role === "system" || b.role === "owner") return null;
  if (group3) return h("span", "gav", attrs, initial3(b.name));
  if (b.avatar != null && linkable6(b.avatar)) return h("img", "mav b-message__avatar", { ...attrs, src: b.avatar, alt: "" });
  return h("span", "mav ini", { ...attrs, "data-face": faceName2(null, b.name) }, initial3(b.name));
}
function head5(b, th3) {
  const group3 = b.look === "group";
  if (b.activity?.shimmer || b.role === "owner") return null;
  const asks = b.mood === "needs-you" ? h("span", "b-sr", null, words["asks"]?.[th3 ? 1 : 0] ?? "") : null;
  return h("div", "mh", null, h("span", "mn b-message__name", null, b.name, asks), group3 ? null : h("span", "mr", null, roleWord(b.role)), b.time ? h("time", "mt", null, b.time) : null);
}
function chip2(r, was, live3, send5) {
  const before2 = was?.get(r.emoji);
  const moved6 = was == null ? "" : before2 == null ? " pop" : r.count > before2 ? " up" : "";
  const pill3 = h("span", "rxpill", null, r.mine ? h("span", "rxm", { "aria-hidden": "true" }, "\u2713") : null, h("span", "rxe", null, r.emoji), h("span", "rxn", null, counted(r.count)));
  const k = { key: r.emoji, "aria-label": reactionName(r) };
  return live3 ? h("button", `rxc${r.mine ? " mine" : ""}${moved6}`, { ...k, type: "button", "aria-pressed": String(!!r.mine), onClick: () => send5(r.emoji, !r.mine) }, pill3) : h("span", `rxc${r.mine ? " mine" : ""}`, { ...k, role: "img" }, pill3);
}
var smiley = () => h("svg", "rxi", { viewBox: "0 0 24 24", "aria-hidden": "true" }, ...SMILEY.map((d3) => h("path", "", { key: d3, d: d3 })));
function messageBlocks(b) {
  const blocks = b.blocks ?? [];
  return messageRuns2(blocks, isSettledTool2).flatMap(([start2, end, grouped3]) => {
    const slice = blocks.slice(start2, end);
    if (!grouped3) return kids3(slice);
    const first3 = slice[0];
    const tag2 = first3 && "id" in first3 && first3.id ? String(first3.id) : String(start2);
    return [createElement32(AutoTraceRail, { key: `trace:${b.id ?? ""}:${tag2}`, tools: slice })];
  });
}
function body(b, attached, owner) {
  const parts2 = [...messageBlocks(b), owner ? null : attached, b.activity ? createElement32(Doing, { name: b.name, a: b.activity }) : null];
  const time2 = owner && b.time && !b.activity?.shimmer ? h("time", "mt", null, b.time) : null;
  return [h("div", "mb", null, ...parts2), owner ? attached : null, time2];
}
function Said({ b, hooks: hooks4 }) {
  const cx = useContext31(Cx);
  const key4 = `${cx.screen}:${String(b.id)}`;
  const arriving2 = useArrival(key4, b.role !== "system" && !!b.arriving);
  const moved6 = useMood(b.mood, { "aria-hidden": "true", "data-arriving": arriving2 });
  const ref3 = useRef32(null);
  const add = useRef32(null);
  const [list5, setList] = useState34(() => shownReactions(b.reactions));
  const raw = useRef32(b.reactions);
  useEffect15(() => {
    if (raw.current === b.reactions) return;
    raw.current = b.reactions;
    setList(shownReactions(b.reactions));
  }, [b.reactions]);
  const was = seen2.get(key4);
  useEffect15(() => void seen2.set(key4, new Map(list5.map((r) => [r.emoji, r.count]))), [key4, list5]);
  const action = b.react ?? null;
  const send5 = (emoji, on) => {
    if (!action) return;
    const before2 = list5;
    setList(reacted(list5, emoji, on));
    void cx.act({ action, block: b.id, values: { emoji, on } }).then((ok) => ok || setList(before2));
  };
  const opener3 = () => {
    const m = ref3.current;
    return (add.current?.isConnected && list5.length ? add.current : m?.querySelector(":scope > .mmo")) ?? m;
  };
  const open2 = (o) => {
    const m = ref3.current;
    if (m && o) picker2(m, o, { mine: (e) => list5.some((r) => r.emoji === e && !!r.mine), pick: (e) => send5(e, true) });
  };
  const openRef = useRef32(open2);
  openRef.current = open2;
  useEffect15(() => {
    const mb = ref3.current?.querySelector(":scope > .mb");
    if (mb && action) held4(mb, () => openRef.current(opener3()));
  }, []);
  const group3 = b.look === "group";
  const shimmer = !!b.activity?.shimmer;
  const cls = ["msg", group3 ? "grp" : "", shimmer ? "shimmer" : ""].filter(Boolean).join(" ");
  const style = group3 ? { "--who": `var(--cat-${hue3(b.name, b.color)})` } : void 0;
  const live3 = action != null;
  const plus2 = live3 ? h("button", "rxc rxa", { key: "add", ref: add, type: "button", "aria-label": "Add reaction", "aria-haspopup": "dialog", "aria-expanded": "false", onClick: () => open2(add.current) }, h("span", "rxpill", null, smiley())) : null;
  const rx = b.role !== "system" && (b.reactions || b.react) ? h("div", "rxr", { role: "group", "aria-label": "Reactions", hidden: list5.length ? void 0 : true }, ...list5.map((r) => chip2(r, was, live3, send5)), list5.length ? plus2 : null) : null;
  const more = b.role === "system" ? null : menu("menu", "\u22EF", b.menu ?? [], "mmo", { block: b.id, said: `More: ${b.name}`, bare: true, first: b.react ? { label: "Add reaction\u2026", go: () => open2(opener3()) } : void 0 });
  const merged2 = { ...hooks4, ref: ref3, style, className: [hooks4.className, cls].filter(Boolean).join(" ") };
  const attached = box2(b.files ?? [], (f) => cx.tap(f.tap));
  return h("article", "", merged2, face3(b, moved6), head5(b, cx.locale.lang === "th"), ...body(b, attached, b.role === "owner" && !group3), rx, more);
}
function message({ b, hooks: hooks4 }) {
  return b.role === "system" && !b.activity ? createElement32(Divider, { b, hooks: hooks4 }) : createElement32(Said, { b, hooks: hooks4 });
}

// react/src/kinds/modal.ts
import { useContext as useContext32, useLayoutEffect as useLayoutEffect13, useRef as useRef33 } from "react";
import { toneVar as toneVar10 } from "./core.js";

// src/core/kind/modal.ts
var MIN = { w: 280, h: 200, margin: 16 };
var TOOL = { w: 360, h: 440 };
var STEP2 = 16;
var COLUMN = 200;
var BIG = 64;
var VARIANTS = ["dialog", "alert", "tool", "side", "full"];
var SCALES = ["standard", "wide", "full"];
var CLS = { dialog: "dlg", alert: "alert", tool: "tool", side: "side", full: "fill" };
var scale = (b) => (typeof b.size === "string" ? SCALES.find((s) => s === b.size) : void 0) ?? "standard";
var bounds = (b) => b.size && typeof b.size === "object" ? b.size : null;
var variant = (b) => {
  const v = VARIANTS.find((v2) => v2 === b.variant) ?? "dialog";
  return v === "dialog" && scale(b) === "full" ? "full" : v;
};
var wide = (b) => variant(b) === "dialog" && scale(b) === "wide";
var boxed = (b) => `md ${CLS[variant(b)]}${wide(b) ? " wide" : ""}${sheeted(b) ? " sheet" : ""}`;
var floats = (b) => variant(b) === "dialog" && !wide(b) || variant(b) === "tool";
var moves = (b) => variant(b) === "tool" || variant(b) === "dialog" && b.drag === true;
var sheeted = (b) => variant(b) === "side" && b.phone === "sheet";
var swipes = (b) => floats(b) || sheeted(b);
var doneOff = (b, s) => rec(b) && (rec(b["done"]) && b["done"]["off"] === true || Object.keys(view(b, s).says).length > 0);
var tabOf = (b) => b.tab ? { cls: `mdtab ${b.tab.tone ?? ""}`.trim(), label: b.tab.label, flag: b.tab.flag ?? null, tone: b.tab.tone ?? null } : null;
var aside = (x) => x.type === "section" && x.side === true;
function split(b) {
  if (variant(b) === "alert") return null;
  const n = b.blocks.findIndex((x) => !aside(x));
  if (n < 0) return null;
  const rest = b.blocks.slice(n);
  const [start2, end] = [b.blocks.slice(0, n), rest.filter(aside)];
  return start2.length || end.length ? [start2, rest.filter((x) => !aside(x)), end] : null;
}
var fit = (v, lo, hi) => Math.round(Math.min(Math.max(v, lo), Math.max(lo, hi)));
function clamp4(p, vw, vh) {
  const w2 = Math.min(p.w, vw - 2 * MIN.margin);
  const h5 = Math.min(p.h, vh - 2 * MIN.margin);
  const mx = Math.max(0, (vw - w2) / 2 - MIN.margin);
  const my = Math.max(0, (vh - h5) / 2 - MIN.margin);
  return { x: fit(p.x, -mx, mx), y: fit(p.y, -my, my), w: Math.round(w2), h: Math.round(h5) };
}
function opening(b, vw, vh) {
  const s = bounds(b);
  const p = clamp4({ x: 0, y: 0, w: s?.w ?? TOOL.w, h: s?.tall ? vh : s?.h ?? TOOL.h }, vw, vh);
  const edge2 = Math.max(0, Math.round((vw - p.w) / 2 - MIN.margin));
  if (s?.at === "start") return { ...p, x: -edge2 };
  return { ...p, x: s?.at === "end" ? edge2 : 0 };
}
var sized2 = (f, dw, dh) => {
  const w2 = fit(f.at.w + dw, MIN.w, f.vw - 2 * MIN.margin);
  const h5 = fit(f.at.h + dh, MIN.h, f.vh - 2 * MIN.margin);
  return clamp4({ x: f.at.x + (w2 - f.at.w) / 2, y: f.at.y + (h5 - f.at.h) / 2, w: w2, h: h5 }, f.vw, f.vh);
};
var widened = (f, dw) => ({ ...f.at, w: fit(f.at.w + dw, COLUMN, f.vw / 2) });
var gone = (f) => Math.min(f.at.h / 3, 120);
var MOVES3 = [
  ["move left", { dir: "left" }],
  ["move right", { dir: "right" }],
  ["move up", { dir: "up" }],
  ["move down", { dir: "down" }]
];
var WIDTHS = [
  ["wider", { dir: "left" }],
  ["narrower", { dir: "right" }]
];
var SIZES = [
  ["narrower", { dir: "left" }],
  ["wider", { dir: "right" }],
  ["shorter", { dir: "up" }],
  ["taller", { dir: "down" }]
];
var BY = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
var toward2 = (n) => {
  const d3 = n.big ? BIG : STEP2;
  const [x, y] = BY[n.dir];
  return { dx: x * d3, dy: y * d3 };
};
var said7 = (d3, less, more) => {
  if (d3 === 0) return "";
  return d3 < 0 ? less : more;
};
var modal = {
  word: (f, g) => {
    if (g === "head") return moves(f.b) ? "move" : null;
    if (g === "handle") return swipes(f.b) ? "remove" : null;
    if (g === "column") return variant(f.b) === "full" ? "stretch" : null;
    return variant(f.b) === "tool" ? "stretch" : null;
  },
  start: (f, g) => {
    if (!modal.word(f, g)) return null;
    return g === "handle" ? { ...f.at, x: 0, y: 0 } : f.at;
  },
  candidate: (f, g, r) => {
    if (!modal.word(f, g)) return null;
    if (g === "head") return clamp4({ ...f.at, x: f.at.x + r.dx, y: f.at.y + r.dy }, f.vw, f.vh);
    if (g === "handle") return { ...f.at, x: 0, y: Math.max(0, Math.round(r.dy)) };
    if (g === "column") return widened(f, -r.dx);
    return sized2(f, r.dx, g === "corner" ? r.dy : 0);
  },
  nudge: (f, g, from, by) => {
    if (!modal.word(f, g) || g === "handle") return null;
    const { dx, dy } = toward2(by);
    if (g === "column") return dy === 0 ? widened({ ...f, at: from }, -dx) : null;
    if (g === "edge" && dy !== 0) return null;
    return g === "head" ? clamp4({ ...from, x: from.x + dx, y: from.y + dy }, f.vw, f.vh) : sized2({ ...f, at: from }, dx, dy);
  },
  steps: (f, g) => {
    if (!modal.word(f, g)) return [];
    if (g === "head") return MOVES3;
    if (g === "column") return WIDTHS;
    return g === "corner" ? SIZES : [];
  },
  says: (f, g, c) => {
    if (g === "handle") return c.y >= gone(f) ? "closes" : "springs back";
    if (g === "column") return `${c.w} wide`;
    if (g !== "head") return `${c.w} by ${c.h}`;
    const where = [said7(c.x - f.at.x, "left", "right"), said7(c.y - f.at.y, "up", "down")].filter(Boolean).join(" and ");
    return where ? `moved ${where}` : "in place";
  }
};

// src/render/act.ts
var acts2 = (e, action) => {
  if (typeof action === "string" && action) e.dataset["action"] = action;
  return e;
};

// src/render/dom.ts
var nodes = (html) => Array.from(new DOMParser().parseFromString("<body>" + html, "text/html").body.childNodes);
var el3 = (tag2, cls = "", html = "") => {
  const e = document.createElement(tag2);
  if (cls) e.className = cls;
  if (html) e.replaceChildren(...nodes(html));
  return e;
};
var h4 = (tag2, cls, ...kids4) => {
  const e = el3(tag2, cls);
  e.append(...kids4);
  return e;
};
var href = (a, url2) => Object.assign(a, { href: url2, target: "_blank", rel: "noopener" });
var btn4 = (label6, cls = "", url2, action, part3 = "as-button-label") => {
  const b = url2 ? href(el3("a", `btn ${cls}`), url2) : Object.assign(el3("button", cls), { type: "button" });
  b.append(h4("span", part3, String(label6 ?? "")));
  return acts2(b, action);
};

// src/paging.ts
var views2 = /* @__PURE__ */ new Map();
var MOST = 4;
var calm = (e) => matchMedia("(prefers-reduced-motion: reduce)").matches || getComputedStyle(e).getPropertyValue("--motion").trim() === "0";
var SEEN = Array.from({ length: 21 }, (_, i) => i / 20);
var onScreen = (e) => !!e?.isIntersecting && (e.intersectionRatio >= 0.5 || e.intersectionRect.height * 2 >= (e.rootBounds?.height ?? innerHeight));
var scroller2 = (e) => {
  for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) return p;
  return document.scrollingElement ?? document.documentElement;
};
var zoom2 = (s, well, col, keep2, drawn5) => {
  let w2 = typeof keep2["zoom"] === "number" ? keep2["zoom"] : 1;
  let [o, shown9] = [[0, 0], 1];
  const write = (z) => {
    const k = z / w2;
    [w2, shown9] = [z, 1];
    col.classList.remove("zs");
    col.style.cssText = `--z:${z}`;
    well.scrollLeft = (o[0] ?? 0) * k - well.clientWidth / 2;
    scroller2(s).scrollTop += (o[1] ?? 0) * (k - 1);
    drawn5(z);
  };
  const apply = (z, live3) => {
    if (z === w2 && shown9 === 1) return;
    if (shown9 === 1) o = [well.scrollLeft + well.clientWidth / 2, Math.max(0, Math.min(col.offsetHeight, innerHeight / 2 - well.getBoundingClientRect().top))];
    const was = shown9;
    shown9 = z / w2;
    col.classList.toggle("zs", !live3);
    col.style.transformOrigin = `${o[0] ?? 0}px ${o[1] ?? 0}px`;
    col.style.transform = `scale(${shown9})`;
    if (live3) return;
    if (was === shown9 || calm(s)) write(z);
    else col.addEventListener("transitionend", () => write(z), { once: true });
  };
  zoomed(well, keep2, { min: 1, max: MOST, apply });
  well.style.touchAction = "pan-x pan-y";
  col.style.cssText = `--z:${w2}`;
  drawn5(w2);
};
function paging(s, b, had) {
  const n = b.pages.length;
  const keep2 = views2.get(String(b.id ?? "")) ?? {};
  views2.set(String(b.id ?? ""), keep2);
  const by = (name) => s.querySelector(`button[aria-label="${name}"]`);
  const [prev, next, out2, fit6, into] = ["previous page", "next page", "zoom out", "fit to width", "zoom in"].map(by);
  const [count, well, col] = [s.querySelector(".dcc"), s.querySelector(".dcw"), s.querySelector(".dck")];
  if (!n || !prev || !next || !out2 || !fit6 || !into || !count || !well || !col) return;
  const figs = Array.from(col.children);
  figs.forEach((f, i) => {
    const im = f.querySelector("img");
    const named8 = (e) => (e.setAttribute("aria-label", `${im?.alt ?? ""} Not loaded.`), e.setAttribute("role", "img"), e);
    im?.addEventListener("error", () => im.replaceWith(named8(h4("div", "dcx bad", `Page ${i + 1} didn't load. ${b.pages[i]?.alt ?? ""}`))));
  });
  const at3 = () => Math.min(n - 1, Math.max(0, typeof keep2["at"] === "number" ? keep2["at"] : 0));
  let w2 = 1;
  const held6 = () => keep2["top"] = figs[at3()]?.getBoundingClientRect().top;
  const sync = () => {
    count.textContent = `page ${at3() + 1} of ${n}`;
    const had2 = document.activeElement;
    [prev.disabled, next.disabled] = [at3() === 0, at3() === n - 1];
    [out2.disabled, fit6.disabled, into.disabled] = [w2 <= 1, w2 <= 1, w2 >= MOST];
    if ([prev, next, out2, fit6, into].some((x) => x.disabled && x === had2)) well.focus({ preventScroll: true });
    fit6.replaceChildren(h4("span", "", w2 <= 1 ? "fit" : `${Math.round(w2 * 100)}%`));
  };
  const go3 = (i) => {
    keep2["at"] = Math.min(n - 1, Math.max(0, i));
    s.style.setProperty("--dch", `${s.querySelector(".dch")?.offsetHeight ?? 0}px`);
    figs[at3()]?.scrollIntoView({ block: "start", behavior: calm(s) ? "instant" : "smooth" });
    held6();
    sync();
    say(`page ${at3() + 1} of ${n}`);
  };
  const seen3 = () => {
    if (!well.isConnected) return s.ownerDocument.removeEventListener("scroll", seen3, true);
    const shown9 = figs.map((f) => f.getBoundingClientRect()).map((r) => Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
    keep2["at"] = shown9.indexOf(Math.max(...shown9));
    held6();
    sync();
  };
  s.ownerDocument.addEventListener("scroll", seen3, { capture: true, passive: true });
  zoom2(s, well, col, keep2, (z) => (w2 = z, sync()));
  well.addEventListener("keydown", (e) => {
    if (e.key !== "PageDown" && e.key !== "PageUp") return;
    e.preventDefault();
    go3(at3() + (e.key === "PageDown" ? 1 : -1));
  });
  const step6 = (k) => () => well.dispatchEvent(new KeyboardEvent("keydown", { key: k }));
  [prev.onclick, next.onclick] = [() => go3(at3() - 1), () => go3(at3() + 1)];
  [into.onclick, out2.onclick, fit6.onclick] = [step6("+"), step6("-"), step6("0")];
  const top4 = keep2["top"];
  if (typeof top4 === "number") queueMicrotask(() => scroller2(s).scrollTop += (figs[at3()]?.getBoundingClientRect().top ?? top4) - top4);
  if (had) queueMicrotask(() => [well, ...s.querySelectorAll("button, a")].find((x) => x.getAttribute("aria-label") === had)?.focus({ preventScroll: true }));
}

// src/share.ts
var pairs = (inside) => Array.from(inside.querySelectorAll("[data-share]")).flatMap((e) => {
  const id = e.dataset["share"];
  const twin = Array.from(document.querySelectorAll("[data-share]")).find((x) => x.dataset["share"] === id && !inside.contains(x));
  return twin ? [{ e, twin }] : [];
});
var landed = (e) => e.dispatchEvent(new CustomEvent("blocks-landed"));
function fly(e, from, end) {
  const to2 = e.getBoundingClientRect();
  const s = getComputedStyle(e);
  const ms = 2 * parseFloat(s.getPropertyValue("--settle"));
  if (calm(e) || !(ms > 0) || !to2.width || !to2.height) return end();
  const start2 = `translate(${from.left - to2.left}px, ${from.top - to2.top}px) scale(${from.width / to2.width}, ${from.height / to2.height})`;
  const a = e.animate([{ transformOrigin: "0 0", transform: start2 }, { transformOrigin: "0 0", transform: "none" }], { duration: ms, easing: s.getPropertyValue("--ease").trim() || "ease" });
  a.onfinish = a.oncancel = end;
}
function grow(inside) {
  for (const { e, twin } of pairs(inside)) {
    const from = twin.getBoundingClientRect();
    twin.style.visibility = "hidden";
    fly(e, from, () => {
      twin.style.removeProperty("visibility");
      landed(e);
    });
  }
}
function back(inside, shut5) {
  const at3 = pairs(inside).map(({ e, twin }) => ({ twin, from: e.getBoundingClientRect() }));
  shut5();
  for (const { twin, from } of at3) fly(twin, from, () => {
  });
}

// src/modal.ts
var PHONE4 = "(max-width: 600px)";
var local = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  put: (k, v) => {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
      return true;
    } catch {
      return false;
    }
  }
};
var num8 = (v, or2) => typeof v === "number" && Number.isFinite(v) ? v : or2;
function read4(store, key4) {
  const s = key4 ? store.get(key4) : null;
  if (!s) return null;
  try {
    const v = JSON.parse(s);
    if (typeof v !== "object" || v === null) return null;
    const o = Object.fromEntries(Object.entries(v));
    return { x: num8(o["x"], 0), y: num8(o["y"], 0), w: num8(o["w"], TOOL.w), h: num8(o["h"], TOOL.h), min: o["min"] === true };
  } catch {
    return null;
  }
}
var shown6 = (e) => e.tabIndex >= 0 && !e.closest("[hidden]") && (typeof e.getClientRects !== "function" || e.getClientRects().length > 0);
var focusable = (d3) => Array.from(d3.querySelectorAll("button, input, select, textarea, a[href], [tabindex]")).filter(shown6);
var phone = () => typeof matchMedia === "function" && matchMedia(PHONE4).matches;
var onButton = (e) => e.target instanceof Element && e.target.closest("button") !== null;
function fields(d3) {
  const out2 = {};
  for (const i of d3.querySelectorAll("input[name], select[name], textarea[name]")) {
    if (i instanceof HTMLInputElement && i.type === "checkbox") out2[i.name] = i.checked;
    else out2[i.name] = i.value;
  }
  return out2;
}
function asked(c, host) {
  const d3 = h4("dialog", "b-confirm as-surface", h4("p", "", h4("b", "", c.title)), ...c.message ? [h4("p", "m", c.message)] : []);
  d3.setAttribute("role", "alertdialog");
  d3.setAttribute("aria-label", c.title);
  const no = btn4("cancel");
  const yes = btn4(c.ok ?? "ok", c.destructive ? "bad" : "");
  d3.append(h4("div", "bar", no, yes));
  const back2 = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  return new Promise((done) => {
    const end = (v) => {
      d3.remove();
      if (back2?.isConnected) back2.focus();
      done(v);
    };
    no.onclick = () => end(false);
    yes.onclick = () => end(true);
    d3.addEventListener("cancel", (e) => (e.preventDefault(), end(false)));
    host.append(d3);
    try {
      d3.showModal();
    } catch {
      d3.setAttribute("open", "");
    }
    yes.focus();
  });
}
var pills;
var tray = () => {
  if (!pills?.isConnected) {
    pills = Object.assign(document.createElement("nav"), { className: "mdp" });
    pills.setAttribute("aria-label", "minimised windows");
    document.body.append(pills);
  }
  return pills;
};
var part = (s, cls) => s.d.querySelector(`.${cls}`);
function framing(s) {
  const r = s.d.getBoundingClientRect();
  return { b: s.b, at: s.v === "tool" ? s.place : { ...s.place, w: r.width, h: r.height }, vw: innerWidth, vh: innerHeight };
}
function draw(s, p) {
  s.d.style.setProperty("--mx", `${p.x}px`);
  s.d.style.setProperty("--my", `${p.y}px`);
  if (s.v !== "tool") return;
  s.d.style.setProperty("--tw", `${p.w}px`);
  s.d.style.setProperty("--th", `${p.h}px`);
  const z = part(s, "mdz");
  z?.setAttribute("aria-valuenow", String(p.w));
  z?.setAttribute("aria-valuetext", `${p.w} by ${p.h}`);
}
var save = (s) => s.key && s.store.put(s.key, JSON.stringify(s.v === "tool" ? { ...s.place, min: s.min } : { x: s.place.x, y: s.place.y }));
function fit2(s) {
  if (!s.on) return;
  if (!s.d.isConnected) return s.stop();
  s.d.classList.remove("full");
  if (phone()) {
    const body6 = part(s, "mdb");
    s.d.style.removeProperty("--sy");
    s.d.classList.toggle("full", floats(s.b) && !!body6 && body6.scrollHeight > body6.clientHeight);
    return draw(s, { ...s.place, x: 0, y: 0 });
  }
  const f = framing(s);
  s.place = { ...clamp4(f.at, f.vw, f.vh), ...s.v === "tool" ? {} : { w: s.place.w, h: s.place.h } };
  draw(s, s.place);
}
function fold2(s, to2) {
  s.min = to2 && !phone();
  s.d.hidden = s.min;
  if (s.min) tray().append(s.pill);
  else s.pill.remove();
  if (pills && !pills.childElementCount) pills.remove();
  save(s);
  if (!s.min) part(s, "mdt")?.focus();
}
function close2(s) {
  s.pill.remove();
  if (pills && !pills.childElementCount) pills.remove();
  if (s.d.open) back(s.d, () => s.d.close());
  if (s.tab) return shut3(s, s.tab);
  s.stop();
  if (s.opener?.isConnected) s.opener.focus();
}
var busy = (s) => s.sending || s.d.getAttribute("aria-busy") === "true";
async function dismiss(s) {
  if (busy(s) || !s.d.open) return;
  const ask = s.b.unsaved;
  if (ask && s.dirty && !await asked(ask, s.d.parentElement ?? document.body)) return;
  const a = s.b.close;
  if (a) void s.done({ action: a, block: s.b.id, values: {} });
  close2(s);
}
var outside = (d3, e) => {
  const r = d3.getBoundingClientRect();
  return e.target === d3 && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
};
function away(s) {
  if (s.v === "tool" || s.v === "alert") return;
  let down = false;
  s.d.addEventListener("pointerdown", (e) => down = outside(s.d, e));
  s.d.addEventListener("click", (e) => down && outside(s.d, e) && void dismiss(s));
}
var opened2 = (s) => s.b.id ? `b:modal:${s.b.id}:open` : null;
function shut3(s, tab, focus = true) {
  tab.hidden = false;
  const k = opened2(s);
  if (k) s.store.put(k, null);
  if (focus) tab.focus();
}
function show2(s) {
  if (s.tab) s.tab.hidden = true;
  const k = opened2(s);
  if (s.tab && k) s.store.put(k, "1");
  const rising = !s.d.open;
  if (rising) {
    try {
      if (s.v === "tool") s.d.show();
      else s.d.showModal();
    } catch {
      s.d.setAttribute("open", "");
    }
  }
  fit2(s);
  if (rising) grow(s.d);
}
function tabbed(s) {
  const t = tabOf(s.b);
  if (!t) return null;
  const x = Object.assign(document.createElement("button"), { type: "button", className: t.cls });
  const tv = toneVar(t.tone);
  if (tv) x.style.setProperty("--tc", tv);
  x.setAttribute("aria-haspopup", "dialog");
  x.append(Object.assign(document.createElement("span"), { textContent: t.label }));
  if (t.flag) x.append(Object.assign(document.createElement("span"), { className: "mdtab-f", textContent: t.flag }));
  x.addEventListener("click", () => (show2(s), first2(s)?.focus()));
  document.body.append(x);
  return x;
}
var FOLD = { start: ["\u25C0", "\u25B6"], end: ["\u25B6", "\u25C0"] };
function folds2(s) {
  for (const [edge2, cls] of [["start", "fs"], ["end", "fe"]]) {
    const col = part(s, edge2 === "start" ? "mdq-s" : "mdq-e");
    if (!col) continue;
    const t = Object.assign(document.createElement("button"), { type: "button", className: "mdq-f", textContent: FOLD[edge2][0] });
    t.setAttribute("aria-label", `fold the ${edge2} column`);
    t.setAttribute("aria-expanded", "true");
    t.addEventListener("click", () => {
      const shut5 = s.d.classList.toggle(cls);
      t.textContent = FOLD[edge2][shut5 ? 1 : 0];
      t.setAttribute("aria-expanded", String(!shut5));
    });
    col.prepend(t);
  }
  const end = part(s, "mdq-e");
  if (end) end.prepend(stretcher(s, end));
}
function stretcher(s, end) {
  const z = Object.assign(document.createElement("span"), { className: "mdq-z", tabIndex: 0 });
  for (const [k, v] of Object.entries({ role: "separator", "aria-orientation": "vertical", "aria-label": "resize the end column" })) z.setAttribute(k, v);
  let kept4 = null;
  const set = (c) => {
    if (c) s.d.style.setProperty("--mqe", `${c.w}px`);
    else s.d.style.removeProperty("--mqe");
    z.setAttribute("aria-valuenow", String(Math.round(end.getBoundingClientRect().width)));
  };
  const now2 = () => ({ b: s.b, at: { x: 0, y: 0, w: Math.round(end.getBoundingClientRect().width), h: 0 }, vw: innerWidth, vh: innerHeight });
  steered(z, { rules: modal, grab: "column", now: now2, reach: (dx, dy) => ({ dx, dy }), show: (c) => set(c ?? kept4), send: (c) => (kept4 = c, set(c), true), keys: z, mark: s.d });
  return z;
}
function drive(s, el4, grab, keys4) {
  if (!el4 || !modal.word(framing(s), grab)) return;
  const handle = grab === "handle";
  const send5 = (c) => {
    if (handle) return c.y >= gone(framing(s)) && (void dismiss(s), true);
    s.place = c;
    save(s);
    return true;
  };
  const show3 = (c) => {
    if (handle) s.d.style.setProperty("--sy", `${c?.y ?? 0}px`);
    else draw(s, c ?? s.place);
  };
  steered(el4, { rules: modal, grab, now: () => framing(s), reach: (dx, dy) => ({ dx, dy }), show: show3, send: send5, tap: handle ? () => void dismiss(s) : void 0, keys: keys4, mark: s.d, skip: (e) => phone() !== handle || grab === "head" && onButton(e) });
}
function wire2(s) {
  const head7 = part(s, "mdh");
  drive(s, head7, "head", part(s, "mdt"));
  drive(s, part(s, "mdk"), "handle", null);
  drive(s, part(s, "mdz"), "corner", part(s, "mdz"));
  drive(s, part(s, "mde"), "edge", null);
  part(s, "mdn")?.addEventListener("click", () => fold2(s, true));
  s.pill.addEventListener("click", () => fold2(s, false));
  head7?.addEventListener("dblclick", (e) => {
    if (s.v === "alert" || onButton(e)) return;
    s.place = { ...s.place, x: 0, y: 0 };
    if (s.v === "tool") save(s);
    else if (s.key) s.store.put(s.key, null);
    fit2(s);
  });
  part(s, "mdk")?.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), void dismiss(s)));
  for (const x of s.d.querySelectorAll(".mdx, .mdc")) x.addEventListener("click", () => void dismiss(s));
  for (const t of ["input", "change"]) s.d.addEventListener(t, () => s.dirty = true);
  away(s);
  part(s, "mdo")?.addEventListener("click", (e) => {
    const a = s.b.done;
    if (e.currentTarget instanceof HTMLButtonElement && e.currentTarget.disabled) return;
    if (!a) return void dismiss(s);
    if (busy(s)) return;
    s.sending = true;
    void s.done({ action: a.action, block: s.b.id, values: { ...a.values, ...fields(s.d) } }).then((ok) => ok && close2(s)).finally(() => s.sending = false);
  });
}
function keys(s) {
  s.d.addEventListener("cancel", (e) => (e.preventDefault(), void dismiss(s)));
  s.d.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && s.v === "tool") return e.preventDefault(), void dismiss(s);
    if (e.key !== "Tab" || s.v === "tool") return;
    const all = focusable(s.d);
    const at3 = all.findIndex((x) => x === document.activeElement);
    const n = Math.max(1, all.length);
    let step6 = (at3 + (e.shiftKey ? n - 1 : 1)) % n;
    if (at3 < 0) step6 = e.shiftKey ? n - 1 : 0;
    e.preventDefault();
    all[step6]?.focus();
  });
}
var leave = (s) => (e) => {
  if (e.key !== "F6" || s.d.hidden || !s.d.open) return;
  e.preventDefault();
  if (s.d.contains(document.activeElement)) (s.opener?.isConnected ? s.opener : document.body).focus();
  else part(s, "mdt")?.focus();
};
function first2(s) {
  if (s.v === "alert") return (s.b.destructive ? part(s, "mdc") : null) ?? part(s, "mdo");
  if (s.v === "tool") return part(s, "mdt");
  const body6 = part(s, "mdb");
  const field4 = body6 ? Array.from(body6.querySelectorAll("input:not([type=hidden]):not(:disabled), select:not(:disabled), textarea:not(:disabled)")).find(shown6) : null;
  return field4 ?? s.d;
}
function framed(d3, b, o) {
  const store = o.store ?? local;
  const v = variant(b);
  const key4 = moves(b) && b.id ? `b:modal:${b.id}` : null;
  const kept4 = read4(store, key4);
  const start2 = v === "tool" ? opening(b, innerWidth, innerHeight) : { x: 0, y: 0, ...TOOL };
  const pill3 = Object.assign(document.createElement("button"), { type: "button" });
  pill3.setAttribute("aria-label", `restore ${b.title}`);
  pill3.append(Object.assign(document.createElement("span"), { textContent: `\u25A3 ${b.title}` }));
  const place4 = kept4 ? { x: kept4.x, y: kept4.y, w: kept4.w, h: kept4.h } : start2;
  const opener3 = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const s = {
    d: d3,
    get b() {
      return o.now?.() ?? b;
    },
    v,
    store,
    key: key4,
    place: place4,
    min: v === "tool" && kept4?.min === true,
    on: true,
    opener: opener3,
    pill: pill3,
    tab: null,
    stop: () => {
    },
    done: o.done,
    sending: false,
    dirty: false
  };
  const resize = () => fit2(s);
  const f6 = leave(s);
  s.stop = () => {
    s.on = false;
    removeEventListener("resize", resize);
    document.removeEventListener("keydown", f6);
    s.tab?.remove();
  };
  if (!d3.hasAttribute("tabindex")) d3.tabIndex = -1;
  wire2(s);
  keys(s);
  addEventListener("resize", resize);
  if (v === "tool") document.addEventListener("keydown", f6);
  d3.dataset["live"] = "";
  const box4 = bounds(b);
  if (v === "side" && box4?.w) d3.style.setProperty("--dw", `${box4.w}px`);
  if (v === "full") folds2(s);
  s.tab = tabbed(s);
  const k = opened2(s);
  if (s.tab && !(k && store.get(k))) return shut3(s, s.tab, false), s.stop;
  show2(s);
  if (s.min) fold2(s, true);
  else first2(s)?.focus();
  return s.stop;
}

// react/src/kinds/modal.ts
function body2(b) {
  const cols2 = split(b);
  if (!cols2) return kids3(b.blocks);
  const [start2, main, end] = cols2;
  const col = (cls, bs) => bs.length ? h("div", cls, null, ...kids3(bs)) : null;
  return [h("div", "mdq", null, col("mdq-s", start2), h("div", "mdq-m", null, ...kids3(main)), col("mdq-e", end))];
}
function modal2({ b, hooks: hooks4 }) {
  const cx = useContext32(Cx);
  const d3 = useRef33(null);
  const send5 = useRef33(cx.act);
  send5.current = cx.act;
  const now2 = useRef33(b);
  now2.current = b;
  const v = variant(b);
  useLayoutEffect13(() => {
    const e = d3.current;
    return e ? framed(e, now2.current, { done: (a) => send5.current(a), now: () => now2.current }) : void 0;
  }, [b.id, v, moves(b), swipes(b)]);
  const mid = `${b.id ?? "modal"}-m`;
  const own5 = { tabIndex: -1, ...v === "tool" ? { role: "dialog" } : { role: v === "alert" ? "alertdialog" : "dialog", "aria-modal": "true", "aria-describedby": v === "alert" && b.message ? mid : void 0 } };
  const ok = b.ok ?? b.done?.label ?? (v === "alert" ? "ok" : null);
  const cancel = ok != null || v === "alert" ? b.cancel : null;
  const acts3 = (b.actions ?? []).map((a) => {
    const tap = a.tap;
    const go3 = tap ? () => cx.tap(tap) : () => void cx.act({ action: a.action ?? "", block: b.id, values: a.values ?? {}, confirm: a.confirm, form: a.form });
    const url2 = urlOf(tap);
    return act(a, "mda", cx, url2, url2 ? void 0 : go3);
  });
  const head7 = v === "alert" ? h("header", "mdh", null, h("span", "mdt", null, b.title)) : h(
    "header",
    "mdh",
    null,
    moves(b) ? h("span", "mdg", { "aria-hidden": "true" }, "\u22EE\u22EE") : null,
    h("span", "mdt", moves(b) ? { tabIndex: 0, "aria-roledescription": "movable heading" } : null, b.title),
    b.meta ? h("span", "mdu", null, b.meta) : null,
    ...acts3,
    v === "tool" ? btn("\u2013", "mdn", void 0, void 0, { "aria-label": "minimise" }) : null,
    btn("\xD7", "mdx", void 0, void 0, { "aria-label": "close" })
  );
  const stv = toneVar10(b.status?.tone);
  const status3 = b.status ? h("span", `sbl ${b.status.tone ?? ""}`.trim(), null, h("i", "sbd", stv ? { style: { "--tc": stv } } : null), ticked2(b.status.text, cx)) : null;
  const foot3 = cancel != null || ok != null || status3 ? h("footer", "mdf", null, status3, cancel != null ? btn(cancel, "mdc", void 0, void 0, {}) : null, ok != null ? btn(ok, `mdo${b.destructive ? " bad" : ""}`, void 0, b.done?.action, {}, doneOff(b, cx.state)) : null) : null;
  return h(
    "dialog",
    boxed(b),
    { ...hooks4, ...own5, "aria-busy": b.busy ? "true" : void 0, ref: d3 },
    swipes(b) ? h("div", "mdk", { role: "button", tabIndex: 0, "aria-label": "close" }) : null,
    head7,
    h("div", "mdb", null, b.message ? h("p", "mdm", { id: mid }, b.message) : null, ...body2(b)),
    foot3,
    v === "tool" ? h("span", "mdz", { role: "slider", tabIndex: 0, "aria-label": "resize", "aria-valuemin": "280", "aria-valuenow": "360", "aria-valuetext": "360 by 440" }) : null,
    v === "tool" ? h("span", "mde", { "aria-hidden": "true" }) : null
  );
}

// react/src/kinds/nav.ts
import { createElement as createElement35 } from "react";
import { linkable as linkable9, sideCount as sideCount2, toneVar as toneVar12 } from "./core.js";

// react/src/kinds/sidebar.ts
import { createElement as createElement33, useContext as useContext33, useLayoutEffect as useLayoutEffect14, useRef as useRef34, useState as useState35 } from "react";
import { actionOf as actionOf5, haptic as haptic8, linkable as linkable8, sideCount, sideIcon, sideSheet, sideTabs, toneVar as toneVar11, word as word7 } from "./core.js";

// src/sidebar.ts
var HOVER_IN = 150;
var HOVER_OUT = 550;
var FLYOUT_OUT = 300;
var WIDE4 = "(min-width: 600px)";
function flyouts(root, signal, rail2, hold) {
  let at3 = null;
  let wait;
  const o = { signal };
  const shut5 = () => {
    clearTimeout(wait);
    if (!at3) return;
    if (at3.sub.matches(":popover-open")) at3.sub.hidePopover();
    at3.sub.removeAttribute("popover");
    at3.sub.hidden = at3.hidden;
    at3.by.setAttribute("aria-expanded", String(!at3.sub.hidden));
    at3 = null;
  };
  const lift = (by, sub, held6) => {
    clearTimeout(wait);
    hold();
    const keep2 = at3?.sub === sub && at3.held;
    if (at3?.sub !== sub) shut5();
    const r = by.getBoundingClientRect();
    const hidden4 = at3?.hidden ?? sub.hidden;
    sub.hidden = false;
    sub.popover = "manual";
    sub.style.top = `${r.top}px`;
    sub.style.left = `${r.right}px`;
    if (!sub.matches(":popover-open")) sub.showPopover();
    by.setAttribute("aria-expanded", "true");
    at3 = { by, sub, hidden: hidden4, held: held6 || keep2 };
  };
  const later = () => {
    if (!at3 || at3.held) return;
    clearTimeout(wait);
    wait = setTimeout(shut5, FLYOUT_OUT);
  };
  for (const by of root.querySelectorAll("button.sdk[aria-controls]:not(.sdm)")) {
    const sub = root.querySelector(`#${CSS.escape(by.getAttribute("aria-controls") ?? "")}`);
    if (!sub) continue;
    by.addEventListener("click", (e) => {
      if (!rail2()) return;
      e.stopImmediatePropagation();
      if (at3?.sub === sub && at3.held) shut5();
      else lift(by, sub, true);
    }, o);
    by.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && rail2() && lift(by, sub, false), o);
    by.addEventListener("pointerleave", later, o);
    sub.addEventListener("pointerenter", () => clearTimeout(wait), o);
    sub.addEventListener("pointerleave", later, o);
    sub.addEventListener("click", (e) => {
      if (at3?.sub === sub && e.target instanceof Element && e.target.closest("a[href]")) shut5();
    }, o);
  }
  const outside2 = (e) => at3 && e.target instanceof Node && !at3.sub.contains(e.target) && !at3.by.contains(e.target) && shut5();
  document.addEventListener("pointerdown", outside2, { signal, capture: true });
  escapes(signal, () => at3, shut5);
  return { shut: shut5, open: () => at3 !== null };
}
function escapes(signal, at3, shut5) {
  document.addEventListener("keydown", (e) => {
    const fly2 = at3();
    if (!fly2 || e.key !== "Escape") return;
    e.preventDefault();
    const back2 = fly2.sub.contains(document.activeElement);
    shut5();
    if (back2) fly2.by.focus();
  }, { signal, capture: true });
}
function showPin(pin2, pinned, lang) {
  pin2.setAttribute("aria-pressed", String(pinned));
  pin2.title = word(lang, pinned ? "unpinSide" : "pinSide");
  pin2.setAttribute("aria-label", pin2.title);
}
function toggles(root, signal, open2) {
  for (const g of root.querySelectorAll("button.sdk[aria-controls]:not(.sdm)")) {
    const id = g.getAttribute("aria-controls") ?? "";
    const key4 = `sidebar:${id}`;
    const flip2 = () => {
      const now2 = g.getAttribute("aria-expanded") !== "true";
      g.setAttribute("aria-expanded", String(now2));
      root.querySelector(`#${CSS.escape(id)}`)?.toggleAttribute("hidden", !now2);
      if (!open2) return;
      if (open2.has(key4)) open2.delete(key4);
      else open2.add(key4);
    };
    g.addEventListener("click", flip2, { signal });
  }
}
function watchMenus(panel2, signal, open2, close3) {
  for (const p of panel2.querySelectorAll(".sdf .mnu"))
    p.addEventListener("toggle", () => p.matches(":popover-open") ? open2() : close3(), { signal });
}
function sheets(root, signal, sheet2) {
  const openers = Array.from(root.querySelectorAll(".sdm"));
  let menu4;
  const lit3 = (by) => openers.forEach((o) => o.setAttribute("aria-expanded", String(o === by)));
  for (const o of openers)
    o.addEventListener("click", () => {
      menu4 = o;
      lit3(o);
      sheet2(o);
    }, { signal });
  root.addEventListener(
    "close",
    (e) => {
      if (!(e.target instanceof HTMLDialogElement)) return;
      lit3(null);
      sheet2(null);
      menu4?.focus();
    },
    { capture: true, signal }
  );
  root.addEventListener("click", (e) => {
    const d3 = e.target instanceof Element ? e.target.closest("dialog") : null;
    if (d3 && e.target instanceof Element && (e.target === d3 || e.target.closest(".row.tap"))) d3.close();
  }, { signal });
  lit3(null);
}
function behave(root, key4, store, asked2, sheet2, open2, lang) {
  const q = (s) => root.querySelector(s);
  const [panel2, pin2] = [q(".sdp"), q(".sdpin")];
  if (!panel2 || !pin2) return () => {
  };
  const life = new AbortController();
  const { signal } = life;
  const on = (e, type, f) => e?.addEventListener(type, f, { signal });
  const kept4 = store.get(key4);
  let pinned = kept4 === null ? asked2 : kept4 === "1";
  let shown9 = "rail";
  let timer;
  const fly2 = flyouts(root, signal, () => shown9 === "rail" && !pinned && matchMedia(WIDE4).matches, () => clearTimeout(timer));
  const to2 = (s) => {
    clearTimeout(timer);
    fly2.shut();
    shown9 = s;
    root.dataset["side"] = shown9 === "rail" && pinned ? "pinned" : shown9;
    showPin(pin2, pinned, lang);
  };
  const menuOpen = () => Boolean(panel2.querySelector(".sdf .mnu:popover-open"));
  const hover = (s, ms) => (e) => {
    const mouse = !(e instanceof PointerEvent) || e.pointerType === "mouse";
    const inside = s === "rail" && e instanceof FocusEvent && e.relatedTarget instanceof Node && panel2.contains(e.relatedTarget);
    if (!mouse || inside || pinned || fly2.open() || menuOpen()) return;
    clearTimeout(timer);
    if (shown9 === s) return;
    timer = setTimeout(() => to2(s), ms);
  };
  const drop3 = () => {
    if (!menuOpen() && !pinned && shown9 === "open" && !panel2.matches(":hover") && !panel2.contains(document.activeElement)) {
      clearTimeout(timer);
      timer = setTimeout(() => to2("rail"), HOVER_OUT);
    }
  };
  watchMenus(panel2, signal, () => clearTimeout(timer), drop3);
  sheets(root, signal, sheet2);
  on(pin2, "click", () => {
    pinned = !pinned;
    store.put(key4, pinned ? "1" : "0");
    to2("rail");
  });
  on(panel2, "pointerenter", hover("open", HOVER_IN));
  on(panel2, "focusin", hover("open", HOVER_IN));
  on(panel2, "pointerleave", hover("rail", HOVER_OUT));
  on(panel2, "focusout", hover("rail", HOVER_OUT));
  on(root, "keydown", (e) => {
    if (e.key === "Escape" && shown9 !== "rail" && !menuOpen()) {
      e.preventDefault();
      to2("rail");
    }
  });
  toggles(root, signal, open2);
  to2(!pinned && root.dataset["side"] === "open" && panel2.matches(":hover") ? "open" : "rail");
  return () => {
    fly2.shut();
    life.abort();
    clearTimeout(timer);
  };
}

// react/src/kinds/sidebar.ts
var shelf = () => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};
var kept3 = {
  get: (k) => shelf()?.getItem(k) ?? null,
  put: (k, v) => {
    if (v === null) shelf()?.removeItem(k);
    else shelf()?.setItem(k, v);
  }
};
var badge2 = (b) => {
  if (!b) return null;
  const [shown9, said9] = sideCount(b);
  const tv = toneVar11(b.tone);
  return h("span", b.tone ? `tag ${b.tone}` : "tag", tv ? { style: { "--tc": tv } } : null, h("span", "", { "aria-hidden": "true" }, shown9), h("span", "b-sr", null, said9));
};
var icon2 = (l) => {
  if (l.image) return h("img", "sdi", { src: l.image, alt: "", "aria-hidden": "true" });
  const line5 = svgIcon(l.icon, "sdi");
  if (line5) return line5;
  const [g, initials] = sideIcon(l);
  return h("i", initials ? "sdi av" : "sdi", { "aria-hidden": "true" }, g);
};
var muted2 = (l, cx) => {
  const m = "muted" in l ? l.muted : null;
  if (!m) return null;
  const tap = m.tap;
  const url2 = urlOf(tap);
  const own5 = { "aria-label": word7(cx.locale.lang, "unavailable", { label: l.label }), "data-action": sends2(tap) || void 0 };
  return url2 ? ["a", { ...own5, href: url2 }] : ["button", { ...own5, type: "button", onClick: tap ? () => cx.tap(tap) : void 0 }];
};
var link = (l, child, cx, cls = "sdk") => {
  const m = muted2(l, cx);
  const kids4 = [child ? null : icon2(l), h("span", "sdl", null, l.label), badge2(l.badge)];
  if (m) return h(m[0], `${cls} muted`, { ...m[1], "aria-current": l.current ? "page" : void 0, title: l.label }, ...kids4);
  return h(
    linkable8(l.href ?? "") ? "a" : "span",
    cls,
    { href: linkable8(l.href ?? "") ? l.href ?? void 0 : void 0, "aria-current": l.current ? "page" : void 0, title: l.label },
    ...kids4
  );
};
function parent(l, id, cx) {
  const kids4 = l.children ?? [];
  const inner = kids4.some((k) => k.current);
  const open2 = l.open === true || inner;
  return [
    h("button", inner ? "sdk in" : "sdk", { key: "b", type: "button", "aria-controls": id, "aria-expanded": String(open2), title: l.label }, icon2(l), h("span", "sdl", null, l.label), badge2(l.badge), h("i", "sdc", { "aria-hidden": "true" }, "\u25B8")),
    h("ul", "sdsub", { key: "u", id, hidden: !open2 || void 0 }, ...kids4.map((k) => h("li", "", null, link(k, true, cx))))
  ];
}
var button3 = (cls, name, ...text5) => h("button", cls, { type: "button", "aria-label": name }, ...text5.map((t) => h("span", "", null, t)));
var groupList = (b, id, cx) => b.groups.flatMap(
  (g, gi) => g.links.length ? [
    h(
      "section",
      "sdgr",
      { "aria-labelledby": g.title ? `${id}-t${gi}` : void 0 },
      g.title ? h("h3", "sdgt", { id: `${id}-t${gi}` }, g.title) : null,
      h("ul", "", null, ...g.links.map((l, li2) => h("li", "", null, ...l.children ? parent(l, `${id}-g${gi}-${li2}`, cx) : [link(l, false, cx)])))
    )
  ] : []
);
function runGo(where, b, cx) {
  if (typeof where === "string") location.assign(where);
  else if (where && typeof where === "object") {
    const k = actionOf5(where);
    if (k !== void 0 && cx.v.acts.has(k)) return;
    const url2 = urlOf(where.tap);
    if (url2) location.assign(url2);
    else if (where.tap) {
      haptic8(where.haptic);
      cx.tap(where.tap);
    } else void cx.act({ action: where.action ?? "", block: b.id, values: where.values, confirm: where.confirm, haptic: where.haptic, form: where.form });
  }
}
function sidebar({ b, hooks: hooks4 }) {
  const cx = useContext33(Cx);
  const lang = cx.locale.lang;
  const ref3 = useRef34(null);
  const [only, setOnly] = useState35();
  const id = `sd-${b.id ?? "side"}`;
  const { tabs, more, here } = sideTabs(b);
  const parents = useRef34(/* @__PURE__ */ new Map());
  const show3 = useRef34((by) => setOnly(by ? parents.current.get(by.title) ?? null : void 0));
  useLayoutEffect14(() => ref3.current ? behave(ref3.current, `sidebar-pin:${b.id ?? "side"}`, kept3, b.pinned === true, show3.current, void 0, lang) : void 0, [b, lang]);
  const open2 = only === void 0 ? null : sideSheet(b, only, [], "More", cx.v.acts);
  useLayoutEffect14(() => {
    if (open2?.here) ref3.current?.querySelector(`dialog [data-id="${CSS.escape(open2.here)}"]`)?.setAttribute("aria-current", "page");
  });
  const go3 = (t) => {
    const at3 = t.values?.["at"];
    runGo(typeof at3 === "number" ? open2?.to[at3] : void 0, b, cx);
  };
  const opener3 = (cls, name, ...inner) => h("button", cls, { type: "button", title: name, "aria-label": name, "aria-haspopup": "dialog", "aria-expanded": "false" }, ...inner);
  parents.current.clear();
  const tab = (l) => {
    const has3 = "children" in l && !!l.children || "menu" in l && !!l.menu?.length;
    if (!has3) return link(l, false, cx);
    const inner = "children" in l && l.children?.some((k) => k.current);
    parents.current.set(l.label, l);
    return opener3(inner ? "sdk sdm in" : "sdk sdm", l.label, icon2(l), h("span", "sdl", null, l.label), badge2(l.badge));
  };
  const groups2 = groupList(b, id, cx);
  const phone2 = b.phone === "drawer";
  const foot3 = b.footer?.length ? h("div", "sdf", null, h("ul", "", null, ...b.footer.map((l, fi) => h("li", "", null, l.menu?.length ? menu(`foot-${fi}`, l.label, l.menu, "sdk", { block: b.id, title: l.label, kids: [icon2(l), h("span", "sdl", null, l.label), badge2(l.badge)] }) : link(l, false, cx))))) : null;
  return h(
    "div",
    "sd",
    { ...hooks4, ref: ref3, "data-phone": b.phone === "tabs" ? void 0 : b.phone ?? void 0 },
    phone2 ? null : h("ul", "sdtb", null, ...tabs.map((l) => h("li", "", null, tab(l))), more ? h("li", "", null, opener3(here ? "sdk sdm in" : "sdk sdm", "More", h("i", "sdi", { "aria-hidden": "true" }, "\u2022\u2022\u2022"), h("span", "sdl", null, "More"))) : null),
    h(
      "div",
      "sdp",
      { id, ...asDrawer(phone2, id) },
      h("div", "sdh", null, b.brand ? link(b.brand, false, cx, "sdk sdb") : null, button3("sdpin", word7(lang, "pinSide"), word7(lang, "pin"), word7(lang, "unpin"))),
      h("div", "sdg", null, ...groups2.length ? groups2 : [h("p", "empty", null, b.empty ?? "No pages yet")]),
      foot3
    ),
    open2 ? createElement33(Cx.Provider, { value: { ...cx, tap: go3 } }, ...kids3([{ type: "sheet", ...open2.sheet }])) : null
  );
}

// react/src/kinds/nav/trail.ts
import { createElement as createElement34, useContext as useContext34, useEffect as useEffect16, useRef as useRef35, useState as useState36 } from "react";
import { crumbStep, crumbTrail } from "./core.js";
function level(i, cls, cx, more = {}) {
  const tap = i.tap;
  const url2 = urlOf(tap);
  const kids4 = [svgIcon(i.icon, "cri"), h("span", "crt", null, i.label)];
  more = { title: i.label, ...more };
  if (!tap) return h("span", cls, more, ...kids4);
  if (url2) return h("a", cls, { ...more, ...out(url2) }, ...kids4);
  return h("button", cls, { type: "button", "data-action": sends2(tap), ...more, onClick: () => cx.tap(tap) }, ...kids4);
}
var current = (i) => h("span", "crc", { "aria-current": "page", title: i.label }, h("span", "crt", null, i.label));
function Menu2({ items, folded: folded2 }) {
  const cx = useContext34(Cx);
  const [open2, setOpen] = useState36(false);
  const d3 = useRef35(null);
  const sum = useRef35(null);
  const shut5 = () => {
    if (d3.current) d3.current.open = false;
    sum.current?.focus();
  };
  useEffect16(() => {
    if (!open2) return;
    const away2 = (e) => e.target instanceof Node && d3.current && !d3.current.contains(e.target) && (d3.current.open = false);
    document.addEventListener("pointerdown", away2);
    return () => document.removeEventListener("pointerdown", away2);
  }, [open2]);
  const keyed3 = (e) => {
    const all = Array.from(d3.current?.querySelectorAll(".cro") ?? []);
    const at3 = all.findIndex((x) => x === document.activeElement);
    const to2 = crumbStep(e.key, at3, all.length);
    if (e.key === "Escape" && open2) shut5();
    else if (to2 >= 0 && open2) all[to2]?.focus();
    else return;
    e.preventDefault();
  };
  const picked3 = (e) => e.target instanceof Element && e.target.closest(".cro") && shut5();
  const list5 = folded2.flatMap((n) => items[n] ? [level(items[n], "cro", cx, { key: n, role: "menuitem" })] : []);
  return h(
    "details",
    "crm",
    { ref: d3, onToggle: () => setOpen(d3.current?.open === true), onKeyDown: keyed3 },
    h("summary", "crk", { ref: sum, "aria-label": `${folded2.length} more levels`, "aria-haspopup": "menu", "aria-expanded": String(open2) }, "\u2026"),
    h("div", "crd", { role: "menu", onClick: picked3 }, ...list5)
  );
}
function trail({ b, hooks: hooks4 }) {
  const cx = useContext34(Cx);
  const items = b.items ?? [];
  const last = items[items.length - 1];
  if (!last) return h("nav", "crb", hooks4);
  const before2 = items.slice(0, -1);
  const trail3 = crumbTrail(b);
  const menu4 = (folded2) => createElement34(Menu2, { items, folded: folded2 });
  const slot2 = (n) => {
    if (n == null) return menu4(trail3.folded);
    const i = before2[n];
    return i ? level(i, "crk", cx) : current(last);
  };
  const shown9 = trail3.shown.map((n, k) => h("li", "", { key: k }, slot2(n)));
  const back2 = [...before2].reverse().find((i) => i.tap != null);
  return h(
    "nav",
    "crb",
    hooks4,
    h("ol", "crl", null, ...shown9),
    h("div", "crp", null, back2 ? level(back2, "crk crx", cx, { "aria-label": `Back to ${back2.label}` }) : null, items.length >= 3 ? menu4(before2.map((_, n) => n)) : null, current(last))
  );
}

// react/src/kinds/nav.ts
var badge3 = (l) => {
  if (!l.badge) return null;
  const [shown9, said9] = sideCount2(l.badge);
  const tv = toneVar12(l.badge.tone);
  return h("span", l.badge.tone ? `tag ${l.badge.tone}` : "tag", tv ? { style: { "--tc": tv } } : null, h("span", "", { "aria-hidden": "true" }, shown9), h("span", "b-sr", null, said9));
};
var link2 = (l, cls = "") => h(
  linkable9(l.href ?? "") ? "a" : "span",
  cls,
  { href: linkable9(l.href ?? "") ? l.href ?? void 0 : void 0, "aria-current": l.current ? "page" : void 0 },
  svgIcon(l.icon) ?? (l.icon ? h("i", "", { "aria-hidden": "true" }, l.icon) : null),
  l.label,
  badge3(l)
);
function nav({ b, hooks: hooks4 }) {
  if (b.variant === "trail") return createElement35(trail, { b, hooks: hooks4 });
  if (b.variant !== "bar") return createElement35(sidebar, { b, hooks: hooks4 });
  const links = [...b.groups.flatMap((g) => g.links), ...b.footer ?? []];
  return h("nav", "nav", hooks4, b.brand ? link2(b.brand, "brand") : null, ...links.map((l) => link2(l)));
}

// react/src/kinds/pages.ts
import { createElement as createElement36, Fragment as Fragment5, useLayoutEffect as useLayoutEffect15, useRef as useRef36 } from "react";
import { linkable as linkable10 } from "./core.js";
var key3 = (label6, name) => h("button", "", { type: "button", "aria-label": name }, h("span", "", null, label6));
function pages({ b, hooks: hooks4 }) {
  const root = useRef36(null);
  const a = typeof document === "undefined" ? null : document.activeElement;
  const had = a && root.current?.contains(a) ? a.getAttribute("aria-label") : null;
  useLayoutEffect15(() => void (root.current && paging(root.current, b, had)), [b]);
  const [title3, n] = [b.title || "Document", b.pages.length];
  const wide2 = Math.max(1, ...b.pages.map((p) => p.width));
  const bar6 = n ? [key3("\u2039", "previous page"), key3("\u203A", "next page"), h("i", "", null), key3("\u2212", "zoom out"), key3("fit", "fit to width"), key3("+", "zoom in")] : [];
  if (b.file && linkable10(b.file)) bar6.push(...n ? [h("i", "", null)] : [], btn("pdf", "", b.file, void 0, { "aria-label": `download ${title3} as PDF` }));
  const sheet2 = (p, i) => h("figure", "dc", { style: { "--pw": p.width / wide2, "--a": `${p.width} / ${p.height}` } }, h("img", "", { loading: "lazy", alt: `Page ${i + 1} of ${n}. ${p.alt}`, width: p.width, height: p.height, src: linkable10(p.src) ? p.src : "" }));
  const body6 = n ? h("div", "dcw", { role: "region", "aria-label": `${title3}, ${n} pages`, tabIndex: 0 }, h("div", "dck", null, ...b.pages.map(sheet2))) : h("div", "dce", null, "No pages yet");
  const head7 = h("div", "dch", null, h("b", "dct", null, title3), h("span", "dcc", null, n ? null : "no pages"), bar6.length ? h("div", "dcb", null, ...bar6) : null);
  return h("section", "dcs", { ...hooks4, ref: root }, createElement36(Fragment5, { key: JSON.stringify(b) }, head7, b.note ? h("p", "dcn", null, b.note) : null, body6));
}

// react/src/kinds/pagination.ts
import { useContext as useContext35, useEffect as useEffect17, useLayoutEffect as useLayoutEffect16, useRef as useRef37, useState as useState37 } from "react";
import { pageAt, pageCount, pageFilled, pageOf, pageRange, pageSize, pageWindow } from "./core.js";
function pagination({ b, hooks: hooks4 }) {
  const cx = useContext35(Cx);
  const start2 = () => ({ page: b.page, size: pageSize(b), sized: b.per_page != null });
  const [at3, setAt] = useState37(start2);
  useEffect17(() => setAt(start2()), [b.page, b.per_page]);
  const nav2 = useRef37(null);
  const had = useRef37(null);
  useLayoutEffect16(() => {
    const label6 = had.current;
    had.current = null;
    if (label6 == null || !nav2.current) return;
    const same6 = Array.from(nav2.current.querySelectorAll("[aria-label]")).filter((x) => !x.matches(":disabled"));
    (same6.find((x) => x.getAttribute("aria-label") === label6) ?? same6.find((x) => x.classList.contains("pnb")))?.focus();
  }, [at3]);
  const set = (to2) => {
    const f = document.activeElement;
    had.current = f instanceof HTMLElement && nav2.current?.contains(f) ? f.getAttribute("aria-label") : null;
    setAt(to2);
    if (b.name) cx.put(b.name, to2.page);
  };
  const send5 = (to2) => {
    if (b.tap) return cx.tap(pageFilled(b.tap, to2.page, to2.size));
    if (b.action) return void cx.act({ action: b.action, block: b.id, values: { ...b.values, page: to2.page, ...to2.sized ? { per_page: to2.size } : {} } });
    set(to2);
  };
  const p = { page: at3.page, pages: b.pages ?? null, total: b.total ?? null, per_page: at3.size };
  const [cur, n] = [pageAt(p), pageCount(p)];
  const go3 = (page) => ({ ...at3, page });
  const link3 = (to2, cls, label6, text5) => {
    const tap = b.tap ? pageFilled(b.tap, to2.page, to2.size) : null;
    const url2 = urlOf(tap);
    if (url2) return h("a", cls, { "aria-label": label6, ...out(url2) }, text5);
    return h("button", cls, { type: "button", "aria-label": label6, "data-action": tap ? sends2(tap) : b.action ?? void 0, onClick: () => send5(to2) }, text5);
  };
  const step6 = (to2, label6, text5) => to2 ? link3(to2, "pnb", label6, text5) : h("button", "pnb", { type: "button", "aria-label": label6, disabled: true }, text5);
  const slots = pageWindow(cur, n).map((k, i) => {
    if (k == null) return h("li", "pnz", { key: `g${i}`, "aria-hidden": "true" }, "\u2026");
    return h("li", "", { key: k }, k === cur ? h("span", "pnp", { "aria-current": "page" }, String(k)) : link3(go3(k), "pnp", `Page ${k}`, String(k)));
  });
  const sizes = b.sizes ?? [];
  const pick2 = sizes.length ? h(
    "label",
    "pns",
    null,
    h("span", "", null, "Per page"),
    h("select", "", { name: "per_page", defaultValue: String(at3.size), onChange: (e) => send5({ page: 1, size: Number(e.target.value), sized: true }) }, ...sizes.map((s) => h("option", "", { key: s, value: String(s) }, String(s))))
  ) : null;
  return h(
    "nav",
    "pnv",
    { ...hooks4, ref: nav2 },
    h("span", "pnr", null, pageRange(p)),
    h("div", "pnl", null, step6(cur > 1 ? go3(cur - 1) : null, "Previous page", "\u2039"), h("ol", "pnn", null, ...slots), h("span", "pno", null, pageOf(p)), step6(cur < n ? go3(cur + 1) : null, "Next page", "\u203A")),
    pick2
  );
}

// react/src/kinds/prose.ts
import { createElement as createElement37, memo, useContext as useContext36 } from "react";
import { linkable as linkable11, proseRhythm } from "./core.js";

// src/cite.ts
var shut4 = /* @__PURE__ */ new WeakMap();
var still3 = () => !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
var fine = () => !!globalThis.matchMedia?.("(pointer: fine)").matches;
var str2 = (v) => {
  if (typeof v === "string") return v;
  return isBlk(v) && typeof v["text"] === "string" ? v["text"] : "";
};
var pop = null;
function shutOver(s, blocks) {
  if (blocks == null) shut4.delete(s);
  else shut4.set(s, blocks);
}
function aim(pill3) {
  const id = pill3.getAttribute("href")?.slice(1) ?? "";
  const n = Number(pill3.textContent);
  const end = `-${n}`;
  return id.endsWith(end) && n > 0 ? { list: id.slice(0, -end.length), n, id } : null;
}
var holder2 = (list5) => Array.from(document.querySelectorAll("section")).find((s) => find({ blocks: shut4.get(s) }, list5) !== void 0);
function citeJump(pill3) {
  const at3 = aim(pill3);
  if (!at3) return;
  const behavior = still3() ? "instant" : "smooth";
  const e = document.getElementById(at3.id);
  if (e) {
    e.scrollIntoView({ block: "nearest", behavior });
    e.setAttribute("data-cited", "");
    setTimeout(() => e.removeAttribute("data-cited"), 1200);
    return;
  }
  const head7 = holder2(at3.list)?.querySelector(".sf");
  head7?.click();
  head7?.scrollIntoView({ block: "nearest", behavior });
}
function source(list5, n, id) {
  const e = document.getElementById(id);
  const text5 = (c) => e?.querySelector(`.${c}`)?.textContent ?? "";
  if (e) return { title: text5("srct").replace(/[↗›]$/, ""), subtitle: text5("srcs"), body: text5("srcb") };
  const s = holder2(list5);
  const row7 = blks(s ? find({ blocks: shut4.get(s) }, list5)?.["rows"] : null).filter((r) => r["type"] === "row")[n - 1];
  return row7 ? { title: str2(row7["title"]), subtitle: str2(row7["subtitle"]), body: str2(row7["body"]) } : null;
}
function citeUnpeek() {
  pop?.remove();
  pop = null;
}
function citePeek(pill3) {
  const at3 = aim(pill3);
  citeUnpeek();
  if (!at3 || !fine() || pill3.closest("[aria-busy=true]")) return;
  const s = source(at3.list, at3.n, at3.id);
  if (!s) return;
  const line5 = (cls, t) => Object.assign(document.createElement("span"), { className: cls, textContent: t });
  const box4 = Object.assign(document.createElement("div"), { className: "pcite-pop" });
  box4.setAttribute("role", "tooltip");
  box4.append(line5("srcn", String(at3.n)), line5("srct", s.title), ...s.subtitle ? [line5("srcs", s.subtitle)] : [], ...s.body ? [line5("srcb", s.body)] : []);
  const r = pill3.getBoundingClientRect();
  box4.style.setProperty("left", `${Math.round(r.left)}px`);
  box4.style.setProperty("top", `${Math.round(r.bottom)}px`);
  (pill3.closest(".b-view") ?? document.body).append(box4);
  pop = box4;
}

// react/src/kinds/prose.ts
function rhythmAttrs(rhythm) {
  const { preset, vars: vars2 } = proseRhythm(rhythm);
  if (!preset && !vars2) return null;
  return { ...preset ? { "data-rhythm": preset } : null, ...vars2 ? { style: vars2 } : null };
}
var MARKS = [["code", "code"], ["i", "italic"], ["b", "bold"], ["s", "strike"]];
var leaf = (s) => s.image != null && linkable11(s.image) ? h("img", "pimg", { src: s.image, alt: s.text, loading: "lazy" }) : s.text;
var linked = {
  onClick: (e) => (e.preventDefault(), citeJump(e.currentTarget)),
  onPointerEnter: (e) => citePeek(e.currentTarget),
  onFocus: (e) => citePeek(e.currentTarget),
  onPointerLeave: citeUnpeek,
  onBlur: citeUnpeek,
  onKeyDown: (e) => e.key === "Escape" && citeUnpeek()
};
var pill = (n, src) => src ? h("a", "pcite", { href: `#${src}-${n}`, role: "doc-noteref", "aria-label": `Source ${n}`, ...linked }, String(n)) : h("span", "pcite", { role: "doc-noteref", "aria-label": `Source ${n}` }, String(n));
var spans = (ss, src) => ss.map((s) => {
  if (s.cite != null) return pill(s.cite, src);
  if (s.check != null) return h("input", "", { type: "checkbox", checked: s.check, disabled: true, readOnly: true });
  if (s.kbd?.length) return kbds(s.kbd, false, s.text || void 0);
  let n = leaf(s);
  for (const [tag2, k] of MARKS) if (s[k]) n = h(tag2, "", null, n);
  return s.link != null && linkable11(s.link) ? h("a", "", { href: s.link }, n) : n;
});
var li = (i, src) => i[0]?.check != null ? h("li", "task", null, h("label", "", null, ...spans(i, src))) : h("li", "", null, ...spans(i, src));
function list4(p, src) {
  const depth = p.depth ? { "data-depth": String(p.depth) } : null;
  const start2 = p.ordered && p.start != null ? { start: p.start } : null;
  return h(p.ordered ? "ol" : "ul", "", { ...start2, ...depth }, ...p.items.map((i) => li(i, src)));
}
var cell2 = (tag2, align, ss, src) => h(tag2, "", align != null && align !== "auto" ? { "data-align": align } : null, ...spans(ss, src));
function table3(p, src) {
  const row7 = (tag2, cells) => h("tr", "", null, ...cells.map((c, i) => cell2(tag2, p.align?.[i], c, src)));
  return h("div", "ptable", null, h("table", "", null, h("thead", "", null, row7("th", p.head)), h("tbody", "", null, ...p.rows.map((r) => row7("td", r)))));
}
function code(p, th3, streaming, block) {
  const numbered = p.first != null || p.line != null || p.mark != null;
  return createElement37(CodeBox, {
    text: p.text,
    lang: p.lang,
    boxClass: "pcode",
    headClass: "pcode-h",
    labelClass: "pcode-l",
    fold: p.fold,
    highlight: p.highlight,
    streaming,
    gutter: numbered ? { first: p.first, line: p.line, mark: p.mark, block } : void 0,
    th: th3
  });
}
function part2(p, th3, streaming, src, block) {
  switch (p.part) {
    case "heading":
      return h(`h${Math.min(6, Math.max(1, p.level))}`, "", null, ...spans(p.spans, src));
    case "para":
      return h("p", "", null, ...spans(p.spans, src));
    case "quote":
      return h("blockquote", "", null, ...spans(p.spans, src));
    case "list":
      return list4(p, src);
    case "table":
      return table3(p, src);
    case "code":
      return code(p, th3, streaming, block);
    case "rule":
      return h("hr", "", null);
  }
}
var PartView = memo(function PartView2({ p, th: th3, streaming, src, block }) {
  return part2(p, th3, streaming, src, block);
});
function prose({ b, hooks: hooks4 }) {
  const th3 = useContext36(Cx).locale.lang === "th";
  const streaming = !!b.streaming;
  const attrs = { ...hooks4, ...rhythmAttrs(b.rhythm), ...streaming ? { "aria-busy": "true" } : null };
  return h("div", "prose", attrs, ...(b.parts ?? []).map((p, i) => createElement37(PartView, { key: i, p, th: th3, streaming, src: b.sources, block: b.id })));
}

// react/src/kinds/row.ts
import { createElement as createElement39, Fragment as Fragment6, useContext as useContext41, useEffect as useEffect20, useRef as useRef41, useState as useState40 } from "react";
import { actionOf as actionOf6, haptic as haptic9, hitRuns as hitRuns2, kbdAriaShortcuts as kbdAriaShortcuts4, toneVar as toneVar15, value as badgeValue } from "./core.js";

// src/held.ts
var HOLD = 400;
var SLOP = 10;
function held5(r, open2) {
  r.dataset["peek"] = "";
  r.setAttribute("aria-haspopup", "dialog");
  let timer = 0;
  let long = false;
  let x0 = 0;
  let y0 = 0;
  const stop3 = () => clearTimeout(timer);
  const settle3 = () => window.setTimeout(() => long = false);
  const on = [
    ["contextmenu", (e) => (e.preventDefault(), stop3(), open2(false))],
    ["keydown", (e) => e instanceof KeyboardEvent && (e.key === "ContextMenu" || e.key === "F10" && e.shiftKey) && (e.preventDefault(), open2(true))],
    [
      "pointerdown",
      (e) => {
        long = false;
        if (!(e instanceof PointerEvent) || e.button !== 0) return;
        [x0, y0] = [e.clientX, e.clientY];
        stop3();
        timer = window.setTimeout(() => {
          long = true;
          window.addEventListener("pointerup", settle3, { capture: true, once: true });
          open2(false);
        }, HOLD);
      }
    ],
    ["pointermove", (e) => e instanceof PointerEvent && Math.hypot(e.clientX - x0, e.clientY - y0) >= SLOP && stop3()],
    ["pointerup", stop3],
    ["pointercancel", stop3],
    ["pointerleave", stop3],
    [
      "click",
      (e) => {
        if (!long) return;
        long = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      },
      true
    ]
  ];
  for (const [t, f, cap] of on) r.addEventListener(t, f, cap);
  return () => {
    stop3();
    for (const [t, f, cap] of on) r.removeEventListener(t, f, cap);
  };
}

// src/fold.ts
function fold3(r) {
  const s = r.querySelector(":scope>.rbs");
  if (!s) return;
  r.classList.remove("fold");
  const all = [...s.children].map((c) => c.getBoundingClientRect());
  const need = all.length ? Math.max(...all.map((b) => b.right)) - Math.min(...all.map((b) => b.left)) : 0;
  r.classList.toggle("fold", need > s.clientWidth + 1);
}

// react/src/peek.ts
import { useContext as useContext37, useEffect as useEffect18, useRef as useRef38 } from "react";
function Peek({ b, from, done }) {
  const cx = useContext37(Cx);
  const d3 = useRef38(null);
  const m = useRef38(null);
  useEffect18(() => {
    d3.current?.showModal();
    d3.current?.querySelector(".pkp,[role=menuitem]")?.focus();
  }, []);
  useEffect18(() => {
    const x = m.current;
    if (!x) return;
    const f = arrows(x);
    x.addEventListener("keydown", f);
    return () => x.removeEventListener("keydown", f);
  }, []);
  const close3 = () => d3.current?.close();
  const go3 = () => {
    close3();
    if (b.tap) from()?.click();
  };
  const title3 = b.title ?? "";
  const fig = b.figure?.avatars?.length ? avatars(b.figure, `${cx.screen}:${String(b.id)}:peek`, cx.locale.lang === "th") : null;
  const head7 = h("div", "pkh", null, fig, h("span", "pkt", null, title3), b.value != null ? h("span", "pkv", null, ticked2(b.value, cx)) : null);
  const keys4 = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go3());
  const card2 = h("div", "pkp as-surface", { tabIndex: 0, role: "button", "aria-label": `Open ${title3}`.trim(), onClick: go3, onKeyDown: keys4 }, head7, h("div", "pkb", null, ...kids3(b.peek)));
  const picked3 = (e) => e.target instanceof Element && e.target.closest("[role=menuitem]") && close3();
  const menu4 = b.menu?.length ? h("div", "mnu pkm as-surface", { ref: m, role: "menu", "aria-label": title3, onClickCapture: picked3 }, ...entries(b.menu, cx, b.id)) : null;
  const stop3 = (e) => e.stopPropagation();
  const own5 = {
    ref: d3,
    "aria-label": title3,
    onClose: () => (done(), from()?.focus()),
    onClick: (e) => (stop3(e), e.target === e.currentTarget && close3()),
    onKeyDown: (e) => (stop3(e), e.key === "Escape" && (e.preventDefault(), close3())),
    onContextMenu: stop3
  };
  return h("dialog", "pk", own5, b.peek?.length ? card2 : null, menu4);
}

// react/src/kinds/steps.ts
import { createElement as createElement38, useContext as useContext40 } from "react";
import { toneVar as toneVar14 } from "./core.js";

// react/src/kinds/steps/play.ts
import { useContext as useContext38, useEffect as useEffect19, useRef as useRef39, useState as useState38 } from "react";
import { storyAt as storyAt2, storyHeld, storyHidden as storyHidden2, storyLine, storyLit, storyMoods, storyNext } from "./core.js";

// src/motion.ts
var once = (e, cls) => {
  const end = (ev2) => {
    if (ev2.target !== e) return;
    e.classList.remove(cls);
    e.removeEventListener("animationend", end);
    e.removeEventListener("animationcancel", end);
  };
  e.addEventListener("animationend", end);
  e.addEventListener("animationcancel", end);
  e.classList.add(cls);
};

// react/src/kinds/steps/play.ts
var OWN = "button, a, input, select, textarea, [tabindex]";
function useLook(b, at3, box4) {
  const was = useRef39(at3);
  useEffect19(() => {
    const [prev, s] = [was.current, box4.current];
    was.current = at3;
    if (!s) return;
    const byId = (id) => [...(s.closest("[data-block=screen]") ?? s).querySelectorAll("[data-block][data-id]")].find((e) => e.dataset["id"] === id);
    for (const [id, mood] of storyMoods(b, at3)) {
      const e = byId(id);
      if (mood === null) e?.removeAttribute("data-mood");
      else e?.setAttribute("data-mood", mood);
    }
    if (prev[0] === at3[0] && prev[1] === at3[1] || calm(s)) return;
    const now2 = storyHidden2(b, at3);
    const rising = [...storyHidden2(b, prev)].filter((id) => !now2.has(id)).flatMap((id) => byId(id) ?? []);
    for (const e of rising) if (!rising.some((p) => p !== e && p.contains(e))) once(e, "sty-in");
  }, [at3[0], at3[1]]);
}
function useAutoplay(b, at3, go3, box4, run3) {
  const [playing, setPlaying] = useState38(false);
  const [seen3, setSeen] = useState38(false);
  useEffect19(() => {
    if (!playing || !seen3) return;
    const t = setTimeout(() => {
      const next = storyNext(b, at3);
      if (next) go3(next);
      else setPlaying(false);
    }, b.stories[at3[0]]?.steps[at3[1] - 1]?.hold ?? 2e3);
    return () => clearTimeout(t);
  }, [playing, seen3, at3[0], at3[1]]);
  useEffect19(() => {
    const s = box4.current;
    if (!s || typeof IntersectionObserver === "undefined") return;
    const o = new IntersectionObserver(
      ([e]) => {
        const on = onScreen(e);
        setSeen(on);
        if (!on || run3.current.started || run3.current.stopped || calm(s)) return;
        run3.current.started = true;
        go3([0, 1]);
        setPlaying(true);
      },
      { threshold: SEEN }
    );
    o.observe(s);
    return () => o.disconnect();
  }, []);
  return [playing, setPlaying];
}
function captions(b, at3, go3) {
  const lit3 = storyLit(b, at3[1]);
  const caps = (b.captions ?? []).map(
    (c, i) => h(
      "li",
      "",
      { key: i },
      h("button", "pick oc-card", { type: "button", "aria-current": i === lit3 ? "step" : void 0, onClick: () => go3([at3[0], c.step]) }, h("span", "oc-l", null, c.title), c.subtitle ? h("small", "oc-s", null, c.subtitle) : null)
    )
  );
  return caps.length ? h("ol", "oc sty-k", { "aria-label": "Captions" }, ...caps) : null;
}
function stepsPlay({ b: steps3, hooks: hooks4 }) {
  const b = { ...steps3, stories: steps3.stories ?? [] };
  const cx = useContext38(Cx);
  const at3 = storyAt2(b, b.id ? cx.state[b.id] : null);
  const box4 = useRef39(null);
  const group3 = useRef39(null);
  const pause = useRef39(null);
  const chips4 = useRef39([]);
  const run3 = useRef39({ started: false, stopped: false });
  const [polite, setPolite] = useState38(false);
  const go3 = (next) => void (b.id && cx.put(b.id, storyHeld(b, next)));
  useEffect19(() => group3.current ? scrollFade(group3.current, "x") : void 0, []);
  useLook(b, at3, box4);
  const [playing, setPlaying] = useAutoplay(b, at3, go3, box4, run3);
  const user = (e) => {
    if (e.target instanceof Node && pause.current?.contains(e.target)) return;
    run3.current.stopped = true;
    setPlaying(false);
    setPolite(true);
  };
  const toggle3 = () => {
    if (!playing && !run3.current.started) {
      run3.current.started = true;
      go3([0, 1]);
    }
    setPolite(playing);
    setPlaying(!playing);
  };
  const keys4 = (e) => {
    const n = b.stories.length;
    const to2 = { ArrowRight: at3[0] + 1, ArrowDown: at3[0] + 1, ArrowLeft: at3[0] - 1 + n, ArrowUp: at3[0] - 1 + n, Home: 0, End: n - 1 };
    const k = to2[e.key];
    if (k === void 0) return;
    e.preventDefault();
    go3([k % n, 1]);
    chips4.current[k % n]?.focus();
  };
  const step6 = (e) => {
    if (e.target instanceof Element && e.target.closest(OWN)) return;
    const len = b.stories[at3[0]]?.steps.length ?? 0;
    go3([at3[0], at3[1] < len ? at3[1] + 1 : 1]);
  };
  const chip3 = (label6, i) => {
    const on = i === at3[0];
    const ref3 = (e) => void (chips4.current[i] = e);
    return h("button", on ? "on as-tint" : "", { key: i, ref: ref3, type: "button", role: "radio", "aria-checked": on, tabIndex: on ? 0 : -1, onClick: () => go3([i, 1]) }, h("span", "as-chip-label", null, label6));
  };
  const head7 = h(
    "div",
    "sty-h",
    null,
    h("div", "chips across sty-c", { ref: group3, role: "radiogroup", "aria-label": "Story", onKeyDown: keys4 }, ...b.stories.map((x, i) => chip3(x.label, i))),
    h("button", "sty-p", { ref: pause, type: "button", "aria-label": playing ? "Pause demo" : "Play demo", onClick: toggle3 }, h("span", "as-button-label", null, playing ? "Pause" : "Play"))
  );
  return h("section", "sty", { ...hooks4, role: "region", ref: box4, onPointerDown: user, onKeyDown: user, onFocus: user }, b.title ? h("div", "sh as-section-label", null, b.title) : null, head7, h("p", "m sty-l", { "aria-live": playing || !polite ? "off" : "polite" }, storyLine(b, at3)), h("div", "sty-s", { onClick: step6 }, ...kids3(b.blocks ?? [])), captions(b, at3, go3));
}

// react/src/kinds/steps/ticks.ts
import { useContext as useContext39, useLayoutEffect as useLayoutEffect17, useRef as useRef40, useState as useState39 } from "react";
import { toneVar as toneVar13, ticksEmpty, ticksKey, ticksName, ticksReading, ticksShown, ticksTappable } from "./core.js";
var marks2 = (i) => {
  const tv = toneVar13(i.tone);
  return { "data-tone": i.tone ?? void 0, style: tv ? { "--tc": tv } : void 0, "aria-current": i.current === true ? "step" : void 0 };
};
function segment(i, n, cx) {
  const tap = i.tap;
  if (!tap) return h("li", "", { key: n }, h("span", "tqi", marks2(i)));
  const url2 = urlOf(tap);
  const own5 = { ...marks2(i), title: ticksReading(i), "aria-label": ticksReading(i) };
  const x = url2 ? h("a", "tqi", { ...own5, ...out(url2) }) : h("button", "tqi", { type: "button", ...own5, "data-action": sends2(tap), onClick: () => cx.tap(tap) });
  return h("li", "", { key: n }, x);
}
function useTip(box4, strip, tip, at3, hint3) {
  useLayoutEffect17(() => {
    const t = tip.current;
    const seg = strip.current?.children[at3];
    const o = box4.current;
    if (!t || !seg || !o) return;
    const r = o.getBoundingClientRect();
    const s = seg.getBoundingClientRect();
    t.style.left = `${Math.max(0, Math.min(o.clientWidth - t.offsetWidth, s.left - r.left - o.clientLeft + s.width / 2 - t.offsetWidth / 2))}px`;
    t.style.top = `${s.top - r.top - o.clientTop - t.offsetHeight}px`;
  }, [at3, hint3]);
}
function scrubbed(strip, at3, n, first3, go3) {
  const near = (x) => {
    const all = Array.from(strip.current?.children ?? []);
    const k = all.findIndex((s) => s.getBoundingClientRect().right >= x);
    return k < 0 ? all.length - 1 : k;
  };
  const focused = () => document.activeElement === strip.current;
  return {
    ref: strip,
    tabIndex: 0,
    onKeyDown: (e) => {
      const to2 = ticksKey(e.key, at3, n);
      if (to2 == null) return;
      e.preventDefault();
      go3(to2, true);
    },
    onFocus: () => go3(at3, true),
    onBlur: () => go3(at3, false),
    onPointerDown: (e) => go3(near(e.clientX), true),
    onPointerMove: (e) => go3(near(e.clientX), true),
    onPointerLeave: () => go3(focused() ? at3 : first3, focused()),
    onPointerUp: (e) => e.pointerType !== "mouse" && go3(first3, false)
  };
}
function ticks3({ b, hooks: hooks4 }) {
  const cx = useContext39(Cx);
  const first3 = ticksShown(b);
  const [at3, setAt] = useState39(first3);
  const [hint3, setHint] = useState39(false);
  const box4 = useRef40(null);
  const strip = useRef40(null);
  const tip = useRef40(null);
  useTip(box4, strip, tip, at3, hint3);
  const compact = b.compact === true;
  const head7 = b.title || b.summary ? h("div", "tqh", null, b.title ? h("span", "tqt", null, b.title) : null, b.summary ? h("span", "tqs", null, b.summary) : null) : null;
  const items = b.items ?? [];
  const cls = compact ? "tqk cmp" : "tqk as-surface";
  if (!items.length) return h("div", cls, hooks4, head7, compact ? null : h("p", "empty", null, ticksEmpty(b)));
  const shown9 = items[Math.min(at3, items.length - 1)];
  const reading = shown9 ? ticksReading(shown9) : "";
  const said9 = `${ticksName(b)}: ${items.length} segments`;
  const dense = items.length > 12 ? " dense" : "";
  const foot3 = b.from || b.to ? h("div", "tqf", null, h("span", "", null, b.from ?? ""), h("span", "", null, b.to ?? "")) : null;
  if (ticksTappable(b)) return h("div", cls, hooks4, head7, h("ol", `tqb tap${dense}`, { "aria-label": said9 }, ...items.map((i, n) => segment(i, n, cx))), foot3);
  const own5 = { ...scrubbed(strip, at3, items.length, first3, (n, on) => (setAt(n), setHint(on))), "aria-label": `${said9}, ${reading}` };
  const segs = items.map((i, n) => h("li", n === at3 && hint3 ? "tqi on" : "tqi", { key: n, ...marks2(i) }));
  const tipped = hint3 ? h("small", "tqq", { ref: tip, "aria-hidden": "true" }, reading) : null;
  return h("div", cls, { ...hooks4, ref: box4 }, head7, h("ol", `tqb${dense}`, own5, ...segs), compact ? null : h("p", "tqr", { "aria-live": "polite" }, reading), foot3, tipped);
}

// react/src/kinds/steps.ts
var WORD = { done: "done", now: "current", todo: "to do" };
function stage(s, i, n, at3, cx) {
  const state3 = ["done", "now", "todo"][Math.sign(i - at3) + 1] ?? "todo";
  const tap = state3 === "done" ? s.tap ?? null : null;
  const url2 = urlOf(tap);
  const own5 = { "aria-label": `${s.label}, step ${i + 1} of ${n}, ${WORD[state3]}`, title: s.label };
  const mark5 = h("span", "spr", { "aria-hidden": "true" }, i < at3 ? h("i", "spm as-mark as-tint", { "data-mark": "done" }, "\u2713") : h("i", "spm", null, String(i + 1)), h("span", "spk", null));
  const sub = s.sub || (i === at3 ? `step ${i + 1} of ${n}` : "");
  const kids4 = [mark5, h("span", "spn", null, s.label), sub ? h("span", "sps", null, sub) : null];
  const pressed5 = tap && !url2 ? { "data-action": sends2(tap), ...press(() => cx.tap(tap)) } : null;
  const cls = tap ? "spc tap" : "spc";
  const x = url2 ? h("a", cls, { ...own5, ...out(url2) }, ...kids4) : h("div", cls, { ...own5, ...pressed5 }, ...kids4);
  return h("li", `spi ${state3}`, { "aria-current": i === at3 ? "step" : void 0 }, x);
}
function dots2(list5, at3) {
  const n = list5.length;
  const cur = list5[at3];
  const dot2 = (s, i) => {
    const state3 = ["done", "now", "todo"][Math.sign(i - at3) + 1] ?? "todo";
    return h("li", state3, { "aria-label": `Step ${i + 1} of ${n}: ${s.label}, ${WORD[state3]}`, "aria-current": i === at3 ? "step" : void 0 });
  };
  return h("ol", "spo", { "aria-label": cur ? `Step ${at3 + 1} of ${n}: ${cur.label}` : `All ${n} steps done` }, ...list5.map(dot2));
}
var percent = (r) => Math.max(0, Math.min(100, Math.round(r.value)));
function meter(tag2, base, r, more, ...kids4) {
  const v = percent(r);
  const aria2 = { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(v), "aria-label": r.label, "aria-valuetext": r.sub ? `${v}%, ${r.sub}` : void 0 };
  return h(tag2, `${base}${r.tone ? ` ${r.tone}` : ""}${v === 0 ? " zero" : ""}`, { ...aria2, ...more }, ...kids4);
}
function bar3(r) {
  const v = percent(r);
  const tv = toneVar14(r.tone);
  const more = tv ? { style: v !== 0 ? { "--tk": tv, "--tx": tv } : { "--tx": tv } } : null;
  const t = h("span", "pgt", null, h("b", "", { style: { "--v": v } }));
  return meter("div", "pgr", r, more, h("span", "pgn", null, r.label), h("span", "pgv", null, `${v}%`), t, r.sub ? h("span", "pgs", null, r.sub) : null);
}
function steps2({ b, hooks: hooks4 }) {
  const cx = useContext40(Cx);
  if (b.style === "ticks") return createElement38(ticks3, { b, hooks: hooks4 });
  if (b.style === "play") return createElement38(stepsPlay, { b, hooks: hooks4 });
  const list5 = b.steps ?? [];
  const bars2 = b.bars ?? [];
  const n = list5.length;
  const end = b.done ? n : -1;
  const at3 = b.current != null ? list5.findIndex((s) => s.id === b.current) : end;
  if (n ? at3 < 0 : !bars2.length) return createElement38(Fallen, { b });
  const title3 = b.title ? h("div", "sh as-section-label", null, b.title) : null;
  if (!n) return h("div", "pg", hooks4, title3, h("div", bars2.length > 1 ? "pgl rows" : "pgl", null, ...bars2.map(bar3)));
  if (b.style === "dots") return h("div", "spd", hooks4, title3, dots2(list5, at3));
  const cur = list5[at3];
  const tail2 = cur?.sub ? ` \xB7 ${cur.sub}` : "";
  const x = cur ? [h("b", "", null, cur.label), h("span", "m", null, `step ${at3 + 1} of ${n}${tail2}`)] : [h("b", "", null, "All done"), h("span", "m", null, `${n} of ${n}`)];
  return h("div", "sp", hooks4, title3, h("ol", "spl", null, ...list5.map((s, i) => stage(s, i, n, at3, cx))), h("div", "spx", { "aria-hidden": "true" }, ...x));
}

// react/src/kinds/row.ts
function marked3(l, cx) {
  return typeof l.text === "string" && l.hits?.length ? hitRuns2(l.text, l.hits).map((r) => r.hit ? h("b", "", null, r.text) : r.text) : [ticked2(l.text, cx)];
}
function round3(d3, now2, cx) {
  const tap = now2 ? null : d3.tap ?? null;
  const url2 = urlOf(tap);
  const parts2 = [h("span", "rdn", null, d3.name), h("span", "rdu", null, d3.summary ?? ""), d3.since ? h("span", "rdt", null, ticked2({ since: d3.since }, cx)) : null, tap ? h("span", "rc", null, "\u203A") : null];
  const pressed5 = tap && { "data-action": sends2(tap), ...press(() => cx.tap(tap)) };
  const l = url2 ? h("a", "rdl tap", out(url2), ...parts2) : h("div", tap ? "rdl tap" : "rdl", pressed5 || null, ...parts2);
  const links = d3.links ?? [];
  const lines4 = d3.lane?.lines ?? [];
  const line5 = (t, i) => d3.state === "working" && i === lines4.length - 1 ? h("div", "live", null, `\u258D ${t}`) : h("div", "", null, t);
  const lane2 = d3.lane ? [h("div", "rdh", null, [d3.lane.name, d3.lane.harness, d3.lane.model, d3.lane.host].filter(Boolean).join(" \xB7 ")), h("div", "rdo", null, ...lines4.map(line5))] : [];
  const link3 = links.map((k) => btn(k.label, "", urlOf(k.tap), sends2(k.tap), { onClick: urlOf(k.tap) ? void 0 : () => cx.tap(k.tap) }));
  const body6 = now2 && (d3.lane || d3.blocks?.length || links.length) ? h("div", "rdb", null, ...lane2, ...kids3(d3.blocks), links.length ? h("div", "rdk", null, ...link3) : null) : null;
  return h("li", `rd ${d3.state}${now2 ? " now" : ""}`, null, h("i", "rdm", { "aria-label": d3.state }), h("div", "rdx", null, l, body6));
}
var word8 = /^[\w-]+$/;
var go = (x, block, cx) => () => x.tap ? (haptic9(x.haptic), cx.tap(x.tap)) : void cx.act({ action: x.action ?? "", block, values: x.values ?? {}, confirm: x.confirm, haptic: x.haptic, form: x.form });
function pressable(a, i, block, cx, more = "") {
  const url2 = urlOf(a.tap);
  const bad = [a.tone === "bad" ? "bad" : "", more].filter(Boolean).join(" ");
  if (!a.icon) return createElement39(Fragment6, { key: i }, act(a, bad, cx, url2, url2 ? void 0 : go(a, block, cx)));
  const k = actionOf6(a);
  const face7 = svgIcon(a.icon) ?? h("span", "as-button-label", null, word8.test(a.icon) ? a.label : a.icon);
  const own5 = {
    key: i,
    "aria-label": a.label,
    "aria-pressed": a.pressed != null ? String(a.pressed) : void 0,
    "aria-keyshortcuts": a.kbd?.length ? kbdAriaShortcuts4(a.kbd) : void 0,
    title: a.label,
    "data-action": sends2(a.tap, a.action),
    "data-act": k || void 0
  };
  const cls = `ia ${bad}`.trim();
  if (url2) return h("a", `btn ${cls}`, { ...own5, ...out(url2) }, face7);
  return h("button", cls, { ...own5, type: "button", disabled: k !== void 0 && cx.v.acts.has(k) || void 0, onClick: go(a, block, cx) }, face7);
}
function buttons(b, cx) {
  if (!b.buttons?.length) return null;
  const joined = Boolean(b.buttons_joined) && b.buttons.length >= 2;
  return h(
    "span",
    joined ? "rbs b-row__buttons b-btng" : "rbs b-row__buttons",
    { ...joined ? { role: "group", "aria-label": b.title || "Actions" } : null, onClick: (e) => e.stopPropagation() },
    ...b.buttons.map((a, i) => pressable(a, i, b.id, cx))
  );
}
function trail2(b, cx) {
  const on = { block: b.id, said: `More ${b.title ?? ""}`.trim() };
  const own5 = b.menu ?? [];
  const all = b.buttons ?? [];
  const more = menu("menu", "\u22EF", own5, all.length ? "rbm" : "", on);
  const folded2 = all.length ? menu("fold", "\u22EF", [...all, ...own5], "rbf", on) : null;
  const a = b.button;
  if (!a && !more && !folded2) return null;
  const url2 = a ? urlOf(a.tap) : void 0;
  return h("span", "rb b-row__trail", { onClick: (e) => e.stopPropagation() }, a ? act(a, a.tone === "bad" ? "bad" : "", cx, url2, url2 ? void 0 : go(a, b.id, cx)) : null, more, folded2);
}
var dot = (b, cx) => b.unread ? h("i", "rud b-row__unread", { role: "img", "aria-label": words["dot"]?.[cx.locale.lang === "th" ? 1 : 0] ?? "" }) : null;
function useFold(me, on) {
  useEffect20(() => {
    const r = me.current;
    if (!on || !r || typeof ResizeObserver !== "function") return;
    const o = new ResizeObserver(() => fold3(r));
    o.observe(r);
    return () => o.disconnect();
  }, [me, on]);
}
function tick2(b, cx) {
  const t = b.tick;
  if (!t) return null;
  const live3 = t.action != null && !t.disabled;
  const change = (e) => void cx.act({ action: t.action ?? "", block: b.id, values: { ...t.values, checked: e.target.checked } });
  const box4 = h("input", "", { type: "checkbox", checked: !!t.checked, disabled: !live3 || void 0, "aria-label": b.title ?? "", "data-action": live3 ? t.action ?? void 0 : void 0, onChange: live3 ? change : void 0, readOnly: !live3 || void 0 });
  return h("label", "rtk b-row__tick", { onClick: (e) => e.stopPropagation() }, box4);
}
var rail = (b) => b.rail ? h("span", "rrl b-row__rail", null, h("span", "rrn", null, b.rail.label), b.rail.sub ? h("span", "rrs", null, b.rail.sub) : null) : null;
function row4({ b, hooks: hooks4 }) {
  const cx = useContext41(Cx);
  const tile = useContext41(Tiles).includes(b) ? " as-surface" : "";
  const [flip2, setFlip] = useState40(false);
  const x0 = useRef41(0);
  const across2 = useContext41(Across);
  const me = useRef41(null);
  const [peeking, setPeeking] = useState40(false);
  const peeks = !b.rounds?.length && !b.cells?.length && (!!b.peek?.length || across2 && !!b.menu?.length);
  useEffect20(() => peeks && me.current ? held5(me.current, () => setPeeking(true)) : void 0, [peeks]);
  useFold(me, !!b.buttons?.length);
  const lifted = peeking ? createElement39(Peek, { key: "peek", b, from: () => me.current, done: () => setPeeking(false) }) : null;
  const toggle3 = () => setFlip((f) => !f);
  const cls = `row${b.style === "link" ? " link" : ""}${b.sticky ? " sticky" : ""}${b.indent ? " in" + Math.min(b.indent, 3) : ""}${b.muted ? " muted" : ""}`;
  const rounds = b.rounds ?? [];
  const last = rounds[rounds.length - 1];
  const open2 = last !== void 0 && last.state === "needs" !== flip2;
  const sub = b.subtitle == null || open2 ? null : typeof b.subtitle === "string" ? { text: b.subtitle } : b.subtitle;
  const stv = toneVar15(sub?.tone);
  const badge4 = b.badge ? [" ", badge("b-row__badge", b.badge, cx)] : [];
  const changed = word5(cx, "changed");
  const changedDot = b.changed ? h("span", "b-changed", { role: "img", "aria-label": changed, title: changed }) : null;
  const barStyle = b.bar ? (() => {
    const v = percent(b.bar);
    const btv = v !== 0 ? toneVar15(b.bar.tone) : void 0;
    return { "--v": v, ...btv ? { "--tk": btv } : void 0 };
  })() : void 0;
  const main = h("span", "rm", null, b.key == null ? null : h("span", "rk b-row__key", null, b.key), h("span", "rt b-row__title as-title-label", null, b.title ?? "", changedDot), ...badge4, sub ? h("span", `rs b-row__subtitle ${sub.tone ?? ""}${stv ? " toned" : ""}${sub.hits?.length ? " hit" : ""}`, stv ? { style: { "--tc": stv } } : null, ...marked3(sub, cx)) : null, ...open2 ? [] : (b.meta ?? []).map((m) => typeof m === "string" ? { text: m } : m).map((m, i) => {
    const mtv = toneVar15(m.tone);
    return h("span", `rs b-row__meta ${m.tone ?? ""}${mtv ? " toned" : ""}`, { key: `m${i}`, style: mtv ? { "--tc": mtv } : void 0 }, ticked2(m.text, cx));
  }), chips("span", "rcp b-row__badges", "b-row__chip", b.badges, cx), b.bar ? meter("span", "rpg", b.bar, { style: barStyle }, h("b", "", null)) : null);
  const parts2 = [rail(b), tick2(b, cx), b.figure?.avatars?.length ? avatars(b.figure, `${cx.screen}:${String(b.id)}`, cx.locale.lang === "th", " b-row__figure") : b.figure ? figure(b.figure, "b-row__figure") : null, main, b.value != null ? h("span", "rv b-row__value", null, ticked2(b.value, cx)) : null, buttons(b, cx), trail2(b, cx), dot(b, cx)];
  const told = across2 && b.id ? unread(b, cx.locale.lang === "th") : "";
  const id = { "data-id": b.id ?? "", "aria-current": b.current ? "page" : void 0, "aria-description": told || void 0, "data-dot": told && [...badgeValue(b.badge?.text ?? "")].length < 2 ? "" : void 0 };
  if (b.cells?.length) {
    return h("div", `${cls} paired${tile}`, { ...hooks4, ...id }, rail(b), h("div", "rcs b-row__cells", null, ...kids3(b.cells)));
  }
  if (last) {
    const r = h("div", `${cls} tap`, { ...id, ref: me, "aria-expanded": String(open2), ...press(toggle3) }, ...parts2, h("span", "rc", null, "\u203A"));
    return h("div", `rr${open2 ? " open" : ""}`, hooks4, r, open2 ? h("ol", "rds", null, ...rounds.map((d3) => round3(d3, d3 === last, cx))) : null);
  }
  const tap = b.muted ? b.muted.tap : b.tap;
  const url2 = urlOf(tap);
  const swipe = b.swipe ?? [];
  const tapped = !url2 && (tap != null || swipe.length > 0);
  const own5 = { ...id, ref: me, ...tapped ? { "data-action": sends2(tap), ...press(() => tap ? cx.tap(tap) : toggle3()) } : null };
  const rc = url2 || tapped ? `${cls} tap` : cls;
  if (!swipe.length) return url2 ? h("a", `${rc}${tile}`, { ...hooks4, ...own5, ...out(url2) }, ...parts2, lifted) : h("div", `${rc}${tile}`, { ...hooks4, ...own5 }, ...parts2, lifted);
  const touch = { onTouchStart: (e) => x0.current = e.touches[0]?.clientX ?? x0.current, onTouchEnd: (e) => x0.current - (e.changedTouches[0]?.clientX ?? x0.current) > 40 && !flip2 && toggle3() };
  const go3 = (s) => () => void cx.act({ action: s.action ?? "", block: b.id, values: s.values ?? {}, confirm: s.confirm, haptic: s.haptic });
  const bar6 = h("div", "ra b-row__actions", { hidden: !flip2 }, ...swipe.map((s) => act(s, s.tone === "bad" ? "bad" : "", cx, void 0, go3(s))));
  return h("div", `rw${tile}`, hooks4, h("div", rc, { ...own5, ...touch }, ...parts2, lifted), bar6);
}

// react/src/kinds/run.ts
import { useContext as useContext42 } from "react";
function run({ b, hooks: hooks4 }) {
  const cx = useContext42(Cx);
  const go3 = (choice2) => () => void cx.act({ action: b.action, block: b.id, values: { choice: choice2, sha: b.sha } });
  const meta2 = [b.dir, b.touches, b.sha && `sha ${b.sha}`].filter(Boolean).join(" \xB7 ");
  const bar6 = h("div", "bar", null, ...["approve", "deny"].map((c) => btn(c, c === "deny" ? "bad" : "primary", void 0, b.action, { key: c, onClick: go3(c) })));
  return h("div", "run as-surface", hooks4, ...settled(b.settled, [h("pre", "cmd", null, b.command), h("p", "m", null, meta2), bar6]));
}

// react/src/kinds/scene.ts
import { useContext as useContext43 } from "react";
function lane(l, cx) {
  const url2 = urlOf(l.tap);
  const tap = l.tap;
  const own5 = { "data-id": l.id, "aria-label": `${l.title}, ${l.state}` };
  const go3 = tap && !url2 ? { ...press(() => cx.tap(tap)), "data-action": sends2(tap) } : null;
  const meta2 = [l.stage, l.tool, l.since ? { since: l.since } : null].filter((v) => v != null && v !== "").map((m) => ticked2(m, cx));
  const x = meta2.length ? h("span", "lnx", null, ...meta2.flatMap((m, i) => i ? [" \xB7 ", m] : [m])) : null;
  const body6 = h("span", "lnb", null, h("span", "lnh", null, h("span", "lnt", null, l.title), h("span", "lns", null, l.state)), x);
  return h(url2 ? "a" : "div", `ln ${l.state}${tap ? " tap" : ""}`, { ...own5, ...go3, ...url2 ? out(url2) : null }, h("i", "lnm", null), body6);
}
function scene({ b, hooks: hooks4 }) {
  const cx = useContext43(Cx);
  const lanes3 = b.lanes ?? [];
  return h("div", "scn", hooks4, b.label ? h("div", "sh as-section-label", null, b.label) : null, lanes3.length ? h("ul", "scl", null, ...lanes3.map((l) => h("li", "", { key: l.id }, lane(l, cx)))) : null);
}

// react/src/kinds/screen.ts
import { cloneElement, useContext as useContext44, useEffect as useEffect22, useLayoutEffect as useLayoutEffect18, useMemo as useMemo4, useRef as useRef42, useState as useState42 } from "react";
import { apple as apple2, columns, faceName as faceName3, haptic as haptic11, initial as initial4, linkable as linkable12, navDrawer, phoneTabs, pressed as pressed2, screenFollows, sideColumn, toneVar as toneVar16, typing as typing5 } from "./core.js";

// react/src/chrome.ts
import { createElement as createElement40, Fragment as Fragment7, useEffect as useEffect21, useState as useState41 } from "react";
import { actionOf as actionOf7, haptic as haptic10, kbdAriaShortcuts as kbdAriaShortcuts5 } from "./core.js";
function pressed(a, cls, cx, round4 = false, inner, name) {
  const k = actionOf7(a);
  const url2 = urlOf(a.tap);
  const go3 = () => a.tap ? (haptic10(a.haptic), cx.tap(a.tap)) : void cx.act({ action: a.action ?? "", values: a.values, confirm: a.confirm, haptic: a.haptic, form: a.form });
  const svg2 = svgIcon(a.icon);
  const keys4 = !inner && !(svg2 && round4) && a.kbd?.length ? kbds(a.kbd, true) : null;
  const kids4 = inner ?? (svg2 && round4 ? [svg2] : [svg2, h("span", "", null, a.label), keys4]);
  const attrs = {
    "data-action": sends2(a.tap, a.action),
    "data-act": k || void 0,
    "aria-label": name ?? (svg2 && round4 ? a.label : void 0),
    "aria-pressed": a.pressed != null ? String(a.pressed) : void 0,
    "aria-keyshortcuts": a.kbd?.length ? kbdAriaShortcuts5(a.kbd) : void 0
  };
  if (url2) return h("a", `btn ${cls}`, { ...attrs, ...out(url2) }, ...kids4);
  return h("button", cls, { ...attrs, type: "button", onClick: go3, disabled: k !== void 0 && cx.v.acts.has(k) || void 0 }, ...kids4);
}
var corner = (a, cx) => h("div", "scr-corner", null, pressed(a, "scr-rnd", cx, true));
var find3 = (s, cx) => h("div", "scr-find", null, field({ ...s, type: "search" }, `draft:${cx.screen}:find:`, cx, { sent: {}, wait: () => {
}, form: `${cx.screen}:find`, solo: true }));
function footer2(f, cx) {
  const title3 = f.title || "";
  const sub = f.subtitle || "";
  const acts3 = f.actions ?? [];
  const one = (a, primary, key4) => {
    const cls = [primary && "primary", a.tone === "bad" && "bad"].filter(Boolean).join(" ");
    if (a.menu) return createElement40(Fragment7, { key: key4 }, menu(a.label, a.label, a.menu, cls, { kbd: a.kbd, pressed: a.pressed, icon: a.icon }));
    const svg2 = svgIcon(a.icon);
    const keys4 = a.kbd?.length ? kbds(a.kbd, true) : null;
    const inner = [svg2, h("span", "as-button-label", null, a.label), keys4];
    const k = actionOf7(a);
    const url2 = urlOf(a.tap);
    const go3 = () => a.tap ? (haptic10(a.haptic), cx.tap(a.tap)) : void cx.act({ action: a.action ?? "", values: a.values, confirm: a.confirm, haptic: a.haptic, form: a.form });
    const attrs = {
      key: key4,
      "data-action": sends2(a.tap, a.action),
      "data-act": k || void 0,
      "aria-pressed": a.pressed != null ? String(a.pressed) : void 0,
      "aria-keyshortcuts": a.kbd?.length ? kbdAriaShortcuts5(a.kbd) : void 0
    };
    if (url2) return h("a", `btn ${cls}`.trim(), { ...attrs, ...out(url2) }, ...inner);
    return h("button", cls, { ...attrs, type: "button", onClick: go3, disabled: k !== void 0 && cx.v.acts.has(k) || void 0 }, ...inner);
  };
  const summary = title3 || sub ? h("div", "scr-fs", null, title3 ? h("span", "scr-ft", null, title3) : null, sub ? h("span", "scr-fu", null, sub) : null) : null;
  const buttons2 = [...acts3.map((a, i) => one(a, false, `a-${i}`)), ...f.primary ? [one(f.primary, true, "p")] : []];
  const bar6 = buttons2.length ? h("div", "scr-fa", null, ...buttons2) : null;
  return h("div", "scr-foot", { role: "region", "aria-label": title3 || "Actions" }, summary, bar6);
}
function pill2(p, side2) {
  return createElement40(Pill2, { p, side: side2 });
}
function Pill2({ p, side: side2 }) {
  const [open2, setOpen] = useState41(p.open === true);
  useEffect21(() => setOpen(p.open === true), [p.open]);
  const col = () => side2 ? document.getElementById(side2) : null;
  useEffect21(() => {
    const c = col();
    if (!c) return;
    c.classList.toggle("shut", !open2);
    const sync = () => (setOpen(drawerShown(c)), drawerShown(c) && c.focus());
    c.addEventListener("toggle", sync);
    return () => c.removeEventListener("toggle", sync);
  });
  const click = () => {
    const c = col();
    if (!c) return;
    if (getComputedStyle(c).position !== "static") return void c.togglePopover();
    setOpen(!open2);
    if (!open2) queueMicrotask(() => c.focus());
  };
  const avs = (p.avatars ?? []).filter(Boolean).map((a, i) => h("span", "scr-av", { key: i }, a));
  const attrs = { type: "button", "aria-label": p.title, "aria-expanded": String(open2), "aria-controls": side2 ?? void 0, onClick: click };
  return h("div", "scr-pill-at", null, h("button", "scr-pill", attrs, ...avs, h("span", "as-button-label", null, p.title)));
}
var clock3 = (n) => [Math.floor(n / 60), n % 60].map((v) => String(v).padStart(2, "0")).join(":");
function call(k, cx) {
  return createElement40(Call, { k, cx });
}
function Call({ k, cx }) {
  const [n, setN] = useState41(k.since);
  useEffect21(() => {
    setN(k.since);
    const t = setInterval(() => setN((x) => x + 1), 1e3);
    return () => clearInterval(t);
  }, [k.since]);
  const wave = h("span", "scr-wave", { "aria-hidden": "true" }, h("i", "", null), h("i", "", null), h("i", "", null), h("i", "", null));
  const inner = [k.avatar ? h("span", "scr-av", null, k.avatar) : null, wave, h("i", "scr-dot", null), h("span", "scr-time", null, clock3(n))];
  const tap = pressed(k.tap, "scr-ctap", cx, false, inner, `${k.title}, ${clock3(n)}, ${k.tap.label}`);
  return h("div", "scr-call-at", null, h("div", "scr-call", null, tap, pressed(k.end, "scr-end", cx)));
}

// src/opened.ts
function openAt(s, at3) {
  const m = Array.from(s.querySelectorAll(".msg")).find((e) => e.dataset["id"] === at3);
  if (!m) return;
  m.classList.add("lit");
  land(s);
}
function land(s) {
  globalThis.requestAnimationFrame?.(() => {
    const m = s.querySelector(".msg.lit");
    if (!m?.isConnected) return;
    const view3 = scroller2(m);
    const page = view3 === document.scrollingElement || view3 === document.documentElement;
    const top4 = page ? 0 : view3.getBoundingClientRect().top;
    const head7 = s.querySelector(".tabh")?.getBoundingClientRect();
    const bar6 = head7 && (page || head7.bottom > top4) ? head7.height : 0;
    const room = (page ? innerHeight : view3.clientHeight) - bar6;
    view3.scrollTop += m.getBoundingClientRect().top - top4 - bar6 - (m.offsetHeight > room ? 0 : room / 4);
  });
}

// react/src/kinds/screen.ts
var widths = /* @__PURE__ */ new Set(["narrow", "medium", "wide"]);
var PULL = 36;
var IDLE = 240;
function face4(f, i) {
  const a = f.avatar ?? "";
  return /[/.]/.test(a) && linkable12(a) ? h("img", "mav", { key: i, src: a, alt: "" }) : h("span", "mav ini", { key: i, "data-face": faceName3(null, a) }, initial4(a));
}
function faces(b) {
  const fs = (b.header?.figures ?? []).slice(0, 3);
  return fs.length ? h("span", fs.length > 1 ? "shf grp" : "shf", { "aria-hidden": "true" }, ...fs.map(face4)) : null;
}
function finder(f, find4, { q, setQ, send: send5 }) {
  const said9 = f.placeholder ?? "Search";
  const shut5 = () => (q && send5.now(""), setQ(""), find4.shut());
  const input4 = h("input", "", {
    ref: find4.input,
    type: "search",
    name: "q",
    value: q,
    placeholder: said9,
    "aria-label": said9,
    autoComplete: "off",
    onChange: (e) => (setQ(e.target.value), send5.key(e.target.value)),
    onKeyDown: (e) => e.key === "Escape" && (e.preventDefault(), shut5())
  });
  const clear = h("button", "sbx", { type: "button", hidden: !q, onClick: () => (send5.now(""), setQ(""), find4.input.current?.focus()) }, h("span", "as-button-label", null, "Clear"));
  const cancel = h("button", "sfc", { type: "button", onClick: shut5 }, h("span", "as-button-label", null, "Cancel"));
  const submit = (e) => (e.preventDefault(), send5.now(q));
  return h("form", "sfind", { role: "search", "data-open": find4.open || q ? "" : void 0, onSubmit: submit }, h("span", "sb", null, svgIcon("search"), input4, clear), cancel);
}
function dismiss2(s, at3, find4) {
  const box4 = s.querySelector(".sfind");
  if (box4 && at3 > box4.offsetHeight && box4.hasAttribute("data-open") && !find4.input.current?.value) find4.shut();
}
function useMoves(root, b, find4, setMoving) {
  const float2 = b.header?.look === "floating";
  const searching = !!b.search;
  useEffect22(() => {
    const s = root.current;
    if (!s || !(float2 || searching)) return;
    const m = s.querySelector(":scope > .msgs");
    const y = () => Math.max(m?.scrollTop ?? 0, scrollY);
    let wait;
    let [from, pulled2] = [0, 0];
    const scroll = (e) => {
      if (e.target !== m && e.target !== document) return;
      if (e.target === m && isPinning(m)) return;
      const at3 = y();
      if (searching) dismiss2(s, at3, find4);
      if (!float2) return;
      clearTimeout(wait);
      if (at3 <= 8) return setMoving(false);
      if (at3 > 16) setMoving(true);
      wait = setTimeout(() => setMoving(false), IDLE);
    };
    const touch = (e) => from = y() <= 0 ? e.touches[0]?.clientY ?? 0 : Infinity;
    const drag = (e) => searching && (e.touches[0]?.clientY ?? 0) - from >= PULL && find4.show(false);
    const wheel = (e) => {
      pulled2 = y() <= 0 && e.deltaY < 0 ? pulled2 - e.deltaY : 0;
      if (searching && pulled2 >= PULL) find4.show(false);
    };
    const key4 = (e) => {
      if (!searching || e.defaultPrevented || !["mod+f", "mod+k"].some((k) => pressed2(k, e, apple2()))) return;
      e.preventDefault();
      find4.show(true);
    };
    document.addEventListener("scroll", scroll, { capture: true, passive: true });
    s.addEventListener("touchstart", touch, { passive: true });
    s.addEventListener("touchmove", drag, { passive: true });
    s.addEventListener("wheel", wheel, { passive: true });
    document.addEventListener("keydown", key4);
    return () => {
      clearTimeout(wait);
      document.removeEventListener("scroll", scroll, true);
      s.removeEventListener("touchstart", touch);
      s.removeEventListener("touchmove", drag);
      s.removeEventListener("wheel", wheel);
      document.removeEventListener("keydown", key4);
    };
  }, [root, float2, searching, find4, setMoving]);
}
var stays = (x) => x.type === "row" && x.sticky === true || x.type === "composer";
function controls(b, cx, float2) {
  const go3 = (m) => () => m.tap ? (haptic11(m.haptic), cx.tap(m.tap)) : void cx.act({ action: m.action ?? "", values: m.values, confirm: m.confirm, haptic: m.haptic, form: m.form });
  const button4 = (a, cls) => act(a, cls, cx, urlOf(a.tap), urlOf(a.tap) ? void 0 : go3(a));
  const iconic = (a) => {
    const x = button4(a, "b-screen__actions");
    const svg2 = float2 ? svgIcon(a.icon) : null;
    return svg2 ? cloneElement(x, { "aria-label": a.label }, svg2) : x;
  };
  const acts3 = (b.actions ?? []).map((a) => a.menu ? menu(a.label, a.label, a.menu, "b-screen__actions", { kbd: a.kbd, pressed: a.pressed, icon: a.icon }) : iconic(a));
  if (b.done) acts3.push(cloneElement(button4(b.done, "primary b-screen__done"), { disabled: b.done.off === true }));
  const t = b.toggle;
  const tv = toneVar16(t?.tone);
  const flip2 = t ? { label: t.pressed === true ? t.on : t.off, action: t.action, values: { on: t.pressed !== true }, pressed: t.pressed === true } : null;
  const chip3 = t && flip2 ? cloneElement(button4(flip2, `sbt ${t.tone ?? ""}`.trim()), tv ? { style: { "--t": tv } } : {}) : null;
  const said9 = b.back?.startsWith("/") ? "Back" : b.back ?? "";
  const back2 = said9 ? button4({ label: float2 ? said9 : `\u2039 ${said9}`, action: "back" }, "b-back") : null;
  const chevron = float2 ? svgIcon("chevron-left") : null;
  return { chip: chip3, back: back2 && chevron ? cloneElement(back2, { "aria-label": said9 }, chevron) : back2, acts: float2 && acts3.length ? [h("span", "sha", null, ...acts3)] : acts3 };
}
function words4(b, cx) {
  const mark5 = b.mark ? h("span", "sbm", null, b.mark) : null;
  const trail3 = (b.trail ?? []).flatMap((t) => [h("span", "sbc", null, t), h("span", "sbs", { "aria-hidden": "true" }, "/")]);
  const aside2 = b.aside ? h("span", "sba", null, b.aside) : null;
  const stv = toneVar16(b.status?.tone);
  const status3 = b.status ? h("span", `sbl ${b.status.tone ?? ""}`.trim(), null, h("i", "sbd", stv ? { style: { "--tc": stv } } : null), ticked2(b.status.text, cx)) : null;
  const stack2 = b.figure?.avatars?.length ? avatars(b.figure, `${cx.screen}:${String(b.id)}`, cx.locale.lang === "th") : null;
  return { mark: mark5, trail: trail3, stack: stack2, aside: aside2, status: status3 };
}
function top3(b, cx, find4) {
  const float2 = b.header?.look === "floating";
  const { chip: chip3, back: back2, acts: acts3 } = controls(b, cx, float2);
  const { mark: mark5, trail: trail3, stack: stack2, aside: aside2, status: status3 } = words4(b, cx);
  const title3 = h("span", float2 ? "tw b-screen__title as-screen-label as-surface" : "tw b-screen__title as-screen-label", null, b.title ?? "");
  const nav2 = (b.blocks ?? []).find((x) => navDrawer(x));
  const ham = nav2 ? drawerOpener("sdo", `sd-${nav2.id ?? "side"}`, nav2.label, "\u2630") : null;
  const opener3 = b.search ? h("button", "sfo", { type: "button", title: "Search (\u2318K / \u2318F)", "aria-label": "Search", onClick: () => find4.show(true) }, svgIcon("search")) : null;
  return b.bar !== false && (b.title || back2 || acts3.length || nav2 || b.search) ? h("p", float2 ? "tabh float" : "tabh", null, ham, back2, mark5, ...trail3, faces(b), stack2, title3, aside2, chip3, ...acts3, status3, opener3) : null;
}
function useSearch(b, cx, find4) {
  const val = b.search?.value ?? "";
  const [seen3, setSeen] = useState42(val);
  const [q, setQ] = useState42(val);
  if (seen3 !== val) {
    setSeen(val);
    setQ(val);
  }
  const action = b.search?.action ?? "";
  const send5 = useMemo4(() => typing5((v) => cx.act({ action, values: { q: v } }), () => {
  }), [action, cx]);
  const box4 = b.search ? finder(b.search, find4, { q, setQ, send: send5 }) : null;
  const hits3 = b.search?.value ? b.search.results ?? [] : null;
  const none2 = hits3 && !hits3.length ? h("p", "sfn", null, `No chats or messages match \u201C${b.search?.value ?? ""}\u201D.`) : null;
  return { box: box4, hits: hits3, none: none2 };
}
function tabRow(b, labels, cx) {
  const name = `scr-${String(b.id ?? "screen")}-tab`;
  const key4 = `tab:${cx.screen}:${name}`;
  const kept4 = Number(cx.store.get(key4));
  const at3 = kept4 > 0 && kept4 < labels.length ? kept4 : 0;
  const tab = (label6, i) => h("label", "scr-tab", { key: i }, h("input", "", { type: "radio", name, value: String(i), defaultChecked: i === at3, onChange: () => cx.store.put(key4, i ? String(i) : null) }), label6);
  return h("div", "scr-tabs", { role: "radiogroup", "aria-label": b.title || "Sections" }, ...labels.map(tab));
}
function split2(b, split3, cls, attrs, lead2, barFoot, foot3, cx) {
  const at3 = String(b.id ?? "screen");
  const cols2 = [[split3[1], true], [split3[3], false]].map(([bs, start2]) => bs.length ? { bs, k: sideColumn(bs, start2, at3, start2 ? void 0 : b.pill) } : null);
  const open2 = cols2.map((c) => c?.k.drawer ? drawerOpener("scr-open", c.k.id, null, c.k.drawer) : null);
  const side2 = cols2.map((c) => c ? h("aside", c.k.cls, { "aria-label": c.k.label, tabIndex: b.pill && !c.k.cls.includes("start") ? -1 : void 0, ...asDrawer(c.k.drawer !== null, c.k.id) }, ...kids3(c.bs)) : null);
  const lid = b.pill ? pill2(b.pill, cols2[1]?.k.id ?? null) : null;
  const tabs = phoneTabs(b, split3[2], split3[3]);
  return h("div", `${cls} split`, attrs, ...lead2, ...kids3(split3[0]), h("div", "scr-cols", null, tabs ? tabRow(b, tabs, cx) : null, ...open2, side2[0], h("div", "scr-main", { "data-kids": "" }, lid, ...kids3(split3[2]), barFoot), side2[1]), foot3);
}
function useScroll(root, follow, at3, hasMsgs) {
  const [jump, setJump] = useState42({ show: false, unread: false });
  const go3 = useRef42(() => {
  });
  useEffect22(() => {
    const s = root.current;
    const m = s?.querySelector(":scope > .msgs");
    if (!s || !m || !hasMsgs) return setJump({ show: false, unread: false });
    const stopFade = scrollFade(m, "y");
    if (!follow) {
      setJump({ show: false, unread: false });
      return stopFade;
    }
    const ctrl = scrollFollow(s, m, { at: at3, onChange: setJump });
    go3.current = ctrl.jump;
    return () => {
      stopFade();
      ctrl.stop();
    };
  }, [root, follow, at3, hasMsgs]);
  return { jump, onJump: () => go3.current() };
}
function screen({ b, hooks: hooks4 }) {
  const cx = useContext44(Cx);
  const root = useRef42(null);
  const opens2 = b.at;
  useLayoutEffect18(() => void (root.current && opens2 && openAt(root.current, opens2)), []);
  const input4 = useRef42(null);
  const [open2, setOpen] = useState42(false);
  const [moving, setMoving] = useState42(false);
  const seek = useMemo4(() => ({ open: open2, input: input4, show: (focus) => (setOpen(true), focus && queueMicrotask(() => input4.current?.focus())), shut: () => setOpen(false) }), [open2]);
  useMoves(root, b, seek, setMoving);
  const head7 = [top3(b, cx, seek), b.chrome?.corner ? corner(b.chrome.corner, cx) : null, b.call ? call(b.call, cx) : null];
  const barFoot = b.footer ? footer2(b.footer, cx) : null;
  const foot3 = b.chrome?.search ? find3(b.chrome.search, cx) : null;
  const float2 = b.header?.look === "floating";
  const follow = b.follow ?? screenFollows(b);
  const search2 = useSearch(b, cx, seek);
  const hasMsgs = (!!search2.hits || !columns(b)) && (!!b.focus || float2 || follow);
  const { jump, onJump } = useScroll(root, follow, b.at, hasMsgs);
  const attrs = { ...hooks4, ref: root, "data-id": String(b.id), "data-width": b.width && widths.has(b.width) ? b.width : void 0 };
  const cls = ["scr", b.narrow && "narrow", float2 && "float", follow && "follow", moving && "moving"].filter(Boolean).join(" ");
  return body3(b, search2, { cls, attrs, head: head7, barFoot, foot: foot3, float: float2, follow, jump, onJump, cx });
}
function body3(b, { box: box4, hits: hits3, none: none2 }, { cls, attrs, head: head7, barFoot, foot: foot3, float: float2, follow, jump, onJump, cx }) {
  const bs = hits3 ?? b.blocks ?? [];
  const cols2 = hits3 ? null : columns(b);
  if (cols2) return split2(b, cols2, cls, attrs, [box4, ...head7], barFoot, foot3, cx);
  const lead2 = b.pill ? pill2(b.pill, null) : null;
  if (!b.focus && !float2 && !follow) return h("div", cls, attrs, box4, ...head7, lead2, none2, ...kids3(bs), barFoot, foot3);
  const kept4 = bs.filter(stays);
  const at3 = kept4.findIndex((x) => x.type === "composer");
  const cut = at3 < 0 ? kept4.length : at3;
  const jumpPill = jump.show ? h("div", "scr-jump-at", null, h("button", "scr-jump as-surface", { type: "button", "data-unread": jump.unread ? "" : void 0, "aria-label": jump.unread ? "Jump to latest, new messages" : "Jump to latest", onClick: onJump }, svgIcon("arrow-down"), h("span", "", null, "Jump to latest"), h("i", "scr-jump-dot", { "aria-hidden": "true" }))) : null;
  return h("div", cls, attrs, ...kids3(kept4.slice(0, cut)), ...float2 ? head7 : [], h("div", "msgs", null, box4, ...float2 ? [] : head7, lead2, none2, ...kids3(bs.filter((x) => !stays(x)))), jumpPill, ...kids3(kept4.slice(cut)), barFoot, foot3);
}

// react/src/kinds/secret.ts
import { useContext as useContext45, useRef as useRef43, useState as useState43 } from "react";
function secret2({ b, hooks: hooks4 }) {
  const cx = useContext45(Cx);
  const [v, setV] = useState43("");
  const [sending, setSending] = useState43(false);
  const field4 = useRef43(null);
  const send5 = () => {
    if (!v) return field4.current?.focus();
    setSending(true);
    void cx.act({ action: b.action, block: b.id, values: { ...b.values, [b.name]: v } }).then((ok) => ok && setV("")).finally(() => setSending(false));
  };
  const enter = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    send5();
  };
  const own5 = { ref: field4, type: "password", name: b.name, value: v, placeholder: b.set ? "paste to replace" : b.placeholder ?? "", autoComplete: "new-password", spellCheck: false };
  const input4 = h("input", "", { ...own5, onChange: (e) => setV(e.target.value), onKeyDown: enter });
  const k = h("span", "fk", null, b.label ?? b.name, b.set ? h("span", "set", null, "set \u2713") : null);
  const note3 = h("div", "ra", null, h("p", "m sn", null, "sent to the app only, never to the agent"), btn(sending ? "sending\u2026" : "send", "", void 0, b.action, { onClick: send5 }));
  return h("div", "secret as-surface", hooks4, ...settled(b.settled, [h("label", "fd", null, k, input4), note3]));
}

// react/src/kinds/section.ts
import { createElement as createElement41, useContext as useContext46, useEffect as useEffect23, useLayoutEffect as useLayoutEffect19, useRef as useRef44, useState as useState44 } from "react";
import { sourceIndexMap, traceSummary } from "./core.js";

// src/core/kind/section.ts
var STEP3 = 16;
var BIG2 = 64;
var STEPS7 = [
  ["Wider", { dir: "right" }],
  ["Narrower", { dir: "left" }]
];
var fit3 = (b, w2) => {
  const lo = b.column?.min ?? 0;
  const hi = Math.max(b.column?.max ?? Number.MAX_SAFE_INTEGER, lo);
  return Math.round(Math.min(Math.max(w2, lo), hi));
};
var section = {
  word: (b, g) => b.stretch != null && b.column?.width != null && b.id === g ? "stretch" : null,
  start: (b, g) => section.word(b, g) ? b.column?.width ?? null : null,
  candidate: (b, g, r) => {
    const w2 = section.start(b, g);
    return w2 === null ? null : fit3(b, w2 + r);
  },
  nudge: (b, g, from, by) => {
    if (!section.word(b, g) || by.dir === "up" || by.dir === "down") return null;
    const to2 = fit3(b, from + (by.dir === "right" ? 1 : -1) * (by.big ? BIG2 : STEP3));
    return to2 === from ? null : to2;
  },
  steps: (b, g) => {
    const s = section.start(b, g);
    return s === null ? [] : STEPS7.filter(([, n]) => section.nudge(b, g, s, n) !== null);
  },
  says: (b, g, c) => `${b.header ?? g}, ${c} px`
};
var STAGES = [
  ["Move to previous stage", { dir: "left" }],
  ["Move to next stage", { dir: "right" }],
  ["Move to first stage", { dir: "left", big: true }],
  ["Move to last stage", { dir: "right", big: true }]
];
var isSection = (k) => k.type === "section" && "blocks" in k && Array.isArray(k.blocks);
var isList = (k) => k.type === "list" && "rows" in k && Array.isArray(k.rows);
var isCard = (k) => k.type === "card";
var cardBlocks = (l) => l.blocks.flatMap((k) => isList(k) ? k.rows : [k]).filter((k) => isCard(k) && typeof k.id === "string").filter(isCard);
var lanes2 = (b) => b.blocks.filter(isSection).flatMap((k) => typeof k.id === "string" ? [{ ...k, id: k.id }] : []);
var cards2 = (l) => cardBlocks(l).map((k) => ({ id: String(k.id), title: k.title }));
var laneEmpty = (l) => {
  const e = l.blocks.filter(isList).find((k) => k.empty)?.empty;
  if (!e) return "No cards";
  return typeof e === "string" ? e : e.title;
};
function secClass(b) {
  let base = "sec";
  if (b.move) base = "sec board";
  else if (b.columns) base = "sec cl";
  return b.frame === "inset" ? `${base} inset` : base;
}
var laneOf = (b, g) => lanes2(b).findIndex((l) => cards2(l).some((k) => k.id === g));
var to = (b, g, at3) => {
  const l = lanes2(b)[at3];
  return l ? { card: g, lane: l.id } : null;
};
var board = {
  word: (b, g) => b.move != null && laneOf(b, g) >= 0 ? "move" : null,
  start: (b, g) => board.word(b, g) ? to(b, g, laneOf(b, g)) : null,
  candidate: (b, g, r) => board.word(b, g) ? to(b, g, Math.min(Math.max(laneOf(b, g) + r, 0), lanes2(b).length - 1)) : null,
  nudge: (b, g, from, by) => {
    const at3 = lanes2(b).findIndex((l) => l.id === from.lane);
    const last = lanes2(b).length - 1;
    if (!board.word(b, g) || at3 < 0 || by.dir === "up" || by.dir === "down") return null;
    if (by.dir === "left") return at3 === 0 ? null : to(b, g, by.big ? 0 : at3 - 1);
    return at3 === last ? null : to(b, g, by.big ? last : at3 + 1);
  },
  steps: (b, g) => {
    const s = board.start(b, g);
    return s ? STAGES.filter(([, n]) => board.nudge(b, g, s, n) !== null) : [];
  },
  says: (b, g, c) => {
    const all = lanes2(b);
    const at3 = Math.max(all.findIndex((l) => l.id === c.lane), 0);
    const title3 = all.flatMap(cards2).find((k) => k.id === g)?.title ?? g;
    return `${title3}, ${all[at3]?.header ?? c.lane}, ${at3 + 1} of ${all.length}`;
  }
};
function phoneTabs2(b) {
  if (!b.id || b.columns !== "tabs" || b.blocks.length < 2) return [];
  const tabs = b.blocks.flatMap((child) => child.type === "section" && typeof child.id === "string" && child.id && typeof child.header === "string" && child.header ? [{ id: child.id, label: child.header }] : []);
  if (tabs.length !== b.blocks.length || new Set(tabs.map((t) => t.id)).size !== tabs.length) return [];
  const current2 = tabs.find((t) => t.id === b.pane) ?? tabs[0];
  return tabs.map((t) => ({ ...t, selected: t === current2 }));
}

// src/columns.ts
function colStyle(c) {
  const out2 = {};
  if (c.width != null) Object.assign(out2, { "--cw": `${c.width}px`, "--cg": "0" });
  else out2["--cg"] = String(c.fill ?? 1);
  const min = c.min ?? c.width;
  if (min != null) out2["--cm"] = `${min}px`;
  if (c.max != null) out2["--cx"] = `${c.max}px`;
  return out2;
}
function grip(col, b, c) {
  const g = b.stretch;
  const id = b.id;
  const from = id ? section.start(b, id) : null;
  if (!g || !id || from === null) return;
  const e = Object.assign(document.createElement("span"), { className: "cz", tabIndex: 0 });
  const at3 = { role: "separator", "aria-orientation": "vertical", "aria-label": `resize ${b.header ?? id}`, "aria-valuemin": String(b.column?.min ?? 0), "aria-valuemax": String(b.column?.max ?? from), "aria-valuenow": String(from) };
  for (const [k, v] of Object.entries(at3)) e.setAttribute(k, v);
  e.dataset["action"] = g.action;
  col.append(e);
  const sign2 = () => (col.nextElementSibling ? 1 : -1) * (getComputedStyle(col).direction === "rtl" ? -1 : 1);
  const show3 = (w2) => {
    for (const v of ["--cw", "--cm"]) col.style.setProperty(v, `${w2 ?? from}px`);
    e.setAttribute("aria-valuenow", String(w2 ?? from));
  };
  gestured(e, c, { block: b, gesture: g, rules: section, grab: id, item: id, reach: (dx) => Math.round(sign2() * dx), show: show3 });
}

// src/board.ts
var moved5 = (v) => typeof v === "object" && v !== null && "lane" in v && typeof v.lane === "string";
function laid2(b, c) {
  const all = lanes2(b);
  const blocks = new Map(all.flatMap(cardBlocks).map((y) => [String(y.id), y]));
  const at3 = /* @__PURE__ */ new Map();
  for (const l of all)
    for (const k of cards2(l)) {
      const m = held(c, { block: b, rules: board, grab: k.id, item: k.id });
      at3.set(k.id, moved5(m) ? m.lane : l.id);
    }
  return all.map((l) => ({
    id: l.id,
    header: l.header ?? l.id,
    empty: laneEmpty(l),
    list: l.blocks.flatMap((k) => k.type === "list" && typeof k.id === "string" ? [k.id] : [])[0] ?? null,
    cards: all.flatMap(cards2).flatMap((k) => at3.get(k.id) === l.id ? [blocks.get(k.id)] : [])
  }));
}
var counted2 = (n) => `${n} ${n === 1 ? "card" : "cards"}`;
function handles(row7, b, g, c) {
  const boxes = Array.from(row7.querySelectorAll(".lane"));
  const added = [];
  let [dx, dy] = [0, 0];
  for (const e of row7.querySelectorAll(".lc > [data-id]")) {
    const id = e.dataset["id"] ?? "";
    if (!board.word(b, id)) continue;
    const title3 = lanes2(b).flatMap(cards2).find((k) => k.id === id)?.title ?? id;
    const hd = Object.assign(document.createElement("button"), { className: "b-hd", type: "button", textContent: "\u283F" });
    hd.setAttribute("aria-label", `Move ${title3}`);
    hd.dataset["act"] = g.action;
    e.classList.add("bc");
    e.append(hd);
    const from = boxes.findIndex((x) => x.contains(e));
    const show3 = (m) => {
      boxes.forEach((x) => x.toggleAttribute("data-drop", m !== null && x.dataset["lane"] === m.lane && !x.contains(e)));
      e.style.transform = m ? `translate(${dx}px, ${dy}px)` : "";
    };
    const reach2 = (x, y, x0, y0) => {
      [dx, dy] = [x, y];
      const over2 = boxes.findIndex((l) => {
        const r = l.getBoundingClientRect();
        return x0 + x >= r.left && x0 + x <= r.right && y0 + y >= r.top && y0 + y <= r.bottom;
      });
      return over2 < 0 ? 0 : over2 - from;
    };
    gestured(hd, c, { block: b, gesture: g, rules: board, grab: id, item: id, reach: reach2, show: show3 });
    for (let n = hd; n; n = n.nextElementSibling) if (n instanceof HTMLElement) added.push(n);
  }
  return () => added.forEach((n) => n.remove());
}

// react/src/device.ts
import { deviceClass } from "./core.js";
var off = { "aria-hidden": "true" };
function device({ b, hooks: hooks4 }) {
  const title3 = h("span", "dev-t", null, b.header ?? "");
  const chrome = b.frame === "window" ? [h("div", "dev-h", null, h("span", "dev-d", off, h("i", "", null), h("i", "", null), h("i", "", null)), title3)] : [h("i", "dev-n", off), h("div", "dev-h", null, title3)];
  return h("div", deviceClass(b), hooks4, ...chrome, h("div", "dev-s", null, h("div", "dev-k", null, ...kids3(b.blocks))));
}

// react/src/kinds/section.ts
var GROUP = { waiting: "needs", blocked: "needs", asleep: "idle", in: "working" };
var SH = { needs: "r", working: "g" };
function TraceSection({ b, hooks: hooks4 }) {
  const [open2, setOpen] = useState44(() => b.fold?.open === true);
  const [, tick4] = useState44(0);
  const summary = traceSummary(b.blocks, b.header);
  useEffect23(() => {
    if (!summary.live || b.header) return;
    const t = setInterval(() => tick4((n) => n + 1), 1e3);
    return () => clearInterval(t);
  }, [summary.live, b.header]);
  const live3 = summary.live && !b.header ? traceSummary(b.blocks, b.header, (iso2) => secs(iso2) * 1e3) : summary;
  const prefix = summary.live && !b.header && live3.lead.startsWith(summary.lead);
  const leadText = prefix ? summary.lead : live3.lead;
  const extra = prefix ? live3.lead.slice(summary.lead.length) : "";
  const col = b.column;
  const at3 = col ? { ...hooks4, style: colStyle(col) } : hooks4;
  const cls = `${secClass(b)} tr-sec`;
  const head7 = h(
    "button",
    "tr-head",
    { type: "button", "aria-label": live3.full, "aria-expanded": String(open2), onClick: () => setOpen((o) => !o) },
    h("i", "tr-g", { "data-state": summary.state, "aria-hidden": "true" }, summary.glyph),
    h("span", "tr-sum", null, leadText, extra ? h("span", "tr-live", null, extra) : null, summary.meta ? h("span", "tr-meta", null, summary.meta) : null),
    h("span", "tr-chev", { "aria-hidden": "true" }, "\u203A")
  );
  const list5 = open2 ? createElement41(SourceIndexContext.Provider, { value: sourceIndexMap(b.blocks) }, h("div", "tr-list", null, ...kids3(b.blocks))) : null;
  return h("section", cls, at3, head7, list5, b.footer ? h("p", "m foot", null, b.footer) : null);
}
function section2({ b, hooks: hooks4 }) {
  if (b.look === "trace") return createElement41(TraceSection, { b, hooks: hooks4 });
  if (b.frame === "window" || b.frame === "phone") return device({ b, hooks: hooks4 });
  return plain2({ b, hooks: hooks4 });
}
function tabbed2(b, cx, tabs) {
  const pick2 = (t) => h("button", "", { key: t.id, type: "button", "aria-pressed": t.selected, "data-action": "fold", onClick: () => void cx.act({ action: "fold", block: b.id, values: { tab: t.id } }) }, h("span", "as-button-label", null, t.label));
  const panes = tabs.map((t, i) => createElement41(Block, { key: t.id, b: b.blocks[i] ?? {}, pane: t.selected ? void 0 : "off" }));
  return [h("div", "col-tabs", { role: "group", "aria-label": b.header ?? b.id }, ...tabs.map(pick2)), h("div", "cols", null, ...panes)];
}
function body4(b, cx) {
  const tabs = phoneTabs2(b);
  if (tabs.length) return tabbed2(b, cx, tabs);
  return b.columns ? [h("div", "cols", null, ...kids3(b.blocks))] : kids3(b.blocks);
}
function plain2({ b, hooks: hooks4 }) {
  const cx = useContext46(Cx);
  const w2 = (b.header ?? "").split(" ")[0] ?? "";
  const k = GROUP[w2] ?? w2;
  const open2 = b.fold?.open ?? null;
  const ref3 = useRef44(null);
  const act3 = useRef44(cx.act);
  act3.current = cx.act;
  useLayoutEffect19(() => {
    const s = ref3.current;
    if (!s || !b.stretch || open2 === false) return;
    const before2 = new Set(s.children);
    grip(s, b, { act: (a) => act3.current({ action: a.action, block: a.block ?? void 0, values: a.values }) });
    return () => Array.from(s.children).forEach((n) => before2.has(n) || n.remove());
  }, [b, open2]);
  useLayoutEffect19(() => {
    if (ref3.current) shutOver(ref3.current, open2 === false ? b.blocks : null);
  }, [b.blocks, open2]);
  useBackdrop(ref3, b.backdrop);
  const lanes3 = useRef44(null);
  useLayoutEffect19(() => {
    const row7 = lanes3.current;
    const g = b.move;
    if (!row7 || !g) return;
    return handles(row7, b, g, { act: (a) => act3.current({ action: a.action, block: a.block ?? void 0, values: a.values }) });
  }, [b]);
  const flip2 = () => void cx.act({ action: "fold", block: b.id, values: { open: !open2 } });
  const said9 = open2 === null ? b.header : btn(b.header, "sf", void 0, "fold", { "aria-expanded": String(open2), onClick: flip2 }, false, "as-header-label");
  const head7 = b.header ? h("h3", `sh ${open2 === null ? "as-header-label " : ""}${SH[k] ?? ""}`, null, said9) : null;
  const col = b.column;
  const at3 = col ? { ...hooks4, style: colStyle(col) } : hooks4;
  const cls = secClass(b);
  const bar6 = b.bar?.length ? h("div", "sbar", null, ...b.bar.map((a) => pressed(a, "scr-rnd", cx, true))) : null;
  const foot3 = b.foot ? h("div", "sfoot", null, pressed(b.foot.profile, "sfp", cx), pressed(b.foot.quick, "scr-rnd", cx, true)) : null;
  if (open2 === false) return h("section", cls, { ...at3, ref: ref3 }, bar6, head7);
  if (b.move) {
    const row7 = laid2(b, {}).map(
      (l) => h("div", "lane", { key: l.id, "data-lane": l.id, "data-block": "section", "data-id": l.id, role: "region", "aria-label": l.header }, h("h4", "lh", null, h("span", "", null, l.header), h("span", "ln", { "aria-label": counted2(l.cards.length) }, String(l.cards.length))), h("div", "lc", l.list ? { "data-block": "list", "data-id": l.list, role: "group", "aria-label": l.list } : null, ...l.cards.length ? kids3(l.cards) : [h("p", "empty", null, l.empty)]))
    );
    return h("section", cls, { ...at3, ref: ref3 }, head7, h("div", "lanes", { ref: lanes3 }, ...row7));
  }
  return h("section", holder(cls, b.backdrop), { ...at3, ref: ref3 }, layer2(b.backdrop), bar6, head7, ...body4(b, cx), b.footer ? h("p", "m foot", null, b.footer) : null, foot3);
}

// react/src/kinds/skeleton.ts
import { skeletonBones, skeletonClass, skeletonColumns, skeletonName } from "./core.js";
var bone = (b, key4) => typeof b === "string" ? h("i", b, { key: key4 }) : h("div", b.cls, { key: key4 }, ...b.kids.map(bone));
function skeleton({ b, hooks: hooks4 }) {
  const grid5 = b.variant === "table" ? { "--sk-cols": skeletonColumns(b) } : void 0;
  return h("div", skeletonClass(b), styled({ ...hooks4, "aria-busy": "true", "aria-label": skeletonName(b) }, grid5), h("div", "skw", { "aria-hidden": "true" }, ...skeletonBones(b).map(bone)));
}

// react/src/kinds/stat.ts
import { useContext as useContext47 } from "react";
import { toneVar as toneVar17 } from "./core.js";
function stat({ b, hooks: hooks4 }) {
  const cx = useContext47(Cx);
  const pick2 = b.items && b.pick?.name ? b.pick : void 0;
  let picked3 = null;
  if (pick2) {
    if (Object.prototype.hasOwnProperty.call(cx.state, pick2.name)) picked3 = cx.state[pick2.name];
    else picked3 = pick2.default ?? null;
  }
  const tile = (i) => {
    const sp = i.spark ?? [];
    const hi = Math.max(1, ...sp);
    const points2 = sp.map((v, x) => `${x},${10 - v / hi * 10}`).join(" ");
    const spark2 = h("svg", "spark", { viewBox: `0 0 ${sp.length - 1} 10`, preserveAspectRatio: "none", "aria-hidden": "true" }, h("polyline", "", { points: points2 }));
    const unit4 = i.unit ? [" ", h("small", "", null, i.unit)] : [];
    const id = pick2 && "id" in i && i.id ? i.id : void 0;
    const fig = figureTileView(i.figure, " st-it");
    const cls = `st as-surface${fig ? " has-fig" : ""} ${i.tone ?? ""}`;
    const tv = toneVar17(i.tone);
    const style = tv ? { "--st-c": tv } : void 0;
    if (pick2 && id) {
      const on = picked3 === id;
      const props = {
        type: "button",
        "data-pick": pick2.name,
        "data-tile": id,
        "aria-pressed": on ? "true" : "false",
        style,
        onClick: () => cx.put(pick2.name, on ? null : id)
      };
      return h("button", cls, props, fig, h("b", "b-stat__value", null, ticked2(i.value, cx)), ...unit4, h("span", "m", null, i.label ?? ""), sp.length > 1 ? spark2 : null);
    }
    return h("div", cls, style ? { style } : null, fig, h("b", "b-stat__value", null, ticked2(i.value, cx)), ...unit4, h("span", "m", null, i.label ?? ""), sp.length > 1 ? spark2 : null);
  };
  return h("div", "stats", hooks4, ...(b.items ?? [b]).map(tile));
}

// react/src/kinds/table.ts
import { useContext as useContext48, useLayoutEffect as useLayoutEffect21, useReducer as useReducer4, useRef as useRef45 } from "react";
import { actionOf as actionOf8, haptic as haptic12, toneVar as toneVar19, word as word9 } from "./core.js";

// react/src/columns.ts
function colgroup(cols2, lead2, widths2) {
  const pre = Array.from({ length: lead2 }, (_, i) => h("col", "", { key: `p${i}` }));
  const items = cols2.map((x) => {
    const width = colWidthCss(widths2[x.id], x.width);
    return h("col", "", { key: x.id, style: width ? { width } : void 0 });
  });
  return h("colgroup", "", null, ...pre, ...items);
}
function resizeHandle(x, currentPx, commit) {
  const val = colWidthValue(x, currentPx);
  return h("div", "tbrs", {
    key: "rs",
    role: "separator",
    "aria-orientation": "vertical",
    tabIndex: 0,
    "aria-label": `Resize ${x.label} column`,
    "aria-valuemin": RESIZE_BOUNDS.min,
    "aria-valuemax": RESIZE_BOUNDS.max,
    "aria-valuenow": String(val),
    "aria-valuetext": `${val} px`,
    onClick: (e) => e.stopPropagation(),
    onPointerDown: (e) => startResize(e.nativeEvent, e.currentTarget, currentPx ?? null, x.width ?? void 0, commit),
    onDoubleClick: (e) => {
      e.stopPropagation();
      const th3 = e.currentTarget.closest("th");
      const t = th3?.closest("table");
      if (th3 instanceof HTMLTableCellElement && t instanceof HTMLTableElement) autoFitResize(t, th3, currentPx ?? null, commit);
    },
    onKeyDown: (e) => keyResize(e.nativeEvent, e.currentTarget, currentPx ?? null, commit)
  });
}
function bands(b, cols2, handles2, pick2) {
  const runs = banded(b, cols2);
  if (!runs.length) return null;
  const edges = pinEdges(cols2);
  let at3 = 0;
  const ths = runs.map(([label6, span3], i) => {
    const run3 = cols2.slice(at3, at3 += span3);
    const cls = `${label6 === null ? "" : "band"}${bandPin(run3, edges)}`;
    return h("th", cls, { key: i, scope: "colgroup", colSpan: span3 }, label6 ?? "");
  });
  return h("tr", "tbbd", null, handles2 ? h("th", "tbg", null) : null, pick2 ? h("th", "tbc", null) : null, ...ths);
}
function columnsPanel(b, l, tick4, press3, set) {
  const all = arranged(b, l);
  const rows5 = all.map((x, i) => {
    const show3 = (on) => set({ ...l, hidden: on ? l.hidden.filter((id) => id !== x.id) : [...l.hidden, x.id] });
    const step6 = (by, t, said9) => press3(t, `Move ${x.label} ${said9}`, () => set(moved(b, l, x.id, by)), i === 0 || i + by < 1 || i + by >= all.length);
    return h("div", "tbmr", { key: x.id }, h("label", "", null, tick4(i === 0 || !l.hidden.includes(x.id), `Show ${x.label}`, show3, i === 0), x.label), step6(-1, "\u2191", "earlier"), step6(1, "\u2193", "later"));
  });
  const reset = l.widths && Object.keys(l.widths).length ? btn("reset widths", "", void 0, void 0, {
    key: "rw",
    onClick: () => {
      const { widths: _, ...rest } = l;
      set(rest);
    }
  }) : null;
  return h("div", "tbm", { role: "group", "aria-label": "Columns" }, ...rows5, reset);
}
function densityPanel(now2, pick2, close3, lang) {
  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close3();
    }
  };
  const items = DENSITIES.map(
    ([value7, key4]) => h("button", "tbmd", { key: value7, type: "button", role: "radio", "aria-checked": String(value7 === now2), onClick: () => pick2(value7) }, word(lang, key4))
  );
  return h("div", "tbm", { role: "radiogroup", "aria-label": word(lang, "rowDensity"), onKeyDown }, ...items);
}

// react/src/table-cell.ts
import { toneVar as toneVar18 } from "./core.js";
var thai = () => document.documentElement.lang.startsWith("th");
var shown7 = (c, v) => cellText(c, v, thai());
var pk = (p) => `${p.row}
${p.col}`;
var isIds = (v) => Array.isArray(v) && v.every((x) => typeof x === "string");
var isEdit = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && "value" in v;
function badgeNode(b) {
  const tv = toneVar18(b.tone);
  const attrs = b.hint || tv ? { title: b.hint || void 0, "aria-description": b.hint || void 0, style: tv ? { "--tc": tv } : void 0 } : null;
  return h("span", b.tone ? `tag ${b.tone} tbdg` : "tag tbdg", attrs, b.text);
}
function wrapCell(kids4, typed4, badge4, sub, ing, bad, edit2) {
  const under2 = sub ? [h("span", "tbsub", { key: "sub" }, sub)] : [];
  if (!badge4) return [...typed4 ? [h("span", "tbf", null, ...kids4)] : kids4, ...edit2, ...under2];
  const inner = typed4 ? h("span", ["tbe", ing ? "ing" : "", bad ? "bad" : ""].filter(Boolean).join(" "), null, h("span", "tbf", null, ...kids4), ...edit2) : h("span", "tbtx", null, ...kids4);
  return [h("span", "tbv", null, inner, badgeNode(badge4)), ...under2];
}
function groupHead(g, lead2, items, span3) {
  return h("td", "start p-title tbgh", { key: "head", colSpan: span3 }, lead2, h("span", "tbgl", null, g.label), g.meta ? h("span", "tbgm", null, g.meta) : null, h("span", "tbgn", null, String(items)));
}
function sheetNode(inner, typed4, badge4, ing, bad, attrs) {
  const cls = [ing ? "ing" : "", bad ? "bad" : ""].filter(Boolean).join(" ");
  if (!badge4) return h("span", ["shv", cls].filter(Boolean).join(" "), attrs, ...inner);
  const slot2 = h("span", [typed4 ? "tbe" : "tbtx", typed4 ? cls : ""].filter(Boolean).join(" "), null, ...inner);
  return h("span", "shv has-bdg", attrs, slot2, badgeNode(badge4));
}
function cell3(tag2, c, part3, kids4, blank2, attrs = {}, edges, px5, wrap = false) {
  const sized3 = px5 !== void 0 || !!c.width;
  const edge2 = edges && (edges.start === c.id || edges.end === c.id);
  const body6 = wrap && tag2 === "td" && sized3 && edge2 && kids4.length ? [h("span", "tbtr", null, ...kids4)] : kids4;
  const cls = `${atEnd(c) ? "end" : "start"} k-${c.kind} p-${part3}${sized3 ? " w" : ""}${px5 !== void 0 ? " rw" : ""}${c.highlight ? " hl" : ""}${blank2 ? " nil" : ""}${pin(c, edges)}`;
  const width = colWidthCss(px5, c.width);
  const style = width ? { "--w": width } : void 0;
  return h(tag2, cls, { "data-l": c.label, ...attrs, style }, ...body6);
}
var slide = slideRows;
function fillBar(b, f) {
  const col = f && f.rows.length ? b.columns.find((c) => c.id === f.col) : void 0;
  if (!f || !col) return null;
  return h("div", "tbfs", { role: "status", "aria-live": "polite" }, fillStatus(col, f.value, f.rows.length, thai()));
}
var liveFill = /* @__PURE__ */ new WeakMap();
function fillHandle(ops) {
  const wire3 = (el4) => {
    if (!el4) return;
    const first3 = !liveFill.has(el4);
    liveFill.set(el4, ops);
    if (!first3) return;
    wireFill(el4, {
      box: () => liveFill.get(el4)?.box() ?? null,
      rows: () => liveFill.get(el4)?.rows() ?? [],
      b: () => liveFill.get(el4)?.b() ?? ops.b(),
      row: ops.row,
      col: ops.col,
      show: (f) => liveFill.get(el4)?.show(f),
      send: (v, ids3) => liveFill.get(el4)?.send(v, ids3)
    });
  };
  return h("span", "tbfh", { key: "fh", "aria-hidden": "true", title: "Drag to fill down (Ctrl/\u2318+D)", ref: wire3 });
}
function fillButton(b, rows5, r, x, liveRow, send5) {
  const targets = fillTargets(b, rows5, r.id, x.id);
  if (!targets.length) return null;
  const onClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    commitFill(b, liveRow() ?? r, x, e.currentTarget.parentElement?.querySelector(".tbi") ?? null, targets, send5);
  };
  const onMouseDown = (e) => e.preventDefault();
  return btn("Fill down", "shfd", void 0, void 0, { key: "fd", "aria-label": `Fill down ${x.label}`, onMouseDown, onClick });
}

// react/src/table+window.ts
import { cloneElement as cloneElement2, isValidElement as isValidElement2, useLayoutEffect as useLayoutEffect20 } from "react";
function reveal(v, d3, row7) {
  const win = v.win, k = v.lines.findIndex((i) => d3.rows[i]?.id === row7);
  if (!win || k < 0 || k >= win.start && k < win.end) return;
  const h5 = tall2(v, d3);
  v.st.top = Math.max(0, offset(k, h5) - Math.max(0, (viewHeight(v.st.view) - h5(k)) / 2));
  v.st.jump = true;
  v.win = span2(v.lines.length, h5, v.st.top, viewHeight(v.st.view));
}
var lines3 = (d3) => {
  const seen3 = new Set(drawn(d3.rows));
  return d3.rows.flatMap((r, i) => seen3.has(r) ? [i] : []);
};
var heads = (v) => v.b.bands?.length ? 2 : 1;
var tall2 = (v, d3) => (k) => v.st.hs.of(d3.rows[v.lines[k] ?? 0]?.id ?? "");
function pad2(d3, key4, px5) {
  const span3 = (d3.handles ? 1 : 0) + (d3.pick ? 1 : 0) + d3.cols.length + (d3.ed ? 1 : 0);
  return h("tr", "tbv-pad", { key: key4, "aria-hidden": "true" }, h("td", "", { colSpan: span3, style: { blockSize: `${px5}px` } }));
}
function useWindow(v, d3) {
  const { b, st } = v;
  v.lines = lines3(d3);
  if (windowed(b.virtualize, b.rows.length)) v.win = span2(v.lines.length, tall2(v, d3), st.top, viewHeight(st.view));
  const moved6 = (win2, top4) => {
    const now2 = span2(v.lines.length, tall2(v, d3), top4, st.view);
    return now2.start !== win2.start || now2.end !== win2.end || Math.abs(now2.top - win2.top) > 1 || Math.abs(now2.bottom - win2.bottom) > 1;
  };
  useLayoutEffect20(() => {
    const port = v.box.current?.querySelector(".tbw"), win2 = v.win;
    if (!port || !win2) return;
    if (st.jump) {
      st.jump = false;
      port.scrollTop = st.top + (port.querySelector("thead")?.offsetHeight ?? 0);
    }
    const rows5 = Array.from(port.querySelectorAll("tbody>tr[data-id]"), (e) => ({ key: e.dataset["id"] ?? "", e }));
    const grew = st.hs.measure(rows5, st.top, win2.top);
    if (grew) port.scrollTop += grew;
    st.view = port.clientHeight;
    if (moved6(win2, st.top)) v.draw();
  });
  const win = v.win;
  if (!win) return { port: null, count: void 0 };
  const onScroll = (e) => {
    const port = e.currentTarget, tb = port.querySelector("tbody");
    if (!tb) return;
    st.top = Math.max(0, port.getBoundingClientRect().top - tb.getBoundingClientRect().top);
    st.view = port.clientHeight;
    if (moved6(win, st.top)) v.draw();
  };
  return { port: { tabIndex: 0, "aria-label": b.title ?? "Table", onScroll }, count: v.lines.length + heads(v) };
}
function windowRows(v, d3, draw3) {
  const win = v.win;
  const row7 = (k) => {
    const i = v.lines[k] ?? 0, r = d3.rows[i];
    if (!r) return [];
    const [tr, ...rest] = draw3(i, r);
    return [win && isValidElement2(tr) ? cloneElement2(tr, { "aria-rowindex": k + 1 + heads(v) }) : tr, ...rest];
  };
  return win ? [win.top ? pad2(d3, "~top", win.top) : null, ...Array.from({ length: win.end - win.start }, (_, n) => row7(win.start + n)).flat(), win.bottom ? pad2(d3, "~bottom", win.bottom) : null] : v.lines.flatMap((_, k) => row7(k));
}

// react/src/table-detail.ts
var detailOf = (r, x) => r.detail?.find((d3) => (d3.column ?? null) === (x?.id ?? null));
function toggle2(b, r, d3, x, label6, send5) {
  const open2 = d3.open === true;
  const values4 = { row: r.id, ...x ? { column: x.id } : {}, open: !open2 };
  const attrs = { key: `fold:${x?.id ?? ""}`, "aria-label": `${open2 ? "Close" : "Open"} ${x ? `${x.label} of ` : ""}${named3(b, r)}`, "aria-expanded": String(open2), onClick: (e) => (e.stopPropagation(), send5("fold", values4)) };
  return btn(label6, x ? "tbxp" : "tbfd", void 0, "fold", attrs);
}
function opener2(b, r, x, first3, text5, content2, send5) {
  const own5 = detailOf(r, x), row7 = first3 ? detailOf(r, null) : void 0;
  const body6 = own5 ? [toggle2(b, r, own5, x, text5, send5)] : content2;
  return row7 ? [toggle2(b, r, row7, null, row7.open === true ? "\u25BE" : "\u25B8", send5), ...body6] : body6;
}
function details(r, span3) {
  const open2 = (r.detail ?? []).filter((d3) => d3.open === true);
  return open2.map((d3) => h("tr", "tbdt", { key: `${r.id}/${d3.column ?? ""}`, "data-id": `${r.id}/${d3.column ?? ""}` }, h("td", "", { colSpan: span3 }, ...kids3(d3.blocks))));
}

// react/src/kinds/table.ts
var FORMAT = { csv: "CSV", xlsx: "Excel" };
var w = (v, k, vars2) => word9(v.lang, k, vars2);
var send4 = (v, action, values4) => void v.c.act({ action, block: v.b.id, values: values4 });
var go2 = (v, f) => ({ onClick: () => (f(), v.draw()) });
var sent3 = (v, row7, col) => {
  const c = held(v.c, { block: v.b, rules: grid, grab: { row: row7, column: col }, item: pk({ row: row7, col }) });
  return isEdit(c) ? c.value : void 0;
};
var waits3 = (v, r) => v.b.columns.some((x) => sent3(v, r.id, x.id) !== void 0);
var sort = (v) => v.b.columns.find((x) => x.id === v.st.sort?.by);
var layout = (st) => ({ hidden: [...st.hidden], order: st.order, ...st.density ? { density: st.density } : {}, ...Object.keys(st.widths).length ? { widths: st.widths } : {} });
var saveLayout = (v, l) => (v.st.hidden = new Set(l.hidden), v.st.order = l.order, v.st.density = l.density, v.st.widths = { ...l.widths }, v.keep(), v.draw());
var setWidth = (v, id, px5) => {
  const next = { ...v.st.widths };
  if (px5 === null) delete next[id];
  else next[id] = px5;
  const { widths: _, ...base } = layout(v.st);
  saveLayout(v, Object.keys(next).length ? { ...base, widths: next } : base);
};
var narrowed = (st) => !!st.q || st.filters.length > 0;
var applyFilters = (v, next) => (v.st.filters = next, saveTableFilters(v.b, v.cx.store, v.cx.screen, next), v.draw(), v.b.filters?.action && send4(v, v.b.filters.action, { query: v.st.q, filters: next }));
var unfilter = (v) => (clearTimeout(v.st.qTimer), v.st.q = "", v.st.filters = [], saveTableFilters(v.b, v.cx.store, v.cx.screen, []), v.b.filters?.action && send4(v, v.b.filters.action, { query: "", filters: [] }));
var cellAt = (v, p) => Array.from(v.box.current?.querySelectorAll("tbody td[data-c]") ?? []).find((td) => td.dataset["c"] === p.col && td.parentElement?.dataset["id"] === p.row);
var fit4 = (ids3, i, by) => ids3[Math.max(0, Math.min(ids3.length - 1, ids3.indexOf(i) + by))] ?? i;
function tick3(v, on, label6, set, mixed = false, cls = "", off2 = false) {
  const ref3 = (e) => {
    if (e) e.indeterminate = mixed;
  };
  const change = (e) => (set(e.target.checked), v.draw());
  return h("input", cls, { type: "checkbox", checked: on, disabled: off2 || void 0, "aria-label": label6, ref: ref3, onClick: (e) => e.stopPropagation(), onChange: change });
}
var box3 = (v, r, x, on, live3) => h("input", "tbck", { type: "checkbox", checked: on, readOnly: true, disabled: !live3 || void 0, tabIndex: -1, "aria-label": `${x.label}, ${named3(v.b, r)}`, onClick: (e) => e.preventDefault() });
function flip(v, p) {
  const { b, st } = v;
  const r = b.rows.find((r2) => r2.id === p.row);
  if (!b.edit || !r || sent3(v, p.row, p.col) !== void 0) return;
  const show3 = (at3) => (at3 === "refused" && (st.no = pk(p)), v.draw());
  st.no = "";
  ticked(cellAt(v, p), v.c, { block: b, gesture: b.edit, rules: grid, grab: { row: p.row, column: p.col }, item: pk(p), show: show3 }, String(cellValue(r.cells[p.col]) !== true));
}
function picker3(v, r, x, field4) {
  const { b, st } = v;
  const p = { row: r.id, col: x.id };
  const k = `${field4 ? "f" : "c"}
${pk(p)}`;
  const g = b.edit;
  if (st.pick !== k || !g) return null;
  const pick2 = (value7) => {
    const show3 = (at3) => (at3 === "refused" && (st.no = pk(p)), v.draw());
    st.no = st.pick = "";
    ticked(cellAt(v, p), v.c, { block: b, gesture: g, rules: grid, grab: { row: r.id, column: x.id }, item: pk(p), show: show3 }, value7);
    v.draw();
  };
  const closed = () => st.pick === k && (st.pick = "", v.draw());
  return options(`${b.id ?? ""}-${k}`, `${x.label}, ${named3(b, r)}`, x.options ?? [], cellValue(r.cells[x.id]), pick2, closed, field4);
}
var pickTick = (v, on, label6, set, mixed = false, cls = "") => h("label", cls ? `tbtk ${cls}` : "tbtk", { onClick: (e) => e.stopPropagation() }, tick3(v, on, label6, set, mixed));
var every = (v, d3, cls = "") => pickTick(v, d3.all, "Select all shown rows", (on) => v.st.sel = new Set(on ? d3.items.map((r) => r.id) : []), d3.sel > 0 && !d3.all, cls);
var menu3 = (v, name, label6) => btn(label6, "", void 0, void 0, { "aria-expanded": String(v.st.menu === name), ...go2(v, () => v.st.menu = v.st.menu === name ? "" : name) });
function exporter(v, d3, f) {
  const label6 = v.b.export?.length === 1 ? `${w(v, "export")} ${(FORMAT[f] ?? f).toLowerCase()}` : FORMAT[f] ?? f;
  const values4 = () => ({ format: f, columns: d3.cols.map((x) => x.id), sort: v.st.sort, q: v.st.q, facets: legacyFacets(v.st.filters), filters: v.st.filters, rows: [...v.st.sel] });
  return btn(label6, "", void 0, "export", { onClick: () => send4(v, "export", values4()) });
}
function sorter(v, d3) {
  const opts = [h("option", "", { value: "" }, w(v, "sortSent"))];
  for (const x of d3.cols) if (x.sort !== false) for (const dir of ["asc", "desc"]) opts.push(h("option", "", { value: `${x.id}:${dir}` }, w(v, "sortBy", { col: x.label.toLowerCase(), dir: dir === "asc" ? "\u2191" : "\u2193" })));
  const change = (e) => {
    const [by, dir] = e.target.value.split(":");
    v.st.sort = by && (dir === "asc" || dir === "desc") ? { by, dir } : null;
    v.draw();
  };
  return h("select", "tbs", { "aria-label": w(v, "sortLabel"), value: v.st.sort ? `${v.st.sort.by}:${v.st.sort.dir}` : "", onChange: change }, ...opts);
}
function bar4(v, d3) {
  const { b, st } = v, n = b.rows.filter((r) => !r.group).length, dens = densityOf(b, st);
  if (!n && !b.title && !d3.sel && !st.filters.length && !b.filters) return [];
  const ui = tableFilterUi(b, v.cx, v.box, st.filters, st.q, d3.sel, n, (next) => applyFilters(v, next), () => (unfilter(v), v.draw()));
  const emit = (act3, vals) => send4(v, act3, vals);
  const onQ = (e) => applyTableSearch(b, st, e.target.value, v.draw, emit);
  const onQKey = (e) => submitTableSearchOnEnter(e.key, b, st, emit);
  const q = h("input", "tbq", { key: "q", type: "search", placeholder: w(v, "filter"), value: st.q, "aria-label": `Filter ${b.title ?? "rows"}`, onChange: onQ, onKeyDown: onQKey });
  const out2 = [];
  if (d3.pick) out2.push(every(v, d3, "tbk"));
  if (d3.sel) {
    out2.push(h("b", "tbt", null, w(v, "selected", { n: d3.sel })));
    for (const a of b.select?.actions ?? []) out2.push(btn(a.label, a.bad ? "bad" : "", void 0, a.action, { onClick: () => send4(v, a.action, { rows: [...st.sel] }) }));
    out2.push(h("span", "tbn", null));
  } else out2.push(b.title ? h("b", "tbt", null, b.title) : null, b.hide?.includes("count") ? null : h("span", "tbn", null, narrowed(st) ? w(v, "rowsOf", { n: d3.items.length, m: n }) : w(v, n === 1 ? "row1" : "rowsN", { n })));
  if (b.reorder && !d3.sel && (st.sort || narrowed(st))) out2.push(h("span", "tbn", null, `${st.sort ? "sorted" : "filtered"}, so rows stay put`), btn(w(v, "asSent"), "", void 0, void 0, go2(v, () => (st.sort = null, unfilter(v)))));
  if (n && !d3.sel) {
    if (b.filter !== false) out2.push(q);
    if (ui.inline) out2.push(ui.inline);
    out2.push(sorter(v, d3));
    if (b.columns.length > 2 && !b.hide?.includes("columns")) out2.push(menu3(v, "columns", st.hidden.size ? w(v, "colsHidden", { n: st.hidden.size }) : w(v, "columns")));
    if (!b.hide?.includes("density")) out2.push(menu3(v, "density", densityLabel(dens, v.lang)));
  }
  const formats = n ? b.export ?? [] : [];
  if (formats.length === 1 && formats[0]) out2.push(exporter(v, d3, formats[0]));
  else if (formats.length) out2.push(menu3(v, "export", w(v, "export")));
  if (d3.sel) out2.push(btn(w(v, "clear"), "", void 0, void 0, go2(v, () => st.sel.clear())));
  const menus = [];
  const tk = (on, label6, set, off2 = false) => tick3(v, on, label6, set, false, "", off2);
  const press3 = (t, label6, f, off2) => btn(t, "", void 0, void 0, { "aria-label": label6, ...go2(v, f) }, off2);
  if (st.menu === "columns" && !d3.sel && n && !b.hide?.includes("columns")) menus.push(columnsPanel(b, layout(st), tk, press3, (l) => saveLayout(v, l)));
  if (st.menu === "density" && !d3.sel && n && !b.hide?.includes("density"))
    menus.push(
      densityPanel(
        dens,
        (val) => (st.menu = "", saveLayout(v, { ...layout(st), density: val })),
        () => (st.menu = "", v.draw(), Array.from(v.box.current?.querySelectorAll(".tbh button") ?? []).find((e) => e.textContent?.startsWith(w(v, "density")))?.focus()),
        v.lang
      )
    );
  const note3 = d3.sel ? w(v, "exportSel", { n: d3.sel }) : w(v, "exportAll", { n: d3.items.length });
  if (st.menu === "export" && formats.length > 1) menus.push(h("div", "tbm", null, ...formats.map((f) => exporter(v, d3, f)), h("p", "note", null, note3)));
  return [h("div", "tbh", { key: "tbh" }, ...out2), ...ui.strip ? [ui.strip] : [], ...menus];
}
function head6(v, d3) {
  const ths = d3.cols.map((x) => {
    const on = v.st.sort?.by === x.id ? v.st.sort.dir : null;
    const u = unit(x);
    const label6 = [h("span", "", null, x.label), u ? h("span", "tbu", null, u) : null, h("i", "", null, on === "asc" ? "\u2191" : on === "desc" ? "\u2193" : "")];
    const cycle = () => v.st.sort = on === "desc" ? null : { by: x.id, dir: on === "asc" ? "desc" : "asc" };
    const inner = x.sort === false ? label6 : [h("button", "tsh", { type: "button", ...go2(v, cycle) }, ...label6)];
    const kids4 = [...inner, resizeHandle(x, v.st.widths[x.id], (px5) => setWidth(v, x.id, px5))];
    const fs = v.b.edit ? fillScope(v.b, x) : null;
    return cell3("th", x, "meta", kids4, false, { key: x.id, scope: "col", "aria-sort": on === "asc" ? "ascending" : on === "desc" ? "descending" : void 0, "data-fill": fs ?? void 0 }, d3.edges, v.st.widths[x.id]);
  });
  return h("thead", "", null, bands(v.b, d3.cols, d3.handles, d3.pick), h("tr", "", null, d3.handles ? h("th", "tbg", null) : null, d3.pick ? h("th", "tbc", null, every(v, d3)) : null, ...ths));
}
function sendFill(v, col, value7, ids3) {
  v.st.no = "";
  applyFill(v.b, v.c, col, value7, ids3, (p, at3) => (at3 === "refused" && (v.st.no = pk(p)), v.draw()), (p) => cellAt(v, p));
  v.draw();
}
function grip2(v, r) {
  const g = v.b.reorder;
  if (!g || !grid.word(v.b, r.id)) return h("td", "tbg", null);
  const wire3 = (hd) => {
    const td = hd?.parentElement;
    if (!hd || !td || v.wired.has(hd)) return;
    v.wired.add(hd);
    const reach2 = (_, dy) => Math.round(dy / (td.offsetHeight || 1));
    gestured(hd, v.c, { block: v.b, gesture: g, rules: grid, grab: r.id, item: r.id, reach: reach2, show: (o) => slide(v.b, v.box.current, isIds(o) ? o : null, r.id) });
  };
  return h("td", "tbg", null, h("button", "b-hd", { type: "button", "aria-label": `Move ${named3(v.b, r)}`, "data-act": g.action, ref: wire3 }, "\u2261"));
}
function input3(v, r, x, field4) {
  const { b, st } = v;
  const p = { row: r.id, col: x.id };
  const ik = `${field4 ? "f" : "c"}
${pk(p)}`;
  const was = cellValue(r.cells[x.id]);
  const typed4 = field4 ? null : st.open?.typed ?? null;
  const gesture = b.edit;
  const wire3 = (e) => {
    if (!e || !gesture || v.wired.has(e)) return;
    v.wired.add(e);
    if (!field4 && e.offsetParent === null) return st.open = null, v.draw();
    const show3 = (now2, ch) => {
      if (now2 === "previewing" && isEdit(ch)) st.typed = { ...p, value: ch.value };
      if (now2 === "refused") st.no = pk(p);
      if (now2 !== "previewing" && now2 !== "dragging") st.typed = null;
      if (now2 === "dragging") st.bad.add(ik);
      else st.bad.delete(ik);
      if (now2 !== "pressed") v.draw();
    };
    const left = (how) => {
      st.bad.delete(ik);
      if (field4) return st.fields.set(x.id, (st.fields.get(x.id) ?? 0) + 1), v.draw();
      st.open = null;
      const d3 = shows(v), ids3 = along(d3.rows, p.col), cols2 = d3.cols.map((i) => i.id);
      const [dr, dc] = { down: [1, 0], right: [0, 1], left: [0, -1] }[how] ?? [0, 0];
      if (how !== "blur") st.cur = { row: fit4(ids3, p.row, dr), col: fit4(cols2, p.col, dc) }, st.focus = true;
      v.draw();
    };
    edited(e, v.c, { block: b, gesture, rules: grid, grab: { row: p.row, column: p.col }, item: pk(p), show: show3, left });
    if (!field4) st.no = "", e.focus();
  };
  const value7 = typed4 ?? (typeof was === "number" ? String(was) : typeof was === "string" ? was : "");
  const box4 = h("input", "tbi", { key: `${ik}
${st.fields.get(x.id) ?? 0}`, defaultValue: value7, "aria-label": `${x.label}, ${named3(b, r)}`, "aria-invalid": st.bad.has(ik) ? "true" : void 0, ref: wire3 });
  return [box4, st.bad.has(ik) ? h("span", "tbx", null, x.kind === "date" ? "not a date (2026-01-31)" : x.kind === "pick" ? "not an option" : "not a number") : null];
}
function fold4(v, r) {
  const open2 = r.fold?.open;
  if (open2 === void 0) return null;
  const go3 = (e) => (e.stopPropagation(), send4(v, "fold", { row: r.id, open: !open2 }));
  return btn(open2 ? "\u25BE" : "\u25B8", "tbfd", void 0, "fold", { key: "fold", "aria-label": `${open2 ? "Collapse" : "Expand"} ${named3(v.b, r)}`, "aria-expanded": String(open2), onClick: go3 });
}
function group2(v, d3, i) {
  const r = d3.rows[i] ?? { id: "", cells: {} };
  const items = itemsOf(d3.rows, i);
  const tds = r.head ? [groupHead(r.head, fold4(v, r), items.length, d3.cols.length)] : d3.cols.map((x, j) => {
    if (j === 0) return own2(v, d3, r, x, j, waits3(v, r), [fold4(v, r)], [h("span", "tbgn", null, String(items.length))], false);
    if (r.cells[x.id] !== void 0) return own2(v, d3, r, x, j, waits3(v, r));
    const sub = x.total && x.total !== "count" ? total(x, items) : null;
    const wait = sub && cellRole(v.b, x) === "app" && items.some((it) => waits3(v, it));
    return cell3("td", x, d3.role[j] ?? "meta", sub ? [sub[1]] : [], !sub, { key: x.id, className: wait ? "wait" : void 0 }, d3.edges, v.st.widths[x.id]);
  });
  const rtv = toneVar19(r.tone);
  return h("tr", `grp ${tone(r)}`.trim(), { key: r.id, "data-id": r.id, style: rtv ? { "--t": rtv } : void 0 }, d3.handles ? grip2(v, r) : null, d3.pick ? h("td", "tbc", null) : null, ...tds);
}
function actBtn(a, block, cx) {
  const url2 = urlOf(a.tap);
  const cls = ["tba", a.style ?? "", a.tone ?? ""].filter(Boolean).join(" ");
  const k = actionOf8(a), tv = toneVar19(a.tone);
  const onClick = (e) => {
    e.stopPropagation();
    if (!url2) {
      if (a.tap) haptic12(a.haptic), cx.tap(a.tap);
      else void cx.act({ action: a.action ?? "", block, values: a.values ?? {}, confirm: a.confirm, haptic: a.haptic, form: a.form });
    }
  };
  return btn(a.label, cls, url2, sends2(a.tap, a.action), { "data-act": k || void 0, style: tv ? { "--tc": tv } : void 0, onClick }, k !== void 0 && cx.v.acts.has(k));
}
function content(v, r, x, typed4) {
  const raw = at(r, x.id), c = cellValue(raw), t = shown7(x, raw);
  if (x.kind === "check" && (typeof c === "boolean" || typed4)) return [box3(v, r, x, c === true, typed4)];
  if (c === void 0) return [];
  if (x.kind === "act" && isAct(c)) return [actBtn(c, v.b.id, v.cx)];
  if (Array.isArray(c)) {
    const tv2 = toneVar19(x.tone);
    return x.kind === "spark" && c.length ? [h("svg", `tbsp ${x.tone ?? ""}`, { viewBox: "0 0 100 24", preserveAspectRatio: "none", role: "img", "aria-label": t, style: tv2 ? { "--tc": tv2 } : void 0 }, h("polyline", "", { points: sparkPoints(c) }))] : [t];
  }
  if (typeof c === "object" && "text" in c) {
    const tv2 = toneVar19(c.tone);
    return [h("span", `tag ${c.tone ?? ""}`, tv2 ? { style: { "--tc": tv2 } } : null, t)];
  }
  if (x.kind !== "bar") return [t];
  const max = x.max ?? Math.max(1, ...v.b.rows.map((r2) => cellValue(at(r2, x.id))).filter((n) => typeof n === "number"));
  const tv = toneVar19(x.tone);
  return [h("span", `tbb ${x.tone ?? ""}`, tv ? { style: { "--tc": tv } } : null, h("i", "", { style: { width: `${Math.min(1, Math.max(0, Number(c) / max)) * 100}%` } })), t];
}
function marks3(v, r, x, wait, out2, ing) {
  const p = pk({ row: r.id, col: x.id }), f = v.st.fill;
  return [out2 ? "sent" : "", wait ? "wait" : "", v.st.no === p ? "no" : "", ing ? "ing" : "", ing && v.st.bad.has(`c
${p}`) ? "bad" : "", r.estimated?.includes(x.id) ? "est" : "", f?.row === r.id && f.col === x.id ? "fill-src" : "", f?.col === x.id && f.rows.includes(r.id) ? "fill" : ""].filter(Boolean).join(" ");
}
function aria(v, d3, r, x, typed4, out2, fs) {
  const { b } = v;
  const c = at(r, x.id), t = shown7(x, c), k = cellRole(b, x), p = { row: r.id, col: x.id };
  return {
    title: x.width && c !== void 0 ? t : void 0,
    ...d3.ed ? { "data-c": x.id, tabIndex: d3.tab === pk(p) ? 0 : -1, "aria-label": [x.label, named3(b, r), ...t ? [t] : []].join(", ") } : {},
    "data-act": typed4 && b.edit ? b.edit.action : void 0,
    ...fs ? { "data-fill": fs, "aria-keyshortcuts": "Control+D Meta+D Alt+ArrowDown" } : {},
    ...k === "fx" ? { "aria-readonly": "true", "aria-description": "worked out" } : {},
    "aria-busy": out2 ? "true" : void 0
  };
}
function ownFill(v, d3, r, x, typed4) {
  const fs = d3.ed && !r.group && typed4 ? fillScope(v.b, x) : null;
  if (!fs || !fillTargets(v.b, d3.rows, r.id, x.id).length) return [fs, null];
  return [fs, fillHandle({ box: () => v.box.current, rows: () => shows(v).rows, b: () => v.b, row: r.id, col: x.id, show: (f) => (v.st.fill = f, v.draw()), send: (val, ids3) => sendFill(v, x.id, val, ids3) })];
}
function ownWrap(wrap, field4, badge4, ing, fh, picking, kidsLen) {
  return wrap && !field4 && !badge4 && !ing && !fh && !picking && kidsLen > 0;
}
function own2(v, d3, r, x, i, wait, lead2 = [], tail2 = [], wrap = true) {
  const { b, st } = v;
  const c = at(r, x.id), k = cellRole(b, x), p = { row: r.id, col: x.id };
  const typed4 = k === "ed" && !r.fixed, field4 = typed4 && x.kind !== "check", badge4 = cellBadge(c), kids4 = r.group ? content(v, r, x, typed4) : opener2(b, r, x, i === 0, shown7(x, c), content(v, r, x, typed4), (a, vs) => send4(v, a, vs));
  const out2 = sent3(v, r.id, x.id) !== void 0, ing = st.open !== null && pk(st.open) === pk(p), bad = ing && st.bad.has(`c
${pk(p)}`);
  const [fs, fh] = ownFill(v, d3, r, x, typed4);
  const attrs = { key: x.id, className: marks3(v, r, x, k === "app" && wait, out2, ing && !badge4) || void 0, ...aria(v, d3, r, x, typed4, out2, fs) };
  const inner = [...lead2, ...wrapCell(kids4, field4, badge4, cellSub(c), ing, bad, ing ? input3(v, r, x, false) : []), ...tail2, fh, picker3(v, r, x, false)];
  const canWrap = ownWrap(wrap, field4, badge4, ing, fh, st.pick === `c
${pk(p)}`, kids4.length);
  return cell3("td", x, d3.role[i] ?? "meta", inner, c === void 0 && !typed4, attrs, d3.edges, st.widths[x.id], canWrap);
}
function item2(v, d3, r) {
  const { b, st } = v;
  const cls = [r.tap && !d3.ed ? "tap" : "", st.changed.has(r.id) ? "chg" : "", st.fresh.has(r.id) ? "b-late" : "", st.sel.has(r.id) ? "sel" : "", tone(r)].filter(Boolean).join(" ");
  const tap = r.tap;
  const wait = waits3(v, r);
  const tds = d3.cols.map((x, i) => own2(v, d3, r, x, i, wait));
  const edit2 = d3.ed ? h("td", "tbo", null, h("button", "", { type: "button", "aria-label": `Edit ${named3(b, r)}`, ...go2(v, () => st.sheet = r.id) }, "\u203A")) : null;
  const pick2 = d3.pick ? h("td", "tbc", null, pickTick(v, st.sel.has(r.id), `Select ${r.id}`, (on) => on ? st.sel.add(r.id) : st.sel.delete(r.id))) : null;
  const rtv = toneVar19(r.tone);
  return h("tr", cls, { key: r.id, "data-id": r.id, style: rtv ? { "--t": rtv } : void 0, onClick: tap && !d3.ed ? () => v.tap(tap) : void 0 }, d3.handles ? grip2(v, r) : null, pick2, ...tds, edit2);
}
function body5(v, d3, cx) {
  const { b, st } = v;
  const span3 = d3.cols.length + (d3.pick ? 1 : 0) + (d3.handles ? 1 : 0) + (d3.ed ? 1 : 0);
  const rows5 = windowRows(v, d3, (i, r) => r.group ? [group2(v, d3, i)] : [item2(v, d3, r), ...details(r, span3)]);
  if (!d3.items.length) {
    const clear = b.rows.length ? btn(w(v, "clear"), "", void 0, void 0, go2(v, () => (unfilter(v), v.unseek()))) : null;
    const p = b.rows.length ? h("p", "empty", null, st.q ? `${w(v, "nomatch", { q: st.q })} ` : "No rows match the filters. ", clear) : emptyView(b.empty ?? "No rows yet.", cx, b.id);
    rows5.push(h("tr", "", { key: "~" }, h("td", "", { colSpan: d3.cols.length + (d3.pick ? 1 : 0) + (d3.handles ? 1 : 0) }, p)));
  }
  return h("tbody", "", d3.ed ? keys2(v) : null, ...rows5);
}
function foot2(v, d3) {
  if (!d3.items.length || !d3.cols.some((x) => x.total)) return null;
  const wait = d3.items.some((r) => waits3(v, r));
  const firstPin = d3.cols[0] ? pin(d3.cols[0], d3.edges) : "";
  const tds = d3.cols.slice(1).map((x, j) => {
    const i = j + 1;
    const t = total(x, d3.items);
    const part3 = d3.role[i] === "title" ? "meta" : d3.role[i] ?? "meta";
    return cell3("td", x, part3, t ? [...t[0] ? [h("span", "agg", null, t[0]), " "] : [], t[1]] : [], !t, { key: x.id, className: t && wait && cellRole(v.b, x) === "app" ? "wait" : void 0 }, d3.edges, v.st.widths[x.id]);
  });
  return h("tfoot", "", null, h("tr", "", null, d3.handles ? h("td", "tbg", null) : null, d3.pick ? h("td", "tbc", null) : null, h("th", `p-title${firstPin}`, { scope: "row" }, w(v, "total")), ...tds));
}
var live2 = (v, r) => liveTableRow(v.b, r, (row7, col) => sent3(v, row7, col), v.st.typed, v.st.fill);
function shows(v) {
  const { b, st } = v;
  const cols2 = laid(b, layout(st));
  const out2 = b.rows.map((r) => held(v.c, { block: b, rules: grid, grab: r.id, item: r.id })).find(isIds);
  const all = (out2 ? out2.flatMap((id) => b.rows.find((r) => r.id === id) ?? []) : b.rows).map((r) => live2(v, r));
  const { rows: rows5, items, sel } = projectTableRows(b, cols2, all, st.filters, st.q, sort(v), st.sort?.dir, st.sel, shown7);
  const handles2 = !!b.reorder && !st.sort && !narrowed(st);
  const cur = st.cur && drawn(rows5).some((r) => r.id === st.cur?.row) && cols2.some((x) => x.id === st.cur?.col) ? pk(st.cur) : null;
  const first3 = items[0] && cols2[0] ? pk({ row: items[0].id, col: cols2[0].id }) : "";
  return { cols: cols2, edges: pinEdges(cols2), role: roles2(cols2), rows: rows5, items, pick: !!b.select && b.rows.length > 0, sel, all: sel > 0 && sel === items.length, handles: handles2, ed: !!b.edit, tab: cur ?? first3 };
}
function open(v, p, typed4 = null) {
  const td = cellAt(v, p);
  const now2 = v.st.open !== null && pk(v.st.open) === pk(p);
  if (!v.b.edit || !td || now2 || td.getAttribute("aria-disabled") === "true" || sent3(v, p.row, p.col) !== void 0 || !grid.word(v.b, { row: p.row, column: p.col })) return;
  if (v.b.columns.some((x) => x.id === p.col && x.kind === "check")) return typed4 === null ? flip(v, p) : void 0;
  if (typed4 === null && v.b.columns.some((x) => x.id === p.col && x.kind === "pick")) return void (v.st.pick = `c
${pk(p)}`);
  v.st.open = { ...p, typed: typed4 };
}
function keys2(v) {
  const onKeyDown = (e) => {
    const page = Math.max(1, Math.floor(viewHeight(v.st.view) / 44));
    const moves3 = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], PageUp: [-page, 0], PageDown: [page, 0], Home: [-Infinity, 0], End: [Infinity, 0] };
    const td = e.target instanceof Element ? e.target.closest("td[data-c]") : null;
    const row7 = td?.parentElement?.dataset["id"], col = td?.dataset["c"];
    if (!td || !row7 || !col || td.closest(".tbl") !== v.box.current) return;
    const p = { row: row7, col }, d3 = shows(v);
    if (tryFillKey(e, v.b, d3.rows, p, (val, ids4) => (v.st.open = null, v.st.cur = p, v.st.focus = true, sendFill(v, col, val, ids4)))) return;
    if (e.target !== td) return;
    const m = moves3[e.key], ids3 = along(d3.rows, col), cols2 = d3.cols.map((i) => i.id);
    if (m) v.st.cur = { row: fit4(ids3, row7, m[0]), col: fit4(cols2, col, m[1]) }, v.st.focus = true, reveal(v, d3, v.st.cur.row);
    else if (e.key === "Enter" || e.key === " " && v.b.columns.some((x) => x.id === col && x.kind === "check")) open(v, p);
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && e.key !== " ") open(v, p, e.key);
    else return;
    e.preventDefault();
    v.draw();
  };
  const onClick = (e) => {
    const td = e.target instanceof Element ? e.target.closest("td[data-c]") : null;
    const row7 = td?.parentElement?.dataset["id"];
    if (!td || !row7 || !td.dataset["c"] || td.closest(".tbl") !== v.box.current || td.querySelector(".tbi, .mnu") || e.target instanceof Element && e.target.closest(".mnu, .tbfh, .tba")) return;
    v.st.cur = { row: row7, col: td.dataset["c"] };
    open(v, v.st.cur);
    v.draw();
  };
  return { onKeyDown, onClick };
}
function field2(v, r, x, typed4, ing) {
  const val = cellValue(at(r, x.id));
  if (!typed4) return x.kind === "act" && isAct(val) ? [actBtn(val, v.b.id, v.cx)] : [shown7(x, at(r, x.id))];
  if (x.kind === "check") return [box3(v, r, x, val === true, true)];
  if (x.kind !== "pick") return ing ? input3(v, r, x, true) : [];
  const choose = () => (v.st.pick = `f
${pk({ row: r.id, col: x.id })}`, v.draw());
  return [h("button", "", { key: "pick", type: "button", onClick: choose }, h("span", "", null, shown7(x, at(r, x.id)))), picker3(v, r, x, true)];
}
function sheet(v, d3) {
  const { b, st } = v;
  const r = d3.items.find((i) => i.id === st.sheet);
  if (!r) return null;
  const g = [...d3.rows].reverse().find((x, i, all) => x.group && all.indexOf(r) < i);
  const mine = g ? itemsOf(d3.rows, d3.rows.indexOf(g)) : [];
  const where = g ? h("span", "shp", null, `${named3(b, g)} \xB7 ${mine.indexOf(r) + 1} of ${mine.length}`) : null;
  const tap = r.tap;
  const top4 = h("div", "b-sheet__head", null, h("b", "b-sheet__title", null, named3(b, r), where), tap ? btn("open", "", void 0, void 0, { onClick: () => v.tap(tap) }) : null, btn("done", "", void 0, void 0, go2(v, () => st.sheet = "")));
  const fields2 = b.columns.map((x) => {
    const k = cellRole(b, x), u = unit(x), typed4 = k === "ed" && !r.fixed, out2 = sent3(v, r.id, x.id) !== void 0, tickable = typed4 && x.kind === "check";
    const ing = typed4 && !tickable && x.kind !== "pick" && !out2 && grid.word(b, { row: r.id, column: x.id }) !== null;
    const bad = ing && st.bad.has(`f
${pk({ row: r.id, col: x.id })}`);
    const flips = tickable ? { onClick: () => flip(v, { row: r.id, col: x.id }) } : null;
    const into = sheetNode(field2(v, r, x, typed4, ing), typed4 && !tickable && x.kind !== "pick", cellBadge(at(r, x.id)), ing, bad, flips);
    const fd = typed4 && fillScope(b, x) ? fillButton(b, d3.rows, r, x, () => shows(v).rows.find((i) => i.id === r.id), (val, ids3) => sendFill(v, x.id, val, ids3)) : null;
    const cls = [out2 ? "sent" : "", k === "app" && waits3(v, r) ? "wait" : ""].filter(Boolean).join(" ");
    return h("label", `fd shf ${atEnd(x) ? "end" : "start"}`, { className: cls || void 0 }, h("span", "fk", null, x.label, u ? h("span", "tbu", null, u) : null), into, fd);
  });
  return h("div", "tbsh", { key: `sheet${st.gen}` }, h("div", "b-sheet__card", { role: "dialog", "aria-label": `Edit ${named3(b, r)}` }, top4, ...fields2));
}
function state2(b, cx, st) {
  syncTableFilters(b, cx.store, cx.screen, st);
  if (st.b === b) return st;
  const now2 = new Map(b.rows.map((r) => [r.id, JSON.stringify(r)]));
  if (st.seen.size && JSON.stringify([...now2]) !== JSON.stringify([...st.seen])) {
    st.changed = new Set(b.rows.filter((r) => st.seen.get(r.id) !== now2.get(r.id)).map((r) => r.id));
    st.fresh = new Set([...st.changed].filter((r) => !st.seen.has(r)));
    st.no = "";
  }
  return Object.assign(st, { b, seen: now2, gen: st.gen + 1, open: null, jump: true });
}
var init = (b, cx, l) => {
  const f = syncTableFilters(b, cx.store, cx.screen);
  return { b: null, gen: 0, sort: b.sort ?? null, q: f.q, hidden: new Set(l.hidden), order: l.order, ...l.density ? { density: l.density } : {}, widths: { ...l.widths }, filters: f.filters, fSeen: f.fSeen, sel: /* @__PURE__ */ new Set(), menu: "", seen: /* @__PURE__ */ new Map(), changed: /* @__PURE__ */ new Set(), fresh: /* @__PURE__ */ new Set(), cur: null, focus: false, typed: null, fill: null, no: "", sheet: "", open: null, pick: "", bad: /* @__PURE__ */ new Set(), fields: /* @__PURE__ */ new Map(), top: 0, view: 0, hs: new Heights(44), jump: false };
};
function table4({ b, hooks: hooks4 }) {
  const cx = useContext48(Cx);
  const live3 = useRef45(cx);
  live3.current = cx;
  const keep2 = useRef45(/* @__PURE__ */ new Map());
  const wired2 = useRef45(/* @__PURE__ */ new WeakSet());
  const box4 = useRef45(null);
  const kept4 = useRef45(null);
  const [, draw3] = useReducer4((n) => n + 1, 0);
  const k = b.id ? `b:table:${cx.screen}:${b.id}` : null;
  const st = state2(b, cx, kept4.current ??= init(b, cx, (k ? readLayout(cx.store.get(k)) : null) ?? layoutOf(b)));
  const save2 = () => k && cx.store.put(k, JSON.stringify(layout(st)));
  const sought = cx.seek[b.id ?? ""];
  if (sought) st.q = sought.q;
  const v = { b, lang: cx.locale.lang, cx, c: { act: (a) => live3.current.act(a), held: keep2.current }, tap: (t2) => live3.current.tap(t2), unseek: () => sought && cx.put(sought.name, ""), keep: () => void save2(), st, box: box4, wired: wired2.current, draw: draw3, win: null, lines: [] };
  useLayoutEffect21(() => frameFades(box4.current?.querySelector(".tb-frame"), b.columns.some((x) => x.pin)));
  const d3 = shows(v);
  const { port, count } = useWindow(v, d3);
  useLayoutEffect21(() => {
    if (!st.focus || !st.cur) return;
    st.focus = false;
    cellAt(v, st.cur)?.focus();
  });
  const lead2 = (d3.handles ? 1 : 0) + (d3.pick ? 1 : 0);
  const dens = densityOf(b, st);
  const t = h("table", "", { role: d3.ed ? "grid" : void 0, "aria-rowcount": count }, h("caption", "", null, b.title ?? "Table"), colgroup(d3.cols, lead2, st.widths), head6(v, d3), body5(v, d3, cx), foot2(v, d3));
  const fades = ["s", "e", "t", "b"].map((e) => h("i", `tb-fade ${e}`, { key: e, "aria-hidden": "true" }));
  const cls = ["tbl as-surface", d3.sel > 0 ? "bulk" : "", b.edit || b.reorder ? "ed" : ""].filter(Boolean).join(" ");
  return h("div", cls, { ...hooks4, ref: box4, "data-phone": b.phone === "grid" ? "grid" : void 0, "data-density": dens !== "default" ? dens : void 0, "data-virtual": port ? "true" : void 0 }, ...bar4(v, d3), h("div", "tb-frame", { key: `w${st.gen}` }, h("div", "tbw", port, t), ...fades), fillBar(b, st.fill), sheet(v, d3));
}

// react/src/kinds/terminal.ts
import { useContext as useContext49, useEffect as useEffect24, useLayoutEffect as useLayoutEffect22, useRef as useRef46 } from "react";

// src/core/kind/terminal.ts
function usedRows(b) {
  let n = b.rows.length;
  while (n > b.cursor.row + 1) {
    if (b.rows[n - 1]?.runs.some((r) => r.bg != null || r.inverse || r.underline || /[^ ]/.test(r.text))) break;
    n--;
  }
  return (b.history?.length ?? 0) + n;
}
var MOST2 = 500;
var NAMED = ["enter", "tab", "esc", "backspace", "delete", "insert", "up", "down", "left", "right", "home", "end", "page-up", "page-down"];
function colour4(c) {
  if (typeof c === "number") return termColours[c] ?? "--fg";
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
function fit5(width, height2, cellW, cellH) {
  const count = (span3, cell4) => Math.min(MOST2, Math.max(1, cell4 > 0 ? Math.floor(span3 / cell4) || 0 : 0));
  return { cols: count(width, cellW), rows: count(height2, cellH) };
}
var isNamed = (k) => NAMED.includes(k) || /^f([1-9]|1[0-2])$/.test(k);
function typed2(p) {
  const key4 = (k) => ({ on: "key", key: k, ...p.ctrl ? { ctrl: true } : {}, ...p.alt ? { alt: true } : {}, ...p.shift ? { shift: true } : {} });
  if (p.meta || p.key === "") return void 0;
  if (isNamed(p.key)) return key4(p.key);
  if ([...p.key].length !== 1) return void 0;
  if (p.ctrl || p.alt && !p.apple) return key4(p.key.toLowerCase());
  return { on: "text", text: p.key };
}
function batch(events) {
  const out2 = [];
  for (const e of events) {
    const last = out2[out2.length - 1];
    if (last?.on === "text" && e.on === "text") out2[out2.length - 1] = { on: "text", text: last.text + e.text };
    else if (last?.on === "resize" && e.on === "resize") out2[out2.length - 1] = e;
    else out2.push(e);
  }
  return out2;
}
var outbox = () => ({ held: [], flying: false, waiting: [] });
function post(box4, input4) {
  if ("event" in input4) {
    (box4.flying ? box4.waiting : box4.held).push(input4.event);
    return void 0;
  }
  if ("frame" in input4) {
    if (box4.flying || box4.held.length === 0) return void 0;
    box4.flying = true;
    return batch(box4.held.splice(0));
  }
  if (input4.answer === "failed" || box4.waiting.length === 0) {
    box4.waiting = [];
    box4.flying = false;
    return void 0;
  }
  return batch(box4.waiting.splice(0));
}
var KEYS = {
  Enter: "enter",
  Tab: "tab",
  Escape: "esc",
  Backspace: "backspace",
  Delete: "delete",
  Insert: "insert",
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  Home: "home",
  End: "end",
  PageUp: "page-up",
  PageDown: "page-down"
};
var SETTLE_MS = 300;
function pressed3(e, apple5) {
  const key4 = KEYS[e.key] ?? (/^F([1-9]|1[0-2])$/.test(e.key) ? e.key.toLowerCase() : e.key);
  return { key: key4, ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, meta: e.metaKey, apple: apple5 };
}
var shade = (c, none2) => {
  if (c == null) return none2;
  const v = colour4(c);
  return v.startsWith("--") ? `var(${v})` : v;
};
function pen(r) {
  const [fg, bg] = [shade(r.fg, "var(--fg)"), shade(r.bg, "")];
  const [color, background] = r.inverse ? [bg || "var(--bg)", fg] : [r.fg == null ? "" : fg, bg];
  return Object.fromEntries(Object.entries({ color, background, "--w": r.cells == null ? "" : String(r.cells) }).filter(([, v]) => v));
}
var face5 = (r) => [r.bold && "txb", r.italic && "txi", r.underline && "txu", r.cells != null && "txw"].filter(Boolean).join(" ");

// react/src/kinds/terminal.ts
var run2 = (r, i) => {
  const look = { key: i, className: face5(r) || void 0, style: pen(r) };
  return r.link ? h("a", "", { ...look, ...out(r.link) }, r.text) : h("span", "", look, r.text);
};
var row5 = (r, i) => h("div", "txr", { key: i }, ...r.runs.map(run2));
var same5 = (a, b) => a?.cols === b?.cols && a?.rows === b?.rows;
function terminal({ b, hooks: hooks4 }) {
  const cx = useContext49(Cx);
  const view3 = useRef46(null);
  const grid5 = useRef46(null);
  const box4 = useRef46(null);
  const live3 = useRef46({ b, cx, box: outbox(), due: false, following: true, end: 0, settle: 0 });
  live3.current.b = b;
  live3.current.cx = cx;
  const send5 = (events) => {
    const { b: t, cx: c, box: o } = live3.current;
    if (!events || !t.input) return;
    const answer = (ok) => send5(post(o, { answer: ok ? "ok" : "failed" }));
    c.act({ action: t.input, block: t.id ?? void 0, values: { events } }).then(answer, () => answer(false));
  };
  const push = (e) => {
    const l = live3.current;
    post(l.box, { event: e });
    if (l.due) return;
    l.due = true;
    queueMicrotask(() => {
      l.due = false;
      send5(post(l.box, { frame: true }));
    });
  };
  const fitted = () => {
    const [v, g] = [view3.current, grid5.current];
    const first3 = g?.querySelector(".txr");
    if (!v || !g || !first3) return;
    return fit5(v.clientWidth, v.clientHeight, g.getBoundingClientRect().width / live3.current.b.cols, first3.getBoundingClientRect().height);
  };
  const refit = (from) => {
    const f = fitted();
    if (!f || same5(f, from)) return;
    live3.current.sent = f;
    push({ on: "resize", ...f });
  };
  const scrolled = useFollow(view3, live3, refit);
  const all = [...b.history ?? [], ...b.rows];
  const shape3 = b.cursor.shape && b.cursor.shape !== "block" ? b.cursor.shape : void 0;
  const caret2 = h("i", "txc", { key: "c", style: { "--row": (b.history?.length ?? 0) + b.cursor.row, "--col": b.cursor.col }, "data-shape": shape3, "data-hidden": b.cursor.hidden === true ? "" : void 0 });
  const focus = () => getSelection()?.isCollapsed !== false && box4.current?.focus({ preventScroll: true });
  const scroller3 = h("div", "txv", { ref: view3, style: { "--rows": b.rows.length }, onScroll: scrolled, onClick: b.input ? focus : void 0 }, h("div", "txg", { ref: grid5, style: { "--cols": b.cols, "--used-rows": usedRows(b) } }, ...all.map(row5), caret2));
  return h("div", b.input ? "term" : "term ro", hooks4, scroller3, b.input ? typing6(b, box4, push, refit) : h("div", "txo", null, "Read only"));
}
function useFollow(view3, live3, refit) {
  useLayoutEffect22(() => {
    const v = view3.current;
    if (v) v.scrollTop = live3.current.following ? v.scrollHeight : v.scrollHeight - live3.current.end;
  });
  useEffect24(() => {
    const v = view3.current;
    if (!v) return;
    const l = live3.current;
    const watch2 = new ResizeObserver(() => {
      if (l.following) v.scrollTop = v.scrollHeight;
      if (!l.b.input) return;
      clearTimeout(l.settle);
      l.settle = window.setTimeout(() => refit(l.sent), SETTLE_MS);
    });
    watch2.observe(v);
    return () => {
      watch2.disconnect();
      clearTimeout(l.settle);
    };
  }, []);
  return () => {
    const [v, l] = [view3.current, live3.current];
    if (!v) return;
    l.following = v.scrollTop + v.clientHeight >= v.scrollHeight - 1;
    l.end = v.scrollHeight - v.scrollTop;
    const e = l.b.earlier;
    if (v.scrollTop > 0 || !e || l.asked === e.cursor) return;
    l.asked = e.cursor;
    void l.cx.act({ action: e.action, block: l.b.id ?? void 0, values: { cursor: e.cursor } }).then((ok) => void (ok || delete l.asked));
  };
}
function typing6(b, box4, push, refit) {
  const text5 = () => {
    const t = box4.current?.value ?? "";
    if (box4.current) box4.current.value = "";
    if (t) push({ on: "text", text: t });
  };
  const focused = () => {
    push({ on: "focus" });
    refit({ cols: b.cols, rows: b.rows.length });
  };
  const key4 = (e) => {
    if (e.nativeEvent.isComposing || e.key === "Process" || e.key === "Dead") return;
    const t = typed2(pressed3(e, /Mac|iPhone|iPad/.test(navigator.platform)));
    if (t?.on !== "key") return;
    e.preventDefault();
    push(t);
  };
  const input4 = (e) => !(e.nativeEvent instanceof InputEvent && e.nativeEvent.isComposing) && text5();
  const paste = (e) => {
    e.preventDefault();
    const t = e.clipboardData.getData("text/plain");
    if (t) push({ on: "paste", text: t });
  };
  return h("textarea", "txk", {
    ref: box4,
    "aria-label": `Type in ${b.title}`,
    autoCapitalize: "off",
    autoComplete: "off",
    autoCorrect: "off",
    spellCheck: false,
    onFocus: focused,
    onBlur: () => push({ on: "blur" }),
    onKeyDown: key4,
    onInput: input4,
    onCompositionEnd: text5,
    onPaste: paste
  });
}

// react/src/kinds/text.ts
import { createElement as createElement42, useContext as useContext50 } from "react";
import { toneVar as toneVar20 } from "./core.js";
function text4({ b, hooks: hooks4 }) {
  const cx = useContext50(Cx);
  if (b.parts) return createElement42(prose, { b, hooks: hooks4 });
  const tv = toneVar20(b.tone);
  return h("div", `txt ${b.tone ?? ""}`.trimEnd(), styled({ ...hooks4, ...rhythmAttrs(b.rhythm), "data-md": b.markdown ?? "" }, tv ? { "--txt-c": tv } : void 0), ...md(b.markdown, cx.screen.startsWith("thread-"), cx.locale.lang === "th"));
}

// react/src/kinds/timeline.ts
import { createElement as createElement43, Fragment as Fragment8, useContext as useContext51, useId as useId2, useLayoutEffect as useLayoutEffect23, useRef as useRef47, useState as useState45 } from "react";
import { toneVar as toneVar21, value as value5 } from "./core.js";

// src/bar-labels.ts
var AFTER = "left:calc(100% + var(--s1));color:var(--fg)";
function fitLabels(root) {
  if (!root.isConnected) return;
  for (const wrap of root.querySelectorAll(".tmw.tmas")) {
    wrap.style.setProperty("--tm-as", "max-content");
    const widest = Math.max(0, ...[...wrap.querySelectorAll(".tma")].map((cell4) => Math.ceil(cell4.getBoundingClientRect().width)));
    if (widest) wrap.style.setProperty("--tm-as", `min(calc(var(--s4) * 10), max(calc(var(--hit) * 2 + var(--s3) * 2), ${widest}px))`);
    else wrap.style.removeProperty("--tm-as");
  }
  for (const t of root.querySelectorAll(".tmb>.tmbx")) {
    const w2 = t.parentElement;
    const body6 = w2?.querySelector(":scope>.tmbb");
    if (!w2 || !body6) continue;
    t.hidden = false;
    t.style.cssText = "";
    body6.removeAttribute("title");
    const pad3 = getComputedStyle(w2);
    if (!w2.classList.contains("out") && t.offsetWidth <= w2.clientWidth - parseFloat(pad3.paddingLeft) - parseFloat(pad3.paddingRight)) continue;
    t.style.cssText = AFTER;
    const room = Number(w2.style.getPropertyValue("--gap")) * w2.offsetWidth / Number(w2.style.getPropertyValue("--d"));
    t.hidden = t.offsetWidth + 2 * (t.offsetLeft - w2.clientWidth) > room;
    if (t.hidden) body6.title = t.textContent ?? "";
  }
}
function watchLabels(root) {
  const ro2 = typeof ResizeObserver === "function" ? new ResizeObserver(() => fitLabels(root)) : null;
  ro2?.observe(root);
  fitLabels(root);
  void document.fonts?.ready.then(() => fitLabels(root));
  return () => ro2?.disconnect();
}

// react/src/kinds/timeline.ts
var ref2 = () => ({ current: null });
var vars = (v) => ({ style: Object.fromEntries(Object.entries(v).map(([k, n]) => [`--${k}`, n])) });
var clip = (a, b, x) => ({ o: Math.max(a, x.f) - x.f, d: Math.min(b, x.t) - Math.max(a, x.f) + 1 });
var label5 = (month, year) => {
  const full2 = MONTH_NAMES[month] ?? "";
  const forms = [full2.slice(0, 3), `${full2.slice(0, 3)} ${year}`, `${full2} ${year}`];
  return h("b", "", null, ...forms.map((t, i) => h("s", "", i < 2 ? { "aria-hidden": "true" } : null, h("i", "", null, t))));
};
var isSpan = (v) => typeof v === "object" && v !== null && "start" in v && "end" in v;
function axis3(x, off2, aside2) {
  const mo = [];
  const dy = [];
  for (let d3 = x.f; d3 <= x.t; ) {
    const { month, year } = parts(d3);
    let k = 0;
    while (d3 + k <= x.t && parts(d3 + k).month === month) k++;
    mo.push(h("span", "", vars({ k }), label5(month, year)));
    d3 += k;
  }
  for (let d3 = x.f; d3 <= x.t; d3++) {
    const isToday = x.today === d3;
    const { date: date2, weekday } = parts(d3);
    const items = x.z === 1 ? [h("b", "", null, String(date2)), h("i", "", null, WEEKDAYS[weekday] ?? "")] : x.z === 2 && (weekday === 1 || d3 === x.f) ? [h("b", "", null, String(date2))] : [];
    const cls = [off2.has(d3) ? "off" : "", isToday ? "today" : ""].filter(Boolean).join(" ");
    dy.push(h("span", cls, isToday ? { "aria-current": "date" } : null, ...items));
  }
  const head7 = aside2 !== null ? h("div", "tmlead", null, h("div", "tmc", null), h("div", "tmca", null, aside2)) : h("div", "tmc", null);
  return h("div", "tmhd", null, head7, h("div", "tmx", null, h("div", "tmm", null, ...mo), h("div", "tmd", null, ...dy)));
}
function shown8(ghost, tag2, home, to2, px5, text5) {
  ghost.classList.toggle("on", to2 !== null);
  ghost.style.transform = to2 ? `translateX(${(to2.o - home.o) * px5}px) scaleX(${to2.d / home.d})` : "";
  tag2.textContent = text5;
  tag2.classList.toggle("on", text5 !== "");
  tag2.style.transform = to2 ? `translateX(${(to2.o - home.o) * px5}px)` : "";
}
function bar5(b, row7, x, y, gap, ax, wires) {
  const [s, e] = [day(x.start) ?? 0, day(x.end) ?? 0];
  const home = clip(s, e, ax);
  const cats = barSeries(x.series);
  const kind = cats.length === 0 ? x.tone : cats.length === 1 ? "cat" : "cats";
  const cls = ["tmb", kind, x.fixed ? "fix" : "", s < ax.f ? "cs" : "", e > ax.t ? "ce" : "", home.d <= 1 && gap >= 2 && x.label ? "out" : ""];
  const [w2, ghost, tip, body6] = [ref2(), ref2(), ref2(), ref2()];
  const move2 = row7.move ?? b.move;
  const stretch = row7.stretch ?? b.stretch;
  const movable = ax.live && (move2 != null || stretch != null) && !x.fixed;
  const grips = [];
  const grip3 = (part3) => {
    const g = ref2();
    grips.push(h("span", part3 === "start" ? "tmgs" : "tmge", { ref: g, role: "button", "aria-label": `${part3 === "start" ? "Start" : "End"} of ${x.label ?? "bar"}`, tabIndex: stretch ? -1 : void 0 }));
    return g;
  };
  const all = movable ? [
    [body6, "body", move2],
    [stretch != null && ax.z === 1 && s >= ax.f ? grip3("start") : null, "start", stretch],
    [stretch != null && ax.z === 1 && e <= ax.t ? grip3("end") : null, "end", stretch]
  ] : [];
  const own5 = { ref: body6, "aria-label": barName(x), role: movable ? "button" : "listitem", "aria-roledescription": movable ? "bar" : void 0, tabIndex: x.tap || movable && move2 ? -1 : void 0 };
  wires.push((c) => {
    const [we, gh, tg, bd] = [w2.current, ghost.current, tip.current, body6.current];
    if (!we || !gh || !tg || !bd || c.wired.has(bd)) return;
    c.wired.add(bd);
    const tap = x.tap;
    if (tap) {
      bd.addEventListener("click", () => c.tap(tap));
      bd.addEventListener("keydown", (k) => k.key === "Enter" && !k.defaultPrevented && bd.dataset["phase"] !== "previewing" && c.tap(tap));
    }
    for (const [r, part3, gesture] of all) {
      const g = r?.current;
      if (!g || !gesture) continue;
      const grab = { bar: x.id, part: part3 };
      const item5 = `${x.id}${part3 === "body" ? "" : part3 === "start" ? "<" : ">"}`;
      const show3 = (span3) => {
        const [a, z] = span3 ? [day(span3.start) ?? s, day(span3.end) ?? e] : [s, e];
        const px5 = ax.lane() / ax.n;
        const text5 = span3 ? words2(span3.start, span3.end) : g.dataset["phase"] === "dragging" ? "no drop here" : "";
        if (part3 !== "body") return shown8(gh, tg, home, span3 ? clip(a, z, ax) : null, px5, text5);
        we.style.transform = span3 ? `translate(${(a - s) * px5}px, -3px)` : "";
        shown8(gh, tg, home, null, px5, text5);
        gh.classList.toggle("on", span3 !== null);
        tg.style.transform = span3 ? `translateX(${(a - s) * px5}px)` : "";
      };
      gestured(g, c, { block: b, gesture, rules: timeline, grab, item: item5, reach: (dx) => ({ days: Math.round(dx / (ax.lane() / ax.n)) }), show: show3 });
      const heldOut = held(c, { block: b, rules: timeline, grab, item: item5 });
      if (isSpan(heldOut)) show3(heldOut);
      if (ax.z > 1) g.addEventListener("pointerdown", (p) => p.stopImmediatePropagation(), { capture: true });
    }
  });
  const bg = cats.length > 1 ? h("div", "tmbg", { "aria-hidden": "true" }, ...cats.map((k) => h("i", "", vars({ k: `var(--cat-${k})` })))) : null;
  const items = [bg, x.progress != null ? h("i", "tmp", vars({ p: x.progress / 100 })) : null, h("span", "tmbx", null, x.label ?? ""), h("div", "tmbb", own5), ...grips];
  const tv = cats.length === 0 ? toneVar21(x.tone) : void 0;
  const style = cats.length === 1 ? { ...home, y, gap, k: `var(--cat-${cats[0]})` } : tv ? { ...home, y, gap, tt: tv } : { ...home, y, gap };
  return [h("div", "tmgh", { ref: ghost, ...vars({ ...home, y }) }), h("div", cls.filter(Boolean).join(" "), { ref: w2, ...vars(style) }, ...items), h("span", "tmtag", { ref: tip, ...vars({ o: home.o, y }) })];
}
function draw2(b, r, ax, gesture, wires) {
  const [hit, ghost, tip] = [ref2(), ref2(), ref2()];
  const home = { o: 0, d: 1 };
  wires.push((c) => {
    const [ht, gh, tg, lane2] = [hit.current, ghost.current, tip.current, hit.current?.parentElement];
    if (!ht || !gh || !tg || !lane2 || c.wired.has(ht)) return;
    c.wired.add(ht);
    let from = null;
    ht.addEventListener("pointerdown", (p) => {
      const at3 = Math.floor((p.clientX - lane2.getBoundingClientRect().left) / (ax.lane() / ax.n));
      from = firstFree(b, r) === null ? null : iso(ax.f + at3);
    });
    const grab = { row: r.id };
    const show3 = (span3) => {
      const to2 = span3 ? clip(day(span3.start) ?? ax.f, day(span3.end) ?? ax.f, ax) : null;
      shown8(gh, tg, home, to2, ax.lane() / ax.n, span3 ? words2(span3.start, span3.end) : "");
    };
    const n = lane2.children.length;
    gestured(ht, c, { block: b, gesture, rules: timeline, grab, item: `row:${r.id}`, reach: (dx) => ({ days: Math.round(dx / (ax.lane() / ax.n)), from }), show: show3 });
    tg.after(...Array.from(lane2.children).slice(n));
    const heldOut = held(c, { block: b, rules: timeline, grab, item: `row:${r.id}` });
    if (isSpan(heldOut)) show3(heldOut);
    if (ax.z > 1) ht.addEventListener("pointerdown", (p) => p.stopImmediatePropagation(), { capture: true });
  });
  return [h("div", "tmbb", { ref: hit, "aria-label": `${r.title}, Add a bar`, role: "button", tabIndex: -1 }), h("div", "tmgh st as-surface", { ref: ghost, ...vars({ ...home, y: 0 }) }), h("span", "tmtag", { ref: tip, ...vars({ o: 0, y: 0 }) })];
}
var asideText = (v, cx) => typeof v === "object" && "get" in v ? cx.v.values[v.get] ?? "" : value5(v);
var trackDetail = (r, aside2) => aside2 !== null && r.fold?.open === true && r.detail?.length ? [h("div", "tmdet", { key: `${r.id}:det` }, ...kids3(r.detail))] : [];
function trackMeta(b, r, menuScope, cx) {
  const flags = r.flags ?? [];
  const rowActs = r.actions ?? [];
  if (flags.length === 0 && rowActs.length === 0) return null;
  const fl = flags.length > 0 ? h("div", "tmfl", null, ...flags.map((f, i) => createElement43(Fragment8, { key: i }, badge("", f, cx)))) : null;
  const actBar = rowActs.length > 0 ? h(
    "div",
    "tmact",
    null,
    ...rowActs.map((a, i) => {
      const name = menuScope ? `track-${menuScope}-${r.id}` : `track-${r.id}`;
      return a.menu?.length ? menu(name, "\u22EF", a.menu, "tmam", { block: b.id, said: a.label || "More" }) : pressable(a, i, b.id, cx);
    })
  ) : null;
  return h("div", "tmmt", null, fl, actBar);
}
function trackLabel(b, r, hasKids, isOpen, fold5, depth, cx) {
  const meta2 = trackMeta(b, r, fold5.menuScope, cx);
  if (!hasKids) return h("div", "tml", null, h("b", "", null, r.title), r.subtitle ? h("span", "", null, r.subtitle) : null, meta2);
  const onKey = (e) => {
    if (e.key === "ArrowRight" && !isOpen) {
      e.preventDefault();
      fold5.setOpen(r.id, true, depth);
    } else if (e.key === "ArrowLeft" && isOpen) {
      e.preventDefault();
      fold5.setOpen(r.id, false, depth);
    }
  };
  const caret2 = h(
    "button",
    "tmcbt",
    {
      type: "button",
      "aria-expanded": String(isOpen),
      "aria-label": r.title,
      "data-fold": r.id,
      "data-fold-key": depth === 0 ? fold5.key ?? void 0 : void 0,
      onClick: () => fold5.setOpen(r.id, !isOpen, depth),
      onKeyDown: onKey
    },
    h("span", "tmcar", { "aria-hidden": "true" }, "\u25B8")
  );
  const txt = h("div", "tmtxt", null, h("b", "", null, r.title), r.subtitle ? h("span", "", null, r.subtitle) : null);
  return h("div", "tml", null, h("div", "tmtop", null, caret2, txt), meta2);
}
function asideCell(b, r, col, cx) {
  if (!r.aside) return h("div", "tma", null);
  const detail = r.detail ?? [];
  if (detail.length === 0) return h("div", "tma", null, badge("", r.aside, cx));
  const open2 = r.fold?.open === true;
  const text5 = asideText(r.aside.text, cx);
  const name = text5 ? `${r.title}, ${col}, ${text5}` : `${r.title}, ${col}`;
  const flip2 = () => void cx.act({ action: "fold", block: b.id, values: { row: r.id, open: !open2 } });
  return h("div", "tma", null, h("button", "tmaf", { type: "button", "data-action": "fold", "aria-expanded": String(open2), "aria-label": name, onClick: flip2 }, tag("", r.aside, cx)));
}
function track2(b, r, ax, off2, aside2, fold5, cx, wires, depth) {
  const hasKids = (r.children?.length ?? 0) > 0;
  const isOpen = hasKids && fold5.isOpen(r.id, depth);
  const L = lanes(r.bars);
  const marks4 = [];
  for (let d3 = ax.f; d3 <= ax.t; d3++) {
    if (off2.has(d3)) marks4.push(h("div", "tmo", vars({ o: d3 - ax.f })));
    else if (ax.z > 1 && parts(d3).weekday === 1) marks4.push(h("div", "tmk", vars({ o: d3 - ax.f })));
  }
  const drawG = r.draw ?? b.draw;
  const drawn5 = drawG && ax.live ? draw2(b, r, ax, drawG, wires) : [];
  const bars2 = r.bars.flatMap((x) => {
    const [s, e] = [day(x.start), day(x.end)];
    if (s === null || e === null || e < ax.f || s > ax.t) return [];
    const y = L.of.get(x.id) ?? 0;
    const next = r.bars.filter((q) => L.of.get(q.id) === y && (day(q.start) ?? 0) > e).map((q) => day(q.start) ?? 0);
    return bar5(b, r, x, y, Math.min(...next, ax.t + 1) - Math.min(e, ax.t) - 1, ax, wires);
  });
  const lab = trackLabel(b, r, hasKids, isOpen, fold5, depth, cx);
  const lead2 = aside2 !== null ? h("div", "tmlead", null, lab, asideCell(b, r, aside2, cx)) : lab;
  const attrs = { key: r.id, "data-track": r.id, ...depth > 0 ? vars({ depth }) : null };
  const nowLine = ax.today !== null ? h("div", "tmnow", { ...vars({ o: ax.today - ax.f }), "aria-hidden": "true" }) : null;
  const row7 = h("div", depth > 0 ? "tmr tmch" : "tmr", attrs, lead2, h("div", "tmn", { ...vars({ rows: L.n }), role: "list", "aria-label": r.title }, ...marks4, ...drawn5, ...bars2, nowLine));
  const nested = hasKids && isOpen ? (r.children ?? []).flatMap((ch) => track2(b, ch, ax, off2, aside2, fold5, cx, wires, depth + 1)) : [];
  return [row7, ...trackDetail(r, aside2), ...nested];
}
function rove2(root) {
  const stops2 = () => Array.from(root.querySelectorAll("[data-grab]"));
  const focus = (e) => {
    if (!(e.target instanceof HTMLElement) || !e.target.dataset["grab"]) return;
    const at3 = e.target;
    for (const s of stops2()) s.tabIndex = s === at3 || at3.classList.contains("tmbb") && s.parentElement === at3.parentElement ? 0 : -1;
  };
  const key4 = (e) => {
    const all = stops2();
    const i = e.target instanceof HTMLElement ? all.indexOf(e.target) : -1;
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (e.defaultPrevented || i < 0 || by === void 0) return;
    all[Math.min(all.length - 1, Math.max(0, i + by))]?.focus();
    e.preventDefault();
  };
  root.addEventListener("focusin", focus);
  root.addEventListener("keydown", key4);
  return () => {
    root.removeEventListener("focusin", focus);
    root.removeEventListener("keydown", key4);
  };
}
function makeAxis(b, px5, grid5, locale) {
  const [f, t] = [day(b.from), day(b.to)];
  const on = hasGestures(b);
  const z = px5 === null || px5 >= 24 ? 1 : px5 >= 12 ? 2 : 3;
  const ax = f === null || t === null || t < f || b.tracks.length === 0 ? null : { f, t, n: t - f + 1, z, live: on, today: todayDay(b, locale), lane: () => grid5.current?.querySelector(".tmn")?.offsetWidth ?? 1 };
  return { ax, on, z };
}
function gridWrap(b, ax, px5, k, wrap, grid5, fold5, cx, wires) {
  const aside2 = b.aside?.label ?? null;
  const off2 = new Set((b.off ?? []).flatMap((d3) => day(d3) ?? []));
  const wcls = ["tmw", aside2 !== null ? "tmas" : "", anyActions(b.tracks) ? "tmacts" : ""].filter(Boolean).join(" ");
  const body6 = h("div", "tmg", { ref: grid5 }, axis3(ax, off2, aside2), ...b.tracks.flatMap((r) => track2(b, r, ax, off2, aside2, fold5, cx, wires, 0)));
  return h("div", wcls, { key: k, ref: wrap, "data-fold-one": fold5.key ?? void 0, style: { "--n": ax.n, ...px5 === null ? null : { "--day": `${px5}px` } } }, body6);
}
function timeline2({ b, hooks: hooks4 }) {
  const cx = useContext51(Cx);
  const live3 = useRef47(cx);
  live3.current = cx;
  const keep2 = useRef47(/* @__PURE__ */ new Map());
  const wired2 = useRef47(/* @__PURE__ */ new WeakSet());
  const done = useRef47(/* @__PURE__ */ new WeakSet());
  const [root, wrap, grid5] = [useRef47(null), useRef47(null), useRef47(null)];
  const [px5, setPx] = useState45(null);
  const one = b.fold === "one";
  const foldKey = one && b.id ? b.id : null;
  const uid = useId2();
  const menuScope = b.id ? null : uid;
  const [localOne, setLocalOne] = useState45(() => one ? openParent(b.tracks) : null);
  const [openMany, setOpenMany] = useState45(() => collectOpen(b.tracks));
  const openOne = foldKey && Object.prototype.hasOwnProperty.call(cx.state, foldKey) ? typeof cx.state[foldKey] === "string" ? cx.state[foldKey] : null : localOne;
  const fold5 = {
    key: foldKey,
    menuScope,
    isOpen: (id, depth) => one && depth === 0 ? openOne === id : openMany.has(id),
    setOpen: (id, open2, depth) => {
      if (one && depth === 0) {
        const next = open2 ? id : null;
        setLocalOne(next);
        if (foldKey) cx.put(foldKey, next);
      } else {
        setOpenMany((prev) => {
          const next = new Set(prev);
          if (open2) next.add(id);
          else next.delete(id);
          return next;
        });
      }
    }
  };
  const { ax, on, z } = makeAxis(b, px5, grid5, cx.locale);
  const foldSig = `${openOne ?? ""}|${[...openMany].sort().join(",")}`;
  const k = JSON.stringify([b, px5, cx.locale.today ?? null]);
  const wires = [];
  useLayoutEffect23(() => root.current ? rove2(root.current) : void 0, []);
  useLayoutEffect23(() => root.current ? watchLabels(root.current) : void 0, []);
  useLayoutEffect23(() => {
    if (done.current.has(wires)) return;
    done.current.add(wires);
    const c = { act: (a) => live3.current.act(a), tap: (x) => live3.current.tap(x), held: keep2.current, wired: wired2.current };
    for (const w2 of wires) w2(c);
    const first3 = root.current?.querySelector("[data-grab]");
    if (first3 && !root.current?.querySelector('[data-grab][tabindex="0"]')) first3.tabIndex = 0;
    if (root.current) fitLabels(root.current);
  }, [k, foldSig]);
  const head7 = h("div", "tmh", null, h("span", "tmt", null, b.title ?? ""), on && z > 1 ? h("span", "tmq", null, "zoom in to drag") : null, ax ? zooms(ax, px5, setPx, wrap, grid5) : null);
  const inner = ax ? gridWrap(b, ax, px5, k, wrap, grid5, fold5, cx, wires) : h("div", "tme", null, b.empty ?? "Nothing scheduled");
  return h("div", `tm z${z}`, { ...hooks4, ref: root }, head7, inner);
}
function zooms(ax, px5, set, wrap, grid5) {
  const fit6 = () => Math.min(48, Math.max(24, ((wrap.current?.clientWidth ?? 0) - (grid5.current?.querySelector(".tmlead,.tml")?.offsetWidth ?? 200)) / ax.n));
  const now2 = () => px5 ?? fit6();
  const zoom3 = (name, label6, to2, end) => h("button", "", { type: "button", "aria-label": name, disabled: end || void 0, onClick: () => set(to2()) }, label6);
  return h(
    "div",
    "tmz",
    null,
    zoom3("zoom out", "\u2212", () => ZOOM_STEPS.find((s) => s < now2()) ?? 4, px5 === 4),
    zoom3("fit to width", "fit", () => null, px5 === null),
    zoom3("zoom in", "+", () => [...ZOOM_STEPS].reverse().find((s) => s > now2()) ?? 48, px5 === 48)
  );
}

// react/src/kinds/toast.ts
import { createElement as createElement44, useContext as useContext52, useEffect as useEffect25, useState as useState46 } from "react";
import { haptic as haptic13, toneGlyph as toneGlyph2, toneVar as toneVar22 } from "./core.js";
function line4(t, cls, attrs, undo = null) {
  const tt = toneVar22(t.tone, "var(--l)");
  const tf = toneVar22(t.tone, "var(--fg)");
  const tone3 = t.tone === "working" || toneGlyph2.has(t.tone ?? "") || tt ? t.tone ?? "" : "";
  const dots3 = tone3 === "working" ? [h("b", "", null, "\u2022"), h("b", "", null, "\u2022"), h("b", "", null, "\u2022")] : [toneGlyph2.get(tone3) ?? ""];
  const own5 = tt && tf ? styled(attrs ?? {}, { "--tt": tt, "--tf": tf }) : attrs;
  return h("div", ["tst", cls, tone3].filter(Boolean).join(" "), own5, h("i", "tsg", { "aria-hidden": "true" }, ...dots3), h("span", "tsx", null, t.title), undo);
}
function toast({ b, hooks: hooks4 }) {
  const cx = useContext52(Cx);
  const [busy2, setBusy] = useState46(false);
  const [gone2, setGone] = useState46(false);
  useEffect25(() => haptic13(b.haptic), [b.id]);
  if (gone2) return null;
  if (!b.title) return createElement44(Fallen, { b: { ...b, fallback: b.fallback ?? { title: "Done" } } });
  const u = b.undo;
  if (!u) return line4(b, "inl", hooks4);
  const label6 = u.label || "undo";
  const go3 = async () => {
    if (busy2) return;
    setBusy(true);
    if (await cx.act({ action: u.action, block: b.id, values: u.values ?? {}, confirm: u.confirm })) setGone(true);
    else setBusy(false);
  };
  return line4(b, "inl", hooks4, btn(busy2 ? `${label6}\u2026` : label6, "", void 0, u.action, { onClick: go3 }));
}

// react/src/kinds/tokens.ts
import { createElement as createElement45, useContext as useContext53, useEffect as useEffect26, useRef as useRef48, useState as useState47 } from "react";
import { apple as apple3, hue as hue4, initial as initial5, tokenKey, tokenListId, tokenMatch, tokenRows, tokenShortcut } from "./core.js";
var face6 = (cls, name, color) => h("span", cls, { "aria-hidden": "true", style: { "--who": `var(--cat-${hue4(name, color)})` } }, initial5(name));
function useBar(b, cx) {
  const input4 = useRef48(null);
  const wait = useRef48(void 0);
  const [picked3, setPicked] = useState47(b.tokens);
  const [text5, setText] = useState47(b.query ?? "");
  const [at3, setAt] = useState47(0);
  const [shut5, setShut] = useState47(false);
  const [focused, setFocused] = useState47(false);
  useEffect26(() => setPicked(b.tokens), [b.tokens]);
  const send5 = (left, values4) => void cx.act({ action: b.action, block: b.id, values: { tokens: left.map((t) => t.id), ...values4 } });
  const remove2 = (t) => {
    const left = picked3.filter((x) => x !== t);
    setPicked(left);
    say(`Removed ${t.name}`);
    input4.current?.focus();
    send5(left, { removed: t.id });
  };
  const pick2 = (r) => {
    if (r?.id == null) return;
    const all = [...picked3, { id: r.id, name: r.title ?? r.id }];
    setPicked(all);
    setText("");
    setAt(0);
    input4.current?.focus();
    send5(all, { picked: r.id });
  };
  const typed4 = (v) => {
    setText(v);
    setShut(false);
    setAt(0);
    const f = b.filter;
    if (!f) return;
    clearTimeout(wait.current);
    wait.current = setTimeout(() => void cx.act({ action: f, block: b.id, values: { query: v } }), 120);
  };
  const vis = tokenRows(b).filter((r) => !picked3.some((t) => t.id === r.id) && tokenMatch(r, text5));
  const now2 = Math.max(0, Math.min(at3, vis.length - 1));
  const hidden4 = shut5 || !focused || !vis.length && !text5;
  const keyed3 = (k) => {
    const does = tokenKey(k.nativeEvent, { shown: vis.length, at: now2, open: !hidden4, typed: text5, tokens: picked3.length, mac: apple3() });
    if (!does) return;
    k.preventDefault();
    const last = picked3[picked3.length - 1];
    if ("pick" in does) pick2(vis[does.pick]);
    else if ("drop" in does) void (last && remove2(last));
    else if ("shut" in does) setShut(true);
    else if (hidden4) setShut(false);
    else setAt((now2 + does.move + vis.length) % Math.max(vis.length, 1));
  };
  return { input: input4, picked: picked3, text: text5, vis, now: now2, hidden: hidden4, remove: remove2, pick: pick2, typed: typed4, keyed: keyed3, setFocused, setShut };
}
function option3(s, id, r, i) {
  const n = s.vis.indexOf(r);
  const key4 = tokenShortcut(n, apple3());
  const keys4 = key4 ? { "aria-keyshortcuts": key4.keys, "data-key": key4.cap } : {};
  return h("div", "tko", { key: r.id ?? i, id: `${id}-${i}`, role: "option", "aria-label": r.title ?? "", "aria-selected": String(n === s.now), hidden: n < 0 || void 0, ...keys4 }, face6("rav", r.title ?? "", null), createElement45(Block, { b: r }));
}
function combo(s, b, id, rows5) {
  const active = s.vis[s.now];
  return {
    ref: s.input,
    type: "text",
    value: s.text,
    placeholder: b.placeholder ?? "",
    autoComplete: "off",
    role: "combobox",
    "aria-label": b.label,
    "aria-autocomplete": "list",
    "aria-controls": id,
    "aria-expanded": String(!s.hidden),
    "aria-activedescendant": active && !s.hidden ? `${id}-${rows5.indexOf(active)}` : void 0,
    onChange: (e) => s.typed(e.target.value),
    onKeyDown: s.keyed,
    onFocus: () => {
      s.setShut(false);
      s.setFocused(true);
    },
    onBlur: () => s.setFocused(false)
  };
}
function tokens({ b, hooks: hooks4 }) {
  const cx = useContext53(Cx);
  const id = tokenListId(cx.screen, b.id);
  const list5 = useRef48(null);
  const s = useBar(b, cx);
  useEffect26(() => list5.current?.querySelectorAll(".tko > .row").forEach((r) => r.setAttribute("tabindex", "-1")));
  const rows5 = tokenRows(b);
  const pills2 = s.picked.map((t) => h("span", "tok", { key: t.id }, face6("tav", t.name, t.color), h("span", "tkn", null, t.name), btn("\xD7", "tkx", void 0, b.action, { "aria-label": `Remove ${t.name}`, onClick: () => s.remove(t) })));
  const tapped = (e) => {
    const o = e.target instanceof Element ? e.target.closest(".tko") : null;
    const r = rows5.find((_, i) => o?.id === `${id}-${i}`);
    if (!r) return;
    e.preventDefault();
    e.stopPropagation();
    s.pick(r);
  };
  const box4 = { id, ref: list5, role: "listbox", "aria-label": b.label, onPointerDown: (e) => e.preventDefault(), onClickCapture: tapped };
  const none2 = s.vis.length > 0;
  return h(
    "div",
    "tkb",
    hooks4,
    h("div", "tkf", null, h("span", "tkl", null, b.label), h("span", "tkp", null, ...pills2), h("input", "tki", combo(s, b, id, rows5))),
    h("div", "tpl", { hidden: s.hidden || void 0 }, h("div", "tkr", box4, ...rows5.map((r, i) => option3(s, id, r, i))), h("p", "tpe", { hidden: none2 || void 0 }, none2 ? "" : b.empty ?? "No matches"))
  );
}

// react/src/kinds/tool.ts
import { createElement as createElement46, useContext as useContext54, useEffect as useEffect27, useState as useState48 } from "react";
import { formatDurationMs, glyph as glyph2, traceItemGlyph } from "./core.js";
function useLiveSeconds(active) {
  const [n, setN] = useState48(0);
  useEffect27(() => {
    if (!active) return;
    const t = setInterval(() => setN((x) => x + 1), 1e3);
    return () => clearInterval(t);
  }, [active]);
  return n;
}
function summaryText(b) {
  const base = b.summary ?? "";
  const dur = b.duration_ms != null ? formatDurationMs(b.duration_ms) : "";
  const text5 = base && dur ? `${base} \xB7 ${dur}` : base || dur;
  if (b.state === "running" && b.since && b.duration_ms == null) {
    const s = secs(b.since);
    return { base: text5, live: s > 0 ? `${text5 ? " \xB7 " : ""}${formatDurationMs(s * 1e3)}` : "" };
  }
  return { base: text5, live: "" };
}
function stepGlyph(state3, doneGlyph) {
  if (state3 === "running") return "\u21BB";
  if (state3 === "failed") return "\u2715";
  return doneGlyph;
}
function ThoughtStep({ b, hooks: hooks4 }) {
  const body6 = b.body?.length ? b.body : null;
  const hasBlocks = (b.blocks?.length ?? 0) > 0;
  const opens2 = body6 != null || hasBlocks;
  const [open2, setOpen] = useState48(() => body6 != null && !hasBlocks);
  useLiveSeconds(b.state === "running" && !!b.since && b.duration_ms == null);
  const attrs = { ...hooks4, ...b.state === "running" ? { "aria-busy": "true" } : null };
  const g = stepGlyph(b.state, "\u25E6");
  const sum = summaryText(b);
  const parts2 = [
    h("i", "tog", { key: "g", "aria-hidden": "true" }, g),
    h("span", "ton b-tool__name", { key: "n" }, b.name),
    h("span", "tos b-tool__summary", { key: "s" }, sum.base, sum.live ? h("span", "tr-live", { key: "l" }, sum.live) : null)
  ];
  if (!opens2) return h("div", "tol tr-thought", attrs, h("div", "toh", null, ...parts2));
  const head7 = h("button", "toh", { type: "button", "aria-label": b.name, "aria-expanded": String(open2), onClick: () => setOpen((o) => !o) }, ...parts2, h("span", "toc", { key: "c" }, "\u203A"));
  return h("div", "tol tr-thought has", attrs, head7, open2 && body6 != null ? h("p", "tr-thought-body", null, body6) : null, open2 && hasBlocks ? h("div", "tov", null, ...kids3(b.blocks)) : null);
}
function SourceStep({ b, hooks: hooks4 }) {
  const cx = useContext54(Cx);
  const idx = useContext54(SourceIndexContext).get(b) ?? 1;
  const parts2 = [
    h("i", "tr-src-idx", { key: "i", "aria-hidden": "true" }, String(idx)),
    h("span", "tr-src-title b-tool__name", { key: "n" }, b.name),
    b.summary ? h("span", "tr-src-meta b-tool__summary", { key: "s" }, b.summary) : null
  ];
  const tap = b.tap;
  if (!tap) return h("div", "tol tr-source", hooks4, h("div", "tr-src-btn", null, ...parts2));
  const ext2 = h("span", "tr-src-ext", { key: "e", "aria-hidden": "true" }, "\u2197");
  const url2 = urlOf(tap);
  const label6 = `Source ${idx}: ${b.name}`;
  const go3 = url2 ? h("a", "tr-src-btn", { ...out(url2), "aria-label": label6 }, ...parts2, ext2) : h("button", "tr-src-btn", { type: "button", "data-action": sends2(tap), "aria-label": label6, onClick: () => cx.tap(tap) }, ...parts2, ext2);
  return h("div", "tol tr-source", hooks4, go3);
}
function PlanStep({ b, hooks: hooks4 }) {
  const attrs = { ...hooks4, ...b.state === "running" ? { "aria-busy": "true" } : null };
  const items = b.items ?? [];
  const done = items.filter((i) => i.state === "done").length;
  const summary = items.length ? `${done}/${items.length}` : b.summary ?? "";
  const g = stepGlyph(b.state, "\u2611");
  const head7 = h("div", "toh", null, h("i", "tog", { "aria-hidden": "true" }, g), h("span", "ton b-tool__name", null, b.name), h("span", "tos b-tool__summary", null, summary));
  const list5 = items.length ? h(
    "ul",
    "tr-plan-list",
    null,
    ...items.map(
      (item5, i) => h("li", "tr-plan-item", { key: i, "data-state": item5.state }, h("i", "tr-plan-mark", { "aria-hidden": "true" }, traceItemGlyph(item5.state)), h("span", "", null, item5.label))
    )
  ) : null;
  return h("div", "tol tr-plan", attrs, head7, list5);
}
function StandardTool({ b, hooks: hooks4 }) {
  const th3 = useContext54(Cx).locale.lang === "th";
  const [open2, setOpen] = useState48(false);
  useLiveSeconds(b.state === "running" && !!b.since && b.duration_ms == null);
  const attrs = { ...hooks4, ...b.state === "running" ? { "aria-busy": "true" } : null };
  const sum = summaryText(b);
  const parts2 = [
    h("i", "tog", { key: "g", "aria-hidden": "true" }, glyph2(b.state)),
    h("span", "ton b-tool__name", { key: "n" }, b.name),
    h("span", "tos b-tool__summary", { key: "s" }, sum.base, sum.live ? h("span", "tr-live", { key: "l" }, sum.live) : null)
  ];
  if (b.body == null && b.blocks == null) return h("div", "tol", attrs, ...settled(b.settled, [h("div", "toh", null, ...parts2)]));
  const head7 = h("button", "toh", { type: "button", "aria-label": b.name, "aria-expanded": String(open2), onClick: () => setOpen((o) => !o) }, ...parts2, h("span", "toc", { key: "c" }, "\u203A"));
  const body6 = b.body != null ? createElement46(CodeBox, {
    key: "b",
    text: b.body,
    label: "output",
    boxClass: "tob-box",
    headClass: "tob-h",
    labelClass: "tob-l",
    preClass: "tob b-tool__body",
    highlight: b.highlight,
    th: th3
  }) : null;
  return h("div", "tol has", attrs, ...settled(b.settled, [head7, open2 ? h("div", "tov", { key: "v" }, body6, ...kids3(b.blocks)) : null]));
}
function tool(props) {
  if (props.b.kind === "thought") return createElement46(ThoughtStep, props);
  if (props.b.kind === "source") return createElement46(SourceStep, props);
  if (props.b.kind === "plan") return createElement46(PlanStep, props);
  return createElement46(StandardTool, props);
}

// react/src/kinds/toolbar.ts
import { useContext as useContext55 } from "react";
import { toolbarFolded, toolbarSlots } from "./core.js";
var low = (i) => i.priority === "low" ? " low" : "";
function status2(i, k, cx) {
  const dot2 = i.tone ? h("i", `tsd ${i.tone}`, { "aria-hidden": "true" }) : null;
  const parts2 = [dot2, h("span", "tsl", null, i.label), i.value != null ? h("span", "tsv", null, ticked2(i.value, cx)) : null];
  const tap = i.tap;
  if (!tap) return h("span", `tsi${low(i)}`, { key: k }, ...parts2);
  const url2 = urlOf(tap);
  if (url2) return h("a", `tsi tap${low(i)}`, { key: k, href: url2, target: "_blank", rel: "noopener" }, ...parts2);
  return h("button", `tsi tap${low(i)}`, { key: k, type: "button", "data-action": sends2(tap) ?? void 0, onClick: () => cx.tap(tap) }, ...parts2);
}
function item3(i, k, block, cx) {
  const cls = `tli ${i.style ?? ""}${i.icon ? " ic" : ""}${low(i)}`.replace(/\s+/g, " ").trim();
  if (i.group?.length) return h("div", `b-btng tlg${low(i)}`, { key: k, role: "group", "aria-label": i.label }, ...i.group.map((x, n) => item3(x, n, block, cx)));
  if (i.menu?.length && !i.tap) return menu(`tb-${i.id ?? i.label}`, i.label, i.menu, cls, { block, icon: i.icon, pressed: i.pressed, said: i.label });
  const tap = i.tap;
  const url2 = urlOf(tap);
  const go3 = tap && !url2 ? () => void (i.confirm ? cx.act({ action: tap.action ?? "", block, values: tap.values ?? {}, confirm: i.confirm }) : cx.tap(tap)) : void 0;
  const count = i.value != null ? h("span", "tlv", null, ticked2(i.value, cx)) : null;
  return btn(i.label, cls, url2, sends2(tap), { key: k, onClick: go3, "aria-label": i.icon ? i.label : void 0 }, false, void 0, void 0, { icon: i.icon, pressed: i.pressed, tail: count });
}
function toolbar({ b, hooks: hooks4 }) {
  const cx = useContext55(Cx);
  const quiet = b.style === "status";
  const more = b.overflow ?? [];
  const fold5 = quiet ? [] : toolbarFolded(b);
  const said9 = `More: ${b.label}`;
  const slots = toolbarSlots(b).map(
    ([name, items]) => h(
      "div",
      `tls ${name}`,
      { key: name },
      ...items.map((i, k) => quiet ? status2(i, k, cx) : item3(i, k, b.id, cx)),
      ...name === "end" && !quiet ? [menu("more", "\u22EF", more, fold5.length ? "tlo wide" : "tlo", { block: b.id, said: said9 }), fold5.length ? menu("fold", "\u22EF", [...fold5, ...more], "tlo fold", { block: b.id, said: said9 }) : null] : []
    )
  );
  return h("div", quiet ? "tlb st" : "tlb", hooks4, ...slots);
}

// react/src/kinds/tree.ts
import { useContext as useContext56, useLayoutEffect as useLayoutEffect24, useRef as useRef49, useState as useState49 } from "react";
import { linkable as linkable13, typing as typing7, value as value6 } from "./core.js";
var word10 = /^[\w-]+$/;
function toned2(v) {
  if (v == null) return null;
  return typeof v === "string" ? { text: v } : v;
}
var withId = (n, a) => ({ ...a, values: { id: n.id, ...a.values }, ...a.menu ? { menu: a.menu.map((m) => withId(n, m)) } : {} });
var tapOf = (n, t) => t.action != null ? { ...t, values: { id: n.id, ...t.values } } : t;
var stop2 = (e) => e.stopPropagation();
function lead(level2, branch) {
  const rails = Array.from({ length: level2 - 1 }, (_, i) => h("i", "", { key: i }));
  return h("span", "trg", { "aria-hidden": "true" }, ...rails, h("span", branch ? "trc" : "trc leaf", null, svgIcon("chevron-left")));
}
function mark3(n) {
  const t = n.tone ?? "";
  const svg2 = svgIcon(n.icon, `tric ${t}`.trim());
  if (svg2) return svg2;
  if (n.icon && !word10.test(n.icon)) return h("span", `tric ${t}`.trim(), { "aria-hidden": "true" }, n.icon);
  return n.tone ? h("i", `trd ${t}`, { "aria-hidden": "true" }) : null;
}
function actions(n, b, cx) {
  const all = (n.actions ?? []).map((a) => withId(n, a));
  if (!all.length) return null;
  const plain3 = all.filter((a) => !a.menu?.length);
  const lists2 = all.filter((a) => a.menu?.length);
  const own5 = plain3.map((a, i) => pressable(a, i, b.id, cx, "trab"));
  const menus = lists2.map((m) => menu(`${n.id}-menu`, "\u22EF", m.menu ?? [], "tram", { block: b.id, said: `${m.label}: ${n.label}` }));
  const fold5 = plain3.length ? menu(`${n.id}-fold`, "\u22EF", [...plain3, ...lists2.flatMap((m) => m.menu ?? [])], "traf", { block: b.id, said: `More: ${n.label}` }) : null;
  return h("span", "tra", { onClick: stop2, onKeyDown: stop2 }, ...own5, ...menus, fold5);
}
function described(n) {
  const sub = toned2(n.subtitle);
  return [sub ? value6(sub.text) : "", n.tone ? toneWord(n.tone) : "", n.badge ? value6(n.badge.text) : ""].filter(Boolean).join(", ");
}
var placed3 = (level2, pos, size, tab) => ({ role: "treeitem", "aria-level": String(level2), "aria-posinset": String(pos), "aria-setsize": String(size), tabIndex: tab ? 0 : -1 });
function entries2(seen3, cx, flip2, load) {
  const order2 = [];
  const walk = (list5, parent2) => {
    for (const s of list5) {
      const n = s.node;
      const branch = isBranch(n);
      const tap = n.tap ? tapOf(n, n.tap) : null;
      order2.push({
        key: n.id,
        parent: parent2,
        node: n,
        open: branch ? s.open : void 0,
        run: () => {
          if (tap) cx.tap(tap);
          else if (branch) flip2(n, !s.open);
        },
        flip: (o) => flip2(n, o)
      });
      walk(s.kids, n.id);
      const more = n.more;
      if (s.more && more != null) {
        const url2 = typeof more === "string" && linkable13(more) ? more : void 0;
        order2.push({ key: `more:${n.id}`, parent: n.id, node: null, open: void 0, run: () => url2 ? cx.tap({ url: url2 }) : load(n, more), flip: () => {
        } });
      }
    }
  };
  walk(seen3);
  return order2;
}
function moreRow(r, n, more, level2, pos, size) {
  const k = `more:${n.id}`;
  const url2 = typeof more === "string" && linkable13(more) ? more : void 0;
  const label6 = url2 ? h("a", "trml", { ...out(url2), tabIndex: -1 }, "+ Load more\u2026") : h("span", "trml", null, "+ Load more\u2026");
  const click = (e) => {
    r.focus(k);
    if (!url2 || !(e.target instanceof Element && e.target.closest(".trml"))) r.byKey.get(k)?.run();
  };
  const own5 = { ...placed3(level2, pos, size, k === r.cur), key: k, ref: r.ref(k), "data-key": k, "aria-label": `Load more in ${n.label}`, "data-action": typeof more === "string" ? void 0 : more.action || void 0 };
  return h("li", "tri trm", own5, h("div", "trr", { onClick: click }, lead(level2, false), label6));
}
function item4(r, s, level2, pos, size) {
  const n = s.node;
  const branch = isBranch(n);
  const tap = n.tap ? tapOf(n, n.tap) : null;
  const sub = toned2(n.subtitle);
  const body6 = h("span", "trb", null, h("span", "trt", null, n.label), sub ? h("span", `trs ${sub.tone ?? ""}`.trim(), null, ticked2(sub.text, r.cx)) : null);
  const click = (e) => {
    r.focus(n.id);
    if (branch && e.target instanceof Element && e.target.closest(".trc")) r.flip(n, !s.open);
    else r.byKey.get(n.id)?.run();
  };
  const row7 = h("div", "trr", { onClick: click }, lead(level2, branch), mark3(n), body6, n.badge ? tag("trbd", n.badge, r.cx) : null, actions(n, r.b, r.cx));
  const count = s.kids.length + (s.more && n.more != null ? 1 : 0);
  const group3 = count ? h("ul", "trk", { role: "group" }, ...s.kids.map((k, i) => item4(r, k, level2 + 1, i + 1, count)), s.more && n.more != null ? moreRow(r, n, n.more, level2 + 1, count, count) : null) : null;
  const own5 = {
    ...placed3(level2, pos, size, n.id === r.cur),
    key: n.id,
    ref: r.ref(n.id),
    "data-key": n.id,
    "aria-label": n.label,
    "aria-description": described(n) || void 0,
    "aria-selected": String(n.selected === true),
    "aria-expanded": branch ? String(s.open) : void 0,
    "data-action": tap ? sends2(tap) : void 0
  };
  return h("li", branch ? "tri br" : "tri", own5, row7, group3);
}
function step5(order2, i, key4) {
  if (key4 === "ArrowDown") return order2[i + 1];
  if (key4 === "ArrowUp") return order2[i - 1];
  if (key4 === "Home") return order2[0];
  if (key4 === "End") return order2[order2.length - 1];
  return null;
}
function typed3(order2, i, e) {
  if (e.key.length !== 1 || !e.key.trim() || e.ctrlKey || e.metaKey || e.altKey) return;
  const c = e.key.toLowerCase();
  return [...order2.slice(i + 1), ...order2.slice(0, i)].find((x) => x.node?.label.toLowerCase().startsWith(c));
}
function flipOf(key4, open2) {
  if (key4 === "ArrowRight" && open2 === false) return true;
  if (key4 === "ArrowLeft" && open2 === true) return false;
  return null;
}
function target(order2, byKey, r, e) {
  const i = order2.indexOf(r);
  const moved6 = step5(order2, i, e.key);
  if (moved6 !== null) return moved6;
  const next = order2[i + 1];
  if (e.key === "ArrowRight") return r.open === true && next?.parent === r.key ? next : void 0;
  if (e.key === "ArrowLeft") return r.parent == null ? void 0 : byKey.get(r.parent);
  return typed3(order2, i, e) ?? null;
}
function keys3(order2, byKey, focus, e) {
  const k = e.target instanceof HTMLElement ? e.target.dataset["key"] : void 0;
  const r = k != null && e.target instanceof HTMLLIElement ? byKey.get(k) : void 0;
  if (!r) return;
  const flip2 = flipOf(e.key, r.open);
  const to2 = target(order2, byKey, r, e);
  if (flip2 !== null) r.flip(flip2);
  else if (e.key === "Enter" || e.key === " ") r.run();
  else if (to2 === null) return;
  else focus(to2?.key);
  e.preventDefault();
}
function filterBox(search2, q, input4, set, clear) {
  return h(
    "div",
    "trf",
    null,
    svgIcon("search", "trsi"),
    h("input", "trq", { ref: input4, type: "search", value: q, placeholder: search2.placeholder ?? "", "aria-label": search2.placeholder || "Filter", onChange: (e) => set(e.target.value) }),
    h("button", "trx", { type: "button", "aria-label": "Clear filter", hidden: !q, onClick: clear }, "\xD7")
  );
}
function tree_({ b, hooks: hooks4 }) {
  const cx = useContext56(Cx);
  const [opened3, setOpened] = useState49({});
  const [q, setQ] = useState49(b.search?.value ?? "");
  const [at3, setAt] = useState49("");
  const [busy2, setBusy] = useState49();
  const lis = useRef49(/* @__PURE__ */ new Map());
  const want = useRef49(null);
  const live3 = useRef49({ cx, b });
  live3.current = { cx, b };
  const sender = useRef49(null);
  const send5 = sender.current ??= typing7((v) => {
    const { cx: cx2, b: b2 } = live3.current;
    return b2.search?.action ? cx2.act({ action: b2.search.action, block: b2.id, values: { q: v } }) : void 0;
  }, setBusy);
  const input4 = useRef49(null);
  useLayoutEffect24(() => {
    const k = want.current;
    want.current = null;
    if (k != null) lis.current.get(k)?.focus();
  });
  const focus = (k) => {
    if (k == null) return;
    setAt(k);
    lis.current.get(k)?.focus();
  };
  const load = (n, more) => typeof more === "string" ? void 0 : void cx.act({ action: more.action, block: b.id, values: { cursor: more.cursor, parent: n.id } });
  const flip2 = (n, open2) => {
    setOpened((o) => ({ ...o, [n.id]: open2 }));
    setAt(n.id);
    if ([...lis.current.values()].some((x) => x === document.activeElement)) want.current = n.id;
    if (b.toggle) void cx.act({ action: b.toggle, block: b.id, values: { id: n.id, open: open2 } });
    if (open2 && !n.children?.length && n.more != null) load(n, n.more);
  };
  const seen3 = treeSeen(b.nodes, q, (n) => opened3[n.id] ?? n.expanded === true);
  const order2 = entries2(seen3, cx, flip2, load);
  const cur = (order2.find((x) => x.key === at3) ?? order2.find((x) => x.node?.selected === true) ?? order2[0])?.key;
  const byKey = new Map(order2.map((x) => [x.key, x]));
  const ref3 = (k) => (e) => void (e ? lis.current.set(k, e) : lis.current.delete(k));
  const r = { b, cx, cur, byKey, ref: ref3, focus, flip: flip2 };
  const search2 = b.search;
  const set = (v) => (setQ(v), search2?.action ? send5.key(v) : void 0);
  const clear = () => {
    setQ("");
    if (search2?.action) send5.now("");
    input4.current?.focus();
  };
  const filter2 = search2 ? filterBox(search2, q, input4, set, clear) : null;
  const title3 = b.title ? h("div", "trh b-tree__title as-title-label", null, b.title) : null;
  const onKeyDown = (e) => keys3(order2, byKey, focus, e);
  const list5 = h("ul", "trl", { role: "tree", "aria-label": b.title || "Tree", "aria-busy": busy2 == null ? void 0 : String(busy2), hidden: !seen3.length, onKeyDown }, ...seen3.map((s, i) => item4(r, s, 1, i + 1, seen3.length)));
  const none2 = h("p", "empty tre", { role: "status", hidden: !!seen3.length }, treeEmpty(b));
  return h("div", b.density === "compact" ? "trw compact" : "trw", hooks4, title3, filter2, list5, none2);
}

// react/src/kinds/web.ts
var sandbox = "allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox";
var parsed = (src) => {
  try {
    return new URL(src, document.baseURI);
  } catch {
    return null;
  }
};
function web({ b, hooks: hooks4 }) {
  const url2 = parsed(b.src);
  const style = { height: `${b.height}px` };
  if (!url2 || !["http:", "https:"].includes(url2.protocol)) return h("div", "web", hooks4, h("div", "wf none", { style }, "This page can't be shown here."));
  const shown9 = b.src.replace(/^https?:[/]{2}/i, "").replace(/[?#].*$/, "").replace(/\/$/, "");
  const frame4 = h("iframe", "wf", { style, sandbox, allow: "", referrerPolicy: "no-referrer", loading: "lazy", title: shown9, src: url2.href });
  return h("div", "web", hooks4, frame4, h("div", "wm", null, h("span", "wu", null, shown9), h("a", "", out(url2.href), "open \u2197")));
}

// react/src/gen/views.ts
var views3 = { alert, boxplot, button, card, carousel, chart: chart2, chips: chips2, choice, command, composer, config, diagram, diff, editor, face, filter, form, gauge, heat, hero, hover_card: hoverCard, images, import: import_, keyrow, lines: lines2, list: list3, media: media2, message, modal: modal2, nav, pages, pagination, plot: plot2, prose, row: row4, run, scene, screen, secret: secret2, section: section2, sheet: modal2, sidebar, skeleton, stat, steps: steps2, table: table4, terminal, text: text4, timeline: timeline2, toast, tokens, tool, toolbar, tree: tree_, web };

// react/src/island.ts
import { createElement as createElement47, Suspense, useContext as useContext57, useLayoutEffect as useLayoutEffect25, useState as useState50 } from "react";
function Mark({ on }) {
  useLayoutEffect25(() => {
    on(true);
    return () => on(false);
  }, [on]);
  return null;
}
function Isle({ b, attrs }) {
  const cx = useContext57(Cx);
  const [live3, setLive] = useState50(false);
  const C = Object.prototype.hasOwnProperty.call(cx.islands, b.name) ? cx.islands[b.name] : void 0;
  const fallback = row6(b.fallback, cx);
  const id = b.id ?? "";
  const emit = (name, values4) => b.events?.includes(name) ? void cx.act({ action: name, block: id, values: values4 ?? {} }) : cx.report({ what: "dropped", block: id, event: name });
  const s = b.size;
  const ratio = s?.aspect ?? (s?.width && s.height ? `${s.width} / ${s.height}` : void 0);
  const style = { overflow: "hidden", aspectRatio: ratio, maxWidth: ratio && s?.width ? s.width : void 0 };
  const inner = C && createElement47(Boundary, { b, report: cx.report, fallback }, createElement47(Suspense, { fallback }, createElement47(Mark, { on: setLive }), createElement47(C, { props: b.props ?? {}, emit })));
  return h("div", "", { ...attrs, "data-fallback": C && live3 ? void 0 : "", style }, inner || fallback);
}

// react/src/block.ts
var isBlk2 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var core = (b) => Object.prototype.hasOwnProperty.call(hooks2, String(b["type"]));
var isIsland = (b) => b["type"] === "island" && typeof b["name"] === "string" && isBlk2(b["fallback"]);
var isFallback = (v) => isBlk2(v) && typeof v["title"] === "string";
function hooksOf(b, cx, fallback, cont = false, ahead = false, pane) {
  const t = String(b["type"]);
  const id = typeof b["id"] === "string" ? b["id"] : void 0;
  const v = core(b) ? hooks2[b.type].variant : null;
  return {
    className: `b${core(b) ? "" : " b-app"} b-${t}${cont ? " cont" : ""}${t === "message" && b["look"] === "group" && (b["role"] !== "system" || b["activity"] != null) && !ahead ? " run-end" : ""}`,
    "data-block": t,
    "data-id": id,
    "data-variant": v && b[v] != null ? String(b[v]) : void 0,
    "data-tone": typeof b["tone"] === "string" ? b["tone"] : void 0,
    "data-fallback": fallback ? "" : void 0,
    "data-pane": pane,
    hidden: id !== void 0 && cx.v.hidden.has(id) ? true : void 0,
    "aria-busy": id !== void 0 && cx.busy.has(id) ? true : void 0,
    role: role(b, t),
    "aria-label": named7(b, t)
  };
}
function row6(f, cx) {
  const tap = f.tap;
  const pressed5 = tap ? press(() => cx.tap(tap)) : null;
  const sub = f.subtitle != null ? h("span", "rs b-row__subtitle", null, f.subtitle) : null;
  return h("div", tap ? "row tap" : "row", pressed5, h("span", "rm", null, h("span", "rt b-row__title as-title-label", null, f.title), sub));
}
var said8 = (a, b) => b?.["type"] === "message" && a?.["type"] === "message" && a["role"] === b["role"] && a["name"] === b["name"];
var kids3 = (bs, join = true) => {
  const all = Array.isArray(bs) ? bs.filter(isBlk2) : [];
  const one = (b, i) => createElement48(Block, { key: typeof b["id"] === "string" ? b["id"] : `~${i}`, b, cont: said8(all[i - 1], b), ahead: said8(b, all[i + 1]) });
  const out2 = [];
  for (let i = 0; i < all.length; ) {
    const cur = all[i];
    if (!cur) break;
    const g = join ? buttonGroup(cur) : null;
    if (g && buttonGroup(all[i + 1]) === g) {
      let j = i + 1;
      while (j < all.length && buttonGroup(all[j]) === g) j += 1;
      const items = [];
      for (let k = i; k < j; k += 1) {
        const item5 = all[k];
        if (item5) items.push(one(item5, k));
      }
      out2.push(h("div", "b-btng", { key: `g:${g}:${i}`, role: "group", "aria-label": g }, ...items));
      i = j;
      continue;
    }
    out2.push(one(cur, i));
    i += 1;
  }
  return out2;
};
function Fallen({ b }) {
  const cx = useContext58(Cx);
  const f = b["fallback"] ?? { title: String(b["type"]) };
  return h("div", "", hooksOf(b, cx, true), isFallback(f) ? row6(f, cx) : null, ...kids3(b["blocks"]));
}
var Boundary = class extends Component {
  constructor() {
    super(...arguments);
    this.state = { threw: false };
  }
  static getDerivedStateFromError() {
    return { threw: true };
  }
  componentDidCatch(error) {
    this.props.report({ what: "threw", block: String(this.props.b["id"] ?? this.props.b["type"]), error });
  }
  componentDidUpdate(was) {
    if (was.b !== this.props.b && this.state.threw) this.setState({ threw: false });
  }
  render() {
    return this.state.threw ? this.props.fallback : this.props.children;
  }
};
var own3 = (t, b, attrs) => {
  const V = views3[t];
  return V ? createElement48(V, { b, hooks: attrs }) : void 0;
};
function Draw({ b, cont, ahead, pane }) {
  const cx = useContext58(Cx);
  if (isIsland(b)) return createElement48(Isle, { b, attrs: hooksOf(b, cx, false) });
  if (core(b)) return own3(b.type, b, hooksOf(b, cx, false, cont, ahead, pane)) ?? createElement48(Fallen, { b });
  const K = cx.kinds[String(b["type"])];
  const act3 = (a) => cx.act({ ...a, block: typeof b["id"] === "string" ? b["id"] : null });
  return K ? h("div", "", hooksOf(b, cx, false), createElement48(K, { block: { ...b, type: String(b["type"]) }, act: act3 })) : createElement48(Fallen, { b });
}
var Block = memo2(function Block2({ b, cont = false, ahead = false, pane }) {
  const cx = useContext58(Cx);
  return createElement48(Boundary, { b, report: cx.report, fallback: createElement48(Fallen, { b }) }, createElement48(Draw, { b, cont, ahead, pane }));
});

// react/src/command.ts
import { createElement as createElement49, Fragment as Fragment9, useEffect as useEffect28, useLayoutEffect as useLayoutEffect26, useRef as useRef50, useState as useState51 } from "react";
import { apple as apple4, pressed as pressed4 } from "./core.js";
var rows4 = (d3) => Array.from(d3.querySelectorAll(".mdb .row.tap"));
var field3 = (d3) => d3.querySelector('.mdb input[type="search"]');
var own4 = (d3) => d3.querySelector(".mdb .cmd .cmdq");
var moves2 = /* @__PURE__ */ new Map([
  ["ArrowDown", 1],
  ["ArrowUp", -1]
]);
function mark4(d3, at3) {
  const palette = !!own4(d3);
  d3.querySelector(".mdb")?.setAttribute("role", palette ? "presentation" : "listbox");
  d3.querySelector(".b-cmd__keys")?.toggleAttribute("hidden", palette);
  if (palette) return;
  const all = rows4(d3), f = field3(d3);
  all.forEach((r, i) => {
    r.id ||= `b-cmd-${i}`;
    r.setAttribute("role", "option");
    r.setAttribute("aria-selected", String(i === at3));
  });
  f?.setAttribute("role", "combobox");
  f?.setAttribute("aria-expanded", "true");
  const on = all[at3];
  if (!on) return f?.removeAttribute("aria-activedescendant");
  f?.setAttribute("aria-activedescendant", on.id);
  if (d3.open) on.scrollIntoView({ block: "nearest" });
}
function Palette({ p, c }) {
  const box4 = useRef50(null);
  const back2 = useRef50(null);
  const [at3, setAt] = useState51(0);
  const { cx, ask } = useCx(p, c.screen);
  const key4 = c.key ?? "mod+k";
  const label6 = c.label ?? c.screen.title ?? "Search";
  const close3 = () => {
    const d3 = box4.current;
    if (!d3?.open) return;
    d3.close();
    if (back2.current?.isConnected) back2.current.focus();
  };
  useEffect28(() => {
    const down = (e) => {
      const d3 = box4.current;
      if (!d3 || !pressed4(key4, e, apple4())) return;
      e.preventDefault();
      if (d3.open) return close3();
      back2.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setAt(0);
      d3.showModal();
      (own4(d3) ?? field3(d3) ?? rows4(d3)[0])?.focus();
    };
    addEventListener("keydown", down, true);
    return () => removeEventListener("keydown", down, true);
  }, [key4]);
  useEffect28(() => setAt(0), [c.screen]);
  useLayoutEffect26(() => {
    if (box4.current) mark4(box4.current, Math.max(0, Math.min(at3, rows4(box4.current).length - 1)));
  });
  const keys4 = (e) => {
    const d3 = e.currentTarget, by = moves2.get(e.key), all = rows4(d3);
    if (own4(d3)) return;
    if (by === void 0 && !(e.key === "Enter" && e.target === field3(d3))) return;
    e.preventDefault();
    e.stopPropagation();
    if (by !== void 0) setAt((a) => Math.max(0, Math.min(a + by, all.length - 1)));
    else all[Math.min(at3, all.length - 1)]?.click();
  };
  const clicked = (e) => {
    if (e.target === e.currentTarget || e.target instanceof Element && e.target.closest(".row.tap, .cmdo:not([aria-disabled=true])")) close3();
  };
  const head7 = h("header", "mdh", null, h("span", "mdt", null, label6), btn("\xD7", "mdx", void 0, void 0, { "aria-label": "close", onClick: close3 }));
  const body6 = h("div", "mdb", { id: "b-cmd-rows", role: "listbox", "aria-label": label6 }, createElement49(Cx.Provider, { value: cx }, ...kids3(c.screen.blocks)));
  const cancel = (e) => (e.preventDefault(), close3());
  const dialog = h("dialog", "md dlg b-cmd", { ref: box4, "aria-label": label6, "aria-modal": "true", onCancel: cancel, onClick: clicked, onKeyDownCapture: keys4 }, head7, body6, h("footer", "b-cmd__keys", null, "\u2191 \u2193 move \xB7 Enter runs \xB7 Esc closes"));
  return createElement49(Fragment9, null, dialog, ask);
}

// react/src/view.ts
var native = Object.keys(hooks3).filter((k) => Object.prototype.hasOwnProperty.call(views3, k));
var DARK = "(prefers-color-scheme: dark)";
var watch = (on) => {
  const m = matchMedia(DARK);
  m.addEventListener("change", on);
  return () => m.removeEventListener("change", on);
};
var toneVars = (tones) => tones ? Object.fromEntries(Object.entries(tones).map(([k, v]) => [`--tone-${k}`, v])) : void 0;
function BlocksView(p) {
  const last = useRef51(void 0);
  const screen2 = useMemo5(() => last.current = share(last.current, p.screen), [p.screen]);
  const { cx, ask } = useCx(p, screen2);
  const dark = useSyncExternalStore(watch, () => matchMedia(DARK).matches, () => false);
  const s = p.look?.[p.mode === "dark" || p.mode !== "light" && dark ? "dark" : "light"];
  const style = s ? { ...s.tokens, ...toneVars(s.tones), colorScheme: s["color-scheme"] } : void 0;
  return h("div", "b-view", { style }, createElement50(Cx.Provider, { value: cx }, createElement50(Block, { b: screen2 })), ask, p.command ? createElement50(Palette, { p, c: p.command }) : null);
}

// src/navigation.ts
var options2 = {
  paneSpacing: ["compact", "comfortable"],
  desktopRail: ["flush", "inset", "floating"],
  phoneBar: ["floating", "docked"],
  navSelection: ["fill", "marker"]
};
function navigationProps(style) {
  return checkedNavigation(style);
}
function checkedNavigation(config2) {
  const attrs = {};
  for (const [key4, values4] of Object.entries(options2)) {
    const value7 = config2[key4];
    if (typeof value7 === "string" && values4.some((v) => v === value7)) {
      attrs["data-" + key4.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())] = value7;
    }
  }
  return attrs;
}
export {
  Arrange,
  BlocksView,
  native,
  navigationProps
};
