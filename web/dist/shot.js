#!/usr/bin/env node
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target2, all) => {
  for (var name in all)
    __defProp(target2, name, { get: all[name], enumerable: true });
};
var __copyProps = (to2, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key4 of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to2, key4) && key4 !== except)
        __defProp(to2, key4, { get: () => from[key4], enumerable: !(desc = __getOwnPropDesc(from, key4)) || desc.enumerable });
  }
  return to2;
};
var __toESM = (mod, isNodeMode, target2) => (target2 = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target2, "default", { value: mod, enumerable: true }) : target2,
  mod
));

// src/gen/hooks.ts
var hooks, roles, names, finishes;
var init_hooks = __esm({
  "src/gen/hooks.ts"() {
    "use strict";
    hooks = {
      screen: { variant: null, parts: ["title", "badge", "figure", "actions"] },
      modal: { variant: "variant", parts: ["title", "actions"] },
      sheet: { variant: "variant", parts: ["title", "actions"] },
      section: { variant: null, parts: [] },
      list: { variant: null, parts: [] },
      row: { variant: "style", parts: ["title", "subtitle", "badge", "value", "figure", "actions"] },
      card: { variant: "kind", parts: ["title", "subtitle", "badge", "actions"] },
      choice: { variant: null, parts: [] },
      form: { variant: null, parts: [] },
      config: { variant: null, parts: [] },
      secret: { variant: null, parts: [] },
      run: { variant: null, parts: [] },
      button: { variant: "style", parts: ["actions"] },
      chips: { variant: null, parts: [] },
      stat: { variant: null, parts: ["value", "figure"] },
      text: { variant: "style", parts: [] },
      images: { variant: "size", parts: [] },
      web: { variant: null, parts: [] },
      diff: { variant: null, parts: [] },
      editor: { variant: null, parts: [] },
      scene: { variant: null, parts: [] },
      diagram: { variant: null, parts: ["title"] },
      composer: { variant: "look", parts: [] },
      lines: { variant: null, parts: [] },
      prose: { variant: null, parts: [] },
      hero: { variant: "layout", parts: ["title", "subtitle", "actions"] },
      media: { variant: null, parts: [] },
      nav: { variant: null, parts: [] },
      sidebar: { variant: null, parts: [] },
      island: { variant: null, parts: [] },
      table: { variant: null, parts: ["title"] },
      steps: { variant: null, parts: ["title"] },
      chart: { variant: null, parts: ["title"] },
      toast: { variant: null, parts: ["title"] },
      pages: { variant: null, parts: ["title"] },
      timeline: { variant: null, parts: ["title"] },
      import: { variant: null, parts: ["title"] },
      message: { variant: "role", parts: ["actions"] },
      tool: { variant: "state", parts: [] },
      boxplot: { variant: null, parts: ["title"] },
      heat: { variant: null, parts: ["title"] },
      plot: { variant: null, parts: ["title"] },
      glance: { variant: null, parts: ["title", "subtitle", "value", "figure"] },
      gauge: { variant: null, parts: ["title", "value"] },
      terminal: { variant: null, parts: ["title"] },
      face: { variant: null, parts: [] },
      keyrow: { variant: null, parts: [] },
      tokens: { variant: null, parts: [] },
      alert: { variant: null, parts: ["title", "actions"] },
      filter: { variant: null, parts: [] },
      skeleton: { variant: null, parts: [] },
      pagination: { variant: null, parts: [] },
      tree: { variant: null, parts: ["title"] },
      command: { variant: null, parts: [] },
      carousel: { variant: null, parts: [] },
      toolbar: { variant: null, parts: [] },
      hover_card: { variant: null, parts: ["title", "subtitle", "badge", "figure", "actions"] }
    };
    roles = { modal: "dialog", sheet: "dialog", section: "region", form: "form", config: "form", nav: "navigation", chart: "figure", plot: "figure", toast: "status", message: "article", sidebar: "navigation", heat: "figure", boxplot: "figure", glance: "status", terminal: "log", face: "img", keyrow: "toolbar", filter: "region", alert: "status", skeleton: "status", pagination: "navigation", carousel: "region", toolbar: "toolbar" };
    names = ["label", "title", "header", "question", "alt", "file", "command", "placeholder", "name"];
    finishes = ["surface", "tint", "button", "mark", "gauge", "kind-label", "header-label", "group-label", "section-label", "title-label", "button-label", "chip-label", "back-label", "said-label", "picked-label", "screen-label"];
  }
});

// src/core/kind/skeleton.ts
function skeletonBones(s) {
  const row8 = (cls) => ({ cls, kids: repeat(skeletonColumns(s), () => "skb") });
  switch (s.variant) {
    case "text":
      return lines(skeletonLines(s));
    case "card":
      return [{ cls: "skh", kids: ["skb skc", "skb skn", "skb skm"] }, ...lines(skeletonLines(s))];
    case "list":
      return repeat(skeletonRows(s), () => ({ cls: "skr", kids: ["skb skc", { cls: "skl", kids: ["skb skn", "skb sks"] }, "skb skm"] }));
    case "table":
      return [row8("skr skth"), ...repeat(skeletonRows(s), () => row8("skr"))];
    default:
      return ["skb"];
  }
}
var LOADING, skeletonName, LINES, skeletonLines, skeletonRows, skeletonColumns, skeletonClass, repeat, lines;
var init_skeleton = __esm({
  "src/core/kind/skeleton.ts"() {
    "use strict";
    LOADING = "Loading\u2026";
    skeletonName = (s) => s.label || LOADING;
    LINES = { text: 3, card: 2 };
    skeletonLines = (s) => s.lines ?? LINES[s.variant ?? ""] ?? 1;
    skeletonRows = (s) => s.rows ?? (s.variant === "table" ? 5 : 4);
    skeletonColumns = (s) => s.columns ?? 4;
    skeletonClass = (s) => ["sk", s.variant ?? "line", s.width ? `w-${s.width}` : "", s.height ? `h-${s.height}` : ""].filter(Boolean).join(" ");
    repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i));
    lines = (n) => repeat(n, (i) => n > 1 && i + 1 === n ? "skb skt last" : "skb skt");
  }
});

// src/gen/words.ts
var words;
var init_words = __esm({
  "src/gen/words.ts"() {
    "use strict";
    words = {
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
  }
});

// src/core/windowed.ts
var VIRTUAL_THRESHOLD, windowed;
var init_windowed = __esm({
  "src/core/windowed.ts"() {
    "use strict";
    VIRTUAL_THRESHOLD = 200;
    windowed = (virtualize, n) => virtualize ?? n > VIRTUAL_THRESHOLD;
  }
});

// src/core/gesture.ts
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
var WORDS, same;
var init_gesture = __esm({
  "src/core/gesture.ts"() {
    "use strict";
    WORDS = ["reorder", "move", "stretch", "edit", "draw", "remove"];
    same = (a2, b) => JSON.stringify(a2) === JSON.stringify(b);
  }
});

// src/core/kind/steps/play.ts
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
function storyMoods(b, [i, n]) {
  const steps4 = b.stories[i]?.steps ?? [];
  const out2 = new Map(steps4.flatMap((s) => (s.set ?? []).map((x) => [x.target, null])));
  for (const s of steps4.slice(0, n)) for (const x of s.set ?? []) out2.set(x.target, x.mood);
  return out2;
}
function storyLit(b, n) {
  let lit3;
  (b.captions ?? []).forEach((c, k) => {
    if (c.step <= n && (lit3 === void 0 || c.step >= (b.captions?.[lit3]?.step ?? 0))) lit3 = k;
  });
  return lit3;
}
function storyLine(b, [i, n]) {
  const s = b.stories[i];
  return s ? `${s.label}, step ${n} of ${s.steps.length}: ${s.steps[n - 1]?.label ?? ""}` : "";
}
function storyNext(b, [i, n]) {
  if (n < (b.stories[i]?.steps.length ?? 0)) return [i, n + 1];
  if (i + 1 < b.stories.length) return [i + 1, 1];
  return b.repeat === true ? [0, 1] : null;
}
function storyHides(b, s, id, hidden4) {
  if (!isStory(b) || id === void 0) return;
  for (const x of storyHidden(b, storyAt(b, s[id]))) hidden4.add(x);
}
var isStory, storyNamed, storyHeld;
var init_play = __esm({
  "src/core/kind/steps/play.ts"() {
    "use strict";
    isStory = (o) => o["type"] === "steps" && o["style"] === "play" && Array.isArray(o["stories"]);
    storyNamed = (b) => new Set(b.stories.flatMap((s) => s.steps.flatMap((x) => [...x.show ?? [], ...x.hide ?? []])));
    storyHeld = (b, [i, n]) => `${b.stories[i]?.id ?? ""}/${n}`;
  }
});

// src/core/eval.ts
function read(v) {
  if (Array.isArray(v)) return void 0;
  if (!rec(v)) return v;
  const keys5 = Object.keys(v);
  const k = keys5[0] ?? "";
  const a2 = v[k];
  const one = (x) => x === void 0 ? UNKNOWN : { [k]: x };
  const list6 = (n) => {
    if (!Array.isArray(a2) || n !== void 0 && a2.length !== n) return UNKNOWN;
    const xs = a2.map(read);
    return xs.includes(void 0) ? UNKNOWN : { [k]: xs };
  };
  if (keys5.length !== 1) return UNKNOWN;
  if (k === "get") return typeof a2 === "string" ? v : UNKNOWN;
  if (k === "not" || k === "len") return one(read(a2));
  if (k === "all" || k === "any" || k === "cat") return list6();
  if (own(PAIRS, k)) return list6(PAIRS[k]);
  if (k === "is" && rec(a2) && typeof a2["pattern"] === "string" && "value" in a2) {
    const x = read(a2["value"]);
    return x === void 0 ? UNKNOWN : { is: { value: x, pattern: a2["pattern"] } };
  }
  return UNKNOWN;
}
function sound(e) {
  if (!rec(e)) return true;
  const [k = "", a2] = Object.entries(e)[0] ?? [];
  if (k === "?") return false;
  if (k === "is") return rec(a2) && PATTERNS.includes(String(a2["pattern"])) && sound(a2["value"]);
  return Array.isArray(a2) ? a2.every(sound) : k === "get" || sound(a2);
}
function before(a2, b) {
  const [x, y] = [points(a2), points(b)];
  const i = x.findIndex((c, j) => c !== y[j]);
  return i < 0 ? x.length < y.length : i < y.length && (x[i] ?? 0) < (y[i] ?? 0);
}
function email(s) {
  const at5 = s.indexOf("@");
  if (at5 < 0) return false;
  const [user, host] = [s.slice(0, at5), s.slice(at5 + 1)];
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
  const [k = "", a2] = Object.entries(e)[0] ?? [];
  const xs = (Array.isArray(a2) ? a2 : [a2]).map((x2) => k === "is" ? null : ev(x2, s));
  const [x = null, y = null] = xs;
  const n = typeof x === "number" && typeof y === "number" ? { x, y } : void 0;
  const flags = xs.map(flag);
  switch (k) {
    case "get":
      return typeof a2 === "string" && own(s, a2) ? s[a2] ?? null : null;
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
      return rec(a2) ? is(ev(a2["value"], s), a2["pattern"]) : null;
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
function view(screen3, s) {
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
    for (const a2 of acts(b)) {
      const k = actionOf(a2);
      if (k !== void 0 && holds(a2["enabled"], s) === false) v.acts.add(k);
    }
    for (const i of [b, ...list(b["items"])]) {
      const k = rec(i["value"]) ? i["value"]["get"] : void 0;
      if (typeof k === "string") v.values[k] = text(own(s, k) ? s[k] ?? null : null);
    }
    kids(b).forEach(walk);
  };
  if (rec(screen3)) walk(screen3);
  return v;
}
var own, rec, UNKNOWN, PAIRS, PATTERNS, flag, or, num, text, blank, trim, points, list, trackDetails, trackActs, openParentId, kids, named, actionOf, acts, plain, lit, find;
var init_eval = __esm({
  "src/core/eval.ts"() {
    "use strict";
    init_gesture();
    init_play();
    own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    rec = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
    UNKNOWN = { "?": null };
    PAIRS = { eq: 2, lt: 2, has: 2, add: 2, sub: 2, mul: 2, div: 2, pick: 3 };
    PATTERNS = ["filled", "email", "url", "number"];
    flag = (l) => l === null ? false : typeof l === "boolean" ? l : void 0;
    or = (b) => b ?? null;
    num = (f) => Number.isFinite(f) ? f : null;
    text = (l) => l === null ? "" : String(l);
    blank = /\p{White_Space}/u;
    trim = (s) => s.replace(/^\p{White_Space}+|\p{White_Space}+$/gu, "");
    points = (s) => Array.from(s, (c) => c.codePointAt(0) ?? 0);
    list = (v) => Array.isArray(v) ? v.filter(rec) : [];
    trackDetails = (ts) => ts.flatMap((r) => [...list(r["detail"]), ...trackDetails(list(r["children"]))]);
    trackActs = (ts) => ts.flatMap((r) => [...list(r["actions"]), ...WORDS.map((w2) => r[w2]).filter(rec), ...trackActs(list(r["children"]))]);
    openParentId = (ts) => {
      for (const r of ts) {
        if (list(r["children"]).length > 0 && rec(r["fold"]) && r["fold"]["open"] === true && typeof r["id"] === "string") return r["id"];
      }
      return null;
    };
    kids = (b) => [...list(b["blocks"]), ...list(b["rows"]), ...list(b["cells"]), ...b["type"] === "row" ? [] : list(b["buttons"]), ...[...list(b["rounds"]), ...list(b["items"])].flatMap((r) => list(r["blocks"])), ...b["type"] === "row" ? list(b["detail"]) : [], ...trackDetails(list(b["tracks"]))];
    named = (b) => [...list(b["fields"]), ...list(b["groups"]).flatMap((g) => list(g["fields"]))].filter((f) => typeof f["name"] === "string");
    actionOf = (a2) => {
      const k = a2["action"] ?? (rec(a2["tap"]) ? a2["tap"]["action"] : void 0);
      return typeof k === "string" ? k : void 0;
    };
    acts = (b) => {
      const foot3 = rec(b["footer"]) ? [...list(b["footer"]["actions"]), ...rec(b["footer"]["primary"]) ? [b["footer"]["primary"]] : []] : [];
      const all = [...list(b["actions"]), ...list(b["swipe"]), ...list(b["menu"]), ...b["type"] === "row" ? list(b["buttons"]) : [], ...list(b["footer"]).flatMap((f) => list(f["menu"])), ...foot3, ...trackActs(list(b["tracks"])), ...[b["button"], ...WORDS.map((w2) => b[w2])].filter(rec)];
      return [...all, ...all.flatMap((a2) => list(a2["menu"]))];
    };
    plain = (v) => v === null || typeof v === "boolean" || typeof v === "number" || typeof v === "string" ? v : null;
    lit = (_field, held6) => Array.isArray(held6) ? held6.length || null : plain(held6);
    find = (b, id) => b["id"] === id ? b : kids(b).reduce((got, c) => got ?? find(c, id), void 0);
  }
});

// src/core/kind/emoji.ts
var quickEmoji, groups, pair, emojiGroups, names2, emojiName, emojiFound;
var init_emoji = __esm({
  "src/core/kind/emoji.ts"() {
    "use strict";
    quickEmoji = ["\u{1F44D}", "\u2764\uFE0F", "\u{1F602}", "\u{1F389}", "\u{1F62E}", "\u{1F64F}"];
    groups = [
      ["Smileys & people", "\u{1F600} grinning face|\u{1F603} grinning face with big eyes|\u{1F604} grinning face with smiling eyes|\u{1F601} beaming face with smiling eyes|\u{1F606} grinning squinting face|\u{1F979} face holding back tears|\u{1F605} grinning face with sweat|\u{1F923} rolling on the floor laughing|\u{1F602} face with tears of joy|\u{1F642} slightly smiling face|\u{1F609} winking face|\u{1F60A} smiling face with smiling eyes|\u{1F607} smiling face with halo|\u{1F970} smiling face with hearts|\u{1F60D} smiling face with heart-eyes|\u{1F929} star-struck|\u{1F618} face blowing a kiss|\u{1F60B} face savoring food|\u{1F61B} face with tongue|\u{1F914} thinking face|\u{1FAE1} saluting face|\u{1F917} smiling face with open hands|\u{1F610} neutral face|\u{1F636} face without mouth|\u{1F644} face with rolling eyes|\u{1F60F} smirking face|\u{1F634} sleeping face|\u{1F913} nerd face|\u{1F60E} smiling face with sunglasses|\u{1F973} partying face|\u{1F60C} relieved face|\u{1F92F} exploding head|\u{1F62D} loudly crying face|\u{1F62E} face with open mouth|\u{1F622} crying face|\u{1F621} enraged face|\u{1F44D} thumbs up|\u{1F44E} thumbs down|\u{1F44F} clapping hands|\u{1F64C} raising hands|\u{1F64F} folded hands|\u{1F44B} waving hand|\u{1F4AA} flexed biceps|\u{1F440} eyes"],
      ["Animals & nature", "\u{1F436} dog face|\u{1F431} cat face|\u{1F98A} fox|\u{1F43B} bear|\u{1F43C} panda|\u{1F438} frog|\u{1F435} monkey face|\u{1F984} unicorn|\u{1F41D} honeybee|\u{1F98B} butterfly|\u{1F331} seedling|\u{1F338} cherry blossom|\u{1F33B} sunflower|\u{1F308} rainbow|\u2600\uFE0F sun|\u{1F319} crescent moon"],
      ["Food & drink", "\u2615 hot beverage|\u{1F355} pizza|\u{1F354} hamburger|\u{1F32E} taco|\u{1F363} sushi|\u{1F369} doughnut|\u{1F36A} cookie|\u{1F382} birthday cake|\u{1F34E} red apple|\u{1F34C} banana|\u{1F353} strawberry|\u{1F951} avocado|\u{1F37F} popcorn|\u{1F37A} beer mug|\u{1F377} wine glass|\u{1F942} clinking glasses"],
      ["Activities", "\u{1F389} party popper|\u{1F38A} confetti ball|\u{1F388} balloon|\u{1F381} wrapped gift|\u{1F3C6} trophy|\u{1F947} 1st place medal|\u26BD soccer ball|\u{1F3AE} video game"],
      ["Objects", "\u{1F4A1} light bulb|\u{1F4CC} pushpin|\u{1F4CE} paperclip|\u{1F512} locked|\u{1F511} key|\u{1F6E0}\uFE0F hammer and wrench|\u{1F4BB} laptop|\u{1F680} rocket"],
      ["Symbols", "\u2764\uFE0F red heart|\u{1F4AF} hundred points|\u{1F525} fire|\u2728 sparkles|\u2B50 star|\u2705 check mark button|\u274C cross mark|\u26A0\uFE0F warning|\u2753 red question mark|\u2795 plus"]
    ];
    pair = (s) => {
      const at5 = s.indexOf(" ");
      return [s.slice(0, at5), s.slice(at5 + 1)];
    };
    emojiGroups = groups.map(([name, all]) => ({ name, emoji: all.split("|").map(pair) }));
    names2 = new Map(emojiGroups.flatMap((g) => g.emoji));
    emojiName = (e) => names2.get(e) ?? "";
    emojiFound = (q) => {
      const k = q.trim().toLowerCase();
      if (!k) return emojiGroups;
      return emojiGroups.map((g) => ({ name: g.name, emoji: g.emoji.filter(([e, n]) => n.includes(k) || e === k) })).filter((g) => g.emoji.length > 0);
    };
  }
});

// src/gen/schemes.ts
var defaultPair, defaultStyle, rules, curves, cases, drawn, proseBounds, termColours, seriesNames, icons;
var init_schemes = __esm({
  "src/gen/schemes.ts"() {
    "use strict";
    defaultPair = {
      "dark": {
        "label": "Default dark",
        "color-scheme": "dark",
        "tokens": {
          "--bg": "#161616",
          "--card": "#1f1f1f",
          "--edge": "#3a3a3a",
          "--line": "#2a2a2a",
          "--scrim": "#00000099",
          "--fg": "#ececec",
          "--mute": "#a3a3a3",
          "--l": "#d6d6d6",
          "--link": "#d6d6d6",
          "--g": "#769672",
          "--a": "#c5a370",
          "--r": "#bb776e",
          "--p": "#a295bb",
          "--c": "#6da1a5",
          "--fk-l": "#d6d6d6",
          "--fk-p": "#b8abce",
          "--fk-c": "#8ab9bc",
          "--fk-g": "#9bb996",
          "--fk-a": "#d1b184"
        }
      },
      "light": {
        "label": "Default light",
        "color-scheme": "light",
        "tokens": {
          "--bg": "#f6f6f6",
          "--card": "#ffffff",
          "--edge": "#d0d0d0",
          "--line": "#e4e4e4",
          "--scrim": "#0000004d",
          "--fg": "#1c1c1c",
          "--mute": "#5e5e5e",
          "--l": "#3d3d3d",
          "--link": "#3d3d3d",
          "--g": "#547850",
          "--a": "#927236",
          "--r": "#a75953",
          "--p": "#74678e",
          "--c": "#3c797d",
          "--fk-l": "#3d3d3d",
          "--fk-p": "#64597c",
          "--fk-c": "#31666a",
          "--fk-g": "#456642",
          "--fk-a": "#775d2c"
        }
      }
    };
    defaultStyle = {
      "--build": "200ms",
      "--dot": "transparent",
      "--dot-gap": "16px",
      "--dot-size": "2px",
      "--ease": "cubic-bezier(0.2, 0, 0, 1)",
      "--enter": "160ms",
      "--radius": "12px",
      "--rise": "8px",
      "--seam": "2px",
      "--settle": "160ms",
      "--stagger": "40ms"
    };
    rules = {
      type: { "default": ':root{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}', "mono": ":root{font-family:var(--font-code,ui-monospace,SFMono-Regular,Menlo,monospace)}", "serif": ":root{font-family:ui-serif,Georgia,Cambria,serif}", "inter": ':root{font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-feature-settings:"cv11";-webkit-font-smoothing:antialiased}:is(h1,h2,h3,.b-screen__title,.st b,.sdh .sdl){font-weight:600;letter-spacing:-.011em}.rt{font-weight:500}' },
      figures: { "tabular": "", "default": ".b-stat,.b-table,.b-lines,.b-chart{font-variant-numeric:normal}" },
      page: { "plain": "", "dots": ":root{--dot:var(--edge)}html{background:conic-gradient(from 90deg at calc(100% - var(--dot-size)) calc(100% - var(--dot-size)),var(--dot) 25%,transparent 0) 0 0/var(--dot-gap) var(--dot-gap),var(--bg)}" },
      current: { "bar": "", "fill": '.sd{--icon:16px}.sdp{border-right-color:transparent}:is(.sdh,.sdf,.sdgr+.sdgr){border-color:transparent}.sdgt{color:var(--mute);font-size:var(--fs-meta);font-weight:500}.sdk{color:var(--fg);font-weight:500}.sdk:hover{background:var(--line)}.sdi{color:var(--mute)}.sdk:is([aria-current=page],.in) .sdi{color:var(--fg)}img.sdi{width:var(--icon);height:var(--icon)}.sdk[aria-current=page],.sd[data-side=rail] .sdk.in,.sdtb .sdk:is(.in,[aria-expanded=true]){box-shadow:none;background:var(--edge);color:var(--fg);font-weight:500}.sdk .tag{border:0;padding:0;background:none;color:var(--mute);font-size:var(--fs-meta);font-weight:500}.sdk[aria-current=page] .tag,.sd[data-side=rail] .sdk.in .tag,.sdtb .sdk:is(.in,[aria-expanded=true]) .tag{color:var(--fg)}.sdk .tag.bad::before{content:"";display:inline-block;width:6px;height:6px;margin-right:5px;border-radius:50%;background:var(--r);vertical-align:1px}.chips{gap:var(--s2);padding:0}.chips button{padding:0 var(--s3);border:0;background:none;color:var(--mute);font-weight:500}:root{--tab-mark:none;--tab-fill:var(--edge)}.chips button.on{box-shadow:none;background:var(--edge);color:var(--fg)}button.st[aria-pressed=true]{box-shadow:none;background:var(--edge);border-color:var(--edge);color:var(--fg)}button.st[aria-pressed=true] :is(.m,small){color:var(--fg)}@media (min-width:600px){.sdk{min-height:28px;gap:var(--s2);padding:0 var(--s2);font-size:13px}.sdgr{padding:var(--s1) 0}.sdgr+.sdgr{margin-top:var(--s3)}.sdgt{padding:var(--s1) var(--s2);min-height:0;font-size:12px}.sd[data-side=rail] .sdk .tag{position:static}}' },
      frames: { "line": "", "fill": ':is(.as-surface,.sp,.pg,.im,.tm,.dcs,.mkbar,.rdb,.st){border-color:transparent;box-shadow:none}.sdtb{border-color:transparent}.st{background:var(--card)}.stats{gap:var(--s1);margin-inline:var(--s3)}.list{gap:0}.list>:is(.row,.rw){background:linear-gradient(var(--line),var(--line)) 50% 100%/calc(100% - 2 * var(--s3)) 1px no-repeat;border:0;box-shadow:none}.list>:is(.row,.rw):last-child{background:none}.list>.row.tap:hover{background:var(--card)}.list>.row[aria-current=page]{background:var(--edge)}.sh{color:var(--mute);font-size:var(--fs-meta);font-weight:500}.sec>.sh{margin:var(--s4) 0 var(--s1);padding:0 var(--s3)}.sec>.sh:has(>.sf){margin:0 0 var(--s2);padding:0}.sec>.sh:has(>.sf[aria-expanded=false]){margin:0}.sf{padding:var(--s2) var(--s3);background:var(--card);border:0;border-radius:var(--radius);color:var(--fg);font-size:var(--fs);font-weight:500}.sf>.as-header-label{font-size:var(--fs);font-weight:500}.sec:has(>.sh>.sf[aria-expanded=false])+.sec:has(>.sh>.sf),.sec:has(>.sh>.sf[aria-expanded=false])+form[hidden]+.sec:has(>.sh>.sf){margin-top:var(--s2)}@media (hover:hover){.sf:hover{background:color-mix(in oklab,var(--fg) var(--hover),var(--card))}}.list>.row{gap:10px;padding:0 var(--s3)}.rm{flex:0 1 auto;flex-wrap:nowrap;gap:0 10px}.rt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rs{flex-basis:auto;flex-shrink:0}:is(.rs,.rs.bad,.rs.warn,.rv){color:var(--mute);font-size:var(--fs-meta)}.list>.row[aria-current=page] :is(.rk,.rs,.rs.bad,.rs.warn,.rv){color:var(--fg)}.rv{margin-right:auto;font-variant-numeric:tabular-nums}.rv::before{content:"\xB7";margin-right:10px}.rsg{width:16px;height:16px}.rsg .gl{display:block;box-sizing:border-box;width:13px;height:13px;padding:2px;border:1.5px solid var(--mute);border-radius:50%;font-size:0;background-clip:content-box}.rsg.working .gl{border-color:var(--g);background:conic-gradient(var(--g) 0 50%,transparent 0) content-box}.rsg.needs .gl{border-color:var(--a);background:var(--a) content-box;padding:3px}.rsg.fail .gl{border-color:var(--r);padding:1px;background:linear-gradient(45deg,transparent 42%,var(--r) 42% 58%,transparent 58%) content-box,linear-gradient(-45deg,transparent 42%,var(--r) 42% 58%,transparent 58%) content-box}.rsg.done .gl{background:conic-gradient(var(--mute) 0 75%,transparent 0) content-box}.rsg.merged .gl{border-color:var(--l)}.rsg.idle .gl{border-style:dashed}.st .m{color:var(--mute)}:is(.st.warn,.st.bad):not(.has-fig) .m::before{content:"";display:inline-block;width:7px;height:7px;margin-right:6px;border-radius:50%;background:var(--a);vertical-align:1px}.st.bad:not(.has-fig) .m::before{background:var(--r)}@media (max-width:599px){.list>.row{padding:var(--s2) var(--s3)}.rm{flex:1 1 auto;flex-wrap:wrap;gap:2px var(--s2)}.rs{flex-basis:100%}.rv{margin:0}.rv::before{content:none}.rsg{align-self:flex-start;margin-top:4px}}' },
      corners: { "nested": "", "one": ":root{--r-row:var(--radius);--r-pill:var(--radius)}" },
      sizes: { "readable": "", "fit": ":root{--fs:13px;--fs-meta:11px;--hit:44px;--ctl:28px;--st-basis:0;--pitch-sm:32px;--bh-sm:28px}@media (max-width:599px){:root{--ctl:44px}.scr>.tabh:not(.float){margin:var(--s3) 0 var(--s2);padding:0 var(--s2)}.scr>.tabh:not(.float)>.b-screen__title{font-weight:400;letter-spacing:normal}}.st{flex:1 1 0;min-width:max-content;flex-direction:column;flex-wrap:nowrap;align-items:stretch;gap:0;padding:var(--s2)}.st b{font-size:var(--fs);line-height:normal}.st :is(.m,.spark){flex-basis:auto}.spark{height:var(--s3);margin-top:0}" },
      surface: { "glass": ":root{--glass-tint:color-mix(in oklab,var(--card) 92%,transparent);--glass-blur:none;--glass-rim:light-dark(color-mix(in oklab,var(--fg) 10%,transparent),color-mix(in oklab,var(--fg) 16%,transparent));--glass-shine:light-dark(color-mix(in oklab,var(--paper) 75%,transparent),color-mix(in oklab,var(--paper) 20%,transparent));--glass-lift:0 12px 32px light-dark(rgb(0 0 0/.1),rgb(0 0 0/.42))}@supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){:root{--glass-tint:color-mix(in oklab,var(--card) 78%,transparent);--glass-blur:blur(20px) saturate(160%)}.tabh:not(.float){background:color-mix(in oklab,var(--bg) 78%,transparent);-webkit-backdrop-filter:var(--glass-blur);backdrop-filter:var(--glass-blur)}}@media (prefers-reduced-transparency:reduce){:root{--glass-tint:var(--card);--glass-blur:none;--glass-rim:var(--edge);--glass-shine:transparent;--glass-lift:0 4px 12px light-dark(rgb(0 0 0/.08),rgb(0 0 0/.28))}.tabh:not(.float){background:var(--bg)}}:is(.cmp .cpr,.sdtb,.fd.sr.solo .sb,.sfind>.sb,.tabh>:is(button,a.btn):not(.primary),.sha>.b-screen__actions,.tabh.float>.b-screen__title,.mdh .mdx,.mdp>button,.mnu,dialog.md,.tst,.scr-rnd,.scr-pill,.scr-call,.scr-jump){background:var(--glass-tint);border:1px solid var(--glass-rim);box-shadow:inset 0 1px 0 var(--glass-shine),var(--glass-lift);-webkit-backdrop-filter:var(--glass-blur);backdrop-filter:var(--glass-blur)}:is(.cmp .cpr,.sdtb,.fd.sr.solo .sb,.sfind>.sb,.tabh>:is(button,a.btn):not(.primary),.sha>.b-screen__actions,.tabh.float>.b-screen__title,.mdh .mdx,.mdp>button,.cmp .cpr>button,.mdf>button,.sdtb .sdk,.scr-jump){border-radius:var(--r-pill,999px)}.tabh>:is(button,a.btn):not(.primary){min-width:var(--hit);min-height:var(--hit);color:var(--fg);font-size:var(--fs-input)}.tabh:not(.float)>:is(button,a.btn):not(.primary,.sfo){padding:0 var(--s3)}.mdh .mdx{min-width:var(--hit);min-height:var(--hit);padding:0}.tabh:not(.float){padding-bottom:var(--s1);border-bottom:1px solid var(--line)}.tabh:not(.float)>.b-screen__title,.scr>.tabh:not(.float)>.b-screen__title{display:inline-flex;align-items:center;min-height:var(--hit);padding:0;font-size:calc(var(--fs) * 1.25);font-weight:600;letter-spacing:-.02em;line-height:1.15}.tabh>[role=img]~.tw.b-screen__title.as-screen-label{display:block;padding:0;border:0;background:none;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;line-height:var(--hit)}.fd.sr.solo .fl{display:block}.form:has(>.fd.sr.solo){position:sticky;top:calc(var(--hit) + var(--s4) + var(--s1));z-index:1;background:transparent;border:0;box-shadow:none}:is(.cmp .cpr>button:not(.primary),.mdf>.mdc,.sdtb .sdk[aria-current=page],.sdtb .sdk:is(.in,[aria-expanded=true])){background:light-dark(color-mix(in oklab,var(--fg) 6%,transparent),color-mix(in oklab,var(--fg) 12%,transparent));border:1px solid var(--glass-rim);box-shadow:inset 0 1px 0 var(--glass-shine);color:var(--fg)}.mdf>button{min-height:var(--hit);padding:0 var(--s4)}.mdf>.mdo:not(.bad){color:var(--bg);background:var(--l);font-weight:600}", "dashed": ".as-surface{border-style:dashed}", "solid": ".as-surface{border-width:2px}" },
      fills: { "tint": "", "outline": ".as-tint{background:none;color:var(--l);box-shadow:inset 0 0 0 1px var(--l)}.itile:not(.bare){background:transparent;border-color:var(--it-ink)}", "solid": ".itile:not(.bare){background:var(--it-ink);border-color:transparent;color:var(--bg)}" },
      buttons: { "filled": "", "plain": "button.primary,a.btn.primary{background:none;color:var(--l);padding:0 1ch;font-weight:inherit}", "pill": "button,a.btn{border-radius:999px}:root{--r-btn:var(--r-pill,999px)}" },
      marks: { "symbols": "", "text": ".as-mark{width:auto;font-size:0}.as-mark::after{content:attr(data-mark);font-size:var(--fs-meta)}" },
      sections: { "title": "", "quiet": ".as-header-label{font-size:var(--fs-meta);font-weight:400}.as-section-label{font-size:var(--fs-meta);font-weight:400}" }
    };
    curves = { "standard": "cubic-bezier(0.2, 0, 0, 1)", "calm": "cubic-bezier(0.4, 0, 0.2, 1)", "bouncy": "cubic-bezier(0.34, 1.3, 0.64, 1)", "spring": "linear(0, 0.042, 0.141, 0.267, 0.399, 0.526, 0.639, 0.735, 0.813, 0.875, 0.922, 0.957, 0.981, 0.997, 1.007, 1.012, 1.015, 1.015, 1.014, 1.012, 1)" };
    cases = { "as-is": "none", "lower": "lowercase", "upper": "uppercase" };
    drawn = { "header": ".as-header-label", "section": ".as-section-label", "title": ".as-title-label", "button": ".as-button-label", "chip": ".as-chip-label", "picked": ".as-picked-label", "screen": ".as-screen-label" };
    proseBounds = { size: [0.75, 2], leading: [1.15, 2.2], flow: [0.25, 2] };
    termColours = ["--bg", "--r", "--g", "--a", "--link", "--p", "--c", "--fg", "--mute", "--r", "--g", "--a", "--link", "--p", "--c", "--fg", "#000000", "#00005f", "#000087", "#0000af", "#0000d7", "#0000ff", "#005f00", "#005f5f", "#005f87", "#005faf", "#005fd7", "#005fff", "#008700", "#00875f", "#008787", "#0087af", "#0087d7", "#0087ff", "#00af00", "#00af5f", "#00af87", "#00afaf", "#00afd7", "#00afff", "#00d700", "#00d75f", "#00d787", "#00d7af", "#00d7d7", "#00d7ff", "#00ff00", "#00ff5f", "#00ff87", "#00ffaf", "#00ffd7", "#00ffff", "#5f0000", "#5f005f", "#5f0087", "#5f00af", "#5f00d7", "#5f00ff", "#5f5f00", "#5f5f5f", "#5f5f87", "#5f5faf", "#5f5fd7", "#5f5fff", "#5f8700", "#5f875f", "#5f8787", "#5f87af", "#5f87d7", "#5f87ff", "#5faf00", "#5faf5f", "#5faf87", "#5fafaf", "#5fafd7", "#5fafff", "#5fd700", "#5fd75f", "#5fd787", "#5fd7af", "#5fd7d7", "#5fd7ff", "#5fff00", "#5fff5f", "#5fff87", "#5fffaf", "#5fffd7", "#5fffff", "#870000", "#87005f", "#870087", "#8700af", "#8700d7", "#8700ff", "#875f00", "#875f5f", "#875f87", "#875faf", "#875fd7", "#875fff", "#878700", "#87875f", "#878787", "#8787af", "#8787d7", "#8787ff", "#87af00", "#87af5f", "#87af87", "#87afaf", "#87afd7", "#87afff", "#87d700", "#87d75f", "#87d787", "#87d7af", "#87d7d7", "#87d7ff", "#87ff00", "#87ff5f", "#87ff87", "#87ffaf", "#87ffd7", "#87ffff", "#af0000", "#af005f", "#af0087", "#af00af", "#af00d7", "#af00ff", "#af5f00", "#af5f5f", "#af5f87", "#af5faf", "#af5fd7", "#af5fff", "#af8700", "#af875f", "#af8787", "#af87af", "#af87d7", "#af87ff", "#afaf00", "#afaf5f", "#afaf87", "#afafaf", "#afafd7", "#afafff", "#afd700", "#afd75f", "#afd787", "#afd7af", "#afd7d7", "#afd7ff", "#afff00", "#afff5f", "#afff87", "#afffaf", "#afffd7", "#afffff", "#d70000", "#d7005f", "#d70087", "#d700af", "#d700d7", "#d700ff", "#d75f00", "#d75f5f", "#d75f87", "#d75faf", "#d75fd7", "#d75fff", "#d78700", "#d7875f", "#d78787", "#d787af", "#d787d7", "#d787ff", "#d7af00", "#d7af5f", "#d7af87", "#d7afaf", "#d7afd7", "#d7afff", "#d7d700", "#d7d75f", "#d7d787", "#d7d7af", "#d7d7d7", "#d7d7ff", "#d7ff00", "#d7ff5f", "#d7ff87", "#d7ffaf", "#d7ffd7", "#d7ffff", "#ff0000", "#ff005f", "#ff0087", "#ff00af", "#ff00d7", "#ff00ff", "#ff5f00", "#ff5f5f", "#ff5f87", "#ff5faf", "#ff5fd7", "#ff5fff", "#ff8700", "#ff875f", "#ff8787", "#ff87af", "#ff87d7", "#ff87ff", "#ffaf00", "#ffaf5f", "#ffaf87", "#ffafaf", "#ffafd7", "#ffafff", "#ffd700", "#ffd75f", "#ffd787", "#ffd7af", "#ffd7d7", "#ffd7ff", "#ffff00", "#ffff5f", "#ffff87", "#ffffaf", "#ffffd7", "#ffffff", "#080808", "#121212", "#1c1c1c", "#262626", "#303030", "#3a3a3a", "#444444", "#4e4e4e", "#585858", "#626262", "#6c6c6c", "#767676", "#808080", "#8a8a8a", "#949494", "#9e9e9e", "#a8a8a8", "#b2b2b2", "#bcbcbc", "#c6c6c6", "#d0d0d0", "#dadada", "#e4e4e4", "#eeeeee"];
    seriesNames = ["blue", "teal", "green", "olive", "amber", "orange", "red", "rose", "purple", "indigo", "brown", "slate"];
    icons = { "arrow-down": [{ "line": [[8, 2.25], [8, 13.5]] }, { "line": [[3.75, 9.25], [8, 13.5], [12.25, 9.25]] }], "chat": [{ "rect": { "x": 2.25, "y": 2.75, "w": 11.5, "h": 8.5, "r": 3 } }, { "line": [[5, 11.25], [3.5, 13.75], [8, 11.25]] }], "chevron-down": [{ "line": [[2.75, 5.75], [8, 11], [13.25, 5.75]] }], "chevron-left": [{ "line": [[10.25, 2.75], [5, 8], [10.25, 13.25]] }], "folder": [{ "shape": [[2.25, 3.25], [6.25, 3.25], [7.75, 4.75], [13.75, 4.75], [13.75, 12.75], [2.25, 12.75]] }], "gate": [{ "shape": [[8, 1.75], [13.25, 3.75], [13.25, 8], [11.75, 11.25], [8, 14.25], [4.25, 11.25], [2.75, 8], [2.75, 3.75]] }, { "line": [[5.5, 8], [7.25, 9.75], [10.5, 6.5]] }], "gauge": [{ "line": [[2.25, 11.5], [2.69, 9.3], [3.93, 7.43], [5.8, 6.19], [8, 5.75], [10.2, 6.19], [12.07, 7.43], [13.31, 9.3], [13.75, 11.5]] }, { "line": [[8, 11.5], [10.5, 8.5]] }], "gear": [{ "circle": { "x": 8, "y": 8, "r": 2 } }, { "circle": { "x": 8, "y": 8, "r": 4.5 } }, { "line": [[8, 1.75], [8, 3.25]] }, { "line": [[8, 12.75], [8, 14.25]] }, { "line": [[1.75, 8], [3.25, 8]] }, { "line": [[12.75, 8], [14.25, 8]] }, { "line": [[3.6, 3.6], [4.65, 4.65]] }, { "line": [[11.35, 11.35], [12.4, 12.4]] }, { "line": [[3.6, 12.4], [4.65, 11.35]] }, { "line": [[11.35, 4.65], [12.4, 3.6]] }], "globe": [{ "circle": { "x": 8, "y": 8, "r": 5.75 } }, { "line": [[2.25, 8], [13.75, 8]] }, { "shape": [[8, 2.25], [10.25, 5], [10.75, 8], [10.25, 11], [8, 13.75], [5.75, 11], [5.25, 8], [5.75, 5]] }], "grid": [{ "rect": { "x": 2.25, "y": 2.25, "w": 4.75, "h": 4.75, "r": 1.25 } }, { "rect": { "x": 9, "y": 2.25, "w": 4.75, "h": 4.75, "r": 1.25 } }, { "rect": { "x": 2.25, "y": 9, "w": 4.75, "h": 4.75, "r": 1.25 } }, { "rect": { "x": 9, "y": 9, "w": 4.75, "h": 4.75, "r": 1.25 } }], "home": [{ "shape": [[2.25, 7], [8, 2.25], [13.75, 7], [13.75, 13.75], [2.25, 13.75]] }, { "line": [[6.25, 13.75], [6.25, 10], [9.75, 10], [9.75, 13.75]] }], "inbox": [{ "line": [[2.25, 9.5], [5.25, 9.5], [6.25, 11.25], [9.75, 11.25], [10.75, 9.5], [13.75, 9.5]] }, { "shape": [[3.5, 3.25], [12.5, 3.25], [13.75, 9.5], [13.75, 13.75], [2.25, 13.75], [2.25, 9.5]] }], "list": [{ "line": [[2.25, 4], [2.75, 4]] }, { "line": [[2.25, 8], [2.75, 8]] }, { "line": [[2.25, 12], [2.75, 12]] }, { "line": [[5.75, 4], [13.75, 4]] }, { "line": [[5.75, 8], [13.75, 8]] }, { "line": [[5.75, 12], [13.75, 12]] }], "mail": [{ "rect": { "x": 2.25, "y": 3.75, "w": 11.5, "h": 8.5, "r": 1.25 } }, { "line": [[2.75, 4.5], [8, 8.75], [13.25, 4.5]] }], "mic": [{ "rect": { "x": 5.75, "y": 1.75, "w": 4.5, "h": 7.75, "r": 2.25 } }, { "line": [[3.5, 7.5], [3.75, 9.25], [5, 10.75], [8, 11.75], [11, 10.75], [12.25, 9.25], [12.5, 7.5]] }, { "line": [[8, 11.75], [8, 14.25]] }, { "line": [[5.75, 14.25], [10.25, 14.25]] }], "phone": [{ "shape": [[3.25, 2.25], [5.75, 2.25], [6.75, 5.25], [5.25, 6.75], [9.25, 10.75], [10.75, 9.25], [13.75, 10.25], [13.75, 12.75], [12.75, 13.75], [10.5, 13.75], [6.5, 12], [4, 9.5], [2.25, 5.5], [2.25, 3.25]] }], "plus": [{ "rect": { "x": 2.25, "y": 2.25, "w": 11.5, "h": 11.5, "r": 3 } }, { "line": [[5.5, 8], [10.5, 8]] }, { "line": [[8, 5.5], [8, 10.5]] }], "pulse": [{ "line": [[2.25, 8.5], [5, 8.5], [6.5, 3.75], [9.5, 12.25], [11, 8.5], [13.75, 8.5]] }], "search": [{ "circle": { "x": 7, "y": 7, "r": 4.25 } }, { "line": [[10.25, 10.25], [13.75, 13.75]] }], "send": [{ "line": [[8, 13.75], [8, 2.5]] }, { "line": [[3.75, 6.75], [8, 2.5], [12.25, 6.75]] }], "user": [{ "circle": { "x": 8, "y": 5.5, "r": 2.75 } }, { "line": [[2.75, 13.75], [3.5, 11.25], [5.5, 9.75], [10.5, 9.75], [12.5, 11.25], [13.25, 13.75]] }] };
  }
});

// src/core/clock.ts
var now, secs, clock, today;
var init_clock = __esm({
  "src/core/clock.ts"() {
    "use strict";
    now = () => Date.now();
    secs = (since) => Math.max(0, Math.floor((now() - Date.parse(since)) / 1e3));
    clock = (s) => `${s >= 60 ? `${Math.floor(s / 60)}m ` : ""}${s % 60}s`;
    today = () => {
      const d3 = new Date(now());
      return `${String(d3.getFullYear()).padStart(4, "0")}-${String(d3.getMonth() + 1).padStart(2, "0")}-${String(d3.getDate()).padStart(2, "0")}`;
    };
  }
});

// src/core/kind/timeline.ts
function day(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const n = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / MS;
  return iso(n) === s ? n : null;
}
function words2(start2, end) {
  const [a2, b] = [day(start2), day(end)];
  if (a2 === null || b === null) return `${start2} to ${end}`;
  const k = b - a2 + 1;
  return `${a2 === b ? short(a2) : `${short(a2)} to ${short(b)}`}, ${k} ${k === 1 ? "day" : "days"}`;
}
function firstFree(t, r) {
  const at5 = range(t);
  for (let d3 = at5?.f ?? 0; at5 && d3 <= at5.z; d3++) if (!r.bars.some((b) => covers(b, d3, d3))) return d3;
  return null;
}
function fits(t, g, a2, b) {
  const at5 = range(t);
  if (!at5 || a2 > b) return null;
  if ("row" in g) {
    const r = track(t, g.row);
    return r && a2 >= at5.f && b <= at5.z && !r.bars.some((o) => covers(o, a2, b)) ? span(a2, b, { row: g.row }) : null;
  }
  const found2 = bar(t, g.bar);
  const [s, e] = found2 ? [day(found2[1].start), day(found2[1].end)] : [null, null];
  if (!found2 || s === null || e === null) return null;
  const past = a2 !== s && a2 < at5.f || b !== e && b > at5.z;
  const onto = found2[0].bars.some((o) => o.id !== g.bar && o.fixed === true && covers(o, a2, b));
  return past || onto ? null : span(a2, b, { id: g.bar });
}
function edit(t, g, from, by) {
  const [a2, b] = [day(from.start), day(from.end)];
  if (a2 === null || b === null) return null;
  if ("row" in g) return by >= 0 ? fits(t, g, a2, a2 + by) : fits(t, g, a2 + by, a2);
  if (g.part === "body") return fits(t, g, a2 + by, b + by);
  return g.part === "start" ? fits(t, g, Math.min(a2 + by, b), b) : fits(t, g, a2, Math.max(b + by, a2));
}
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
function todayDay(t, locale) {
  const at5 = range(t);
  if (!at5 || at5.z < at5.f) return null;
  const d3 = day(t.today ?? locale?.today ?? today());
  return d3 !== null && d3 >= at5.f && d3 <= at5.z ? d3 : null;
}
var MONTHS, MONTH_NAMES, ZOOM_STEPS, WEEKDAYS, MS, STEPS, iso, parts, short, covers, range, findTrack, findBar, openParent, collectOpen, anyActions, hasGestures, track, bar, span, same2, timeline, barName, slot, barSeries;
var init_timeline = __esm({
  "src/core/kind/timeline.ts"() {
    "use strict";
    init_schemes();
    init_clock();
    MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    ZOOM_STEPS = [48, 32, 24, 16, 8, 4];
    WEEKDAYS = "SMTWTFS";
    MS = 864e5;
    STEPS = [
      ["body", "One day earlier", { dir: "left" }],
      ["body", "One day later", { dir: "right" }],
      ["body", "One week earlier", { dir: "left", big: true }],
      ["body", "One week later", { dir: "right", big: true }],
      ["start", "Start one day earlier", { dir: "left" }],
      ["start", "Start one day later", { dir: "right" }],
      ["end", "End one day earlier", { dir: "left" }],
      ["end", "End one day later", { dir: "right" }]
    ];
    iso = (n) => new Date(n * MS).toISOString().slice(0, 10);
    parts = (n) => {
      const d3 = new Date(n * MS);
      return { date: d3.getUTCDate(), month: d3.getUTCMonth(), year: d3.getUTCFullYear(), weekday: d3.getUTCDay() };
    };
    short = (n) => `${parts(n).date} ${MONTHS[parts(n).month] ?? ""}`;
    covers = (b, a2, z) => {
      const [s, e] = [day(b.start), day(b.end)];
      return s !== null && e !== null && s <= z && e >= a2;
    };
    range = (t) => {
      const [f, z] = [day(t.from), day(t.to)];
      return f === null || z === null ? null : { f, z };
    };
    findTrack = (tracks, id) => {
      for (const r of tracks) {
        if (r.id === id) return r;
        const hit = r.children ? findTrack(r.children, id) : void 0;
        if (hit) return hit;
      }
      return void 0;
    };
    findBar = (tracks, id) => {
      for (const r of tracks) {
        for (const b of r.bars) if (b.id === id) return [r, b];
        const hit = r.children ? findBar(r.children, id) : null;
        if (hit) return hit;
      }
      return null;
    };
    openParent = (tracks) => {
      for (const r of tracks) {
        if (r.children?.length && r.fold?.open === true) return r.id;
      }
      return null;
    };
    collectOpen = (tracks, out2 = /* @__PURE__ */ new Set()) => {
      for (const r of tracks) {
        if (r.children?.length && r.fold?.open === true) out2.add(r.id);
        if (r.children?.length) collectOpen(r.children, out2);
      }
      return out2;
    };
    anyActions = (tracks) => tracks.some((r) => (r.actions?.length ?? 0) > 0 || (r.children ? anyActions(r.children) : false));
    hasGestures = (t) => {
      const walk = (xs) => xs.some((r) => r.move != null || r.stretch != null || r.draw != null || (r.children ? walk(r.children) : false));
      return t.move != null || t.stretch != null || t.draw != null || walk(t.tracks);
    };
    track = (t, id) => findTrack(t.tracks, id);
    bar = (t, id) => findBar(t.tracks, id);
    span = (a2, b, id) => ({ ...id, start: iso(a2), end: iso(b) });
    same2 = (x, y) => x.id === y.id && x.row === y.row && x.start === y.start && x.end === y.end;
    timeline = {
      word: (t, g) => {
        if ("row" in g) {
          const r2 = track(t, g.row);
          const draw4 = r2?.draw ?? t.draw;
          return draw4 != null && r2 && firstFree(t, r2) !== null ? "draw" : null;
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
        const [a2, b] = [day(from.start), day(from.end)];
        let next;
        if ("row" in g && from.row == null) next = edit(t, g, from, Math.min(Math.abs(by) - 1, 6));
        else if ("row" in g) next = a2 === null || b === null ? null : fits(t, g, a2, Math.max(b + by, a2));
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
    barName = (x) => `${x.label ?? "Bar"}, ${words2(x.start, x.end)}${x.progress != null ? `, ${x.progress} % done` : ""}${x.fixed ? ", fixed" : ""}`;
    slot = (c) => {
      if (typeof c === "number") return Number.isFinite(c) ? (Math.trunc(c) % seriesNames.length + seriesNames.length) % seriesNames.length : null;
      const i = seriesNames.indexOf(c);
      return i < 0 ? null : i;
    };
    barSeries = (s) => s == null ? [] : (Array.isArray(s) ? s : [s]).flatMap((c) => slot(c) ?? []);
  }
});

// src/core/kind/message.ts
function counted(n) {
  if (n < 1e3) return String(n);
  return n < 1e4 ? `${Math.floor(n / 100) / 10}k` : `${Math.floor(n / 1e3)}k`;
}
function reacted(rs, emoji, on) {
  const was = rs.find((r) => r.emoji === emoji);
  if (!was) return on ? [...rs, { emoji, count: 1, mine: true }] : rs;
  if (!!was.mine === on) return rs;
  return rs.map((r) => r === was ? { ...r, count: r.count + (on ? 1 : -1), mine: on } : r).filter((r) => r.count > 0);
}
function formatDurationMs(ms) {
  const n = Math.max(0, Math.floor(ms));
  if (n < 1e3) return `${n}ms`;
  const secs2 = Math.floor(n / 1e3);
  if (secs2 < 60) return `${secs2}s`;
  return `${Math.floor(secs2 / 60)}m ${secs2 % 60}s`;
}
function traceStateGlyph(state3) {
  if (state3 === "running") return "\u21BB";
  if (state3 === "failed") return "\u2715";
  return "\u2713";
}
function traceItemGlyph(state3) {
  if (state3 === "running") return "\u21BB";
  if (state3 === "done") return "\u2713";
  if (state3 === "failed") return "\u2715";
  return "\u25CB";
}
function isSettledTool(b) {
  if (!isRec(b)) return false;
  if (b["type"] !== "tool" || b["state"] !== "done") return false;
  return b["kind"] == null || b["kind"] === "tool";
}
function messageRuns(items2, settled3) {
  const out2 = [];
  let i = 0;
  while (i < items2.length) {
    const start2 = i;
    while (i < items2.length) {
      const cur = items2[i];
      if (cur === void 0 || !settled3(cur)) break;
      i += 1;
    }
    const len = i - start2;
    if (len >= 2) out2.push([start2, i, true]);
    else if (len === 1) out2.push([start2, i, false]);
    else {
      out2.push([i, i + 1, false]);
      i += 1;
    }
  }
  return out2;
}
function autoGroupSummary(names3, count) {
  const uniq = [];
  let overflow = false;
  for (const raw of names3) {
    const name = (raw ?? "").trim();
    if (!name || uniq.includes(name)) continue;
    if (uniq.length < 3) uniq.push(name);
    else {
      overflow = true;
      break;
    }
  }
  const countText = `${count} tools`;
  if (!uniq.length) return [countText, ""];
  const lead2 = uniq.join(", ") + (overflow ? "\u2026" : "");
  return [lead2, ` \xB7 ${countText}`];
}
function splitTraceSummary(text8) {
  const at5 = text8.indexOf(" \xB7 ");
  if (at5 === -1) return [text8, null];
  return [text8.slice(0, at5), text8.slice(at5)];
}
function highlightSet(lines6) {
  const out2 = /* @__PURE__ */ new Set();
  if (!lines6) return out2;
  for (const n of lines6) if (Number.isInteger(n) && n >= 1) out2.add(n);
  return out2;
}
function sourceIndexMap(blocks3) {
  const map2 = /* @__PURE__ */ new Map();
  let idx = 0;
  for (const b of blocks3) {
    if (b["type"] === "tool" && b["kind"] === "source") {
      idx += 1;
      map2.set(b, idx);
    }
  }
  return map2;
}
function traceSummary(blocks3, header, elapsedMs) {
  const steps4 = blocks3.filter((b) => b["type"] === "tool");
  let state3 = "done";
  if (steps4.some((s) => s["state"] === "failed")) state3 = "failed";
  else if (steps4.some((s) => s["state"] === "running")) state3 = "running";
  const live3 = steps4.some((s) => s["state"] === "running" && typeof s["since"] === "string" && s["since"] !== "");
  const glyph3 = traceStateGlyph(state3);
  if (header && header.length > 0) {
    const [lead3, meta3] = splitTraceSummary(header);
    return { state: state3, glyph: glyph3, lead: lead3, meta: meta3, full: header, live: live3 };
  }
  const full2 = deriveTraceParts(steps4, elapsedMs);
  const [lead2, meta2] = splitTraceSummary(full2);
  return { state: state3, glyph: glyph3, lead: lead2, meta: meta2, full: full2, live: live3 };
}
function thoughtDurationMs(s, elapsedMs) {
  if (typeof s["duration_ms"] === "number") return s["duration_ms"];
  if (s["state"] === "running" && typeof s["since"] === "string" && elapsedMs) return elapsedMs(s["since"]) ?? 0;
  return 0;
}
function planProgress(s) {
  const items2 = Array.isArray(s["items"]) ? s["items"] : [];
  let done2 = 0;
  for (const item6 of items2) if (isRec(item6) && item6["state"] === "done") done2 += 1;
  return [done2, items2.length];
}
function formatTraceParts(c) {
  const parts2 = [];
  if (c.hasThought) {
    const word6 = c.thoughtRunning ? "Thinking" : "Thought";
    parts2.push(c.thoughtMs > 0 ? `${word6} ${formatDurationMs(c.thoughtMs)}` : word6);
  }
  if (c.tools > 0) parts2.push(c.tools === 1 ? "1 tool" : `${c.tools} tools`);
  if (c.sources > 0) parts2.push(c.sources === 1 ? "1 source" : `${c.sources} sources`);
  if (c.planTotal > 0) parts2.push(`Plan ${c.planDone}/${c.planTotal}`);
  return parts2.length ? parts2.join(" \xB7 ") : "Trace";
}
function deriveTraceParts(steps4, elapsedMs) {
  const c = { hasThought: false, thoughtRunning: false, thoughtMs: 0, tools: 0, sources: 0, planDone: 0, planTotal: 0 };
  for (const s of steps4) {
    const kind = typeof s["kind"] === "string" ? s["kind"] : "tool";
    if (kind === "thought") {
      c.hasThought = true;
      if (s["state"] === "running") c.thoughtRunning = true;
      c.thoughtMs += thoughtDurationMs(s, elapsedMs);
    } else if (kind === "source") {
      c.sources += 1;
    } else if (kind === "plan") {
      const [done2, total3] = planProgress(s);
      c.planDone += done2;
      c.planTotal += total3;
    } else {
      c.tools += 1;
    }
  }
  return formatTraceParts(c);
}
var glyph, roleWord, ext, initial, hue, reactionName, shownReactions, isRec;
var init_message = __esm({
  "src/core/kind/message.ts"() {
    "use strict";
    init_emoji();
    init_timeline();
    glyph = (state3) => ({ running: "\u21BB", done: "\u2713", failed: "\u2715" })[state3] ?? "\u2022";
    roleWord = (role2) => ["agent", "owner", "system"].includes(role2) ? role2 : "agent";
    ext = (name) => {
      const dot2 = name.lastIndexOf(".");
      return dot2 > 0 ? [name.slice(dot2 + 1), name.slice(0, dot2)] : ["", name];
    };
    initial = (name) => [...name.trim()][0] ?? "";
    hue = (name, color) => barSeries(color)[0] ?? [...name].reduce((a2, ch) => (a2 + (ch.codePointAt(0) ?? 0) % 12) % 12, 0);
    reactionName = (r) => [`${r.emoji} ${emojiName(r.emoji)}`.trim(), String(r.count), ...r.mine ? ["you reacted"] : []].join(", ");
    shownReactions = (rs) => (rs ?? []).filter((r) => r.count > 0);
    isRec = (v) => typeof v === "object" && v !== null;
  }
});

// src/core/tree.ts
function columns(b) {
  if (b["type"] !== "screen" || b["focus"] === true) return null;
  const all = blks(b["blocks"]);
  const rest = all.filter((x) => !edge(x));
  const rail2 = (x) => x["type"] === "sidebar" || x["type"] === "nav" && x["variant"] !== "bar" && x["variant"] !== "trail";
  const main = rest.filter((x) => !rail2(x));
  const [start2, end] = ["start", "end"].map((e) => all.filter((x) => edge(x) === e));
  return (start2?.length || end?.length) && main.length ? [rest.filter(rail2), start2 ?? [], main, end ?? []] : null;
}
function phoneTabs(b, main, end) {
  if (isBlk(b["pill"]) || b["side_stack"] === true || !end.length || end.length > PHONE_TABS || end.some((x) => str(x, "drawer") !== null)) return null;
  const first4 = main[0]?.["type"] === "section" ? str(main[0], "header") : null;
  return [str(b, "main_tab") ?? first4 ?? str(b, "title") ?? "Main", ...end.map((x) => str(x, "tab") ?? str(x, "header") ?? "Details")];
}
function sideColumn(bs, start2, screen3, pill4) {
  const shut5 = (x) => isBlk(x["fold"]) && x["fold"]["open"] === false;
  const rail2 = bs.length > 0 && bs.every(shut5);
  const insp = pill4 ? ["insp", ...pill4.open === true ? [] : ["shut"]] : [];
  const cls = ["scr-side", ...start2 ? ["start"] : [], ...rail2 ? ["rail"] : [], ...insp].join(" ");
  const drawer = pill4 ? "" : bs.map((x) => str(x, "drawer")).find((d3) => d3 !== null) ?? null;
  return { cls, id: `scr-${screen3}-${start2 ? "start" : "end"}`, drawer, label: bs.map((x) => String(x["header"] ?? "")).join(", ") };
}
function found(b) {
  const s = b["type"] === "screen" && isBlk(b["search"]) ? b["search"] : null;
  return s && typeof s["value"] === "string" && s["value"] ? blks(s["results"]) : null;
}
function timelineDetails(tracks, one, open2) {
  const out2 = [];
  for (const r of tracks) {
    const isOpen = isBlk(r["fold"]) && r["fold"]["open"] === true;
    if (isOpen && Array.isArray(r["detail"])) out2.push(...r["detail"]);
    const cs = blks(r["children"]);
    const showKids = one ? open2 !== null && r["id"] === open2 : isOpen;
    if (cs.length > 0 && showKids) out2.push(...timelineDetails(cs, false, null));
  }
  return out2;
}
function isFoldedShut(b) {
  if (b["type"] !== "section") return false;
  const open2 = isBlk(b["fold"]) ? b["fold"]["open"] : void 0;
  return b["look"] === "trace" ? open2 !== true : open2 === false;
}
function messageChildren(b) {
  const blocks3 = Array.isArray(b["blocks"]) ? b["blocks"] : [];
  return messageRuns(blocks3, isSettledTool).filter(([, , grouped3]) => !grouped3).map(([i]) => blocks3[i]);
}
function timelineChildren(b) {
  if (!isBlk(b["aside"])) return [];
  const ts = blks(b["tracks"]);
  const one = b["fold"] === "one";
  return timelineDetails(ts, one, one ? openParentId(ts) : null);
}
function genericChildren(b) {
  const t = b["type"];
  const keys5 = ["blocks", t === "table" || t === "terminal" ? "" : "rows", t === "row" ? "" : "buttons", "cells", t === "row" && b["open"] === true ? "detail" : ""];
  const lists2 = [t === "hover_card" ? blks([b["trigger"]]) : front(b), ...keys5.map((k) => Array.isArray(b[k]) ? b[k] : [])].flat();
  const open2 = t === "table" ? blks(b["rows"]).flatMap((r) => blks(r["detail"]).filter((d3) => d3["open"] === true)) : [];
  return lists2.concat([...blks(b["rounds"]), ...blks(b["items"]), ...open2].flatMap((r) => Array.isArray(r["blocks"]) ? r["blocks"] : []));
}
function under(b, drawn6, expanded) {
  if (drawn6 === "fallback") return Array.isArray(b["blocks"]) ? b["blocks"] : [];
  if (b["type"] === "card" && isBlk(b["fold"]) && !expanded.has(String(b["id"]))) return [];
  if (drawn6 === "hidden" || b["type"] === "tool" || isFoldedShut(b)) return [];
  if (b["type"] === "list" && b["across"] !== true && windowed(typeof b["virtualize"] === "boolean" ? b["virtualize"] : null, Array.isArray(b["rows"]) ? b["rows"].length : 0)) return [];
  if (b["type"] === "message") return messageChildren(b);
  if (b["type"] === "timeline") return timelineChildren(b);
  if (b["type"] === "card" && b["buttons_at"] === "header") return [...front(b), ...["buttons", "blocks"].flatMap((k) => Array.isArray(b[k]) ? b[k] : [])];
  const hits2 = found(b);
  if (hits2) return hits2;
  const split3 = columns(b);
  if (split3) return split3.flat();
  return genericChildren(b);
}
function buttonRole(b, tap, wrapped) {
  if (hasList(b, "menu") && (str(b, "action") != null || tap !== null)) return "group";
  return !wrapped && tap?.["url"] != null ? "link" : "button";
}
function role(b, kind) {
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
function backOf(b, drawn6, expanded) {
  return drawn6 === "native" && b["type"] === "card" && isBlk(b["front"]) ? under(b, drawn6, expanded).filter((c) => c !== b["front"]) : [];
}
function node(v, kinds4, state3, hide, expanded) {
  const b = isBlk(v) ? v : {};
  const kind = str(b, "type") ?? "";
  const field4 = Object.entries(hooks).find(([k]) => k === kind)?.[1].variant;
  const variant2 = field4 ? str(b, field4) : null;
  const shown10 = "show" in b && isExpr(b["show"]) ? evaluate(b["show"], state3) : true;
  const id = str(b, "id");
  const off2 = shown10 === null || shown10 === false || id !== null && hide.has(id);
  const drawn6 = off2 ? "hidden" : kinds4.includes(kind) ? "native" : "fallback";
  const split3 = drawn6 === "native" ? columns(b) : null;
  const veiled = split3 && isBlk(b["pill"]) && b["pill"]["open"] !== true ? split3[3] : backOf(b, drawn6, expanded);
  const entries3 = drawn6 === "native" && kind === "list" && b["style"] === "feed";
  const kid = (c) => {
    const n = node(c, kinds4, state3, hide, expanded);
    const m = entries3 && n.kind === "row" ? { ...n, role: "group" } : n;
    return veiled.some((x) => x === c) ? { ...m, drawn: "hidden", children: [] } : m;
  };
  return { kind, id: str(b, "id"), variant: variant2, drawn: drawn6, role: role(b, kind), name: named2(b, kind), children: under(b, drawn6, expanded).map(kid) };
}
function tree(screen3, kinds4, state3, expanded = /* @__PURE__ */ new Set()) {
  const b = screen3;
  const own4 = {};
  for (const [k, v] of Object.entries(isBlk(b["state"]) ? b["state"] : {})) if (isLit(v)) own4[k] = v;
  const st = state3 ?? own4;
  return node(b, kinds4, st, view(b, st).hidden, expanded);
}
function fadeEdge(offset2, client, scroll, eps = FADE_EPS) {
  const overflow = scroll - client;
  if (overflow <= eps) return "none";
  const at5 = Math.min(overflow, Math.max(0, Math.abs(offset2)));
  const start2 = at5 > eps;
  const end = overflow - at5 > eps;
  if (start2 && end) return "both";
  if (start2) return "start";
  if (end) return "end";
  return "none";
}
function bottomGap(top3, client, scroll) {
  return Math.max(0, scroll - client - top3);
}
function followStep(state3, event, gap = 0, near2 = FOLLOW_NEAR) {
  if (event === "jump") return { following: true, unread: false };
  if (event === "arrive") return state3.following ? state3 : { following: false, unread: true };
  if (gap <= near2) return { following: true, unread: false };
  return { following: false, unread: state3.unread };
}
function blockStreams(b) {
  if (typeof b !== "object" || b === null) return false;
  const x = { ...b };
  if (x["type"] === "message") return true;
  if (x["type"] === "text" || x["type"] === "prose") return x["streaming"] === true;
  if (x["type"] === "list") return hasStream(x["rows"]);
  if (x["type"] === "card") return hasStream(x["blocks"]);
  if (x["type"] === "section") return !x["side"] && x["frame"] !== "window" && x["frame"] !== "phone" && hasStream(x["blocks"]);
  return false;
}
function hasStream(blocks3) {
  return Array.isArray(blocks3) && blocks3.some(blockStreams);
}
function screenFollows(b) {
  if (b.follow != null) return b.follow;
  if (b.focus === true || b.header?.look === "floating") return true;
  return hasStream(b.blocks);
}
var isBlk, blks, named2, isLit, isExpr, str, edge, PHONE_TABS, navDrawer, front, hasList, tapOf, FADE_EPS, FOLLOW_NEAR;
var init_tree = __esm({
  "src/core/tree.ts"() {
    "use strict";
    init_hooks();
    init_skeleton();
    init_words();
    init_windowed();
    init_eval();
    init_message();
    isBlk = (v) => typeof v === "object" && v !== null;
    blks = (v) => Array.isArray(v) ? v.filter(isBlk) : [];
    named2 = (b, t) => {
      const name = String(names.map((k) => b[k]).find((v) => typeof v === "string" && v) ?? (t === "skeleton" ? LOADING : typeof b["id"] === "string" && b["id"] ? b["id"] : t));
      return t === "row" && isBlk(b["muted"]) ? (words["unavailable"]?.[0] ?? "{label}").replace("{label}", () => name) : name;
    };
    isLit = (v) => v === null || ["boolean", "number", "string"].includes(typeof v);
    isExpr = (v) => v !== void 0 && !Array.isArray(v);
    str = (b, k) => typeof b[k] === "string" && b[k] !== "" ? String(b[k]) : null;
    edge = (x) => x["type"] !== "section" ? null : x["side"] === true || x["side"] === "end" ? "end" : x["side"] === "start" ? "start" : null;
    PHONE_TABS = 6;
    navDrawer = (b) => (b["type"] === "nav" || b["type"] === "sidebar") && b["variant"] !== "bar" && b["phone"] === "drawer";
    front = (b) => b["type"] === "card" ? blks([b["front"]]) : [];
    hasList = (b, k) => Array.isArray(b[k]) && b[k].length > 0;
    tapOf = (b, kind) => {
      const own4 = kind === "row" && isBlk(b["muted"]) ? b["muted"]["tap"] : b["tap"];
      return isBlk(own4) ? own4 : null;
    };
    FADE_EPS = 2;
    FOLLOW_NEAR = 48;
  }
});

// src/core/keys.ts
function pressed(key4, e, mac) {
  const mod = key4.startsWith("mod+");
  const k = mod ? key4.slice(4) : key4;
  const held6 = mac ? e.metaKey : e.ctrlKey;
  return e.key.toLowerCase() === k.toLowerCase() && held6 === mod && !e.altKey && (mac ? !e.ctrlKey : !e.metaKey);
}
function affixParts(a2) {
  if (a2 == null) return null;
  if (typeof a2 === "string") return a2 ? { text: a2 } : null;
  if (a2.text) return { text: a2.text };
  if (a2.icon) return { icon: a2.icon };
  if (a2.kbd?.length) return { kbd: a2.kbd };
  return null;
}
var apple, kbdKey, ARIA_KEYS, SPOKEN_KEYS, ariaKey, spokenKey, kbdAriaShortcuts, kbdAriaLabel;
var init_keys = __esm({
  "src/core/keys.ts"() {
    "use strict";
    apple = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
    kbdKey = (key4, mac = apple()) => {
      if (key4 === "mod") return mac ? "\u2318" : "Ctrl";
      if (key4 === "ctrl") return mac ? "\u2303" : "Ctrl";
      if (key4 === "alt") return mac ? "\u2325" : "Alt";
      return key4 === "shift" ? "\u21E7" : key4;
    };
    ARIA_KEYS = {
      "\u2318": "Meta",
      Cmd: "Meta",
      Command: "Meta",
      Meta: "Meta",
      "\u2303": "Control",
      Ctrl: "Control",
      ctrl: "Control",
      Control: "Control",
      "\u2325": "Alt",
      Opt: "Alt",
      Option: "Alt",
      Alt: "Alt",
      alt: "Alt",
      "\u21E7": "Shift",
      Shift: "Shift",
      shift: "Shift",
      "\u21A9": "Enter",
      "\u21B5": "Enter",
      Return: "Enter",
      Enter: "Enter",
      "\u232B": "Backspace",
      Backspace: "Backspace",
      "\u2326": "Delete",
      Del: "Delete",
      Delete: "Delete",
      Esc: "Escape",
      Escape: "Escape",
      "\u21E5": "Tab",
      Tab: "Tab",
      "\u2423": "Space",
      Space: "Space",
      "\u2191": "ArrowUp",
      "\u2193": "ArrowDown",
      "\u2190": "ArrowLeft",
      "\u2192": "ArrowRight"
    };
    SPOKEN_KEYS = {
      "\u2318": "Command",
      "\u21E7": "Shift",
      "\u2325": "Option",
      "\u2303": "Control",
      Ctrl: "Control",
      ctrl: "Control",
      shift: "Shift",
      "\u21A9": "Return",
      "\u21B5": "Return",
      "\u232B": "Delete",
      Esc: "Escape",
      "\u21E5": "Tab",
      "\u2423": "Space"
    };
    ariaKey = (k, mac) => {
      if (k === "mod") return mac ? "Meta" : "Control";
      return ARIA_KEYS[k] ?? k;
    };
    spokenKey = (k, mac) => {
      if (k === "mod") return mac ? "Command" : "Control";
      if (k === "alt") return mac ? "Option" : "Alt";
      return SPOKEN_KEYS[k] ?? k;
    };
    kbdAriaShortcuts = (keys5, mac = apple()) => keys5.map((k) => ariaKey(k, mac)).join("+");
    kbdAriaLabel = (keys5, mac = apple()) => keys5.map((k) => spokenKey(k, mac)).join(" ");
  }
});

// src/gen/shapes.ts
var kinds;
var init_shapes = __esm({
  "src/gen/shapes.ts"() {
    "use strict";
    kinds = {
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
  }
});

// src/core/check.ts
var KINDS, linkable, imageUrl;
var init_check = __esm({
  "src/core/check.ts"() {
    "use strict";
    init_shapes();
    init_gesture();
    init_play();
    KINDS = Object.keys(kinds);
    linkable = (url2) => {
      const head7 = url2.replace(/[\u0000-\u0020\u007f-\u009f]/g, "").split(/[/?#]/, 1)[0] ?? "";
      const at5 = head7.indexOf(":");
      return at5 < 0 || ["http", "https", "mailto", "tel", "sms"].includes(head7.slice(0, at5).toLowerCase());
    };
    imageUrl = (url2) => {
      const s = url2.trim();
      if (!s) return false;
      const clean = s.replace(/[\u0000-\u0020\u007f-\u009f]/g, "");
      const head7 = clean.split(/[/?#]/, 1)[0] ?? "";
      const at5 = head7.indexOf(":");
      if (at5 < 0) return s.includes("/") || s.includes(".");
      const scheme = head7.slice(0, at5).toLowerCase();
      if (scheme === "http" || scheme === "https") return true;
      return scheme === "data" && head7.slice(at5 + 1).toLowerCase() === "image" && clean[head7.length] === "/";
    };
  }
});

// src/core/haptic.ts
function haptic(h5) {
  const p = typeof h5 === "string" ? PATTERNS2.get(h5) : void 0;
  if (p && typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(p);
}
var PATTERNS2;
var init_haptic = __esm({
  "src/core/haptic.ts"() {
    "use strict";
    PATTERNS2 = /* @__PURE__ */ new Map([
      ["light", [10]],
      ["success", [10, 60, 10]],
      ["warning", [30, 60, 30]],
      ["heavy", [40]]
    ]);
  }
});

// src/render/ctx.ts
var init_ctx = __esm({
  "src/render/ctx.ts"() {
    "use strict";
    init_tree();
  }
});

// src/render/act.ts
var acts2;
var init_act = __esm({
  "src/render/act.ts"() {
    "use strict";
    init_check();
    init_eval();
    init_haptic();
    init_ctx();
    init_dom();
    acts2 = (e, action) => {
      if (typeof action === "string" && action) e.dataset["action"] = action;
      return e;
    };
  }
});

// src/core/icon.ts
function lineIcon(name) {
  if (!name || !Object.prototype.hasOwnProperty.call(icons, name)) return null;
  return (icons[name] ?? []).map((m) => {
    if ("line" in m) return ["polyline", { points: points2(m.line) }];
    if ("shape" in m) return ["polygon", { points: points2(m.shape) }];
    if ("rect" in m) return ["rect", { x: String(m.rect.x), y: String(m.rect.y), width: String(m.rect.w), height: String(m.rect.h), rx: String(m.rect.r) }];
    return ["circle", { cx: String(m.circle.x), cy: String(m.circle.y), r: String(m.circle.r) }];
  });
}
var points2;
var init_icon = __esm({
  "src/core/icon.ts"() {
    "use strict";
    init_schemes();
    points2 = (p) => p.map((xy) => xy.join(",")).join(" ");
  }
});

// src/render/icon.ts
var init_icon2 = __esm({
  "src/render/icon.ts"() {
    "use strict";
    init_icon();
  }
});

// src/render/dom.ts
var nodes, el, h, href, btn;
var init_dom = __esm({
  "src/render/dom.ts"() {
    "use strict";
    init_keys();
    init_act();
    init_icon2();
    nodes = (html) => Array.from(new DOMParser().parseFromString("<body>" + html, "text/html").body.childNodes);
    el = (tag3, cls = "", html = "") => {
      const e = document.createElement(tag3);
      if (cls) e.className = cls;
      if (html) e.replaceChildren(...nodes(html));
      return e;
    };
    h = (tag3, cls, ...kids5) => {
      const e = el(tag3, cls);
      e.append(...kids5);
      return e;
    };
    href = (a2, url2) => Object.assign(a2, { href: url2, target: "_blank", rel: "noopener" });
    btn = (label6, cls = "", url2, action, part3 = "as-button-label") => {
      const b = url2 ? href(el("a", `btn ${cls}`), url2) : Object.assign(el("button", cls), { type: "button" });
      b.append(h("span", part3, String(label6 ?? "")));
      return acts2(b, action);
    };
  }
});

// src/core/field/files.ts
function refused(x, name, mime, size) {
  const kinds4 = x.accept ?? [];
  if (kinds4.length && !kinds4.some((k) => (OWN[k] ?? ((_, m) => m === k))(name, mime))) return "type";
  return x.mb != null && size > x.mb * 1048576 ? "size" : void 0;
}
function kindOf(accept) {
  const a2 = accept.trim().toLowerCase();
  if (a2 === "image" || a2.startsWith("image/")) return "image";
  if (a2 === "pdf" || a2 === ".pdf" || a2 === "application/pdf") return "pdf";
  if (a2 === "sheet" || a2 === ".csv" || a2 === ".xlsx" || a2 === "text/csv" || a2.endsWith("spreadsheetml.sheet")) return "sheet";
  const known = EXT.find(([m]) => a2.endsWith(m));
  if (known) return known[1];
  const [main, sub] = a2.split("/");
  return sub === void 0 ? a2 : sub === "*" ? main ?? a2 : `.${sub.split(/[.+-]/).pop() ?? sub}`;
}
function hint(x, w2, on) {
  if (!on) return w2("off");
  const mb = x.mb != null ? fill2(w2(x.many ? "each" : "upTo"), { mb: x.mb }) : "";
  return [kinds2(x, w2), mb].filter(Boolean).join(" \xB7 ");
}
function pick(x, rows5, w2) {
  const image2 = !!x.accept?.length && x.accept.every((a2) => a2 === "image");
  if (!x.many && rows5.some((r) => r.state !== "refused")) return w2("replace");
  return w2(`${image2 ? "photo" : "file"}${x.many ? "N" : "1"}`);
}
function status(x, r, w2) {
  if (r.state === "uploading") return fill2(w2("uploading"), { p: Math.round(r.part * 100) });
  if (r.state === "failed") return `${w2("failed")} \xB7 ${sized(r.size)}`;
  if (r.state === "refused") return r.why === "size" ? fill2(w2("tooBig"), { size: sized(r.size), mb: x.mb }) : fill2(w2("onlyType"), { types: kinds2(x, w2) });
  return r.size ? sized(r.size) : "";
}
function picked(x, rows5, files, names3) {
  const keep3 = x.many ? rows5.filter((r) => r.state !== "refused") : [];
  for (const r of x.many ? [] : rows5) r.stop?.abort();
  const fresh2 = (x.many ? files : files.slice(0, 1)).map((blob, i) => {
    const name = names3[i] ?? "", why = refused(x, name, blob.type, blob.size);
    return { name, size: blob.size, mime: blob.type, state: why ? "refused" : "uploading", part: 0, why, blob: why ? void 0 : blob };
  });
  return { rows: [...keep3, ...fresh2], send: fresh2.filter((r) => r.state === "uploading") };
}
function send(r, file2, about, again) {
  if (!r.blob) return;
  const stop3 = new AbortController();
  Object.assign(r, { state: "uploading", part: 0, stop: stop3 });
  const progress2 = (p) => (r.part = Math.min(1, Math.max(0, p)), again());
  file2(r.blob, { ...about, name: r.name, mime: r.mime, size: r.size, progress: progress2, signal: stop3.signal }).then(
    (ref3) => !stop3.signal.aborted && (Object.assign(r, { state: "done", part: 1, id: ref3.id, src: ref3.src ?? r.src, name: ref3.name ?? r.name, blob: void 0 }), again()),
    () => !stop3.signal.aborted && (r.state = "failed", again())
  );
}
function scanLine(r, w2) {
  const head7 = r.state === "uploading" ? fill2(w2("uploading"), { p: Math.round(r.part * 100) }) : r.state === "failed" ? w2("failed") : "";
  return [head7, r.pages ? fill2(w2(r.pages > 1 ? "scannedN" : "scanned1"), { n: r.pages, kb: Math.max(1, Math.round(r.size / 1024)) }) : ""].filter(Boolean).join(" \xB7 ");
}
async function ghostShot(x, w2, pick3) {
  if (!x.ghost) return;
  const label6 = x.label ?? x.name, blob = await (await scanner()).camera({ label: label6, ghost: { src: x.ghost.src, opacity: x.ghost.opacity ?? 40 }, w: w2, pick: pick3 });
  return blob && [[blob], [`${slug(label6, "photo")}.jpg`]];
}
var OWN, MIME, fill2, accepts, sized, EXT, kinds2, held3, ids, waits, scanner, slug, scanHeld, scanned, scanHint, taken;
var init_files = __esm({
  "src/core/field/files.ts"() {
    "use strict";
    OWN = {
      image: (_, m) => m.startsWith("image/"),
      pdf: (n, m) => m === "application/pdf" || /\.pdf$/i.test(n),
      sheet: (n, m) => m === "text/csv" || m.endsWith("spreadsheetml.sheet") || /\.(csv|xlsx)$/i.test(n)
    };
    MIME = { image: "image/*", pdf: ".pdf,application/pdf", sheet: ".csv,.xlsx,text/csv" };
    fill2 = (text8, v) => text8.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
    accepts = (accept = []) => accept.map((a2) => MIME[a2] ?? a2).join(",");
    sized = (n) => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
    EXT = [["text/plain", ".txt"], ["wordprocessingml.document", ".docx"], ["presentationml.presentation", ".pptx"], ["application/msword", ".doc"], ["application/vnd.ms-excel", ".xls"]];
    kinds2 = (x, w2) => [...new Set((x.accept ?? []).map((a2) => x.style === "photo" && kindOf(a2) === "image" ? "photo" : kindOf(a2)))].map((k) => w2(k) || k).join(w2("or"));
    held3 = (x) => (x.files ?? []).map((f) => ({ name: f.name ?? f.id, size: 0, mime: "", state: "done", part: 1, id: f.id, src: f.src ?? void 0 }));
    ids = (rows5) => rows5.flatMap((r) => r.state === "done" && r.id != null ? [r.id] : []);
    waits = (rows5) => ({ up: rows5.filter((r) => r.state === "uploading").length, failed: rows5.filter((r) => r.state === "failed").length });
    scanner = () => import(new URL("./scan.js", import.meta.url).href);
    slug = (label6, or2) => label6.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || or2;
    scanHeld = (x) => x.file ? held3({ name: x.name, files: [x.file] }) : [];
    scanned = (x, pdf, pages3, first4) => {
      const name = `${slug(x.label ?? x.name, "scan")}.pdf`;
      return { name, size: pdf.size, mime: "application/pdf", state: "uploading", part: 0, blob: pdf, pages: pages3, src: first4 };
    };
    scanHint = (x, w2, on) => on ? fill2(w2("scanHint"), { max: x.max ?? 20 }) : w2("scanOff");
    taken = (input5) => {
      const files = Array.from(input5.files ?? []);
      input5.value = "";
      return [files, files.map((f) => f.name)];
    };
  }
});

// node_modules/react/cjs/react.production.js
var require_react_production = __commonJS({
  "node_modules/react/cjs/react.production.js"(exports) {
    "use strict";
    var REACT_ELEMENT_TYPE = /* @__PURE__ */ Symbol.for("react.transitional.element");
    var REACT_PORTAL_TYPE = /* @__PURE__ */ Symbol.for("react.portal");
    var REACT_FRAGMENT_TYPE = /* @__PURE__ */ Symbol.for("react.fragment");
    var REACT_STRICT_MODE_TYPE = /* @__PURE__ */ Symbol.for("react.strict_mode");
    var REACT_PROFILER_TYPE = /* @__PURE__ */ Symbol.for("react.profiler");
    var REACT_CONSUMER_TYPE = /* @__PURE__ */ Symbol.for("react.consumer");
    var REACT_CONTEXT_TYPE = /* @__PURE__ */ Symbol.for("react.context");
    var REACT_FORWARD_REF_TYPE = /* @__PURE__ */ Symbol.for("react.forward_ref");
    var REACT_SUSPENSE_TYPE = /* @__PURE__ */ Symbol.for("react.suspense");
    var REACT_MEMO_TYPE = /* @__PURE__ */ Symbol.for("react.memo");
    var REACT_LAZY_TYPE = /* @__PURE__ */ Symbol.for("react.lazy");
    var REACT_ACTIVITY_TYPE = /* @__PURE__ */ Symbol.for("react.activity");
    var REACT_VIEW_TRANSITION_TYPE = /* @__PURE__ */ Symbol.for("react.view_transition");
    var MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
    function getIteratorFn(maybeIterable) {
      if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
      maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
      return "function" === typeof maybeIterable ? maybeIterable : null;
    }
    var ReactNoopUpdateQueue = {
      isMounted: function() {
        return false;
      },
      enqueueForceUpdate: function() {
      },
      enqueueReplaceState: function() {
      },
      enqueueSetState: function() {
      }
    };
    var assign = Object.assign;
    var emptyObject = {};
    function Component2(props, context, updater) {
      this.props = props;
      this.context = context;
      this.refs = emptyObject;
      this.updater = updater || ReactNoopUpdateQueue;
    }
    Component2.prototype.isReactComponent = {};
    Component2.prototype.setState = function(partialState, callback) {
      if ("object" !== typeof partialState && "function" !== typeof partialState && null != partialState)
        throw Error(
          "takes an object of state variables to update or a function which returns an object of state variables."
        );
      this.updater.enqueueSetState(this, partialState, callback, "setState");
    };
    Component2.prototype.forceUpdate = function(callback) {
      this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
    };
    function ComponentDummy() {
    }
    ComponentDummy.prototype = Component2.prototype;
    function PureComponent(props, context, updater) {
      this.props = props;
      this.context = context;
      this.refs = emptyObject;
      this.updater = updater || ReactNoopUpdateQueue;
    }
    var pureComponentPrototype = PureComponent.prototype = new ComponentDummy();
    pureComponentPrototype.constructor = PureComponent;
    assign(pureComponentPrototype, Component2.prototype);
    pureComponentPrototype.isPureReactComponent = true;
    var isArrayImpl = Array.isArray;
    function noop() {
    }
    var ReactSharedInternals = { H: null, A: null, T: null, S: null };
    var hasOwnProperty = Object.prototype.hasOwnProperty;
    function ReactElement(type, key4, props) {
      var refProp = props.ref;
      return {
        $$typeof: REACT_ELEMENT_TYPE,
        type,
        key: key4,
        ref: void 0 !== refProp ? refProp : null,
        props
      };
    }
    function cloneAndReplaceKey(oldElement, newKey) {
      return ReactElement(oldElement.type, newKey, oldElement.props);
    }
    function isValidElement3(object) {
      return "object" === typeof object && null !== object && object.$$typeof === REACT_ELEMENT_TYPE;
    }
    function escape(key4) {
      var escaperLookup = { "=": "=0", ":": "=2" };
      return "$" + key4.replace(/[=:]/g, function(match) {
        return escaperLookup[match];
      });
    }
    var userProvidedKeyEscapeRegex = /\/+/g;
    function getElementKey(element, index) {
      return "object" === typeof element && null !== element && null != element.key ? escape("" + element.key) : index.toString(36);
    }
    function resolveThenable(thenable) {
      switch (thenable.status) {
        case "fulfilled":
          return thenable.value;
        case "rejected":
          throw thenable.reason;
        default:
          switch ("string" === typeof thenable.status ? thenable.then(noop, noop) : (thenable.status = "pending", thenable.then(
            function(fulfilledValue) {
              "pending" === thenable.status && (thenable.status = "fulfilled", thenable.value = fulfilledValue);
            },
            function(error) {
              "pending" === thenable.status && (thenable.status = "rejected", thenable.reason = error);
            }
          )), thenable.status) {
            case "fulfilled":
              return thenable.value;
            case "rejected":
              throw thenable.reason;
          }
      }
      throw thenable;
    }
    function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
      var type = typeof children;
      if ("undefined" === type || "boolean" === type) children = null;
      var invokeCallback = false;
      if (null === children) invokeCallback = true;
      else
        switch (type) {
          case "bigint":
          case "string":
          case "number":
            invokeCallback = true;
            break;
          case "object":
            switch (children.$$typeof) {
              case REACT_ELEMENT_TYPE:
              case REACT_PORTAL_TYPE:
                invokeCallback = true;
                break;
              case REACT_LAZY_TYPE:
                return invokeCallback = children._init, mapIntoArray(
                  invokeCallback(children._payload),
                  array,
                  escapedPrefix,
                  nameSoFar,
                  callback
                );
            }
        }
      if (invokeCallback)
        return callback = callback(children), invokeCallback = "" === nameSoFar ? "." + getElementKey(children, 0) : nameSoFar, isArrayImpl(callback) ? (escapedPrefix = "", null != invokeCallback && (escapedPrefix = invokeCallback.replace(userProvidedKeyEscapeRegex, "$&/") + "/"), mapIntoArray(callback, array, escapedPrefix, "", function(c) {
          return c;
        })) : null != callback && (isValidElement3(callback) && (callback = cloneAndReplaceKey(
          callback,
          escapedPrefix + (null == callback.key || children && children.key === callback.key ? "" : ("" + callback.key).replace(
            userProvidedKeyEscapeRegex,
            "$&/"
          ) + "/") + invokeCallback
        )), array.push(callback)), 1;
      invokeCallback = 0;
      var nextNamePrefix = "" === nameSoFar ? "." : nameSoFar + ":";
      if (isArrayImpl(children))
        for (var i = 0; i < children.length; i++)
          nameSoFar = children[i], type = nextNamePrefix + getElementKey(nameSoFar, i), invokeCallback += mapIntoArray(
            nameSoFar,
            array,
            escapedPrefix,
            type,
            callback
          );
      else if (i = getIteratorFn(children), "function" === typeof i)
        for (children = i.call(children), i = 0; !(nameSoFar = children.next()).done; )
          nameSoFar = nameSoFar.value, type = nextNamePrefix + getElementKey(nameSoFar, i++), invokeCallback += mapIntoArray(
            nameSoFar,
            array,
            escapedPrefix,
            type,
            callback
          );
      else if ("object" === type) {
        if ("function" === typeof children.then)
          return mapIntoArray(
            resolveThenable(children),
            array,
            escapedPrefix,
            nameSoFar,
            callback
          );
        array = String(children);
        throw Error(
          "Objects are not valid as a React child (found: " + ("[object Object]" === array ? "object with keys {" + Object.keys(children).join(", ") + "}" : array) + "). If you meant to render a collection of children, use an array instead."
        );
      }
      return invokeCallback;
    }
    function mapChildren(children, func, context) {
      if (null == children) return children;
      var result = [], count = 0;
      mapIntoArray(children, result, "", "", function(child) {
        return func.call(context, child, count++);
      });
      return result;
    }
    function lazyInitializer(payload) {
      if (-1 === payload._status) {
        var ctor = payload._result, thenable = ctor();
        thenable.then(
          function(moduleObject) {
            if (0 === payload._status || -1 === payload._status)
              payload._status = 1, payload._result = moduleObject, void 0 === thenable.status && (thenable.status = "fulfilled", thenable.value = moduleObject);
          },
          function(error) {
            if (0 === payload._status || -1 === payload._status)
              payload._status = 2, payload._result = error, void 0 === thenable.status && (thenable.status = "rejected", thenable.reason = error);
          }
        );
        -1 === payload._status && (payload._status = 0, payload._result = thenable);
      }
      if (1 === payload._status) return payload._result.default;
      throw payload._result;
    }
    var reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
      if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
        var event = new window.ErrorEvent("error", {
          bubbles: true,
          cancelable: true,
          message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
          error
        });
        if (!window.dispatchEvent(event)) return;
      } else if ("object" === typeof process && "function" === typeof process.emit) {
        process.emit("uncaughtException", error);
        return;
      }
      console.error(error);
    };
    function startTransition(scope) {
      var prevTransition = ReactSharedInternals.T, currentTransition = {};
      currentTransition.types = null !== prevTransition ? prevTransition.types : null;
      ReactSharedInternals.T = currentTransition;
      try {
        var returnValue = scope(), onStartTransitionFinish = ReactSharedInternals.S;
        null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
        "object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && returnValue.then(noop, reportGlobalError);
      } catch (error) {
        reportGlobalError(error);
      } finally {
        null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
      }
    }
    function addTransitionType(type) {
      var transition = ReactSharedInternals.T;
      if (null !== transition) {
        var transitionTypes = transition.types;
        null === transitionTypes ? transition.types = [type] : -1 === transitionTypes.indexOf(type) && transitionTypes.push(type);
      } else startTransition(addTransitionType.bind(null, type));
    }
    var Children = {
      map: mapChildren,
      forEach: function(children, forEachFunc, forEachContext) {
        mapChildren(
          children,
          function() {
            forEachFunc.apply(this, arguments);
          },
          forEachContext
        );
      },
      count: function(children) {
        var n = 0;
        mapChildren(children, function() {
          n++;
        });
        return n;
      },
      toArray: function(children) {
        return mapChildren(children, function(child) {
          return child;
        }) || [];
      },
      only: function(children) {
        if (!isValidElement3(children))
          throw Error(
            "React.Children.only expected to receive a single React element child."
          );
        return children;
      }
    };
    exports.Activity = REACT_ACTIVITY_TYPE;
    exports.Children = Children;
    exports.Component = Component2;
    exports.Fragment = REACT_FRAGMENT_TYPE;
    exports.Profiler = REACT_PROFILER_TYPE;
    exports.PureComponent = PureComponent;
    exports.StrictMode = REACT_STRICT_MODE_TYPE;
    exports.Suspense = REACT_SUSPENSE_TYPE;
    exports.ViewTransition = REACT_VIEW_TRANSITION_TYPE;
    exports.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = ReactSharedInternals;
    exports.__COMPILER_RUNTIME = {
      __proto__: null,
      c: function(size) {
        return ReactSharedInternals.H.useMemoCache(size);
      }
    };
    exports.addTransitionType = addTransitionType;
    exports.cache = function(fn) {
      return function() {
        return fn.apply(null, arguments);
      };
    };
    exports.cacheSignal = function() {
      return null;
    };
    exports.cloneElement = function(element, config3, children) {
      if (null === element || void 0 === element)
        throw Error(
          "The argument must be a React element, but you passed " + element + "."
        );
      var props = assign({}, element.props), key4 = element.key;
      if (null != config3)
        for (propName in void 0 !== config3.key && (key4 = "" + config3.key), config3)
          !hasOwnProperty.call(config3, propName) || "key" === propName || "__self" === propName || "__source" === propName || "ref" === propName && void 0 === config3.ref || (props[propName] = config3[propName]);
      var propName = arguments.length - 2;
      if (1 === propName) props.children = children;
      else if (1 < propName) {
        for (var childArray = Array(propName), i = 0; i < propName; i++)
          childArray[i] = arguments[i + 2];
        props.children = childArray;
      }
      return ReactElement(element.type, key4, props);
    };
    exports.createContext = function(defaultValue2) {
      defaultValue2 = {
        $$typeof: REACT_CONTEXT_TYPE,
        _currentValue: defaultValue2,
        _currentValue2: defaultValue2,
        _threadCount: 0,
        Provider: null,
        Consumer: null
      };
      defaultValue2.Provider = defaultValue2;
      defaultValue2.Consumer = {
        $$typeof: REACT_CONSUMER_TYPE,
        _context: defaultValue2
      };
      return defaultValue2;
    };
    exports.createElement = function(type, config3, children) {
      var propName, props = {}, key4 = null;
      if (null != config3)
        for (propName in void 0 !== config3.key && (key4 = "" + config3.key), config3)
          hasOwnProperty.call(config3, propName) && "key" !== propName && "__self" !== propName && "__source" !== propName && (props[propName] = config3[propName]);
      var childrenLength = arguments.length - 2;
      if (1 === childrenLength) props.children = children;
      else if (1 < childrenLength) {
        for (var childArray = Array(childrenLength), i = 0; i < childrenLength; i++)
          childArray[i] = arguments[i + 2];
        props.children = childArray;
      }
      if (type && type.defaultProps)
        for (propName in childrenLength = type.defaultProps, childrenLength)
          void 0 === props[propName] && (props[propName] = childrenLength[propName]);
      return ReactElement(type, key4, props);
    };
    exports.createRef = function() {
      return { current: null };
    };
    exports.forwardRef = function(render2) {
      return { $$typeof: REACT_FORWARD_REF_TYPE, render: render2 };
    };
    exports.isValidElement = isValidElement3;
    exports.lazy = function(ctor) {
      return {
        $$typeof: REACT_LAZY_TYPE,
        _payload: { _status: -1, _result: ctor },
        _init: lazyInitializer
      };
    };
    exports.memo = function(type, compare) {
      return {
        $$typeof: REACT_MEMO_TYPE,
        type,
        compare: void 0 === compare ? null : compare
      };
    };
    exports.startTransition = startTransition;
    exports.unstable_useCacheRefresh = function() {
      return ReactSharedInternals.H.useCacheRefresh();
    };
    exports.use = function(usable) {
      return ReactSharedInternals.H.use(usable);
    };
    exports.useActionState = function(action, initialState, permalink) {
      return ReactSharedInternals.H.useActionState(action, initialState, permalink);
    };
    exports.useCallback = function(callback, deps) {
      return ReactSharedInternals.H.useCallback(callback, deps);
    };
    exports.useContext = function(Context) {
      return ReactSharedInternals.H.useContext(Context);
    };
    exports.useDebugValue = function() {
    };
    exports.useDeferredValue = function(value3, initialValue2) {
      return ReactSharedInternals.H.useDeferredValue(value3, initialValue2);
    };
    exports.useEffect = function(create, deps) {
      return ReactSharedInternals.H.useEffect(create, deps);
    };
    exports.useEffectEvent = function(callback) {
      return ReactSharedInternals.H.useEffectEvent(callback);
    };
    exports.useId = function() {
      return ReactSharedInternals.H.useId();
    };
    exports.useImperativeHandle = function(ref3, create, deps) {
      return ReactSharedInternals.H.useImperativeHandle(ref3, create, deps);
    };
    exports.useInsertionEffect = function(create, deps) {
      return ReactSharedInternals.H.useInsertionEffect(create, deps);
    };
    exports.useLayoutEffect = function(create, deps) {
      return ReactSharedInternals.H.useLayoutEffect(create, deps);
    };
    exports.useMemo = function(create, deps) {
      return ReactSharedInternals.H.useMemo(create, deps);
    };
    exports.useOptimistic = function(passthrough, reducer) {
      return ReactSharedInternals.H.useOptimistic(passthrough, reducer);
    };
    exports.useReducer = function(reducer, initialArg, init2) {
      return ReactSharedInternals.H.useReducer(reducer, initialArg, init2);
    };
    exports.useRef = function(initialValue2) {
      return ReactSharedInternals.H.useRef(initialValue2);
    };
    exports.useState = function(initialState) {
      return ReactSharedInternals.H.useState(initialState);
    };
    exports.useSyncExternalStore = function(subscribe, getSnapshot, getServerSnapshot) {
      return ReactSharedInternals.H.useSyncExternalStore(
        subscribe,
        getSnapshot,
        getServerSnapshot
      );
    };
    exports.useTransition = function() {
      return ReactSharedInternals.H.useTransition();
    };
    exports.version = "19.3.1";
  }
});

// node_modules/react/cjs/react.development.js
var require_react_development = __commonJS({
  "node_modules/react/cjs/react.development.js"(exports, module) {
    "use strict";
    "production" !== process.env.NODE_ENV && (function() {
      function defineDeprecationWarning(methodName, info) {
        Object.defineProperty(Component2.prototype, methodName, {
          get: function() {
            console.warn(
              "%s(...) is deprecated in plain JavaScript React classes. %s",
              info[0],
              info[1]
            );
          }
        });
      }
      function getIteratorFn(maybeIterable) {
        if (null === maybeIterable || "object" !== typeof maybeIterable)
          return null;
        maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
        return "function" === typeof maybeIterable ? maybeIterable : null;
      }
      function warnNoop(publicInstance, callerName) {
        publicInstance = (publicInstance = publicInstance.constructor) && (publicInstance.displayName || publicInstance.name) || "ReactClass";
        var warningKey = publicInstance + "." + callerName;
        didWarnStateUpdateForUnmountedComponent[warningKey] || (console.error(
          "Can't call %s on a component that is not yet mounted. This is a no-op, but it might indicate a bug in your application. Instead, assign to `this.state` directly or define a `state = {};` class property with the desired state in the %s component.",
          callerName,
          publicInstance
        ), didWarnStateUpdateForUnmountedComponent[warningKey] = true);
      }
      function Component2(props, context, updater) {
        this.props = props;
        this.context = context;
        this.refs = emptyObject;
        this.updater = updater || ReactNoopUpdateQueue;
      }
      function ComponentDummy() {
      }
      function PureComponent(props, context, updater) {
        this.props = props;
        this.context = context;
        this.refs = emptyObject;
        this.updater = updater || ReactNoopUpdateQueue;
      }
      function noop() {
      }
      function testStringCoercion(value3) {
        return "" + value3;
      }
      function checkKeyStringCoercion(value3) {
        try {
          testStringCoercion(value3);
          var JSCompiler_inline_result = false;
        } catch (e) {
          JSCompiler_inline_result = true;
        }
        if (JSCompiler_inline_result) {
          JSCompiler_inline_result = console;
          var JSCompiler_temp_const = JSCompiler_inline_result.error;
          var JSCompiler_inline_result$jscomp$0 = "function" === typeof Symbol && Symbol.toStringTag && value3[Symbol.toStringTag] || value3.constructor.name || "Object";
          JSCompiler_temp_const.call(
            JSCompiler_inline_result,
            "The provided key is an unsupported type %s. This value must be coerced to a string before using it here.",
            JSCompiler_inline_result$jscomp$0
          );
          return testStringCoercion(value3);
        }
      }
      function getComponentNameFromType(type) {
        if (null == type) return null;
        if ("function" === typeof type)
          return type.$$typeof === REACT_CLIENT_REFERENCE ? null : type.displayName || type.name || null;
        if ("string" === typeof type) return type;
        switch (type) {
          case REACT_FRAGMENT_TYPE:
            return "Fragment";
          case REACT_PROFILER_TYPE:
            return "Profiler";
          case REACT_STRICT_MODE_TYPE:
            return "StrictMode";
          case REACT_SUSPENSE_TYPE:
            return "Suspense";
          case REACT_SUSPENSE_LIST_TYPE:
            return "SuspenseList";
          case REACT_ACTIVITY_TYPE:
            return "Activity";
          case REACT_VIEW_TRANSITION_TYPE:
            return "ViewTransition";
        }
        if ("object" === typeof type)
          switch ("number" === typeof type.tag && console.error(
            "Received an unexpected object in getComponentNameFromType(). This is likely a bug in React. Please file an issue."
          ), type.$$typeof) {
            case REACT_PORTAL_TYPE:
              return "Portal";
            case REACT_CONTEXT_TYPE:
              return type.displayName || "Context";
            case REACT_CONSUMER_TYPE:
              return (type._context.displayName || "Context") + ".Consumer";
            case REACT_FORWARD_REF_TYPE:
              var innerType = type.render;
              type = type.displayName;
              type || (type = innerType.displayName || innerType.name || "", type = "" !== type ? "ForwardRef(" + type + ")" : "ForwardRef");
              return type;
            case REACT_MEMO_TYPE:
              return innerType = type.displayName || null, null !== innerType ? innerType : getComponentNameFromType(type.type) || "Memo";
            case REACT_LAZY_TYPE:
              innerType = type._payload;
              type = type._init;
              try {
                return getComponentNameFromType(type(innerType));
              } catch (x) {
              }
          }
        return null;
      }
      function getTaskName(type) {
        if (type === REACT_FRAGMENT_TYPE) return "<>";
        if ("object" === typeof type && null !== type && type.$$typeof === REACT_LAZY_TYPE)
          return "<...>";
        try {
          var name = getComponentNameFromType(type);
          return name ? "<" + name + ">" : "<...>";
        } catch (x) {
          return "<...>";
        }
      }
      function getOwner() {
        var dispatcher = ReactSharedInternals.A;
        return null === dispatcher ? null : dispatcher.getOwner();
      }
      function UnknownOwner() {
        return Error("react-stack-top-frame");
      }
      function hasValidKey(config3) {
        if (hasOwnProperty.call(config3, "key")) {
          var getter = Object.getOwnPropertyDescriptor(config3, "key").get;
          if (getter && getter.isReactWarning) return false;
        }
        return void 0 !== config3.key;
      }
      function defineKeyPropWarningGetter(props, displayName) {
        function warnAboutAccessingKey() {
          specialPropKeyWarningShown || (specialPropKeyWarningShown = true, console.error(
            "%s: `key` is not a prop. Trying to access it will result in `undefined` being returned. If you need to access the same value within the child component, you should pass it as a different prop. (https://react.dev/link/special-props)",
            displayName
          ));
        }
        warnAboutAccessingKey.isReactWarning = true;
        Object.defineProperty(props, "key", {
          get: warnAboutAccessingKey,
          configurable: true
        });
      }
      function elementRefGetterWithDeprecationWarning() {
        var componentName = getComponentNameFromType(this.type);
        didWarnAboutElementRef[componentName] || (didWarnAboutElementRef[componentName] = true, console.error(
          "Accessing element.ref was removed in React 19. ref is now a regular prop. It will be removed from the JSX Element type in a future release."
        ));
        componentName = this.props.ref;
        return void 0 !== componentName ? componentName : null;
      }
      function ReactElement(type, key4, props, owner, debugStack, debugTask) {
        var refProp = props.ref;
        type = {
          $$typeof: REACT_ELEMENT_TYPE,
          type,
          key: key4,
          props,
          _owner: owner
        };
        null !== (void 0 !== refProp ? refProp : null) ? Object.defineProperty(type, "ref", {
          enumerable: false,
          get: elementRefGetterWithDeprecationWarning
        }) : Object.defineProperty(type, "ref", { enumerable: false, value: null });
        type._store = {};
        Object.defineProperty(type._store, "validated", {
          configurable: false,
          enumerable: false,
          writable: true,
          value: 0
        });
        Object.defineProperty(type, "_debugInfo", {
          configurable: false,
          enumerable: false,
          writable: true,
          value: null
        });
        Object.defineProperty(type, "_debugStack", {
          configurable: false,
          enumerable: false,
          writable: true,
          value: debugStack
        });
        Object.defineProperty(type, "_debugTask", {
          configurable: false,
          enumerable: false,
          writable: true,
          value: debugTask
        });
        Object.freeze && (Object.freeze(type.props), Object.freeze(type));
        return type;
      }
      function cloneAndReplaceKey(oldElement, newKey) {
        newKey = ReactElement(
          oldElement.type,
          newKey,
          oldElement.props,
          oldElement._owner,
          oldElement._debugStack,
          oldElement._debugTask
        );
        oldElement._store && (newKey._store.validated = oldElement._store.validated);
        return newKey;
      }
      function validateChildKeys(node4) {
        isValidElement3(node4) ? node4._store && (node4._store.validated = 1) : "object" === typeof node4 && null !== node4 && node4.$$typeof === REACT_LAZY_TYPE && ("fulfilled" === node4._payload.status ? isValidElement3(node4._payload.value) && node4._payload.value._store && (node4._payload.value._store.validated = 1) : node4._store && (node4._store.validated = 1));
      }
      function isValidElement3(object) {
        return "object" === typeof object && null !== object && object.$$typeof === REACT_ELEMENT_TYPE;
      }
      function escape(key4) {
        var escaperLookup = { "=": "=0", ":": "=2" };
        return "$" + key4.replace(/[=:]/g, function(match) {
          return escaperLookup[match];
        });
      }
      function getElementKey(element, index) {
        return "object" === typeof element && null !== element && null != element.key ? (checkKeyStringCoercion(element.key), escape("" + element.key)) : index.toString(36);
      }
      function resolveThenable(thenable) {
        switch (thenable.status) {
          case "fulfilled":
            return thenable.value;
          case "rejected":
            throw thenable.reason;
          default:
            switch ("string" === typeof thenable.status ? thenable.then(noop, noop) : (thenable.status = "pending", thenable.then(
              function(fulfilledValue) {
                "pending" === thenable.status && (thenable.status = "fulfilled", thenable.value = fulfilledValue);
              },
              function(error) {
                "pending" === thenable.status && (thenable.status = "rejected", thenable.reason = error);
              }
            )), thenable.status) {
              case "fulfilled":
                return thenable.value;
              case "rejected":
                throw thenable.reason;
            }
        }
        throw thenable;
      }
      function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
        var type = typeof children;
        if ("undefined" === type || "boolean" === type) children = null;
        var invokeCallback = false;
        if (null === children) invokeCallback = true;
        else
          switch (type) {
            case "bigint":
            case "string":
            case "number":
              invokeCallback = true;
              break;
            case "object":
              switch (children.$$typeof) {
                case REACT_ELEMENT_TYPE:
                case REACT_PORTAL_TYPE:
                  invokeCallback = true;
                  break;
                case REACT_LAZY_TYPE:
                  return invokeCallback = children._init, mapIntoArray(
                    invokeCallback(children._payload),
                    array,
                    escapedPrefix,
                    nameSoFar,
                    callback
                  );
              }
          }
        if (invokeCallback) {
          invokeCallback = children;
          callback = callback(invokeCallback);
          var childKey = "" === nameSoFar ? "." + getElementKey(invokeCallback, 0) : nameSoFar;
          isArrayImpl(callback) ? (escapedPrefix = "", null != childKey && (escapedPrefix = childKey.replace(userProvidedKeyEscapeRegex, "$&/") + "/"), mapIntoArray(callback, array, escapedPrefix, "", function(c) {
            return c;
          })) : null != callback && (isValidElement3(callback) && (null != callback.key && (invokeCallback && invokeCallback.key === callback.key || checkKeyStringCoercion(callback.key)), escapedPrefix = cloneAndReplaceKey(
            callback,
            escapedPrefix + (null == callback.key || invokeCallback && invokeCallback.key === callback.key ? "" : ("" + callback.key).replace(
              userProvidedKeyEscapeRegex,
              "$&/"
            ) + "/") + childKey
          ), "" !== nameSoFar && null != invokeCallback && isValidElement3(invokeCallback) && null == invokeCallback.key && invokeCallback._store && !invokeCallback._store.validated && (escapedPrefix._store.validated = 2), callback = escapedPrefix), array.push(callback));
          return 1;
        }
        invokeCallback = 0;
        childKey = "" === nameSoFar ? "." : nameSoFar + ":";
        if (isArrayImpl(children))
          for (var i = 0; i < children.length; i++)
            nameSoFar = children[i], type = childKey + getElementKey(nameSoFar, i), invokeCallback += mapIntoArray(
              nameSoFar,
              array,
              escapedPrefix,
              type,
              callback
            );
        else if (i = getIteratorFn(children), "function" === typeof i)
          for (i === children.entries && (didWarnAboutMaps || console.warn(
            "Using Maps as children is not supported. Use an array of keyed ReactElements instead."
          ), didWarnAboutMaps = true), children = i.call(children), i = 0; !(nameSoFar = children.next()).done; )
            nameSoFar = nameSoFar.value, type = childKey + getElementKey(nameSoFar, i++), invokeCallback += mapIntoArray(
              nameSoFar,
              array,
              escapedPrefix,
              type,
              callback
            );
        else if ("object" === type) {
          if ("function" === typeof children.then)
            return mapIntoArray(
              resolveThenable(children),
              array,
              escapedPrefix,
              nameSoFar,
              callback
            );
          array = String(children);
          throw Error(
            "Objects are not valid as a React child (found: " + ("[object Object]" === array ? "object with keys {" + Object.keys(children).join(", ") + "}" : array) + "). If you meant to render a collection of children, use an array instead."
          );
        }
        return invokeCallback;
      }
      function mapChildren(children, func, context) {
        if (null == children) return children;
        var result = [], count = 0;
        mapIntoArray(children, result, "", "", function(child) {
          return func.call(context, child, count++);
        });
        return result;
      }
      function lazyInitializer(payload) {
        if (-1 === payload._status) {
          var resolveDebugValue = null, rejectDebugValue = null, ioInfo = payload._ioInfo;
          null != ioInfo && (ioInfo.start = ioInfo.end = performance.now(), ioInfo.value = new Promise(function(resolve2, reject) {
            resolveDebugValue = resolve2;
            rejectDebugValue = reject;
          }));
          ioInfo = payload._result;
          var thenable = ioInfo();
          thenable.then(
            function(moduleObject) {
              if (0 === payload._status || -1 === payload._status) {
                payload._status = 1;
                payload._result = moduleObject;
                var _ioInfo = payload._ioInfo;
                if (null != _ioInfo) {
                  _ioInfo.end = performance.now();
                  var debugValue = null == moduleObject ? void 0 : moduleObject.default;
                  resolveDebugValue(debugValue);
                  _ioInfo.value.status = "fulfilled";
                  _ioInfo.value.value = debugValue;
                }
                void 0 === thenable.status && (thenable.status = "fulfilled", thenable.value = moduleObject);
              }
            },
            function(error) {
              if (0 === payload._status || -1 === payload._status) {
                payload._status = 2;
                payload._result = error;
                var _ioInfo2 = payload._ioInfo;
                null != _ioInfo2 && (_ioInfo2.end = performance.now(), _ioInfo2.value.then(noop, noop), rejectDebugValue(error), _ioInfo2.value.status = "rejected", _ioInfo2.value.reason = error);
                void 0 === thenable.status && (thenable.status = "rejected", thenable.reason = error);
              }
            }
          );
          ioInfo = payload._ioInfo;
          if (null != ioInfo) {
            var displayName = thenable.displayName;
            "string" === typeof displayName && (ioInfo.name = displayName);
          }
          -1 === payload._status && (payload._status = 0, payload._result = thenable);
        }
        if (1 === payload._status)
          return ioInfo = payload._result, void 0 === ioInfo && console.error(
            "lazy: Expected the result of a dynamic import() call. Instead received: %s\n\nYour code should look like: \n  const MyComponent = lazy(() => import('./MyComponent'))\n\nDid you accidentally put curly braces around the import?",
            ioInfo
          ), "default" in ioInfo || console.error(
            "lazy: Expected the result of a dynamic import() call. Instead received: %s\n\nYour code should look like: \n  const MyComponent = lazy(() => import('./MyComponent'))",
            ioInfo
          ), ioInfo.default;
        throw payload._result;
      }
      function resolveDispatcher() {
        var dispatcher = ReactSharedInternals.H;
        null === dispatcher && console.error(
          "Invalid hook call. Hooks can only be called inside of the body of a function component. This could happen for one of the following reasons:\n1. You might have mismatching versions of React and the renderer (such as React DOM)\n2. You might be breaking the Rules of Hooks\n3. You might have more than one copy of React in the same app\nSee https://react.dev/link/invalid-hook-call for tips about how to debug and fix this problem."
        );
        return dispatcher;
      }
      function releaseAsyncTransition() {
        ReactSharedInternals.asyncTransitions--;
      }
      function startTransition(scope) {
        var prevTransition = ReactSharedInternals.T, currentTransition = {};
        currentTransition.types = null !== prevTransition ? prevTransition.types : null;
        currentTransition._updatedFibers = /* @__PURE__ */ new Set();
        ReactSharedInternals.T = currentTransition;
        try {
          var returnValue = scope(), onStartTransitionFinish = ReactSharedInternals.S;
          null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
          "object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && (ReactSharedInternals.asyncTransitions++, returnValue.then(releaseAsyncTransition, releaseAsyncTransition), returnValue.then(noop, reportGlobalError));
        } catch (error) {
          reportGlobalError(error);
        } finally {
          null === prevTransition && currentTransition._updatedFibers && (scope = currentTransition._updatedFibers.size, currentTransition._updatedFibers.clear(), 10 < scope && console.warn(
            "Detected a large number of updates inside startTransition. If this is due to a subscription please re-write it to use React provided hooks. Otherwise concurrent mode guarantees are off the table."
          )), null !== prevTransition && null !== currentTransition.types && (null !== prevTransition.types && prevTransition.types !== currentTransition.types && console.error(
            "We expected inner Transitions to have transferred the outer types set and that you cannot add to the outer Transition while inside the inner.This is a bug in React."
          ), prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
        }
      }
      function addTransitionType(type) {
        var transition = ReactSharedInternals.T;
        if (null !== transition) {
          var transitionTypes = transition.types;
          null === transitionTypes ? transition.types = [type] : -1 === transitionTypes.indexOf(type) && transitionTypes.push(type);
        } else
          0 === ReactSharedInternals.asyncTransitions && console.error(
            "addTransitionType can only be called inside a `startTransition()` callback. It must be associated with a specific Transition."
          ), startTransition(addTransitionType.bind(null, type));
      }
      function enqueueTask(task) {
        if (null === enqueueTaskImpl)
          try {
            var requireString = ("require" + Math.random()).slice(0, 7);
            enqueueTaskImpl = (module && module[requireString]).call(
              module,
              "timers"
            ).setImmediate;
          } catch (_err) {
            enqueueTaskImpl = function(callback) {
              false === didWarnAboutMessageChannel && (didWarnAboutMessageChannel = true, "undefined" === typeof MessageChannel && console.error(
                "This browser does not have a MessageChannel implementation, so enqueuing tasks via await act(async () => ...) will fail. Please file an issue at https://github.com/facebook/react/issues if you encounter this warning."
              ));
              var channel = new MessageChannel();
              channel.port1.onmessage = callback;
              channel.port2.postMessage(void 0);
            };
          }
        return enqueueTaskImpl(task);
      }
      function aggregateErrors(errors2) {
        return 1 < errors2.length && "function" === typeof AggregateError ? new AggregateError(errors2) : errors2[0];
      }
      function popActScope(prevActQueue, prevActScopeDepth) {
        prevActScopeDepth !== actScopeDepth - 1 && console.error(
          "You seem to have overlapping act() calls, this is not supported. Be sure to await previous act() calls before making a new one. "
        );
        actScopeDepth = prevActScopeDepth;
      }
      function recursivelyFlushAsyncActWork(returnValue, resolve2, reject) {
        var queue = ReactSharedInternals.actQueue;
        if (null !== queue)
          if (0 !== queue.length)
            try {
              flushActQueue(queue);
              enqueueTask(function() {
                return recursivelyFlushAsyncActWork(returnValue, resolve2, reject);
              });
              return;
            } catch (error) {
              ReactSharedInternals.thrownErrors.push(error);
            }
          else ReactSharedInternals.actQueue = null;
        0 < ReactSharedInternals.thrownErrors.length ? (queue = aggregateErrors(ReactSharedInternals.thrownErrors), ReactSharedInternals.thrownErrors.length = 0, reject(queue)) : resolve2(returnValue);
      }
      function flushActQueue(queue) {
        if (!isFlushing) {
          isFlushing = true;
          var i = 0;
          try {
            for (; i < queue.length; i++) {
              var callback = queue[i];
              do {
                ReactSharedInternals.didUsePromise = false;
                var continuation = callback(false);
                if (null !== continuation) {
                  if (ReactSharedInternals.didUsePromise) {
                    queue[i] = callback;
                    queue.splice(0, i);
                    return;
                  }
                  callback = continuation;
                } else break;
              } while (1);
            }
            queue.length = 0;
          } catch (error) {
            queue.splice(0, i + 1), ReactSharedInternals.thrownErrors.push(error);
          } finally {
            isFlushing = false;
          }
        }
      }
      "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart(Error());
      var REACT_ELEMENT_TYPE = /* @__PURE__ */ Symbol.for("react.transitional.element"), REACT_PORTAL_TYPE = /* @__PURE__ */ Symbol.for("react.portal"), REACT_FRAGMENT_TYPE = /* @__PURE__ */ Symbol.for("react.fragment"), REACT_STRICT_MODE_TYPE = /* @__PURE__ */ Symbol.for("react.strict_mode"), REACT_PROFILER_TYPE = /* @__PURE__ */ Symbol.for("react.profiler"), REACT_CONSUMER_TYPE = /* @__PURE__ */ Symbol.for("react.consumer"), REACT_CONTEXT_TYPE = /* @__PURE__ */ Symbol.for("react.context"), REACT_FORWARD_REF_TYPE = /* @__PURE__ */ Symbol.for("react.forward_ref"), REACT_SUSPENSE_TYPE = /* @__PURE__ */ Symbol.for("react.suspense"), REACT_SUSPENSE_LIST_TYPE = /* @__PURE__ */ Symbol.for("react.suspense_list"), REACT_MEMO_TYPE = /* @__PURE__ */ Symbol.for("react.memo"), REACT_LAZY_TYPE = /* @__PURE__ */ Symbol.for("react.lazy"), REACT_ACTIVITY_TYPE = /* @__PURE__ */ Symbol.for("react.activity"), REACT_VIEW_TRANSITION_TYPE = /* @__PURE__ */ Symbol.for("react.view_transition"), MAYBE_ITERATOR_SYMBOL = Symbol.iterator, didWarnStateUpdateForUnmountedComponent = {}, ReactNoopUpdateQueue = {
        isMounted: function() {
          return false;
        },
        enqueueForceUpdate: function(publicInstance) {
          warnNoop(publicInstance, "forceUpdate");
        },
        enqueueReplaceState: function(publicInstance) {
          warnNoop(publicInstance, "replaceState");
        },
        enqueueSetState: function(publicInstance) {
          warnNoop(publicInstance, "setState");
        }
      }, assign = Object.assign, emptyObject = {};
      Object.freeze(emptyObject);
      Component2.prototype.isReactComponent = {};
      Component2.prototype.setState = function(partialState, callback) {
        if ("object" !== typeof partialState && "function" !== typeof partialState && null != partialState)
          throw Error(
            "takes an object of state variables to update or a function which returns an object of state variables."
          );
        this.updater.enqueueSetState(this, partialState, callback, "setState");
      };
      Component2.prototype.forceUpdate = function(callback) {
        this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
      };
      var deprecatedAPIs = {
        isMounted: [
          "isMounted",
          "Instead, make sure to clean up subscriptions and pending requests in componentWillUnmount to prevent memory leaks."
        ],
        replaceState: [
          "replaceState",
          "Refactor your code to use setState instead (see https://github.com/facebook/react/issues/3236)."
        ]
      };
      for (fnName in deprecatedAPIs)
        deprecatedAPIs.hasOwnProperty(fnName) && defineDeprecationWarning(fnName, deprecatedAPIs[fnName]);
      ComponentDummy.prototype = Component2.prototype;
      deprecatedAPIs = PureComponent.prototype = new ComponentDummy();
      deprecatedAPIs.constructor = PureComponent;
      assign(deprecatedAPIs, Component2.prototype);
      deprecatedAPIs.isPureReactComponent = true;
      var isArrayImpl = Array.isArray, REACT_CLIENT_REFERENCE = /* @__PURE__ */ Symbol.for("react.client.reference"), ReactSharedInternals = {
        H: null,
        A: null,
        T: null,
        S: null,
        actQueue: null,
        asyncTransitions: 0,
        isBatchingLegacy: false,
        didScheduleLegacyUpdate: false,
        didUsePromise: false,
        thrownErrors: [],
        getCurrentStack: null,
        recentlyCreatedOwnerStacks: 0
      }, hasOwnProperty = Object.prototype.hasOwnProperty, createTask = console.createTask ? console.createTask : function() {
        return null;
      };
      deprecatedAPIs = {
        react_stack_bottom_frame: function(callStackForError) {
          return callStackForError();
        }
      };
      var specialPropKeyWarningShown, didWarnAboutOldJSXRuntime;
      var didWarnAboutElementRef = {};
      var unknownOwnerDebugStack = deprecatedAPIs.react_stack_bottom_frame.bind(
        deprecatedAPIs,
        UnknownOwner
      )();
      var unknownOwnerDebugTask = createTask(getTaskName(UnknownOwner));
      var didWarnAboutMaps = false, userProvidedKeyEscapeRegex = /\/+/g, reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
        if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
          var event = new window.ErrorEvent("error", {
            bubbles: true,
            cancelable: true,
            message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
            error
          });
          if (!window.dispatchEvent(event)) return;
        } else if ("object" === typeof process && "function" === typeof process.emit) {
          process.emit("uncaughtException", error);
          return;
        }
        console.error(error);
      }, didWarnAboutMessageChannel = false, enqueueTaskImpl = null, actScopeDepth = 0, didWarnNoAwaitAct = false, isFlushing = false, queueSeveralMicrotasks = "function" === typeof queueMicrotask ? function(callback) {
        queueMicrotask(function() {
          return queueMicrotask(callback);
        });
      } : enqueueTask;
      deprecatedAPIs = Object.freeze({
        __proto__: null,
        c: function(size) {
          return resolveDispatcher().useMemoCache(size);
        }
      });
      var fnName = {
        map: mapChildren,
        forEach: function(children, forEachFunc, forEachContext) {
          mapChildren(
            children,
            function() {
              forEachFunc.apply(this, arguments);
            },
            forEachContext
          );
        },
        count: function(children) {
          var n = 0;
          mapChildren(children, function() {
            n++;
          });
          return n;
        },
        toArray: function(children) {
          return mapChildren(children, function(child) {
            return child;
          }) || [];
        },
        only: function(children) {
          if (!isValidElement3(children))
            throw Error(
              "React.Children.only expected to receive a single React element child."
            );
          return children;
        }
      };
      exports.Activity = REACT_ACTIVITY_TYPE;
      exports.Children = fnName;
      exports.Component = Component2;
      exports.Fragment = REACT_FRAGMENT_TYPE;
      exports.Profiler = REACT_PROFILER_TYPE;
      exports.PureComponent = PureComponent;
      exports.StrictMode = REACT_STRICT_MODE_TYPE;
      exports.Suspense = REACT_SUSPENSE_TYPE;
      exports.ViewTransition = REACT_VIEW_TRANSITION_TYPE;
      exports.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = ReactSharedInternals;
      exports.__COMPILER_RUNTIME = deprecatedAPIs;
      exports.act = function(callback) {
        var prevActQueue = ReactSharedInternals.actQueue, prevActScopeDepth = actScopeDepth;
        actScopeDepth++;
        var queue = ReactSharedInternals.actQueue = null !== prevActQueue ? prevActQueue : [], didAwaitActCall = false;
        try {
          var result = callback();
        } catch (error) {
          ReactSharedInternals.thrownErrors.push(error);
        }
        if (0 < ReactSharedInternals.thrownErrors.length)
          throw popActScope(prevActQueue, prevActScopeDepth), callback = aggregateErrors(ReactSharedInternals.thrownErrors), ReactSharedInternals.thrownErrors.length = 0, callback;
        if (null !== result && "object" === typeof result && "function" === typeof result.then) {
          var thenable = result;
          queueSeveralMicrotasks(function() {
            didAwaitActCall || didWarnNoAwaitAct || (didWarnNoAwaitAct = true, console.error(
              "You called act(async () => ...) without await. This could lead to unexpected testing behaviour, interleaving multiple act calls and mixing their scopes. You should - await act(async () => ...);"
            ));
          });
          return {
            then: function(resolve2, reject) {
              didAwaitActCall = true;
              thenable.then(
                function(returnValue) {
                  popActScope(prevActQueue, prevActScopeDepth);
                  if (0 === prevActScopeDepth) {
                    try {
                      flushActQueue(queue), enqueueTask(function() {
                        return recursivelyFlushAsyncActWork(
                          returnValue,
                          resolve2,
                          reject
                        );
                      });
                    } catch (error$0) {
                      ReactSharedInternals.thrownErrors.push(error$0);
                    }
                    if (0 < ReactSharedInternals.thrownErrors.length) {
                      var _thrownError = aggregateErrors(
                        ReactSharedInternals.thrownErrors
                      );
                      ReactSharedInternals.thrownErrors.length = 0;
                      reject(_thrownError);
                    }
                  } else resolve2(returnValue);
                },
                function(error) {
                  popActScope(prevActQueue, prevActScopeDepth);
                  0 < ReactSharedInternals.thrownErrors.length ? (error = aggregateErrors(
                    ReactSharedInternals.thrownErrors
                  ), ReactSharedInternals.thrownErrors.length = 0, reject(error)) : reject(error);
                }
              );
            }
          };
        }
        var returnValue$jscomp$0 = result;
        popActScope(prevActQueue, prevActScopeDepth);
        0 === prevActScopeDepth && (flushActQueue(queue), 0 !== queue.length && queueSeveralMicrotasks(function() {
          didAwaitActCall || didWarnNoAwaitAct || (didWarnNoAwaitAct = true, console.error(
            "A component suspended inside an `act` scope, but the `act` call was not awaited. When testing React components that depend on asynchronous data, you must await the result:\n\nawait act(() => ...)"
          ));
        }), ReactSharedInternals.actQueue = null);
        if (0 < ReactSharedInternals.thrownErrors.length)
          throw callback = aggregateErrors(ReactSharedInternals.thrownErrors), ReactSharedInternals.thrownErrors.length = 0, callback;
        return {
          then: function(resolve2, reject) {
            didAwaitActCall = true;
            0 === prevActScopeDepth ? (ReactSharedInternals.actQueue = queue, enqueueTask(function() {
              return recursivelyFlushAsyncActWork(
                returnValue$jscomp$0,
                resolve2,
                reject
              );
            })) : resolve2(returnValue$jscomp$0);
          }
        };
      };
      exports.addTransitionType = addTransitionType;
      exports.cache = function(fn) {
        return function() {
          return fn.apply(null, arguments);
        };
      };
      exports.cacheSignal = function() {
        return null;
      };
      exports.captureOwnerStack = function() {
        var getCurrentStack = ReactSharedInternals.getCurrentStack;
        return null === getCurrentStack ? null : getCurrentStack();
      };
      exports.cloneElement = function(element, config3, children) {
        if (null === element || void 0 === element)
          throw Error(
            "The argument must be a React element, but you passed " + element + "."
          );
        var props = assign({}, element.props), key4 = element.key, owner = element._owner;
        if (null != config3) {
          var JSCompiler_inline_result;
          a: {
            if (hasOwnProperty.call(config3, "ref") && (JSCompiler_inline_result = Object.getOwnPropertyDescriptor(
              config3,
              "ref"
            ).get) && JSCompiler_inline_result.isReactWarning) {
              JSCompiler_inline_result = false;
              break a;
            }
            JSCompiler_inline_result = void 0 !== config3.ref;
          }
          JSCompiler_inline_result && (owner = getOwner());
          hasValidKey(config3) && (checkKeyStringCoercion(config3.key), key4 = "" + config3.key);
          for (propName in config3)
            !hasOwnProperty.call(config3, propName) || "key" === propName || "__self" === propName || "__source" === propName || "ref" === propName && void 0 === config3.ref || (props[propName] = config3[propName]);
        }
        var propName = arguments.length - 2;
        if (1 === propName) props.children = children;
        else if (1 < propName) {
          JSCompiler_inline_result = Array(propName);
          for (var i = 0; i < propName; i++)
            JSCompiler_inline_result[i] = arguments[i + 2];
          props.children = JSCompiler_inline_result;
        }
        props = ReactElement(
          element.type,
          key4,
          props,
          owner,
          element._debugStack,
          element._debugTask
        );
        for (key4 = 2; key4 < arguments.length; key4++)
          validateChildKeys(arguments[key4]);
        return props;
      };
      exports.createContext = function(defaultValue2) {
        defaultValue2 = {
          $$typeof: REACT_CONTEXT_TYPE,
          _currentValue: defaultValue2,
          _currentValue2: defaultValue2,
          _threadCount: 0,
          Provider: null,
          Consumer: null
        };
        defaultValue2.Provider = defaultValue2;
        defaultValue2.Consumer = {
          $$typeof: REACT_CONSUMER_TYPE,
          _context: defaultValue2
        };
        defaultValue2._currentRenderer = null;
        defaultValue2._currentRenderer2 = null;
        return defaultValue2;
      };
      exports.createElement = function(type, config3, children) {
        for (var i = 2; i < arguments.length; i++)
          validateChildKeys(arguments[i]);
        var propName;
        i = {};
        var key4 = null;
        if (null != config3)
          for (propName in didWarnAboutOldJSXRuntime || !("__self" in config3) || "key" in config3 || (didWarnAboutOldJSXRuntime = true, console.warn(
            "Your app (or one of its dependencies) is using an outdated JSX transform. Update to the modern JSX transform for faster performance: https://react.dev/link/new-jsx-transform"
          )), hasValidKey(config3) && (checkKeyStringCoercion(config3.key), key4 = "" + config3.key), config3)
            hasOwnProperty.call(config3, propName) && "key" !== propName && "__self" !== propName && "__source" !== propName && (i[propName] = config3[propName]);
        var childrenLength = arguments.length - 2;
        if (1 === childrenLength) i.children = children;
        else if (1 < childrenLength) {
          for (var childArray = Array(childrenLength), _i = 0; _i < childrenLength; _i++)
            childArray[_i] = arguments[_i + 2];
          Object.freeze && Object.freeze(childArray);
          i.children = childArray;
        }
        if (type && type.defaultProps)
          for (propName in childrenLength = type.defaultProps, childrenLength)
            void 0 === i[propName] && (i[propName] = childrenLength[propName]);
        key4 && defineKeyPropWarningGetter(
          i,
          "function" === typeof type ? type.displayName || type.name || "Unknown" : type
        );
        (propName = 1e4 > ReactSharedInternals.recentlyCreatedOwnerStacks++) ? (childArray = Error.stackTraceLimit, Error.stackTraceLimit = 10, childrenLength = Error("react-stack-top-frame"), Error.stackTraceLimit = childArray) : childrenLength = unknownOwnerDebugStack;
        return ReactElement(
          type,
          key4,
          i,
          getOwner(),
          childrenLength,
          propName ? createTask(getTaskName(type)) : unknownOwnerDebugTask
        );
      };
      exports.createRef = function() {
        var refObject = { current: null };
        Object.seal(refObject);
        return refObject;
      };
      exports.forwardRef = function(render2) {
        null != render2 && render2.$$typeof === REACT_MEMO_TYPE ? console.error(
          "forwardRef requires a render function but received a `memo` component. Instead of forwardRef(memo(...)), use memo(forwardRef(...))."
        ) : "function" !== typeof render2 ? console.error(
          "forwardRef requires a render function but was given %s.",
          null === render2 ? "null" : typeof render2
        ) : 0 !== render2.length && 2 !== render2.length && console.error(
          "forwardRef render functions accept exactly two parameters: props and ref. %s",
          1 === render2.length ? "Did you forget to use the ref parameter?" : "Any additional parameter will be undefined."
        );
        null != render2 && null != render2.defaultProps && console.error(
          "forwardRef render functions do not support defaultProps. Did you accidentally pass a React component?"
        );
        var elementType = { $$typeof: REACT_FORWARD_REF_TYPE, render: render2 }, ownName;
        Object.defineProperty(elementType, "displayName", {
          enumerable: false,
          configurable: true,
          get: function() {
            return ownName;
          },
          set: function(name) {
            ownName = name;
            render2.name || render2.displayName || (Object.defineProperty(render2, "name", { value: name }), render2.displayName = name);
          }
        });
        return elementType;
      };
      exports.isValidElement = isValidElement3;
      exports.lazy = function(ctor) {
        ctor = { _status: -1, _result: ctor };
        var lazyType = {
          $$typeof: REACT_LAZY_TYPE,
          _payload: ctor,
          _init: lazyInitializer
        }, ioInfo = {
          name: "lazy",
          start: -1,
          end: -1,
          value: null,
          owner: null,
          debugStack: Error("react-stack-top-frame"),
          debugTask: console.createTask ? console.createTask("lazy()") : null
        };
        ctor._ioInfo = ioInfo;
        lazyType._debugInfo = [{ awaited: ioInfo }];
        return lazyType;
      };
      exports.memo = function(type, compare) {
        null == type && console.error(
          "memo: The first argument must be a component. Instead received: %s",
          null === type ? "null" : typeof type
        );
        compare = {
          $$typeof: REACT_MEMO_TYPE,
          type,
          compare: void 0 === compare ? null : compare
        };
        var ownName;
        Object.defineProperty(compare, "displayName", {
          enumerable: false,
          configurable: true,
          get: function() {
            return ownName;
          },
          set: function(name) {
            ownName = name;
            type.name || type.displayName || (Object.defineProperty(type, "name", { value: name }), type.displayName = name);
          }
        });
        return compare;
      };
      exports.startTransition = startTransition;
      exports.unstable_useCacheRefresh = function() {
        return resolveDispatcher().useCacheRefresh();
      };
      exports.use = function(usable) {
        return resolveDispatcher().use(usable);
      };
      exports.useActionState = function(action, initialState, permalink) {
        return resolveDispatcher().useActionState(
          action,
          initialState,
          permalink
        );
      };
      exports.useCallback = function(callback, deps) {
        return resolveDispatcher().useCallback(callback, deps);
      };
      exports.useContext = function(Context) {
        var dispatcher = resolveDispatcher();
        Context.$$typeof === REACT_CONSUMER_TYPE && console.error(
          "Calling useContext(Context.Consumer) is not supported and will cause bugs. Did you mean to call useContext(Context) instead?"
        );
        return dispatcher.useContext(Context);
      };
      exports.useDebugValue = function(value3, formatterFn) {
        return resolveDispatcher().useDebugValue(value3, formatterFn);
      };
      exports.useDeferredValue = function(value3, initialValue2) {
        return resolveDispatcher().useDeferredValue(value3, initialValue2);
      };
      exports.useEffect = function(create, deps) {
        null == create && console.warn(
          "React Hook useEffect requires an effect callback. Did you forget to pass a callback to the hook?"
        );
        return resolveDispatcher().useEffect(create, deps);
      };
      exports.useEffectEvent = function(callback) {
        return resolveDispatcher().useEffectEvent(callback);
      };
      exports.useId = function() {
        return resolveDispatcher().useId();
      };
      exports.useImperativeHandle = function(ref3, create, deps) {
        return resolveDispatcher().useImperativeHandle(ref3, create, deps);
      };
      exports.useInsertionEffect = function(create, deps) {
        null == create && console.warn(
          "React Hook useInsertionEffect requires an effect callback. Did you forget to pass a callback to the hook?"
        );
        return resolveDispatcher().useInsertionEffect(create, deps);
      };
      exports.useLayoutEffect = function(create, deps) {
        null == create && console.warn(
          "React Hook useLayoutEffect requires an effect callback. Did you forget to pass a callback to the hook?"
        );
        return resolveDispatcher().useLayoutEffect(create, deps);
      };
      exports.useMemo = function(create, deps) {
        return resolveDispatcher().useMemo(create, deps);
      };
      exports.useOptimistic = function(passthrough, reducer) {
        return resolveDispatcher().useOptimistic(passthrough, reducer);
      };
      exports.useReducer = function(reducer, initialArg, init2) {
        return resolveDispatcher().useReducer(reducer, initialArg, init2);
      };
      exports.useRef = function(initialValue2) {
        return resolveDispatcher().useRef(initialValue2);
      };
      exports.useState = function(initialState) {
        return resolveDispatcher().useState(initialState);
      };
      exports.useSyncExternalStore = function(subscribe, getSnapshot, getServerSnapshot) {
        return resolveDispatcher().useSyncExternalStore(
          subscribe,
          getSnapshot,
          getServerSnapshot
        );
      };
      exports.useTransition = function() {
        return resolveDispatcher().useTransition();
      };
      exports.version = "19.3.1";
      "undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ && "function" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop && __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop(Error());
    })();
  }
});

// node_modules/react/index.js
var require_react = __commonJS({
  "node_modules/react/index.js"(exports, module) {
    "use strict";
    if (process.env.NODE_ENV === "production") {
      module.exports = require_react_production();
    } else {
      module.exports = require_react_development();
    }
  }
});

// src/gen/words-import.ts
var importWords;
var init_words_import = __esm({
  "src/gen/words-import.ts"() {
    "use strict";
    importWords = {
      imTemplate: ["download template", "\u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E41\u0E21\u0E48\u0E41\u0E1A\u0E1A"],
      imDrop: ["Drop a spreadsheet here", "\u0E27\u0E32\u0E07\u0E44\u0E1F\u0E25\u0E4C\u0E2A\u0E40\u0E1B\u0E23\u0E14\u0E0A\u0E35\u0E15\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48"],
      imOr: ["or", "\u0E2B\u0E23\u0E37\u0E2D"],
      imHint: ["{types} \xB7 up to {mb} MB", "{types} \xB7 \u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 {mb} MB"],
      imNeeds: ["The file needs", "\u0E44\u0E1F\u0E25\u0E4C\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35"],
      imMay: ["and may have", "\u0E41\u0E25\u0E30\u0E2D\u0E32\u0E08\u0E21\u0E35"],
      imReq: ["required", "\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35"],
      imAnother: ["choose another file", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E44\u0E1F\u0E25\u0E4C\u0E2D\u0E37\u0E48\u0E19"],
      imRows: ["{n} rows", "{n} \u0E41\u0E16\u0E27"],
      imSheet: ["sheet", "\u0E0A\u0E35\u0E15"],
      imCols: ["Columns", "\u0E04\u0E2D\u0E25\u0E31\u0E21\u0E19\u0E4C"],
      imNone: ["\u2014 not in the file", "\u2014 \u0E44\u0E21\u0E48\u0E21\u0E35\u0E43\u0E19\u0E44\u0E1F\u0E25\u0E4C"],
      imSkip: ["Not imported: {list}", "\u0E44\u0E21\u0E48\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32: {list}"],
      imEg: ["e.g. {s}", "\u0E40\u0E0A\u0E48\u0E19 {s}"],
      imPickFor: ["required: pick a column", "\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35: \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E04\u0E2D\u0E25\u0E31\u0E21\u0E19\u0E4C"],
      imPreview: ["Rows", "\u0E41\u0E16\u0E27"],
      imSum: ["Columns: {n} of {m} matched", "\u0E04\u0E2D\u0E25\u0E31\u0E21\u0E19\u0E4C: \u0E15\u0E23\u0E07\u0E01\u0E31\u0E19 {n} \u0E08\u0E32\u0E01 {m}"],
      imChange: ["change", "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19"],
      imAll: ["all {n}", "\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14 {n}"],
      imErrs: ["{n} with errors", "\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E1C\u0E34\u0E14\u0E1E\u0E25\u0E32\u0E14 {n}"],
      imMore: ["{n} more rows, all checked by the server", "\u0E2D\u0E35\u0E01 {n} \u0E41\u0E16\u0E27 \u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E15\u0E23\u0E27\u0E08\u0E41\u0E25\u0E49\u0E27\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14"],
      imGo: ["import {n} rows", "\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32 {n} \u0E41\u0E16\u0E27"],
      imNothing: ["nothing to import", "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E41\u0E16\u0E27\u0E43\u0E2B\u0E49\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32"],
      imLeft: ["{n} rows with errors are left out", "\u0E44\u0E21\u0E48\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32 {n} \u0E41\u0E16\u0E27\u0E17\u0E35\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E1C\u0E34\u0E14\u0E1E\u0E25\u0E32\u0E14"],
      imFix: ["pick a column for {c}", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E04\u0E2D\u0E25\u0E31\u0E21\u0E19\u0E4C\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A {c}"],
      imAsk: ["Import {n} rows into {t}?", "\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32 {n} \u0E41\u0E16\u0E27\u0E44\u0E1B\u0E17\u0E35\u0E48 {t}?"],
      imSafe: ["Your file is not changed.", "\u0E44\u0E1F\u0E25\u0E4C\u0E02\u0E2D\u0E07\u0E04\u0E38\u0E13\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19"],
      imBack: ["back", "\u0E22\u0E49\u0E2D\u0E19\u0E01\u0E25\u0E31\u0E1A"],
      imSending: ["importing", "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32"],
      imDone: ["rows imported into {t}", "\u0E41\u0E16\u0E27\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32\u0E44\u0E1B\u0E17\u0E35\u0E48 {t} \u0E41\u0E25\u0E49\u0E27"],
      imLeftOut: ["{n} rows were left out", "\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32 {n} \u0E41\u0E16\u0E27"],
      imLeftDl: ["download left-out rows", "\u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E41\u0E16\u0E27\u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32"],
      imAgain: ["import another file", "\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32\u0E44\u0E1F\u0E25\u0E4C\u0E2D\u0E37\u0E48\u0E19"],
      imRow: ["row", "\u0E41\u0E16\u0E27"],
      imOff: ["import is off here", "\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48"],
      imNoJs: ["Importing a file needs JavaScript. The template above works without it. The file needs these columns:", "\u0E01\u0E32\u0E23\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32\u0E44\u0E1F\u0E25\u0E4C\u0E15\u0E49\u0E2D\u0E07\u0E43\u0E0A\u0E49 JavaScript \u0E41\u0E21\u0E48\u0E41\u0E1A\u0E1A\u0E14\u0E49\u0E32\u0E19\u0E1A\u0E19\u0E43\u0E0A\u0E49\u0E44\u0E14\u0E49\u0E42\u0E14\u0E22\u0E44\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E43\u0E0A\u0E49 \u0E44\u0E1F\u0E25\u0E4C\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35\u0E04\u0E2D\u0E25\u0E31\u0E21\u0E19\u0E4C\u0E40\u0E2B\u0E25\u0E48\u0E32\u0E19\u0E35\u0E49:"],
      imCancel: ["cancel", "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01"],
      imReading: ["reading the file on the server", "\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E01\u0E33\u0E25\u0E31\u0E07\u0E2D\u0E48\u0E32\u0E19\u0E44\u0E1F\u0E25\u0E4C"],
      imChecking: ["checking the rows again with these columns", "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E15\u0E23\u0E27\u0E08\u0E41\u0E16\u0E27\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07\u0E15\u0E32\u0E21\u0E04\u0E2D\u0E25\u0E31\u0E21\u0E19\u0E4C\u0E19\u0E35\u0E49"],
      imNoAnswer: ["the server didn't answer", "\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E44\u0E21\u0E48\u0E15\u0E2D\u0E1A"],
      imWait: ["waiting for the server", "\u0E23\u0E2D\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C"]
    };
  }
});

// src/core/kind/import.ts
function view2(b, st, on) {
  const live3 = ["review", "checking", "ask", "sending"].includes(st.phase);
  const sheet7 = (live3 || st.phase === "done") && b.sheet?.file.id === st.id ? b.sheet : null;
  const phase = !on || !b.read || !b.action ? "off" : live3 && !sheet7 ? "idle" : st.phase;
  const map2 = st.map ?? sheet7?.map ?? {};
  const bad = sheet7 ? [...b.refused ?? [], ...sheet7.bad ?? []] : [];
  const rows5 = sheet7?.rows ?? [];
  const shown10 = st.show === "errors" && bad.length ? bad : rows5;
  const used = new Set(Object.values(map2));
  return {
    phase,
    sheet: sheet7,
    map: map2,
    bad,
    shown: shown10,
    good: Math.max(0, (sheet7?.file.rows ?? 0) - bad.length),
    hidden: shown10 === rows5 ? Math.max(0, (sheet7?.file.rows ?? 0) - rows5.length) : 0,
    missing: b.columns.find((c) => c.required && !map2[c.key]),
    extra: (sheet7?.headers ?? []).filter((h5) => h5 && !used.has(h5)),
    got: b.columns.filter((c) => map2[c.key]).length
  };
}
function answered(st, b, ok) {
  const ours = b.sheet?.file.id === st.id;
  if (st.phase === "reading") st.phase = !ok ? "readfail" : ours ? "review" : "idle";
  else if (st.phase === "sending") st.phase = ok && b.done ? "done" : "review";
  else if (st.phase === "checking") st.phase = ours ? "review" : "idle";
  if (st.phase !== "readfail") Object.assign(st, { map: null, sheet: null, show: "all" });
}
var fresh, say2, kinds3, over2, sample, values5;
var init_import = __esm({
  "src/core/kind/import.ts"() {
    "use strict";
    init_words();
    init_words_import();
    fresh = (b) => ({ phase: b.done ? "done" : b.sheet ? "review" : "idle", id: b.sheet?.file.id ?? "", name: b.sheet?.file.name ?? "", size: b.sheet?.file.size ?? 0, part: 0, why: "", map: null, sheet: null, show: "all", open: false, seq: 0 });
    say2 = (lang, key4, v = {}) => ((importWords[key4] ?? words[key4])?.[lang === "th" ? 1 : 0] ?? key4).replace(/\{(\w+)\}/g, (_, k) => {
      const x = v[k];
      return typeof x === "number" ? x.toLocaleString("en-US") : x ?? "";
    });
    kinds3 = (b) => (b.accept?.length ? b.accept : ["xlsx", "csv"]).map((a2) => `.${a2.replace(/^\./, "")}`);
    over2 = (b, size) => b.mb != null && size > b.mb * 1048576;
    sample = (c, v) => v.shown.slice(0, 2).map((r) => r.cells[c.key] ?? "").filter(Boolean).join(", ");
    values5 = (b, st) => ({ file: st.id, sheet: st.sheet ?? b.sheet?.file.sheet ?? null, map: st.map ?? (b.sheet?.file.id === st.id ? b.sheet.map : {}) });
  }
});

// src/lazy/import.ts
var import_exports = {};
__export(import_exports, {
  draw: () => draw2
});
function act4(x, action, phase) {
  const key4 = keyOf(x.b, x.c), n = ++x.st.seq;
  x.st.phase = phase;
  x.draw();
  void x.c.act({ action, block: x.b.id, values: values5(x.b, x.st) }).then((ok) => {
    const at5 = latest.get(key4);
    if (n !== x.st.seq || !at5) return;
    answered(x.st, at5.b, ok);
    at5.draw();
  });
}
function upload3(x, f) {
  const { st, c } = x;
  st.stop?.abort();
  const stop3 = new AbortController();
  Object.assign(st, { phase: "up", id: "", name: f.name, size: f.size, part: 0, why: "", stop: stop3, seq: st.seq + 1 });
  if (over2(x.b, f.size) || !c.file) return Object.assign(st, { phase: "upfail", why: say2(c.locale?.lang, "tooBig", { size: sized(f.size), mb: x.b.mb ?? 0 }) }), x.draw();
  x.draw();
  const progress2 = (p) => (st.part = Math.min(1, Math.max(0, p)), x.draw());
  c.file(f, { screen: c.screen, block: x.b.id ?? void 0, field: "file", name: f.name, mime: f.type, size: f.size, progress: progress2, signal: stop3.signal }).then(
    (ref3) => !stop3.signal.aborted && (st.id = ref3.id, act4(x, x.b.read ?? "", "reading")),
    () => !stop3.signal.aborted && (st.phase = "upfail", x.draw())
  );
}
function needs(x) {
  const req = x.b.columns.filter((c) => c.required), opt = x.b.columns.filter((c) => !c.required);
  const p = h("p", "imn", `${x.w("imNeeds")} `);
  req.forEach((c, i) => p.append(...i ? [", "] : [], h("b", "", c.label)));
  if (opt.length) p.append(` ${x.w("imMay")} ${opt.map((c) => c.values?.length ? `${c.label} (${c.values.join(", ")})` : c.label).join(", ")}`);
  return p;
}
function empty3(x) {
  const off2 = x.v.phase === "off", i = Object.assign(el("input"), { type: "file", hidden: true, accept: kinds3(x.b).join(",") });
  const open2 = (f) => f && upload3(x, f);
  i.onchange = () => open2(i.files?.[0]);
  const hint3 = off2 ? x.w("imOff") : x.w("imHint", { types: kinds3(x.b).join(` ${x.w("imOr")} `), mb: x.b.mb ?? 10 });
  const d3 = h("div", "imd", h("span", "", x.w("imDrop")), h("span", "m", x.w("imOr")), press4(x.w("file1"), () => i.click(), off2, "", `${x.w("file1")}: ${x.b.title}`), h("span", "m", hint3), i);
  if (!off2) {
    d3.ondragover = (e) => (e.preventDefault(), d3.classList.add("over"));
    d3.ondragleave = () => d3.classList.remove("over");
    d3.ondrop = (e) => (e.preventDefault(), d3.classList.remove("over"), open2(e.dataTransfer?.files[0]));
  }
  return [d3, needs(x)];
}
function fileLine(x) {
  const { st, v, w: w2 } = x, phase = v.phase, f = v.sheet?.file;
  const bad = phase === "upfail" || phase === "readfail";
  const ext2 = h("span", "fux", st.name.split(".").pop() ?? "");
  ext2.setAttribute("aria-hidden", "true");
  const m = h("span", "fum", h("span", "fun", st.name));
  const size = st.size ? `${sized(st.size)} \xB7 ` : "";
  const again = () => (st.stop?.abort(), Object.assign(st, fresh({ ...x.b, done: null, sheet: null })), x.draw());
  const box6 = h("div", bad ? "imf bad" : "imf", ext2, m);
  if (phase === "up") {
    const p = Math.round(st.part * 100), t = h("span", "pgt", el("b"));
    t.setAttribute("style", `--v:${p}`);
    for (const [k, a2] of [["role", "progressbar"], ["aria-valuemin", "0"], ["aria-valuemax", "100"], ["aria-valuenow", String(p)], ["aria-label", w2("uploading", { p })]]) t.setAttribute(k, a2);
    m.append(t, h("span", "fus", size + w2("uploading", { p })));
    box6.append(press4(w2("imCancel"), again, false, "", `${w2("imCancel")}: ${st.name}`));
  } else if (phase === "reading") {
    m.append(h("span", "fus spin", size + w2("imReading")));
    box6.setAttribute("aria-busy", "true");
    box6.append(press4(w2("imCancel"), again, false, "", `${w2("imCancel")}: ${st.name}`));
  } else if (bad) {
    m.append(h("span", "fus", size + (st.why || (phase === "upfail" ? w2("failed") : w2("imNoAnswer")))));
    const retry = () => phase === "readfail" ? act4(x, x.b.read ?? "", "reading") : again();
    box6.append(h("span", "bar", ...st.why ? [] : [press4(w2("retry"), retry, false, "", `${w2("retry")}: ${st.name}`)], press4(w2("imAnother"), again)));
  } else {
    if (f?.sheets && f.sheets.length > 1) {
      const s = el("select");
      s.setAttribute("aria-label", w2("imSheet"));
      s.disabled = phase !== "review";
      for (const t of f.sheets) s.append(Object.assign(el("option"), { value: t, textContent: `${w2("imSheet")}: ${t}`, selected: t === (st.sheet ?? f.sheet) }));
      s.onchange = () => (st.sheet = s.value, act4(x, x.b.read ?? "", "checking"));
      m.append(s);
    }
    m.append(h("span", "fus", w2("imRows", { n: f?.rows ?? 0 }) + (f?.sheet && !(f.sheets && f.sheets.length > 1) ? ` \xB7 ${w2("imSheet")} ${f.sheet}` : "")));
    box6.append(press4(w2("imAnother"), again, phase !== "review" && phase !== "done"));
  }
  return box6;
}
function mapping(x) {
  const { st, v, w: w2 } = x, live3 = v.phase === "review", ul = el("ul", "iml");
  for (const c of x.b.columns) {
    const got = v.map[c.key] ?? "", s = el("select");
    s.setAttribute("aria-label", `${c.label}: ${w2("imCols")}`);
    s.disabled = !live3;
    for (const t of ["", ...v.sheet?.headers ?? []]) s.append(Object.assign(el("option"), { value: t, textContent: t || w2("imNone"), selected: t === got }));
    s.onchange = () => (st.map = { ...v.map, [c.key]: s.value }, st.open = true, act4(x, x.b.read ?? "", "checking"));
    const k = h("span", "imk", `${c.label} `, ...c.required ? [h("i", "", w2("imReq"))] : []);
    const cls = `imr${!got && c.required ? " no" : ""}${st.map && st.map[c.key] !== v.sheet?.map[c.key] ? " chg" : ""}`;
    ul.append(h("li", cls, k, s, h("span", "ims", got ? w2("imEg", { s: sample(c, v) }) : c.required ? w2("imPickFor") : "")));
  }
  const skip = v.extra.length ? w2("imSkip", { list: v.extra.join(", ") }) : "";
  const sum = h("p", "imc", w2("imSum", { n: v.got, m: x.b.columns.length }) + (skip ? ` \xB7 ${skip}` : ""), press4(w2("imChange"), () => (st.open = true, x.draw()), !live3));
  return h("div", `imm${v.missing ? "" : " ok"}${st.open ? " open" : ""}`, h("h4", "sh as-section-label", w2("imCols")), sum, ul, ...skip ? [h("span", "m", skip)] : []);
}
function line3(x, r, role2) {
  const cols2 = x.b.columns, n = h("td", "imn0 p-meta", String(r.n));
  n.dataset["l"] = x.w("imRow");
  const tr = h("tr", r.bad && Object.keys(r.bad).length ? "imo" : "", n);
  for (const c of cols2) {
    const s = x.v.map[c.key] ? r.cells[c.key] ?? "" : "", bad = !!r.bad?.[c.key];
    const td = h("td", [role2(c), num10(c) ? "end" : "", bad ? "bad" : "", s ? "" : "nil"].filter(Boolean).join(" "), s || (bad ? "(empty)" : "\u2014"));
    td.dataset["l"] = c.label;
    tr.append(td);
  }
  const why = Object.entries(r.bad ?? {}).map(([k, m]) => `${cols2.find((c) => c.key === k)?.label ?? k}: ${m}`).join(" \xB7 ");
  return why ? [tr, h("tr", "imx", Object.assign(h("td", "", why), { colSpan: cols2.length + 1 }))] : [tr];
}
function rows2(x) {
  const { st, v, w: w2 } = x, cols2 = x.b.columns, live3 = v.phase === "review", t = h("div", "imt", h("h4", "sh as-section-label", w2("imPreview")));
  if (v.bad.length) {
    const all = press4(w2("imAll", { n: v.sheet?.file.rows ?? 0 }), () => (st.show = "all", x.draw()), !live3);
    const bad = press4(w2("imErrs", { n: v.bad.length }), () => (st.show = "errors", x.draw()), !live3, "bad");
    all.setAttribute("aria-pressed", String(st.show !== "errors"));
    bad.setAttribute("aria-pressed", String(st.show === "errors"));
    t.append(all, bad);
  }
  const title3 = cols2.find((c, i) => i > 0 && (c.type ?? "text") === "text") ?? cols2[0];
  const role2 = (c) => c === title3 ? "p-title" : c.type === "money" ? "p-value" : c.type === "choice" ? "p-tag" : "p-meta";
  const body7 = h("tbody", "", ...v.shown.flatMap((r) => line3(x, r, role2)));
  if (v.hidden > 0) body7.append(h("tr", "imq", Object.assign(h("td", "", w2("imMore", { n: v.hidden })), { colSpan: cols2.length + 1 })));
  const head7 = h("tr", "", h("th", "imn0", "#"), ...cols2.map((c) => h("th", num10(c) ? "end" : "", c.label)));
  const table6 = h("table", "", h("caption", "", `${x.b.title}: ${w2("imPreview")}`), h("thead", "", head7), body7);
  return h("div", "imp", t, h("div", "tbl", h("div", "tbw", table6)));
}
function actions2(x) {
  const { v, w: w2, st } = x, n = v.good, into = x.b.into ?? x.b.title, go3 = x.b.action ?? "";
  if (v.phase === "ask") {
    const p = h("p", "", w2("imAsk", { n, t: into }), h("span", "m", (v.bad.length ? `${w2("imLeft", { n: v.bad.length })}. ` : "") + w2("imSafe")));
    return h("div", "ima ask", p, press4(w2("imBack"), () => (st.phase = "review", x.draw())), press4(w2("imGo", { n }), () => act4(x, go3, "sending")));
  }
  if (v.phase === "checking") return h("div", "ima", h("span", "say-busy", w2("imChecking")), busy2(w2("imWait")));
  const bar6 = el("div", "ima");
  if (v.missing) bar6.append(h("span", "say-busy bad", w2("imFix", { c: v.missing.label })));
  else if (v.bad.length) bar6.append(h("span", "say-busy", w2("imLeft", { n: v.bad.length })));
  bar6.append(v.phase === "sending" ? busy2(w2("imSending")) : press4(n ? w2("imGo", { n }) : w2("imNothing"), () => (st.phase = "ask", x.draw()), !!v.missing || !n));
  return bar6;
}
function done(x) {
  const d3 = x.b.done, w2 = x.w, left = d3?.left ?? 0;
  const again = press4(w2("imAgain"), () => (Object.assign(x.st, fresh({ ...x.b, done: null, sheet: null })), x.draw()));
  const dl = left && d3?.file ? [link(w2("imLeftDl"), d3.file, w2("imLeftDl"))] : [];
  return h("div", "imz", h("b", "ok", (d3?.count ?? 0).toLocaleString("en-US")), h("span", "", w2("imDone", { t: x.b.into ?? x.b.title })), ...left ? [h("span", "m", w2("imLeftOut", { n: left }))] : [], h("div", "bar", ...dl, again));
}
function draw2(box6, b, c) {
  const key4 = keyOf(b, c), st = states.get(key4) ?? fresh(b), lang = c.locale?.lang;
  states.set(key4, st);
  const paint2 = () => {
    const x = { b, c, st, v: view2(b, st, !!c.file), w: (k, v) => say2(lang, k, v), draw: paint2 };
    const { phase } = x.v, wait = phase === "sending" || phase === "checking";
    box6.classList.toggle("busy", wait);
    if (wait) box6.setAttribute("aria-busy", "true");
    else box6.removeAttribute("aria-busy");
    const head7 = h("div", "imh", h("h3", "sh as-section-label", b.title));
    if (b.template && phase !== "done" && phase !== "off") head7.append(link(x.w("imTemplate"), b.template, `${x.w("imTemplate")}: ${b.title}`));
    const errs = b.error && phase !== "up" && phase !== "reading" ? [h("p", "fe", b.error)] : [];
    if (phase === "done") box6.replaceChildren(head7, ...x.v.sheet ? [fileLine(x)] : [], done(x));
    else if (phase === "off" || phase === "idle") box6.replaceChildren(head7, ...errs, ...empty3(x));
    else if (!x.v.sheet) box6.replaceChildren(head7, fileLine(x), needs(x));
    else box6.replaceChildren(head7, ...errs, fileLine(x), h("div", "imb", mapping(x), rows2(x)), actions2(x));
  };
  latest.set(key4, { b, draw: paint2 });
  paint2();
}
var states, latest, num10, press4, busy2, link, keyOf;
var init_import2 = __esm({
  "src/lazy/import.ts"() {
    "use strict";
    init_files();
    init_check();
    init_import();
    init_dom();
    states = /* @__PURE__ */ new Map();
    latest = /* @__PURE__ */ new Map();
    num10 = (c) => c.type === "money" || c.type === "number";
    press4 = (label6, go3, off2 = false, cls = "", name = "") => {
      const e = Object.assign(el("button", cls), { type: "button", disabled: off2 });
      if (name) e.setAttribute("aria-label", name);
      e.append(h("span", "", label6));
      e.onclick = () => void go3();
      return e;
    };
    busy2 = (label6) => {
      const e = press4(label6, () => 0, true);
      e.setAttribute("aria-busy", "true");
      return e;
    };
    link = (label6, f, name) => {
      const a2 = Object.assign(el("a", "btn"), { href: linkable(f.src) ? f.src : "", download: f.name });
      a2.setAttribute("aria-label", name);
      a2.append(h("span", "as-button-label", label6));
      return a2;
    };
    keyOf = (b, c) => `${c.screen}
${b.id ?? b.title}`;
  }
});

// shot/cli.ts
import { mkdirSync, readFileSync as readFileSync3, writeFileSync } from "node:fs";
import { basename, dirname as dirname2, join } from "node:path";
import { parseArgs } from "node:util";
import { webkit as webkit2 } from "playwright";

// shot/shot.ts
import { readFileSync as readFileSync2 } from "node:fs";
import { createRequire } from "node:module";
import { webkit } from "playwright";

// src/render/block.ts
init_hooks();
init_tree();
init_dom();

// src/core/text.ts
init_words();
init_clock();
init_tree();
var word = (lang, key4, vars4) => {
  const s = words[key4]?.[lang === "th" ? 1 : 0] ?? "";
  return vars4 ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars4[k] ?? "")) : s;
};
var toneGlyph = /* @__PURE__ */ new Map([
  ["ok", "\u2713"],
  ["warn", "!"],
  ["bad", "\xD7"]
]);
var BUILTIN_TONES = /* @__PURE__ */ new Set(["ok", "warn", "bad", "info", "mute", "accent", "working", "needs", "done", "fail", "idle", "ink", "merged"]);
var TONE_NAME = /^[a-z][a-z0-9-]{0,31}$/;
var isCustomTone = (tone4) => typeof tone4 === "string" && TONE_NAME.test(tone4) && !BUILTIN_TONES.has(tone4);
var toneVar = (tone4, fallback4) => isCustomTone(tone4) ? fallback4 ? `var(--tone-${tone4},${fallback4})` : `var(--tone-${tone4})` : void 0;
var GLYPH = { ok: "\u25CF", warn: "\u25CF", bad: "\u25CF", mute: "\u25CF", working: "\u25CF", needs: "!", fail: "\u2717", done: "\u2713", merged: "\u2713", idle: "\u25CB" };
var WORD = { working: "working", needs: "needs you", fail: "failed", done: "done", merged: "merged", idle: "idle" };
var TONE = { ok: "g", warn: "a", bad: "r", mute: "mute", working: "g", needs: "r", fail: "r", done: "mute", idle: "mute", merged: "g" };
var figured = (s) => ({ glyph: GLYPH[s] ?? "\xB7", word: WORD[s] ?? s, tone: TONE[s] ?? "mute" });
function value(v) {
  if (isBlk(v) && "until" in v) return String(v["label"] ?? "").replace("{rel}", `${Math.max(0, Math.round((Date.parse(String(v["until"])) - now()) / 6e4))}m`);
  if (isBlk(v) && "since" in v) {
    const s = Math.max(0, (now() - Date.parse(String(v["since"]))) / 1e3);
    if (v["label"] != null) return String(v["label"]).replace("{}", s < 120 ? `${Math.floor(s)}s` : s < 7200 ? `${Math.floor(s / 60)}m` : s < 172800 ? `${Math.floor(s / 3600)}h` : `${Math.floor(s / 86400)}d`);
    return s < 60 ? "now" : s < 3600 ? `${Math.floor(s / 60)}m` : s < 86400 ? `${Math.floor(s / 3600)}h ${Math.floor(s / 60) % 60}m` : `${Math.floor(s / 86400)}d`;
  }
  return String(v ?? "");
}
function hitRuns(text8, hits2) {
  const cps = Array.from(text8);
  const edges = [0];
  for (const g of new Intl.Segmenter(void 0, { granularity: "grapheme" }).segment(text8)) edges.push((edges[edges.length - 1] ?? 0) + Array.from(g.segment).length);
  const down = (i) => [...edges].reverse().find((e) => e <= i) ?? 0;
  const up = (i) => edges.find((e) => e >= i) ?? cps.length;
  const spans2 = hits2.map(([from = 0, to2 = 0]) => [down(Math.max(0, from)), up(Math.min(cps.length, to2))]).filter(([a2, b]) => a2 < b);
  spans2.sort((x, y) => x[0] - y[0]);
  const out2 = [];
  let at5 = 0;
  let open2 = null;
  const flush = () => {
    if (!open2) return;
    if (open2[0] > at5) out2.push({ text: cps.slice(at5, open2[0]).join(""), hit: false });
    out2.push({ text: cps.slice(open2[0], open2[1]).join(""), hit: true });
    at5 = open2[1];
  };
  for (const [a2, b] of spans2) {
    if (open2 && a2 <= open2[1]) open2[1] = Math.max(open2[1], b);
    else {
      flush();
      open2 = [a2, b];
    }
  }
  flush();
  if (at5 < cps.length) out2.push({ text: cps.slice(at5).join(""), hit: false });
  return out2;
}
function splitFence(part3) {
  const nl = part3.indexOf("\n");
  const head7 = nl >= 0 ? part3.slice(0, nl) : "";
  const lang = /^[a-z0-9_+-]+$/i.test(head7) ? head7 : "";
  const rest = lang ? part3.slice(nl + 1) : part3.startsWith("\n") ? part3.slice(1) : part3;
  return [lang, rest.endsWith("\n") ? rest.slice(0, -1) : rest];
}
function tileTone(tone4) {
  switch (tone4) {
    case "ok":
    case "working":
      return "it-ok";
    case "warn":
    case "needs":
      return "it-warn";
    case "bad":
    case "fail":
      return "it-bad";
    case "info":
      return "it-info";
    case "accent":
    case "done":
      return "it-accent";
    default:
      return "";
  }
}
var ICON_WORD = /^[A-Za-z0-9_-]{2,}$/;
var iconFallback = (icon3) => ICON_WORD.test(icon3) ? "\u2022" : icon3;
function figureTile(f) {
  if (f?.avatar?.trim() || f?.avatars?.length) return null;
  const icon3 = f?.icon?.trim();
  if (!icon3) return null;
  if (f?.tile === false) return { icon: icon3, tone: f.state ?? null, bare: true };
  const tone4 = typeof f?.tile === "string" ? f.tile : f?.state ?? null;
  return { icon: icon3, tone: tone4, bare: false };
}
var HEX = /^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
var TOKEN = /^--[a-z][a-z0-9-]*$/;
function swatchOf(f) {
  const c = f?.swatch?.colour.trim() ?? "";
  const token = TOKEN.test(c);
  if (!token && !HEX.test(c)) return null;
  const v = f?.swatch?.value?.trim();
  return { fill: token ? `var(${c})` : c.toLowerCase(), said: token && v ? `${c}, ${v}` : c };
}

// src/menu.ts
var MOVES = {
  ArrowDown: (at5, last) => at5 >= last ? 0 : at5 + 1,
  ArrowUp: (at5, last) => at5 <= 0 ? last : at5 - 1,
  Home: () => 0,
  End: (_, last) => last
};
var popoverId = (screen3, name) => `m-${screen3}-${name}`.replace(/[^\w-]/g, "-");
function arrows(box6) {
  return (e) => {
    const move = MOVES[e.key];
    const all = Array.from(box6.querySelectorAll("[role=menuitem], [role=menuitemradio]")).filter((x) => !x.matches(":disabled"));
    if (!move || !all.length) return;
    e.preventDefault();
    all[move(all.findIndex((x) => x === document.activeElement), all.length - 1)]?.focus();
  };
}
function wired(button5, popover) {
  const items2 = () => Array.from(popover.querySelectorAll("[role=menuitem], [role=menuitemradio]")).filter((e) => !e.matches(":disabled"));
  const toggled3 = () => {
    const open2 = popover.matches(":popover-open");
    button5.setAttribute("aria-expanded", String(open2));
    if (open2) items2()[0]?.focus();
  };
  const opens2 = (e) => {
    if (e.key !== "ArrowDown" || popover.matches(":popover-open")) return;
    e.preventDefault();
    popover.showPopover();
  };
  const moves2 = arrows(popover);
  const keys5 = (e) => {
    if (e.key === "Escape" && popover.matches(":popover-open")) {
      e.preventDefault();
      e.stopPropagation();
      popover.hidePopover();
      button5.focus();
      return;
    }
    moves2(e);
  };
  const picks = (e) => {
    if (!(e.target instanceof Element) || !e.target.closest("[role=menuitem], [role=menuitemradio]")) return;
    popover.hidePopover();
    button5.focus();
  };
  popover.addEventListener("toggle", toggled3);
  popover.addEventListener("keydown", keys5);
  popover.addEventListener("click", picks, true);
  button5.addEventListener("keydown", opens2);
  return () => {
    popover.removeEventListener("toggle", toggled3);
    popover.removeEventListener("keydown", keys5);
    popover.removeEventListener("click", picks, true);
    button5.removeEventListener("keydown", opens2);
  };
}
function peek(button5, pop2) {
  let hovered = false;
  const open2 = () => pop2.matches(":popover-open");
  const enter = (e) => {
    if (e.pointerType !== "mouse" || open2()) return;
    hovered = true;
    pop2.showPopover({ source: button5 });
  };
  const leave2 = (e) => {
    const to2 = e.relatedTarget;
    if (e.pointerType !== "mouse" || !hovered || to2 instanceof Node && (button5.contains(to2) || pop2.contains(to2))) return;
    pop2.hidePopover();
  };
  const pin2 = (e) => {
    if (!hovered || !open2()) return;
    hovered = false;
    e.preventDefault();
  };
  const toggled3 = () => {
    if (!open2()) hovered = false;
    button5.setAttribute("aria-expanded", String(open2()));
  };
  button5.addEventListener("pointerenter", enter);
  button5.addEventListener("pointerleave", leave2);
  button5.addEventListener("click", pin2);
  pop2.addEventListener("pointerleave", leave2);
  pop2.addEventListener("toggle", toggled3);
  return () => {
    button5.removeEventListener("pointerenter", enter);
    button5.removeEventListener("pointerleave", leave2);
    button5.removeEventListener("click", pin2);
    pop2.removeEventListener("pointerleave", leave2);
    pop2.removeEventListener("toggle", toggled3);
  };
}

// src/render/menu.ts
init_act();
init_dom();

// src/render/kind/row.ts
init_act();
init_dom();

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

// src/render/badge.ts
init_act();
init_dom();

// src/render/text.ts
init_words();

// src/gen/syntax.ts
var roles2 = { keyword: { shade: "--fk-p", class: "sx-k" }, string: { shade: "--fk-g", class: "sx-s" }, comment: { shade: "--mute", class: "sx-c" }, number: { shade: "--fk-a", class: "sx-n" }, type: { shade: "--fk-c", class: "sx-t" } };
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
var roleClass = (r) => roles2[r].class;
var wordy = (c) => /^[A-Za-z0-9_]$/.test(c);
var Scan = class {
  constructor(lang, text8) {
    this.i = 0;
    this.out = [];
    this.lang = lang;
    this.c = Array.from(text8);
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
    const text8 = this.c.slice(this.i, end).join("");
    this.i = end;
    if (!text8) return;
    const last = this.out[this.out.length - 1];
    if (last && last[0] === role2) last[1] += text8;
    else this.out.push([role2, text8]);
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
  string(quote2) {
    let j = this.i + 1;
    while (j < this.c.length) {
      const ch = this.at(j);
      if (ch === "\\") {
        j += 2;
        continue;
      }
      if (ch === quote2) {
        j += 1;
        break;
      }
      if (ch === "\n" && !this.lang.multi.includes(quote2)) break;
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
function codeLines(lang, text8) {
  const l = codeLang(lang);
  const runs = l ? new Scan(l, text8).runs() : [[null, text8]];
  const lines6 = [[]];
  for (const [role2, t] of runs) {
    t.split("\n").forEach((piece, i) => {
      if (i > 0) lines6.push([]);
      if (piece) lines6[lines6.length - 1]?.push([role2, piece]);
    });
  }
  return lines6;
}

// src/render/text.ts
init_tree();
init_dom();

// src/held.ts
var HOLD = 400;
var SLOP = 10;
function held(r, open2) {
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

// src/render/peek.ts
init_dom();

// src/render/stack.ts
init_message();

// src/core/stack.ts
init_words();
function stack(f) {
  const all = f.avatars ?? [];
  const limit = Math.max(2, f.limit ?? 3);
  const total3 = Math.max(all.length, f.count ?? 0);
  if (total3 <= limit) return { faces: all, more: null };
  const faces2 = all.slice(0, limit - 1);
  return { faces: faces2, more: total3 - faces2.length };
}
function said(f, th3 = false) {
  const word6 = (k) => words[k]?.[th3 ? 1 : 0] ?? "";
  const { faces: faces2, more } = stack(f);
  const names3 = faces2.map((p) => p.name);
  if (more != null) return names3.join(", ") + word6("more").replace("{n}", String(more));
  const last = names3.pop() ?? "";
  return names3.length ? names3.join(", ") + word6("and") + last : last;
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
  const first4 = !played.has(key4);
  played.add(key4);
  return first4 ? "playing" : "done";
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

// src/render/stack.ts
init_act();
init_dom();

// src/render/kind/row.ts
init_icon2();
init_words();

// src/fold.ts
function fold(r) {
  const s = r.querySelector(":scope>.rbs");
  if (!s) return;
  r.classList.remove("fold");
  const all = [...s.children].map((c) => c.getBoundingClientRect());
  const need = all.length ? Math.max(...all.map((b) => b.right)) - Math.min(...all.map((b) => b.left)) : 0;
  r.classList.toggle("fold", need > s.clientWidth + 1);
}

// src/render/kind/steps.ts
init_act();

// src/render/kind/steps/play.ts
init_play();

// src/core/kind/table.ts
init_eval();

// src/core/table.ts
var SIGN = { THB: "\u0E3F", USD: "$", EUR: "\u20AC" };
var at2 = (r, id) => r.cells[id];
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
  const cells = rows5.map((r) => cellValue(at2(r, c.id))).filter((v) => v !== void 0);
  const vs = cells.filter((v) => typeof v === "number");
  const sum = vs.reduce((a2, v) => a2 + v, 0);
  if (!c.total) return null;
  if (c.total === "count") return ["count", String(cells.length)];
  if (!vs.length) return ["", "\u2014"];
  return c.total === "avg" ? ["avg", grouped(sum / vs.length, 1, false)] : ["", number(c, sum)];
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
var option = (c, value3) => c.options?.find((o) => o.value === value3);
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
function parse(c, text8) {
  if (c.kind === "number" || c.kind === "money") {
    const t = text8.replace(/[,\s]/g, "");
    return /^[+-]?([0-9]+\.?[0-9]*|\.[0-9]+)$/.test(t) ? Number(t) : null;
  }
  if (c.kind === "date") return /^\d{4}-\d{2}-\d{2}$/.test(text8.trim()) ? text8.trim() : null;
  if (c.kind === "check") return text8.trim() === "true" ? true : text8.trim() === "false" ? false : null;
  if (c.kind === "pick") return option(c, text8.trim())?.value ?? null;
  return c.kind === "text" ? text8 : null;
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
  let under3 = null;
  for (const id of from) {
    const r = b.rows.find((x) => x.id === id);
    if (head(b, id)) under3 = r && shut(r) ? id : null, seen3.push(id);
    else if (under3 !== null && id !== g) hid.set(under3, [...hid.get(under3) ?? [], id]);
    else seen3.push(id);
  }
  return [seen3, hid];
}
var unfolded = (out2, hid) => out2 && out2.flatMap((id) => [id, ...hid.get(id) ?? []]);
var tone = (r) => r.tone ? `tn tn-${r.tone}` : "";
var drawn3 = (rows5) => {
  let off2 = false;
  return rows5.filter((r) => r.group ? (off2 = shut(r), true) : !off2);
};
var along = (rows5, col) => drawn3(rows5).flatMap((r) => !r.group || r.cells[col] !== void 0 ? [r.id] : []);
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
  const at5 = Math.min(to2, rest.length);
  const first4 = rest.findIndex((i) => head(b, i));
  if (first4 >= 0 && at5 <= first4) return null;
  rest.splice(at5, 0, g);
  return rest;
}
function groupTo(b, from, g, to2) {
  const [prefix, all] = chunks(from, (i) => head(b, i));
  const at5 = all.findIndex((c) => c[0] === g);
  if (at5 < 0) return null;
  const [it = []] = all.splice(at5, 1);
  all.splice(Math.min(to2, all.length), 0, it);
  return [...prefix, ...all.flat()];
}
function rowsTo(b, from, g, n) {
  const at5 = from.indexOf(g);
  if (at5 < 0) return null;
  const t = Math.max(0, at5 + n);
  if (!head(b, g)) return itemTo(b, from, g, t);
  const [prefix, all] = chunks(from, (i) => head(b, i));
  let start2 = prefix.length;
  let best = [Infinity, 0];
  const pick3 = (d3, j) => d3 < best[0] || d3 === best[0] && j < best[1] ? [d3, j] : best;
  all.filter((c) => c[0] !== g).forEach((c, j) => {
    best = pick3(Math.abs(start2 - t), j);
    start2 += c.length;
  });
  best = pick3(Math.abs(start2 - t), Math.max(0, all.length - 1));
  return groupTo(b, from, g, best[1]);
}
function nudged(b, from, g, by) {
  if (by.dir === "left" || by.dir === "right") return null;
  const up = by.dir === "up";
  let out2;
  if (head(b, g)) {
    const [, all] = chunks(from, (i) => head(b, i));
    const at5 = all.findIndex((c) => c[0] === g);
    if (at5 < 0 || up && !by.big && at5 === 0) return null;
    out2 = groupTo(b, from, g, up ? by.big ? 0 : at5 - 1 : by.big ? all.length - 1 : at5 + 1);
  } else {
    const at5 = from.indexOf(g);
    if (at5 < 0 || up && !by.big && at5 === 0) return null;
    out2 = itemTo(b, from, g, up ? by.big ? from.findIndex((i) => head(b, i)) + 1 : at5 - 1 : by.big ? from.length : at5 + 1);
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
    const value3 = c && typeof reach2 === "string" ? parse(c, reach2) : null;
    return value3 === null ? null : { row: g.row, column: g.column, value: value3 };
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
var cmp = (c, a2, b) => {
  const ua = cellValue(a2), ub = cellValue(b);
  return numeric(c) && typeof ua === "number" && typeof ub === "number" ? ua - ub : sortKey(c, a2) < sortKey(c, b) ? -1 : sortKey(c, a2) > sortKey(c, b) ? 1 : 0;
};
function sorted(rows5, c, dir) {
  if (!c) return rows5;
  const by = (r, s) => {
    const a2 = at2(r, c.id), b = at2(s, c.id);
    if (a2 === void 0 || b === void 0) return Number(a2 === void 0) - Number(b === void 0);
    return dir === "desc" ? cmp(c, b, a2) : cmp(c, a2, b);
  };
  const out2 = [];
  let run5 = [];
  for (const r of rows5) {
    if (!r.group) run5.push(r);
    else out2.push(...run5.sort(by), r), run5 = [];
  }
  return [...out2, ...run5.sort(by)];
}
var itemsOf = (rows5, i) => {
  const n = rows5.slice(i + 1).findIndex((r) => r.group);
  return rows5.slice(i + 1, n < 0 ? void 0 : i + 1 + n);
};
function roles3(cols2) {
  const r = cols2.map((c) => c.phone ?? void 0);
  const claim = (part3, ok, pick3) => {
    const i = r.includes(part3) ? void 0 : pick3(cols2.flatMap((c, i2) => r[i2] === void 0 && ok(c) ? [i2] : []));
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
var edge2 = (c) => c.pin === "start" ? 0 : c.pin === "end" ? 2 : 1;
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
    const ids2 = (k) => {
      const x = Reflect.get(v, k);
      return Array.isArray(x) ? x.filter((i) => typeof i === "string") : [];
    };
    const rawDensity = Reflect.get(v, "density");
    const widths2 = readWidths(Reflect.get(v, "widths"));
    return { hidden: ids2("hidden"), order: ids2("order"), ...isDensity(rawDensity) ? { density: rawDensity } : {}, ...widths2 ? { widths: widths2 } : {} };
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
  const first4 = b.columns[0]?.id;
  const cols2 = arranged(b, l).filter((c) => c.id === first4 || !l.hidden.includes(c.id));
  return cols2.map((c, i) => ({ c, i })).sort((x, y) => edge2(x.c) - edge2(y.c) || x.i - y.i).map((x) => x.c);
}
function moved2(b, l, id, by) {
  const ids2 = arranged(b, l).map((c) => c.id);
  const at5 = ids2.indexOf(id), to2 = at5 + by;
  if (at5 > 0 && to2 > 0 && to2 < ids2.length) ids2.splice(to2, 0, ...ids2.splice(at5, 1));
  return { ...l, order: ids2 };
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

// src/pin.ts
var pinClass = { start: " pin-s", end: " pin-e" };
function pin(c, edges) {
  if (!c.pin) return "";
  const edge3 = c.pin === "start" ? edges?.start === c.id && " pin-s-edge" : edges?.end === c.id && " pin-e-edge";
  return `${pinClass[c.pin]}${edge3 || ""}`;
}
function bandPin(run5, edges) {
  const side2 = run5[0]?.pin;
  if (!side2 || !run5.every((c) => c.pin === side2)) return "";
  if (side2 === "start" && run5.some((c) => c.id === edges.start)) return `${pinClass.start} pin-s-edge`;
  if (side2 === "end" && run5.some((c) => c.id === edges.end)) return `${pinClass.end} pin-e-edge`;
  return pinClass[side2];
}
var densityLabel = (d3, lang) => d3 === "default" ? word(lang, "density") : word(lang, "densityAt", { d: word(lang, d3).toLowerCase() });
function colWidthCss(px5, fallbackCh) {
  if (px5 != null) return `${px5}px`;
  return fallbackCh ? `${fallbackCh}ch` : void 0;
}
function slideRows(b, box6, order2, g) {
  const trs = Array.from(box6?.querySelectorAll("tbody>tr") ?? []);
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
  let at5 = 0;
  for (const c of Array.from(tr.cells)) {
    if (c === target2) return at5;
    at5 += c.colSpan;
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
    const kept5 = /* @__PURE__ */ new Set();
    const order2 = [starts[0], endsRev[0], ...starts.slice(1), ...endsRev.slice(1)].filter((x) => x !== void 0);
    for (const item6 of order2) {
      if (used + item6.w <= budget) {
        kept5.add(item6.idx);
        used += item6.w;
      } else {
        off2.add(item6.idx);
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
  let at5 = 0;
  for (const c of Array.from(tr.cells)) {
    const span3 = c.colSpan;
    const indices = [];
    for (let k = 0; k < span3; k += 1) indices.push(at5 + k);
    at5 += span3;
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
    let at5 = 0;
    for (const c of Array.from(tr.cells)) {
      if (at5 === colIdx && c.colSpan === 1) {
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
      at5 += c.colSpan;
    }
  }
  stick(t);
}
function contentWidth(cell5) {
  const cs = getComputedStyle(cell5);
  const pad4 = (Number.parseFloat(cs.paddingLeft) || 0) + (Number.parseFloat(cs.paddingRight) || 0);
  const range3 = document.createRange();
  let inner = 0;
  for (const node4 of Array.from(cell5.childNodes)) {
    if (node4 instanceof HTMLElement && node4.classList.contains("tbrs")) continue;
    if (node4 instanceof HTMLElement) {
      if (node4.scrollWidth > node4.clientWidth + 1) inner += node4.scrollWidth;
      else if (getComputedStyle(node4).display === "block") {
        range3.selectNodeContents(node4);
        inner += range3.getBoundingClientRect().width;
      } else inner += Math.max(node4.scrollWidth, node4.getBoundingClientRect().width);
    } else if (node4.textContent && node4.textContent.trim()) {
      range3.selectNodeContents(node4);
      inner += range3.getBoundingClientRect().width;
    }
  }
  return Math.ceil(inner + pad4 + 8);
}
function measureAutoFit(t, th3) {
  const tr = th3.parentElement;
  if (!(tr instanceof HTMLTableRowElement)) return 120;
  const colIdx = colIndexOf(tr, th3);
  if (colIdx < 0) return 120;
  let best = WIDTH_MIN;
  for (const row8 of Array.from(t.rows)) {
    if (row8.classList.contains("tbbd") || row8.classList.contains("tbmo")) continue;
    let at5 = 0;
    for (const c of Array.from(row8.cells)) {
      if (at5 === colIdx && c.colSpan === 1) {
        best = Math.max(best, contentWidth(c));
        break;
      }
      at5 += c.colSpan;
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
  const initial2 = startPx ?? Math.round(th3.getBoundingClientRect().width || 120);
  const dir = getComputedStyle(t).direction === "rtl" ? -1 : 1;
  const wrap = t.closest(".tbw");
  const guideH = Math.min(t.offsetHeight, wrap instanceof HTMLElement ? wrap.clientHeight : t.offsetHeight);
  handle.dataset["resizing"] = "true";
  handle.style.setProperty("--guide-h", `${guideH}px`);
  let live3 = initial2;
  let moved7 = false;
  const done2 = (save3) => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    window.removeEventListener("keydown", onKey);
    delete handle.dataset["resizing"];
    handle.style.removeProperty("--guide-h");
    if (save3 && moved7) onCommit(live3);
    else if (!save3) applyColWidth(t, colIdx, startPx, fallbackCh);
  };
  const onMove = (ev2) => {
    moved7 = true;
    live3 = clampWidth(initial2 + (ev2.clientX - e.clientX) * dir);
    handle.setAttribute("aria-valuenow", String(live3));
    handle.setAttribute("aria-valuetext", `${live3} px`);
    applyColWidth(t, colIdx, live3, fallbackCh);
  };
  const onUp = () => done2(true);
  const onCancel = () => done2(false);
  const onKey = (ev2) => {
    if (ev2.key === "Escape") {
      ev2.preventDefault();
      done2(false);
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
  const base2 = currentPx ?? Math.round(th3.getBoundingClientRect().width || 120);
  const rtl2 = getComputedStyle(t).direction === "rtl";
  const step7 = e.shiftKey ? 48 : 16;
  if (e.key === "ArrowRight") {
    e.preventDefault();
    onCommit(clampWidth(base2 + (rtl2 ? -step7 : step7)));
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    onCommit(clampWidth(base2 + (rtl2 ? step7 : -step7)));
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
init_tree();
function reducedMotion() {
  return !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}
function isPinning(el4) {
  const raw = el4?.dataset["pinning"];
  if (!el4 || raw == null) return false;
  return Math.abs(el4.scrollTop - Number(raw)) <= FADE_EPS;
}
function isTableCtrl(cell5) {
  return !!cell5 && (cell5.classList.contains("tbg") || cell5.classList.contains("tbc"));
}
function pinnedStartWidth(cells) {
  let width = 0;
  let stuckLead = true;
  for (let i = 0; i < cells.length; i++) {
    const cell5 = cells[i];
    if (!cell5) continue;
    const sticky = cell5.classList.contains("pin-s") && !cell5.classList.contains("pin-off") || stuckLead && (i === 0 || isTableCtrl(cell5) || isTableCtrl(cells[i - 1]));
    if (sticky) width += cell5.offsetWidth;
    else stuckLead = false;
  }
  return width;
}
function pinnedEndWidth(cells) {
  let width = 0;
  for (let i = cells.length - 1; i >= 0; i--) {
    const cell5 = cells[i];
    if (!cell5 || !cell5.classList.contains("pin-e") || cell5.classList.contains("pin-off")) break;
    width += cell5.offsetWidth;
  }
  return width;
}
function tableSeams(table6, host) {
  const row8 = table6.tHead?.rows.item(table6.tHead.rows.length - 1) ?? table6.tBodies.item(0)?.rows.item(0);
  const cells = row8 ? Array.from(row8.cells) : [];
  host.style.setProperty("--tb-pin-s", `${pinnedStartWidth(cells)}px`);
  host.style.setProperty("--tb-pin-e", `${pinnedEndWidth(cells)}px`);
  host.style.setProperty("--tb-head-h", `${table6.tHead?.offsetHeight ?? 0}px`);
  host.style.setProperty("--tb-foot-h", `${table6.tFoot?.offsetHeight ?? 0}px`);
}
function scrollFade(el4, axis4, opts) {
  const target2 = opts?.host ?? el4;
  let live3 = true;
  const update = () => {
    if (!live3 || !el4.isConnected || el4.clientWidth === 0 && el4.clientHeight === 0) return;
    if (axis4 === "x" || axis4 === "xy") {
      const edge3 = fadeEdge(el4.scrollLeft, el4.clientWidth, el4.scrollWidth);
      el4.dataset["fadeX"] = edge3;
      if (target2 !== el4) target2.dataset["fadeX"] = edge3;
    }
    if (axis4 === "y" || axis4 === "xy") {
      const edge3 = fadeEdge(el4.scrollTop, el4.clientHeight, el4.scrollHeight);
      el4.dataset["fadeY"] = edge3;
      if (target2 !== el4) target2.dataset["fadeY"] = edge3;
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
function frameFades(frame5, pins) {
  const wrap = frame5?.querySelector(".tbw"), t = wrap?.querySelector("table");
  if (!frame5 || !wrap || !t) return void 0;
  const stopFade = scrollFade(wrap, "xy", { host: frame5, table: t });
  const stopPins = pins ? observePins(wrap, t) : void 0;
  return () => (stopFade(), stopPins?.());
}
function visibleAnchor(scroller3) {
  if (typeof scroller3.getBoundingClientRect !== "function") return null;
  const edge3 = scroller3.getBoundingClientRect().top;
  let fallback4 = null;
  for (const child of Array.from(scroller3.children)) {
    if (!(child instanceof HTMLElement) || child.hidden || typeof child.getBoundingClientRect !== "function") continue;
    const rect = child.getBoundingClientRect();
    if (rect.height <= 0) continue;
    const rel = rect.top - edge3;
    if (rel >= -1) return { el: child, top: rel };
    if (!fallback4 && rect.bottom > edge3 + 1) fallback4 = { el: child, top: rel };
  }
  return fallback4;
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
  const moved7 = Math.abs(scroller3.scrollTop - ctx.lastScrollTop) > 1;
  if (!moved7 && ctx.state.following && scroller3.scrollHeight > ctx.lastHeight + 1) {
    pinBottom(scroller3, false);
    ctx.lastScrollTop = scroller3.scrollTop;
    ctx.lastHeight = scroller3.scrollHeight;
    return emitFollow(ctx);
  }
  if (moved7 || !ctx.state.following || gap <= FOLLOW_NEAR) ctx.state = followStep(ctx.state, "scroll", gap);
  if (ctx.state.following) ctx.anchor = null;
  else if (!ctx.anchor || moved7) ctx.anchor = visibleAnchor(scroller3);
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

// src/gesture.ts
init_gesture();
var ARROWS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
var key = (b, item6) => `${b.id ?? ""}
${item6}`;
var speaker;
function say(text8) {
  if (!speaker?.isConnected) {
    speaker = Object.assign(document.createElement("div"), { className: "b-sr" });
    speaker.setAttribute("aria-live", "polite");
    document.body.append(speaker);
  }
  speaker.textContent = text8;
}
var beside = (el4, steps4, run5) => el4.parentElement?.append(
  ...steps4.map(([name, n]) => {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "b-sr", tabIndex: -1, textContent: name });
    b.onclick = () => run5(n);
    return b;
  })
);
function held2(c, o) {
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
  const mark4 = () => {
    el4.dataset["phase"] = p.at;
    el4.setAttribute("aria-pressed", String(o.picked === true || p.at === "pressed" || p.at === "dragging" || p.at === "previewing"));
  };
  const back2 = (ok) => {
    go3({ on: "answer", ok });
    go3({ on: "settled" });
  };
  if (out2) out2.back = back2;
  const send3 = async (cand) => {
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
    mark4();
    if (p.at === "previewing") o.show(p.c);
    if (p.at === "idle" || p.at === "dragging") o.show(null);
    if (p.at === "pressed") say(`${el4.getAttribute("aria-label") ?? ""}, grabbed, ${o.rules.says(o.block, o.grab, start2)}. Arrows move, Enter drops, Escape cancels`);
    if (p.at === "dragging") say("no drop here");
    if (p.at === "previewing") say(o.rules.says(o.block, o.grab, p.c));
    if (fx && fx !== "tap") void send3(fx.send);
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
  const run5 = (n) => {
    if (p.at !== "idle") return;
    go3({ on: "press" });
    nudge(n);
    go3({ on: phase() === "pressed" ? "cancel" : "release" });
  };
  beside(el4, o.rules.steps(o.block, o.grab), run5);
  mark4();
  return run5;
}
function zoomed(el4, keep3, o) {
  const at5 = /* @__PURE__ */ new Map();
  const z = () => typeof keep3["zoom"] === "number" ? keep3["zoom"] : o.min;
  const to2 = (k, live3 = false) => o.apply(keep3["zoom"] = Math.min(o.max, Math.max(o.min, k)), live3);
  const span3 = () => {
    const [a2, b] = [...at5.values()];
    return a2 && b ? Math.hypot(a2[0] - b[0], a2[1] - b[1]) : 0;
  };
  let d0 = 0;
  let z0 = 1;
  el4.style.touchAction = "none";
  el4.addEventListener("pointerdown", (e) => {
    at5.set(e.pointerId, [e.clientX, e.clientY]);
    if (at5.size === 2) [d0, z0] = [span3(), z()];
  });
  el4.addEventListener("pointermove", (e) => {
    if (!at5.has(e.pointerId)) return;
    at5.set(e.pointerId, [e.clientX, e.clientY]);
    if (at5.size === 2 && d0) to2(z0 * span3() / d0, true);
  });
  const up = (e) => {
    at5.delete(e.pointerId);
    if (at5.size < 2 && d0) to2(z());
    if (at5.size < 2) d0 = 0;
  };
  let still5;
  el4.addEventListener("pointerup", up);
  el4.addEventListener("pointercancel", up);
  const wheel = (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    to2(z() * Math.exp(-e.deltaY / 100), true);
    clearTimeout(still5);
    still5 = setTimeout(() => to2(z()), 150);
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
function sends2(el4, c, o) {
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
function ticked2(el4, c, o, reach2) {
  const m = sends2(el4, c, o);
  if (!m) return Promise.resolve(false);
  m.go({ on: "press" });
  m.go({ on: "move", c: o.rules.candidate(o.block, o.grab, reach2) });
  m.go({ on: "release" });
  return m.done();
}
function edited(input5, c, o) {
  const m = sends2(input5, c, o);
  if (!m) return;
  const { go: go3 } = m;
  let gone2 = false;
  const leave2 = (e, how) => {
    if (gone2) return;
    gone2 = true;
    go3(e);
    o.left(how);
  };
  input5.addEventListener("focus", () => m.idle() && (go3({ on: "press" }), go3({ on: "move", c: o.rules.candidate(o.block, o.grab, input5.value) })));
  input5.addEventListener("input", () => go3({ on: "move", c: o.rules.candidate(o.block, o.grab, input5.value) }));
  input5.addEventListener("blur", () => leave2({ on: "release" }, "blur"));
  input5.addEventListener("keydown", (e) => {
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
  const press5 = () => {
    b = o.now();
    start2 = o.rules.start(b, o.grab);
    if (start2 !== null) go3({ on: "press" });
    return start2 !== null;
  };
  const live3 = () => p.at === "pressed" || p.at === "dragging" || p.at === "previewing";
  el4.style.touchAction = "none";
  el4.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || p.at !== "idle" || o.skip?.(e) || !press5()) return;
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
    if (!dir || p.at !== "idle" || o.skip?.(e) || !press5() || start2 === null) return;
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
  const esc2 = (e) => {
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
    if (p.at === "idle") document.removeEventListener("keydown", esc2, true);
    if (!fx || fx === "tap") return;
    document.removeEventListener("keydown", esc2, true);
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
    document.addEventListener("keydown", esc2, true);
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
function commitFill(b, row8, col, inp, targets, send3) {
  if (!row8 || !col || !targets.length) return false;
  const saved = cellValue(b.rows.find((r) => r.id === row8.id)?.cells[col.id]);
  const val = (inp ? parse(col, inp.value) : null) ?? cellValue(at2(row8, col.id));
  if (val === void 0) return false;
  if (inp) inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  send3(val, inp && val !== saved ? [row8.id, ...targets] : targets);
  return true;
}
function tryFillKey(e, b, rows5, p, send3) {
  if (!isFillKey(e)) return false;
  const x = b.columns.find((c) => c.id === p.col), src = rows5.find((r) => r.id === p.row);
  const inp = e.target instanceof HTMLInputElement && e.target.classList.contains("tbi") ? e.target : null;
  if (!commitFill(b, src, x, inp, fillTargets(b, rows5, p.row, p.col), send3)) return false;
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
async function applyFill(b, c, col, value3, ids2, onCell, cellEl) {
  const gesture2 = b.edit;
  if (!gesture2 || !ids2.length) return;
  const reach2 = cellReach(value3);
  for (const row8 of ids2) {
    const p = { row: row8, col };
    await ticked2(cellEl(p), c, { block: b, gesture: gesture2, rules: grid, grab: { row: row8, column: col }, item: `${p.row}
${p.col}`, show: (at5) => onCell(p, at5) }, reach2);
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
    show: (ids2) => {
      if (!ids2 || !ids2.length) return active = null, o.show(null);
      active ??= load();
      o.show(active ? { row: o.row, col: o.col, value: active.value, rows: ids2 } : null);
    },
    send: (ids2) => {
      const cur = active ?? load();
      active = null;
      o.show(null);
      if (cur && ids2.length) o.send(cur.value, ids2);
    }
  });
}

// src/paging.ts
init_dom();
var views = /* @__PURE__ */ new Map();
var MOST = 4;
var calm = (e) => matchMedia("(prefers-reduced-motion: reduce)").matches || getComputedStyle(e).getPropertyValue("--motion").trim() === "0";
var SEEN = Array.from({ length: 21 }, (_, i) => i / 20);
var onScreen = (e) => !!e?.isIntersecting && (e.intersectionRatio >= 0.5 || e.intersectionRect.height * 2 >= (e.rootBounds?.height ?? innerHeight));
var scroller = (e) => {
  for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) return p;
  return document.scrollingElement ?? document.documentElement;
};
var zoom = (s, well, col, keep3, drawn6) => {
  let w2 = typeof keep3["zoom"] === "number" ? keep3["zoom"] : 1;
  let [o, shown10] = [[0, 0], 1];
  const write = (z) => {
    const k = z / w2;
    [w2, shown10] = [z, 1];
    col.classList.remove("zs");
    col.style.cssText = `--z:${z}`;
    well.scrollLeft = (o[0] ?? 0) * k - well.clientWidth / 2;
    scroller(s).scrollTop += (o[1] ?? 0) * (k - 1);
    drawn6(z);
  };
  const apply2 = (z, live3) => {
    if (z === w2 && shown10 === 1) return;
    if (shown10 === 1) o = [well.scrollLeft + well.clientWidth / 2, Math.max(0, Math.min(col.offsetHeight, innerHeight / 2 - well.getBoundingClientRect().top))];
    const was = shown10;
    shown10 = z / w2;
    col.classList.toggle("zs", !live3);
    col.style.transformOrigin = `${o[0] ?? 0}px ${o[1] ?? 0}px`;
    col.style.transform = `scale(${shown10})`;
    if (live3) return;
    if (was === shown10 || calm(s)) write(z);
    else col.addEventListener("transitionend", () => write(z), { once: true });
  };
  zoomed(well, keep3, { min: 1, max: MOST, apply: apply2 });
  well.style.touchAction = "pan-x pan-y";
  col.style.cssText = `--z:${w2}`;
  drawn6(w2);
};
function paging(s, b, had) {
  const n = b.pages.length;
  const keep3 = views.get(String(b.id ?? "")) ?? {};
  views.set(String(b.id ?? ""), keep3);
  const by = (name) => s.querySelector(`button[aria-label="${name}"]`);
  const [prev, next, out2, fit6, into] = ["previous page", "next page", "zoom out", "fit to width", "zoom in"].map(by);
  const [count, well, col] = [s.querySelector(".dcc"), s.querySelector(".dcw"), s.querySelector(".dck")];
  if (!n || !prev || !next || !out2 || !fit6 || !into || !count || !well || !col) return;
  const figs = Array.from(col.children);
  figs.forEach((f, i) => {
    const im = f.querySelector("img");
    const named7 = (e) => (e.setAttribute("aria-label", `${im?.alt ?? ""} Not loaded.`), e.setAttribute("role", "img"), e);
    im?.addEventListener("error", () => im.replaceWith(named7(h("div", "dcx bad", `Page ${i + 1} didn't load. ${b.pages[i]?.alt ?? ""}`))));
  });
  const at5 = () => Math.min(n - 1, Math.max(0, typeof keep3["at"] === "number" ? keep3["at"] : 0));
  let w2 = 1;
  const held6 = () => keep3["top"] = figs[at5()]?.getBoundingClientRect().top;
  const sync2 = () => {
    count.textContent = `page ${at5() + 1} of ${n}`;
    const had2 = document.activeElement;
    [prev.disabled, next.disabled] = [at5() === 0, at5() === n - 1];
    [out2.disabled, fit6.disabled, into.disabled] = [w2 <= 1, w2 <= 1, w2 >= MOST];
    if ([prev, next, out2, fit6, into].some((x) => x.disabled && x === had2)) well.focus({ preventScroll: true });
    fit6.replaceChildren(h("span", "", w2 <= 1 ? "fit" : `${Math.round(w2 * 100)}%`));
  };
  const go3 = (i) => {
    keep3["at"] = Math.min(n - 1, Math.max(0, i));
    s.style.setProperty("--dch", `${s.querySelector(".dch")?.offsetHeight ?? 0}px`);
    figs[at5()]?.scrollIntoView({ block: "start", behavior: calm(s) ? "instant" : "smooth" });
    held6();
    sync2();
    say(`page ${at5() + 1} of ${n}`);
  };
  const seen3 = () => {
    if (!well.isConnected) return s.ownerDocument.removeEventListener("scroll", seen3, true);
    const shown10 = figs.map((f) => f.getBoundingClientRect()).map((r) => Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
    keep3["at"] = shown10.indexOf(Math.max(...shown10));
    held6();
    sync2();
  };
  s.ownerDocument.addEventListener("scroll", seen3, { capture: true, passive: true });
  zoom(s, well, col, keep3, (z) => (w2 = z, sync2()));
  well.addEventListener("keydown", (e) => {
    if (e.key !== "PageDown" && e.key !== "PageUp") return;
    e.preventDefault();
    go3(at5() + (e.key === "PageDown" ? 1 : -1));
  });
  const step7 = (k) => () => well.dispatchEvent(new KeyboardEvent("keydown", { key: k }));
  [prev.onclick, next.onclick] = [() => go3(at5() - 1), () => go3(at5() + 1)];
  [into.onclick, out2.onclick, fit6.onclick] = [step7("+"), step7("-"), step7("0")];
  const top3 = keep3["top"];
  if (typeof top3 === "number") queueMicrotask(() => scroller(s).scrollTop += (figs[at5()]?.getBoundingClientRect().top ?? top3) - top3);
  if (had) queueMicrotask(() => [well, ...s.querySelectorAll("button, a")].find((x) => x.getAttribute("aria-label") === had)?.focus({ preventScroll: true }));
}

// src/render/kind/steps/play.ts
init_dom();

// src/core/kind/steps/ticks.ts
var ticksReading = (i) => i.meta ? `${i.label} \xB7 ${i.meta}` : i.label;
var ticksTappable = (t) => (t.items ?? []).some((i) => i.tap != null);
var ticksName = (t) => t.title?.trim() ? t.title : "Status tracker";
function ticksShown(t) {
  const items2 = t.items ?? [];
  for (let i = items2.length - 1; i >= 0; i--) if (items2[i]?.current === true) return i;
  return items2.length - 1;
}
var ticksEmpty = (t) => t.empty?.trim() ? t.empty : "No status history";
function ticksKey(key4, at5, n) {
  if (key4 === "ArrowLeft") return Math.max(0, at5 - 1);
  if (key4 === "ArrowRight") return Math.min(n - 1, at5 + 1);
  if (key4 === "Home") return 0;
  return key4 === "End" ? n - 1 : null;
}

// src/render/kind/steps/ticks.ts
init_act();
init_dom();

// src/render/kind/steps.ts
init_dom();

// src/core/kind/button.ts
var buttonGroup = (b) => {
  const btn5 = b?.["type"] === "button" ? b : {};
  return typeof btn5.group === "string" && btn5.group.trim() ? btn5.group : null;
};

// src/core/kind/alert.ts
var marks = { ok: "\u2713", warn: "!", bad: "\xD7" };
var alertMark = (b) => b.icon?.trim() ? b.icon : marks[b.tone ?? ""] ?? "i";
var alertDismiss = (b) => typeof b.dismiss === "string" ? b.dismiss : null;
var alertDismissible = (b) => b.dismiss === true || typeof b.dismiss === "string";

// src/render/kind/alert.ts
init_act();
init_dom();

// src/core/kind/boxplot.ts
var TONES = { ok: "--g", warn: "--a", bad: "--r", info: "--c", accent: "--p", mute: "--mute" };
var close = (v) => Math.abs(v - Math.round(v)) < 1e-6;
var decimals = (v) => [0, 1].find((d3) => close(v * 10 ** d3)) ?? 2;
var colour = (tone4) => TONES[tone4 ?? ""] ? `var(${TONES[tone4 ?? ""]})` : toneVar(tone4, "var(--l)") ?? "var(--l)";
var values = (x) => [x.min, x.q1, x.median, x.q3, x.max, ...x.outliers ?? []];
function places(p) {
  return p.boxes.reduce((d3, x) => Math.max(d3, ...values(x).map(decimals)), 0);
}
function axis(p) {
  const all = p.boxes.flatMap((x) => [x.min, x.max, ...x.outliers ?? []]);
  if (!all.length) return null;
  const lo = Math.min(...all), hi = Math.max(...all);
  const raw = hi > lo ? (hi - lo) / 4 : 0.25, pow = 10 ** Math.floor(Math.log10(raw));
  const step7 = pow * ([1, 2, 2.5, 5].find((m) => raw / pow <= m) ?? 10);
  let bottom = Math.floor(lo / step7) * step7, top3 = Math.ceil(hi / step7) * step7;
  if (close((top3 - hi) / step7)) top3 += step7;
  if (close((bottom - lo) / step7) && lo > 0) bottom -= step7;
  return [bottom, top3, step7];
}
function says(p, x) {
  const d3 = places(p), s = (v) => v.toFixed(d3), u = p.unit ? ` ${p.unit}` : "", o = x.outliers ?? [];
  const more = o.length ? `, ${o.length} outlier${o.length > 1 ? "s" : ""}: ${o.map(s).join(", ")}` : "";
  return `${x.name}: median ${s(x.median)}${u}, quartiles ${s(x.q1)} to ${s(x.q3)}, range ${s(x.min)} to ${s(x.max)}${more}`;
}
function readings(p, x) {
  const d3 = places(p), s = (v) => v.toFixed(d3), u = p.unit ? ` ${p.unit}` : "", o = x.outliers ?? [];
  const items2 = [["median", s(x.median) + u], ["Q1\u2013Q3", `${s(x.q1)} \u2013 ${s(x.q3)}`], ["min\u2013max", `${s(x.min)} \u2013 ${s(x.max)}`]];
  if (o.length) items2.push(["outliers", o.map(s).join(", ")]);
  return items2;
}
function ticks2([lo, hi, step7]) {
  const out2 = [];
  for (let i = 0; lo + i * step7 <= hi + step7 / 2; i++) out2.push(lo + i * step7);
  return out2;
}
function grid2(p) {
  const d3 = places(p), s = (v) => v.toFixed(d3);
  return [["", "Min", "Q1", "Median", "Q3", "Max", "Outliers"], ...p.boxes.map((x) => [x.name, ...[x.min, x.q1, x.median, x.q3, x.max].map(s), (x.outliers ?? []).map(s).join(", ") || "\u2014"])];
}

// src/render/kind/boxplot.ts
init_act();
init_dom();

// src/render/kind/button.ts
init_act();
init_dom();
init_icon2();

// src/render/kind/card.ts
init_act();
init_dom();

// src/turn.ts
function settle(k, back2) {
  const up = k.querySelector(back2 ? ":scope>.b-card__back" : ":scope>.b-card__front");
  const away2 = k.querySelector(back2 ? ":scope>.b-card__front" : ":scope>.b-card__back");
  up?.classList.remove("away");
  up?.querySelector(back2 ? ":scope>.b-card__turnbar>.b-card__turn" : ":scope>.b-card__turn")?.focus({ preventScroll: true });
  if (!away2) return;
  void Promise.allSettled(away2.getAnimations().map((a2) => a2.finished)).then(() => away2.classList.toggle("away", k.classList.contains("turned") === back2));
}

// src/core/kind/carousel.ts
var MAX_DOTS = 8;
function carouselIndicator(b) {
  const n = b.blocks.length;
  const want = b.indicators ?? "dots";
  if (n < 2) return "none";
  return want === "dots" && n > MAX_DOTS ? "counter" : want;
}
var slideSaid = (i, n) => `Item ${i + 1} of ${n}`;

// src/carousel.ts
init_tree();
var still = () => !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
var rtl = (e) => globalThis.getComputedStyle?.(e).direction === "rtl";
function stride(track3) {
  const [a2, b] = Array.from(track3.children).filter((e) => e instanceof HTMLElement);
  if (a2 && b) return Math.abs(b.offsetLeft - a2.offsetLeft) || a2.offsetWidth;
  return a2?.offsetWidth || track3.clientWidth;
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
    const edge3 = fadeEdge(track3.scrollLeft, track3.clientWidth, track3.scrollWidth);
    const fits2 = track3.scrollWidth - track3.clientWidth <= 2;
    const at5 = edge3 === "start" ? n - 1 : Math.min(n - 1, Math.round(Math.abs(track3.scrollLeft) / (stride(track3) || 1)));
    for (const [b, off2] of [[prev, edge3 === "none" || edge3 === "end"], [next, edge3 === "none" || edge3 === "start"]]) {
      if (!b) continue;
      b.disabled = off2;
      b.hidden = fits2;
    }
    dots3.forEach((d3, i) => d3.classList.toggle("on", i === at5));
    if (count) count.textContent = `${at5 + 1} / ${n}`;
    if (live3) live3.textContent = slideSaid(at5, n);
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

// src/theme.ts
init_check();

// src/core/look.ts
init_schemes();

// src/core/gate.ts
var RAD = Math.PI / 180;

// src/core/look.ts
var quote = (t) => `"${t.replace(/[\\"]/g, "\\$&")}"`;
var isAxis = (k) => k in rules;
var rule = (s, k) => {
  const t = rules[k];
  const v = s[k];
  return v === void 0 ? "" : t[v] ?? "";
};
function axes(s) {
  let out2 = Object.keys(rules).filter(isAxis).map((k) => rule(s, k)).join("");
  for (const [role2, at5] of Object.entries(drawn)) {
    const l = s.labels?.[role2];
    if (!l) continue;
    out2 += `${at5}{text-transform:${cases[l.case ?? "as-is"]}}`;
    if (l.prefix) out2 += `${at5}::before{content:${quote(l.prefix)}}`;
    if (l.suffix) out2 += `${at5}::after{content:${quote(l.suffix)}}`;
  }
  return out2;
}
var vars = (t) => Object.entries(t).map(([k, v]) => `${k}:${v}`);
var schemeVars = (s) => [...vars(s.tokens), ...Object.entries(s.tones ?? {}).map(([k, v]) => `--tone-${k}:${v}`)];
function proseVars(prose3) {
  if (!prose3) return "";
  let out2 = "";
  for (const name of ["compact", "body", "doc"]) {
    const t = prose3[name];
    if (t) out2 += `--pr-${name}-size:${t.size};--pr-${name}-leading:${t.leading};--pr-${name}-flow:${t.flow};`;
  }
  return out2;
}
function css(look, style = {}) {
  if ("tokens" in look) return `:root{${schemeVars(look).join(";")};color-scheme:${look["color-scheme"]}}`;
  const all = (entries3) => entries3.map((d3) => `${d3};`).join("");
  const head7 = `color-scheme:light dark;--space:${style.space ?? 1};--motion:${style.motion ?? 1};`;
  const tiles2 = { ...defaultStyle, "--radius": `${(style.radius ?? 1) * 12}px`, "--ease": curves[style.easing ?? "standard"] };
  return `:root{${head7}${all(vars(tiles2))}${proseVars(style.prose)}${all(schemeVars(look.light))}}@media (prefers-color-scheme: dark){:root{${all(schemeVars(look.dark))}}}${axes(style)}`;
}
var tiles = `:where(:root){${vars(defaultStyle).join(";")}}`;

// src/theme.ts
init_icon2();

// src/render/chrome.ts
init_act();
init_dom();
init_icon2();

// src/core/field/currency.ts
function grouped2(text8) {
  const minus = text8.trimStart().startsWith("-") ? "-" : "";
  const kept5 = text8.replace(/[^\d.]/g, "");
  const at5 = kept5.indexOf(".");
  const whole = (at5 < 0 ? kept5 : kept5.slice(0, at5)).replace(/^0+/, "") || (/^[0.]/.test(kept5) ? "0" : "");
  const part3 = at5 < 0 ? "" : `.${kept5.slice(at5 + 1).replace(/\./g, "")}`;
  return minus + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + part3;
}
function ungrouped(shown10) {
  const raw = shown10.replace(/,/g, "").trim();
  const n = Number(raw);
  return raw && raw !== "-" && raw !== "." && Number.isFinite(n) ? n : null;
}
var kept = (typed5, at5) => typed5.slice(0, at5).replace(/[^\d.]/g, "").length;
function caret(shown10, count) {
  let seen3 = 0;
  for (let i = 0; i < shown10.length; i++) {
    if (seen3 === count) return i;
    if (/[\d.]/.test(shown10.charAt(i))) seen3++;
  }
  return shown10.length;
}

// src/core/field/number.ts
var PLACES = 6;
var numStride = (x) => x.step != null && x.step > 0 ? x.step : 1;
function numClamp(x, n) {
  const lo = x.min ?? -Infinity;
  const held6 = Math.min(Math.max(n, lo), Math.max(x.max ?? Infinity, lo));
  if (x.precision == null) return held6;
  const k = 10 ** Math.min(x.precision, PLACES);
  return Math.round(held6 * k) / k;
}
var numStepped = (x, n, times) => numClamp(x, n + numStride(x) * times);
var numShown = (x, n) => x.precision == null ? String(Number(n.toFixed(PLACES))) : n.toFixed(Math.min(x.precision, PLACES));
var numCan = (x, n, up) => !x.disabled && !x.read_only && (up ? x.max == null || n < x.max : x.min == null || n > x.min);
function numCommitted(x, text8, was) {
  const t = text8.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? numClamp(x, n) : was;
}
function numKeyed(x, key4, shift, n) {
  const times = shift ? 10 : 1;
  if (key4 === "ArrowUp") return numStepped(x, n, times);
  if (key4 === "ArrowDown") return numStepped(x, n, -times);
  if (key4 === "Home") return x.min ?? null;
  if (key4 === "End") return x.max ?? null;
  return null;
}

// src/core/field/slider.ts
var reads = (x, n) => {
  const t = String(Number(n.toFixed(6)));
  return x.unit ? `${t}\xA0${x.unit}` : t;
};
var along2 = (x, n) => x.max > x.min ? Math.min(1, Math.max(0, (n - x.min) / (x.max - x.min))) : 0;

// src/core/field/changed.ts
function defaultValue(d3) {
  return typeof d3 === "object" && d3 !== null && "value" in d3 ? d3.value : d3;
}
function defaultLabel(d3) {
  return typeof d3 === "object" && d3 !== null && "label" in d3 && typeof d3.label === "string" && d3.label.length > 0 ? d3.label : null;
}
function initialValue(x) {
  if (x.type === "toggle") return x.value === true;
  if (x.type === "slider") return x.value ?? x.min;
  if (x.type === "tick") return x.on === true ? x.value ?? "" : false;
  if (x.type === "text" || x.type === "picker" || x.type === "secret" || x.type === "search" || x.type === "date" || x.type === "time" || x.type === "colour" || x.type === "number" || x.type === "cascader") return x.value ?? null;
  return null;
}
function asText(now2) {
  if (typeof now2 === "string") return now2;
  if (typeof now2 === "number" || typeof now2 === "boolean") return String(now2);
  return "";
}
function matchesDefault(now2, want, currency) {
  if (typeof want === "boolean") return now2 === true === want;
  if (typeof want === "number") {
    let got = null;
    if (typeof now2 === "number") got = now2;
    else if (typeof now2 === "string") {
      if (currency) got = ungrouped(now2);
      else {
        const t = now2.trim();
        got = t.length > 0 ? Number(t) : null;
      }
    }
    return got != null && Number.isFinite(got) && got === want;
  }
  return asText(now2) === want;
}
function isSlider(x) {
  return x.type === "slider" && "min" in x && typeof x.min === "number" && "max" in x && typeof x.max === "number";
}
function currencyOf(x) {
  return x.type === "text" && "currency" in x && typeof x.currency === "string" ? x.currency : null;
}
function isChanged(x, current2) {
  if (x.changed === true) return true;
  if (x.changed === false) return false;
  if (x.default == null) return false;
  const now2 = current2 !== void 0 && current2 !== null ? current2 : initialValue(x);
  return !matchesDefault(now2, defaultValue(x.default), currencyOf(x) != null);
}
function defaultNote(x, current2, word6) {
  if (!isChanged(x, current2) || x.default == null) return null;
  const label6 = defaultLabel(x.default);
  if (label6 != null) return label6;
  const v = defaultValue(x.default);
  const code2 = currencyOf(x);
  let shown10;
  if (isSlider(x) && typeof v === "number") shown10 = reads(x, v);
  else if (x.type === "number" && typeof v === "number") shown10 = numShown(x, v);
  else if (code2 != null && typeof v === "number") shown10 = `${code2} ${grouped2(String(v))}`;
  else if (typeof v === "boolean") shown10 = v ? "on" : "off";
  else shown10 = String(v);
  return `${word6("default")} ${shown10}`;
}

// src/render/kind/form.ts
init_files();
init_eval();

// src/core/kind/form.ts
var formColumns = (b) => (b.columns ?? 0) > 1 ? b.columns ?? 0 : 0;
var formFields = (b) => [...b.fields ?? [], ...(b.groups ?? []).flatMap((g) => g.fields)];
var groupKey = (g) => g.id ? g.id : g.label;
function groupCheck(g, read4, hidden4) {
  const toggles2 = g.fields.filter((f) => f.type === "toggle" && !hidden4?.has(f.name));
  if (!toggles2.length) return null;
  const on = toggles2.filter(read4).length;
  if (on === toggles2.length) return "all";
  return on > 0 ? "some" : "none";
}
function groupPatch(g, next, hidden4, disabled) {
  const out2 = {};
  for (const f of g.fields) {
    if (f.type === "toggle" && !hidden4?.has(f.name) && !disabled?.has(f.name)) out2[f.name] = next;
  }
  return out2;
}
var SAID = { dirty: "Unsaved changes", saving: "Saving\u2026", saved: "Saved", conflict: "Not saved: changed elsewhere, reload to see it" };
var said2 = (s) => s ? SAID[s] ?? s : "";

// src/core/field/cascader.ts
var AUTO_SEARCH = 8;
var branch = (o) => (o.children?.length ?? 0) > 0;
function casWalk(x, path2) {
  let level2 = x.options;
  const out2 = [];
  for (const v of path2) {
    const o = level2.find((c) => c.value === v);
    if (!o) return null;
    out2.push(o);
    level2 = o.children ?? [];
  }
  return out2;
}
var casSeparator = (x) => x.path_separator ?? " / ";
var casLabels = (x, path2) => (casWalk(x, path2) ?? []).map((o) => o.label);
function casPaths(x) {
  const out2 = [];
  const go3 = (level2, at5) => {
    for (const o of level2.filter((c) => !c.disabled)) {
      const here = { values: [...at5.values, o.value], labels: [...at5.labels, o.label] };
      if (!branch(o) || x.change_on_select) out2.push(here);
      go3(o.children ?? [], here);
    }
  };
  go3(x.options, { values: [], labels: [] });
  return out2;
}
function casSearched(x) {
  const count = (l) => l.reduce((n, o) => n + 1 + count(o.children ?? []), 0);
  return x.search ?? count(x.options) >= AUTO_SEARCH;
}
function casFound(x, q) {
  const words5 = q.toLowerCase().split(/\s+/).filter(Boolean);
  return casPaths(x).filter((p) => words5.every((w2) => p.labels.join(" ").toLowerCase().includes(w2)));
}
function casColumns(x, trail4) {
  const out2 = [x.options];
  for (const o of casWalk(x, trail4) ?? []) if (branch(o)) out2.push(o.children ?? []);
  return out2;
}
var casEnds = (x, o) => !o.disabled && (!branch(o) || !!x.change_on_select);
var casOpens = (o) => !o.disabled && branch(o);

// src/render/field/cascader.ts
init_files();
init_dom();

// src/render/field/_view.ts
init_words();

// src/core/field/colour.ts
init_schemes();
var swatches = (x) => {
  const out2 = [];
  for (const n of x.palette ?? seriesNames) {
    const k = seriesNames.indexOf(n);
    if (k >= 0) out2.push([k, n]);
  }
  return out2;
};

// src/render/field/colour.ts
init_dom();

// src/core/field/date.ts
var dayStart = (x, locale) => x.value ?? (x.today === true ? locale.today ?? "" : "");
var dayShown = (day3, locale) => dated(day3, locale.era === "be", locale.lang === "th");
var civil = (z0) => {
  const z = z0 + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const m = mp < 10 ? mp + 3 : mp - 9;
  return [yoe + era * 400 + (m <= 2 ? 1 : 0), m, doy - Math.floor((153 * mp + 2) / 5) + 1];
};
var first = (y0, m0) => {
  const at5 = y0 * 12 + m0 - 1;
  const ym = Math.floor(at5 / 12);
  const m = at5 - ym * 12 + 1;
  const y = m <= 2 ? ym - 1 : ym;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (m > 2 ? m - 3 : m + 9) + 2) / 5);
  return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468;
};
var pad = (n, w2) => String(n).padStart(w2, "0");
var iso2 = (n) => {
  const [y, m, d3] = civil(n);
  return `${pad(y, 4)}-${pad(m, 2)}-${pad(d3, 2)}`;
};
var num2 = (day3) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day3);
  if (!m) return null;
  const n = first(Number(m[1]), Number(m[2])) + Number(m[3]) - 1;
  return iso2(n) === day3 ? n : null;
};
var TOKENS = {
  today: ["dpToday", (t) => [t, t]],
  yesterday: ["dpYesterday", (t) => [t - 1, t - 1]],
  "last-7-days": ["dpLast7", (t) => [t - 6, t]],
  "last-30-days": ["dpLast30", (t) => [t - 29, t]],
  "this-month": ["dpThisMonth", (t, y, m) => [first(y, m), t]],
  "last-month": ["dpLastMonth", (_, y, m) => [first(y, m - 1), first(y, m) - 1]],
  "this-quarter": ["dpThisQuarter", (t, y, m) => [first(y, Math.floor((m - 1) / 3) * 3 + 1), t]]
};
function presetSpan(p, today2, min, max) {
  let span3;
  if (typeof p === "string") {
    const t = today2 == null ? null : num2(today2);
    const rule22 = TOKENS[p];
    if (t == null || !rule22) return null;
    const [y, m] = civil(t);
    span3 = rule22[1](t, y, m);
  } else {
    const [a2 = "", b = a2] = p.value.split("/");
    const [x, y] = [num2(a2), num2(b)];
    span3 = x == null || y == null ? null : [x, y];
  }
  if (!span3) return null;
  const lo = Math.max(span3[0], (min ? num2(min) : null) ?? -Infinity);
  const hi = Math.min(span3[1], (max ? num2(max) : null) ?? Infinity);
  return lo <= hi ? [iso2(lo), iso2(hi)] : null;
}
var presetLabel = (p, word6) => typeof p === "string" ? word6(TOKENS[p]?.[0] ?? "") : p.label;
function monthOf(day3, by) {
  const n = num2(day3);
  if (n == null) return null;
  const [y, m] = civil(n);
  return iso2(first(y, m + by));
}
function dayGrid(start2) {
  const n = num2(start2);
  if (n == null) return [];
  const lead2 = ((n + 4) % 7 + 7) % 7;
  const m = start2.slice(5, 7);
  const out2 = Array.from({ length: lead2 }, () => null);
  for (let d3 = n; iso2(d3).slice(5, 7) === m; d3++) out2.push(iso2(d3));
  return out2;
}
var daySpan = (a2, b) => {
  const [x, y] = [num2(a2), num2(b)];
  return x == null || y == null ? 0 : y - x + 1;
};
var monthHeading = (start2, locale) => dayShown(start2, locale).replace(/^\d+ /, "");
var dayClicked = (pending, day3) => pending == null ? { pending: day3, range: null } : { pending: null, range: pending <= day3 ? `${pending}/${day3}` : `${day3}/${pending}` };

// src/render/field/date.ts
init_files();
init_ctx();
init_dom();

// src/render/field/number.ts
init_files();
init_ctx();
init_dom();

// src/core/field/picker.ts
var SEGMENTS = 4;
var AUTO_SEARCH2 = 8;
var once2 = (all) => [...new Set(all.filter((o) => o != null && o !== "").map(String))];
var choices = (x) => once2([x.value, ...x.options ?? []]);
var segments = (x) => {
  if (x.as !== "segmented") return null;
  const all = once2([...x.options ?? [], x.value]);
  return all.length <= SEGMENTS ? all : null;
};
var searched = (x) => !!(x.multi || x.create || x.query || x.search === true || x.search == null && segments(x) == null && (x.options?.length ?? 0) >= AUTO_SEARCH2);
function shortlist(x, q, picked4) {
  const all = choices(x);
  const words5 = q.toLowerCase().split(/\s+/).filter(Boolean);
  const typed5 = q.trim();
  const known = [...all, ...picked4].some((o) => o.toLowerCase() === typed5.toLowerCase());
  const hits2 = all.filter((o) => words5.every((w2) => o.toLowerCase().includes(w2)) && !(x.multi && picked4.includes(o)));
  return { hits: hits2, add: x.create && typed5 && !known ? typed5 : null };
}

// src/render/field/picker.ts
init_dom();

// src/render/field/_combo.ts
init_files();

// src/core/field/match.ts
function hits(text8, q) {
  const t = text8.toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w2) => t.includes(w2));
}
function typing(send3, busy3, wait = 250) {
  let due;
  let flying = false;
  let next;
  const go3 = (q) => {
    flying = true;
    busy3(true);
    void Promise.resolve(send3(q)).then(land2, land2);
  };
  const land2 = () => {
    flying = false;
    const q = next;
    next = void 0;
    if (q === void 0) busy3(false);
    else go3(q);
  };
  const now2 = (q) => {
    clearTimeout(due);
    if (flying) next = q;
    else go3(q);
  };
  const key4 = (q) => {
    clearTimeout(due);
    due = setTimeout(() => now2(q), wait);
  };
  return { key: key4, now: now2 };
}
var rec2 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
function text2(v) {
  if (typeof v === "string" || typeof v === "number") return String(v);
  return rec2(v) ? text2(v["text"]) : "";
}
function said3(r) {
  if (!rec2(r)) return "";
  if (Array.isArray(r["cells"])) {
    const rail2 = rec2(r["rail"]) ? [text2(r["rail"]["label"]), text2(r["rail"]["sub"])] : [];
    return [...rail2, ...r["cells"].map(said3)].join(" ");
  }
  return (rec2(r["cells"]) ? Object.values(r["cells"]) : [r["title"], r["subtitle"], r["value"]]).map(text2).join(" ");
}

// src/render/field/_combo.ts
init_dom();

// src/render/field/scan.ts
init_files();
init_dom();

// src/render/field/upload.ts
init_files();
init_ctx();
init_dom();

// src/render/field/search.ts
init_files();
init_keys();
init_ctx();
init_dom();

// src/render/field/_input.ts
init_ctx();
init_dom();

// src/render/field/secret.ts
init_dom();

// src/sign/index.ts
init_files();
var WIDE = 600;
var MARGIN = 16;
var MAX = [1200, 400];
var el2 = (tag3, cls = "", ...kids5) => {
  const e = document.createElement(tag3);
  e.className = cls;
  e.append(...kids5);
  return e;
};
var btn2 = (label6, f, cls = "", name = "", off2 = false) => {
  const b = Object.assign(el2("button", cls, el2("span", "", label6)), { type: "button", disabled: off2, onclick: f });
  if (name) b.setAttribute("aria-label", name);
  return b;
};
var hidden = (e) => (e.setAttribute("aria-hidden", "true"), e);
function ink(x, strokes, k, dx, dy) {
  x.lineCap = "round";
  x.lineJoin = "round";
  const at5 = (p) => [(p.x - dx) * k, (p.y - dy) * k];
  for (const s of strokes) {
    const first4 = s[0];
    if (!first4) continue;
    if (s.length === 1) {
      x.beginPath();
      x.arc(...at5(first4), first4.w * k / 2, 0, Math.PI * 2);
      x.fill();
      continue;
    }
    let from = at5(first4);
    s.forEach((p, i) => {
      const next = s[i + 1];
      if (!i) return;
      const to2 = next ? at5({ x: (p.x + next.x) / 2, y: (p.y + next.y) / 2, w: p.w }) : at5(p);
      x.beginPath();
      x.moveTo(...from);
      x.quadraticCurveTo(...at5(p), ...to2);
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
  return new Promise((done2) => c.toBlob(done2, "image/png"));
}
function lettered(name, face8) {
  const size = 64, c = document.createElement("canvas"), x = c.getContext("2d");
  if (!x || !name) return Promise.resolve(null);
  x.font = `${size}px ${face8}`;
  const bw = x.measureText(name).width + MARGIN * 2, bh = size * 1.5 + MARGIN * 2, k = Math.min(2, MAX[0] / bw, MAX[1] / bh);
  Object.assign(c, { width: Math.round(bw * k), height: Math.round(bh * k) });
  x.font = `${size * k}px ${face8}`;
  x.textBaseline = "middle";
  x.fillText(name, MARGIN * k, c.height / 2);
  return new Promise((done2) => c.toBlob(done2, "image/png"));
}
function pad2(w2, o) {
  const canvas = hidden(el2("canvas"));
  const box6 = el2("div", o.off ? "sigp off" : "sigp", canvas, hidden(el2("span", "sigx", "\xD7")), hidden(el2("span", "sigh", w2(o.off ? "signOff" : "signHere"))));
  box6.setAttribute("role", "img");
  const strokes = [];
  let last;
  const name = () => box6.setAttribute("aria-label", `${w2("signPad")}: ${w2(strokes.length ? "signed" : "signEmpty")}`);
  const paint2 = (live3) => {
    const r = window.devicePixelRatio || 1, cw = Math.round(box6.clientWidth * r), ch = Math.round(box6.clientHeight * r);
    if (canvas.width !== cw || canvas.height !== ch) Object.assign(canvas, { width: cw, height: ch });
    const x = canvas.getContext("2d");
    box6.classList.toggle("ink", strokes.length > 0 || !!live3);
    name();
    if (!x) return;
    x.clearRect(0, 0, cw, ch);
    x.strokeStyle = x.fillStyle = getComputedStyle(box6).color;
    ink(x, live3 ? [...strokes, live3] : strokes, r, 0, 0);
  };
  const point2 = (e) => {
    const b = box6.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    const pen2 = e.pointerType === "pen" && e.pressure > 0;
    const speed = last && e.timeStamp > last.t ? Math.hypot(x - last.x, y - last.y) / (e.timeStamp - last.t) : 0;
    last = { x, y, t: e.timeStamp };
    return { x, y, w: pen2 ? 1.5 + 1.5 * e.pressure : 3 - 1.5 * Math.min(1, speed / 2) };
  };
  const opens2 = () => !!o.open && !(o.inPlace?.() ?? false);
  if (o.open && !o.off) {
    box6.tabIndex = 0;
    box6.onclick = () => opens2() && o.open?.();
    box6.onkeydown = (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      o.open?.();
    };
  }
  if (!o.off) {
    let cur = [];
    const done2 = (s) => (strokes.push(s), cur = [], paint2(null), o.drawn?.(), true);
    box6.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || opens2()) return;
      last = void 0;
      cur = [point2(e)];
    });
    box6.addEventListener("pointermove", (e) => {
      if (!cur.length || !e.buttons) return;
      const all = e.getCoalescedEvents?.() ?? [];
      for (const c of all.length ? all : [e]) cur.push(point2(c));
    });
    const rules2 = { word: () => "draw", start: () => [], candidate: (_b, _g, r) => r, nudge: () => null, steps: () => [], says: () => w2("signed") };
    steered(box6, { rules: rules2, grab: null, now: () => null, reach: () => [...cur], show: (c) => paint2(c), send: done2, tap: () => cur.length && done2(cur), skip: opens2 });
  }
  name();
  return { el: box6, clear: () => (strokes.length = 0, paint2(null)), png: () => png(strokes) };
}
function sign(label6, w2) {
  const dlg = el2("dialog", "sigd");
  dlg.setAttribute("aria-label", label6);
  return new Promise((done2) => {
    const close3 = (out2) => (dlg.close(), dlg.remove(), done2(out2));
    const ok = btn2(w2("signDone"), async () => close3(await p.png() ?? void 0), "primary", "", true);
    const clear = btn2(w2("signClear"), () => (p.clear(), ok.disabled = clear.disabled = true), "", "", true);
    const p = pad2(w2, { off: false, drawn: () => ok.disabled = clear.disabled = false });
    const head7 = el2("div", "sign", btn2(w2("cancel"), () => close3()), el2("span", "tw", label6));
    dlg.append(el2("div", "sigw", head7, el2("p", "sigt", w2("sideways")), p.el, el2("div", "sigb", clear, ok)));
    dlg.addEventListener("cancel", (e) => (e.preventDefault(), close3()));
    document.body.append(dlg);
    dlg.showModal();
  });
}
function inked(src, label6) {
  const i = el2("span", "sigi");
  i.setAttribute("role", "img");
  i.setAttribute("aria-label", label6);
  i.style.setProperty("--sig", `url("${src.replace(/"/g, "%22")}")`);
  return i;
}
function signing(box6, x, o) {
  const w2 = o.w, label6 = x.label ?? x.name, off2 = !o.file, locked = x.enabled === false;
  let row8 = x.file ? { name: x.file.name ?? x.file.id, size: 0, mime: "image/png", state: "done", part: 1, id: x.file.id, src: x.file.src ?? void 0 } : void 0;
  let kept5, editing = !row8, p, typing4 = false, alt;
  const typed5 = Object.assign(el2("input", "sigy"), { type: "text", autocomplete: "name" });
  typed5.setAttribute("aria-label", `${w2("signName")}: ${label6}`);
  typed5.onchange = async () => {
    const name = typed5.value.trim();
    if (!name) return clear();
    const blob = await lettered(name, getComputedStyle(typed5).fontFamily);
    if (typed5.value.trim() === name) take(blob, false, name);
  };
  const ids2 = () => row8?.state === "done" && row8.id != null ? [row8.id] : [];
  const busy3 = () => ({ up: row8?.state === "uploading" ? 1 : 0, failed: row8?.state === "failed" ? 1 : 0 });
  const changed = (commit) => (paint2(), o.changed(ids2(), busy3(), commit));
  const go3 = (r) => o.file && send(r, o.file, o.about, () => row8 === r && changed(r.state === "done"));
  const take = (blob, inPlace, name) => {
    if (!blob) return;
    alt = name;
    if (row8 !== kept5) row8?.stop?.abort();
    const r = { name: `${slug(label6, "signature")}.png`, size: blob.size, mime: "image/png", state: "uploading", part: 0, blob, src: URL.createObjectURL(blob) };
    [row8, kept5, editing] = [r, void 0, inPlace];
    if (!inPlace) p = void 0;
    changed(false);
    go3(r);
  };
  const wide2 = () => box6.clientWidth >= WIDE;
  const full2 = async () => take(await sign(label6, w2), false);
  const line7 = (r) => {
    if (r.state === "uploading") return fill2(w2("uploading"), { p: Math.round(r.part * 100) });
    if (r.state === "failed") return w2("failed");
    return [r.name, r.size ? sized(r.size) : ""].filter(Boolean).join(" \xB7 ");
  };
  const shown10 = (r) => r.src ? inked(r.src, alt ?? label6) : el2("span", "fun", r.name);
  const named7 = (k, f, dim = off2) => btn2(w2(k), f, "", `${w2(k)}: ${label6}`, dim);
  const clear = () => (p?.clear(), typed5.value = "", row8 !== kept5 && row8?.stop?.abort(), row8 = kept5, changed(true));
  const paint2 = (to2) => {
    const held6 = document.activeElement instanceof HTMLElement && box6.contains(document.activeElement) ? document.activeElement.getAttribute("aria-label") : null;
    draw4();
    const focus = to2 ?? held6;
    if (focus) ([...box6.querySelectorAll("[aria-label]")].find((e) => e.getAttribute("aria-label") === focus) ?? box6.querySelector("button"))?.focus();
  };
  const draw4 = () => {
    const error = x.error ? [el2("span", "fe", x.error)] : [];
    if (locked) return box6.replaceChildren(...error, ...row8 ? [shown10(row8)] : []);
    const status3 = row8 && (!editing || row8.state !== "done") ? [el2("span", row8.state === "failed" ? "fus bad" : "fus", line7(row8))] : [];
    const retry = row8?.state === "failed" ? [named7("retry", () => row8 && go3(row8), false)] : [];
    if (row8 && !editing) {
      const change = named7("signChange", () => wide2() || typing4 ? ([kept5, editing, p] = [row8, true, void 0], paint2()) : full2());
      return box6.replaceChildren(...error, shown10(row8), el2("div", "fub", ...status3, ...retry, change));
    }
    const at5 = p ??= pad2(w2, { off: off2, open: full2, inPlace: wide2, drawn: async () => take(await at5.png(), true) });
    const swap = x.typed === false || off2 ? [] : [named7(typing4 ? "signDraw" : "signType", () => (typing4 = !typing4, paint2(typing4 ? `${w2("signName")}: ${label6}` : `${w2("signType")}: ${label6}`)))];
    const back2 = kept5 ? [named7("cancel", () => ([row8, kept5, editing, p] = [kept5, void 0, false, void 0], paint2()), false)] : [];
    box6.replaceChildren(...error, typing4 ? typed5 : at5.el, el2("div", "fub", named7("signClear", clear), ...swap, ...back2, ...status3, ...retry));
  };
  paint2();
  return { sent: ids2, busy: busy3 };
}

// src/render/field/signature.ts
init_dom();

// src/render/field/slider.ts
init_ctx();
init_dom();

// src/core/field/code.ts
function codeDigits(text8, len) {
  return text8.replace(/[^0-9]/g, "").slice(0, Math.max(1, len));
}

// src/core/field/rich.ts
function marked(t, open2, close3 = open2) {
  const start2 = t.start + open2.length;
  const end = t.end + open2.length;
  return { value: t.value.slice(0, t.start) + open2 + t.value.slice(t.start, t.end) + close3 + t.value.slice(t.end), start: start2, end };
}
var ITEM = /^(\s*)(?:[-*+]|\d+[.)])\s+/;
function listed(t, numbered) {
  return lines2(t, (line7, i) => line7.replace(ITEM, "$1").replace(/^(\s*)/, `$1${numbered ? `${i + 1}. ` : "- "}`));
}
function plain2(t) {
  return lines2(t, (line7) => line7.replace(ITEM, "$1").replace(/<\/?ins>|\*\*|~~|\*/g, ""));
}
function lines2(t, f) {
  const from = t.start > 0 ? t.value.lastIndexOf("\n", t.start - 1) + 1 : 0;
  const stop3 = t.value.indexOf("\n", t.end);
  const to2 = stop3 < 0 ? t.value.length : stop3;
  const out2 = t.value.slice(from, to2).split("\n").map(f).join("\n");
  return { value: t.value.slice(0, from) + out2 + t.value.slice(to2), start: from, end: from + out2.length };
}

// src/render/field/text.ts
init_ctx();
init_dom();

// src/core/field/tick.ts
var tickHeld = (x, v) => !!x.error && v !== false && String(v ?? "") === String(x.value ?? "");

// src/render/field/tick.ts
init_dom();

// src/render/field/time.ts
init_ctx();
init_dom();

// src/render/field/toggle.ts
init_dom();

// src/render/kind/form.ts
init_act();
init_ctx();
init_dom();

// src/render/autosave.ts
init_dom();

// src/render/group.ts
init_eval();
init_dom();

// src/core/kind/numpad.ts
var padKeys = [
  ["7", "7", null],
  ["8", "8", null],
  ["9", "9", null],
  ["undo", null, "padUndo"],
  ["4", "4", null],
  ["5", "5", null],
  ["6", "6", null],
  ["-", "\u2212", "padMinus"],
  ["1", "1", null],
  ["2", "2", null],
  ["3", "3", null],
  [".", ".", "padPoint"],
  ["0", "0", null],
  ["next", null, "padNext"]
];
var takesNumpad = (f) => f.type === "number" || f.type === "text" && f.keyboard === "number" && f.lines == null && f.code == null && f.currency == null;
var padFields = (b) => b.numpad ? formFields(b).filter(takesNumpad) : [];
function padTyped(value3, key4) {
  if (key4 === "-") return value3.startsWith("-") ? value3.slice(1) : `-${value3}`;
  const sign3 = value3.startsWith("-") ? "-" : "";
  const digits = value3.slice(sign3.length);
  if (key4 === ".") return digits.includes(".") ? value3 : `${sign3}${digits || "0"}.`;
  return `${sign3}${digits === "0" ? "" : digits}${key4}`;
}
function padNext(values6, at5) {
  for (let k = 1; k <= values6.length; k++) {
    const i = (at5 + k) % values6.length;
    if (i !== at5 && !(values6[i] ?? "").trim()) return i;
  }
  return null;
}

// src/render/numpad.ts
init_dom();

// src/render/kind/carousel.ts
init_dom();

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
  const step7 = nice(hi > lo ? (hi - lo) / 2 : Math.max(Math.abs(hi), 1) / 2);
  const low2 = Math.floor(lo / step7) * step7;
  let top3 = Math.max(Math.ceil(hi / step7) * step7, low2 + step7);
  if (Math.round((top3 - low2) / step7) % 2 === 1) top3 += step7;
  return [low2, top3];
}
function axis2(c) {
  if (c.chart === "line") return lineAxis(c);
  let min = 0, max = 0;
  for (let i = 0; i < c.x.length; i++) {
    const at5 = (line7) => c.series.filter((s) => isLine(c, s) === line7).flatMap((s) => s.values[i] === void 0 ? [] : [s.values[i] ?? 0]);
    const bars2 = at5(false), lines6 = at5(true);
    const bMax = c.chart !== "bar" ? bars2.filter((v) => v > 0).reduce((a2, v) => a2 + v, 0) : Math.max(0, ...bars2);
    const bMin = c.chart !== "bar" ? bars2.filter((v) => v < 0).reduce((a2, v) => a2 + v, 0) : Math.min(0, ...bars2);
    max = Math.max(max, bMax, ...lines6);
    min = Math.min(min, bMin, ...lines6);
  }
  if (min >= 0) return [0, nice(max * 1.04)];
  const loRaw = min * 1.04, hiRaw = max * 1.04;
  const step7 = nice((hiRaw - loRaw) / 4);
  let lo = Math.floor(loRaw / step7) * step7;
  let hi = Math.ceil(hiRaw / step7) * step7;
  if (Math.round((hi - lo) / step7) % 2 === 1) {
    if (max > 0) hi += step7;
    else lo -= step7;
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
      out2.sort((a2, b) => a2[0] - b[0]);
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
  const sign3 = v < 0 ? "-" : "", a2 = Math.abs(v), st = stepOf(c, s);
  const m = money(c);
  if (c.format === "money" && a2 >= 1e6) return `${sign3}${m}${fixed(a2 / 1e6, Math.max(1, decimals2(st / 1e6)))}M`;
  if (c.format === "money" && a2 >= 1e3) return `${sign3}${m}${fixed(a2 / 1e3, decimals2(st / 1e3))}K`;
  if (c.format === "money") return `${sign3}${m}${fixed(a2, decimals2(st))}`;
  return `${sign3}${fixed(a2, decimals2(st))}${c.format === "percent" ? "%" : ""}`;
}
var point = (c, g) => {
  const i = c.x.indexOf(g.at);
  const s = c.series.find((x) => x.name === g.series);
  const v = s?.values[i];
  return s && i >= 0 && v !== void 0 ? [s, v] : null;
};
function moved3(c, g, from, by) {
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
    return s && r.steps !== 0 ? moved3(c, g, s.y, r.steps) : s;
  },
  nudge: (c, g, from, n) => {
    if (!chart.word(c, g) || n.dir === "left" || n.dir === "right") return null;
    const next = moved3(c, g, from.y, (n.dir === "up" ? 1 : -1) * (n.big ? 10 : 1));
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
function value2(v, c) {
  if (v === void 0) return "\u2014";
  const a2 = Math.abs(v), f = c.format, m = money(c);
  const sign3 = v < 0 ? "-" : "";
  if (f === "percent") return `${sign3}${group(a2, true)}%`;
  if (f !== "money") return sign3 + group(a2, false);
  if (a2 >= 1e6) return `${sign3}${m}${group(a2 / 1e6, true)}M`;
  if (a2 >= 1e3) return `${sign3}${m}${group(a2 / 1e3, false)}K`;
  return `${sign3}${m}${group(a2, false)}`;
}
function label(c, x, long) {
  const m = /^(\d{4})-(\d{2})$/.exec(x);
  const name = m ? (th(c) ? TH : EN)[Number(m[2]) - 1] : void 0;
  if (!m || name === void 0) return x;
  const y = Number(m[1]) + (c.era === "be" ? 543 : 0);
  return `${name} ${long ? y : String(y % 100).padStart(2, "0")}`;
}
var tint = (tone4, i) => {
  const fb = `var(${ORDER[i % ORDER.length]})`;
  return TONES2[tone4 ?? ""] ? `var(${TONES2[tone4 ?? ""]})` : toneVar(tone4, fb) ?? fb;
};
var at3 = (s, i) => s.values[i];
var isEmpty = (c) => c.x.length === 0 || c.series.every((s) => !s.values.length);
var pickOf = (c) => isEmpty(c) || c.x.indexOf(c.selected ?? "") < 0 ? null : c.x.indexOf(c.selected ?? "");
var readout = (c, hover) => isEmpty(c) ? null : hover ?? pickOf(c) ?? Math.max(0, c.x.length - 1);
var toggled = (c, x) => c.selected === x ? null : x;
function slices(c) {
  const s = c.series[0];
  const parts2 = c.x.map((name, i) => ({ name, v: (s && at3(s, i)) ?? 0 }));
  parts2.sort((a2, b) => b.v - a2.v);
  if (parts2.length <= 5) return parts2;
  const rest = parts2.slice(4);
  return [...parts2.slice(0, 4), { name: `${th(c) ? "\u0E2D\u0E37\u0E48\u0E19\u0E46" : "Other"} (${rest.length})`, v: rest.reduce((a2, p) => a2 + p.v, 0), tone: "mute" }];
}
var H = 180;
var num3 = (x) => String(Math.round(x * 100) / 100 + 0);
var tall = (v, lo, hi) => H - (v - lo) / (hi - lo) * H;
function guides(lo, hi) {
  const hasZero = lo < 0 && hi >= 0;
  const base2 = hasZero ? tall(0, lo, hi) : H;
  const grid5 = (hasZero ? [0, 0.5, 1] : [0.5, 1]).map((t) => H - t * H).filter((y) => Math.abs(y - base2) > 0.01);
  return { grid: grid5, base: base2 };
}
function rects(c, lo, hi) {
  const n = c.x.length, gap = n > 16 ? 1.5 : 2.5, out2 = [];
  const bars2 = c.series.map((s, i) => [s, i]).filter(([s]) => !isLine(c, s));
  const rect = (x, width, top3, bottom, s, si) => out2.push({ x, width, y: top3, height: Math.max(0, bottom - top3), tone: s.tone, si });
  const zero = tall(Math.max(0, lo), lo, hi);
  for (let i = 0; i < n; i++) {
    const left = i * 10 + gap;
    if (c.chart === "bar") {
      const each = (10 - 2 * gap) / Math.max(1, bars2.length), thin = bars2.length > 1 ? 0.4 : 0;
      bars2.forEach(([s, si], j) => {
        const v = at3(s, i);
        if (v === void 0) return;
        const atV = tall(Math.min(Math.max(v, lo), hi), lo, hi);
        rect(left + j * each, Math.max(0.2, each - thin), Math.min(atV, zero), Math.max(atV, zero), s, si);
      });
      continue;
    }
    let pos = 0, neg = 0;
    for (const [s, si] of bars2) {
      const v = at3(s, i);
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
    const v = at3(s, i);
    return v === void 0 ? [] : [`${num3(i * 10 + 5)} ${num3(tall(v, lo, hi))}`];
  });
  return `M${pts.join("L")}`;
}

// src/render/kind/chart.ts
init_act();
init_dom();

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
function step2(v, [min, max]) {
  if (max <= min) return 3;
  const at5 = (v - min) / (max - min) * 5;
  return [1, 2, 3, 4].reduce((s, k) => at5 >= k ? k + 1 : s, 1);
}
function said4(b, row8, col, c) {
  const v = c.value == null ? noData(b) : num4(c.value) + unit2(b);
  return `${row8}, ${col}: ${v}${c.label ? `, ${c.label}` : ""}`;
}
function peak(b) {
  let out2 = null;
  b.grid.forEach((r, ri) => r.cells.forEach((c, ci) => {
    if (c.value != null && (!out2 || c.value > out2[2])) out2 = [ri, ci, c.value];
  }));
  return out2 ? [out2[0], out2[1]] : null;
}
function picked2(b) {
  const ri = b.grid.findIndex((r) => r.name === b.selected?.row), ci = b.columns.indexOf(b.selected?.column ?? "");
  return ri < 0 || ci < 0 ? null : [ri, ci];
}

// src/render/kind/heat.ts
init_act();
init_dom();

// src/core/kind/plot.ts
var TIME_STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200];
var step3 = (span3, most, time3) => time3 ? TIME_STEPS.find((s) => span3 / s <= most) ?? 3600 * Math.ceil(span3 / most / 3600) : nice(span3 / most);
function signed(v, d3) {
  const s = fixed(Math.abs(v), d3);
  return v < 0 && /[1-9]/.test(s) ? `-${s}` : s;
}
function clock2(v, hours) {
  const t = Math.floor(Math.abs(v) + 0.5);
  const [h5, m, s] = [Math.floor(t / 3600), Math.floor(t % 3600 / 60), t % 60];
  const two = (n) => String(n).padStart(2, "0");
  const sign3 = v < 0 && t > 0 ? "-" : "";
  return hours ? `${sign3}${h5}:${two(m)}:${two(s)}` : `${sign3}${h5 * 60 + m}:${two(s)}`;
}
function ticks3(range3, st, time3) {
  const out2 = [];
  for (let k = Math.ceil(range3[0] / st - 1e-9); k * st <= range3[1] + 1e-9; k++) {
    const v = k * st;
    out2.push({ at: v, text: time3 ? clock2(v, range3[1] >= 3600) : signed(v, decimals2(st)), odd: Math.abs(k % 2) > 0.5 });
  }
  return out2;
}
var shown3 = (v) => signed(v, Math.min(decimals2(v), 2));
var unit3 = (text8, u) => u ? `${text8} ${u}` : text8;
var isTime = (a2) => a2?.scale === "time";
function first2(xs, below) {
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
  const [a2, b] = auto(start2, newest, p.window);
  const [lo, hi] = [p.x?.min ?? a2, p.x?.max ?? b];
  return [lo, hi > lo ? hi : lo + 1];
}
function line(s, [lo, hi]) {
  const n = Math.min(s.x.length, s.y.length);
  const a2 = Math.min(first2(s.x, (v) => v < lo), n);
  const b = Math.min(first2(s.x, (v) => v <= hi), n);
  const [from, to2] = [Math.max(a2 - 1, 0), Math.min(b + 1, n)];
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
    const at5 = Math.min(499, Math.max(0, Math.floor(((s.x[i] ?? 0) - lo) / (hi - lo) * 500)));
    if (Math.abs(c - at5) < 0.5) {
      if (y(i) < y(lo0)) lo0 = i;
      if (y(i) > y(hi0)) hi0 = i;
      z = i;
    } else {
      flush();
      c = at5;
      a0 = lo0 = hi0 = z = i;
    }
  }
  flush();
  return out2;
}
function yRange(p, lines6, time3) {
  let [l, h5] = [Infinity, -Infinity];
  const see = (v) => (l = Math.min(l, v), h5 = Math.max(h5, v));
  p.series.forEach((s, i) => {
    for (const j of lines6[i] ?? []) see(s.y[j] ?? 0);
  });
  if (p.target) [p.target.min, p.target.max].forEach(see);
  if (p.peak) see(p.peak.y);
  let [lo, hi] = [0, 1];
  if (l <= h5) {
    const st2 = step3(h5 > l ? h5 - l : 1, 4, time3);
    [lo, hi] = [Math.floor(l / st2) * st2, Math.ceil(h5 / st2) * st2];
    if (!(hi > lo)) hi = lo + st2;
  }
  const [min, max] = [p.y?.min, p.y?.max];
  lo = min ?? lo;
  hi = max ?? hi;
  if (!(hi > lo)) hi = lo + 1;
  const st = step3(hi - lo, 4, time3);
  return [[min != null ? lo : Math.floor(lo / st) * st, max != null ? hi : Math.ceil(hi / st) * st], st];
}
function drawn4(p) {
  const [xt, yt] = [isTime(p.x), isTime(p.y)];
  const x = xRange(p);
  const lines6 = p.series.map((s) => line(s, x));
  const [y, ys] = yRange(p, lines6, yt);
  const u = p.y?.unit ?? "";
  return {
    x,
    y,
    xTicks: ticks3(x, step3(x[1] - x[0], 6, xt), xt),
    yTicks: ticks3(y, ys, yt),
    lines: lines6,
    last: p.series.map((s) => s.y.length ? unit3(shown3(s.y[s.y.length - 1] ?? 0), u) : ""),
    band: p.target ? unit3(`${shown3(p.target.min)}\u2013${shown3(p.target.max)}`, u) : null
  };
}
var px = (f) => String(Math.floor(f * 1e4 + 0.5) + 0);
var axisLabel = (a2) => [a2?.label ?? "", a2?.unit ? `(${a2.unit})` : ""].filter(Boolean).join(" ");
var empty = (p) => p.series.every((s) => !s.x.length);
var frame = (d3) => ({ xf: (v) => (v - d3.x[0]) / (d3.x[1] - d3.x[0]), yf: (v) => 1 - (v - d3.y[0]) / (d3.y[1] - d3.y[0]) });
function edgeOf(at5) {
  if (at5 < 1e-3) return "lo";
  if (at5 > 0.999) return "hi";
  return at5 < 0.04 || at5 > 0.96 ? "near" : "";
}
function path(p, d3, f, i) {
  const [s, line7] = [p.series[i], d3.lines[i] ?? []];
  let out2 = "";
  for (const j of line7) out2 += `${out2 ? "L" : "M"}${px(f.xf(s?.x[j] ?? 0))} ${px(f.yf(s?.y[j] ?? 0))}`;
  return out2;
}

// src/render/kind/plot.ts
init_dom();

// src/prompt.ts
var FILL = "blocks-fill";
function fill3(from, text8) {
  let top3 = from;
  while (top3.parentElement) top3 = top3.parentElement;
  const cmp2 = top3.querySelector(".cmp");
  cmp2?.dispatchEvent(new CustomEvent(FILL, { detail: text8 }));
  return cmp2 != null;
}
var filled = (e) => e instanceof CustomEvent && typeof e.detail === "string" ? e.detail : null;
function onFill(at5, put) {
  const on = (e) => {
    const t = filled(e);
    if (t != null) put(t);
  };
  at5?.addEventListener(FILL, on);
  return () => at5?.removeEventListener(FILL, on);
}
var STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
function roam(e, box6) {
  const all = [...box6.querySelectorAll("button, a")];
  const at5 = all.findIndex((x2) => x2 === e.target);
  const across2 = e.key === "ArrowLeft" || e.key === "ArrowRight";
  const flip2 = across2 && box6.closest("[dir=rtl]") ? -1 : 1;
  const step7 = (STEP[e.key] ?? 0) * flip2;
  let to2 = step7 && at5 >= 0 ? (at5 + step7 + all.length) % all.length : -1;
  if (e.key === "Home") to2 = 0;
  if (e.key === "End") to2 = all.length - 1;
  const x = all[to2];
  if (!x) return;
  e.preventDefault();
  x.focus();
}

// src/render/kind/chips.ts
init_check();
init_act();
init_dom();
init_icon2();

// src/core/kind/choice.ts
function choiceForm(b) {
  if (b.style === "follow_up") return "follow_up";
  if (b.layout === "chips") return "chips";
  if (b.options.some((o) => o.src != null)) return "tiles";
  if (b.layout === "cards" || b.options.some((o) => o.icon != null || o.subtitle != null || o.badge != null)) return "cards";
  return b.name ? "chips" : "answers";
}

// src/render/kind/choice.ts
init_act();
init_ctx();
init_dom();
init_icon2();

// src/core/settled.ts
var settledGlyph = (tone4) => {
  if (tone4 === "bad" || tone4 === "fail") return "\u2715";
  if (tone4 === "warn" || tone4 === "needs") return "!";
  return "\u2713";
};

// src/render/settled.ts
init_dom();

// src/render/kind/command.ts
init_keys();

// src/core/kind/command.ts
var fold2 = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
function substring(label6, q) {
  const cps = Array.from(label6).map(fold2);
  const want = Array.from(q);
  for (let i = 0; i + want.length <= cps.length; i++) if (want.every((c, j) => cps[i + j] === c)) return [[i, i + want.length]];
  return null;
}
function subsequence(label6, q) {
  const cps = Array.from(label6).map(fold2);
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
  const own4 = substring(c.label, q);
  if (own4) return { first: true, hits: own4 };
  const said9 = [c.subtitle ?? "", ...c.keywords ?? []].map(fold2);
  if (said9.some((s) => s.includes(q))) return { first: true, hits: [] };
  const loose = subsequence(c.label, q);
  return loose ? { first: false, hits: loose } : null;
}
function commandSeen(groups3, q) {
  const want = fold2(q.trim());
  return groups3.map((g) => {
    if (!want) return { heading: g.heading ?? null, items: g.items.map((item6) => ({ item: item6, hits: [] })) };
    const ranked = g.items.flatMap((item6) => {
      const r = rank(item6, want);
      return r ? [{ item: item6, hits: r.hits, first: r.first }] : [];
    });
    const items2 = [...ranked.filter((r) => r.first), ...ranked.filter((r) => !r.first)].map(({ item: item6, hits: hits2 }) => ({ item: item6, hits: hits2 }));
    return { heading: g.heading ?? null, items: items2 };
  }).filter((g) => g.items.length);
}
var commandOn = (c) => c.disabled !== true;
var STEPS3 = ["Home", "End", "ArrowDown", "ArrowUp"];
function commandStep(items2, at5, key4) {
  const on = items2.flatMap((c, i) => commandOn(c) ? [i] : []);
  const first4 = on[0];
  const last = on[on.length - 1];
  if (first4 === void 0 || last === void 0) return STEPS3.includes(key4) ? -1 : null;
  if (key4 === "Home") return first4;
  if (key4 === "End") return last;
  if (key4 === "ArrowDown") return on.find((i) => i > at5) ?? (at5 < first4 ? first4 : at5);
  if (key4 === "ArrowUp") return [...on].reverse().find((i) => i < at5) ?? (at5 > last ? last : at5);
  return null;
}
var commandFirst = (items2) => items2.findIndex(commandOn);
var commandEmpty = (b) => b.empty ?? "No results";
var MODS = { mod: "mod", "\u2318": "mod", cmd: "mod", command: "mod", meta: "mod", ctrl: "ctrl", "\u2303": "ctrl", control: "ctrl", alt: "alt", "\u2325": "alt", opt: "alt", option: "alt", shift: "shift", "\u21E7": "shift" };
function commandPressed(keys5, e, mac) {
  const held6 = new Set(keys5.map((k2) => MODS[k2.toLowerCase()]).filter((m) => m !== void 0));
  const key4 = keys5.find((k2) => MODS[k2.toLowerCase()] === void 0);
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

// src/render/kind/command.ts
init_act();
init_dom();
init_icon2();

// src/render/kind/composer.ts
init_files();
init_clock();

// src/core/nonce.ts
var nonce = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");

// src/render/kind/composer.ts
init_timeline();
init_act();
init_ctx();
init_dom();

// src/core/kind/dictating.ts
var dictated = (typed5, d3) => [typed5.trim(), (d3.heard ?? "").trim()].filter(Boolean).join(" ");
var dictationHeard = (d3) => !!d3.heard?.trim();
var dictationLevel = (d3) => Math.min(1, Math.max(0, d3.level ?? 0));

// src/render/kind/composer/dictating.ts
init_dom();

// src/render/kind/config.ts
init_act();
init_ctx();
init_dom();

// src/core/kind/layers.ts
var WIDE2 = { cls: "wide layers", width: 168, height: 54, gap: 28, rowGap: 40, gutter: 18 };
var PHONE = { cls: "phone layers", width: 100, height: 50, gap: 12, rowGap: 32, gutter: 12 };
var TOP = 28;
var LIFT = 28;
var LOOP = 14;
var isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var obj2 = (v) => isObj(v) ? v : {};
var words3 = (v) => Array.isArray(v) ? v.map(String) : [];
function read2(b) {
  const raw = b["nodes"];
  const list6 = Array.isArray(raw) ? raw.map(obj2).filter((n) => typeof n["id"] === "string") : Object.keys(obj2(raw)).sort().map((k) => ({ ...obj2(obj2(raw)[k]), id: k }));
  const nodes2 = /* @__PURE__ */ new Map();
  for (const n of list6) if (!nodes2.has(String(n["id"]))) nodes2.set(String(n["id"]), n);
  const links = [];
  for (const e of Array.isArray(b["edges"]) ? b["edges"].map(obj2) : []) {
    const from = String(e["from"]), to2 = String(e["to"]);
    if (nodes2.has(from) && nodes2.has(to2) && !links.some((l) => l.from === from && l.to === to2)) links.push({ from, to: to2, cycle: false });
  }
  const reaches = (a2, z) => {
    const seen3 = /* @__PURE__ */ new Set(), todo = [a2];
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
function layer(ids2, links) {
  const at5 = (id) => ids2.indexOf(id);
  const down = links.filter((l) => !l.cycle || at5(l.from) < at5(l.to));
  const depth = new Map(ids2.map((id) => [id, 0]));
  for (let i = 0; i < ids2.length; i += 1) for (const l of down) depth.set(l.to, Math.max(depth.get(l.to) ?? 0, (depth.get(l.from) ?? 0) + 1));
  const rows5 = Array.from({ length: Math.max(0, ...depth.values()) + 1 }, (_, i) => ids2.filter((id) => depth.get(id) === i));
  const pos = (id) => {
    const row8 = rows5[depth.get(id) ?? 0] ?? [];
    return row8.indexOf(id) - (row8.length - 1) / 2;
  };
  for (let pass = 0; pass < 4; pass += 1) {
    const up = pass % 2 === 1;
    const order2 = rows5.map((_, i) => i).filter((i) => up ? i < rows5.length - 1 : i > 0);
    for (const i of up ? order2.reverse() : order2) {
      const row8 = rows5[i] ?? [];
      const key4 = (id) => {
        const near2 = down.filter((l) => up ? l.from === id : l.to === id).map((l) => pos(up ? l.to : l.from));
        return near2.length ? near2.reduce((s, x) => s + x, 0) / near2.length : pos(id);
      };
      const keyed3 = row8.map((id, n) => ({ id, n, k: key4(id) }));
      keyed3.sort((a2, z) => a2.k - z.k || a2.n - z.n);
      rows5[i] = keyed3.map((x) => x.id);
    }
  }
  return { rows: rows5, depth };
}
var d = (pts) => `M${pts.map((p) => p.join(" ")).join("L")}`;
var curve = (s, c1, c2, e) => `M${s.join(" ")}C${[c1, c2, e].map((p) => p.join(" ")).join(" ")}`;
var head2 = (tip, back2, cls) => {
  const a2 = Math.atan2(tip[1] - back2[1], tip[0] - back2[0]);
  return { d: d([-0.45, 0, 0.45].map((t) => t ? [tip[0] - 8 * Math.cos(a2 + t), tip[1] - 8 * Math.sin(a2 + t)] : tip)), cls };
};
function plan(g, b, m) {
  const { rows: rows5, depth } = layer(g.ids, g.links);
  const span3 = (n) => n * m.width + Math.max(0, n - 1) * m.gap;
  const width = Math.max(0, ...rows5.map((r) => span3(r.length))) + 2 * m.gutter;
  const box6 = /* @__PURE__ */ new Map();
  rows5.forEach(
    (row8, i) => row8.forEach((id, n) => {
      const x = (width - span3(row8.length)) / 2 + n * (m.width + m.gap), y = TOP + i * (m.height + m.rowGap);
      box6.set(id, { x, y, w: m.width, h: m.height, mx: x + m.width / 2, my: y + m.height / 2 });
    })
  );
  const looped = new Set(g.links.filter((l) => l.cycle).flatMap((l) => [l.from, l.to]));
  const paths = [];
  for (const l of g.links) {
    const f = box6.get(l.from), t = box6.get(l.to);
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
  const places3 = g.ids.map((id) => {
    const n = g.nodes.get(id) ?? {}, look = n["look"], chips6 = words3(n["chips"]);
    const name = String(n["label"] ?? id), ghost = look === "ghost", dim = look === "dim", cyc = looped.has(id);
    const cls = `dgn ${String(n["state"] ?? "idle")}${ghost ? " ghost" : ""}${dim ? " dim" : ""}${cyc ? " cyc" : ""}${b["selected"] === id ? " picked" : ""}`;
    const aria2 = [name, ...chips6, ...ghost ? ["outside the filter"] : [], ...dim ? ["done"] : [], ...cyc ? ["in a cycle"] : []].join(", ");
    const at5 = box6.get(id) ?? { x: 0, y: 0, w: 0, h: 0, mx: 0, my: 0 };
    return { id, cls, at: at5, name, title: name, aria: aria2, tap: n["tap"], timer: null, count: null, chips: chips6 };
  });
  const height = TOP + rows5.length * (m.height + m.rowGap) - m.rowGap + 12;
  return { cls: m.cls, width, height, dot: null, flag: looped.size ? "Cycle" : null, paths, places: places3 };
}
function layers(b) {
  const g = read2(b);
  return g.ids.length ? [WIDE2, PHONE].map((m) => plan(g, b, m)) : [];
}

// src/core/kind/diagram.ts
var WIDE3 = { cls: "wide", widths: [156, 176, 140], gap: 40, gutter: 18, height: 54, rowGap: 22 };
var PHONE2 = { cls: "phone", widths: [108, 100, 78], gap: 22, gutter: 12, height: 46, rowGap: 20 };
var TOP2 = 34;
var seen = /* @__PURE__ */ new Map();
var same3 = (a2, b) => JSON.stringify(Object.entries(a2).sort()) === JSON.stringify(Object.entries(b).sort());
var isObj2 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var obj3 = (v) => isObj2(v) ? v : {};
var node2 = (b, id) => {
  const nodes2 = b["nodes"];
  return obj3(Array.isArray(nodes2) ? nodes2.find((n) => obj3(n)["id"] === id) : obj3(nodes2)[id]);
};
function chart2(source2) {
  const order2 = [], spine = [], parsed2 = [], edges = [];
  const names3 = /* @__PURE__ */ new Map(), row8 = /* @__PURE__ */ new Map(), side2 = /* @__PURE__ */ new Map(), optional = /* @__PURE__ */ new Set();
  const add = (id2) => void (id2 !== "[*]" && !order2.includes(id2) && order2.push(id2));
  for (const line7 of source2.split("\n").map((l) => l.trim())) {
    const [, label6, id2] = /^state\s+"([^"]+)"\s+as\s+(\w+)$/.exec(line7) ?? [];
    const [, alone] = /^state\s+(\w+)$/.exec(line7) ?? [];
    const [, from, into] = /^(\[\*\]|\w+)\s*-->\s*(\[\*\]|\w+)/.exec(line7) ?? [];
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
  const at5 = (id2) => order2.indexOf(id2);
  const forward = parsed2.filter((e) => at5(e.from) >= 0 && at5(e.from) < at5(e.into));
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
    row8.set(id, spine.length);
    side2.set(id, 0);
    spine.push(id);
    id = next.get(id);
  }
  for (const e of forward) {
    const a2 = spine.indexOf(e.from), z = spine.indexOf(e.into);
    if (a2 >= 0 && z > a2 + 1) spine.slice(a2 + 1, z).forEach((s) => optional.add(s));
  }
  for (const id2 of order2.filter((o) => !side2.has(o))) {
    const touching = parsed2.flatMap((e) => e.from === id2 ? [e.into] : e.into === id2 ? [e.from] : []).filter((n) => side2.get(n) === 0);
    const before2 = parsed2.filter((e) => e.into === id2 && row8.has(e.from)).map((e) => e.from);
    let column2 = 1, place4 = 0;
    if (touching.length) {
      place4 = Math.min(...touching.map((n) => row8.get(n) ?? 0));
      column2 = parsed2.some((e) => e.from === id2 && side2.get(e.into) === 0) ? 1 : -1;
    } else if (before2.length) {
      place4 = Math.max(...before2.map((b) => row8.get(b) ?? 0)) + 1;
      column2 = before2.map((b) => side2.get(b)).find((s) => s !== 0) ?? 1;
    }
    while ([...side2].some(([k, s]) => s === column2 && row8.get(k) === place4)) place4 += 1;
    row8.set(id2, place4);
    side2.set(id2, column2);
  }
  for (const e of parsed2) {
    const a2 = row8.get(e.from), z = row8.get(e.into);
    if (a2 === void 0 || z === void 0 || side2.get(e.from) === 0 && side2.get(e.into) === 0 && Math.abs(a2 - z) > 1) continue;
    const twin = edges.find((t) => t.from === e.into && t.into === e.from);
    if (twin) twin.both = true;
    else edges.push({ ...e });
  }
  return { order: order2, names: names3, spine, row: row8, side: side2, optional, edges, rows: Math.max(-1, ...row8.values()) + 1 };
}
var d2 = (pts) => `M${pts.map((p) => p.join(" ")).join("L")}`;
var head3 = (tip, back2) => {
  const a2 = Math.atan2(tip[1] - back2[1], tip[0] - back2[0]);
  return { d: d2([-0.45, 0, 0.45].map((t) => t ? [tip[0] - 8 * Math.cos(a2 + t), tip[1] - 8 * Math.sin(a2 + t)] : tip)), cls: "dgh" };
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
function place2(g, b, id, at5, counts, was) {
  const n = node2(b, id);
  const name = g.names.get(id) ?? id, label6 = String(n["label"] ?? name), tap = n["tap"];
  const base2 = { id, at: at5, title: label6, tap, chips: [] };
  if (n["limit"] != null) {
    const value3 = String(n["value"] ?? "");
    return { ...base2, name: label6, cls: "dgn timer", aria: `${label6} ${value3}, opens its setting`, timer: { value: value3 }, count: null };
  }
  const count = counts[id] ?? 0, before2 = was[id], moved7 = before2 !== void 0 && before2 !== count, opt = g.optional.has(id);
  const cls = `dgn ${String(n["state"] ?? "idle")}${count === 0 ? " zero" : ""}${moved7 ? " moved" : ""}${b["selected"] === id ? " picked" : ""}`;
  const note3 = moved7 ? { cls: "", text: `was ${before2}` } : opt ? { cls: "opt", text: "optional" } : null;
  return { ...base2, name, cls, aria: `${name}, ${count} issue${count === 1 ? "" : "s"}${opt ? ", optional" : ""}`, timer: null, count: { n: String(count), note: note3 } };
}
function plan2(g, b, m, counts, was) {
  const centre2 = /* @__PURE__ */ new Map(), used = new Set(g.side.values());
  let left = m.gutter;
  for (const s of [-1, 0, 1].filter((s2) => used.has(s2))) {
    const w2 = m.widths[s + 1] ?? 0;
    centre2.set(s, left + w2 / 2);
    left += w2 + m.gap;
  }
  const box6 = (id) => {
    const s = g.side.get(id) ?? 0, w2 = m.widths[s + 1] ?? 0, y = TOP2 + (g.row.get(id) ?? 0) * (m.height + m.rowGap), mx = centre2.get(s) ?? 0;
    return { x: mx - w2 / 2, y, w: w2, h: m.height, mx, my: y + m.height / 2 };
  };
  const limited = (id) => node2(b, id)["limit"] != null;
  const paths = [];
  const first4 = g.spine[0] === void 0 ? null : box6(g.spine[0]);
  if (first4) paths.push({ d: d2([[first4.mx, 16], [first4.mx, first4.y]]), cls: "dge" });
  for (const e of g.edges) {
    const pts = route(box6(e.from), box6(e.into), g.side.get(e.from) ?? 0, m);
    paths.push({ d: d2(pts), cls: limited(e.from) || limited(e.into) ? "dge timer" : "dge" });
    const [tip, back2] = [pts[pts.length - 1], pts[pts.length - 2]];
    if (tip && back2) paths.push(head3(tip, back2));
    const [start2, after] = pts;
    if (e.both && start2 && after) paths.push(head3(start2, after));
  }
  const height = TOP2 + g.rows * (m.height + m.rowGap) - m.rowGap + 12;
  return { cls: m.cls, width: left - m.gap + m.gutter, height, dot: first4 ? { cx: first4.mx, cy: 10 } : null, flag: null, paths, places: g.order.map((id) => place2(g, b, id, box6(id), counts, was)) };
}
function diagrams(b) {
  const want = b;
  if (want.layout === "layers") return layers(b);
  const g = chart2(String(b["source"] ?? ""));
  if (!g.order.length) return [];
  const counts = Object.fromEntries(Object.entries(obj3(b["counts"])).map(([k, v]) => [k, Number(v)]));
  const key4 = String(b["id"] ?? ""), prev = seen.get(key4);
  const was = !prev ? {} : same3(prev.counts, counts) ? prev.was : prev.counts;
  seen.set(key4, { counts, was });
  return [WIDE3, PHONE2].map((m) => plan2(g, b, m, counts, was));
}

// src/render/kind/diagram.ts
init_dom();

// src/core/kind/diff.ts
var RUN = 8;
var KEEP = 3;
var STATUS = { added: "added", deleted: "deleted", renamed: "renamed", binary: "binary" };
var TRIM = { lockfile: "lockfile", generated: "generated", "too-big": "too big" };
function diffMark(line7) {
  if (line7.startsWith("+")) return "add";
  return line7.startsWith("-") ? "del" : "ctx";
}
function diffHead(b) {
  const tags = [STATUS[b.status ?? ""], TRIM[b.trimmed ?? ""]].filter((t) => t != null);
  const counts = [];
  if (b.added != null) counts.push(["add", `+${b.added}`]);
  if (b.removed != null) counts.push(["del", `\u2212${b.removed}`]);
  return { file: b.from != null ? `${b.from} \u2192 ${b.file}` : b.file, tags, counts, hunks: b.trimmed == null && b.hunks.length > 0 };
}
function diffNumbers(old, now2, lines6) {
  if (old == null && now2 == null) return null;
  let [o, n] = [old ?? null, now2 ?? null];
  return lines6.map((l) => {
    const c = l.charAt(0);
    const [onOld, onNew] = [c !== "+" && c !== "\\", c !== "-" && c !== "\\"];
    const at5 = [onOld && o != null ? String(o) : "", onNew && n != null ? String(n) : ""];
    if (onOld && o != null) o += 1;
    if (onNew && n != null) n += 1;
    return at5;
  });
}
function diffFolds(lines6) {
  const out2 = [];
  let start2 = 0;
  [...lines6, "+"].forEach((l, i) => {
    if (!/^[-+\\]/.test(l)) return;
    if (i - start2 > RUN) out2.push([start2 + KEEP, i - KEEP]);
    start2 = i + 1;
  });
  return out2;
}

// src/render/kind/diff.ts
init_dom();

// src/render/kind/editor.ts
init_dom();

// src/core/kind/face.ts
var kook = { name: "kook", left: "(", right: ")", eye: "\xB0", mouth: "v" };
var masks = [
  kook,
  { name: "owo", left: "|", right: "|", eye: "o", mouth: "w" },
  { name: "zap", left: "<", right: ">", eye: "0", mouth: "_" },
  { name: "tin", left: "/", right: "\\", eye: "o", mouth: "-" },
  { name: "bit", left: "[", right: "]", eye: "o", mouth: "_" },
  { name: "dj", left: "d", right: "b", eye: "\xB7", mouth: "_" },
  { name: "moss", left: "{", right: "}", eye: "\u2022", mouth: "." },
  { name: "cat", left: "=", right: "=", eye: "o", mouth: "." }
];
var faceStates = ["idle", "working", "done", "needs", "fail"];
var fnv = (seed) => {
  let h5 = 2166136261;
  for (const b of new TextEncoder().encode(seed)) h5 = Math.imul(h5 ^ b, 16777619) >>> 0;
  return h5;
};
var mask = (name, seed) => masks.find((m) => m.name === name) ?? masks[fnv(seed) % masks.length] ?? kook;
var faceName = (face8, seed) => mask(face8, seed).name;
var faceState = (state3) => state3 === "merged" ? "done" : faceStates.find((s) => s === state3) ?? "idle";
function faceFrames(face8, seed, state3) {
  const m = mask(face8, seed);
  const at5 = (eye, mouth, left = m.left, right = m.right) => `${left}${eye}${mouth}${eye}${right}`;
  switch (state3) {
    case "working":
      return ["-", "\\", "|", "/", "-", "\\", "|", "/"].map((s, i) => at5(i < 4 ? m.eye : "\xB0", s));
    case "done":
      return [at5("^", m.mouth), at5("^", "v", "\\", "/"), at5("^", m.mouth), at5("^", "v", "\\", "/"), at5("^", m.mouth)];
    case "needs":
      return [at5("O", "o", "!"), at5("O", "o", m.left, "!"), at5("O", "o"), at5("O", "o", "!")];
    case "fail":
      return [at5("x", m.mouth), at5("x", ".")];
    case "idle":
      return [at5(m.eye, m.mouth), at5("-", m.mouth), at5(m.eye, m.mouth), at5("-", m.mouth), at5(m.eye, m.mouth), at5(".", m.mouth)];
  }
}

// src/render/kind/face.ts
init_dom();

// src/core/kind/filter.ts
var OPS = {
  pick: ["is", "is_not"],
  text: ["is", "is_not", "contains"],
  number: ["gt", "lt", "between", "is", "is_not"],
  date: ["between", "gt", "lt", "is"],
  bool: ["is"]
};
var SIGNS = { THB: "\u0E3F", USD: "$", EUR: "\u20AC" };
var isRec2 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var isClause = (v) => isRec2(v) && typeof v["field"] === "string" && typeof v["op"] === "string" && Array.isArray(v["values"]) && v["values"].every((x) => typeof x === "string");
var allowedOps = (kind) => OPS[kind];
function opLabel(op) {
  if (op === "is_not") return "is not";
  if (op === "gt") return ">";
  if (op === "lt") return "<";
  return op;
}
function opsFor(field4) {
  const base2 = allowedOps(field4.kind);
  if (!field4.ops?.length) return base2;
  const kept5 = field4.ops.filter((o) => base2.includes(o));
  return kept5.length ? kept5 : base2;
}
function allowsOp(field4, op) {
  if (!allowedOps(field4.kind).includes(op)) return false;
  return !field4.ops || field4.ops.includes(op);
}
function defaultOp(field4) {
  const first4 = field4.ops?.[0];
  if (first4 && allowsOp(field4, first4)) return first4;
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
  for (let step7 = 1; step7 < ops.length; step7++) {
    const candidate = ops[(start2 + step7) % ops.length];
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
function formatFilterValue(field4, value3, thai2 = false) {
  if (field4.kind === "pick" || field4.kind === "text") {
    return field4.options?.find((o) => o.value === value3)?.label ?? value3;
  }
  if (field4.kind === "bool") {
    const b = parseFilterBool(value3);
    if (b === null) return value3;
    return b ? "yes" : "no";
  }
  if (field4.kind === "date") return dated(value3, field4.era === "be", thai2);
  if (field4.kind === "number") {
    const n = parseFilterNumber(value3);
    if (n === null) return value3;
    if (field4.currency) {
      const fixed3 = Math.abs(n - Math.trunc(n)) > 1e-9;
      return `${SIGNS[field4.currency] ?? field4.currency}${groupedNum(n, 2, fixed3)}`;
    }
    const fmt = groupedNum(n, 2, false);
    return field4.unit ? `${fmt} ${field4.unit}` : fmt;
  }
  return value3;
}
function formatClauseValues(field4, clause, thai2 = false) {
  if (clause.op === "between" && clause.values.length >= 2) {
    const a2 = formatFilterValue(field4, clause.values[0] ?? "", thai2);
    const b = formatFilterValue(field4, clause.values[1] ?? "", thai2);
    const both = `${a2} \u2013 ${b}`;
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
    const list6 = out2[c.field] ?? (out2[c.field] = []);
    for (const v of c.values) if (!list6.includes(v)) list6.push(v);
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
function matchPick(col, cell5, clause) {
  const plain4 = cellValue(cell5);
  const raw = typeof plain4 === "string" ? plain4 : "";
  const disp = shown(col, cell5, false);
  const hit = (v) => {
    const lo = v.toLowerCase();
    return lo === raw.toLowerCase() || lo === disp.toLowerCase();
  };
  if (clause.op === "is") return clause.values.some(hit);
  if (clause.op === "is_not") return !clause.values.some(hit);
  return false;
}
function matchText(col, cell5, clause) {
  const disp = shown(col, cell5, false).toLowerCase();
  if (clause.op === "is") return clause.values.some((v) => v.toLowerCase() === disp);
  if (clause.op === "is_not") return !clause.values.some((v) => v.toLowerCase() === disp);
  if (clause.op === "contains") return disp.includes((clause.values[0] ?? "").toLowerCase());
  return false;
}
function matchNumber(cell5, clause) {
  const plain4 = cellValue(cell5);
  if (typeof plain4 !== "number" || !Number.isFinite(plain4)) return false;
  if (clause.op === "gt") {
    const b = parseFilterNumber(clause.values[0] ?? "");
    return b !== null && plain4 > b;
  }
  if (clause.op === "lt") {
    const b = parseFilterNumber(clause.values[0] ?? "");
    return b !== null && plain4 < b;
  }
  if (clause.op === "between") {
    const lo = parseFilterNumber(clause.values[0] ?? "");
    const hi = parseFilterNumber(clause.values[1] ?? "");
    return lo !== null && hi !== null && plain4 >= lo && plain4 <= hi;
  }
  const targets = clause.values.map(parseFilterNumber).filter((n) => n !== null);
  if (clause.op === "is") return targets.some((t) => Math.abs(plain4 - t) <= Number.EPSILON);
  if (clause.op === "is_not") return !targets.some((t) => Math.abs(plain4 - t) <= Number.EPSILON);
  return false;
}
function matchDate(cell5, clause) {
  const plain4 = cellValue(cell5);
  if (typeof plain4 !== "string") return false;
  const d3 = plain4.trim();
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
function matchBool(cell5, clause) {
  const plain4 = cellValue(cell5);
  if (typeof plain4 !== "boolean" || clause.op !== "is") return false;
  return clause.values.map(parseFilterBool).some((t) => t === plain4);
}
function cellMatchesClause(col, cell5, field4, clause) {
  if (cell5 === void 0) return false;
  if (field4.kind === "pick") return matchPick(col, cell5, clause);
  if (field4.kind === "text") return matchText(col, cell5, clause);
  if (field4.kind === "number") return matchNumber(cell5, clause);
  if (field4.kind === "date") return matchDate(cell5, clause);
  if (field4.kind === "bool") return matchBool(cell5, clause);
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
  const line7 = b.columns.map((c) => shown(c, r.cells[c.id], thai2).toLowerCase()).join(" ");
  return words5.every((w2) => line7.includes(w2));
}
function facetCounts(b, field4, fields2, active, query, thai2 = false) {
  const out2 = /* @__PURE__ */ new Map();
  const col = b.columns.find((c) => c.id === field4.id);
  if (!col) return out2;
  const others = active.filter((c) => c.field !== field4.id);
  for (const row8 of b.rows) {
    if (row8.group) continue;
    const r = worked(b, row8);
    if (!matchesTable(b, r, fields2, others, query, thai2)) continue;
    const cell5 = r.cells[col.id];
    if (cell5 === void 0) continue;
    const plain4 = cellValue(cell5);
    const key4 = col.kind === "pick" && typeof plain4 === "string" ? plain4 : shown(col, cell5, false);
    out2.set(key4, (out2.get(key4) ?? 0) + 1);
  }
  return out2;
}
function optionTones(b, field4) {
  const out2 = /* @__PURE__ */ new Map();
  const col = b.columns.find((c) => c.id === field4.id);
  if (!col || col.kind !== "tone") return out2;
  for (const row8 of b.rows) {
    const cell5 = row8.cells[col.id];
    const plain4 = cellValue(cell5);
    if (plain4 && typeof plain4 === "object" && !Array.isArray(plain4) && typeof plain4.tone === "string") {
      out2.set(shown(col, cell5, false), plain4.tone);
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
function saveTableFilters(b, store, screen3, active) {
  if (b.id && !b.filters?.action) store.put(`b:table-filters:${screen3}:${b.id}`, active.length ? JSON.stringify(active) : null);
}
function initialFilters(b, store, screen3) {
  if (b.filters?.active) return b.filters.active;
  if (!b.id || b.filters?.action) return [];
  return readStoredFilters(store.get(`b:table-filters:${screen3}:${b.id}`)) ?? [];
}
function syncTableFilters(b, store, screen3, prev) {
  const fSeen = JSON.stringify([b.filters?.active ?? null, b.filters?.query ?? null]);
  if (!prev) return { filters: initialFilters(b, store, screen3).map((x) => ({ ...x, values: [...x.values] })), q: b.filters?.query ?? "", fSeen };
  if (prev.fSeen !== fSeen) {
    prev.fSeen = fSeen;
    if (b.filters?.active != null) prev.filters = b.filters.active.map((x) => ({ ...x, values: [...x.values] }));
    if (b.filters?.query != null) prev.q = b.filters.query;
  }
  return prev;
}
function liveTableRow(b, r, sent5, typed5, fill4) {
  const cells = { ...r.cells };
  for (const x of b.columns) {
    const s = sent5(r.id, x.id);
    if (s !== void 0) cells[x.id] = keepDress(r.cells[x.id], s);
  }
  if (typed5?.row === r.id) cells[typed5.col] = keepDress(r.cells[typed5.col], typed5.value);
  if (fill4 && fill4.rows.includes(r.id)) cells[fill4.col] = keepDress(r.cells[fill4.col], fill4.value);
  return r.group ? { ...r, cells } : worked(b, { ...r, cells });
}
function projectTableRows(b, cols2, all, filters, q, sortCol, dir, sel, cellText2) {
  const fields2 = tableFilterFields(b);
  const words5 = q.toLowerCase().split(/\s+/).filter(Boolean);
  const server = !!b.filters?.action;
  const hit = (r) => server || matchesClauses(b, r, fields2, filters) && words5.every((w2) => cols2.some((x) => cellText2(x, at2(r, x.id)).toLowerCase().includes(w2)));
  const kept5 = all.filter((r, i) => r.group ? itemsOf(all, i).some(hit) : hit(r));
  const rows5 = sorted(kept5, sortCol, dir);
  const items2 = rows5.filter((r) => !r.group);
  for (const s of sel) if (!items2.some((r) => r.id === s)) sel.delete(s);
  return { rows: rows5, items: items2, sel: sel.size };
}

// src/render/kind/filter.ts
init_dom();

// src/filter-picker.ts
var ISO = /^\d{4}-\d{2}-\d{2}$/;
var SIGNS2 = { THB: "\u0E3F", USD: "$", EUR: "\u20AC" };
var h2 = (tag3, cls, ...kids5) => {
  const e = document.createElement(tag3);
  if (cls) e.className = cls;
  e.append(...kids5);
  return e;
};
var btn3 = (cls, text8, label6) => {
  const b = Object.assign(h2("button", cls, text8), { type: "button" });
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
function rangeError(field4, a2, b) {
  if (!a2 || !b) return "Enter both start and end values.";
  if (field4.kind === "number") {
    const na = parseFilterNumber(a2);
    const nb = parseFilterNumber(b);
    if (na === null || nb === null) return "Enter valid numbers.";
    return na > nb ? "Minimum must be \u2264 maximum." : null;
  }
  if (field4.kind !== "date") return null;
  if (!ISO.test(a2) || !ISO.test(b)) return "Use YYYY-MM-DD dates.";
  return a2 > b ? "Start date must be \u2264 end date." : null;
}
function buildRange(field4, d3) {
  const a2 = d3.a.trim();
  const b = d3.b.trim();
  const err = rangeError(field4, a2, b);
  return err ? { err } : { clause: { field: field4.id, op: "between", values: [a2, b] } };
}
function buildClause(field4, d3) {
  const op = d3.op;
  if (field4.kind === "bool") {
    const v2 = [...d3.picks][0] ?? "true";
    return parseFilterBool(v2) === null ? { err: "Choose yes or no." } : { clause: { field: field4.id, op, values: [v2] } };
  }
  if (usesOptions(field4, op)) {
    const values6 = [...d3.picks].filter((v2) => v2.trim() !== "");
    return values6.length ? { clause: { field: field4.id, op, values: values6 } } : { err: "Select at least one option." };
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
  const search3 = Object.assign(h2("input", "fbp-search"), { type: "search", placeholder: "Search fields" });
  search3.setAttribute("aria-label", "Search fields");
  const list6 = h2("div", "fbp-list");
  list6.setAttribute("role", "listbox");
  list6.setAttribute("aria-label", "Filter fields");
  let shown10 = [...fields2];
  let sel = 0;
  const drawList = () => {
    const q = search3.value.trim().toLowerCase();
    shown10 = fields2.filter((f) => !q || f.label.toLowerCase().includes(q) || f.id.toLowerCase().includes(q));
    sel = Math.max(0, Math.min(sel, Math.max(0, shown10.length - 1)));
    list6.replaceChildren(
      ...shown10.map((f, i) => {
        const b = btn3("fbp-fld", "");
        b.setAttribute("role", "option");
        b.setAttribute("aria-selected", String(i === sel));
        b.append(h2("span", "", f.label), h2("span", "fbp-fld-kind", f.kind));
        b.onclick = () => onPick(f);
        return b;
      })
    );
  };
  search3.oninput = () => (sel = 0, drawList());
  const onKey = (e, focusOption) => {
    if (e.key === "ArrowDown" && shown10.length) {
      e.preventDefault();
      sel = (sel + 1) % shown10.length;
      drawList();
      if (focusOption) list6.querySelectorAll(".fbp-fld")[sel]?.focus();
    } else if (e.key === "ArrowUp" && shown10.length) {
      e.preventDefault();
      sel = (sel - 1 + shown10.length) % shown10.length;
      drawList();
      if (focusOption) list6.querySelectorAll(".fbp-fld")[sel]?.focus();
    } else if (e.key === "Enter") {
      const picked4 = shown10[sel];
      if (picked4) {
        e.preventDefault();
        onPick(picked4);
      }
    }
  };
  search3.onkeydown = (e) => onKey(e, false);
  list6.onkeydown = (e) => onKey(e, true);
  drawList();
  pop2.replaceChildren(grab, hd, ...fields2.length > 4 ? [search3] : [], list6);
  (fields2.length > 4 ? search3 : list6.querySelector(".fbp-fld"))?.focus();
}
function renderOptionsBody(field4, d3, opts, sync2) {
  const all = field4.options ?? [];
  const counts = opts.counts?.(field4);
  const tones = opts.tones?.(field4);
  const search3 = Object.assign(h2("input", "fbp-search"), { type: "search", placeholder: `Search ${field4.label.toLowerCase()}` });
  search3.setAttribute("aria-label", `Search ${field4.label}`);
  const list6 = h2("div", "fbp-list");
  const draw4 = () => {
    const q = search3.value.trim().toLowerCase();
    const kept5 = all.filter((o) => !q || o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q));
    list6.replaceChildren(
      ...kept5.map((o) => {
        const on = d3.picks.has(o.value);
        const ck = Object.assign(h2("input", ""), { type: "checkbox", checked: on });
        ck.setAttribute("aria-label", o.label);
        const tone4 = tones?.get(o.value) ?? tones?.get(o.label);
        const cnt = counts?.get(o.value) ?? counts?.get(o.label);
        const row8 = h2(
          "label",
          `fbp-opt${on ? " on" : ""}`,
          ck,
          ...tone4 ? [h2("span", `fbp-dot ${tone4}`)] : [],
          h2("span", "fbp-lbl", o.label),
          ...cnt !== void 0 ? [h2("span", "fbp-cnt", String(cnt))] : []
        );
        ck.onchange = () => {
          if (ck.checked) d3.picks.add(o.value);
          else d3.picks.delete(o.value);
          row8.classList.toggle("on", ck.checked);
          sync2();
        };
        return row8;
      })
    );
  };
  search3.oninput = draw4;
  draw4();
  return [...all.length > 6 ? [search3] : [], list6];
}
function renderInputsBody(field4, d3, sync2, submit) {
  if (field4.kind === "bool") {
    const box6 = h2("div", "fbp-bool");
    const draw4 = () => {
      box6.replaceChildren(
        ...["true", "false"].map((v) => {
          const b = btn3("fbp-op", v === "true" ? "Yes" : "No");
          b.setAttribute("aria-pressed", String(d3.picks.has(v)));
          b.onclick = () => (d3.picks = /* @__PURE__ */ new Set([v]), draw4(), sync2());
          return b;
        })
      );
    };
    draw4();
    return [box6];
  }
  const wrap = h2("div", "fbp-inputs");
  const sign3 = field4.currency ? SIGNS2[field4.currency] ?? field4.currency : "";
  const unit4 = field4.unit ?? "";
  const mk = (val, ph, aria2, set) => {
    const i = Object.assign(h2("input", "fbp-in"), {
      type: field4.kind === "date" ? "date" : "text",
      inputMode: field4.kind === "number" ? "decimal" : "text",
      value: val,
      placeholder: ph
    });
    i.setAttribute("aria-label", aria2);
    i.oninput = () => (set(i.value), sync2());
    i.onkeydown = (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      submit();
    };
    return h2("div", "fbp-row", ...sign3 ? [h2("span", "fbp-unit", sign3)] : [], i, ...unit4 ? [h2("span", "fbp-unit", unit4)] : []);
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
  const sync2 = () => {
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
    bodyHost.replaceChildren(...usesOptions(field4, d3.op) ? renderOptionsBody(field4, d3, opts, sync2) : renderInputsBody(field4, d3, sync2, submit));
    sync2();
  };
  drawBody();
  const ft = h2("div", "fbp-ft", ...remBtn ? [remBtn] : [h2("span", "")], applyBtn);
  pop2.replaceChildren(grab, hd, ...ops.length > 1 ? [opRow] : [], bodyHost, errEl, ft);
  (bodyHost.querySelector("input, button") ?? applyBtn).focus();
}
function positionPicker(pop2, opener4) {
  if (matchMedia("(max-width: 599px)").matches) return;
  const a2 = opener4.getBoundingClientRect();
  const { width: w2, height: t } = pop2.getBoundingClientRect();
  const gap = 4;
  const below = a2.bottom + gap + t <= innerHeight - 8;
  const top3 = below ? a2.bottom + gap : Math.max(8, a2.top - gap - t);
  const left = Math.max(8, Math.min(a2.left, innerWidth - w2 - 8));
  pop2.style.top = `${top3}px`;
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
function openAddPicker(home, opener4, opts) {
  if (!home) return;
  openFilterPicker({
    home,
    opener: opener4,
    fields: opts.fields,
    active: opts.active,
    ...opts.counts ? { counts: opts.counts } : {},
    ...opts.tones ? { tones: opts.tones } : {},
    onApply: (clause) => opts.onChange(upsertClause(opts.active, clause))
  });
}
function openEditPicker(home, opener4, opts, field4, clause, index) {
  if (!home) return;
  openFilterPicker({
    home,
    opener: opener4,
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
function applyTableSearch(b, st, value3, draw4, send3) {
  st.q = value3;
  clearTimeout(st.qTimer);
  const act5 = b.filters?.action;
  if (act5) {
    if (!st.q) send3(act5, { query: "", filters: st.filters });
    else st.qTimer = setTimeout(() => send3(act5, { query: st.q, filters: st.filters }), 250);
  }
  draw4();
}
function submitTableSearchOnEnter(key4, b, st, send3) {
  if (key4 === "Enter" && b.filters?.action) {
    clearTimeout(st.qTimer);
    send3(b.filters.action, { query: st.q, filters: st.filters });
  }
}

// src/render/filter-bar.ts
init_dom();

// src/core/kind/gauge.ts
var clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
var has = (v) => typeof v === "number";
var gaugeEmpty = (g) => g.empty || "No data yet";
var gaugeNumber = (g) => has(g.value) ? String(clamp(g.value)) : "\u2013";
var gaugeFraction = (v) => has(v) ? clamp(v) / 100 : null;
function gaugeMark(g) {
  const v = g.value;
  if (!has(v)) return null;
  return (g.marks ?? []).reduce((on, m) => m.at <= v && (!on || m.at > on.at) ? m : on, null);
}
function gaugeReading(g) {
  if (!has(g.value)) return null;
  const m = gaugeMark(g);
  return m ? `${gaugeNumber(g)}, ${m.label}` : gaugeNumber(g);
}
var sideFigure = (s) => s.text ?? (has(s.value) ? String(clamp(s.value)) : "\u2013");
var sideReading = (s) => s.sub ? `${sideFigure(s)}, ${s.sub}` : sideFigure(s);
function dialAttrs(name, value3, says2) {
  const f = gaugeFraction(value3);
  if (f === null) return { role: "img", "aria-label": `${name}, ${says2}` };
  return { role: "meter", "aria-label": name, "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(clamp(value3 ?? 0)), "aria-valuetext": says2 };
}

// src/render/kind/gauge.ts
init_dom();

// src/core/kind/hero.ts
init_check();
var heroArt = (url2) => {
  const s = url2?.trim();
  return s && imageUrl(s) ? s : void 0;
};
var masked = (c) => {
  const n = c.charCodeAt(0);
  return c === '"' || c === "\\" || n < 32 || n >= 127 && n <= 159 ? `%${n.toString(16).toUpperCase().padStart(2, "0")}` : c;
};
var heroMask = (url2) => `url("${[...url2].map(masked).join("")}")`;

// src/render/kind/hero.ts
init_act();
init_dom();

// src/core/kind/media.ts
var SMALL = 0.02;
var SIDE = 0.05;
var MIDDLE = [0.5, 0.5];
var WORDS2 = { arrow: "Arrow", box: "Box", ellipse: "Ellipse", text: "Text", pin: "Pin", highlight: "Highlight", line: "Line" };
var TWO = /* @__PURE__ */ new Set(["arrow", "box", "ellipse", "highlight", "line"]);
var round2 = (x) => Math.round(Math.min(1, Math.max(0, x)) * 1e4) / 1e4 + 0;
var snap = ([x, y]) => [round2(x), round2(y)];
var spot = (p) => p?.length === 2 && p[0] !== void 0 && p[1] !== void 0 ? [p[0], p[1]] : null;
var ends = (c) => {
  const at5 = spot(c.at);
  const to2 = c.to === void 0 ? null : spot(c.to);
  return at5 && (c.to === void 0 || to2) ? [at5, to2] : null;
};
var big = ([ax, ay], [tx, ty]) => Math.max(Math.abs(tx - ax), Math.abs(ty - ay)) >= SMALL;
var placed = (c, at5, to2) => {
  const { to: _, ...rest } = c;
  return to2 ? { ...rest, at: snap(at5), to: snap(to2) } : { ...rest, at: snap(at5) };
};
var moved4 = (c, [dx, dy]) => {
  const e = ends(c);
  if (!e) return null;
  const [[ax, ay], to2] = e;
  const [tx, ty] = to2 ?? [ax, ay];
  const x = Math.min(Math.max(dx, -Math.min(ax, tx)), 1 - Math.max(ax, tx));
  const y = Math.min(Math.max(dy, -Math.min(ay, ty)), 1 - Math.max(ay, ty));
  return placed(c, [ax + x, ay + y], to2 && [tx + x, ty + y]);
};
var stretched = (c, end, [dx, dy]) => {
  const e = ends(c);
  if (!e?.[1]) return null;
  const [at5, to2] = [e[0], e[1]];
  const [[x, y], fixed3] = end ? [to2, at5] : [at5, to2];
  const pulled2 = snap([x + dx, y + dy]);
  const [a2, t] = end ? [fixed3, pulled2] : [pulled2, fixed3];
  return big(a2, t) ? placed(c, a2, t) : null;
};
var made = (p, at5, to2) => {
  const text8 = p.tool === "text" ? p.text?.trim() && p.text : void 0;
  if (p.tool === "text" && !text8) return null;
  const c = { kind: p.tool };
  if (text8) c.text = text8;
  if (p.group != null) c.group = p.group;
  return placed(c, at5, to2);
};
var drawn5 = (p, from, to2) => {
  const [f, t] = [snap(from), snap(to2)];
  if (p.tool === "pin" || p.tool === "text") return made(p, t, null);
  return TWO.has(p.tool) && big(f, t) ? made(p, f, t) : null;
};
var keyed = (p) => {
  const [x, y] = p.at ?? MIDDLE;
  return TWO.has(p.tool) ? made(p, [x - SIDE, y - SIDE], [x + SIDE, y + SIDE]) : made(p, [x, y], null);
};
var toward = ([dx, dy]) => Math.abs(dx) >= Math.abs(dy) ? dx >= 0 ? "right" : "left" : dy >= 0 ? "down" : "up";
var BACK = { left: "right", right: "left", up: "down", down: "up" };
var idOf = (g) => "body" in g ? g.body : "start" in g ? g.start : "end" in g ? g.end : "remove" in g ? g.remove : null;
var of = (b, id) => b.marks?.find((m) => m.id === id);
var live = (b, id, g) => g ? of(b, id) : void 0;
var said5 = (k) => WORDS2[k] ?? k;
var toolKind = (t) => typeof t === "string" ? t : t.kind;
var toolLabel = (t) => (typeof t === "string" ? null : t.label) ?? said5(toolKind(t));
var ninth = ([x, y]) => {
  const row8 = y < 1 / 3 ? "upper" : y < 2 / 3 ? "middle" : "lower";
  const col = x < 1 / 3 ? "left" : x < 2 / 3 ? "centre" : "right";
  return row8 === "middle" && col === "centre" ? "centre" : `${row8} ${col}`;
};
var named4 = (b, id) => {
  const m = of(b, id);
  if (!m) return null;
  const n = (b.marks ?? []).filter((o) => o.kind === m.kind).findIndex((o) => o.id === id) + 1;
  const group3 = m.group != null ? `${m.group}, ` : "";
  const place4 = ninth(spot(m.at) ?? MIDDLE);
  const text8 = m.text ?? "";
  if (m.kind === "text") return `${group3}Text \u201C${text8}\u201D, ${place4}`;
  if (m.kind === "pin" && text8) return `${group3}Pin ${text8}, ${place4}`;
  return `${group3}${said5(m.kind)} ${n}, ${place4}`;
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
    const e = ends(c);
    return e && placed(c, e[0], e[1]);
  },
  candidate: (b, g, r) => {
    const s = media.start(b, g);
    if (!s) return null;
    const d3 = [r.to[0] - r.from[0], r.to[1] - r.from[1]];
    if ("body" in g) return moved4(s, d3);
    if ("start" in g) return stretched(s, false, d3);
    if ("end" in g) return stretched(s, true, d3);
    if ("remove" in g) return { id: g.remove };
    return r.from.every((v) => v >= 0 && v <= 1) ? drawn5(g.draw, r.from, r.to) : null;
  },
  nudge: (b, g, from, by) => {
    const s = media.start(b, g);
    if (!s) return null;
    const k = by.big ? 0.1 : 0.01;
    const d3 = by.dir === "left" ? [-k, 0] : by.dir === "right" ? [k, 0] : by.dir === "up" ? [0, -k] : [0, k];
    const next = "draw" in g && JSON.stringify(from) === JSON.stringify(s) ? keyed(g.draw) : "body" in g || "draw" in g ? moved4(from, d3) : "start" in g ? stretched(from, false, d3) : "end" in g ? stretched(from, true, d3) : { id: g.remove };
    return next && JSON.stringify(next) !== JSON.stringify(from) ? next : null;
  },
  steps: (b, g) => {
    const s = media.start(b, g);
    if (!s) return [];
    let ways;
    if ("body" in g) ways = [["Move up", "up"], ["Move down", "down"], ["Move left", "left"], ["Move right", "right"]];
    else if ("remove" in g) ways = [["Delete", "right"]];
    else if ("draw" in g) ways = [[`Add ${said5(g.draw.tool).toLowerCase()}`, "right"]];
    else {
      const e = ends(s);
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
    if ("remove" in g && c.at === void 0) return `Delete ${named4(b, g.remove) ?? ""}`;
    const kind = c.kind ?? m?.kind ?? "arrow";
    const text8 = c.text ?? m?.text;
    const what = kind === "text" && text8 != null ? `Text \u201C${text8}\u201D` : said5(kind);
    const e = ends(c);
    if (!e) return what;
    return e[1] ? `${what}, ${ninth(e[0])} to ${ninth(e[1])}` : `${what}, ${ninth(e[0])}`;
  }
};

// src/render/kind/media.ts
init_dom();

// src/full.ts
var el3 = (tag3, cls, ...kids5) => {
  const e = document.createElement(tag3);
  e.className = cls;
  e.append(...kids5);
  return e;
};
var SWIPE = 80;
var shown4 = /* @__PURE__ */ new WeakMap();
var button = (cls, glyph3, label6) => {
  const b = Object.assign(el3("button", cls, glyph3), { type: "button" });
  b.setAttribute("aria-label", label6);
  return b;
};
var opens = (o, m) => void shown4.set(o, m);
function full(from) {
  const root = from.closest("[data-place]") ?? document;
  const set = Array.from(root.querySelectorAll(".mfo")).filter((e) => shown4.has(e));
  if (!set.includes(from)) set.push(from);
  let at5 = set.indexOf(from);
  const d3 = el3("dialog", "mfv");
  const img = el3("img", "mfi");
  const cap = el3("p", "mfc");
  const x = button("mfx", "\u2715", "Close");
  const prev = button("mfp", "\u2039", "Previous");
  const next = button("mfn", "\u203A", "Next");
  const go3 = (to2) => {
    const e = set[to2];
    const m = e && shown4.get(e);
    if (!m) return;
    at5 = to2;
    Object.assign(img, { src: m.src, alt: m.alt });
    cap.textContent = m.caption ?? "";
    cap.hidden = !m.caption;
    d3.setAttribute("aria-label", m.alt);
    prev.disabled = at5 === 0;
    next.disabled = at5 === set.length - 1;
  };
  d3.append(img, cap, x, ...set.length > 1 ? [prev, next] : []);
  x.onclick = () => d3.close();
  prev.onclick = () => go3(at5 - 1);
  next.onclick = () => go3(at5 + 1);
  d3.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") go3(at5 - 1);
    else if (e.key === "ArrowRight") go3(at5 + 1);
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
    const back2 = set[at5];
    if (back2 instanceof HTMLElement) back2.focus();
  });
  go3(at5);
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
  const box6 = document.createElement("div");
  box6.className = "mklp";
  box6.setAttribute("aria-hidden", "true");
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
    const top3 = document.createElement("div");
    top3.className = "mko";
    for (const child of Array.from(mko.children)) {
      if (!(child instanceof HTMLElement) || !child.classList.contains("mkla")) continue;
      const mark4 = child.dataset["mark"];
      if (!mark4 || mark4 === skip) continue;
      top3.append(child.cloneNode(true));
    }
    stage2.append(top3);
  }
  box6.append(stage2, xhair());
  return { box: box6, stage: stage2 };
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
    const top3 = above >= PAD ? above : clamp2(cy + GAP, PAD, Math.max(PAD, vh - outer - PAD));
    const left = clamp2(cx - outer / 2, PAD, Math.max(PAD, vw - outer - PAD));
    Object.assign(live3.box.style, { left: `${left}px`, top: `${top3}px` });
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

// src/core/backdrop.ts
init_check();
var TILT = 12;
var WAYS = ["right", "down-right", "down", "down-left", "left", "up-left", "up", "up-right"];
var clamp3 = (v, lo = -1, hi = 1) => Math.min(hi, Math.max(lo, v));
var ease = (t) => 1 - (1 - t) ** 3;
function progress(scrollTop, box6) {
  return box6.h > 0 ? clamp3(scrollTop / (0.75 * box6.h), 0, 1) : 0;
}
var flight = (p) => ease(clamp3((p - 0.25) / 0.75, 0, 1));
function face(item6, box6, dx, dy) {
  const tilt = TILT * clamp3(dx / (0.4 * box6.w));
  if (Math.abs(dx) < 0.05 * box6.w && item6.looks.includes("front")) return { frame: "front", mirror: false, tilt };
  const way = WAYS[Math.round(Math.atan2(dy, dx) / (Math.PI / 4) + 8) % 8] ?? "right";
  if (item6.looks.includes(way)) return { frame: way, mirror: false, tilt };
  const away2 = item6.faces === "right" && dx < 0 || item6.faces === "left" && dx > 0;
  return { frame: "rest", mirror: away2, tilt };
}
function pose(item6, box6, p, pointer, perch2) {
  const d3 = item6.depth / 100;
  const e = ease(p);
  const out2 = clamp3((item6.x - box6.w / 2) / (box6.w / 2));
  let x = out2 * e * box6.w * (0.12 + 0.36 * d3);
  let y = -e * box6.h * (0.07 + 0.63 * d3);
  let scale2 = 1 + 0.35 * d3 * e;
  if (perch2) {
    const t = flight(p);
    x += (perch2.x - x) * t;
    y += (perch2.y - y) * t - Math.sin(Math.PI * t) * 0.1 * box6.h;
    scale2 += (perch2.scale - scale2) * t;
  }
  const look = pointer ? face(item6, box6, pointer.x - item6.x - x, pointer.y - item6.y - y) : { frame: "rest", mirror: false, tilt: 0 };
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
    return src && imageUrl(src) ? [[n, src]] : [];
  });
}
function itemAttrs(it) {
  const vars4 = { "--x": `${it.at.x}`, "--y": `${it.at.y}` };
  if (it.compact) Object.assign(vars4, { "--cx": `${it.compact.x}`, "--cy": `${it.compact.y}` });
  vars4["--depth"] = `${it.depth}`;
  if (it.land) vars4["--lx"] = `${it.land.x}`;
  const data2 = {};
  if (it.land) data2["land"] = it.land.on;
  if (it.image.faces) data2["faces"] = it.image.faces;
  if (!it.compact) data2["wide"] = "";
  return { vars: vars4, data: data2 };
}

// src/backdrop.ts
function frame2([name, src]) {
  const i = Object.assign(document.createElement("img"), { src, alt: "" });
  i.setAttribute("aria-hidden", "true");
  i.dataset["frame"] = name;
  i.hidden = name !== "rest";
  return i;
}
var BLINK_MS = 140;
var reduce = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;
var px2 = (e, name) => Number.parseFloat(getComputedStyle(e).getPropertyValue(name)) || 0;
function scroller2(e) {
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
  return pairs2.map(frame2);
}
function bird(slot2, i) {
  const land2 = slot2.dataset["land"] ?? null;
  let node4 = slot2;
  let moved7 = false;
  if (land2 !== null) {
    moved7 = slot2.querySelector(":scope > img") !== null;
    node4 = document.createElement("div");
    node4.className = "bd-f";
    node4.style.setProperty("--lx", slot2.style.getPropertyValue("--lx"));
    node4.append(...framesOf(slot2));
    slot2.append(node4);
  }
  const frames2 = new Map(Array.from(node4.querySelectorAll(":scope > img")).map((f) => [f.dataset["frame"] ?? "", f]));
  return { slot: slot2, node: node4, placed: null, land: land2, moved: moved7, target: null, perch: null, frames: frames2, shown: "rest", blink: false, timer: null, next: blinks(i) };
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
function perch(b, at5, target2, r) {
  const tr = target2.getBoundingClientRect();
  const w2 = b.slot.offsetWidth || 1;
  const near2 = px2(b.slot, "--bd-hi") || w2;
  const tall3 = near2 * ((b.node.offsetHeight || w2) / w2);
  const x = tr.left - r.left + tr.width * px2(b.slot, "--lx") / 100;
  return { x: x - at5.x, y: tr.top - r.top - tall3 / 2 - at5.y, scale: near2 / w2 };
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
    this.scroll = scroller2(this.holder);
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
    const at5 = this.pointer && !this.still ? { x: this.pointer.x - this.left, y: this.pointer.y - (this.edge + this.top - this.scroll.scrollTop) } : null;
    for (const b of this.birds) if (b.placed) this.drawOne(b, b.placed, p, at5);
  }
  drawOne(b, placed4, p, at5) {
    const perched = b.perch !== null && (this.still || p >= 1);
    if (b.land !== null) {
      const into = perched && b.target ? perchIn(b.target, this.owner, this.perches) : b.slot;
      if (b.node.parentElement !== into) into.append(b.node);
    }
    const near2 = at5 && perched && b.perch ? { x: at5.x - b.perch.x, y: at5.y - b.perch.y } : at5;
    const pz = pose(placed4, this.box, perched ? 0 : p, near2, perched ? null : b.perch);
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

// src/render/backdrop.ts
init_dom();

// src/hover.ts
var OPEN_MS = 300;
var CLOSE_MS = 150;
var WARM_MS = 400;
var FOCUSABLE = "a[href],button,input,select,textarea,[tabindex]";
var PHONE3 = "(max-width: 599px)";
var named5 = (b) => b.title ?? ["title", "label", "markdown"].map((k) => k in b.trigger ? Reflect.get(b.trigger, k) : null).find((v) => typeof v === "string" && v !== "") ?? "Preview";
var navigates = (b) => ["tap", "action", "url"].some((k) => k in b && Reflect.get(b, k) != null);
function placed2(t, w2, h5, vw, vh, side2, rtl2, off2, gap) {
  const clamp6 = (v, lo, hi) => Math.max(lo, Math.min(v, Math.max(lo, hi)));
  const across2 = side2 === "start" || side2 === "end";
  if (across2) {
    const after = side2 === "end" !== rtl2;
    const right = t.x + t.w + off2, left = t.x - off2 - w2;
    const fitsRight = right + w2 <= vw - gap, fitsLeft = left >= gap;
    const goRight = after ? fitsRight || !fitsLeft : !fitsLeft && fitsRight;
    const x2 = clamp6(goRight ? right : left, gap, vw - gap - w2);
    return { x: x2, y: clamp6(t.y, gap, vh - gap - h5), side: goRight === !rtl2 ? "end" : "start" };
  }
  const below = t.y + t.h + off2, above = t.y - off2 - h5;
  const fitsBelow = below + h5 <= vh - gap, fitsAbove = above >= gap;
  const down = side2 === "top" ? !fitsAbove && fitsBelow : fitsBelow || !fitsAbove;
  const x = clamp6(rtl2 ? t.x + t.w - w2 : t.x, gap, vw - gap - w2);
  return { x, y: clamp6(down ? below : above, gap, vh - gap - h5), side: down ? "bottom" : "top" };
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
function toggled2(trigger, pop2, c, keys5, scrolled) {
  const now2 = c.open();
  trigger.setAttribute("aria-expanded", String(now2));
  if (now2) {
    shut2 = c.hide;
    addEventListener("scroll", scrolled, { capture: true, passive: true });
    document.addEventListener("keydown", keys5);
    return;
  }
  if (shut2 === c.hide) shut2 = null;
  warm = performance.now();
  removeEventListener("scroll", scrolled, { capture: true });
  document.removeEventListener("keydown", keys5);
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
  const keys5 = (e) => {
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
    [pop2, "toggle", () => toggled2(trigger, pop2, c, keys5, scrolled)],
    ...o.preview ? [[o.preview, "click", tapped]] : []
  ];
  for (const [t, k, f] of on) t.addEventListener(k, f);
  return () => {
    c.stop();
    for (const [t, k, f] of on) t.removeEventListener(k, f);
    removeEventListener("scroll", scrolled, { capture: true });
    document.removeEventListener("keydown", keys5);
  };
}
var panel = (screen3, key4, said9) => ({ id: popoverId(screen3, `hover-${key4}`), popover: "manual", role: "dialog", "aria-label": said9 });

// src/tip.ts
var tipPanel = (screen3, key4, said9, dismiss3) => ({
  id: popoverId(screen3, `tip-${key4}`),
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
  const edge3 = px4(pop2, "--radius") + px4(pop2, "--s2");
  pop2.style.setProperty("translate", `${x}px ${p.y}px`);
  pop2.style.setProperty("--tp-at", `${Math.max(edge3, Math.min(mid - x, w2 - edge3))}px`);
  pop2.dataset["side"] = p.side;
}
function tipping(anchor, pop2, after) {
  let timer;
  let was = false;
  const open2 = () => pop2.matches(":popover-open");
  const sized4 = new ResizeObserver(() => open2() && place3(anchor, pop2));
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
    if (!now2) return sized4.disconnect();
    place3(anchor, pop2);
    sized4.observe(pop2);
    if (after != null) timer = setTimeout(() => open2() && pop2.hidePopover(), after);
  };
  const keys5 = (e) => e instanceof KeyboardEvent && keyed3(e);
  anchor.setAttribute("aria-expanded", "false");
  anchor.addEventListener("pointerdown", pressed5);
  anchor.addEventListener("click", tapped);
  anchor.addEventListener("keydown", keys5);
  pop2.addEventListener("toggle", toggled3);
  return () => {
    clearTimeout(timer);
    sized4.disconnect();
    anchor.removeEventListener("pointerdown", pressed5);
    anchor.removeEventListener("click", tapped);
    anchor.removeEventListener("keydown", keys5);
    pop2.removeEventListener("toggle", toggled3);
  };
}
var shell = (tap, key4, screen3, said9, dismiss3) => tap ? { cls: "tpc as-surface", mark: "tpw", at: tipPanel(screen3, key4, said9, dismiss3) } : { cls: "hvc as-surface", mark: "hvg", at: panel(screen3, key4, said9) };
var alive = (tap, trigger, pop2, after, o) => tap ? tipping(trigger, pop2, after) : hovering(trigger, pop2, o);

// src/render/kind/hover_card.ts
init_act();
init_dom();

// src/render/kind/images.ts
init_act();
init_dom();

// src/render/kind/import.ts
init_ctx();
init_dom();

// src/core/kind/keyrow.ts
var keyrowKeys = [
  ["esc", "esc"],
  ["tab", "tab"],
  ["ctrl", "ctrl"],
  ["\u2190", "left"],
  ["\u2191", "up"],
  ["\u2193", "down"],
  ["\u2192", "right"],
  ["/", "/"],
  ["|", "|"],
  ["~", "~"],
  ["-", "-"]
];

// src/render/kind/keyrow.ts
init_dom();

// src/core/kind/lines.ts
init_eval();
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
var label2 = (x) => x.label ?? x.name;
var num5 = (k, x) => k.sums.has(x.name) || "keyboard" in x && x.keyboard === "number";
var ro = (k, x) => x.enabled === false || k.b.calc?.[x.name] != null;
var fixed2 = (k) => k.b.add == null;
var errors = (k) => (k.b.errors ?? []).filter((e) => e.row == null || k.d.rows.some((r) => r.id === e.row));
var note = (r) => r.kind === "note";
var folds = (k, r) => !note(r) && Boolean(k.b.detail?.length || r.blocks?.length);
var tools = (k) => !fixed2(k) || k.d.rows.some((r) => note(r) || folds(k, r) || Boolean(r.menu?.length));
var mark = (es, name) => {
  const on = es.filter((e) => name == null || e.name === name);
  if (on.some((e) => e.tone !== "warn")) return "err";
  return on.length ? "warn" : "";
};
function drop(rows5, id) {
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
var under2 = (x) => x.type === "text" && "under" in x && typeof x.under === "string" ? x.under : null;
function sent2(k, r) {
  const own4 = { id: r.id, ...r.parent == null ? {} : { parent: r.parent } };
  if (note(r)) return { ...own4, kind: "note", values: { note: r.values["note"] ?? "" } };
  const all = [...k.b.columns, ...k.b.detail ?? []];
  const stacked = all.flatMap((x) => under2(x) ?? []).map((n) => [n, r.values[n] ?? ""]);
  return { ...own4, values: Object.fromEntries([...all.map((x) => [x.name, cell(k, r, x) ?? ""]), ...stacked]) };
}
var rows = (k) => k.d.rows.map((r) => sent2(k, r));
var total2 = (k, n) => k.d.rows.filter((r) => !note(r)).reduce((t, r) => t + (minor(cell(k, r, k.b.columns.find((x) => x.name === n) ?? { type: "text", name: n }), k.scale) ?? 0), 0);
function balance(k, [dr = "", cr = ""]) {
  const name = (n) => (k.b.columns.find((x) => x.name === n)?.label ?? n).toLowerCase();
  const gap = total2(k, dr) - total2(k, cr);
  return { off: gap !== 0, say: gap ? `out of balance \xB7 ${name(gap > 0 ? cr : dr)} short by ${money2(Math.abs(gap), k.scale)}` : `balanced \xB7 ${name(dr)} = ${name(cr)}` };
}
function holds2(k, off2) {
  const errs = errors(k).filter((e) => e.tone !== "warn");
  const bad = new Set(errs.flatMap((e) => e.row == null ? [] : [e.row])).size;
  const fix2 = bad === 1 ? "fix 1 line" : `fix ${bad} lines`;
  const err = errs.length ? "fix the error" : "";
  return [bad ? fix2 : err, off2 ? "balance the entry" : ""].filter(Boolean).join(" and ");
}

// src/render/kind/lines.ts
init_dom();
init_words();

// src/core/kind/list.ts
var STEPS4 = [
  ["Move up", { dir: "up" }],
  ["Move down", { dir: "down" }],
  ["Move to top", { dir: "up", big: true }],
  ["Move to bottom", { dir: "down", big: true }]
];
var order = (b) => b.rows.flatMap((r) => typeof r.id === "string" ? [r.id] : []);
var row3 = (b, id) => b.rows.find((r) => r.type === "row" && r.id === id);
var moved5 = (ids2, id, to2) => {
  const from = ids2.indexOf(id);
  if (from < 0) return null;
  const out2 = ids2.filter((i) => i !== id);
  out2.splice(Math.min(Math.max(to2, 0), out2.length), 0, id);
  return out2;
};
var list2 = {
  word: (b, g) => b.reorder != null && row3(b, g)?.handle === true ? "reorder" : null,
  start: (b, g) => list2.word(b, g) ? order(b) : null,
  candidate: (b, g, r) => {
    const ids2 = list2.start(b, g);
    return ids2 && moved5(ids2, g, ids2.indexOf(g) + r);
  },
  nudge: (b, g, from, by) => {
    const at5 = from.indexOf(g);
    const last = from.length - 1;
    if (!list2.word(b, g) || at5 < 0 || by.dir === "left" || by.dir === "right") return null;
    if (by.dir === "up") return at5 === 0 ? null : moved5(from, g, by.big ? 0 : at5 - 1);
    return at5 === last ? null : moved5(from, g, by.big ? last : at5 + 1);
  },
  steps: (b, g) => {
    const s = list2.start(b, g);
    return s ? STEPS4.filter(([, n]) => list2.nudge(b, g, s, n) !== null) : [];
  },
  says: (b, g, c) => `${row3(b, g)?.title ?? g}, ${c.indexOf(g) + 1} of ${c.length}`
};

// src/render/kind/list.ts
init_dom();

// src/render/more.ts
init_dom();

// src/virtual.ts
var OVERSCAN = 8;
function span2(n, height, at5, view3) {
  let y = 0, i = 0;
  while (i < n && y + height(i) <= at5) y += height(i++);
  const first4 = i;
  while (i < n && y < at5 + view3) y += height(i++);
  const start2 = Math.max(0, first4 - OVERSCAN), end = Math.min(n, i + OVERSCAN);
  let top3 = 0, bottom = 0;
  for (let k = 0; k < start2; k++) top3 += height(k);
  for (let k = end; k < n; k++) bottom += height(k);
  return { start: start2, end, top: top3, bottom };
}
var viewHeight = (px5) => px5 || (typeof innerHeight === "number" ? innerHeight : 0);
function offset(i, height) {
  let y = 0;
  for (let k = 0; k < i; k++) y += height(k);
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
  measure(rows5, at5, top3) {
    let y = top3, grew = 0;
    for (const { key: key4, e } of rows5) {
      const h5 = e.offsetHeight;
      if (!h5) continue;
      const was = this.of(key4);
      if (y + was <= at5) grew += h5 - was;
      this.seen.set(key4, h5);
      y += was;
    }
    return grew;
  }
};
var MOVES2 = {
  ArrowDown: (at5, last) => Math.min(last, at5 + 1),
  ArrowUp: (at5) => Math.max(0, at5 - 1),
  PageDown: (at5, last, page) => Math.min(last, at5 + page),
  PageUp: (at5, _, page) => Math.max(0, at5 - page),
  Home: () => 0,
  End: (_, last) => last
};
var FOCUSABLE2 = "a[href],button,input,select,textarea,[tabindex]";
var focusRow = (e) => (e?.matches(FOCUSABLE2) ? e : e?.querySelector(FOCUSABLE2) ?? e)?.focus({ preventScroll: true });

// src/render/kind/list.ts
init_windowed();

// src/core/kind/tree.ts
var WORDS3 = { ok: "ok", working: "working", done: "done", warn: "warning", needs: "needs you", bad: "error", fail: "failed", info: "info", mute: "muted", idle: "idle", accent: "accent" };
var toneWord = (t) => WORDS3[t] ?? t;
var isBranch = (n) => n.children != null || n.more != null;
var treeEmpty = (t) => t.empty || "Nothing here";
var said6 = (n) => [n.label, n.subtitle == null ? "" : value(typeof n.subtitle === "string" ? n.subtitle : n.subtitle.text)].join(" ");
function treeSeen(nodes2, q, open2) {
  const all = (n) => {
    const on = isBranch(n) && open2(n);
    return { node: n, open: on, kids: on ? (n.children ?? []).map(all) : [], more: on && n.more != null };
  };
  if (!q.trim()) return nodes2.map(all);
  return nodes2.flatMap((n) => {
    if (hits(said6(n), q)) return [all(n)];
    const kids5 = treeSeen(n.children ?? [], q, open2);
    return kids5.length ? [{ node: n, open: true, kids: kids5, more: false }] : [];
  });
}

// src/render/kind/row/feed.ts
init_tree();
init_message();
init_act();
init_dom();
init_icon2();

// src/render/kind/row/sources.ts
init_act();
init_dom();

// src/render/kind/message.ts
init_clock();
init_message();
init_act();
init_dom();

// src/picker.ts
init_emoji();
var hidden2 = (e) => (e.setAttribute("aria-hidden", "true"), e);
var h3 = (tag3, cls, ...kids5) => {
  const e = document.createElement(tag3);
  e.className = cls;
  e.append(...kids5);
  return e;
};
function held4(e, go3) {
  let wait;
  let at5 = [0, 0];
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
    [down, due, at5] = [true, false, [x.clientX, x.clientY]];
    stop3();
    if (x.button === 0) wait = setTimeout(() => due = true, 500);
  });
  e.addEventListener("pointermove", (x) => Math.hypot(x.clientX - (at5[0] ?? 0), x.clientY - (at5[1] ?? 0)) > 10 && stop3());
  e.addEventListener("pointerup", () => {
    const run5 = due;
    off2();
    if (run5) go3();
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
var STEPS5 = {
  ArrowRight: (at5, n) => Math.min(at5 + 1, n - 1),
  ArrowLeft: (at5) => Math.max(at5 - 1, 0),
  ArrowDown: (at5, n) => at5 + COLS < n ? at5 + COLS : at5,
  ArrowUp: (at5) => at5 - COLS >= 0 ? at5 - COLS : at5,
  Home: () => 0,
  End: (_, n) => n - 1
};
function grid3(name, all, pick3) {
  const head7 = h3("p", "rxgh", name);
  head7.id = `rxg-${name.replace(/\W+/g, "-")}-${Math.random().toString(36).slice(2, 8)}`;
  const g = h3("div", "rxg");
  g.setAttribute("role", "grid");
  g.setAttribute("aria-labelledby", head7.id);
  const cells = all.map(([e], i) => {
    const x = emojiButton(e, "rxk", false);
    x.tabIndex = i === 0 ? 0 : -1;
    x.onclick = () => pick3(e);
    return x;
  });
  for (let i = 0; i < cells.length; i += COLS) {
    const r = h3("div", "rxgr");
    r.setAttribute("role", "row");
    r.append(
      ...cells.slice(i, i + COLS).map((x) => {
        const cell5 = h3("span", "rxgc", x);
        cell5.setAttribute("role", "gridcell");
        return cell5;
      })
    );
    g.append(r);
  }
  g.addEventListener("keydown", (k) => {
    const step7 = STEPS5[k.key];
    const at5 = cells.findIndex((x) => x === document.activeElement);
    if (!step7 || at5 < 0) return;
    k.preventDefault();
    const to2 = cells[step7(at5, cells.length)];
    for (const x of cells) x.tabIndex = x === to2 ? 0 : -1;
    to2?.focus();
  });
  return [head7, g];
}
function picker2(home, opener4, r) {
  if (home.querySelector(":scope > .rxp")) return;
  const pop2 = Object.assign(h3("div", "rxp"), { popover: "auto" });
  pop2.setAttribute("role", "dialog");
  pop2.setAttribute("aria-label", "Add reaction");
  const pick3 = (e) => {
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
      x.onclick = () => pick3(e);
      return x;
    })
  );
  const input5 = Object.assign(h3("input", ""), { type: "search", placeholder: "Search emoji" });
  input5.setAttribute("aria-label", "Search emoji");
  const groups3 = h3("div", "rxgs");
  const fill4 = () => {
    const found2 = emojiFound(input5.value);
    groups3.replaceChildren(...found2.length ? found2.flatMap((g) => grid3(g.name, g.emoji, pick3)) : [h3("p", "rxgh", "No emoji found")]);
  };
  input5.addEventListener("input", fill4);
  input5.addEventListener("keydown", (k) => {
    if (k.key !== "Enter") return;
    k.preventDefault();
    const first4 = emojiFound(input5.value)[0]?.emoji[0]?.[0];
    if (first4) pick3(first4);
  });
  fill4();
  pop2.append(hidden2(h3("span", "rxgrip")), h3("div", "rxph", h3("span", "rxt", "Add reaction"), close3), quick, h3("label", "rxs", icon("rxi rxsi", ["M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13", "M15.5 15.5 20 20"]), input5), groups3);
  home.append(pop2);
  opener4.setAttribute("aria-expanded", "true");
  pop2.addEventListener("toggle", () => {
    if (pop2.matches(":popover-open")) return;
    opener4.setAttribute("aria-expanded", "false");
    pop2.remove();
    if (opener4.isConnected) opener4.focus();
  });
  pop2.showPopover();
  if (!matchMedia("(max-width: 600px)").matches) {
    const a2 = opener4.getBoundingClientRect();
    const { width: w2, height: t } = pop2.getBoundingClientRect();
    pop2.style.top = `${Math.max(0, Math.min(a2.bottom, innerHeight - t))}px`;
    pop2.style.left = `${Math.max(0, Math.min(a2.left, innerWidth - w2))}px`;
  }
  input5.focus();
}

// src/render/kind/message.ts
init_words();

// src/render/kind/modal.ts
init_eval();

// src/core/kind/modal.ts
init_eval();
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
  const edge3 = Math.max(0, Math.round((vw - p.w) / 2 - MIN.margin));
  if (s?.at === "start") return { ...p, x: -edge3 };
  return { ...p, x: s?.at === "end" ? edge3 : 0 };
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

// src/modal.ts
init_dom();

// src/share.ts
var pairs = (inside2) => Array.from(inside2.querySelectorAll("[data-share]")).flatMap((e) => {
  const id = e.dataset["share"];
  const twin = Array.from(document.querySelectorAll("[data-share]")).find((x) => x.dataset["share"] === id && !inside2.contains(x));
  return twin ? [{ e, twin }] : [];
});
var landed = (e) => e.dispatchEvent(new CustomEvent("blocks-landed"));
function fly(e, from, end) {
  const to2 = e.getBoundingClientRect();
  const s = getComputedStyle(e);
  const ms = 2 * parseFloat(s.getPropertyValue("--settle"));
  if (calm(e) || !(ms > 0) || !to2.width || !to2.height) return end();
  const start2 = `translate(${from.left - to2.left}px, ${from.top - to2.top}px) scale(${from.width / to2.width}, ${from.height / to2.height})`;
  const a2 = e.animate([{ transformOrigin: "0 0", transform: start2 }, { transformOrigin: "0 0", transform: "none" }], { duration: ms, easing: s.getPropertyValue("--ease").trim() || "ease" });
  a2.onfinish = a2.oncancel = end;
}
function grow(inside2) {
  for (const { e, twin } of pairs(inside2)) {
    const from = twin.getBoundingClientRect();
    twin.style.visibility = "hidden";
    fly(e, from, () => {
      twin.style.removeProperty("visibility");
      landed(e);
    });
  }
}
function back(inside2, shut5) {
  const at5 = pairs(inside2).map(({ e, twin }) => ({ twin, from: e.getBoundingClientRect() }));
  shut5();
  for (const { twin, from } of at5) fly(twin, from, () => {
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
var num6 = (v, or2) => typeof v === "number" && Number.isFinite(v) ? v : or2;
function read3(store, key4) {
  const s = key4 ? store.get(key4) : null;
  if (!s) return null;
  try {
    const v = JSON.parse(s);
    if (typeof v !== "object" || v === null) return null;
    const o = Object.fromEntries(Object.entries(v));
    return { x: num6(o["x"], 0), y: num6(o["y"], 0), w: num6(o["w"], TOOL.w), h: num6(o["h"], TOOL.h), min: o["min"] === true };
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
  const d3 = h("dialog", "b-confirm as-surface", h("p", "", h("b", "", c.title)), ...c.message ? [h("p", "m", c.message)] : []);
  d3.setAttribute("role", "alertdialog");
  d3.setAttribute("aria-label", c.title);
  const no = btn("cancel");
  const yes = btn(c.ok ?? "ok", c.destructive ? "bad" : "");
  d3.append(h("div", "bar", no, yes));
  const back2 = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  return new Promise((done2) => {
    const end = (v) => {
      d3.remove();
      if (back2?.isConnected) back2.focus();
      done2(v);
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
    const body7 = part(s, "mdb");
    s.d.style.removeProperty("--sy");
    s.d.classList.toggle("full", floats(s.b) && !!body7 && body7.scrollHeight > body7.clientHeight);
    return draw(s, { ...s.place, x: 0, y: 0 });
  }
  const f = framing(s);
  s.place = { ...clamp4(f.at, f.vw, f.vh), ...s.v === "tool" ? {} : { w: s.place.w, h: s.place.h } };
  draw(s, s.place);
}
function fold3(s, to2) {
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
  const a2 = s.b.close;
  if (a2) void s.done({ action: a2, block: s.b.id, values: {} });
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
var opened = (s) => s.b.id ? `b:modal:${s.b.id}:open` : null;
function shut3(s, tab, focus = true) {
  tab.hidden = false;
  const k = opened(s);
  if (k) s.store.put(k, null);
  if (focus) tab.focus();
}
function show2(s) {
  if (s.tab) s.tab.hidden = true;
  const k = opened(s);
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
  x.addEventListener("click", () => (show2(s), first3(s)?.focus()));
  document.body.append(x);
  return x;
}
var FOLD = { start: ["\u25C0", "\u25B6"], end: ["\u25B6", "\u25C0"] };
function folds2(s) {
  for (const [edge3, cls] of [["start", "fs"], ["end", "fe"]]) {
    const col = part(s, edge3 === "start" ? "mdq-s" : "mdq-e");
    if (!col) continue;
    const t = Object.assign(document.createElement("button"), { type: "button", className: "mdq-f", textContent: FOLD[edge3][0] });
    t.setAttribute("aria-label", `fold the ${edge3} column`);
    t.setAttribute("aria-expanded", "true");
    t.addEventListener("click", () => {
      const shut5 = s.d.classList.toggle(cls);
      t.textContent = FOLD[edge3][shut5 ? 1 : 0];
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
  let kept5 = null;
  const set = (c) => {
    if (c) s.d.style.setProperty("--mqe", `${c.w}px`);
    else s.d.style.removeProperty("--mqe");
    z.setAttribute("aria-valuenow", String(Math.round(end.getBoundingClientRect().width)));
  };
  const now2 = () => ({ b: s.b, at: { x: 0, y: 0, w: Math.round(end.getBoundingClientRect().width), h: 0 }, vw: innerWidth, vh: innerHeight });
  steered(z, { rules: modal, grab: "column", now: now2, reach: (dx, dy) => ({ dx, dy }), show: (c) => set(c ?? kept5), send: (c) => (kept5 = c, set(c), true), keys: z, mark: s.d });
  return z;
}
function drive(s, el4, grab, keys5) {
  if (!el4 || !modal.word(framing(s), grab)) return;
  const handle = grab === "handle";
  const send3 = (c) => {
    if (handle) return c.y >= gone(framing(s)) && (void dismiss(s), true);
    s.place = c;
    save(s);
    return true;
  };
  const show3 = (c) => {
    if (handle) s.d.style.setProperty("--sy", `${c?.y ?? 0}px`);
    else draw(s, c ?? s.place);
  };
  steered(el4, { rules: modal, grab, now: () => framing(s), reach: (dx, dy) => ({ dx, dy }), show: show3, send: send3, tap: handle ? () => void dismiss(s) : void 0, keys: keys5, mark: s.d, skip: (e) => phone() !== handle || grab === "head" && onButton(e) });
}
function wire(s) {
  const head7 = part(s, "mdh");
  drive(s, head7, "head", part(s, "mdt"));
  drive(s, part(s, "mdk"), "handle", null);
  drive(s, part(s, "mdz"), "corner", part(s, "mdz"));
  drive(s, part(s, "mde"), "edge", null);
  part(s, "mdn")?.addEventListener("click", () => fold3(s, true));
  s.pill.addEventListener("click", () => fold3(s, false));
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
    const a2 = s.b.done;
    if (e.currentTarget instanceof HTMLButtonElement && e.currentTarget.disabled) return;
    if (!a2) return void dismiss(s);
    if (busy(s)) return;
    s.sending = true;
    void s.done({ action: a2.action, block: s.b.id, values: { ...a2.values, ...fields(s.d) } }).then((ok) => ok && close2(s)).finally(() => s.sending = false);
  });
}
function keys(s) {
  s.d.addEventListener("cancel", (e) => (e.preventDefault(), void dismiss(s)));
  s.d.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && s.v === "tool") return e.preventDefault(), void dismiss(s);
    if (e.key !== "Tab" || s.v === "tool") return;
    const all = focusable(s.d);
    const at5 = all.findIndex((x) => x === document.activeElement);
    const n = Math.max(1, all.length);
    let step7 = (at5 + (e.shiftKey ? n - 1 : 1)) % n;
    if (at5 < 0) step7 = e.shiftKey ? n - 1 : 0;
    e.preventDefault();
    all[step7]?.focus();
  });
}
var leave = (s) => (e) => {
  if (e.key !== "F6" || s.d.hidden || !s.d.open) return;
  e.preventDefault();
  if (s.d.contains(document.activeElement)) (s.opener?.isConnected ? s.opener : document.body).focus();
  else part(s, "mdt")?.focus();
};
function first3(s) {
  if (s.v === "alert") return (s.b.destructive ? part(s, "mdc") : null) ?? part(s, "mdo");
  if (s.v === "tool") return part(s, "mdt");
  const body7 = part(s, "mdb");
  const field4 = body7 ? Array.from(body7.querySelectorAll("input:not([type=hidden]):not(:disabled), select:not(:disabled), textarea:not(:disabled)")).find(shown6) : null;
  return field4 ?? s.d;
}
function framed(d3, b, o) {
  const store = o.store ?? local;
  const v = variant(b);
  const key4 = moves(b) && b.id ? `b:modal:${b.id}` : null;
  const kept5 = read3(store, key4);
  const start2 = v === "tool" ? opening(b, innerWidth, innerHeight) : { x: 0, y: 0, ...TOOL };
  const pill4 = Object.assign(document.createElement("button"), { type: "button" });
  pill4.setAttribute("aria-label", `restore ${b.title}`);
  pill4.append(Object.assign(document.createElement("span"), { textContent: `\u25A3 ${b.title}` }));
  const place4 = kept5 ? { x: kept5.x, y: kept5.y, w: kept5.w, h: kept5.h } : start2;
  const opener4 = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const s = {
    d: d3,
    get b() {
      return o.now?.() ?? b;
    },
    v,
    store,
    key: key4,
    place: place4,
    min: v === "tool" && kept5?.min === true,
    on: true,
    opener: opener4,
    pill: pill4,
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
  wire(s);
  keys(s);
  addEventListener("resize", resize);
  if (v === "tool") document.addEventListener("keydown", f6);
  d3.dataset["live"] = "";
  const box6 = bounds(b);
  if (v === "side" && box6?.w) d3.style.setProperty("--dw", `${box6.w}px`);
  if (v === "full") folds2(s);
  s.tab = tabbed(s);
  const k = opened(s);
  if (s.tab && !(k && store.get(k))) return shut3(s, s.tab, false), s.stop;
  show2(s);
  if (s.min) fold3(s, true);
  else first3(s)?.focus();
  return s.stop;
}

// src/render/kind/modal.ts
init_act();
init_dom();

// src/core/kind/sidebar.ts
init_check();
init_eval();
init_icon();
var sideTabs = (b, extra = false) => {
  const all = [...b.groups.filter((g) => !g.wide).flatMap((g) => g.links), ...b.footer ?? []];
  const tabs = all.length <= 5 && !extra ? all : all.slice(0, 4);
  const rest = all.slice(tabs.length);
  return { tabs, more: rest.length > 0 || extra, here: rest.some((l) => l.current || "children" in l && l.children?.some((k) => k.current)) };
};
var sideIcon = (l) => [l.icon || l.label.slice(0, 1).toUpperCase(), /^[A-Z]{2}$/.test(l.icon ?? "")];
var sideCount = (b) => [b.count > 99 ? "99+" : String(b.count), `${b.count} ${b.tone === "bad" ? "need attention" : "new"}`];
var isParent = (l) => "children" in l && !!l.children?.length;
var isMenu = (l) => "menu" in l && !!l.menu?.length;
function sideSheet(b, only, extra = [], word6 = "More", off2) {
  const id = b.id ?? "side";
  const to2 = [];
  let n = 0;
  let here = null;
  const row8 = (title3, go3, current2, badge5, bad = false, muted3 = false) => {
    const rid = `${id}-r${n++}`;
    if (current2) here = rid;
    const at5 = go3 === null ? null : { action: "side", values: { at: to2.push(go3) - 1 } };
    const own4 = at5 ? { tap: at5 } : {};
    const tap = muted3 ? { muted: own4 } : { ...own4, ...at5 ? { accessory: "chevron" } : {} };
    return { type: "row", id: rid, title: title3, ...bad ? { style: "destructive" } : {}, ...badge5 ? { badge: { text: sideCount(badge5)[0], tone: badge5.tone === "bad" ? "bad" : null } } : {}, ...tap };
  };
  const named7 = (l) => l.icon && !sideIcon(l)[1] && !lineIcon(l.icon) ? `${l.icon}  ${l.label}` : l.label;
  const goes = (l) => {
    const m = "muted" in l ? l.muted : null;
    if (m) return m.tap ? { label: l.label, tap: m.tap } : null;
    return l.href && linkable(l.href) ? l.href : null;
  };
  const list6 = (k, ls) => ls.length ? [{ type: "list", id: `${id}-${k}`, rows: ls.map((l) => row8(named7(l), goes(l), l.current, l.badge, false, "muted" in l && !!l.muted)) }] : [];
  const actList = (k, acts3) => acts3.length ? [{ type: "list", id: `${id}-${k}`, rows: acts3.map((a2) => row8(a2.label, actionOf(a2) && off2?.has(actionOf(a2) ?? "") ? null : a2, false, null, a2.tone === "bad")) }] : [];
  if (only) return { sheet: { id: `${id}-sheet`, title: only.label, blocks: isMenu(only) ? actList("only", only.menu) : list6("only", ("children" in only ? only.children : null) ?? []) }, to: to2, here };
  const { tabs } = sideTabs(b, extra.length > 0);
  const blocks3 = b.groups.flatMap((g, gi) => {
    if (g.wide) return [];
    const left = g.links.filter((l) => !tabs.includes(l));
    const parents = left.filter(isParent).map((l, pi) => ({ type: "section", id: `${id}-g${gi}p${pi}`, header: l.label, blocks: list6(`g${gi}p${pi}l`, l.children) }));
    const inner = [...list6(`g${gi}`, left.filter((l) => !isParent(l))), ...parents];
    return g.title && inner.length ? [{ type: "section", id: `${id}-g${gi}s`, header: g.title, blocks: inner }] : inner;
  });
  const footLeft = (b.footer ?? []).filter((l) => !tabs.includes(l));
  const footMenus = footLeft.filter(isMenu).map((l, fi) => ({ type: "section", id: `${id}-fp${fi}`, header: l.label, blocks: actList(`fp${fi}l`, l.menu) }));
  const foot3 = [...list6("foot", footLeft.filter((l) => !isMenu(l))), ...footMenus];
  const rows5 = extra.map((t, i) => row8(t, i));
  const menu5 = rows5.length ? [{ type: "list", id: `${id}-menu`, rows: rows5 }] : [];
  return { sheet: { id: `${id}-sheet`, title: word6, blocks: [...blocks3, ...foot3, ...menu5] }, to: to2, here };
}

// src/render/kind/nav.ts
init_act();
init_dom();

// src/render/kind/sidebar.ts
init_eval();
init_act();
init_dom();

// src/sidebar.ts
var HOVER_IN = 150;
var HOVER_OUT = 550;
var FLYOUT_OUT = 300;
var WIDE4 = "(min-width: 600px)";
function flyouts(root, signal, rail2, hold) {
  let at5 = null;
  let wait;
  const o = { signal };
  const shut5 = () => {
    clearTimeout(wait);
    if (!at5) return;
    if (at5.sub.matches(":popover-open")) at5.sub.hidePopover();
    at5.sub.removeAttribute("popover");
    at5.sub.hidden = at5.hidden;
    at5.by.setAttribute("aria-expanded", String(!at5.sub.hidden));
    at5 = null;
  };
  const lift = (by, sub, held6) => {
    clearTimeout(wait);
    hold();
    const keep3 = at5?.sub === sub && at5.held;
    if (at5?.sub !== sub) shut5();
    const r = by.getBoundingClientRect();
    const hidden4 = at5?.hidden ?? sub.hidden;
    sub.hidden = false;
    sub.popover = "manual";
    sub.style.top = `${r.top}px`;
    sub.style.left = `${r.right}px`;
    if (!sub.matches(":popover-open")) sub.showPopover();
    by.setAttribute("aria-expanded", "true");
    at5 = { by, sub, hidden: hidden4, held: held6 || keep3 };
  };
  const later = () => {
    if (!at5 || at5.held) return;
    clearTimeout(wait);
    wait = setTimeout(shut5, FLYOUT_OUT);
  };
  for (const by of root.querySelectorAll("button.sdk[aria-controls]:not(.sdm)")) {
    const sub = root.querySelector(`#${CSS.escape(by.getAttribute("aria-controls") ?? "")}`);
    if (!sub) continue;
    by.addEventListener("click", (e) => {
      if (!rail2()) return;
      e.stopImmediatePropagation();
      if (at5?.sub === sub && at5.held) shut5();
      else lift(by, sub, true);
    }, o);
    by.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && rail2() && lift(by, sub, false), o);
    by.addEventListener("pointerleave", later, o);
    sub.addEventListener("pointerenter", () => clearTimeout(wait), o);
    sub.addEventListener("pointerleave", later, o);
    sub.addEventListener("click", (e) => {
      if (at5?.sub === sub && e.target instanceof Element && e.target.closest("a[href]")) shut5();
    }, o);
  }
  const outside2 = (e) => at5 && e.target instanceof Node && !at5.sub.contains(e.target) && !at5.by.contains(e.target) && shut5();
  document.addEventListener("pointerdown", outside2, { signal, capture: true });
  escapes(signal, () => at5, shut5);
  return { shut: shut5, open: () => at5 !== null };
}
function escapes(signal, at5, shut5) {
  document.addEventListener("keydown", (e) => {
    const fly2 = at5();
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
function sheets(root, signal, sheet7) {
  const openers = Array.from(root.querySelectorAll(".sdm"));
  let menu5;
  const lit3 = (by) => openers.forEach((o) => o.setAttribute("aria-expanded", String(o === by)));
  for (const o of openers)
    o.addEventListener("click", () => {
      menu5 = o;
      lit3(o);
      sheet7(o);
    }, { signal });
  root.addEventListener(
    "close",
    (e) => {
      if (!(e.target instanceof HTMLDialogElement)) return;
      lit3(null);
      sheet7(null);
      menu5?.focus();
    },
    { capture: true, signal }
  );
  root.addEventListener("click", (e) => {
    const d3 = e.target instanceof Element ? e.target.closest("dialog") : null;
    if (d3 && e.target instanceof Element && (e.target === d3 || e.target.closest(".row.tap"))) d3.close();
  }, { signal });
  lit3(null);
}
function behave(root, key4, store, asked2, sheet7, open2, lang) {
  const q = (s) => root.querySelector(s);
  const [panel2, pin2] = [q(".sdp"), q(".sdpin")];
  if (!panel2 || !pin2) return () => {
  };
  const life = new AbortController();
  const { signal } = life;
  const on = (e, type, f) => e?.addEventListener(type, f, { signal });
  const kept5 = store.get(key4);
  let pinned = kept5 === null ? asked2 : kept5 === "1";
  let shown10 = "rail";
  let timer;
  const fly2 = flyouts(root, signal, () => shown10 === "rail" && !pinned && matchMedia(WIDE4).matches, () => clearTimeout(timer));
  const to2 = (s) => {
    clearTimeout(timer);
    fly2.shut();
    shown10 = s;
    root.dataset["side"] = shown10 === "rail" && pinned ? "pinned" : shown10;
    showPin(pin2, pinned, lang);
  };
  const menuOpen = () => Boolean(panel2.querySelector(".sdf .mnu:popover-open"));
  const hover = (s, ms) => (e) => {
    const mouse = !(e instanceof PointerEvent) || e.pointerType === "mouse";
    const inside2 = s === "rail" && e instanceof FocusEvent && e.relatedTarget instanceof Node && panel2.contains(e.relatedTarget);
    if (!mouse || inside2 || pinned || fly2.open() || menuOpen()) return;
    clearTimeout(timer);
    if (shown10 === s) return;
    timer = setTimeout(() => to2(s), ms);
  };
  const drop2 = () => {
    if (!menuOpen() && !pinned && shown10 === "open" && !panel2.matches(":hover") && !panel2.contains(document.activeElement)) {
      clearTimeout(timer);
      timer = setTimeout(() => to2("rail"), HOVER_OUT);
    }
  };
  watchMenus(panel2, signal, () => clearTimeout(timer), drop2);
  sheets(root, signal, sheet7);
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
    if (e.key === "Escape" && shown10 !== "rail" && !menuOpen()) {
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

// src/render/kind/sidebar.ts
init_icon2();

// src/core/kind/nav/trail.ts
var crumbMost = (b) => Math.max(2, b.max_visible ?? 4);
function crumbTrail(b) {
  const n = (b.items ?? []).length;
  const most = crumbMost(b);
  const run5 = (a2, z) => Array.from({ length: Math.max(0, z - a2) }, (_, i) => a2 + i);
  if (n <= most) return { shown: run5(0, n), folded: [] };
  const tail2 = most > 2 ? 2 : 1;
  return { shown: [0, null, ...run5(n - tail2, n)], folded: run5(1, n - tail2) };
}
var STEP3 = { ArrowDown: 1, ArrowUp: -1 };
function crumbStep(key4, at5, n) {
  const d3 = STEP3[key4];
  return d3 == null || n === 0 ? -1 : (at5 + d3 + n) % n;
}

// src/render/kind/nav/trail.ts
init_act();
init_dom();
init_icon2();

// src/render/kind/nav.ts
init_icon2();

// src/render/kind/pages.ts
init_check();
init_dom();

// src/core/kind/pagination.ts
function pageWindow(page, pages3) {
  const n = Math.max(1, pages3);
  const cur = Math.min(Math.max(page, 1), n);
  const run5 = (a2, b) => Array.from({ length: b - a2 + 1 }, (_, i) => a2 + i);
  if (n <= 7) return run5(1, n);
  let mid = run5(cur - 1, cur + 1);
  if (cur <= 4) mid = run5(2, 5);
  else if (cur >= n - 3) mid = run5(n - 4, n - 1);
  const out2 = [1];
  if ((mid[0] ?? 0) > 2) out2.push(null);
  out2.push(...mid);
  if (out2[out2.length - 1] !== n - 1) out2.push(null);
  out2.push(n);
  return out2;
}
var pageSize = (p) => p.per_page != null && p.per_page > 0 ? p.per_page : 20;
var pageCount = (p) => Math.max(1, p.pages ?? (p.total != null ? Math.ceil(p.total / pageSize(p)) : 1));
var pageAt = (p) => Math.min(Math.max(p.page, 1), pageCount(p));
var pageOf = (p) => `Page ${pageAt(p)} of ${pageCount(p)}`;
function pageRange(p) {
  if (p.total == null) return pageOf(p);
  if (p.total === 0) return "0 of 0";
  const size = pageSize(p);
  const first4 = (pageAt(p) - 1) * size + 1;
  return `${Math.min(first4, p.total)}\u2013${Math.min(first4 + size - 1, p.total)} of ${p.total}`;
}
function pageFilled(v, page, size) {
  if (typeof v === "string") return v.split("{page}").join(String(page)).split("{per_page}").join(String(size));
  if (Array.isArray(v)) return v.map((x) => pageFilled(x, page, size));
  if (typeof v === "object" && v !== null) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pageFilled(x, page, size)]));
  return v;
}

// src/render/kind/pagination.ts
init_act();
init_dom();

// src/core/kind/prose.ts
init_schemes();
var clamp5 = (v, [lo, hi]) => typeof v === "number" && Number.isFinite(v) ? String(Math.min(Math.max(v, lo), hi)) : void 0;
function proseRhythm(rhythm) {
  if (rhythm == null) return {};
  if (typeof rhythm === "string") return { preset: rhythm };
  const vars4 = {};
  const s = clamp5(rhythm.size, proseBounds.size);
  const l = clamp5(rhythm.leading, proseBounds.leading);
  const f = clamp5(rhythm.flow, proseBounds.flow);
  if (s !== void 0) vars4["--pr-size"] = s;
  if (l !== void 0) vars4["--pr-leading"] = l;
  if (f !== void 0) vars4["--pr-flow"] = f;
  const out2 = {};
  if (rhythm.preset != null) out2.preset = rhythm.preset;
  if (Object.keys(vars4).length) out2.vars = vars4;
  return out2;
}
var AUTO_FOLD_OVER = 30;
var AUTO_FOLD_SHOW = 20;
function codeFold(fold5, lines6, streaming) {
  if (fold5 === 0) return null;
  if (fold5 != null) return lines6 > fold5 ? fold5 : null;
  return !streaming && lines6 > AUTO_FOLD_OVER ? AUTO_FOLD_SHOW : null;
}

// src/render/kind/prose.ts
init_message();
init_act();
init_dom();

// src/cite.ts
init_eval();
init_tree();
var shut4 = /* @__PURE__ */ new WeakMap();
var still2 = () => !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
var fine = () => !!globalThis.matchMedia?.("(pointer: fine)").matches;
var str2 = (v) => {
  if (typeof v === "string") return v;
  return isBlk(v) && typeof v["text"] === "string" ? v["text"] : "";
};
var pop = null;
function shutOver(s, blocks3) {
  if (blocks3 == null) shut4.delete(s);
  else shut4.set(s, blocks3);
}
function aim(pill4) {
  const id = pill4.getAttribute("href")?.slice(1) ?? "";
  const n = Number(pill4.textContent);
  const end = `-${n}`;
  return id.endsWith(end) && n > 0 ? { list: id.slice(0, -end.length), n, id } : null;
}
var holder = (list6) => Array.from(document.querySelectorAll("section")).find((s) => find({ blocks: shut4.get(s) }, list6) !== void 0);
function citeJump(pill4) {
  const at5 = aim(pill4);
  if (!at5) return;
  const behavior = still2() ? "instant" : "smooth";
  const e = document.getElementById(at5.id);
  if (e) {
    e.scrollIntoView({ block: "nearest", behavior });
    e.setAttribute("data-cited", "");
    setTimeout(() => e.removeAttribute("data-cited"), 1200);
    return;
  }
  const head7 = holder(at5.list)?.querySelector(".sf");
  head7?.click();
  head7?.scrollIntoView({ block: "nearest", behavior });
}
function source(list6, n, id) {
  const e = document.getElementById(id);
  const text8 = (c) => e?.querySelector(`.${c}`)?.textContent ?? "";
  if (e) return { title: text8("srct").replace(/[↗›]$/, ""), subtitle: text8("srcs"), body: text8("srcb") };
  const s = holder(list6);
  const row8 = blks(s ? find({ blocks: shut4.get(s) }, list6)?.["rows"] : null).filter((r) => r["type"] === "row")[n - 1];
  return row8 ? { title: str2(row8["title"]), subtitle: str2(row8["subtitle"]), body: str2(row8["body"]) } : null;
}
function citeUnpeek() {
  pop?.remove();
  pop = null;
}
function citePeek(pill4) {
  const at5 = aim(pill4);
  citeUnpeek();
  if (!at5 || !fine() || pill4.closest("[aria-busy=true]")) return;
  const s = source(at5.list, at5.n, at5.id);
  if (!s) return;
  const line7 = (cls, t) => Object.assign(document.createElement("span"), { className: cls, textContent: t });
  const box6 = Object.assign(document.createElement("div"), { className: "pcite-pop" });
  box6.setAttribute("role", "tooltip");
  box6.append(line7("srcn", String(at5.n)), line7("srct", s.title), ...s.subtitle ? [line7("srcs", s.subtitle)] : [], ...s.body ? [line7("srcb", s.body)] : []);
  const r = pill4.getBoundingClientRect();
  box6.style.setProperty("left", `${Math.round(r.left)}px`);
  box6.style.setProperty("top", `${Math.round(r.bottom)}px`);
  (pill4.closest(".b-view") ?? document.body).append(box6);
  pop = box6;
}

// src/render/kind/run.ts
init_dom();

// src/render/kind/scene.ts
init_act();
init_dom();

// src/render/kind/screen.ts
init_message();
init_keys();
init_tree();
init_act();
init_dom();
init_icon2();

// src/opened.ts
function openAt(s, at5) {
  const m = Array.from(s.querySelectorAll(".msg")).find((e) => e.dataset["id"] === at5);
  if (!m) return;
  m.classList.add("lit");
  land(s);
}
function land(s) {
  globalThis.requestAnimationFrame?.(() => {
    const m = s.querySelector(".msg.lit");
    if (!m?.isConnected) return;
    const view3 = scroller(m);
    const page = view3 === document.scrollingElement || view3 === document.documentElement;
    const top3 = page ? 0 : view3.getBoundingClientRect().top;
    const head7 = s.querySelector(".tabh")?.getBoundingClientRect();
    const bar6 = head7 && (page || head7.bottom > top3) ? head7.height : 0;
    const room = (page ? innerHeight : view3.clientHeight) - bar6;
    view3.scrollTop += m.getBoundingClientRect().top - top3 - bar6 - (m.offsetHeight > room ? 0 : room / 4);
  });
}

// src/render/kind/secret.ts
init_dom();

// src/render/kind/section.ts
init_clock();
init_message();

// src/core/kind/section.ts
var STEP4 = 16;
var BIG2 = 64;
var STEPS6 = [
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
    const to2 = fit3(b, from + (by.dir === "right" ? 1 : -1) * (by.big ? BIG2 : STEP4));
    return to2 === from ? null : to2;
  },
  steps: (b, g) => {
    const s = section.start(b, g);
    return s === null ? [] : STEPS6.filter(([, n]) => section.nudge(b, g, s, n) !== null);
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
var cards = (l) => cardBlocks(l).map((k) => ({ id: String(k.id), title: k.title }));
var laneEmpty = (l) => {
  const e = l.blocks.filter(isList).find((k) => k.empty)?.empty;
  if (!e) return "No cards";
  return typeof e === "string" ? e : e.title;
};
function secClass(b) {
  let base2 = "sec";
  if (b.move) base2 = "sec board";
  else if (b.columns) base2 = "sec cl";
  return b.frame === "inset" ? `${base2} inset` : base2;
}
var laneOf = (b, g) => lanes2(b).findIndex((l) => cards(l).some((k) => k.id === g));
var to = (b, g, at5) => {
  const l = lanes2(b)[at5];
  return l ? { card: g, lane: l.id } : null;
};
var board = {
  word: (b, g) => b.move != null && laneOf(b, g) >= 0 ? "move" : null,
  start: (b, g) => board.word(b, g) ? to(b, g, laneOf(b, g)) : null,
  candidate: (b, g, r) => board.word(b, g) ? to(b, g, Math.min(Math.max(laneOf(b, g) + r, 0), lanes2(b).length - 1)) : null,
  nudge: (b, g, from, by) => {
    const at5 = lanes2(b).findIndex((l) => l.id === from.lane);
    const last = lanes2(b).length - 1;
    if (!board.word(b, g) || at5 < 0 || by.dir === "up" || by.dir === "down") return null;
    if (by.dir === "left") return at5 === 0 ? null : to(b, g, by.big ? 0 : at5 - 1);
    return at5 === last ? null : to(b, g, by.big ? last : at5 + 1);
  },
  steps: (b, g) => {
    const s = board.start(b, g);
    return s ? STAGES.filter(([, n]) => board.nudge(b, g, s, n) !== null) : [];
  },
  says: (b, g, c) => {
    const all = lanes2(b);
    const at5 = Math.max(all.findIndex((l) => l.id === c.lane), 0);
    const title3 = all.flatMap(cards).find((k) => k.id === g)?.title ?? g;
    return `${title3}, ${all[at5]?.header ?? c.lane}, ${at5 + 1} of ${all.length}`;
  }
};
var deviceClass = (b) => `dev ${b.frame ?? ""}${b.first ? " first" : ""}${b.anchor === "end" ? " end" : ""}`;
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
  const at5 = { role: "separator", "aria-orientation": "vertical", "aria-label": `resize ${b.header ?? id}`, "aria-valuemin": String(b.column?.min ?? 0), "aria-valuemax": String(b.column?.max ?? from), "aria-valuenow": String(from) };
  for (const [k, v] of Object.entries(at5)) e.setAttribute(k, v);
  e.dataset["action"] = g.action;
  col.append(e);
  const sign3 = () => (col.nextElementSibling ? 1 : -1) * (getComputedStyle(col).direction === "rtl" ? -1 : 1);
  const show3 = (w2) => {
    for (const v of ["--cw", "--cm"]) col.style.setProperty(v, `${w2 ?? from}px`);
    e.setAttribute("aria-valuenow", String(w2 ?? from));
  };
  gestured(e, c, { block: b, gesture: g, rules: section, grab: id, item: id, reach: (dx) => Math.round(sign3() * dx), show: show3 });
}

// src/render/kind/section.ts
init_act();
init_dom();

// src/board.ts
var moved6 = (v) => typeof v === "object" && v !== null && "lane" in v && typeof v.lane === "string";
function laid2(b, c) {
  const all = lanes2(b);
  const blocks3 = new Map(all.flatMap(cardBlocks).map((y) => [String(y.id), y]));
  const at5 = /* @__PURE__ */ new Map();
  for (const l of all)
    for (const k of cards(l)) {
      const m = held2(c, { block: b, rules: board, grab: k.id, item: k.id });
      at5.set(k.id, moved6(m) ? m.lane : l.id);
    }
  return all.map((l) => ({
    id: l.id,
    header: l.header ?? l.id,
    empty: laneEmpty(l),
    list: l.blocks.flatMap((k) => k.type === "list" && typeof k.id === "string" ? [k.id] : [])[0] ?? null,
    cards: all.flatMap(cards).flatMap((k) => at5.get(k.id) === l.id ? [blocks3.get(k.id)] : [])
  }));
}
var counted2 = (n) => `${n} ${n === 1 ? "card" : "cards"}`;
function handles(row8, b, g, c) {
  const boxes = Array.from(row8.querySelectorAll(".lane"));
  const added = [];
  let [dx, dy] = [0, 0];
  for (const e of row8.querySelectorAll(".lc > [data-id]")) {
    const id = e.dataset["id"] ?? "";
    if (!board.word(b, id)) continue;
    const title3 = lanes2(b).flatMap(cards).find((k) => k.id === id)?.title ?? id;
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
      const over5 = boxes.findIndex((l) => {
        const r = l.getBoundingClientRect();
        return x0 + x >= r.left && x0 + x <= r.right && y0 + y >= r.top && y0 + y <= r.bottom;
      });
      return over5 < 0 ? 0 : over5 - from;
    };
    gestured(hd, c, { block: b, gesture: g, rules: board, grab: id, item: id, reach: reach2, show: show3 });
    for (let n = hd; n; n = n.nextElementSibling) if (n instanceof HTMLElement) added.push(n);
  }
  return () => added.forEach((n) => n.remove());
}

// src/render/board.ts
init_dom();

// src/render/device.ts
init_dom();

// src/render/kind/tool.ts
init_clock();
init_message();
init_act();
init_dom();

// src/render/kind/skeleton.ts
init_skeleton();
init_dom();

// src/render/kind/stat.ts
init_dom();

// src/render/kind/table.ts
init_dom();

// src/render/columns.ts
init_dom();

// src/render/table-detail.ts
init_dom();

// src/render/table+window.ts
init_windowed();
init_dom();

// src/render/table-cell.ts
init_act();
init_dom();

// src/core/kind/terminal.ts
init_schemes();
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
function fit4(width, height, cellW, cellH) {
  const count = (span3, cell5) => Math.min(MOST2, Math.max(1, cell5 > 0 ? Math.floor(span3 / cell5) || 0 : 0));
  return { cols: count(width, cellW), rows: count(height, cellH) };
}
var isNamed = (k) => NAMED.includes(k) || /^f([1-9]|1[0-2])$/.test(k);
function typed(p) {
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
function post(box6, input5) {
  if ("event" in input5) {
    (box6.flying ? box6.waiting : box6.held).push(input5.event);
    return void 0;
  }
  if ("frame" in input5) {
    if (box6.flying || box6.held.length === 0) return void 0;
    box6.flying = true;
    return batch(box6.held.splice(0));
  }
  if (input5.answer === "failed" || box6.waiting.length === 0) {
    box6.waiting = [];
    box6.flying = false;
    return void 0;
  }
  return batch(box6.waiting.splice(0));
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
function pressed3(e, apple2) {
  const key4 = KEYS[e.key] ?? (/^F([1-9]|1[0-2])$/.test(e.key) ? e.key.toLowerCase() : e.key);
  return { key: key4, ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, meta: e.metaKey, apple: apple2 };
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
var face2 = (r) => [r.bold && "txb", r.italic && "txi", r.underline && "txu", r.cells != null && "txw"].filter(Boolean).join(" ");

// src/render/kind/terminal.ts
init_dom();

// src/render/kind/text.ts
init_dom();

// src/bar-labels.ts
var AFTER = "left:calc(100% + var(--s1));color:var(--fg)";
function fitLabels(root) {
  if (!root.isConnected) return;
  for (const wrap of root.querySelectorAll(".tmw.tmas")) {
    wrap.style.setProperty("--tm-as", "max-content");
    const widest = Math.max(0, ...[...wrap.querySelectorAll(".tma")].map((cell5) => Math.ceil(cell5.getBoundingClientRect().width)));
    if (widest) wrap.style.setProperty("--tm-as", `min(calc(var(--s4) * 10), max(calc(var(--hit) * 2 + var(--s3) * 2), ${widest}px))`);
    else wrap.style.removeProperty("--tm-as");
  }
  for (const t of root.querySelectorAll(".tmb>.tmbx")) {
    const w2 = t.parentElement;
    const body7 = w2?.querySelector(":scope>.tmbb");
    if (!w2 || !body7) continue;
    t.hidden = false;
    t.style.cssText = "";
    body7.removeAttribute("title");
    const pad4 = getComputedStyle(w2);
    if (!w2.classList.contains("out") && t.offsetWidth <= w2.clientWidth - parseFloat(pad4.paddingLeft) - parseFloat(pad4.paddingRight)) continue;
    t.style.cssText = AFTER;
    const room = Number(w2.style.getPropertyValue("--gap")) * w2.offsetWidth / Number(w2.style.getPropertyValue("--d"));
    t.hidden = t.offsetWidth + 2 * (t.offsetLeft - w2.clientWidth) > room;
    if (t.hidden) body7.title = t.textContent ?? "";
  }
}
function watchLabels(root) {
  const ro2 = typeof ResizeObserver === "function" ? new ResizeObserver(() => fitLabels(root)) : null;
  ro2?.observe(root);
  fitLabels(root);
  void document.fonts?.ready.then(() => fitLabels(root));
  return () => ro2?.disconnect();
}

// src/render/kind/timeline.ts
init_timeline();
init_act();
init_dom();

// src/render/kind/toast.ts
init_haptic();
init_dom();

// src/render/kind/tokens.ts
init_keys();
init_message();

// src/core/kind/tokens.ts
init_keys();
var tokenRows = (b) => b.rows.filter((r) => r.type === "row");
var subtitleText = (r) => {
  if (r.subtitle == null) return "";
  return typeof r.subtitle === "string" ? r.subtitle : value(r.subtitle.text);
};
var tokenMatch = (r, q) => {
  const k = q.trim().toLowerCase();
  return !k || [r.title ?? "", subtitleText(r)].some((t) => t.toLowerCase().includes(k));
};
var tokenListId = (screen3, id) => `tk-${screen3}-${id ?? "tokens"}`.replace(/[^\w-]/g, "-");
var tokenShortcut = (n, mac) => n < 0 || n > 8 ? null : { keys: `${mac ? "Meta" : "Control"}+${n + 1}`, cap: `${mac ? "\u2318" : "Ctrl "}${n + 1}` };
function tokenKey(k, o) {
  const n = Array.from({ length: 9 }, (_, i) => i).find((i) => pressed(`mod+${i + 1}`, k, o.mac));
  if (n != null) return n < o.shown ? { pick: n } : null;
  if (k.key === "ArrowDown" || k.key === "ArrowUp") return { move: k.key === "ArrowDown" ? 1 : -1 };
  if (k.key === "Enter") return o.open && o.at < o.shown ? { pick: o.at } : null;
  if (k.key === "Escape") return o.open ? { shut: true } : null;
  return k.key === "Backspace" && o.typed === "" && o.tokens > 0 ? { drop: true } : null;
}

// src/render/kind/tokens.ts
init_dom();

// src/core/kind/toolbar.ts
var slots = (b) => {
  const all = [
    ["start", b.start ?? []],
    ["center", b.center ?? []],
    ["end", b.end ?? []]
  ];
  return all.filter(([name, items2]) => name !== "center" || items2.length);
};
var sent3 = (i) => i.confirm && i.tap?.action ? { tap: null, action: i.tap.action, values: i.tap.values ?? null, confirm: i.confirm } : { tap: i.tap ?? null, confirm: i.confirm ?? null };
var act = (i) => i.group?.length ? i.group.flatMap(act) : [{ label: i.label, icon: i.icon ?? null, ...sent3(i), menu: i.menu ?? null, style: i.style ?? null, pressed: i.pressed ?? null }];
var folded2 = (b) => slots(b).flatMap(([, items2]) => items2.filter((i) => i.priority === "low").flatMap(act));

// src/render/kind/toolbar.ts
init_act();
init_dom();

// src/render/kind/tree.ts
init_act();
init_dom();
init_icon2();

// src/render/kind/web.ts
init_dom();

// src/gen/kinds.ts
var native = ["screen", "modal", "sheet", "section", "list", "row", "card", "choice", "form", "config", "secret", "run", "button", "chips", "stat", "text", "images", "web", "diff", "editor", "scene", "diagram", "composer", "lines", "prose", "hero", "media", "nav", "sidebar", "table", "steps", "chart", "toast", "pages", "timeline", "import", "message", "tool", "boxplot", "heat", "plot", "gauge", "terminal", "face", "keyrow", "tokens", "alert", "filter", "skeleton", "pagination", "tree", "command", "carousel", "toolbar", "hover_card"];

// react/src/view.ts
var import_react87 = __toESM(require_react(), 1);

// src/core/index.ts
init_hooks();
init_schemes();
init_eval();
init_tree();

// src/core/code.ts
var STEPS7 = Array.from({ length: 17 }, (_, i) => i / 4);
var SPAN = 3 * 17 ** 3 * 3 ** 3 * 2 ** 12;

// src/core/apply.ts
init_hooks();

// src/core/index.ts
init_message();
init_emoji();
init_play();
init_skeleton();
init_icon();

// src/core/built.ts
init_hooks();
init_skeleton();
var KINDS2 = Object.keys(hooks);

// src/core/index.ts
init_keys();
init_haptic();
init_check();
init_files();
init_tree();

// react/src/act.ts
var import_react2 = __toESM(require_react(), 1);

// react/src/h.ts
var import_react = __toESM(require_react(), 1);
var h4 = (tag3, cls, attrs, ...kids5) => (0, import_react.createElement)(tag3, { ...attrs, className: [attrs?.className, cls].filter(Boolean).join(" ") || void 0 }, ...kids5);
var isStyle = (v) => typeof v === "object" && v !== null;
var styled = (attrs, add) => add ? { ...attrs, style: { ...isStyle(attrs["style"]) ? attrs["style"] : void 0, ...add } } : attrs;

// react/src/act.ts
var memory = /* @__PURE__ */ new Map();
var kept3 = { get: (k) => memory.get(k) ?? null, put: (k, v) => void (v === null ? memory.delete(k) : memory.set(k, v)) };
var none = { hidden: /* @__PURE__ */ new Set(), disabled: /* @__PURE__ */ new Set(), says: {}, acts: /* @__PURE__ */ new Set(), values: {} };
var Cx = (0, import_react2.createContext)({ screen: "", locale: {}, v: none, state: {}, edits: {}, put: () => {
}, held: () => null, forms: /* @__PURE__ */ new Map(), busy: /* @__PURE__ */ new Set(), act: async () => false, tap: () => {
}, report: () => {
}, kinds: {}, islands: {}, seek: {}, store: kept3 });

// react/src/block.ts
var import_react85 = __toESM(require_react(), 1);

// react/src/draw.ts
var import_react4 = __toESM(require_react(), 1);

// react/src/icon.ts
function svgIcon2(name, cls = "") {
  const parts2 = lineIcon(name);
  if (!parts2) return null;
  return h4("svg", cls ? `${cls} b-ic` : "b-ic", { viewBox: "0 0 16 16", "aria-hidden": "true" }, ...parts2.map(([tag3, at5], i) => h4(tag3, "", { key: i, ...at5 })));
}
function iconMark2(name, cls = "") {
  if (!name) return null;
  return svgIcon2(name, cls) ?? h4("i", cls, { "aria-hidden": "true" }, name);
}

// react/src/menu.ts
var import_react3 = __toESM(require_react(), 1);
function entries(acts3, cx, block, first4 = false) {
  const rule22 = acts3.findIndex((a2) => a2.tone === "bad");
  const entry3 = (a2, i) => {
    const k = actionOf(a2);
    const go3 = () => a2.tap ? (haptic(a2.haptic), cx.tap(a2.tap)) : void cx.act({ action: a2.action ?? "", block, values: a2.values, confirm: a2.confirm, haptic: a2.haptic, form: a2.form });
    const x = btn4(a2.label, a2.tone === "bad" ? "mni bad" : "mni", urlOf2(a2.tap), sends3(a2.tap, a2.action), { key: i, role: "menuitem", "data-act": k || void 0, onClick: urlOf2(a2.tap) ? void 0 : go3 }, k !== void 0 && cx.v.acts.has(k), void 0, void 0, { kbd: a2.kbd, pressed: a2.pressed });
    return i === rule22 && (i > 0 || first4) ? [h4("span", "mnr", { key: "rule", role: "separator" }), x] : [x];
  };
  return acts3.flatMap(entry3);
}
function Menu({ name, label: label6, acts: acts3, cls, on }) {
  const cx = (0, import_react3.useContext)(Cx);
  const button5 = (0, import_react3.useRef)(null);
  const pop2 = (0, import_react3.useRef)(null);
  const [opened3, open2] = (0, import_react3.useState)(false);
  (0, import_react3.useEffect)(() => button5.current && pop2.current ? wired(button5.current, pop2.current) : void 0, []);
  (0, import_react3.useEffect)(() => {
    const p = pop2.current;
    if (!p || !on.first) return;
    const first4 = () => open2(true);
    p.addEventListener("beforetoggle", first4);
    return () => p.removeEventListener("beforetoggle", first4);
  }, [on.first]);
  const id = popoverId(cx.screen, on.block ? `${on.block}-${name}` : name);
  const body7 = on.kids ?? btnKids(label6, "as-button-label", on.hint, on);
  const trigger = {
    ...on.attrs,
    type: "button",
    ref: button5,
    disabled: on.disabled || void 0,
    popoverTarget: id,
    "aria-haspopup": "menu",
    "aria-expanded": on.title || on.expanded ? "false" : void 0,
    "aria-label": on.said ?? on.attrs?.["aria-label"],
    ...btnAria(on.hint, on.pressed, on.kbd),
    title: on.title,
    "data-menu": name
  };
  const firstItem = on.first && opened3 ? btn4(on.first.label, "mni mnf", void 0, void 0, { key: "first", role: "menuitem", onClick: on.first.go }) : null;
  return (0, import_react3.createElement)(
    import_react3.Fragment,
    null,
    h4("button", `${cls} mnb`.trim(), trigger, ...body7),
    h4("span", on.bare ? "mnu" : "mnu as-surface", { id, ref: pop2, popover: "auto", role: "menu", "aria-label": on.said ?? label6 }, firstItem, ...entries(acts3, cx, on.block, !!on.first))
  );
}
var menu2 = (name, label6, acts3, cls, on = {}) => acts3.length || on.first ? (0, import_react3.createElement)(Menu, { key: name, name, label: label6, acts: acts3, cls, on }) : null;
var opened2 = /* @__PURE__ */ new WeakSet();
function options2(name, said9, all, now2, pick3, closed, beside4) {
  const wire2 = (e) => {
    const button5 = (beside4 ? e?.previousElementSibling : e?.parentElement) ?? null;
    if (!e || !(button5 instanceof HTMLElement) || opened2.has(e)) return;
    opened2.add(e);
    const stop3 = wired(button5, e);
    const focus = () => (e.querySelector("[aria-checked=true]") ?? e.querySelector(".mni"))?.focus();
    e.addEventListener("toggle", () => {
      if (e.matches(":popover-open")) return focus();
      if (e.contains(document.activeElement)) button5.focus();
      stop3();
      closed();
    });
    e.showPopover();
    focus();
  };
  const items2 = all.map((o) => h4("button", "mni", { key: o.value, type: "button", role: "menuitemradio", "data-value": o.value, "aria-checked": String(o.value === now2), onClick: () => pick3(o.value) }, h4("span", "", null, o.label)));
  return h4("span", "mnu as-surface", { key: "pick", id: popoverId("t", name), ref: wire2, popover: "auto", role: "menu", "aria-label": said9 }, ...items2);
}
var opener2 = (e) => {
  const pop2 = e?.nextElementSibling;
  if (!e || !(pop2 instanceof HTMLElement)) return;
  e.popoverTargetElement = pop2;
  return peek(e, pop2);
};
function peeked2(cls, l, mark4, attrs = {}) {
  const p = l.popover;
  if (!p) return null;
  const items2 = p.items.map((i, n) => {
    const tv = toneVar(i.tone);
    return h4("span", `pvi ${i.tone ?? ""}`.trim(), { key: n, style: tv ? { "--tc": tv } : void 0 }, ...mark4(i));
  });
  return (0, import_react3.createElement)(
    import_react3.Fragment,
    null,
    h4("button", `${cls} pvo`, { onClick: (e) => e.stopPropagation(), ...attrs, type: "button", ref: opener2, "aria-haspopup": "dialog", "aria-expanded": "false" }, ...mark4(l)),
    h4("span", "pov as-surface", { popover: "auto", role: "dialog", "aria-label": p.title || value(l.text) }, p.title ? h4("b", "pvt", null, p.title) : null, ...items2)
  );
}
var asDrawer2 = (on, id) => on ? { id, popover: "auto" } : {};
var drawerShown2 = (d3) => d3.matches(":popover-open");
var drawerOpener2 = (cls, id, name, ...kids5) => h4("button", cls, { type: "button", popoverTarget: id, "aria-label": name ?? void 0, "aria-haspopup": "dialog" }, ...kids5);

// react/src/draw.ts
init_message();
init_words();
var urlOf2 = (t) => t?.url != null && linkable(t.url) ? t.url : void 0;
var sends3 = (t, action) => {
  const a2 = t ? t.url != null || t.open != null || t.sheet != null ? null : t.action : action;
  return typeof a2 === "string" && a2 ? a2 : void 0;
};
var out = (url2) => ({ href: url2, target: "_blank", rel: "noopener" });
var press2 = (go3) => ({ role: "button", tabIndex: 0, onClick: go3, onKeyDown: (e) => e.key === "Enter" && go3() });
function kbds2(keys5, hidden4, proseLabel) {
  const attrs = hidden4 ? { "aria-hidden": "true" } : { "aria-label": proseLabel || kbdAriaLabel(keys5) };
  return h4("span", "b-kbds", attrs, ...keys5.map((k, i) => h4("kbd", "b-kbd", { key: i }, kbdKey(k))));
}
function affixMeta(affix, side2, id, hidden4 = false) {
  const parts2 = affixParts(affix);
  if (!parts2) return { node: null };
  if (parts2.text) {
    return { node: h4("span", `fda fda-${side2}`, { id, hidden: hidden4 || void 0 }, parts2.text), describedBy: id };
  }
  if (parts2.icon) {
    const svg2 = svgIcon2(parts2.icon);
    return svg2 ? { node: h4("span", `fda fda-${side2}`, { "aria-hidden": "true", hidden: hidden4 || void 0 }, svg2) } : { node: null };
  }
  if (parts2.kbd) {
    return {
      node: h4("span", `fda fda-${side2}`, { "aria-hidden": "true", hidden: hidden4 || void 0 }, kbds2(parts2.kbd, true)),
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
    opt?.icon ? svgIcon2(opt.icon, "b-ic-btn") : null,
    h4("span", part3, null, String(label6 ?? "")),
    k?.length ? kbds2(k, true) : null,
    opt?.tail ?? null,
    hint3 ? h4("small", "b-hint", { "aria-hidden": "true" }, hint3) : null
  ];
}
var btn4 = (label6, cls, url2, action, attrs, off2 = false, part3 = "as-button-label", hint3, opt) => {
  const own4 = {
    "data-action": typeof action === "string" && action ? action : void 0,
    ...btnAria(hint3, opt?.pressed, opt?.kbd),
    ...attrs
  };
  const kids5 = btnKids(label6, part3, hint3, opt);
  return url2 ? h4("a", `btn ${cls}`, { ...own4, ...out(url2) }, ...kids5) : h4("button", cls, { type: "button", ...own4, disabled: off2 || void 0 }, ...kids5);
};
var act2 = (a2, cls, cx, url2, go3) => {
  const k = actionOf(a2);
  return btn4(a2.label, cls, url2, sends3(a2.tap, a2.action), { "data-act": k || void 0, onClick: go3 }, k !== void 0 && cx.v.acts.has(k), void 0, void 0, { kbd: a2.kbd, pressed: a2.pressed });
};
var rec3 = (v) => typeof v === "object" && v !== null;
function ticked3(v, cx) {
  if (rec3(v) && typeof v["get"] === "string") return h4("span", "", { "data-get": v["get"] }, cx.v.values[v["get"]] ?? "");
  return rec3(v) && ("since" in v || "until" in v) ? h4("span", "", { "data-tick": JSON.stringify(v) }, value(v)) : value(v);
}
function tag2(cls, l, cx, attrs = {}) {
  const g = l.glyph || toneGlyph.get(l.tone ?? "");
  const all = ["tag", cls, l.tone ?? "", l.mono ? "mono" : ""].filter(Boolean).join(" ");
  const tv = toneVar(l.tone);
  return h4("span", all, styled(attrs, tv ? { "--tc": tv } : void 0), g ? h4("i", "tgg", { key: "g", "aria-hidden": "true" }, g) : null, ticked3(l.text, cx));
}
function badge2(cls, l, cx, attrs = {}) {
  const marked4 = (m) => {
    const g = m.glyph || toneGlyph.get(m.tone ?? "");
    return [g ? h4("i", "tgg", { key: "g", "aria-hidden": "true" }, g) : null, ticked3(m.text, cx)];
  };
  const all = ["tag", cls, l.tone ?? "", l.mono ? "mono" : ""].filter(Boolean).join(" ");
  const tv = toneVar(l.tone);
  const own4 = styled(attrs, tv ? { "--tc": tv } : void 0);
  return peeked2(all, l, marked4, own4) ?? h4("span", all, own4, ...marked4(l));
}
var stop = (e) => e.stopPropagation();
function chip(cls, b, cx) {
  const f = fill(b.color);
  const hued = [cls, hueClass(f)].filter(Boolean).join(" ");
  const tv = toneVar(b.tone);
  const style = f || tv ? { ...f ? { "--hue": f.hue } : void 0, ...tv ? { "--tc": tv } : void 0 } : void 0;
  const tap = b.tap;
  if (!tap) return badge2(hued, b, cx, { style: f ? { "--hue": f.hue } : void 0 });
  const g = b.glyph || toneGlyph.get(b.tone ?? "");
  const kids5 = [g ? h4("i", "tgg", { "aria-hidden": "true" }, g) : null, ticked3(b.text, cx)];
  const all = ["tag", hued, b.tone ?? "", b.mono ? "mono" : "", "tgp"].filter(Boolean).join(" ");
  const url2 = urlOf2(tap);
  if (url2) return h4("a", all, { ...out(url2), style, onClick: stop }, ...kids5);
  const go3 = (e) => (e.stopPropagation(), cx.tap(tap));
  return h4("button", all, { type: "button", "data-action": sends3(tap), style, onClick: go3 }, ...kids5);
}
var chips3 = (tag3, wrap, cls, items2, cx) => items2?.length ? h4(tag3, wrap, null, ...items2.map((b) => chip(cls, b, cx))) : null;
function useArrival(at5, on) {
  (0, import_react4.useEffect)(() => {
    arrival(at5, on);
  }, [at5, on]);
  return arriving(at5, on) ?? void 0;
}
function useMood(mood, attrs) {
  const node4 = (0, import_react4.useRef)(null);
  const last = (0, import_react4.useRef)({ mood, was: null });
  if (last.current.mood !== mood) {
    const f = node4.current;
    const pose2 = f?.isConnected ? getComputedStyle(f).transform || "none" : "none";
    last.current = { mood, was: last.current.mood == null ? null : pose2 };
  }
  const was = last.current.was;
  if (mood == null) return attrs;
  const moved7 = { ...attrs, ref: node4, key: mood, "data-mood": mood, "data-chg": was == null ? void 0 : "" };
  return styled(moved7, was == null ? void 0 : { "--was": was });
}
function Face({ p, at: at5 }) {
  return h4("span", "b-avatar", useMood(p.mood, { "aria-hidden": "true", style: { "--who": `var(--cat-${hue(p.name)})` }, "data-arriving": useArrival(at5, !!p.arriving) }), p.image != null && linkable(p.image) ? h4("img", "", { src: p.image, alt: "" }) : initial(p.name));
}
var avatars2 = (f, key4, th3, cls = "") => {
  const { faces: faces2, more } = stack(f);
  return h4("span", `b-stack${cls}`, { role: "img", "aria-label": said(f, th3) }, ...faces2.map((p) => (0, import_react4.createElement)(Face, { key: p.name, p, at: `${key4}:${p.name}` })), more == null ? null : h4("span", "b-avatar more", { "aria-hidden": "true" }, `+${more}`));
};
function iconTileView(icon3, tone4, bare3, extra = "") {
  const tc = tileTone(tone4);
  const cls = `itile${bare3 ? " bare" : ""}${tc ? ` ${tc}` : ""}${extra}`;
  const svg2 = svgIcon2(icon3, "it-svg");
  const inner = svg2 ?? (imageUrl(icon3) ? h4("img", "it-img", { src: icon3, alt: "" }) : h4("span", "it-gl", null, iconFallback(icon3)));
  return h4("span", cls, { "aria-hidden": "true" }, inner);
}
function figureTileView(f, extra = "") {
  const spec = figureTile(f);
  return spec ? iconTileView(spec.icon, spec.tone, spec.bare, extra) : null;
}
var figure2 = (f, cls) => {
  const sw = swatchOf(f);
  if (sw) return h4("span", cls ? `rsw ${cls}` : "rsw", { role: "img", "aria-label": sw.said, title: sw.said, style: { "--sw": sw.fill } });
  const av = f.avatar?.trim();
  if (av) {
    if (imageUrl(av)) return h4("img", cls ? `rfv ${cls}` : "rfv", { src: av, alt: "", "aria-hidden": "true" });
    return h4("span", cls ? `rfv ini ${cls}` : "rfv ini", { "aria-hidden": "true" }, Array.from(av).slice(0, 2).join("").toUpperCase());
  }
  const tile = figureTileView(f, cls ? ` ${cls}` : "");
  if (tile) return tile;
  const s = String(f.state);
  const { glyph: glyph3, word: word6, tone: tone4 } = figured(s);
  return h4("span", cls ? `rsg ${s} ${cls}` : `rsg ${s}`, { role: "img", "aria-label": word6, title: word6 }, h4("i", `gl ${tone4}`, null, glyph3));
};
function inline(s, stages) {
  const [stage2, ...rest] = stages;
  if (!stage2) return s ? [s] : [];
  const next = (t) => inline(t, rest);
  const got = [];
  let at5 = 0;
  for (const m of s.matchAll(stage2[0])) {
    got.push(...next(s.slice(at5, m.index)), stage2[1](m, next));
    at5 = (m.index ?? 0) + m[0].length;
  }
  return [...got, ...next(s.slice(at5))];
}
function CodeCopy({ text: text8, th: th3 }) {
  const [said9, say3] = (0, import_react4.useState)(false);
  const timer = (0, import_react4.useRef)(void 0);
  (0, import_react4.useEffect)(() => () => clearTimeout(timer.current), []);
  const copy = (e) => {
    e.stopPropagation();
    void navigator.clipboard?.writeText(text8).then(() => {
      say3(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => say3(false), 1500);
    });
  };
  return h4("button", "cpy", { type: "button", onClick: copy }, h4("span", "ctl-pill as-button-label", null, words[said9 ? "copied" : "copy"]?.[th3 ? 1 : 0] ?? ""));
}
function md2(s, refs, th3 = false) {
  const link4 = new RegExp(String.raw`\[([^\]]+)\]\((https?:[^)\s]+)\)|(https?:\/\/[^\s<]*[^\s<.,;:!?)])|\b(${refs ? "t\\d+" : "(?!)"})\b`, "g");
  const stages = [
    [/`([^`]+)`/g, (m, n) => h4("code", "", null, ...n(m[1] ?? ""))],
    [/\*\*([^*]+)\*\*/g, (m, n) => h4("b", "", null, ...n(m[1] ?? ""))],
    [/~~([^~]+)~~/g, (m, n) => h4("s", "", null, ...n(m[1] ?? ""))],
    [link4, (m, n) => m[4] ? h4("a", "", { href: "#", "data-thread": m[4] }, m[4]) : h4("a", "", out(m[2] ?? m[3] ?? ""), ...n(m[1] ?? m[3] ?? ""))],
    [/\n/g, () => h4("br", "", null)]
  ];
  const cb = (part3) => {
    const [lang, body7] = splitFence(part3);
    const head7 = h4("div", "pcode-h", null, lang ? h4("span", "pcode-l", null, lang) : null, (0, import_react4.createElement)(CodeCopy, { text: body7, th: th3 }));
    const runs = coloured2(lang, body7);
    const drawn6 = runs ? runs.flatMap((r, i) => i ? ["\n", ...drawRuns2(r)] : drawRuns2(r)) : [body7];
    return h4("div", "pcode", null, head7, h4("pre", "", null, h4("code", [lang ? `lang-${lang}` : "", runs ? "sx" : ""].filter(Boolean).join(" "), null, ...drawn6)));
  };
  return String(s ?? "").split("```").flatMap((part3, i) => i % 2 ? [cb(part3)] : inline(i > 0 && part3.startsWith("\n") ? part3.slice(1) : part3, stages));
}
var SourceIndexContext = (0, import_react4.createContext)(/* @__PURE__ */ new Map());
var drawRuns2 = (runs) => runs.map(([r, t]) => r ? h4("span", roleClass(r), null, t) : t);
var coloured2 = (lang, text8) => codeLang(lang) ? codeLines(lang, text8) : void 0;
function lineNo(n, g) {
  const tap = g.tap;
  if (!tap) return h4("span", "cno", { "aria-hidden": "true" }, String(n));
  const go3 = (e) => (e.stopPropagation(), tap(n));
  return h4("button", "cno", { type: "button", "aria-label": `Line ${n}`, onClick: go3 }, String(n));
}
function renderCode(text8, lang, hl, startLine, wrapCode, runs, g, digits = 0) {
  const sx = runs ? [lang, "sx"].filter(Boolean).join(" ") : lang;
  if (!hl.size && !g) {
    if (!runs) return wrapCode ? h4("code", lang, null, text8) : text8;
    const shown10 = runs.slice(0, text8.split("\n").length);
    return h4("code", sx, null, ...shown10.flatMap((r, i) => i ? ["\n", ...drawRuns2(r)] : drawRuns2(r)));
  }
  const cls = sx ? `${sx} clns` : "clns";
  const rows5 = text8.split("\n").map((line7, i) => {
    const at5 = startLine + i;
    const lit3 = hl.has(at5) || g?.mark != null && g.mark === g.first + at5 - 1;
    const r = runs?.[i];
    const body7 = r ? drawRuns2(r) : [line7];
    const c = lit3 ? "cln hl" : "cln";
    return g ? h4("span", c, { key: at5 }, lineNo(g.first + at5 - 1, g), h4("span", "ctx", null, ...body7)) : h4("span", c, { key: at5 }, ...body7);
  });
  return h4("code", cls, g ? { style: { "--gw": String(digits) } } : null, ...rows5);
}
function measurePreWidths(box6, wrapped) {
  let avail = 0;
  let need = 0;
  for (const p of box6.querySelectorAll("pre")) {
    if (p.clientWidth > avail) avail = p.clientWidth;
    if (!wrapped && p.scrollWidth > need) need = p.scrollWidth;
  }
  return [avail, need];
}
function useCodeOverflow(text8, fold5, streaming) {
  const boxRef = (0, import_react4.useRef)(null);
  const unwrappedWidth = (0, import_react4.useRef)(0);
  const [wrapped, setWrapped] = (0, import_react4.useState)(false);
  const [over5, setOver] = (0, import_react4.useState)(false);
  const wrappedRef = (0, import_react4.useRef)(wrapped);
  wrappedRef.current = wrapped;
  (0, import_react4.useEffect)(() => {
    const box6 = boxRef.current;
    if (!box6) return;
    const measure2 = () => {
      const [avail, need] = measurePreWidths(box6, wrappedRef.current);
      if (avail <= 0) return;
      if (!wrappedRef.current) unwrappedWidth.current = need;
      const next = unwrappedWidth.current > avail + 1;
      setOver(next);
      if (!next && wrappedRef.current) setWrapped(false);
    };
    const onToggle = () => queueMicrotask(measure2);
    box6.addEventListener("toggle", onToggle, true);
    const obs = typeof ResizeObserver === "function" ? new ResizeObserver(measure2) : null;
    obs?.observe(box6);
    const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame(measure2) : 0;
    queueMicrotask(measure2);
    return () => {
      box6.removeEventListener("toggle", onToggle, true);
      obs?.disconnect();
      if (raf && typeof cancelAnimationFrame === "function") cancelAnimationFrame(raf);
    };
  }, [text8, fold5, streaming]);
  return { boxRef, wrapped, over: over5, toggleWrap: () => setWrapped((w2) => !w2) };
}
function wrapButton(wrapped, toggle5) {
  return h4(
    "button",
    "wrp",
    {
      key: "wrp",
      type: "button",
      "aria-label": "Wrap lines",
      "aria-pressed": String(wrapped),
      onClick: (e) => {
        e.stopPropagation();
        toggle5();
      }
    },
    h4("span", "ctl-pill", null, wrapped ? "\u2713 Wrap" : "Wrap")
  );
}
function CodeBox({ text: text8, lang, label: label6, boxClass, headClass, labelClass, preClass, fold: fold5, highlight, streaming, gutter, th: th3 }) {
  const cx = (0, import_react4.useContext)(Cx);
  const { boxRef, wrapped, over: over5, toggleWrap } = useCodeOverflow(text8, fold5, streaming);
  const hl = highlightSet(highlight);
  const lines6 = text8.split("\n");
  const n = boxClass === "pcode" ? codeFold(fold5, lines6.length, !!streaming) : null;
  const langCls = lang ? `lang-${lang}` : "";
  const wrapCode = boxClass === "pcode";
  const runs = coloured2(lang, text8);
  const first4 = gutter?.first ?? 1;
  const action = gutter?.line;
  const g = gutter && { first: first4, mark: gutter.mark, tap: action ? (line7) => void cx.act({ action, block: gutter.block ?? void 0, values: { line: line7 } }) : void 0 };
  const digits = String(first4 + lines6.length - 1).length;
  const mark4 = gutter?.mark;
  (0, import_react4.useEffect)(() => {
    if (mark4 != null) boxRef.current?.querySelector(".cln.hl")?.scrollIntoView?.({ block: "nearest", inline: "start" });
  }, [mark4, boxRef]);
  const pre = (chunk, startLine, key4) => h4("pre", preClass ?? "", { key: key4 }, renderCode(chunk, langCls, hl, startLine, wrapCode, runs?.slice(startLine - 1), g, digits));
  const shownLabel = label6 ?? lang ?? null;
  const head7 = h4(
    "div",
    headClass,
    { key: "h" },
    shownLabel ? h4("span", labelClass, { key: "l" }, shownLabel) : null,
    over5 ? wrapButton(wrapped, toggleWrap) : null,
    (0, import_react4.createElement)(CodeCopy, { key: "c", text: text8, th: th3 })
  );
  const cls = [boxClass, n != null ? "pfolded" : "", wrapped ? "is-wrapped" : "", g ? "lined" : ""].filter(Boolean).join(" ");
  const box6 = { ref: boxRef, ...fold5 != null && fold5 > 0 ? { "data-fold": "" } : null };
  if (n == null) return h4("div", cls, box6, head7, pre(text8, 1, "p"));
  const more = h4("details", "", { key: "m" }, h4("summary", "pfold", null, `Show all ${lines6.length} lines`), pre(lines6.slice(n).join("\n"), n + 1, "t"));
  return h4("div", cls, box6, head7, pre(lines6.slice(0, n).join("\n"), 1, "p"), more);
}
var emptyGo = (x, blockId, cx) => () => x.tap ? (haptic(x.haptic), cx.tap(x.tap)) : void cx.act({ action: x.action ?? "", block: blockId ?? void 0, values: x.values ?? {}, confirm: x.confirm, haptic: x.haptic, form: x.form });
function emptyView(e, cx, blockId) {
  if (typeof e === "string") return h4("p", "empty", null, e);
  const ic = e.icon?.trim();
  const a2 = e.action;
  let style = "primary";
  if (a2?.style === "plain") style = "";
  else if (a2?.style === "destructive") style = "destructive";
  const url2 = a2 ? urlOf2(a2.tap) : void 0;
  return h4(
    "div",
    "empty empty-rich",
    null,
    ic ? iconTileView(ic, e.tone ?? null, false, " em-it") : null,
    e.title ? h4("p", "empty-t", null, e.title) : null,
    e.detail ? h4("p", "empty-d", null, e.detail) : null,
    a2 ? h4("div", "empty-a", null, act2(a2, style, cx, url2, url2 ? void 0 : emptyGo(a2, blockId, cx))) : null
  );
}

// react/src/kinds/alert.ts
var import_react5 = __toESM(require_react(), 1);
function alert2({ b, hooks: hooks2 }) {
  const cx = (0, import_react5.useContext)(Cx);
  const [gone2, hide] = (0, import_react5.useState)(false);
  const lang = cx.locale.lang;
  const acts3 = (b.actions ?? []).map((a2, i) => {
    const tap = a2.tap;
    const go3 = tap ? () => cx.tap(tap) : () => void cx.act({ action: a2.action ?? "", block: b.id, values: a2.values ?? {}, confirm: a2.confirm, haptic: a2.haptic, form: a2.form });
    const url2 = urlOf2(tap);
    return act2(a2, i === 0 ? "primary" : "", cx, url2, url2 ? void 0 : go3);
  });
  const send3 = alertDismiss(b);
  const dismiss3 = () => send3 ? void cx.act({ action: send3, block: b.id, values: { id: b.id ?? null } }).then((ok) => ok && hide(true)) : hide(true);
  const x = alertDismissible(b) ? h4("button", "alx", { type: "button", "aria-label": word(lang, "dismissNamed", { title: b.title }), "data-action": send3 ?? void 0, onClick: dismiss3 }) : null;
  const body7 = b.body ? h4("div", "alb b-alert__body", null, ...md2(b.body, false, lang === "th")) : null;
  const bar6 = acts3.length ? h4("div", "bar ala b-alert__actions", null, ...acts3) : null;
  return h4(
    "div",
    `al ${b.tone ?? "info"}`,
    { ...hooks2, hidden: gone2 || void 0 },
    h4("i", "alg", { "aria-hidden": "true" }, alertMark(b)),
    h4("div", "alc", null, h4("div", "alt b-alert__title", null, b.title), body7, bar6),
    x
  );
}

// react/src/kinds/boxplot.ts
var import_react6 = __toESM(require_react(), 1);
var num7 = (x) => String(Math.round(x * 100) / 100 + 0);
var mark2 = (cls, style) => h4("i", cls, style ? { style } : null);
function readout2(p, x) {
  if (!x) {
    const key4 = (cls, t) => h4("span", "", null, mark2(`bxk ${cls}`, null), t);
    return h4("div", "chl bxl", null, key4("kr", "min to max"), key4("kb", "Q1 to Q3"), key4("km", "median"), key4("ko", "outlier"));
  }
  return h4("div", "chl bxl", null, h4("span", "chx", null, mark2("chk", { "--k": colour(x.tone) }), x.name), ...readings(p, x).map(([k, v]) => h4("span", "", null, k, h4("b", "", null, v))));
}
function plot2(p, at5, ax, pick3) {
  const [lo, hi, step7] = ax, ts = ticks2(ax);
  const n = p.boxes.length, top3 = (v) => `${num7((hi - v) / (hi - lo) * 100)}%`, up = (v) => `${num7((v - lo) / (hi - lo) * 100)}%`;
  const td = decimals(step7), mid = (i) => `${num7((i + 0.5) / n * 100)}%`;
  const ya = h4("div", "chy", null, ...ts.map((v) => h4("span", "", { style: { top: top3(v) } }, v.toFixed(td))));
  const box6 = (x, i) => h4(
    "div",
    "bx",
    { style: { left: mid(i), "--k": colour(x.tone) }, "aria-hidden": "true" },
    mark2("w", { top: top3(x.max), bottom: up(x.min) }),
    mark2("q", { top: top3(x.q3), bottom: up(x.q1) }),
    mark2("m", { top: top3(x.median) }),
    x.max !== x.q3 ? mark2("cap", { top: top3(x.max) }) : null,
    x.min !== x.q1 ? mark2("cap", { top: top3(x.min) }) : null,
    ...(x.outliers ?? []).map((o) => mark2("o", { top: top3(o) }))
  );
  const a2 = sends3(p.tap);
  const tap = (x, i) => h4("button", "chc", { type: "button", style: { left: `${num7(i / n * 100)}%`, width: `${num7(100 / n)}%` }, "aria-label": says(p, x), "aria-pressed": i === at5 ? "true" : void 0, "data-action": a2, onClick: () => pick3(i) });
  const pl = h4("div", "chp", null, ...ts.map((v, i) => mark2(i === 0 ? "bxg base" : "bxg", { top: top3(v) })), at5 >= 0 ? mark2("chb bxb", { left: mid(at5) }) : null, ...p.boxes.map(box6), ...p.boxes.map(tap));
  const wide2 = Math.max(1, Math.ceil(n / 12)), phone2 = Math.max(1, Math.ceil(n / 8));
  const cls = (i) => [i % wide2 === 0 ? "w" : "", i % phone2 === 0 ? "p" : "", i === at5 ? "sel" : ""].filter(Boolean).join(" ");
  const xa = h4("div", "chx2 bxx", null, ...p.boxes.map((x, i) => h4("span", cls(i), { style: { left: mid(i) } }, x.name)));
  return [ya, pl, xa];
}
function table2(p) {
  const [head7 = [], ...rows5] = grid2(p);
  const row8 = (t, cells) => h4("tr", "", null, ...cells.map((c) => h4(t, "", null, c)));
  return h4("details", "", null, h4("summary", "", null, "Table"), h4("div", "tw", null, h4("table", "", null, h4("tbody", "", null, row8("th", head7), ...rows5.map((r) => row8("td", r))))));
}
function boxplot2({ b, hooks: hooks2 }) {
  const cx = (0, import_react6.useContext)(Cx);
  const [mine, setMine] = (0, import_react6.useState)({ b, selected: b.selected });
  const selected = mine.b === b ? mine.selected : b.selected;
  const n = b.boxes.length;
  const at5 = b.boxes.findIndex((x) => x.name === selected);
  const pick3 = (i) => {
    const x = b.boxes[i]?.name ?? "";
    setMine({ b, selected: x });
    const a2 = sends3(b.tap);
    if (a2) void cx.act({ action: a2, block: b.id, values: { ...b.tap?.values, x } });
  };
  const ax = axis(b);
  const style = { "--n": Math.max(n, 1), "--sw": Math.max(1, Math.ceil(n / 12)), "--sp": Math.max(1, Math.ceil(n / 8)) };
  const body7 = ax ? plot2(b, at5, ax, pick3) : [h4("div", "chy", null), h4("div", "chp", null, h4("div", "che", null, b.empty ?? "No data yet")), h4("div", "chx2 bxx", null)];
  const g = h4("div", "chg", { style }, h4("div", "bxa", null, b.axis + (b.unit ? ` (${b.unit})` : "")), ...body7);
  return h4("div", "card chart bxp as-surface", hooks2, h4("div", "cht", null, b.title), readout2(b, b.boxes[at5]), g, table2(b));
}

// react/src/kinds/button.ts
var import_react7 = __toESM(require_react(), 1);
function button3({ b, hooks: hooks2 }) {
  const cx = (0, import_react7.useContext)(Cx);
  const cls = b.style ?? "";
  const acts3 = b.menu ?? [];
  const main = Boolean(b.action || b.tap);
  const off2 = b.id != null && cx.v.disabled.has(b.id);
  if (acts3.length && !main) {
    return menu2("menu", b.label, acts3, cls, {
      block: b.id,
      kbd: b.kbd,
      pressed: b.pressed,
      icon: b.icon,
      tail: svgIcon2("chevron-down", "b-ic-end"),
      hint: b.hint,
      attrs: { ...hooks2, "data-id": b.id ?? "" },
      disabled: off2
    });
  }
  const url2 = urlOf2(b.tap);
  const go3 = () => b.tap ? cx.tap(b.tap) : void cx.act({ action: b.action ?? "", block: b.id, values: b.values ?? {}, confirm: b.confirm, form: b.form });
  const opt = { kbd: b.kbd, pressed: b.pressed, icon: b.icon };
  if (!acts3.length) {
    const round4 = b.icon_only && svgIcon2(b.icon);
    const name = round4 ? { "aria-label": b.label, title: b.label } : {};
    return btn4(b.label, round4 ? `${cls} b-round`.trim() : cls, url2, sends3(b.tap, b.action), { ...hooks2, ...name, "data-id": b.id ?? "", onClick: url2 ? void 0 : go3 }, off2, void 0, b.hint, opt);
  }
  const primary = btn4(b.label, cls, url2, sends3(b.tap, b.action), { "data-id": b.id ?? "", onClick: url2 ? void 0 : go3 }, off2, void 0, b.hint, opt);
  const chev = svgIcon2("chevron-down") ?? h4("span", "", null, "\u25BE");
  const trigger = menu2("menu", "", acts3, `${cls} b-split__menu`.trim(), {
    block: b.id,
    said: `More ${b.label}`.trim(),
    expanded: true,
    kids: [chev],
    disabled: off2
  });
  return h4("div", "b-btng b-split", { ...hooks2, role: "group" }, primary, trigger);
}

// react/src/kinds/card.ts
var import_react8 = __toESM(require_react(), 1);
function card2({ b, hooks: hooks2 }) {
  const cx = (0, import_react8.useContext)(Cx);
  const [open2, setOpen] = (0, import_react8.useState)(false);
  const [turned, setTurned] = (0, import_react8.useState)(false);
  const sided = (0, import_react8.useRef)(null);
  const moved7 = (0, import_react8.useRef)(false);
  (0, import_react8.useLayoutEffect)(() => {
    if (moved7.current && sided.current) settle(sided.current, turned);
  }, [turned]);
  const tv = toneVar(b.tone);
  const cls = `card as-surface ${b.tone ?? ""}${tv ? " toned" : ""} k-${b.kind ?? ""}`;
  const attrs = styled({ ...hooks2, "data-id": b.id ?? "" }, tv ? { "--cd-t": tv } : void 0);
  const fold5 = b.fold ?? null;
  const main = fold5?.main ?? null;
  const shut5 = fold5 !== null && !open2;
  const send3 = main && (() => void cx.act({ action: main.action, block: main.block, values: { ...main.values, choice: main.value } }));
  const flip2 = (e) => e.target instanceof Element && e.target.closest("button") || setOpen((o) => !o);
  const mainBtn = main && shut5 ? btn4(main.label, "main", void 0, main.action, { onClick: send3 }) : null;
  const line7 = fold5 ? h4("div", "fold", { tabIndex: 0, role: "button", "aria-expanded": String(!shut5), onClick: flip2 }, h4("span", "fl", null, fold5.line), mainBtn) : null;
  if (shut5) return h4("div", cls, attrs, line7);
  const avatars3 = (b.avatars ?? []).filter(Boolean);
  const badges = b.badges ?? [];
  const dtv = toneVar(b.dot);
  const dot2 = b.dot ? h4("i", `b-card__dot ${b.dot}`, { "aria-hidden": "true", style: dtv ? { "--tc": dtv } : void 0 }) : null;
  const avs = avatars3.length ? h4("div", "b-card__avatars", null, ...avatars3.map((a2) => h4("span", "b-card__avatar", null, a2))) : null;
  const badge5 = b.badge ? [" ", badge2("b-card__badge", b.badge, cx)] : [];
  const meta2 = b.meta ? [" ", h4("span", "m", null, ticked3(b.meta, cx))] : [];
  const buttons2 = b.buttons ?? [];
  const headButtons = b.buttons_at === "header" && buttons2.length > 0;
  const joined = Boolean(b.buttons_joined) && buttons2.length >= 2;
  const bar6 = buttons2.length ? h4(
    "div",
    joined ? "bar b-card__actions b-btng" : "bar b-card__actions",
    joined ? { role: "group", "aria-label": b.title || "Actions" } : null,
    ...kids4(buttons2, !joined)
  ) : null;
  const head7 = b.title || b.badge || b.dot || avatars3.length || headButtons ? h4("div", "ch", null, dot2, h4("b", "b-card__title as-title-label", null, b.title ?? ""), ...badge5, ...meta2, avs, headButtons ? bar6 : null) : null;
  const pills2 = chips3("div", "b-card__badges", "b-card__badge", badges, cx);
  const s = !b.subtitle ? null : typeof b.subtitle === "string" ? { text: b.subtitle, tone: null } : b.subtitle;
  const stv = toneVar(s?.tone);
  const sub = s ? h4("p", `m b-card__subtitle ${s.tone ?? ""}`.trimEnd(), stv ? { style: { "--tc": stv } } : null, ticked3(s.text, cx)) : null;
  const headed = Boolean(b.title || b.badge || b.dot || avatars3.length || headButtons || badges.length || b.subtitle);
  const rule22 = b.divider && headed && b.blocks?.length ? h4("hr", "b-card__divider", null) : null;
  const back2 = [line7, head7, pills2, sub, rule22, ...kids4(b.blocks), headButtons ? null : bar6];
  if (!b.front || fold5) return h4("div", cls, attrs, ...back2);
  const lang = cx.locale.lang;
  const turn = (to2) => () => {
    moved7.current = true;
    setTurned(to2);
  };
  const edit2 = btn4(word(lang, "turnEdit"), "b-card__turn", void 0, void 0, { onClick: turn(true) });
  const done2 = h4("div", "bar b-card__turnbar", null, btn4(word(lang, "turnDone"), "b-card__turn primary", void 0, void 0, { onClick: turn(false) }));
  const front2 = h4("div", "b-card__face b-card__front as-surface", null, ...kids4([b.front]), edit2);
  const sides = cls.replace("as-surface", `b-card--turn${turned ? " turned" : ""}`);
  return h4("div", sides, { ...attrs, ref: sided }, front2, h4("div", "b-card__face b-card__back as-surface away", null, ...back2, done2));
}

// react/src/kinds/carousel.ts
var import_react9 = __toESM(require_react(), 1);
var step4 = (dir) => h4("button", "car-b", { type: "button", "data-dir": dir, "aria-label": dir === "prev" ? "Previous item" : "Next item" }, dir === "prev" ? "\u2039" : "\u203A");
function indicator(b) {
  const n = b.blocks.length;
  const ind = carouselIndicator(b);
  if (ind === "counter") return [h4("div", "car-ind ct", { key: "ct" }, `1 / ${n}`)];
  if (ind === "none") return [];
  return [h4("div", "car-ind", { key: "dots", "aria-hidden": "true" }, ...b.blocks.map((_, i) => h4("i", i ? "" : "on", { key: i }))), h4("span", "b-sr", { key: "live", "aria-live": "polite" }, slideSaid(0, n))];
}
function carousel2({ b, hooks: hooks2 }) {
  const cx = (0, import_react9.useContext)(Cx);
  const ref3 = (0, import_react9.useRef)(null);
  const n = b.blocks.length;
  const ind = carouselIndicator(b);
  (0, import_react9.useLayoutEffect)(() => ref3.current ? wireCarousel(ref3.current) : void 0, [n, ind]);
  const at5 = { ...hooks2, ref: ref3, role: "region", "aria-roledescription": "carousel", "data-width": b.item_width ?? "medium", ...b.peek ? { "data-peek": "" } : null };
  const head7 = b.label || n > 1 ? h4("div", "car-h", null, b.label ? h4("span", "car-l", null, b.label) : null, ...n > 1 ? [step4("prev"), step4("next")] : []) : null;
  if (!n) return h4("section", "car", at5, head7, emptyView(b.empty || "No items", cx, b.id));
  const items2 = kids4(b.blocks, false).map((k, i) => h4("div", "car-item", { key: i }, k));
  return h4("section", "car", at5, head7, h4("div", "car-track", { tabIndex: 0 }, ...items2), ...indicator(b));
}

// react/src/kinds/chart.ts
var import_react11 = __toESM(require_react(), 1);

// react/src/kinds/heat.ts
var import_react10 = __toESM(require_react(), 1);
var same4 = (a2, ri, ci) => a2?.[0] === ri && a2[1] === ci;
function readout3(b, at5, how) {
  const row8 = at5 && b.grid[at5[0]], col = at5 && b.columns[at5[1]];
  if (!at5 || !row8 || col === void 0) return [];
  const c = row8.cells[at5[1]] ?? NONE;
  const n = c.value == null ? null : num4(c.value), shown10 = n === null ? null : n + unit2(b);
  const label6 = c.label && c.label !== n && c.label !== shown10 ? h4("span", "", null, c.label) : null;
  return [how ? h4("span", "", null, how) : null, h4("span", "at", null, `${row8.name} \xB7 ${col}`), h4("b", "", null, shown10 ?? "\u2014"), label6];
}
function legend(b) {
  const [min, max] = range2(b), vs = values2(b), u = b.scale?.unit;
  const under3 = b.scale?.min != null && vs.some((v) => v < min), over5 = b.scale?.max != null && vs.some((v) => v > max);
  const marks5 = [0, 1, 2, 3, 4, 5].filter((i) => b.edges !== "ends" || i === 0 || i === 5);
  const edge3 = (i) => {
    if (i === 5 && over5) return "\u2265";
    return i === 0 && under3 ? "\u2264" : "";
  };
  const mark4 = (i) => h4("span", "", null, edge3(i) + num4(min + (max - min) * i / 5));
  const ramp = h4("div", "ramp", null, ...[1, 2, 3, 4, 5].map((s) => h4("i", `s${s}`, null)), h4("div", "rx", null, ...marks5.map(mark4)));
  const gaps = b.grid.some((r) => r.cells.length < b.columns.length || r.cells.some((c) => c.value == null));
  const nd = gaps ? h4("span", "nd", null, h4("i", "", null), th2(b) ? "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25" : "No data") : null;
  return h4("div", "hml", { "aria-label": `Scale ${num4(min)} to ${num4(max)}${u ? ` ${u}` : ""}` }, u ? h4("span", "u", null, u) : null, ramp, nd);
}
function heat2({ b, hooks: hooks2 }) {
  const cx = (0, import_react10.useContext)(Cx);
  const fresh2 = () => ({ b, sel: picked2(b), tab: picked2(b) ?? [0, 0], over: null });
  const [mine, setMine] = (0, import_react10.useState)(fresh2);
  const st = mine.b === b ? mine : fresh2();
  const set = (o2) => setMine((m) => ({ ...m.b === b ? m : fresh2(), ...o2 }));
  const buttons2 = (0, import_react10.useRef)(/* @__PURE__ */ new Map());
  const tone4 = b.tone && TONES3.includes(b.tone) ? ` hk-${b.tone}` : "";
  const tv = toneVar(b.tone, "var(--c)");
  const root = styled(hooks2, tv ? { "--k": tv } : void 0);
  const at5 = st.over ?? st.sel;
  const o = h4("div", "hmo", { "aria-live": "polite" }, ...at5 ? readout3(b, at5, "") : readout3(b, peak(b), peakWord(b)));
  const title3 = h4("div", "hmt", null, b.title);
  if (!b.grid.some((r2) => r2.cells.some((c) => c.value != null || c.label != null))) return h4("div", `card heat as-surface${tone4}`, root, title3, o, h4("div", "hme", null, b.empty ?? "No data yet"));
  const r = range2(b), action = sends3(b.tap);
  const cell5 = (row8, ri, col, ci) => {
    const c = row8.cells[ci] ?? NONE;
    const on = same4(st.sel, ri, ci);
    const lb = h4("span", "lb", { "aria-hidden": "true" }, c.label ?? (c.value == null ? "\u2013" : ""));
    const attrs = (action2) => ({
      type: "button",
      ref: (e) => void (e ? buttons2.current.set(`${ri},${ci}`, e) : buttons2.current.delete(`${ri},${ci}`)),
      "aria-label": said4(b, row8.name, col, c),
      "data-action": action2,
      tabIndex: same4(st.tab, ri, ci) ? 0 : -1,
      "aria-pressed": on ? "true" : void 0,
      onMouseEnter: () => set({ over: [ri, ci] }),
      onMouseLeave: () => set({ over: null }),
      onFocus: () => set({ over: [ri, ci] }),
      onBlur: () => set({ over: null }),
      onClick: () => {
        set({ sel: [ri, ci] });
        void cx.act({ action: action2, block: b.id, values: { ...b.tap?.values, row: row8.name, column: col } });
      }
    });
    const inner = action === void 0 ? h4("span", "v", null, lb, h4("span", "b-sr", null, said4(b, row8.name, col, c))) : h4("button", "", attrs(action), lb);
    return h4("td", `${c.value == null ? "e" : `s${step2(c.value, r)}`}${on ? " sel" : ""}`, { key: col, title: said4(b, row8.name, col, c) }, inner);
  };
  const keys5 = (e) => {
    const [dr, dc] = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key] ?? [];
    const at6 = [...buttons2.current].find(([, x]) => x === e.target)?.[0].split(",").map(Number);
    const to2 = at6 && dr !== void 0 && dc !== void 0 ? [(at6[0] ?? 0) + dr, (at6[1] ?? 0) + dc] : null;
    const next = to2 && buttons2.current.get(`${to2[0]},${to2[1]}`);
    if (!to2 || !next) return;
    set({ tab: to2 });
    next.focus();
    e.preventDefault();
  };
  const head7 = h4("tr", "", null, h4("td", "", null), ...b.columns.map((c) => h4("th", "", { key: c, scope: "col" }, c)));
  const body7 = b.grid.map((row8, ri) => h4("tr", "", { key: row8.name }, h4("th", "", { scope: "row" }, row8.name), ...b.columns.map((col, ci) => cell5(row8, ri, col, ci))));
  const table6 = h4("table", "", null, h4("thead", "", null, head7), h4("tbody", "", null, ...body7));
  return h4("div", `card heat as-surface${tone4}`, { ...root, onKeyDown: keys5 }, title3, o, h4("div", "hmw", null, table6), legend(b));
}

// react/src/kinds/plot.ts
var num8 = (x) => String(Math.floor(x * 100 + 0.5) / 100 + 0);
var pc = (f) => `${num8(f * 100)}%`;
var across = (cls, y) => h4("line", cls, { x1: "0", x2: "10000", y1: y, y2: y });
function grid4(d3, f) {
  const ys = d3.yTicks.map((t) => across(Math.abs(t.at - d3.y[0]) < 1e-9 ? "base" : "grid", px(f.yf(t.at))));
  const xs = d3.xTicks.map((t) => f.xf(t.at)).filter((at5) => at5 > 1e-3 && at5 < 0.999).map((at5) => h4("line", "grid", { x1: px(at5), x2: px(at5), y1: "0", y2: "10000" }));
  return [...ys, ...xs];
}
function marks2(p, f) {
  const t = p.target;
  const [top3, bottom] = t ? [f.yf(t.max), f.yf(t.min)] : [0, 0];
  const band = t ? [h4("rect", "plb", { x: "0", width: "10000", y: px(top3), height: px(Math.max(0, bottom - top3)) }), across("plbe", px(top3)), across("plbe", px(bottom))] : [];
  return [...band, p.peak ? across("peak", px(f.yf(p.peak.y))) : null];
}
var dots = (p, f) => p.series.flatMap((s, i) => {
  const [x, y] = [s.x[s.x.length - 1], s.y[s.y.length - 1]];
  if (x === void 0 || y === void 0 || f.xf(x) < 0 || f.xf(x) > 1.0001) return [];
  return [h4("i", "pld", { style: { left: pc(f.xf(x)), top: pc(f.yf(y)), ...colour5(s.tone, i) } })];
});
function plot3({ b, hooks: hooks2 }) {
  const d3 = drawn4(b);
  const f = frame(d3);
  const key4 = (s, i) => h4("span", "", null, h4("i", "plk", { style: colour5(s.tone, i) }), s.name, d3.last[i] ? h4("b", "", null, d3.last[i]) : null);
  const band = d3.band !== null ? h4("span", "", null, h4("i", "plk band", null), "Target", h4("b", "", null, d3.band)) : null;
  const peak2 = b.peak ? h4("span", "", null, h4("i", "plk peak", null), h4("b", "", null, b.peak.label)) : null;
  const ys = d3.yTicks.map((t) => h4("span", "", { style: { top: pc(f.yf(t.at)) } }, t.text));
  const xs = d3.xTicks.map((t) => {
    const at5 = f.xf(t.at);
    return h4("span", [edgeOf(at5), t.odd ? "odd" : ""].filter(Boolean).join(" "), { style: { left: pc(at5) } }, t.text);
  });
  const paths = b.series.map((s, i) => h4("path", "s", { d: path(b, d3, f, i), style: colour5(s.tone, i) }));
  const svg2 = h4("svg", "", { viewBox: "0 0 10000 10000", preserveAspectRatio: "none", "aria-hidden": "true" }, h4("g", "plgr", null, ...grid4(d3, f)), ...marks2(b, f), ...paths);
  const none2 = empty(b) ? h4("div", "ple", null, h4("span", "", null, b.empty ?? "No data yet")) : null;
  const xl = axisLabel(b.x);
  const g = h4(
    "div",
    "plg",
    null,
    h4("div", "plu", null, h4("span", "", null, axisLabel(b.y))),
    h4("div", "ply", null, ...ys),
    h4("div", "plp", null, svg2, ...dots(b, f), none2),
    h4("div", "plx", null, ...xs),
    xl ? h4("div", "plu x", null, h4("span", "", null, xl)) : null
  );
  return h4("div", "card plot as-surface", hooks2, h4("div", "plt", null, b.title), h4("div", "pll", null, ...b.series.map(key4), band, peak2), g);
}

// react/src/kinds/chart.ts
var num9 = (x) => String(Math.round(x * 100) / 100 + 0);
var pc2 = (x) => `${num9(x)}%`;
var colour5 = (tone4, i) => ({ "--k": tint(tone4, i) });
var top = (v, lo, hi) => (1 - (v - lo) / (hi - lo)) * 100;
var pct = (share2) => `${Math.round(share2).toFixed(0)}%`;
var isMove = (v) => typeof v === "object" && v !== null && "y" in v && typeof v.y === "number";
var withY = (c, si, i, y) => ({ ...c, series: c.series.map((o, k) => k === si ? { ...o, values: o.values.map((v, j) => j === i ? y : v) } : o) });
function svg(c, lo, hi) {
  const n = c.x.length, w2 = num9(n * 10);
  const { grid: grid5, base: base2 } = guides(lo, hi);
  const line7 = (cls, at5) => h4("line", cls, { x1: "0", x2: w2, y1: num9(at5), y2: num9(at5) });
  const bars2 = rects(c, lo, hi).map((r) => h4("rect", "s", { x: num9(r.x), width: num9(r.width), y: num9(r.y), height: num9(r.height), style: colour5(r.tone, r.si) }));
  const paths = c.series.flatMap((s, si) => isLine(c, s) ? [h4("path", `s${s.dash === true ? " dash" : ""}`, { d: trace(c, s, lo, hi), style: colour5(s.tone, si) })] : []);
  return h4("svg", "", { viewBox: `0 0 ${w2} ${num9(H)}`, preserveAspectRatio: "none", "aria-hidden": "true" }, ...grid5.map((y) => line7("grid", y)), ...bars2, line7("base", base2), ...paths);
}
var key2 = (c, s, si) => h4("i", `chk${isLine(c, s) ? " chkl" : ""}${s.dash === true ? " chkd" : ""}`, { style: colour5(s.tone, si) });
function legend2(c, i, drag) {
  const x = i === null ? void 0 : c.x[i];
  const item6 = (s, si) => {
    const own4 = drag?.si === si ? drag : null;
    const b = i !== null ? h4("b", "", null, own4 ? own4.b : value2(at3(s, i), c)) : null;
    return h4("span", "", null, key2(c, s, si), s.name, b, own4?.em ? h4("em", "chq-d", null, own4.em) : null);
  };
  return h4("div", "chl", null, x !== void 0 ? h4("span", "chx", null, label(c, x, true)) : null, ...c.series.map(item6));
}
function float(c, i) {
  const x = c.x[i], n = c.x.length, before2 = i < n / 2;
  if (x === void 0 || c.series.length < 2) return null;
  const rows5 = c.series.map((s, si) => h4("span", "", null, key2(c, s, si), s.name, h4("b", "", null, value2(at3(s, i), c))));
  return h4("div", "chtip", { "aria-hidden": "true", style: before2 ? { left: pc2((i + 1) / n * 100) } : { right: pc2((n - i) / n * 100) } }, h4("b", "", null, label(c, x, true)), ...rows5);
}
function table3(c, head7, rows5) {
  const tr = (r, t) => h4("tr", "", null, ...r.map((x) => h4(t, "", null, x)));
  return h4("details", "", null, h4("summary", "", null, th(c) ? "\u0E15\u0E32\u0E23\u0E32\u0E07" : "Table"), h4("div", "tw", null, h4("table", "", null, h4("tbody", "", null, tr(head7, "th"), ...rows5.map((r) => tr(r, "td"))))));
}
function donut({ c, over: over5, hover, tap }) {
  const parts2 = slices(c);
  const total3 = parts2.reduce((a2, p) => a2 + p.v, 0);
  const share2 = (v) => total3 > 0 ? v / total3 * 100 : 0;
  const sel = parts2.find((p) => p.name === c.selected);
  let off2 = 0;
  const arcs = parts2.map((p, i) => {
    const len = share2(p.v);
    const arc = h4("circle", [sel === p ? "sel" : "", sel !== p && over5 === i ? "on" : ""].join(""), { onMouseEnter: () => hover(i), onMouseLeave: () => hover(null), cx: "50", cy: "50", r: "40", pathLength: "100", strokeDasharray: `${num9(Math.max(0, len - 0.8))} ${num9(100 - len + 0.8)}`, strokeDashoffset: num9(-off2), style: colour5(p.tone, i) });
    off2 += len;
    return arc;
  });
  const sum = th(c) ? "\u0E23\u0E27\u0E21" : "Total";
  const shown10 = (over5 === null ? void 0 : parts2[over5]) ?? sel;
  const mid = h4("div", "mid", null, h4("b", "", null, value2(shown10 ? shown10.v : total3, c)), h4("span", "", null, shown10 ? shown10.name : sum));
  const ring = h4("div", "ring", null, h4("svg", "", { viewBox: "0 0 100 100", "aria-hidden": "true" }, ...arcs), mid);
  const row8 = (p, i) => tap(sel === p ? "chr sel" : "chr", { "aria-label": `${p.name}: ${value2(p.v, c)}, ${pct(share2(p.v))}` }, p.name, i, h4("i", "chk", { style: colour5(p.tone, i) }), h4("span", "nm", null, p.name), h4("b", "", null, value2(p.v, c)), h4("i", "pc", null, pct(share2(p.v))));
  const rows5 = parts2.map((p) => [p.name, value2(p.v, c), pct(share2(p.v))]);
  return [h4("div", "chn", null, ring, h4("div", "rows", null, ...parts2.map(row8))), table3(c, ["", c.series[0]?.name ?? "", "%"], rows5)];
}
function bars({ c, over: over5, drag, tap, point: point2 }) {
  const n = c.x.length, empty4 = isEmpty(c), picked4 = pickOf(c);
  const [lo, hi] = axis2(c);
  const s = drag ? c.series[drag.si] : void 0;
  const start2 = drag && s ? at3(s, drag.i) : void 0;
  const moving = drag && s && start2 !== void 0 && drag.m.y !== start2 ? { ...drag, s, start: start2 } : null;
  const shownC = drag ? withY(c, drag.si, drag.i, drag.m.y) : c;
  const delta = moving ? `${moving.m.y - moving.start > 0 ? "+" : "\u2212"}${shown2(c, moving.s, Math.abs(moving.m.y - moving.start))} from ${shown2(c, moving.s, moving.start)}` : null;
  const lg = legend2(shownC, drag ? drag.i : readout(c, over5), moving ? { si: moving.si, b: shown2(c, moving.s, moving.m.y), em: delta } : null);
  const ys = yTicks(lo, hi).map(([t, v]) => h4("span", "", { style: { top: pc2(100 - t * 100) } }, empty4 ? "" : value2(v, c)));
  const tip = moving ? h4("span", "chq-t", { style: { top: pc2(top(moving.m.y, lo, hi)) } }, shown2(c, moving.s, moving.m.y)) : null;
  const band = (i) => ({ left: pc2(i / n * 100), width: pc2(100 / n) });
  const dots3 = c.series.flatMap((s2, si) => {
    const v = picked4 === null || !isLine(c, s2) ? void 0 : at3(s2, picked4);
    if (picked4 === null || v === void 0) return [];
    return [h4("i", "chd", { style: { left: pc2((picked4 + 0.5) / n * 100), top: pc2((H - (v - lo) / (hi - lo) * H) / H * 100), ...colour5(s2.tone, si) } })];
  });
  const cols2 = empty4 ? [h4("div", "che", null, c.empty ?? "No data yet")] : c.x.map((x, i) => {
    const name = `${label(c, x, true)}: ${c.series.map((s2) => `${s2.name} ${value2(at3(s2, i), c)}`).join(", ")}`;
    return tap("chc", { style: band(i), "aria-label": name, "aria-pressed": picked4 === i ? "true" : void 0 }, x, i);
  });
  const points3 = c.series.flatMap(
    (s2, si) => s2.values.flatMap((v, i) => {
      const x = c.x[i];
      if (x === void 0 || !chart.word(c, { series: s2.name, at: x })) return [];
      const y = drag?.si === si && drag.i === i ? drag.m.y : v;
      const guide = moving?.si === si && moving.i === i ? h4("i", "chq-g", { style: { left: pc2((i + 0.5) / n * 100), top: pc2(top(moving.start, lo, hi)) } }) : null;
      const name = `${s2.name}, ${label(c, x, true)}: ${shown2(c, s2, v)}`;
      const q = h4("span", "chq", { role: "button", "data-si": si, "data-i": i, "aria-roledescription": "editable point", "aria-label": name, tabIndex: -1, style: { ...band(i), top: pc2(top(y, lo, hi)), ...colour5(s2.tone, si) }, ...point2(si, i) });
      return [h4("span", "chqw", { key: `${si}:${i}:${v}` }, guide, q)];
    })
  );
  const wide2 = Math.max(1, Math.ceil(n / 12)), phone2 = Math.max(1, Math.ceil(n / 6));
  const xs = c.x.map((x, i) => h4("span", [i % wide2 === 0 ? "w" : "", i % phone2 === 0 ? "p" : "", picked4 === i ? "sel" : ""].filter(Boolean).join(" "), { style: { left: pc2((i + 0.5) / n * 100) } }, label(c, x, false)));
  const plot4 = h4("div", "chp", null, picked4 !== null ? h4("i", "chb", { style: band(picked4) }) : null, svg(shownC, lo, hi), ...dots3, ...cols2, ...points3, over5 !== null && !drag ? float(c, over5) : null);
  const rows5 = c.x.map((x, i) => [label(c, x, true), ...c.series.map((s2) => value2(at3(s2, i), c))]);
  return [lg, h4("div", "chg", null, h4("div", "chy", null, ...ys, tip), plot4, h4("div", "chx2", null, ...xs)), table3(c, ["", ...c.series.map((s2) => s2.name)], rows5)];
}
function named6({ b, hooks: hooks2 }) {
  const cx = (0, import_react11.useContext)(Cx);
  const [mine, setMine] = (0, import_react11.useState)({ b, selected: b.selected ?? null, over: null, drag: null });
  const st = mine.b === b ? mine : { b, selected: b.selected ?? null, over: null, drag: null };
  const set = (o) => setMine((m) => ({ ...m.b === b ? m : { b, selected: b.selected ?? null, over: null, drag: null }, ...o }));
  const root = (0, import_react11.useRef)(null);
  const keep3 = (0, import_react11.useRef)(/* @__PURE__ */ new Map());
  const wired2 = (0, import_react11.useRef)(/* @__PURE__ */ new WeakSet());
  const dragged = (0, import_react11.useRef)(false);
  const c = { ...b, selected: st.selected };
  const driven = { act: (a2) => cx.act(a2), held: keep3.current };
  const item6 = (s, x) => `${s.name}
${x}`;
  const kept5 = c.series.flatMap((s, si) => c.x.flatMap((x, i) => {
    const out2 = held2(driven, { block: b, rules: chart, grab: { series: s.name, at: x }, item: item6(s, x) });
    return isMove(out2) ? [{ si, i, m: out2 }] : [];
  }))[0];
  const drag = st.drag ?? kept5 ?? null;
  const tap = (cls, attrs, x, i, ...kids5) => {
    const go3 = () => {
      const selected = toggled(c, x);
      set({ selected });
      const a2 = sends3(b.tap);
      if (a2 && selected !== null) void cx.act({ action: a2, block: b.id, values: { ...b.tap?.values, x } });
    };
    const on = () => set({ over: i }), off2 = () => set({ over: null });
    return h4("button", cls, { ...attrs, type: "button", "data-action": sends3(b.tap), onClick: go3, onMouseEnter: on, onMouseLeave: off2, onFocus: on, onBlur: off2 }, ...kids5);
  };
  const point2 = (si, i) => {
    const s = c.series[si], x = c.x[i], move = b.move;
    if (!s || x === void 0 || !move) return {};
    const grab = { series: s.name, at: x };
    const [lo, hi] = axis2(c);
    const first4 = c.series[si]?.values.findIndex((_, j) => c.x[j] !== void 0 && chart.word(c, { series: s.name, at: c.x[j] ?? "" })) === i;
    const px5 = () => (root.current?.querySelector(".chp")?.offsetHeight ?? H) * stepOf(c, s) / (hi - lo);
    const show3 = (m) => {
      dragged.current ||= m !== null;
      set({ drag: m ? { si, i, m } : null });
    };
    const ref3 = (e) => {
      if (!e || wired2.current.has(e)) return;
      wired2.current.add(e);
      gestured(e, driven, { block: b, gesture: move, rules: chart, grab, item: item6(s, x), reach: (_, dy) => ({ steps: Math.round(-dy / px5()) }), show: show3 });
    };
    const click = () => {
      if (!dragged.current) root.current?.querySelectorAll(".chc")[i]?.click();
    };
    return { ref: ref3, tabIndex: first4 ? 0 : -1, onPointerDown: () => dragged.current = false, onClick: click };
  };
  const d3 = { c, over: st.over, hover: (over5) => set({ over: over5 }), drag, tap, point: point2 };
  const body7 = c.chart === "donut" ? donut(d3) : bars(d3);
  return h4("div", "card chart as-surface", { ...hooks2, ref: root, onPointerDownCapture: rove, onKeyDown: roam2 }, h4("div", "cht", null, c.title), ...body7);
}
var chq = (t) => t instanceof HTMLElement && t.classList.contains("chq") ? t : null;
var centre = (q) => {
  const r = q.getBoundingClientRect();
  return r.top + r.height / 2;
};
function rove(e) {
  const q = chq(e.target);
  const near2 = Array.from(e.currentTarget.querySelectorAll(`.chq[data-i="${q?.dataset["i"] ?? ""}"]`)).sort((a2, b) => Math.abs(centre(a2) - e.clientY) - Math.abs(centre(b) - e.clientY))[0];
  if (!q || !near2 || near2 === q || !e.isTrusted) return;
  e.stopPropagation();
  near2.dispatchEvent(new PointerEvent("pointerdown", e.nativeEvent));
}
var steps2 = /* @__PURE__ */ new Map([
  ["ArrowLeft", -1],
  ["ArrowRight", 1]
]);
function roam2(e) {
  const by = steps2.get(e.key);
  const q = chq(e.target);
  if (!q || by === void 0 || e.defaultPrevented) return;
  const all = Array.from(e.currentTarget.querySelectorAll(`.chq[data-si="${q.dataset["si"] ?? ""}"]`));
  const next = all[all.indexOf(q) + by];
  if (!next) return;
  all.forEach((x) => x.tabIndex = x === next ? 0 : -1);
  next.focus();
  e.preventDefault();
}
function chart4({ b, hooks: hooks2 }) {
  if (b.chart === "plot") return (0, import_react11.createElement)(plot3, { b, hooks: hooks2 });
  if (b.chart === "box") return (0, import_react11.createElement)(boxplot2, { b, hooks: hooks2 });
  return b.chart === "heat" ? (0, import_react11.createElement)(heat2, { b, hooks: hooks2 }) : (0, import_react11.createElement)(named6, { b, hooks: hooks2 });
}

// react/src/kinds/chips.ts
var import_react12 = __toESM(require_react(), 1);

// react/src/settled.ts
function settled2(s, kids5) {
  if (!s) return kids5;
  const tv = toneVar(s.tone);
  const line7 = [h4("i", "stm", { key: "m", "aria-hidden": "true", "data-tone": s.tone ?? void 0, style: tv ? { "--tc": tv } : void 0 }, settledGlyph(s.tone)), h4("span", "stt", { key: "t" }, s.text)];
  if (s.reopen == null) return [h4("div", "stl", { key: "stl" }, ...line7)];
  return [h4("details", "stx", { key: "stx" }, h4("summary", "stl", null, ...line7, h4("span", "sto", { key: "o" }, s.reopen)), h4("div", "stb", null, ...kids5))];
}

// react/src/kinds/chips.ts
function chips4({ b, hooks: hooks2 }) {
  const cx = (0, import_react12.useContext)(Cx);
  const ref3 = (0, import_react12.useRef)(null);
  (0, import_react12.useEffect)(() => b.across && ref3.current ? scrollFade(ref3.current, "x") : void 0, [b.across]);
  const [mine, setMine] = (0, import_react12.useState)(null);
  const sel = mine ?? (b.selected == null ? [] : Array.isArray(b.selected) ? b.selected : [b.selected]);
  const pick3 = (o) => {
    const v = o.value;
    const next = v === "all" ? [v] : sel.includes(v) ? sel.filter((x) => x !== v) : [...sel.filter((x) => x !== "all"), v];
    if (b.action) void cx.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [b.name ?? "choice"]: b.multi ? next : v } });
    else setMine(b.multi ? sel.includes(v) ? sel.filter((x) => x !== v) : [...sel, v] : [v]);
  };
  const chip3 = (o) => {
    const mark4 = o.image && imageUrl(o.image) ? h4("img", "chip-icon", { src: o.image, alt: "" }) : iconMark2(o.icon, "chip-icon");
    if (o.muted) return muted(o.label, o.value, o.muted, mark4, cx);
    const tv = toneVar(o.tone, "var(--l)");
    const cls = [sel.includes(o.value) ? "on as-tint" : "", o.tone ?? "", tv ? "toned" : ""].join(" ").trim();
    const own4 = { key: o.value, "aria-pressed": String(sel.includes(o.value)), style: tv ? { "--t": tv } : void 0, onClick: () => pick3(o) };
    const x = mark4 ? h4("button", cls, { ...own4, type: "button", "data-action": b.action ?? void 0 }, mark4, h4("span", "as-chip-label", null, o.label)) : btn4(o.label, cls, void 0, b.action, own4, false, "as-chip-label");
    return o.acts?.length ? h4("span", "tab", { key: o.value }, x, ...o.acts.map((a2, i) => act3(a2, i, b, cx))) : x;
  };
  return h4("div", b.across ? "chips across" : "chips", { ...hooks2, ref: ref3 }, ...settled2(b.settled, b.options.map(chip3)));
}
function muted(label6, key4, m, mark4, cx) {
  const tap = m.tap;
  const url2 = urlOf2(tap);
  const own4 = { key: key4, "aria-label": word(cx.locale.lang, "unavailable", { label: label6 }), "data-action": sends3(tap) || void 0 };
  const face8 = [mark4, h4("span", "as-chip-label", null, label6)];
  if (url2) return h4("a", "btn muted", { ...own4, ...out(url2) }, ...face8);
  return h4("button", "muted", { ...own4, type: "button", onClick: tap ? () => cx.tap(tap) : void 0 }, ...face8);
}
var glyph2 = /^[\w-]+$/;
function act3(a2, i, b, cx) {
  const url2 = urlOf2(a2.tap);
  const go3 = () => a2.tap ? (haptic(a2.haptic), cx.tap(a2.tap)) : void cx.act({ action: a2.action ?? "", block: b.id, values: a2.values ?? {}, confirm: a2.confirm, haptic: a2.haptic, form: a2.form });
  const k = actionOf(a2);
  const face8 = svgIcon2(a2.icon) ?? h4("span", "", null, a2.icon && !glyph2.test(a2.icon) ? a2.icon : a2.label);
  const own4 = { key: i, "aria-label": a2.label, title: a2.label, "data-action": sends3(a2.tap, a2.action), "data-act": k || void 0 };
  if (url2) return h4("a", "btn ia", { ...own4, ...out(url2) }, face8);
  return h4("button", "ia", { ...own4, type: "button", disabled: k !== void 0 && cx.v.acts.has(k) || void 0, onClick: go3 }, face8);
}
function followUp2({ b, hooks: hooks2 }) {
  const cx = (0, import_react12.useContext)(Cx);
  const ref3 = (0, import_react12.useRef)(null);
  (0, import_react12.useEffect)(() => b.across && ref3.current ? scrollFade(ref3.current, "x") : void 0, [b.across]);
  const fills = b.mode === "fill";
  const pill4 = (o) => {
    const tv = toneVar(o.tone);
    const go3 = (e) => {
      if (fills && fill3(e.currentTarget, o.value)) return;
      if (b.action) void cx.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [b.name ?? "choice"]: o.value } });
    };
    const own4 = { key: o.value, type: "button", "data-action": !fills && b.action || void 0, style: tv ? { "--t": tv } : void 0, onClick: go3 };
    return h4("button", o.tone ? `${o.tone} toned` : "", own4, iconMark2(o.icon, "fup-i"), h4("span", "as-chip-label", null, o.label));
  };
  const keys5 = (e) => roam(e, e.currentTarget);
  return h4("div", b.across ? "fup across" : "fup", { ...hooks2, ref: ref3, onKeyDown: keys5 }, ...b.options.map(pill4));
}

// react/src/kinds/choice.ts
var import_react13 = __toESM(require_react(), 1);
function choice2({ b, hooks: hooks2 }) {
  const cx = (0, import_react13.useContext)(Cx);
  const [v, setV] = (0, import_react13.useState)("");
  const opts = [...b.options].sort((x, y) => Number(y.value === b.recommended) - Number(x.value === b.recommended));
  const shape3 = choiceForm(b);
  if (shape3 === "follow_up") return followUp2({ b, hooks: hooks2 });
  if (shape3 === "chips") return chips4({ b, hooks: hooks2 });
  const tiled = shape3 === "tiles";
  const picked4 = Array.isArray(b.selected) ? b.selected[0] : b.selected;
  const picks = shape3 === "cards" ? [cards2(b, cx)] : opts.map((o) => {
    const url2 = urlOf2(o.tap);
    const go3 = () => o.tap ? cx.tap(o.tap) : b.action && void cx.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [b.name ?? "choice"]: o.value }, confirm: o.confirm });
    const on = o.value === picked4;
    const label6 = h4("span", on ? "as-picked-label" : "as-button-label", null, `${o.label}${o.value === b.recommended ? " \xB7 recommended" : ""}`);
    const pressed5 = b.selected == null ? void 0 : String(on);
    const cls = on ? "pick on as-tint" : "pick";
    const face8 = tiled ? pic(o.src) : null;
    if (url2) return h4("a", `btn ${cls}`, { key: o.value, "aria-pressed": pressed5, ...out(url2) }, face8, label6);
    return h4("button", cls, { key: o.value, type: "button", name: "choice", "data-action": sends3(o.tap, b.action) || void 0, "aria-pressed": pressed5, onClick: go3 }, face8, label6);
  });
  const other = b.other;
  const submit = (e) => {
    e.preventDefault();
    if (other && b.action && v.trim()) void cx.act({ action: b.action, block: b.id, values: { ...b.values, choice: other.for ?? "", other: v } }).then((ok) => ok && setV(""));
  };
  const draft2 = `draft:${cx.screen}:${String(b.id)}:other`;
  const input5 = h4("input", "", { name: "other", value: v, placeholder: other?.placeholder ?? "other\u2026", autoComplete: "off", "data-draft": draft2, onChange: (e) => setV(e.target.value) });
  const form3 = other ? h4("form", "other", { onSubmit: submit }, input5, btn4("send", "", void 0, b.action, { type: "submit" })) : null;
  const d3 = b.default;
  return h4("div", tiled ? "choice as-surface tiles" : "choice as-surface", hooks2, ...settled2(b.settled, [...picks, d3 ? h4("p", "m", null, ticked3({ until: d3.until, label: d3.label }, cx)) : null, form3]));
}
var pic = (src) => src && linkable(src) ? h4("img", "pic", { src, alt: "", "aria-hidden": "true", loading: "lazy" }) : h4("span", "pic", { "aria-hidden": "true" });
function cards2(b, cx) {
  const key4 = b.name ?? "choice";
  const sel = [b.selected ?? []].flat();
  const card3 = (o) => {
    const on = sel.includes(o.value);
    const tv = toneVar(o.tone);
    const go3 = () => {
      if (o.tap) return cx.tap(o.tap);
      const next = on ? sel.filter((v) => v !== o.value) : [...sel, o.value];
      if (b.action) void cx.act({ action: b.action, block: b.id, values: { ...b.values, ...o.values, [key4]: b.multi ? next : o.value }, confirm: o.confirm });
    };
    const cls = ["pick oc-card", on ? "on" : "", o.tone ?? "", o.tone ? "toned" : ""].filter(Boolean).join(" ");
    const pressed5 = b.selected != null || b.multi ? String(on) : void 0;
    const kids5 = [
      iconMark2(o.icon, "oc-i"),
      h4("span", on ? "as-picked-label" : "oc-l", null, o.label),
      o.value === b.recommended ? tag2("oc-rec", { text: "Recommended" }, cx, { key: "rec" }) : null,
      o.badge ? tag2("oc-b", o.badge, cx, { key: "badge" }) : null,
      o.subtitle ? h4("small", "oc-s", null, o.subtitle) : null
    ];
    const own4 = { key: o.value, "aria-pressed": pressed5, style: tv ? { "--t": tv } : void 0 };
    const url2 = urlOf2(o.tap);
    if (url2) return h4("a", `btn ${cls}`, { ...own4, ...out(url2) }, ...kids5);
    return h4("button", cls, { ...own4, type: "button", "data-action": sends3(o.tap, b.action) || void 0, onClick: go3 }, ...kids5);
  };
  const keys5 = (e) => roam(e, e.currentTarget);
  return h4("div", "oc", { onKeyDown: keys5 }, ...b.options.map(card3));
}

// react/src/kinds/command.ts
var import_react14 = __toESM(require_react(), 1);
var label3 = (f) => h4("span", "cmdn", null, ...hitRuns(f.item.label, f.hits).map((r, i) => r.hit ? h4("b", "", { key: i }, r.text) : r.text));
function useShortcuts(root, b, run5) {
  const live3 = (0, import_react14.useRef)({ b, run: run5 });
  live3.current = { b, run: run5 };
  (0, import_react14.useEffect)(() => {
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
function option2(f, id, on, run5, cx) {
  const c = f.item;
  const keys5 = c.shortcut ?? [];
  const href2 = commandOn(c) ? urlOf2(c.tap) : void 0;
  return h4(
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
      "aria-keyshortcuts": keys5.length ? kbdAriaShortcuts(keys5) : void 0,
      "data-action": c.tap ? sends3(c.tap) : void 0,
      onMouseDown: (e) => e.preventDefault(),
      onClick: (e) => (e.preventDefault(), run5(c))
    },
    c.icon?.trim() ? iconTileView(c.icon, null, false, " cmdt") : null,
    h4("span", "cmdb", null, label3(f), c.subtitle ? h4("span", "cmds", null, c.subtitle) : null),
    c.badge ? tag2("cmdbd", c.badge, cx) : null,
    keys5.length ? h4("span", "cmdk", null, kbds2(keys5, true)) : null
  );
}
function groupsView(seen3, ids2, at5, run5, cx) {
  let n = -1;
  return seen3.map((g, k) => {
    const head7 = `${ids2}-g${k}`;
    const items2 = g.items.map((f) => {
      n += 1;
      return option2(f, `${ids2}-${n}`, n === at5, run5, cx);
    });
    return h4("div", "cmdg", { key: k, role: "group", "aria-labelledby": g.heading ? head7 : void 0 }, g.heading ? h4("div", "cmdh", { id: head7, role: "presentation" }, g.heading) : null, ...items2);
  });
}
function fieldView(name, ids2, q, at5, type, keyed3) {
  return h4("input", "cmdq", {
    type: "text",
    value: q,
    placeholder: name,
    autoComplete: "off",
    spellCheck: false,
    role: "combobox",
    "aria-expanded": "true",
    "aria-controls": `${ids2}-l`,
    "aria-autocomplete": "list",
    "aria-label": name,
    "aria-activedescendant": at5 >= 0 ? `${ids2}-${at5}` : void 0,
    onChange: (e) => type(e.target.value),
    onKeyDown: keyed3
  });
}
function command2({ b, hooks: hooks2 }) {
  const cx = (0, import_react14.useContext)(Cx);
  const ids2 = (0, import_react14.useId)().replace(/:/g, "");
  const root = (0, import_react14.useRef)(null);
  const [q, setQ] = (0, import_react14.useState)("");
  const seen3 = (0, import_react14.useMemo)(() => commandSeen(b.groups, q), [b.groups, q]);
  const order2 = seen3.flatMap((g) => g.items.map((f) => f.item));
  const [at5, setAt] = (0, import_react14.useState)(() => commandFirst(order2));
  const query = b.query;
  const ask = (0, import_react14.useMemo)(() => query ? typing((v) => cx.act({ action: query, block: b.id ?? void 0, values: { q: v } }), () => {
  }, 120) : void 0, [query, b.id, cx]);
  const run5 = (c) => {
    if (!commandOn(c) || !c.tap) return;
    const d3 = root.current?.closest("dialog");
    cx.tap(c.tap);
    if (d3?.open) d3.dispatchEvent(new Event("cancel", { cancelable: true }));
  };
  useShortcuts(root, b, run5);
  (0, import_react14.useEffect)(() => setAt(commandFirst(order2)), [seen3]);
  (0, import_react14.useEffect)(() => {
    if (at5 >= 0) document.getElementById(`${ids2}-${at5}`)?.scrollIntoView?.({ block: "nearest" });
  }, [at5, ids2]);
  const type = (v) => {
    setQ(v);
    ask?.key(v);
  };
  const keyed3 = (e) => {
    const to2 = commandStep(order2, at5, e.key);
    if (to2 !== null) {
      e.preventDefault();
      setAt(to2);
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      const c = order2[at5];
      if (c) run5(c);
    } else if (e.key === "Escape" && !root.current?.closest("dialog") && q) {
      e.preventDefault();
      type("");
    }
  };
  const name = b.placeholder || "Search commands";
  const groups3 = groupsView(seen3, ids2, at5, run5, cx);
  const field4 = fieldView(name, ids2, q, at5, type, keyed3);
  return h4(
    "div",
    "cmd",
    { ...hooks2, ref: root, "data-cmd": `${cx.screen}/${b.id ?? ""}`, "data-query": query ?? void 0 },
    h4("div", "cmdf", null, svgIcon2("search", "cmdi"), field4),
    h4("div", "cmdl", { id: `${ids2}-l`, role: "listbox", "aria-label": name, hidden: seen3.length ? void 0 : true }, ...groups3),
    h4("div", "cmde", { role: "status", hidden: seen3.length ? true : void 0 }, emptyView(commandEmpty(b), cx, b.id)),
    b.footer?.length ? h4("div", "cmdx", null, ...b.footer.map((f, i) => h4("span", "cmdxh", { key: i }, kbds2(f.kbd, false), f.label))) : null
  );
}

// react/src/kinds/composer.ts
var import_react15 = __toESM(require_react(), 1);
init_clock();
init_timeline();

// react/src/kinds/composer/dictating.ts
function dictating2(b, row8, typed5, post2, nonce2) {
  const d3 = b.look === "pill" ? b.dictating : null;
  if (!d3) return row8;
  const text8 = dictated(typed5, d3);
  const heard = dictationHeard(d3);
  const halt = () => void post2(d3.stop, { text: text8 });
  const send3 = () => void (heard && post2(d3.send, { text: text8, nonce: nonce2() }));
  const key4 = (e) => {
    if (e.key === "Escape") halt();
    else if (e.key === "Enter" && !e.shiftKey) send3();
    else return;
    e.preventDefault();
  };
  const said9 = h4("p", "cpd-t", null, ...typed5.trim() ? [h4("span", "cpd-f", null, typed5.trim()), " "] : [], h4("span", "cpd-h", null, (d3.heard ?? "").trim()));
  const wave = h4("span", "cpd-w", { "aria-hidden": "true", style: { "--lv": String(dictationLevel(d3)) } }, ...Array.from({ length: 7 }, (_, i) => h4("i", "", { key: i })));
  const stop3 = btn4("Stop", "cpd-s", void 0, d3.stop, { "aria-label": "Stop and edit", onClick: halt }, false, void 0, void 0, { kbd: ["Esc"] });
  const go3 = btn4("Send", "primary cpd-g", void 0, d3.send, { onClick: send3 }, !heard, void 0, void 0, { kbd: ["\u21A9"] });
  return h4("div", "cpd as-surface", { key: "cpd", role: "group", "aria-label": "Dictating", tabIndex: -1, onKeyDown: key4 }, h4("div", "cpd-l", null, said9), h4("div", "cpd-r", null, wave, stop3, go3));
}

// react/src/kinds/composer.ts
var SAID2 = { sending: "sending\u2026", sent: "\u2713 sent", failed: "not sent" };
function Pill({ b, post: post2 }) {
  const [, tick5] = (0, import_react15.useState)(0);
  const [stopping, setStopping] = (0, import_react15.useState)(false);
  (0, import_react15.useEffect)(() => {
    const t = setInterval(() => tick5((n) => n + 1), 1e3);
    return () => clearInterval(t);
  }, []);
  const stop3 = b.acts?.["stop"] ?? "";
  const halt = async (e) => {
    e.stopPropagation();
    if (await post2(stop3, {})) setStopping(true);
  };
  if (!navigator.onLine) return h4("div", "pill", { onClick: () => tick5((n) => n + 1) }, h4("span", "r", null, "offline \xB7 tap to retry"));
  const said9 = stopping ? "stopping\u2026" : `working ${clock(secs(String(b.working?.since)))}`;
  return h4("div", "pill", null, figure2({ state: "working" }, ""), h4("span", "pt", null, said9), stop3 && !stopping ? btn4("stop", "bad", void 0, stop3, { onClick: halt }) : null);
}
function queued({ q, text: text8 }, steer, unqueue, post2, edit2) {
  const now2 = btn4("send now", "primary", void 0, steer, { onClick: () => void post2(steer, { q }) });
  const rm = btn4("remove", "bad", void 0, unqueue, { onClick: () => void post2(unqueue, { q }) });
  return h4("div", "qd", { key: `q${q}`, "data-q": String(q) }, h4("span", "qt", null, text8), now2, btn4("edit", "", void 0, void 0, { onClick: edit2 }), rm);
}
function Attached({ files, drop: drop2 }) {
  const ref3 = (0, import_react15.useRef)(null);
  (0, import_react15.useEffect)(() => ref3.current ? scrollFade(ref3.current, "x") : void 0, [files.length]);
  const tile = (a2, i) => h4("span", `tb ${a2.state}`, { key: i }, a2.src ? h4("img", "", { alt: a2.name, src: a2.src }) : h4("span", "", null, a2.name), btn4("\xD7", "", void 0, void 0, { "aria-label": `remove ${a2.name}`, onClick: () => drop2(a2) }));
  return h4("div", "th", { ref: ref3 }, ...files.map(tile));
}
function chips5(b, picks, pick3, post2) {
  const all = (b.chips ?? []).map(({ name: n, ...ch }) => {
    const cur = String(picks[n] ?? ch.cur ?? "");
    const opts = [...cur ? [] : [h4("option", "", { key: "", value: "" }, n)], ...ch.all.map((o) => h4("option", "", { key: o, value: o }, o))];
    const model = b.acts?.["model"];
    const s = !ch.all.length && model ? btn4(cur || n, "", void 0, model, { key: n, onClick: () => void post2(model, { open: n }) }) : h4("select", "", { key: n, "aria-label": n, value: cur, onChange: (e) => pick3(n, e.target.value) }, ...opts);
    return ch.icon ? h4("span", "pkc", { key: n }, h4("span", "pki", { "aria-hidden": "true" }, ch.icon), s) : s;
  });
  return all.length ? h4("div", "pk", null, ...all) : null;
}
function useSend(b, cx) {
  const [files, setFiles] = (0, import_react15.useState)([]);
  const live3 = (0, import_react15.useRef)(files);
  const set = (next) => setFiles(live3.current = next);
  const add = (blobs) => {
    const fresh2 = blobs.map((blob) => ({ name: blob.name, size: blob.size, mime: blob.type, state: "uploading", part: 0, blob })).slice(0, 10 - live3.current.length);
    set([...live3.current, ...fresh2]);
    for (const r of fresh2) if (cx.file) send(r, cx.file, { screen: cx.screen, block: b.id ?? void 0, field: "files" }, () => set([...live3.current]));
  };
  const drop2 = (r) => {
    r.stop?.abort();
    set(live3.current.filter((x) => x !== r));
  };
  return { files, add, drop: drop2, clear: () => set([]) };
}
function useHold(tap, hold) {
  const h5 = (0, import_react15.useRef)({ held: false, t: 0 });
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
function plus(b, pick3, took, off2) {
  if (b.add?.menu?.length) return [menu2("add", "+", b.add.menu, b.look === "pill" ? "cpa" : "", { block: b.id, said: "More" })];
  return [btn4("+", "", void 0, void 0, { "aria-label": "attach", onClick: () => pick3.current?.click() }, off2), h4("input", "", { ref: pick3, type: "file", multiple: true, hidden: true, onChange: took })];
}
function composer2({ b, hooks: hooks2 }) {
  const cx = (0, import_react15.useContext)(Cx);
  const act5 = (k) => b.acts?.[k] ?? "";
  const [text8, setText] = (0, import_react15.useState)("");
  const [picks, setPicks] = (0, import_react15.useState)({});
  const [q, setQ] = (0, import_react15.useState)(void 0);
  const [st, setSt] = (0, import_react15.useState)("");
  const [steering, setSteering] = (0, import_react15.useState)(false);
  const nonce2 = (0, import_react15.useRef)(void 0);
  const { files, add, drop: drop2, clear } = useSend(b, cx);
  const root = (0, import_react15.useRef)(null);
  const ta = (0, import_react15.useRef)(null);
  const pick3 = (0, import_react15.useRef)(null);
  (0, import_react15.useLayoutEffect)(() => {
    const t = ta.current;
    if (t) t.style.height = "auto";
    if (t) t.style.height = `${t.scrollHeight}px`;
  }, [text8]);
  (0, import_react15.useEffect)(() => onFill(root.current, (t) => (setText(t), ta.current?.focus())), []);
  const post2 = (action, values6) => cx.act({ action, block: b.id, values: { ...b.values, ...values6 } });
  const send3 = async (steer = false) => {
    const done2 = files.filter((r) => r.state === "done");
    if (!text8.trim() && !done2.length || files.some((r) => r.state === "uploading")) return;
    const queue = !steer && (b.working || q != null) ? act5("queue") : "";
    nonce2.current ??= nonce();
    const v = { ...picks, text: text8, files: done2.map(({ id, name, src }) => ({ id, name, src: src ?? null })), nonce: nonce2.current, ...queue && q != null ? { q } : null };
    setSt("sending");
    setSteering(false);
    const ok = await post2(steer ? act5("steer") : queue || b.action, v);
    if (ok) {
      nonce2.current = void 0;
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
    void send3();
  };
  const held6 = useHold(() => void send3(), () => b.working && act5("steer") && setSteering(true));
  const edit2 = (x) => () => {
    setQ(x.q);
    setText(x.text);
    nonce2.current = void 0;
    ta.current?.focus();
  };
  const said9 = q != null ? "save" : b.working ? "queue" : b.label ?? "";
  const go3 = btn4(said9, "primary", void 0, b.action, { "aria-label": said9 || "send", "aria-busy": st === "sending" || void 0, ...held6 });
  const typed5 = (e) => {
    setText(e.target.value);
    nonce2.current = void 0;
    if (st === "sent") setSt("");
  };
  const took = (e) => {
    add(Array.from(e.target.files ?? []));
    e.target.value = "";
    nonce2.current = void 0;
    setSt("");
  };
  const [caret2] = barSeries(b.caret);
  const row8 = h4(
    "div",
    b.look === "pill" ? "cr cpr as-surface" : "cr",
    { key: "cr" },
    ...plus(b, pick3, took, !cx.file),
    h4("textarea", "", { ref: ta, name: "text", rows: 1, value: text8, placeholder: b.placeholder ?? "", "aria-label": b.placeholder || "Message", onChange: typed5, onKeyDown: key4, ...caret2 == null ? {} : { style: { caretColor: `var(--cat-${caret2})` } } }),
    go3,
    b.working && steering ? btn4("steer", "", void 0, void 0, { onClick: () => void send3(true) }) : null
  );
  const retry = st === "failed" ? [" ", btn4("retry", "bad", void 0, void 0, { onClick: () => void send3() })] : [];
  const status3 = st ? h4("p", `cs ${st === "failed" ? "r" : "m"}`, null, SAID2[st] ?? "", ...retry) : null;
  const top3 = [b.working ? (0, import_react15.createElement)(Pill, { key: "pill", b, post: post2 }) : null, ...(b.queued ?? []).map((x) => queued(x, act5("steer"), act5("unqueue"), post2, edit2(x))), files.length ? (0, import_react15.createElement)(Attached, { key: "th", files, drop: drop2 }) : null, status3];
  const chose = (n, v) => act5("model") ? void post2(act5("model"), { [n]: v }) : setPicks((p) => ({ ...p, [n]: v }));
  const main = dictating2(b, row8, text8, post2, () => nonce2.current ??= nonce());
  return h4("div", "cmp", { ...hooks2, ref: root, "data-id": b.id ?? "" }, ...top3, main, chips5(b, picks, chose, post2));
}

// react/src/kinds/config.ts
var import_react38 = __toESM(require_react(), 1);

// react/src/save.ts
var import_react16 = __toESM(require_react(), 1);
function useAutosave(a2, cx, block, values6) {
  const [state3, set] = (0, import_react16.useState)(a2?.state ?? null);
  const now2 = (0, import_react16.useRef)(state3);
  const latest2 = (0, import_react16.useRef)({ cx, values: values6 });
  latest2.current = { cx, values: values6 };
  const timer = (0, import_react16.useRef)(void 0);
  const go3 = (s) => {
    now2.current = s;
    set(s);
  };
  (0, import_react16.useEffect)(() => go3(a2?.state ?? null), [a2?.state, a2?.version]);
  (0, import_react16.useEffect)(() => () => clearTimeout(timer.current), []);
  if (!a2) return [null, () => {
  }];
  const send3 = () => {
    go3("saving");
    const v = { ...latest2.current.values(), ...a2.version != null ? { version: a2.version } : {} };
    void latest2.current.cx.act({ action: a2.action, block, values: v }).catch(() => false).then((ok) => now2.current === "saving" && go3(ok ? "saved" : "conflict"));
  };
  const edited2 = () => {
    if (now2.current === "conflict") return;
    go3("dirty");
    clearTimeout(timer.current);
    timer.current = setTimeout(send3, a2.wait ?? 800);
  };
  return [h4("p", "save", { role: "status", "data-state": state3 ?? "" }, said2(state3)), edited2];
}

// react/src/kinds/form.ts
var import_react37 = __toESM(require_react(), 1);

// react/src/fields/_view.ts
init_words();
var word3 = (c, key4) => words[key4]?.[c.locale.lang === "th" ? 1 : 0] ?? "";

// react/src/fields/_rich.ts
var import_react17 = __toESM(require_react(), 1);
var tools2 = [
  ["bold", "B", (v) => marked(v, "**")],
  ["italic", "I", (v) => marked(v, "*")],
  ["underline", "U", (v) => marked(v, "<ins>", "</ins>")],
  ["bullets", "\u2022", (v) => listed(v, false)],
  ["numbers", "1.", (v) => listed(v, true)],
  ["plain", "\u232B", plain2]
];
var listTag = (match) => {
  if (!match) return "p";
  return match[1] ? "ul" : "ol";
};
function formatted(value3, locale) {
  const output = [];
  let group3 = "";
  let items2 = [];
  const flush = () => {
    if (items2.length) output.push(h4(group3, "", null, ...items2));
    items2 = [];
  };
  for (const line7 of value3.split("\n")) {
    const match = /^\s*(?:([-*+])|\d+[.)])\s+(.*)$/.exec(line7);
    const tag3 = listTag(match);
    if (tag3 !== group3 || !line7.trim()) flush();
    group3 = tag3;
    if (!line7.trim()) continue;
    const pieces = (match?.[2] ?? line7).split(/(<ins>.*?<\/ins>|\*\*[^*]+\*\*|\*[^*]+\*)/g).flatMap((s, i) => {
      if (i % 2 === 0 || s.startsWith("**")) return md2(s, false, locale.lang === "th");
      const under3 = s.startsWith("<ins>");
      return [h4(under3 ? "ins" : "i", "", null, ...md2(under3 ? s.slice(5, -6) : s.slice(1, -1), false, locale.lang === "th"))];
    });
    if (match) items2.push(h4("li", "", null, ...pieces));
    else {
      if (items2.length) items2.push(h4("br", "", null));
      items2.push(...pieces);
    }
  }
  flush();
  return h4("div", "rtv", null, ...output);
}
function Editor({ locale, attrs, value: value3, put, rich: rich2, hidden: hidden4 }) {
  const ref3 = (0, import_react17.useRef)(null);
  const selection = (0, import_react17.useRef)(null);
  (0, import_react17.useLayoutEffect)(() => {
    const e = ref3.current;
    if (!e || hidden4) return;
    const at5 = selection.current;
    if (at5) {
      e.focus();
      e.setSelectionRange(at5.start, at5.end);
      selection.current = null;
    }
    e.style.height = "auto";
    if (e.offsetHeight) e.style.height = `${Math.min(e.scrollHeight + e.offsetHeight - e.clientHeight, e.offsetHeight * 2)}px`;
  }, [value3, hidden4]);
  const bar6 = rich2 ? h4("span", "rtb", { role: "toolbar", "aria-label": word3({ locale }, "format") }, ...tools2.map(([key4, face8, edit2]) => h4("button", `rtk rt-${key4}`, {
    type: "button",
    key: key4,
    "aria-label": word3({ locale }, key4),
    onMouseDown: (e) => e.preventDefault(),
    onClick: () => {
      const t = ref3.current;
      if (!t) return;
      const result = edit2({ value: value3, start: t.selectionStart, end: t.selectionEnd });
      if (t.maxLength >= 0 && result.value.length > t.maxLength) return;
      selection.current = result;
      put(result.value);
    }
  }, face8))) : null;
  return h4("span", "ml rt", { hidden: hidden4 }, bar6, h4("textarea", "", { ...attrs, value: value3, ref: ref3, onChange: (e) => put(e.target.value) }));
}

// react/src/fields/text.ts
var import_react19 = __toESM(require_react(), 1);

// react/src/fields/_input.ts
var import_react18 = __toESM(require_react(), 1);
var affixId2 = (key4, name, side2) => `fda-${`${key4}${name}`.replace(/[^A-Za-z0-9_-]/g, "-")}-${side2}`;
function focusFrame(e) {
  const target2 = e.target;
  if (!(target2 instanceof Element) || target2.tagName === "INPUT" || target2.closest("button")) return;
  const i = e.currentTarget.querySelector("input");
  if (!i) return;
  e.preventDefault();
  i.focus();
}
function affixPair(x, c, attrs, hideSuf = false) {
  const pre = affixMeta(x.prefix, "pre", affixId2(c.key, x.name, "pre"));
  const suf = affixMeta(x.suffix, "suf", affixId2(c.key, x.name, "suf"), hideSuf);
  const ids2 = [typeof attrs["aria-describedby"] === "string" ? attrs["aria-describedby"] : "", pre.describedBy ?? "", suf.describedBy ?? ""].filter(Boolean).join(" ");
  const kbd = suf.keyShortcuts ?? pre.keyShortcuts;
  return {
    pre: pre.node,
    suf: suf.node,
    attrs: {
      ...attrs,
      ...ids2 ? { "aria-describedby": ids2 } : null,
      ...kbd ? { "aria-keyshortcuts": kbd } : null
    }
  };
}
function input2(x, c, attrs, password, placeholder) {
  const kb = x.keyboard ?? "default";
  const was = password ? "" : String(x.value ?? "");
  const own4 = { type: password ? "password" : kb === "url" ? "url" : "text", inputMode: kb === "default" ? void 0 : kb === "number" ? "decimal" : "url" };
  const draft2 = password ? void 0 : c.key + x.name;
  const value3 = c.value == null ? "" : String(c.value);
  return (0, import_react18.createElement)("input", { ...attrs, ...own4, value: value3, placeholder, autoComplete: "off", "data-was": was, "data-draft": draft2, onChange: (e) => c.put(e.target.value) });
}
function Copy({ text: text8, c }) {
  const [said9, say3] = (0, import_react18.useState)(false);
  const copy = () => void navigator.clipboard?.writeText(text8).then(() => {
    say3(true);
    setTimeout(() => say3(false), 1500);
  });
  return h4("button", "fet", { type: "button", onClick: copy }, h4("span", "as-button-label", null, word3(c, said9 ? "copied" : "copy")));
}
var edged2 = (t, text8, c, pre, suf, invalid, ...tools3) => h4("span", "fed", { "aria-invalid": invalid, onMouseDown: focusFrame }, pre, t, suf, ...tools3, text8 !== null ? (0, import_react18.createElement)(Copy, { text: text8, c }) : null);

// react/src/fields/text.ts
function Box({ x, c, attrs, lines: lines6 }) {
  const [preview, setPreview] = (0, import_react19.useState)(false);
  const t = (0, import_react19.useRef)(null);
  const value3 = c.value == null ? "" : String(c.value);
  (0, import_react19.useLayoutEffect)(() => {
    const e = t.current;
    if (!e) return;
    const grow4 = () => {
      e.style.height = "auto";
      if (!e.offsetHeight) return false;
      e.style.height = `${Math.min(e.scrollHeight + e.offsetHeight - e.clientHeight, e.offsetHeight * 2)}px`;
      return true;
    };
    if (grow4() || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(() => {
      if (grow4()) observer.disconnect();
    });
    observer.observe(e);
    return () => observer.disconnect();
  }, [value3, lines6]);
  const own4 = { ref: t, rows: Math.max(1, lines6), maxLength: x.max ?? void 0, value: value3, placeholder: x.placeholder ?? "", autoComplete: "off", "data-was": String(x.value ?? ""), "data-draft": c.key + x.name };
  if (x.rich || x.preview) {
    if (x.rich && x.enabled === false) return h4("span", "ml rt", null, formatted(value3, c.locale));
    const tabs = x.preview ? h4(
      "span",
      "sgt rtp",
      { role: "radiogroup", "aria-label": x.label ?? x.name },
      ...["write", "preview"].map((key4) => h4("label", "", { key: key4 }, h4("input", "", { type: "radio", name: `${c.key}${x.name}~view`, value: key4, checked: preview === (key4 === "preview"), onChange: () => setPreview(key4 === "preview") }), h4("span", "", null, word3(c, key4))))
    ) : null;
    return h4(
      "span",
      "ml rt",
      null,
      tabs,
      (0, import_react19.createElement)(Editor, { locale: c.locale, attrs: { ...attrs, ...own4, "aria-label": x.label ?? x.name }, value: value3, put: c.put, rich: !!x.rich, hidden: preview }),
      preview ? formatted(value3, c.locale) : null,
      x.max == null ? null : h4("span", "mc", null, `${value3.length}/${String(x.max)}`)
    );
  }
  const typed5 = (e) => c.put(e.target.value);
  return h4(
    "span",
    "ml",
    { "aria-invalid": attrs["aria-invalid"] },
    h4("textarea", "", { ...attrs, ...own4, onChange: typed5, onInput: () => t.current?.scrollIntoView({ block: "nearest" }) }),
    x.max == null ? null : h4("span", "mc", null, `${value3.length}/${String(x.max)}`)
  );
}
function Money({ x, c, attrs, code: code2 }) {
  const t = (0, import_react19.useRef)(null);
  const at5 = (0, import_react19.useRef)(null);
  const value3 = grouped2(c.value == null ? "" : String(c.value));
  (0, import_react19.useLayoutEffect)(() => {
    if (at5.current != null) t.current?.setSelectionRange(at5.current, at5.current);
    at5.current = null;
  }, [value3]);
  const typed5 = (e) => {
    const i = e.target;
    const shown10 = grouped2(i.value);
    at5.current = caret(shown10, kept(i.value, i.selectionStart ?? i.value.length));
    c.put(shown10);
  };
  const { "aria-invalid": bad, ...own4 } = attrs;
  const pair3 = affixPair({ name: x.name, suffix: x.suffix }, c, own4);
  const box6 = { ...pair3.attrs, "aria-invalid": bad, ref: t, type: "text", inputMode: "decimal", value: value3, placeholder: x.placeholder ?? "", autoComplete: "off", "data-was": grouped2(String(x.value ?? "")), "data-draft": c.key + x.name, onChange: typed5 };
  if (!pair3.suf) return h4("span", "cur", { "aria-invalid": bad }, h4("span", "cuc", null, code2), h4("input", "", box6));
  return h4("span", "fed cur", { "aria-invalid": bad, onMouseDown: focusFrame }, h4("span", "cuc", null, code2), h4("input", "", box6), pair3.suf);
}
function Code({ x, c, attrs, count }) {
  const len = Math.max(1, count);
  const [focused, setFocused] = (0, import_react19.useState)(false);
  const value3 = codeDigits(c.value == null ? "" : String(c.value), len);
  const prev = (0, import_react19.useRef)(value3);
  const pending = (0, import_react19.useRef)(null);
  (0, import_react19.useEffect)(() => {
    prev.current = value3;
    if (pending.current !== null && pending.current === value3) {
      const to2 = pending.current;
      pending.current = null;
      if (c.submit) c.submit(to2);
      else c.send?.(to2);
    }
  }, [value3]);
  const apply2 = (raw) => {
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
    const start2 = i.selectionStart ?? value3.length;
    const end = i.selectionEnd ?? value3.length;
    apply2(digits.length >= len ? digits : value3.slice(0, start2) + digits + value3.slice(end));
  };
  const { "aria-invalid": bad, ...own4 } = attrs;
  const at5 = Math.min(value3.length, len - 1);
  const cells = Array.from({ length: len }, (_, i) => h4("span", focused && i === at5 ? "otc on" : "otc", { key: i }, value3[i] ?? ""));
  const box6 = {
    ...own4,
    type: "text",
    inputMode: "numeric",
    autoComplete: "one-time-code",
    pattern: "[0-9]*",
    value: value3,
    "data-was": codeDigits(String(x.value ?? ""), len),
    "data-draft": c.key + x.name,
    onChange: (e) => apply2(e.target.value),
    onPaste,
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false)
  };
  return h4("span", "otp", { "data-code": String(len), "aria-invalid": bad }, h4("span", "otb", { "aria-hidden": "true" }, ...cells), h4("input", "", box6));
}
var text5 = {
  draw: (x, c, attrs) => {
    if (x.code != null && x.code > 0) return (0, import_react19.createElement)(Code, { x, c, attrs, count: x.code });
    if (x.currency) return (0, import_react19.createElement)(Money, { x, c, attrs, code: x.currency });
    if (x.lines != null) return (0, import_react19.createElement)(Box, { x, c, attrs, lines: x.lines });
    const pair3 = affixPair(x, c, attrs);
    const one = input2(x, c, pair3.attrs, false, x.placeholder ?? "");
    const kept5 = String(x.value ?? "");
    const copy = x.enabled === false && kept5 ? kept5 : null;
    return copy !== null || pair3.pre || pair3.suf ? edged2(one, copy, c, pair3.pre, pair3.suf, attrs["aria-invalid"]) : one;
  },
  sent: (x, v) => {
    if (x.code != null && x.code > 0) return codeDigits(v == null ? "" : String(v), Math.max(1, x.code));
    return x.currency ? ungrouped(v == null ? "" : String(v)) ?? void 0 : v;
  }
};

// react/src/fields/cascader.ts
var import_react20 = __toESM(require_react(), 1);
function row4(b, o, at5, on, text8) {
  const path2 = [...at5, o.value];
  const pick3 = b.value.join("\0") === path2.join("\0");
  const click = () => {
    if (o.disabled) return;
    if (!casOpens(o)) return b.commit(path2, true);
    b.setTrail(path2);
    if (casEnds(b.x, o)) b.commit(path2, false);
  };
  const cls = ["cso", on ? "on" : "", pick3 ? "pick" : ""].filter(Boolean).join(" ");
  return h4("div", cls, { key: path2.join("/"), role: "option", tabIndex: -1, "aria-selected": String(on), "aria-disabled": o.disabled ? "true" : void 0, onClick: click }, h4("span", "", null, text8), casOpens(o) ? h4("span", "csv", null, "\u203A") : null);
}
function lists(b) {
  const { x, c, q, sep: sep2, trail: trail4 } = b;
  if (q.trim()) {
    const hits2 = casFound(x, q);
    if (!hits2.length) return [h4("p", "csz", { key: "none" }, word3(c, "casNone"))];
    return [h4("div", "csl wide", { key: "hits", role: "listbox" }, ...hits2.map((p) => row4(b, { value: p.values[p.values.length - 1] ?? "", label: "" }, p.values.slice(0, -1), false, p.labels.join(sep2))))];
  }
  return casColumns(x, trail4).map((level2, n) => {
    const at5 = trail4.slice(0, n);
    return h4("div", "csl", { key: `c${n}`, role: "listbox", "aria-label": [x.label ?? x.name, ...casLabels(x, at5)].join(sep2) }, ...level2.map((o) => row4(b, o, at5, trail4[n] === o.value, o.label)));
  });
}
function keyed2(b, e) {
  const at5 = e.target instanceof HTMLElement && e.target.classList.contains("cso") ? e.target : null;
  const k = e.key;
  if (k === "Escape") b.setOpen(false);
  else if (at5 && (k === "ArrowDown" || k === "ArrowUp")) {
    const next = k === "ArrowDown" ? at5.nextElementSibling : at5.previousElementSibling;
    if (next instanceof HTMLElement) next.focus();
  } else if (at5 && (k === "Enter" || k === " " || k === "ArrowRight" && at5.querySelector(".csv"))) at5.click();
  else if (k === "ArrowLeft" && b.trail.length && !b.q.trim()) b.setTrail(b.trail.slice(0, -1));
  else return false;
  return true;
}
function menu3(b, id, open2, find4) {
  const { x, c, q, sep: sep2, trail: trail4 } = b;
  if (!open2) return h4("div", "csm", { id, role: "group", "aria-label": x.label ?? x.name, hidden: true }, h4("div", "csh", null), find4, h4("div", "csc", null), h4("div", "csf", null));
  const up = casLabels(x, trail4);
  const back2 = h4("button", "csb", { type: "button", hidden: !trail4.length || !!q.trim(), "aria-label": word3(c, "casBack"), onClick: () => b.setTrail(trail4.slice(0, -1)) }, `\u2039 ${up[up.length - 2] ?? word3(c, "casBack")}`);
  const pick3 = h4("button", "csk", { type: "button", hidden: !x.change_on_select || !trail4.length, onClick: () => b.commit(trail4, true) }, fill2(word3(c, "casSelect"), { path: up.join(sep2) }));
  return h4("div", "csm", { id, role: "group", "aria-label": x.label ?? x.name, hidden: !open2 }, h4("div", "csh", null, back2, h4("span", "csn", null, up[up.length - 1] ?? x.label ?? x.name)), find4, h4("div", "csc", null, ...lists(b)), h4("div", "csf", null, pick3));
}
function Cascade({ x, c, attrs }) {
  const [value3, setValue] = (0, import_react20.useState)(x.value ?? []);
  const [trail4, setTrail] = (0, import_react20.useState)(value3);
  const [q, setQ] = (0, import_react20.useState)("");
  const [open2, setOpen] = (0, import_react20.useState)(false);
  const commit = (path2, close3) => {
    setValue(path2);
    c.hold(path2, { up: 0, failed: 0 });
    if (close3) setOpen(false);
  };
  const b = { x, c, value: value3, trail: trail4, q, sep: casSeparator(x), commit, setTrail, setOpen };
  const id = `${c.key + x.name}:menu`;
  const labels = casLabels(x, value3);
  const shown10 = labels.length ? labels.flatMap((l, n) => [n ? h4("span", "css", { key: `s${n}` }, b.sep) : null, h4("span", n === labels.length - 1 ? "csn" : "csa", { key: `l${n}` }, l)]) : [h4("span", "csa", { key: "e" }, x.placeholder ?? word3(c, "casPick"))];
  const find4 = casSearched(x) ? h4("input", "csq", { type: "search", value: q, placeholder: word3(c, "casFind"), "aria-label": word3(c, "casFind"), autoComplete: "off", onChange: (e) => setQ(e.target.value) }) : null;
  const keys5 = (e) => keyed2(b, e) && (e.preventDefault(), e.stopPropagation());
  const face8 = h4("button", "cst", { type: "button", disabled: attrs["disabled"], role: "combobox", "aria-haspopup": "listbox", "aria-expanded": String(open2), "aria-controls": id, "aria-label": x.label ?? x.name, "aria-description": attrs["aria-description"], onClick: () => (setTrail(value3), setQ(""), setOpen(!open2)) }, h4("span", "csp", null, ...shown10), h4("span", "csv", { "aria-hidden": "true" }, "\u25BE"));
  const clear = x.clear && value3.length ? h4("button", "csx", { type: "button", "aria-label": word3(c, "clear"), onClick: () => commit([], true) }, "\u2715") : null;
  const held6 = (0, import_react20.createElement)("input", { type: "hidden", hidden: true, value: JSON.stringify(value3), "data-draft": c.key + x.name, "data-was": JSON.stringify(x.value ?? []) });
  return h4("span", "cs", { "data-field": x.name, "aria-invalid": attrs["aria-invalid"], onKeyDown: keys5 }, face8, clear, held6, menu3(b, id, open2, find4), x.error ? h4("span", "fe", null, x.error) : null);
}
var cascader2 = {
  row: " cd",
  group: () => true,
  draw: (x, c, attrs) => (0, import_react20.createElement)(Cascade, { x, c, attrs }),
  sent: (x) => x.value ?? []
};

// react/src/fields/colour.ts
var import_react21 = __toESM(require_react(), 1);
var colour6 = {
  row: " co",
  group: () => true,
  draw(x, c, attrs) {
    const now2 = typeof c.value === "string" ? c.value : x.value ?? "";
    const { "aria-invalid": bad, ...each } = attrs;
    const sw = ([k, n]) => h4("label", "", { key: n, style: { "--sw": `var(--cat-${k})` } }, (0, import_react21.createElement)("input", { ...each, type: "radio", value: n, checked: n === now2, "aria-label": n, onChange: () => c.put(n) }));
    return h4("span", "swb", { "aria-invalid": bad }, h4("span", "sw", { role: "radiogroup", "aria-label": x.label ?? x.name }, ...swatches(x).map(sw)), x.error ? h4("span", "fe", null, x.error) : null);
  },
  sent: (x, v) => typeof v === "string" && v ? v : x.value ?? void 0
};

// react/src/fields/date.ts
var import_react22 = __toESM(require_react(), 1);
var day2 = (x, c, attrs, value3, was, put) => {
  const face8 = h4("span", value3 ? "dtv" : "dtv none", { "aria-hidden": "true" }, value3 ? dayShown(value3, c.locale) : word3(c, "day"));
  const at5 = { type: "date", min: x.min ?? void 0, max: x.max ?? void 0, value: value3, "data-was": was, "data-draft": c.key + x.name };
  const i = (0, import_react22.createElement)("input", { ...attrs, ...at5, onClick: (e) => e.currentTarget.showPicker(), onChange: (e) => put(e.target.value) });
  return h4("span", "dtf", { "aria-invalid": attrs["aria-invalid"] }, face8, i);
};
var ends2 = (v) => {
  const [a2 = "", b = ""] = v.split("/");
  return a2 && b ? [a2, b] : null;
};
function Range({ x, c, attrs }) {
  const value3 = typeof c.value === "string" ? c.value : dayStart(x, c.locale);
  const [open2, setOpen] = (0, import_react22.useState)(false);
  const [first4, setFirst] = (0, import_react22.useState)("");
  const [pending, setPending] = (0, import_react22.useState)(null);
  const w2 = (k) => word3(c, k);
  const e = ends2(value3);
  const span3 = (p) => presetSpan(p, c.locale.today, x.min, x.max)?.join("/");
  const commit = (v) => (c.put(v), setPending(null), setOpen(false));
  const toggle5 = () => {
    setPending(null);
    setFirst(monthOf(e?.[0] ?? c.locale.today ?? x.min ?? x.max ?? "", 0) ?? "");
    setOpen(!open2);
  };
  const shown10 = e ? `${dayShown(e[0], c.locale)} \u2013 ${dayShown(e[1], c.locale)}` : w2("day");
  const tag3 = (x.presets ?? []).find((p) => span3(p) === value3);
  const cell5 = (d3, n) => {
    if (!d3) return h4("span", "", { key: `b${n}` });
    const cap = pending ? d3 === pending : !!e && (d3 === e[0] || d3 === e[1]);
    const inside2 = !pending && !!e && e[0] < d3 && d3 < e[1];
    const cls = ["dd", cap ? "cap" : "", inside2 ? "in" : "", d3 === c.locale.today ? "now" : ""].filter(Boolean).join(" ");
    const click = () => {
      const got = dayClicked(pending, d3);
      if (got.range) commit(got.range);
      else setPending(got.pending);
    };
    return h4("button", cls, { key: d3, type: "button", "aria-label": dayShown(d3, c.locale), "aria-pressed": String(cap || inside2), disabled: !!x.min && d3 < x.min || !!x.max && d3 > x.max, onClick: click }, String(Number(d3.slice(8))));
  };
  const arrow = (on, glyph3, k, by) => h4("button", "dtn", { type: "button", hidden: !on, "aria-label": w2(k), onClick: () => setFirst(monthOf(first4, by) ?? first4) }, glyph3);
  const month = (start2, prev, next) => h4(
    "div",
    "dtmo",
    { key: start2 },
    h4("div", "dth", null, arrow(prev, "\u2039", "dtPrev", -1), h4("span", "", null, monthHeading(start2, c.locale)), arrow(next, "\u203A", "dtNext", 1)),
    h4("div", "dtw", { "aria-hidden": "true" }, ...w2("dtWeek").split(" ").map((d3, n) => h4("span", "", { key: n }, d3))),
    h4("div", "dtd", null, ...dayGrid(start2).map(cell5))
  );
  const rail2 = h4("div", "dtps", { hidden: !x.presets?.length }, ...(x.presets ?? []).map((p, n) => h4("button", "dtp", { key: n, type: "button", "aria-pressed": String(span3(p) === value3), disabled: span3(p) == null, onClick: () => commit(span3(p) ?? "") }, presetLabel(p, w2))));
  const said9 = e ? `${shown10} \xB7 ${fill2(w2("dtDays"), { n: daySpan(e[0], e[1]) })}` : "";
  const foot3 = h4("div", "dtx", null, h4("span", "dto", null, said9), h4("button", "dtk", { type: "button", disabled: !e, onClick: () => commit("") }, w2("dtClear")), h4("button", "dtk done", { type: "button", onClick: () => setOpen(false) }, w2("dtDone")));
  const pop2 = open2 && first4 ? h4("div", "dtm", { role: "dialog", "aria-label": x.label ?? x.name, onKeyDown: (k) => k.key === "Escape" && setOpen(false) }, rail2, h4("div", "dtb", null, h4("div", "dtc", null, month(first4, true, false), month(monthOf(first4, 1) ?? first4, false, true)), foot3)) : h4("div", "dtm", { role: "dialog", "aria-label": x.label ?? x.name, hidden: true });
  const face8 = h4("button", "dtt", { type: "button", disabled: attrs["disabled"], "aria-haspopup": "dialog", "aria-expanded": String(open2), "aria-label": x.label ?? x.name, "aria-invalid": attrs["aria-invalid"], "aria-description": attrs["aria-description"], onClick: toggle5 }, h4("span", e ? "dtv" : "dtv none", null, shown10), tag3 ? h4("span", "dtg", null, presetLabel(tag3, w2)) : null, h4("span", "csv", { "aria-hidden": "true" }, "\u25BE"));
  const held6 = (0, import_react22.createElement)("input", { type: "hidden", hidden: true, name: x.name, value: value3, "data-was": dayStart(x, c.locale), "data-draft": c.key + x.name });
  return h4("span", "dtq", { "data-field": x.name, "aria-invalid": attrs["aria-invalid"] }, face8, held6, pop2, x.error ? h4("span", "fe", null, x.error) : null);
}
var date2 = {
  row: " dt",
  group: (x) => !!x.range,
  draw(x, c, attrs) {
    if (x.range) return (0, import_react22.createElement)(Range, { x, c, attrs });
    const start2 = dayStart(x, c.locale);
    const now2 = typeof c.value === "string" ? c.value : start2;
    return day2(x, c, attrs, now2, start2, (v) => c.put(v));
  },
  sent: (x, v, locale) => typeof v === "string" ? v : dayStart(x, locale)
};

// react/src/fields/number.ts
var import_react23 = __toESM(require_react(), 1);
function held5(x, v) {
  if (typeof v === "number") return v;
  return v === "" ? null : x.value ?? null;
}
function Stepper({ x, c, attrs }) {
  const now2 = held5(x, c.value);
  const [text8, setText] = (0, import_react23.useState)(null);
  const label6 = x.label ?? x.name;
  const off2 = x.disabled === true || attrs["disabled"] === true;
  const still5 = off2 || x.read_only === true;
  const put = (n) => (setText(null), c.put(n ?? ""));
  const commit = () => {
    const n = text8 == null ? now2 : numCommitted(x, text8, now2);
    if (n === now2) setText(null);
    else put(n);
  };
  const base2 = now2 ?? x.min ?? 0;
  const cap = (up) => h4("button", "nb", { type: "button", disabled: still5 || !numCan(x, base2, up), "aria-label": fill2(word3(c, up ? "numInc" : "numDec"), { label: label6 }), onClick: () => put(numStepped(x, base2, up ? 1 : -1)) }, up ? "+" : "\u2212");
  const keys5 = (e) => {
    const n = still5 ? null : numKeyed(x, e.key, e.shiftKey, base2);
    if (n != null) {
      e.preventDefault();
      put(n);
    } else if (e.key === "Enter") commit();
  };
  const own4 = {
    type: "text",
    inputMode: x.precision === 0 ? "numeric" : "decimal",
    autoComplete: "off",
    role: "spinbutton",
    value: text8 ?? (now2 == null ? "" : numShown(x, now2)),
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
    onKeyDown: keys5
  };
  const affix = (t) => t ? h4("span", "nx", null, t) : null;
  const well = h4("span", "nw", null, affix(x.prefix), (0, import_react23.createElement)("input", { ...attrs, ...own4 }), affix(x.suffix));
  return h4("span", "nmf", { "data-field": x.name, "aria-invalid": attrs["aria-invalid"] }, h4("span", off2 ? "num off" : "num", null, cap(false), well, cap(true)), x.error ? h4("span", "fe", null, x.error) : null);
}
var number3 = {
  row: " nm",
  group: () => true,
  draw: (x, c, attrs) => (0, import_react23.createElement)(Stepper, { x, c, attrs }),
  sent: (x, v) => held5(x, v) ?? void 0
};

// react/src/fields/picker.ts
var import_react25 = __toESM(require_react(), 1);

// react/src/fields/_combo.ts
var import_react24 = __toESM(require_react(), 1);
function useCombo(x, c) {
  const cx = (0, import_react24.useContext)(Cx);
  const multi = !!x.multi;
  const value3 = c.value == null ? String(x.value ?? "") : String(c.value);
  const [picked4, setPicked] = (0, import_react24.useState)(x.values ?? []);
  const [text8, setText] = (0, import_react24.useState)(multi ? "" : value3);
  const [q, setQ] = (0, import_react24.useState)("");
  const [at5, setAt] = (0, import_react24.useState)(-1);
  const [open2, setOpen] = (0, import_react24.useState)(false);
  const [busy3, setBusy] = (0, import_react24.useState)(false);
  const ask = (0, import_react24.useRef)(x.query);
  ask.current = x.query;
  const sender = (0, import_react24.useRef)(null);
  const send3 = sender.current ??= typing((s) => ask.current && cx.act({ action: ask.current, values: { [x.name]: s } }), setBusy);
  const { hits: hits2, add } = shortlist(x, q, picked4);
  const rows5 = [...hits2, ...add == null ? [] : [add]];
  const on = Math.min(at5, rows5.length - 1);
  const keep3 = (next) => (setPicked(next), c.hold(next, { up: 0, failed: 0 }));
  const pick3 = (o) => {
    setQ("");
    setAt(-1);
    if (multi) return keep3([...picked4, o]), setText("");
    c.put(o);
    setText(o);
    setOpen(false);
  };
  const drop2 = (o) => keep3(picked4.filter((p) => p !== o));
  const keys5 = (e) => {
    const k = e.key;
    if (k === "ArrowDown" || k === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setAt(rows5.length ? (on + (k === "ArrowDown" ? 1 : rows5.length - 1)) % rows5.length : -1);
    } else if (k === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      const o = rows5[on];
      if (open2 && on >= 0 && o != null) pick3(o);
    } else if (k === "Escape" && open2) {
      e.preventDefault();
      if (!multi) setText(value3);
      setOpen(false);
      setAt(-1);
    } else if (k === "Backspace" && multi && !text8 && picked4.length) drop2(picked4[picked4.length - 1] ?? "");
  };
  const typed5 = (t) => (setText(t), setQ(t), setAt(0), setOpen(true), send3.key(t));
  const focus = () => (setQ(multi || text8 !== value3 ? text8 : ""), setOpen(true));
  const blur = () => (multi || setText(value3), setOpen(false), setAt(-1));
  return { multi, value: value3, picked: picked4, text: text8, open: open2, busy: busy3, hits: hits2, rows: rows5, on, pick: pick3, drop: drop2, keys: keys5, typed: typed5, focus, blur };
}
function Combo({ x, c, attrs }) {
  const s = useCombo(x, c);
  const w2 = (k) => word3(c, k);
  const id = `${c.key + x.name}:list`;
  const chip3 = (o) => h4("span", "chip", { key: o }, h4("span", "", null, o), h4("button", "cbx", { type: "button", "aria-label": fill2(w2("pickDrop"), { x: o }), onClick: () => s.drop(o) }));
  const add = (n) => n === s.hits.length;
  const row8 = (o, n) => h4("div", [add(n) ? "add" : "", n === s.on ? "on" : ""].filter(Boolean).join(" "), { key: `${n}:${o}`, id: `${id}:${n}`, role: "option", "aria-selected": String(n === s.on), onMouseDown: (e) => e.preventDefault(), onClick: () => s.pick(o) }, add(n) ? fill2(w2("pickAdd"), { q: o }) : o);
  const own4 = { name: `${x.name}:q`, value: s.text, placeholder: w2("pickFind"), autoComplete: "off", disabled: attrs["disabled"], role: "combobox", "aria-label": x.label ?? x.name, "aria-autocomplete": "list", "aria-description": attrs["aria-description"] };
  const live3 = { "aria-expanded": String(s.open), "aria-controls": id, "aria-activedescendant": s.open && s.on >= 0 ? `${id}:${s.on}` : void 0 };
  const on = { onFocus: s.focus, onBlur: s.blur, onChange: (e) => s.typed(e.target.value), onKeyDown: s.keys };
  const held6 = { type: "hidden", hidden: true, value: JSON.stringify(s.multi ? s.picked : s.value), "data-draft": c.key + x.name, "data-was": s.multi ? JSON.stringify(x.values ?? []) : JSON.stringify(String(x.value ?? "")) };
  return h4(
    "span",
    "cb",
    { "data-field": x.name, "aria-invalid": attrs["aria-invalid"], "aria-busy": s.busy ? "true" : void 0 },
    s.multi ? h4("span", "cbc", null, ...s.picked.map(chip3)) : null,
    h4("input", "", { ...own4, ...live3, ...on }),
    h4("input", "", held6),
    h4("div", "cbl", { id, role: "listbox", "aria-label": x.label ?? x.name, hidden: !s.open }, ...s.rows.map(row8)),
    x.error ? h4("span", "fe", null, x.error) : null
  );
}

// react/src/fields/picker.ts
var empty2 = (v) => v == null || v === "";
var picker3 = {
  group: (x) => segments(x) != null || searched(x),
  draw(x, c, attrs) {
    if (searched(x)) return (0, import_react25.createElement)(Combo, { x, c, attrs });
    const segs = segments(x);
    if (!segs && x.clear) {
      const now3 = c.value == null ? String(x.value ?? "") : String(c.value);
      const s = (0, import_react25.createElement)("select", { ...attrs, value: now3, onChange: (e) => c.put(e.target.value) }, ...["", ...choices(x)].map((o) => (0, import_react25.createElement)("option", { key: o, value: o }, o)));
      return h4("span", "pk", { "aria-invalid": attrs["aria-invalid"] }, s, (0, import_react25.createElement)("button", { type: "button", className: "fx", "aria-label": word3(c, "clear"), onClick: () => c.put("") }));
    }
    if (!segs) return (0, import_react25.createElement)("select", { ...attrs, value: empty2(c.value) ? choices(x)[0] : String(c.value), onChange: (e) => c.put(e.target.value) }, ...choices(x).map((o) => (0, import_react25.createElement)("option", { key: o, value: o }, o)));
    const now2 = empty2(c.value) ? String(x.value ?? "") : String(c.value);
    const { "aria-invalid": bad, ...each } = attrs;
    const seg = (o) => h4("label", "", { key: o }, (0, import_react25.createElement)("input", { ...each, type: "radio", value: o, checked: o === now2, onChange: () => c.put(o) }), h4("span", "", null, o));
    return h4("span", "sg", { "aria-invalid": bad }, h4("span", "sgt", { role: "radiogroup", "aria-label": x.label ?? x.name }, ...segs.map(seg)), x.error ? h4("span", "fe", null, x.error) : null);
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
var import_react27 = __toESM(require_react(), 1);

// react/src/fields/upload.ts
var import_react26 = __toESM(require_react(), 1);
function item2(line7, r, w2, drop2, again, more = []) {
  const hide = { "aria-hidden": "true" };
  const head7 = r.src && r.state !== "refused" ? h4("img", "fut", { ...hide, src: r.src, alt: "" }) : h4("span", "fux", hide, r.state === "refused" ? "!" : (r.name.split(".").pop() ?? "").slice(0, 4));
  const p = Math.round(r.part * 100);
  const bar6 = { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(p), "aria-label": r.name, style: { "--v": p } };
  const b = (k, f, cls = "") => btn4(w2(k), cls, void 0, void 0, { "aria-label": `${w2(k)} ${r.name}`, onClick: f });
  const acts3 = r.state === "failed" ? [b("retry", () => again(r)), ...more, b("remove", () => drop2(r), "bad")] : [...more, b(r.state === "refused" ? "dismiss" : "remove", () => drop2(r))];
  const m = h4("span", "fum", null, h4("span", "fun", null, r.name), r.state === "uploading" ? h4("span", "pgt", bar6, h4("b", "", null)) : null, h4("span", "fus", null, line7));
  return h4("li", `fui ${r.state}`, { key: r.id ?? `${r.name}~${r.size}`, "aria-label": `${r.name}, ${line7}` }, head7, m, h4("span", "fua", null, ...acts3));
}
function Upload({ x: field4, c, attrs }) {
  const photo = field4.style === "photo";
  const x = photo ? { ...field4, many: false, accept: field4.accept?.length ? field4.accept : ["image"] } : field4;
  const w2 = (k) => word3(c, k);
  const [rows5, setRows] = (0, import_react26.useState)(() => held3(x));
  const live3 = (0, import_react26.useRef)(rows5);
  const input5 = (0, import_react26.useRef)(null);
  const changed = (next) => {
    live3.current = next;
    setRows(next);
    c.hold(ids(next), waits(next));
  };
  const go3 = (r) => c.file && send(r, c.file, { screen: c.screen, block: c.block, field: x.name }, () => changed([...live3.current]));
  const drop2 = (r) => {
    r.stop?.abort();
    changed(live3.current.filter((o) => o !== r));
  };
  const open2 = (camera2) => {
    const i = input5.current;
    if (camera2 || photo) i?.setAttribute("capture", "environment");
    else i?.removeAttribute("capture");
    i?.click();
  };
  const took = (files, names3) => {
    const next = picked(x, live3.current, files, names3);
    if (photo) for (const r of next.send) r.src ??= r.blob && URL.createObjectURL(r.blob);
    changed(next.rows);
    next.send.forEach(go3);
  };
  const take = (e) => took(...taken(e.target));
  const label6 = x.label ?? x.name;
  const shoot = () => photo && x.ghost ? ghostShot(x, w2, () => open2(true)).then((t) => t && took(...t)) : open2(true);
  const choice3 = pick(x, rows5, w2);
  const tip = hint(x, w2, !!c.file);
  const off2 = !c.file;
  const shot17 = rows5.some((r) => r.state !== "refused");
  const camera = photo ? !shot17 && btn4(w2("camera"), "fpb", void 0, void 0, { "aria-label": `${w2("camera")}: ${label6}`, onClick: shoot }, off2) : x.capture && btn4(w2("camera"), "fuc", void 0, void 0, { onClick: () => open2(true) }, off2);
  const retake = (r) => photo && r.state !== "refused" ? [btn4(w2("retake"), "", void 0, void 0, { "aria-label": `${w2("retake")} ${r.name}`, onClick: shoot }, off2)] : [];
  const fub = h4(
    "div",
    "fub",
    null,
    camera || null,
    photo ? null : btn4(choice3, "", void 0, void 0, { "aria-label": `${choice3}: ${label6}`, onClick: () => open2(false) }, off2),
    tip ? h4("span", "fuh", null, tip) : null,
    h4("input", "", { ref: input5, type: "file", tabIndex: -1, multiple: !!x.many, accept: accepts(x.accept ?? []), capture: photo ? "environment" : void 0, "aria-hidden": "true", onChange: take })
  );
  const named7 = { role: "group", "data-field": x.name, "aria-label": fill2(w2("files"), { label: label6, n: rows5.filter((r) => r.state !== "refused").length }), "aria-invalid": attrs["aria-invalid"] };
  return h4("div", photo ? "fu fp" : "fu", named7, x.error ? h4("span", "fe", null, x.error) : null, rows5.length ? h4("ul", "fuf", null, ...rows5.map((r) => item2(status(x, r, w2), r, w2, drop2, go3, retake(r)))) : null, fub);
}
var upload2 = {
  row: " up",
  group: () => true,
  waits: true,
  draw: (x, c, attrs) => (0, import_react26.createElement)(Upload, { x, c, attrs }),
  sent: (x) => ids(held3(x))
};

// react/src/fields/scan.ts
function Scan2({ x, c, attrs }) {
  const w2 = (k) => word3(c, k), label6 = x.label ?? x.name, off2 = !c.file;
  const [rows5, setRows] = (0, import_react27.useState)(() => scanHeld(x));
  const live3 = (0, import_react27.useRef)(rows5), kept5 = (0, import_react27.useRef)(void 0);
  const changed = (next) => {
    live3.current = next;
    setRows(next);
    c.hold(ids(next), waits(next));
  };
  const go3 = (r) => c.file && send(r, c.file, { screen: c.screen, block: c.block, field: x.name }, () => changed([...live3.current]));
  const drop2 = () => {
    live3.current.forEach((r) => r.stop?.abort());
    kept5.current = void 0;
    changed([]);
  };
  const open2 = async (again2) => {
    const out2 = await (await scanner()).scan({ label: label6, max: x.max ?? 20, w: w2, pages: again2 ? kept5.current : void 0 });
    if (!out2) return;
    live3.current.forEach((r2) => r2.stop?.abort());
    kept5.current = out2.pages;
    const r = scanned(x, out2.pdf, out2.pages.length, out2.pages[0]?.url);
    changed([r]);
    go3(r);
  };
  const named7 = (k, name, f) => btn4(w2(k), "", void 0, void 0, { "aria-label": `${w2(k)}: ${name}`, onClick: f }, off2);
  const list6 = rows5.map((r) => item2(scanLine(r, w2), r, w2, drop2, go3, kept5.current ? [named7("editPages", r.name, () => open2(true))] : []));
  const again = rows5.length ? "rescan" : "scan";
  const group3 = { role: "group", "data-field": x.name, "aria-label": label6, "aria-invalid": attrs["aria-invalid"] };
  return h4("div", "fu", group3, x.error ? h4("span", "fe", null, x.error) : null, list6.length ? h4("ul", "fuf", null, ...list6) : null, h4("div", "fub", null, named7(again, label6, () => open2(false)), h4("span", "fuh", null, scanHint(x, w2, !off2))));
}
var scan2 = {
  row: " up",
  group: () => true,
  waits: true,
  draw: (x, c, attrs) => (0, import_react27.createElement)(Scan2, { x, c, attrs }),
  sent: (x) => ids(scanHeld(x))
};

// react/src/fields/search.ts
var import_react28 = __toESM(require_react(), 1);
function Search({ x, c, attrs }) {
  const w2 = (k) => word3(c, k);
  const [busy3, setBusy] = (0, import_react28.useState)(false);
  const out2 = (0, import_react28.useRef)(c.send);
  out2.current = c.send;
  const sender = (0, import_react28.useRef)(null);
  const send3 = sender.current ??= typing((q2) => out2.current?.(q2), setBusy);
  const input5 = (0, import_react28.useRef)(null);
  const live3 = !!c.send && x.filters == null;
  const q = c.value == null ? "" : String(c.value);
  const f = c.found;
  const hit = f && q && (f.n ? fill2(w2("hits"), { n: f.n, m: f.m }) : w2("none"));
  const line7 = busy3 ? w2("busy") : hit || "";
  const wipe = () => {
    c.put("");
    if (live3) send3.now("");
    input5.current?.focus();
  };
  const enter = (e) => {
    if (e.key !== "Enter" || !live3) return;
    e.preventDefault();
    send3.now(q);
  };
  const hideKbd = Boolean(q) && Boolean(affixParts(x.suffix)?.kbd);
  const pair3 = affixPair(x, c, attrs, hideKbd);
  const own4 = { ref: input5, type: "search", value: q, placeholder: x.placeholder ?? "", autoComplete: "off", "data-draft": c.key + x.name, "data-was": String(x.value ?? "") };
  const typed5 = (e) => (c.put(e.target.value), live3 && send3.key(e.target.value));
  return h4(
    "span",
    "sb",
    { "aria-busy": busy3 ? "true" : void 0, "aria-invalid": attrs["aria-invalid"], onMouseDown: focusFrame },
    pair3.pre,
    h4("input", "", { ...pair3.attrs, ...own4, onChange: typed5, onKeyDown: enter }),
    h4("span", "sbn", { "aria-live": "polite" }, line7),
    btn4(w2("clear"), "sbx", void 0, void 0, { hidden: !q, onClick: wipe }),
    pair3.suf
  );
}
var search2 = { row: " sr", draw: (x, c, attrs) => (0, import_react28.createElement)(Search, { x, c, attrs }) };

// react/src/fields/secret.ts
var import_react29 = __toESM(require_react(), 1);
function Shown({ x, c, attrs }) {
  const [shown10, show3] = (0, import_react29.useState)(false);
  const value3 = c.value == null ? "" : String(c.value);
  const pair3 = affixPair(x, c, attrs);
  const t = h4("input", "", { ...pair3.attrs, type: shown10 ? "text" : "password", value: value3, placeholder: word3(c, "set"), autoComplete: "off", "data-was": "", onChange: (e) => c.put(e.target.value) });
  const eye = h4("button", "fet", { type: "button", "aria-pressed": String(shown10), onClick: () => show3(!shown10) }, h4("span", "as-button-label", null, word3(c, shown10 ? "conceal" : "reveal")));
  return edged2(t, value3, c, pair3.pre, pair3.suf, attrs["aria-invalid"], eye);
}
var secret3 = {
  draw: (x, c, attrs) => {
    if (x.set && x.reveal && x.value) return (0, import_react29.createElement)(Shown, { x, c, attrs });
    const pair3 = affixPair(x, c, attrs);
    const t = input2({ name: x.name }, c, pair3.attrs, true, x.set ? word3(c, "set") : x.placeholder ?? word3(c, "unset"));
    return pair3.pre || pair3.suf ? edged2(t, null, c, pair3.pre, pair3.suf, attrs["aria-invalid"]) : t;
  },
  sent: (_x, v) => v === "" || v == null ? void 0 : v
};

// react/src/fields/signature.ts
var import_react30 = __toESM(require_react(), 1);
function Signature({ x, c, attrs }) {
  const made2 = (0, import_react30.useRef)(false);
  const mount = (box6) => {
    if (!box6 || made2.current) return;
    made2.current = true;
    signing(box6, x, { w: (k) => word3(c, k), file: c.file, about: { screen: c.screen, block: c.block, field: x.name }, changed: (sent5, busy3) => c.hold(sent5, busy3) });
  };
  return h4("div", "fu sig", { ref: mount, role: "group", "data-field": x.name, "aria-label": x.label ?? x.name, "aria-invalid": attrs["aria-invalid"] });
}
var signature2 = {
  row: " up",
  group: () => true,
  waits: true,
  draw: (x, c, attrs) => (0, import_react30.createElement)(Signature, { x, c, attrs }),
  sent: (x) => x.file ? [x.file.id] : []
};

// react/src/fields/slider.ts
var import_react31 = __toESM(require_react(), 1);
var slider2 = {
  row: " sl",
  group: () => true,
  draw(x, c, attrs) {
    const n = typeof c.value === "number" ? c.value : x.value ?? x.min;
    const [hide, t] = [{ "aria-hidden": "true" }, reads(x, n)];
    const own4 = { type: "range", min: x.min, max: x.max, step: x.step ?? 1, value: n, "aria-label": x.label ?? x.name, "aria-valuetext": t, "data-was": String(x.value ?? x.min), "data-draft": c.key + x.name };
    const i = (0, import_react31.createElement)("input", { ...attrs, ...own4, onChange: (e) => c.put(e.target.valueAsNumber) });
    const ends3 = h4("span", "fse", hide, h4("span", "", null, reads(x, x.min)), h4("span", "", null, reads(x, x.max)));
    return h4("div", "fs", { "data-field": x.name, "aria-invalid": attrs["aria-invalid"], style: { "--v": along2(x, n) } }, i, h4("output", "fsv", hide, t), h4("span", "fst", hide, h4("b", "", null)), h4("span", "fsb", hide), ends3, x.error ? h4("span", "fe", null, x.error) : null);
  },
  sent: (x, v) => typeof v === "number" ? v : x.value ?? x.min
};

// react/src/fields/tick.ts
var import_react32 = __toESM(require_react(), 1);
var tick2 = {
  row: " tk",
  whole: true,
  draw(x, c, attrs) {
    const label6 = x.label ?? x.name;
    const on = c.value !== false;
    const box6 = (0, import_react32.createElement)("input", { type: "checkbox", checked: on, "aria-label": label6, onChange: (e) => c.put(e.target.checked ? x.value ?? "" : false) });
    const amount = input2(x, { ...c, value: on ? c.value : x.value ?? null }, { ...attrs, "aria-label": label6, "data-off": on ? void 0 : "", disabled: attrs["disabled"] ?? (on ? void 0 : true) }, false, x.placeholder ?? "");
    const head7 = h4("span", "fl", null, h4("span", "fk", null, label6), c.badge ? " " : null, c.badge, x.sub ? h4("span", "fu", null, x.sub) : null);
    return (0, import_react32.createElement)(import_react32.Fragment, null, box6, head7, h4("span", "ta", null, amount, c.note));
  },
  held: tickHeld
};

// react/src/fields/time.ts
var import_react33 = __toESM(require_react(), 1);
var time2 = {
  row: " time-field",
  draw(x, c, attrs) {
    const start2 = x.value ?? "";
    const now2 = typeof c.value === "string" ? c.value : start2;
    const face8 = h4("span", now2 ? "dtv" : "dtv none", { "aria-hidden": "true" }, now2 || word3(c, "time"));
    const at5 = {
      type: "time",
      min: x.min ?? void 0,
      max: x.max ?? void 0,
      step: x.step != null && x.step > 0 ? x.step * 60 : void 0,
      value: now2,
      "data-was": start2,
      "data-draft": c.key + x.name
    };
    const i = (0, import_react33.createElement)("input", {
      ...attrs,
      ...at5,
      onClick: (e) => e.currentTarget.showPicker(),
      onChange: (e) => c.put(e.target.value)
    });
    return h4("span", "dtf", { "aria-invalid": attrs["aria-invalid"] }, face8, i);
  },
  sent: (x, v) => typeof v === "string" ? v : x.value ?? ""
};

// react/src/fields/toggle.ts
var import_react34 = __toESM(require_react(), 1);
var toggle3 = {
  row: " tg",
  draw: (x, c, attrs) => (0, import_react34.createElement)("input", { ...attrs, type: "checkbox", role: x.as === "check" ? void 0 : "switch", checked: !!c.value, onChange: (e) => c.put(e.target.checked) }),
  sent: (_x, v) => !!v
};

// react/src/gen/fields.ts
var views3 = { cascader: cascader2, colour: colour6, date: date2, number: number3, picker: picker3, scan: scan2, search: search2, secret: secret3, signature: signature2, slider: slider2, text: text5, tick: tick2, time: time2, toggle: toggle3, upload: upload2 };

// react/src/group.ts
var import_react35 = __toESM(require_react(), 1);
var ARIA_CHECKED = { all: "true", some: "mixed", none: "false" };
function FieldGroupView({ b, g, cx, held: held6, notes, live: live3, onPatch }) {
  const chk = (0, import_react35.useRef)(null);
  const state3 = groupCheck(g, (f) => cx.held(f.name, held6.form) === true, cx.v.hidden);
  (0, import_react35.useEffect)(() => {
    if (chk.current) chk.current.indeterminate = state3 === "some";
  }, [state3]);
  const key4 = `draft:${cx.screen}:${String(b.id)}:`;
  const active = g.fields.some((f) => f.type === "toggle" && !cx.v.hidden.has(f.name) && !cx.v.disabled.has(f.name));
  const toggle5 = () => {
    if (!state3 || !active) return;
    const patch = groupPatch(g, state3 !== "all", cx.v.hidden, cx.v.disabled);
    const entries3 = Object.entries(patch);
    if (!entries3.length) return;
    for (const [name, val] of entries3) cx.put(name, val, held6.form);
    onPatch?.(patch);
    if (live3) void cx.act({ action: live3, block: b.id, values: patch });
  };
  const check2 = state3 ? h4("input", "cfg-chk", {
    ref: chk,
    type: "checkbox",
    checked: state3 === "all",
    disabled: !active || void 0,
    "aria-label": g.label,
    "aria-checked": ARIA_CHECKED[state3],
    "data-mixed": state3 === "some" ? "" : void 0,
    onChange: toggle5
  }) : null;
  const title3 = h4("span", "cfg-gt", null, h4("span", "cfg-gl", null, g.label), g.meta ? h4("span", "cfg-gm", null, g.meta) : null);
  const open2 = g.fold?.open;
  const head7 = open2 !== void 0 ? h4(
    "button",
    "cfg-fold",
    {
      type: "button",
      "data-action": "fold",
      "aria-expanded": open2 ? "true" : "false",
      onClick: () => void cx.act({ action: "fold", block: b.id, values: { group: groupKey(g), open: !open2 } })
    },
    title3,
    h4("span", "cfg-ch", { "aria-hidden": "true" })
  ) : h4("div", "cfg-gt", null, h4("span", "cfg-gl", null, g.label), g.meta ? h4("span", "cfg-gm", null, g.meta) : null);
  const body7 = open2 === false ? null : h4("div", "cfg-gb", null, ...g.fields.map((x) => field2(x, key4, cx, held6, notes?.[x.name])));
  return h4("div", "cfg-g", { "data-group": groupKey(g) }, h4("div", "cfg-gh", null, check2, head7), body7);
}

// react/src/numpad.ts
var import_react36 = __toESM(require_react(), 1);
var typeInto = (i, v) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(i, v);
  i.dispatchEvent(new Event("input", { bubbles: true }));
};
var keep2 = (e) => e.preventDefault();
var inputsOf = (box6, named7) => {
  const drawn6 = [...box6.current?.parentElement?.querySelectorAll("input") ?? []];
  return named7.split("\n").map((n) => drawn6.find((i) => i.name === n)).filter((i) => i !== void 0 && !i.disabled && !i.readOnly);
};
function press3(p, all, key4) {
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
function usePadWatch(box6, named7, p, paint2) {
  (0, import_react36.useEffect)(() => {
    const all = inputsOf(box6, named7);
    for (const i of all) i.inputMode = "none";
    if (p.at.current < 0 && all.length) p.at.current = Math.max(0, all.findIndex((i) => !i.value.trim()));
  });
  (0, import_react36.useEffect)(() => {
    const f = box6.current?.parentElement;
    if (!f) return;
    const focus = (e) => {
      const n = inputsOf(box6, named7).findIndex((i) => i === e.target);
      if (n < 0) return;
      p.at.current = n;
      paint2();
    };
    f.addEventListener("focusin", focus);
    f.addEventListener("input", paint2);
    paint2();
    return () => {
      f.removeEventListener("focusin", focus);
      f.removeEventListener("input", paint2);
    };
  }, [named7]);
}
function Numpad({ b }) {
  const cx = (0, import_react36.useContext)(Cx);
  const box6 = (0, import_react36.useRef)(null);
  const p = { at: (0, import_react36.useRef)(-1), edits: (0, import_react36.useRef)([]) };
  const [can, setCan] = (0, import_react36.useState)({ undo: false, next: true });
  const named7 = padFields(b).map((x) => x.name).join("\n");
  const paint2 = () => setCan({ undo: p.edits.current.length > 0, next: padNext(inputsOf(box6, named7).map((i) => i.value), p.at.current) != null });
  usePadWatch(box6, named7, p, paint2);
  const w2 = (k) => word3(cx, k);
  const off2 = (key4) => key4 === "undo" && !can.undo || key4 === "next" && !can.next || void 0;
  const tap = (key4) => (press3(p, inputsOf(box6, named7), key4), paint2());
  return h4(
    "div",
    "numpad",
    { ref: box6, role: "group", "aria-label": w2("numpad") },
    ...padKeys.map(
      ([key4, glyph3, say3]) => h4("button", `pk${glyph3 ? "" : ` ${key4}`}`, { key: key4, type: "button", "aria-label": say3 ? w2(say3) : void 0, disabled: off2(key4), onMouseDown: keep2, onClick: () => tap(key4) }, h4("span", "as-button-label", null, glyph3 ?? w2(say3 ?? "")))
    )
  );
}
var numpad2 = (b) => padFields(b).length ? (0, import_react36.createElement)(Numpad, { b, key: "numpad" }) : null;

// react/src/kinds/form.ts
var viewOf = (x) => views3[x.type] ?? text5;
var note2 = (x, def, was) => x.error ? ["fn err", x.error] : def != null ? ["fn def", def] : x.was != null ? ["fn was", `${was} ${x.was}`] : ["fn", x.doc ?? ""];
function controlCx(x, key4, cx, held6) {
  const hold = (sent5, w2) => {
    held6.sent[x.name] = sent5;
    held6.wait(x.name, w2);
    cx.put(x.name, lit(x, sent5), held6.form);
  };
  return { locale: cx.locale, key: key4, value: cx.held(x.name, held6.form), put: (to2) => cx.put(x.name, to2, held6.form), screen: cx.screen, block: held6.block, file: cx.file, hold, send: held6.send && ((v) => held6.send?.(x.name, v)), submit: held6.submit && ((v) => held6.submit?.(x.name, v)), found: "filters" in x && typeof x.filters === "string" ? cx.seek[x.filters] : void 0 };
}
var rowClass = (x, row8, solo, chg) => `fd${row8 ?? ""}${solo ? " solo" : ""}${x.error ? " err" : ""}${chg ? " chg" : ""}${x.open ? " open" : ""}${x.divider ? " dv" : ""}`;
function fieldHead(x, cx, label6, chg, changedWord, cls, say3, whole) {
  const tag3 = x.badge ? badge2("b-field__badge", x.badge, cx) : null;
  const pop2 = (0, import_react37.isValidElement)(tag3) && tag3.type !== "span";
  if (whole) return [tag3, pop2, null];
  const dot2 = x.type === "toggle" && chg ? h4("span", "b-changed", { role: "img", "aria-label": changedWord, title: changedWord }) : null;
  return [tag3, pop2, h4("span", "fl", null, h4("span", "fk", null, label6, dot2), tag3 ? " " : null, tag3, h4("span", cls, null, say3))];
}
var fieldAttrs = (x, cx, label6, nameIt, desc) => ({
  name: x.name,
  disabled: cx.v.disabled.has(x.name) || void 0,
  "aria-invalid": x.error ? "true" : void 0,
  "aria-label": nameIt ? label6 : void 0,
  "aria-description": desc
});
function field2(x, key4, cx, held6, shown10) {
  const v = viewOf(x);
  const w2 = (k) => word3(cx, k);
  const now2 = cx.held(x.name, held6.form);
  const chg = isChanged(x, now2);
  const def = defaultNote(x, now2, w2);
  const group3 = Boolean(v.group?.(x));
  const label6 = x.label ?? x.name;
  const [cls, say3] = shown10 ?? note2(group3 ? { ...x, error: null } : x, def, w2("was"));
  const said9 = Object.prototype.hasOwnProperty.call(cx.edits[held6.form] ?? {}, x.name) ? cx.v.says[x.name] : void 0;
  const [tag3, pop2, head7] = fieldHead(x, cx, label6, chg, w2("changed"), cls, say3, v.whole);
  const desc = chg ? def ?? w2("changed") : void 0;
  const attrs = fieldAttrs(x, cx, label6, !group3 && pop2, desc);
  const control2 = v.draw(x, { ...controlCx(x, key4, cx, held6), note: h4("span", cls, null, say3), badge: tag3 }, attrs);
  return h4(group3 || v.whole || pop2 ? "div" : "label", rowClass(x, v.row, held6.solo, chg), { key: x.name, hidden: cx.v.hidden.has(x.name) || void 0 }, head7, control2, said9 ? h4("span", "fe", null, said9) : null);
}
var holding = (fields2, cx, form3) => fields2.some((x) => viewOf(x).held?.(x, cx.held(x.name, form3)) === true);
function values4(fields2, sent5, cx, form3) {
  const v = {};
  for (const x of fields2) {
    const own4 = viewOf(x).sent;
    const now2 = cx.held(x.name, form3);
    const got = Object.prototype.hasOwnProperty.call(sent5, x.name) ? sent5[x.name] : own4 ? own4(x, now2, cx.locale) : now2;
    if (typeof got === "string" || typeof got === "boolean" || typeof got === "number" || Array.isArray(got)) v[x.name] = got;
  }
  return v;
}
function useFormRef(id, read4, clear) {
  const cx = (0, import_react37.useContext)(Cx);
  const now2 = (0, import_react37.useRef)({ read: read4, clear });
  now2.current = { read: read4, clear };
  (0, import_react37.useEffect)(() => {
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
var onEnter = (send3) => (e) => {
  if (e.key !== "Enter" || !(e.target instanceof HTMLInputElement) || e.target.type === "checkbox") return;
  e.preventDefault();
  send3();
};
function formRows(b, cx, held6, live3) {
  const top3 = (b.fields ?? []).map((x) => field2(x, `draft:${cx.screen}:${String(b.id)}:`, cx, held6));
  const groups3 = (b.groups ?? []).map((g, i) => (0, import_react37.createElement)(FieldGroupView, { key: `${groupKey(g)}:${i}`, b, g, cx, held: held6, live: live3 }));
  return [...top3, ...groups3];
}
function submitButton(b, s, cx, off2, send3) {
  const busy3 = cx.busy.has(b.id ?? s.action);
  return btn4(busy3 ? "sending\u2026" : s.label, "", void 0, s.action, { "data-submit": "", onClick: send3 }, off2);
}
function form2({ b, hooks: hooks2 }) {
  const cx = (0, import_react37.useContext)(Cx);
  const s = b.submit;
  const sent5 = (0, import_react37.useRef)({});
  const [waits3, setWaits] = (0, import_react37.useState)({});
  const all = formFields(b);
  const live3 = liveAction(b);
  const formId = b.id ?? "";
  const [stop3, wait] = waiting(b, all, cx, waits3);
  useFormRef(b.id, () => stop3 ? null : values4(all, sent5.current, cx, formId), () => all.forEach((x) => cx.put(x.name, void 0, formId)));
  const [saved, edited2] = useAutosave(b.autosave, cx, b.id, () => values4(all, sent5.current, cx, formId));
  const heard = b.autosave ? { onInput: edited2, onChange: edited2 } : null;
  const out2 = live3 ? (name, v) => cx.act({ action: live3, block: b.id, values: { [name]: v } }) : void 0;
  const off2 = b.id != null && cx.v.disabled.has(b.id) || stop3;
  const send3 = (extra) => {
    if (!s || off2 || s.off || holding(all, cx, formId)) return;
    const v = { ...values4(all, sent5.current, cx, formId), ...extra };
    if (!s.empty && Object.values(v).every((x) => !String(x || "").trim())) return;
    void cx.act({ action: s.action, block: b.id, values: { ...s.values, ...v } }).then((ok) => ok && all.forEach((x) => cx.put(x.name, void 0, formId)));
  };
  const held6 = {
    sent: sent5.current,
    wait: (n, w2) => setWaits((o) => ({ ...o, [n]: w2 })),
    form: formId,
    block: b.id ?? void 0,
    send: out2,
    submit: s ? (n, v) => send3({ [n]: v }) : void 0,
    solo: isSolo(b)
  };
  const rows5 = [...formRows(b, cx, held6, live3), numpad2(b)];
  const [cls, grid5] = cols(b);
  const wide2 = `${cls}${b.inline ? " inline" : ""}`;
  if (!s) return h4("div", `form as-surface${wide2}`, { ...hooks2, ...heard, "data-id": formId, style: grid5 }, ...rows5, saved);
  const go3 = submitButton(b, s, cx, off2, () => send3());
  return h4("div", wide2 || b.numpad ? `form as-surface${wide2}` : "form say", { ...hooks2, ...heard, "data-id": formId, style: grid5, "data-busy": stop3 ? "" : void 0, onKeyDown: onEnter(() => send3()) }, ...rows5, wait, saved, footer3(b, cx, go3));
}
function waiting(b, allFields, cx, waits3) {
  const all = Object.values(waits3), up = all.reduce((n, w2) => n + w2.up, 0), bad = all.some((w2) => w2.failed > 0);
  const line7 = bad ? word3(cx, "stuck") : up ? fill2(word3(cx, up > 1 ? "waitN" : "wait1"), { n: up }) : "";
  const wait = allFields.some((x) => viewOf(x).waits) ? h4("span", `say-busy${bad ? " bad" : ""}`, null, line7) : null;
  return [up > 0 || bad || holding(allFields, cx, b.id ?? ""), wait];
}
var cols = (b) => {
  const n = formColumns(b);
  return n ? [" cols", { "--cols": n }] : ["", void 0];
};
function footer3(b, cx, go3, cls = "") {
  const a2 = b.beside;
  if (!a2) return cls ? h4("div", cls, null, go3) : go3;
  const url2 = urlOf2(a2.tap);
  const run5 = () => a2.tap ? (haptic(a2.haptic), cx.tap(a2.tap)) : void cx.act({ action: a2.action ?? "", values: a2.values, confirm: a2.confirm, haptic: a2.haptic, form: a2.form });
  return h4("div", `${cls} foot`.trim(), null, act2(a2, a2.tone === "bad" ? "bad" : "", cx, url2, url2 ? void 0 : run5), go3);
}

// react/src/kinds/config.ts
var typed2 = (i) => {
  if (i instanceof HTMLSelectElement) return i.value;
  const tick5 = i.closest(".tk")?.querySelector(":scope > input[type=checkbox]");
  if (tick5 instanceof HTMLInputElement) return tick5.checked && i.value;
  if (i.type === "checkbox") return i.checked;
  return i.type === "range" ? Number(i.value) : i.value;
};
var useHeard = (b, root, commit, last) => (0, import_react38.useEffect)(() => {
  const f = root.current;
  const open2 = formFields(b).find((x) => x.open);
  if (open2) f?.querySelector(`[name="${CSS.escape(open2.name)}"]`)?.focus();
  const due = {};
  const send3 = (t) => {
    clearTimeout(due[t.name]);
    const v = typed2(t);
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
    if (t) send3(t);
  };
  const typing4 = (e) => {
    const t = control2(e);
    if (!t) return;
    clearTimeout(due[t.name]);
    due[t.name] = setTimeout(() => send3(t), 300);
  };
  f?.addEventListener("change", heard);
  if (b.live) f?.addEventListener("input", typing4);
  return () => {
    f?.removeEventListener("change", heard);
    f?.removeEventListener("input", typing4);
    Object.values(due).forEach(clearTimeout);
  };
}, []);
function config2({ b, hooks: hooks2 }) {
  const cx = (0, import_react38.useContext)(Cx);
  const live3 = (0, import_react38.useRef)(cx);
  live3.current = cx;
  const root = (0, import_react38.useRef)(null);
  const sent5 = (0, import_react38.useRef)({});
  const last = (0, import_react38.useRef)({});
  const all = formFields(b);
  const top3 = b.fields ?? [];
  const groups3 = b.groups ?? [];
  const form3 = b.id ?? "";
  useFormRef(b.id, () => holding(all, live3.current, form3) ? null : values4(all, sent5.current, live3.current, form3), () => all.forEach((x) => live3.current.put(x.name, void 0, form3)));
  const [notes, setNotes] = (0, import_react38.useState)({});
  const [saved, edited2] = useAutosave(b.autosave, cx, b.id, () => values4(all, sent5.current, live3.current, form3));
  const save3 = (name, v) => {
    const a2 = b.autosave ? void 0 : b.action;
    if (!a2 || v === void 0) return;
    const x = all.find((f) => f.name === name);
    const say3 = (n) => setNotes((o) => ({ ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== name)), ...n ? { [name]: n } : null }));
    say3(["fn", "saving\u2026"]);
    void live3.current.act({ action: a2, block: b.id, values: { [name]: v === "" && x?.type === "text" && x.keyboard === "number" ? null : v } }).then((ok) => ok ? (say3(null), live3.current.put(name, void 0, form3)) : say3(["fn err", "not saved"]));
  };
  const commit = (0, import_react38.useRef)(save3);
  commit.current = save3;
  useHeard(b, root, commit, last);
  const s = b.submit;
  const go3 = (extra) => {
    if (!s || s.off || holding(all, cx, form3)) return;
    const v = { ...values4(all, sent5.current, cx, form3), ...extra };
    void cx.act({ action: s.action, block: b.id, values: { ...s.values, ...v } }).then((ok) => ok && all.forEach((x) => cx.put(x.name, void 0, form3)));
  };
  const held6 = {
    sent: sent5.current,
    wait: (n, w2) => w2.up + w2.failed === 0 && save3(n, sent5.current[n]),
    form: form3,
    block: b.id ?? void 0,
    send: !s && b.action && !b.autosave ? save3 : void 0,
    submit: s ? (n, v) => go3({ [n]: v }) : void 0
  };
  const rows5 = top3.map((x) => field2(x, `draft:${cx.screen}:${String(b.id)}:`, cx, held6, notes[x.name]));
  const liveGroup = b.submit || b.autosave ? void 0 : b.action ?? void 0;
  const syncLast = (patch) => {
    for (const [k, v] of Object.entries(patch)) last.current[k] = v;
  };
  const groupRows = groups3.map((g, i) => (0, import_react38.createElement)(FieldGroupView, { key: `${groupKey(g)}:${i}`, b, g, cx, held: held6, notes, live: liveGroup, onPatch: syncLast }));
  const bar6 = s ? footer3(b, cx, btn4(s.label, "", void 0, s.action, { onClick: () => go3() }, !!s.off || holding(all, cx, form3)), "bar") : null;
  const [wide2, grid5] = cols(b);
  const heard = b.autosave ? { onInput: edited2, onChange: edited2 } : null;
  return h4("div", `form cfg as-surface${wide2}`, { ...hooks2, ...heard, ref: root, "data-id": b.id ?? "", style: grid5 }, ...rows5, ...groupRows, numpad2(b), saved, bar6);
}

// react/src/kinds/diagram.ts
var import_react39 = __toESM(require_react(), 1);
var isTap = (v) => typeof v === "object" && v !== null;
function state(p, cx) {
  const note3 = p.count?.note;
  const label6 = h4("span", p.cls.split(" ").includes("picked") ? "dgl as-picked-label" : "dgl", null, p.name);
  const chips6 = p.chips.length ? h4("span", "dgk", null, ...p.chips.map((t, i) => h4("small", "", { key: i }, t))) : null;
  const counted3 = p.count ? [label6, h4("span", "dgc", null, p.count.n, note3 ? h4("small", note3.cls, null, note3.text) : null)] : [label6, chips6];
  const body7 = p.timer ? [h4("span", "", { "aria-hidden": "true" }, "\u29D7"), h4("span", "", null, h4("span", "dgl", null, p.name), h4("span", "dgv", null, p.timer.value))] : counted3;
  const tap = p.tap;
  const own4 = { key: p.id, "aria-label": p.aria, title: p.title, style: { left: p.at.x, top: p.at.y, width: p.at.w, height: p.at.h } };
  return h4("div", `${p.cls}${tap ? " tap" : ""}`, { ...own4, ...isTap(tap) ? press2(() => cx.tap(tap)) : null }, ...body7);
}
function map(p, cx) {
  const dot2 = p.dot ? h4("circle", "dgs", { ...p.dot, r: 6 }) : null;
  const svg2 = h4("svg", "", { width: p.width, height: p.height, "aria-hidden": "true" }, dot2, ...p.paths.map((x, i) => h4("path", x.cls, { key: i, d: x.d })));
  return h4("div", `dgm ${p.cls}`, { key: p.cls, style: { width: p.width, height: p.height } }, svg2, ...p.places.map((x) => state(x, cx)));
}
function diagram2({ b, hooks: hooks2 }) {
  const cx = (0, import_react39.useContext)(Cx);
  const plans = (0, import_react39.useMemo)(() => diagrams(b), [b]);
  const flag2 = plans[0]?.flag;
  return plans.length ? h4("div", "dg", hooks2, flag2 ? h4("div", "dgf", { key: "flag" }, flag2) : null, ...plans.map((p) => map(p, cx))) : (0, import_react39.createElement)(Fallen, { b });
}

// react/src/kinds/diff.ts
var import_react40 = __toESM(require_react(), 1);
var line2 = (l, at5) => h4("div", `dfl ${diffMark(l)}`, null, ...at5 ? at5.map((n) => h4("i", "dfn", null, n)) : [], h4("i", "dfm", null, l.slice(0, 1) || " "), l.slice(1));
function hunk(k) {
  const at5 = diffNumbers(k.old, k.new, k.lines);
  const rows5 = k.lines.map((l, i2) => line2(l, at5?.[i2]));
  const out2 = [h4("div", "dfk", null, k.at)];
  let i = 0;
  for (const [from, to2] of diffFolds(k.lines)) {
    out2.push(...rows5.slice(i, from), h4("details", "dfu", null, h4("summary", "dfz", null, `${to2 - from} unchanged lines`), ...rows5.slice(from, to2)));
    i = to2;
  }
  return [...out2, ...rows5.slice(i)];
}
function diff2({ b, hooks: hooks2 }) {
  if (typeof b.file !== "string" || !Array.isArray(b.hunks)) return (0, import_react40.createElement)(Fallen, { b });
  const v = diffHead(b);
  const parts2 = [
    h4("span", "dff", null, v.file),
    ...v.tags.map((t) => h4("span", "dft", null, t)),
    v.counts.length ? h4("span", "dfc", null, ...v.counts.map(([k, t]) => h4("i", k, null, t))) : null,
    b.summary != null ? h4("span", "dfs", null, b.summary) : null
  ];
  if (!v.hunks) return h4("div", "df", hooks2, h4("div", "dfh", null, ...parts2));
  const box6 = h4("div", "dfb", null, ...b.hunks.flatMap(hunk));
  return h4("div", "df", hooks2, h4("details", "dfd", { open: b.folded !== true }, h4("summary", "dfh", null, ...parts2), box6));
}

// react/src/kinds/editor.ts
var import_react41 = __toESM(require_react(), 1);
function editor2({ b, hooks: hooks2 }) {
  const cx = (0, import_react41.useContext)(Cx);
  const [text8, setText] = (0, import_react41.useState)(null);
  const live3 = (0, import_react41.useRef)({ b, cx });
  live3.current = { b, cx };
  const timer = (0, import_react41.useRef)(void 0);
  const area = (0, import_react41.useRef)(null);
  (0, import_react41.useEffect)(() => area.current?.focus(), [text8 === null]);
  (0, import_react41.useEffect)(() => () => clearTimeout(timer.current), []);
  const first4 = b.first ?? 1;
  const lines6 = b.text.split("\n");
  const errs = /* @__PURE__ */ new Map();
  for (const e of b.errors ?? []) if (!errs.has(e.line)) errs.set(e.line, e.message);
  const notes = (cls, keep3) => [...errs].filter(([n]) => keep3(n)).sort((x, y) => x[0] - y[0]).map(([n, m]) => h4("p", cls, { key: `e${n}` }, `line ${n} \xB7 ${m}`));
  if (text8 !== null) {
    const edit2 = (e) => {
      const v = e.target.value;
      setText(v);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        const o = live3.current;
        if (v !== o.b.text) void o.cx.act({ action: o.b.action, block: o.b.id, values: { [o.b.name]: v } });
      }, 400);
    };
    const ta = h4("textarea", "", { ref: area, name: b.name, value: text8, spellCheck: false, "aria-label": b.name, onChange: edit2 });
    return h4("div", "ed on", { ...hooks2, role: "group" }, ta, ...notes("ede", () => true));
  }
  const start2 = () => setText(b.text);
  const key4 = (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    start2();
  };
  const rows5 = lines6.flatMap((t, i) => {
    const m = errs.get(first4 + i);
    return [h4("div", m == null ? "edl" : "edl err", null, h4("i", "", null, String(first4 + i)), h4("span", "", null, t || " ")), m == null ? null : h4("p", "ede", null, m)];
  });
  const far = notes("ede far", (n) => n < first4 || n >= first4 + lines6.length);
  return h4("div", "ed", { ...hooks2, role: "button", tabIndex: 0, onClick: start2, onKeyDown: key4 }, ...rows5, ...far);
}

// react/src/kinds/face.ts
function face4({ b, hooks: hooks2 }) {
  const state3 = faceState(b.state);
  const frames2 = faceFrames(b.face, b.name, state3).map((t, i) => h4("i", "", { key: i }, t));
  return h4("span", "face", { ...hooks2, "data-face": faceName(b.face, b.name), "data-state": state3 }, ...frames2);
}

// react/src/kinds/filter.ts
var import_react42 = __toESM(require_react(), 1);

// react/src/filter-bar.ts
function addFilterButton(opts) {
  const onClick = (e) => openAddPicker(opts.home.current, e.currentTarget, opts);
  return h4("button", "fb-add", { key: "fb-add", type: "button", "aria-haspopup": "dialog", "aria-expanded": "false", onClick }, "+ Add filter");
}
function renderChip(opts, field4, clause, index) {
  const [shortVal, fullVal] = formatClauseValues(field4, clause, opts.thai);
  const nextOp = nextCompatibleOp(field4, clause);
  const edit2 = (opener4) => openEditPicker(opts.home.current, opener4, opts, field4, clause, index);
  const onOp = (e) => {
    if (nextOp) opts.onChange(opts.active.map((c, i) => i === index ? nextOp : c));
    else if (opsFor(field4).length > 1) edit2(e.currentTarget);
  };
  const onRemove = () => {
    opts.onChange(opts.active.filter((_, i) => i !== index));
    focusAfterRemove(opts.home.current, index);
  };
  const xAttrs = { "aria-label": `Remove ${field4.label} filter`, onClick: onRemove };
  const xBtn = opts.action ? btn4("\xD7", "fbc-x", void 0, opts.action, xAttrs) : h4("button", "fbc-x", { type: "button", ...xAttrs }, "\xD7");
  return h4(
    "span",
    "fbc",
    {
      key: `${clause.field}:${clause.op}:${index}`,
      role: "group",
      "aria-label": `Filter: ${field4.label} ${opLabel(clause.op)} ${fullVal}`,
      "data-field": clause.field,
      "data-op": clause.op
    },
    h4("span", "fbc-f", null, field4.label),
    h4("button", "fbc-op", { type: "button", disabled: !nextOp && opsFor(field4).length < 2, "aria-label": `${field4.label} operator: ${opLabel(clause.op)}`, onClick: onOp }, opLabel(clause.op)),
    h4("button", "fbc-v", { type: "button", title: fullVal, "aria-label": `Edit ${field4.label} filter: ${fullVal}`, "aria-haspopup": "dialog", "aria-expanded": "false", onClick: (e) => edit2(e.currentTarget) }, shortVal),
    xBtn
  );
}
function filterBar2(opts) {
  const chips6 = opts.active.map((clause, index) => {
    const field4 = opts.fields.find((f) => f.id === clause.field);
    return field4 ? renderChip(opts, field4, clause, index) : null;
  }).filter(Boolean);
  const hasAny = opts.active.length > 0 || (opts.query ?? "").length > 0;
  const searchEl = opts.showSearch ? h4("input", "fb-q", {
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
  const clearAll = () => opts.action ? btn4("Clear all", "fb-clr", void 0, opts.action, { key: "fb-clr", onClick: onClear }) : h4("button", "fb-clr", { key: "fb-clr", type: "button", onClick: onClear }, "Clear all");
  const clr = hasAny ? clearAll() : null;
  const trail4 = opts.countText || clr ? h4("div", "fb-trail", { key: "fb-trail" }, opts.countText ? h4("span", "fb-cnt", null, opts.countText) : null, clr) : null;
  return h4(
    "div",
    opts.standalone ? "fb fb-standalone as-surface" : "fb",
    { key: "fb", role: "region", "aria-label": opts.label ?? "Filters", ...opts.rootAttrs },
    searchEl,
    chips6.length ? h4("div", "fb-rail", { key: "fb-rail" }, ...chips6) : null,
    h4("div", "fb-acts", { key: "fb-acts" }, opts.fields.length ? addFilterButton(opts) : null, trail4)
  );
}
function tableFilterUi2(b, cx, home, active, query, sel, n, onChange, onClear) {
  const setup = tableFilterSetup(b, cx.locale.lang, active, query);
  if (sel > 0 || !setup.fields.length) return {};
  if (!active.length) return n ? { inline: addFilterButton({ home, ...setup, active, onChange }) } : {};
  return { strip: filterBar2({ home, ...setup, active, query, ...b.filters?.action ? { action: b.filters.action } : {}, label: `${b.title ?? "Table"} filters`, onChange, onClear }) };
}

// react/src/kinds/filter.ts
var sig = (b) => JSON.stringify([b.active ?? [], b.query ?? ""]);
var notifier = (b, cx) => (nextActive, nextQ, fireAction) => {
  if (b.name) for (const [k, v] of Object.entries(filterStateEntries(b.name, b.fields, nextActive, nextQ))) cx.put(k, v);
  if (fireAction && b.action) void cx.act({ action: b.action, block: b.id, values: { query: nextQ, filters: nextActive } });
};
function filter2({ b, hooks: hooks2 }) {
  const cx = (0, import_react42.useContext)(Cx);
  const box6 = (0, import_react42.useRef)(null);
  const timer = (0, import_react42.useRef)(void 0);
  const [seen3, setSeen] = (0, import_react42.useState)(() => sig(b));
  const [active, setActive] = (0, import_react42.useState)(() => (b.active ?? []).map((c) => ({ ...c, values: [...c.values] })));
  const [q, setQ] = (0, import_react42.useState)(() => b.query ?? "");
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
  return filterBar2({
    home: box6,
    rootAttrs: { ...hooks2, ref: box6 },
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

// react/src/kinds/gauge.ts
var dial = (tag3, name, value3, says2, face8, ...kids5) => {
  const f = gaugeFraction(value3);
  return h4(tag3, "gd", { ...f === null ? {} : { style: { "--fraction": f } }, ...dialAttrs(name, value3, says2) }, h4("i", face8, null), ...kids5);
};
var side = (s) => h4("li", "", null, dial("span", s.label, s.value, sideReading(s), "gf as-gauge"), h4("span", "gn", null, s.label), h4("b", "", null, sideFigure(s)), s.sub ? h4("span", "m", null, s.sub) : null);
function gauge2({ b, hooks: hooks2 }) {
  const on = gaugeMark(b);
  const marks5 = b.marks ?? [];
  const mark4 = (m) => h4("li", m === on ? "on" : "", { "aria-current": m === on ? "true" : void 0 }, m.label);
  const markList = marks5.length ? h4("ol", "gk", null, ...marks5.map(mark4)) : null;
  const below = b.value == null ? h4("div", "ge", null, gaugeEmpty(b)) : markList;
  const main = h4("div", "gm", null, dial("div", b.title, b.value, gaugeReading(b) ?? gaugeEmpty(b), "gf as-gauge primary", h4("b", "b-gauge__value", null, gaugeNumber(b))), below);
  const sides = b.sides?.length ? h4("ul", "gs", null, ...b.sides.map(side)) : null;
  return h4("div", "gg as-surface", hooks2, h4("div", "gt b-gauge__title as-title-label", null, b.title), h4("div", "gb", null, main, sides));
}

// react/src/kinds/hero.ts
var import_react45 = __toESM(require_react(), 1);

// react/src/kinds/media.ts
var import_react43 = __toESM(require_react(), 1);
var TONES4 = ["ok", "warn", "bad", "info", "accent", "ink"];
var HINT = "pick a tool, then drag on the photo";
var ref = () => ({ current: null });
var pc3 = (v) => `${(v ?? 0) * 100}%`;
var tone3 = (m) => typeof m.tone === "string" && TONES4.includes(m.tone) ? ` mk-${m.tone}` : "";
var markTone = (m) => toneVar(m.tone, "var(--r)");
var str3 = (v) => typeof v === "string" ? v : void 0;
var idle = (e) => (e.dataset["phase"] ?? "idle") === "idle";
var merged = (m, c) => c?.at ? { ...m, at: c.at, ...c.to ? { to: c.to } : {} } : m;
var isChange = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var places2 = (m) => [m.at, ...m.to ? [m.to] : [], ...m.path ?? []].map((p) => [p[0] ?? 0, p[1] ?? 0]);
var mirror = (from, g) => new MutationObserver(() => from.dataset["phase"] && g.setAttribute("data-phase", from.dataset["phase"])).observe(from, { attributeFilter: ["data-phase"] });
function beside2(el4, wire2) {
  const n = el4.parentElement?.children.length ?? 0;
  wire2();
  el4.after(...Array.from(el4.parentElement?.children ?? []).slice(n));
}
function shape(m, w2, ht) {
  const [x1, y1] = [(m.at[0] ?? 0) * w2, (m.at[1] ?? 0) * ht];
  const [x2, y2] = [(m.to?.[0] ?? m.at[0] ?? 0) * w2, (m.to?.[1] ?? m.at[1] ?? 0) * ht];
  const both = (t, a3) => [h4(t, "mkh", a3), h4(t, "mki", a3)];
  const r = { x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.abs(x2 - x1), height: Math.abs(y2 - y1) };
  const body7 = m.path ? both("polyline", { points: m.path.map((p) => `${(p[0] ?? 0) * w2},${(p[1] ?? 0) * ht}`).join(" ") }) : m.kind === "line" || m.kind === "arrow" ? both("line", { x1, y1, x2, y2 }) : m.kind === "box" ? both("rect", r) : m.kind === "highlight" ? [h4("rect", "mkl", r)] : m.kind === "ellipse" ? both("ellipse", { cx: (x1 + x2) / 2, cy: (y1 + y2) / 2, rx: r.width / 2, ry: r.height / 2 }) : [];
  if (m.kind !== "arrow" || m.path) return body7;
  const [a2, len] = [Math.atan2(y2 - y1, x2 - x1), Math.max(w2, ht) * 0.025];
  const [bx, by, s, co] = [x2 - len * Math.cos(a2), y2 - len * Math.sin(a2), len / 2 * Math.sin(a2), len / 2 * Math.cos(a2)];
  return [...body7, ...both("polygon", { points: `${x2},${y2} ${bx + s},${by - co} ${bx - s},${by + co}` })];
}
function label4(m) {
  if (m.kind !== "pin" && m.kind !== "text") return null;
  const kids5 = m.kind === "pin" ? [h4("i", "mkpd", null), m.text ? h4("span", "mkn", null, m.text) : null] : [h4("span", "mkt", null, m.text ?? "")];
  const tv = markTone(m);
  return h4("span", `mkla${tone3(m)}`, { "aria-hidden": "true", "data-mark": m.id || void 0, style: { left: pc3(m.at[0]), top: pc3(m.at[1]), ...tv ? { "--mk": tv } : void 0 } }, ...kids5);
}
var painted = (b, m, cls = "", g) => {
  const tv = markTone(m);
  const attrs = g || tv ? { ...g ? { ref: g } : void 0, ...tv ? { style: { "--mk": tv } } : void 0 } : null;
  return { art: h4("g", `mkd${tone3(m)}${m.fixed ? " fixed" : ""}${cls}`, attrs, ...shape(m, b.width, b.height)), top: label4(m) };
};
function frame4(b, img, art, top3, o = {}) {
  const svg2 = h4("svg", "mkv", { viewBox: `0 0 ${b.width} ${b.height}`, preserveAspectRatio: "none", "aria-hidden": "true" }, ...art);
  const z = h4("div", "mkz", { ref: o.z, style: { aspectRatio: `${b.width} / ${b.height}` } }, img, svg2, o.under, h4("div", "mko", null, ...top3));
  return h4("div", `mkw${o.cls ?? ""}`, { ref: o.w, style: { width: `${b.width}px` } }, z);
}
function still3(b, hooks2, open2 = false) {
  const marks5 = b.marks ?? [];
  const alt = marks5.length ? `${b.alt}. ${marks5.length} marks: ${marks5.map((x) => named4(b, x.id)).join("; ")}` : b.alt;
  const size = { width: b.width, height: b.height };
  const v = b.video ? h4("video", "", { src: b.src, "aria-label": b.alt, controls: true, preload: "metadata", ...size, poster: b.poster ?? void 0 }) : h4("img", "", { src: b.src, alt, loading: "lazy", style: b.width && b.height ? { aspectRatio: `${b.width} / ${b.height}`, contain: "inline-size" } : void 0, ...size });
  const drawn6 = marks5.map((m) => painted(b, m));
  const pic2 = !marks5.length || b.video ? v : frame4(b, v, drawn6.map((p) => p.art), drawn6.map((p) => p.top));
  const body7 = b.video || b.tools?.length || b.draw || !open2 ? pic2 : h4("button", "mfo", { type: "button", "aria-label": `Open full screen: ${b.alt}`, ref: (e) => {
    if (e) opens(e, b);
  }, onClick: (e) => full(e.currentTarget) }, pic2);
  return h4("figure", "media", hooks2, body7, b.caption ? h4("figcaption", "", null, b.caption) : null);
}
function media3({ b, hooks: hooks2 }) {
  const cx = (0, import_react43.useContext)(Cx);
  const live3 = (0, import_react43.useRef)(cx);
  live3.current = cx;
  const keep3 = (0, import_react43.useRef)(/* @__PURE__ */ new Map());
  const v = (0, import_react43.useRef)({}).current;
  const [, redraw] = (0, import_react43.useReducer)((n) => n + 1, 0);
  const [now2, show3] = (0, import_react43.useState)(null);
  const [root, z] = [(0, import_react43.useRef)(null), (0, import_react43.useRef)(null)];
  const after = (0, import_react43.useRef)({});
  const k = JSON.stringify([b, cx.locale.lang, v["tool"], v["into"], v["sel"], v["typing"]]);
  const c = { act: (a2) => live3.current.act(a2), held: keep3.current };
  const wires = [];
  (0, import_react43.useLayoutEffect)(() => {
    for (const w2 of wires) w2(c);
  }, [k]);
  (0, import_react43.useLayoutEffect)(() => {
    const { focus, press: press5 } = after.current;
    after.current = {};
    const at5 = (key4) => key4 ? root.current?.querySelector(`[data-key="${CSS.escape(key4)}"]`) : null;
    at5(focus)?.focus();
    at5(press5)?.click();
  });
  if (b.video || b.id == null || !(b.draw ?? b.move ?? b.stretch ?? b.remove)) return still3(b, hooks2, true);
  const again = (press5) => {
    const a2 = document.activeElement;
    after.current = { focus: a2 instanceof HTMLElement && root.current?.contains(a2) ? a2.dataset["key"] : void 0, press: press5 };
    redraw();
  };
  const reach2 = (dx, dy, x, y) => {
    const r = z.current?.getBoundingClientRect() ?? { left: 0, top: 0, width: 1, height: 1 };
    const at5 = (px5, py) => [(px5 - r.left) / (r.width || 1), (py - r.top) / (r.height || 1)];
    return { from: at5(x, y), to: at5(x + dx, y + dy) };
  };
  const o = { b, lang: cx.locale.lang, k, v, shown: now2?.k === k ? now2 : null, show: show3, reach: reach2, again, wires };
  return h4("figure", "media mkm", { ...hooks2, ref: root }, (0, import_react43.createElement)(import_react43.Fragment, { key: k }, ...marked2(o, c, z)));
}
function marked2(o, c, z) {
  const { b, v, shown: shown10 } = o;
  const marks5 = b.marks ?? [];
  const kinds4 = (b.tools ?? []).map(toolKind);
  const tool3 = kinds4.find((t) => t === str3(v["tool"])) ?? (kinds4.length === 1 ? kinds4[0] : void 0);
  const groups3 = [...new Set(marks5.filter((m) => !m.fixed && m.group != null).map((m) => m.group ?? ""))];
  const into = groups3.find((g) => g === str3(v["into"])) ?? groups3[groups3.length - 1];
  const sel = marks5.find((m) => m.id === str3(v["sel"]) && !m.fixed);
  const pen2 = (t) => ({ tool: t, ...into != null ? { group: into } : {} });
  const [art, top3, late] = [[], [], []];
  const paint2 = (m, cls, g) => {
    const p = painted(b, m, cls, g);
    art.push(p.art);
    top3.push(p.top);
  };
  const w2 = ref();
  const out2 = held2(c, { block: b, rules: media, grab: { draw: pen2(tool3 ?? kinds4[0] ?? "pin") }, item: "draw" });
  for (const m of marks5) {
    const g = [{ body: m.id }, { end: m.id }, { remove: m.id }].find((x) => media.word(b, x));
    const h0 = g ? held2(c, { block: b, rules: media, grab: g, item: m.id }) : void 0;
    const mine = shown10?.item === m.id;
    const d3 = mine ? shown10.c : isChange(h0) ? h0 : null;
    const gr = ref();
    paint2(merged(m, d3), !mine && isChange(h0) ? " sent" : "", gr);
    if (mine) late.push(painted(b, m, " ghost").art);
    if (!m.fixed) stops(o, { m, d: d3, gr, sel: m.id === sel?.id, top: top3, w: w2, z });
  }
  if (isChange(out2) && out2.kind) paint2({ id: "", kind: out2.kind, at: out2.at ?? [], to: out2.to ?? null, text: out2.text ?? null }, " sent");
  if (shown10?.item === "draw" && shown10.kind && shown10.c.at) paint2(merged({ id: "", kind: shown10.kind, at: [] }, shown10.c), " new");
  art.push(...late);
  const zooms2 = b.draw && b.tools?.length === 1 && tool3 === "pin";
  const tools3 = b.draw && b.tools?.length ? bar2(o, { tool: tool3, groups: groups3, into, sel, pen: pen2, zoom: zooms2 ? { w: w2, z } : null }) : null;
  const under3 = b.draw && tool3 ? surface(o, { tool: tool3, pen: pen2(tool3), w: w2, z }) : null;
  if (b.draw && tool3 === "text" && Array.isArray(v["typing"])) top3.push(typing2(o, { at: v["typing"], pen: pen2("text") }));
  const parts2 = [tools3, frame4(b, h4("img", "", { src: b.src, alt: b.alt, width: b.width, height: b.height }), art, top3, { w: w2, z, cls: zooms2 ? " zoom" : "", under: under3 })];
  if (!marks5.length && b.draw && b.hint !== false) parts2.push(h4("p", "mkhint", null, HINT));
  if (b.caption) parts2.push(h4("figcaption", "", null, b.caption));
  return parts2;
}
function over(m) {
  const ps = places2(m);
  const [xs, ys] = [ps.map((p) => p[0]), ps.map((p) => p[1])];
  const [l, t, r, d3] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  return { left: pc3((l + r) / 2), top: pc3((t + d3) / 2), width: `calc(${pc3(r - l)} + 12px)`, height: `calc(${pc3(d3 - t)} + 12px)` };
}
function stops(o, s) {
  const { b, k, v } = o;
  const { m } = s;
  const name = named4(b, m.id) ?? m.id;
  const at5 = merged(m, s.d);
  const follow = (d3) => o.show(d3 && { k, item: m.id, c: d3 });
  const stop3 = ref();
  const pick3 = (e) => {
    if (!idle(e)) return;
    v["sel"] = s.sel ? void 0 : m.id;
    o.again();
  };
  const key4 = (e) => {
    if (e.key === "Enter" && idle(e.currentTarget)) pick3(e.currentTarget);
    else if ((e.key === "Delete" || e.key === "Backspace") && b.remove) {
      v["sel"] = m.id;
      o.again("rm");
    } else return;
    e.preventDefault();
  };
  const own4 = { ref: stop3, role: "button", tabIndex: 0, "aria-roledescription": "mark", "aria-label": name, "data-key": m.id, style: over(at5) };
  s.top.push(h4("span", `mk${s.sel ? " sel" : ""}`, { ...own4, onClick: (e) => pick3(e.currentTarget), onKeyDown: key4 }));
  o.wires.push((c) => {
    const [el4, g] = [stop3.current, s.gr.current];
    if (!el4 || !g) return;
    mirror(el4, g);
    const move = b.move;
    if (move) {
      beside2(el4, () => gestured(el4, c, { block: b, gesture: move, rules: media, grab: { body: m.id }, item: m.id, reach: o.reach, show: follow }));
      if (m.kind === "pin" && s.w.current && s.z.current) loupe(el4, s.w.current, s.z.current, { at: [m.at[0] ?? 0, m.at[1] ?? 0], skip: m.id });
    }
  });
  const to2 = m.to;
  const stretch = b.stretch;
  if (!s.sel || !to2 || !stretch) return;
  for (const end of ["start", "end"]) {
    const grip3 = ref();
    const p = end === "start" ? at5.at : at5.to ?? to2;
    s.top.push(h4("span", "mkg", { ref: grip3, role: "button", tabIndex: 0, "aria-label": `${end === "start" ? "Start" : "End"} of ${name}`, "data-key": `${m.id}:${end}`, style: { left: pc3(p[0]), top: pc3(p[1]) } }));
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
  const draw4 = b.draw;
  const tools3 = (b.tools ?? []).map((one) => {
    const kind = toolKind(one);
    const icon3 = typeof one === "string" ? null : one.icon;
    const r = ref();
    const pick3 = (e) => {
      if (!idle(e.currentTarget)) return;
      [v["tool"], v["typing"]] = [t.tool === kind ? "" : kind, void 0];
      o.again();
    };
    if (draw4) {
      const show3 = (d3) => o.show(d3 && { k, item: "draw", kind, c: d3 });
      const grab = { draw: { ...t.pen(kind), at: [0.5, 0.5] } };
      o.wires.push((c) => {
        const el4 = r.current;
        if (el4) beside2(el4, () => gestured(el4, c, { block: b, gesture: draw4, rules: media, grab, item: "draw", reach: o.reach, show: show3, picked: t.tool === kind }));
      });
    }
    const own4 = { ref: r, type: "button", "aria-label": `${toolLabel(one)} tool`, "aria-pressed": String(t.tool === kind), "data-key": `tool:${kind}`, onClick: pick3 };
    return h4("button", "", own4, icon3 ? h4("span", "mkti", { "aria-hidden": "true" }, icon3) : null, h4("span", "", null, toolLabel(one)));
  });
  const into = (e) => {
    v["into"] = e.currentTarget.value;
    o.again();
  };
  const options3 = t.groups.map((g) => h4("option", "", { value: g }, g));
  const groups3 = t.groups.length ? h4("label", "mkgp", null, h4("span", "m", null, word(o.lang, "into")), h4("select", "", { "aria-label": word(o.lang, "intoGroup"), value: t.into, onChange: into }, ...options3)) : null;
  const right = h4("div", "mkr", null, b.remove ? remove(o, t.sel) : null, ...t.zoom ? zoom2(o, t.zoom) : []);
  return h4("div", "mkbar", null, h4("div", "mktl", { role: "toolbar", "aria-label": "Marks" }, ...tools3), groups3, right);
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
      let run5 = (_) => {
      };
      beside2(el4, () => run5 = gestured(el4, c, { block: b, gesture: gone2, rules: media, grab: { remove: id }, item: id, reach: o.reach, show: () => {
      } }));
      el4.addEventListener("click", () => run5({ dir: "right" }));
    });
  return h4("button", "bad", { ref: r, type: "button", "data-key": "rm", disabled: id === null || void 0 }, h4("span", "", null, word(o.lang, "delete")));
}
function surface(o, s) {
  const { b, k, v } = o;
  const draw4 = b.draw;
  const r = ref();
  if (draw4)
    o.wires.push((c) => {
      const el4 = r.current;
      if (!el4) return;
      const show3 = (d3) => o.show(d3 && { k, item: "draw", kind: s.tool, c: d3 });
      const run5 = gestured(el4, c, { block: b, gesture: draw4, rules: media, grab: { draw: s.pen }, item: "draw", reach: o.reach, show: show3 });
      if (s.tool === "pin" && s.w.current && s.z.current) loupe(el4, s.w.current, s.z.current);
      el4.addEventListener("click", (e) => {
        if (!idle(el4)) return;
        const { to: to2 } = o.reach(0, 0, e.clientX, e.clientY);
        if (s.tool === "text") {
          v["typing"] = to2;
          o.again();
        } else if (s.tool === "pin") {
          s.pen.at = to2;
          run5({ dir: "right" });
        }
      });
    });
  return h4("div", "mks", { ref: r });
}
function typing2(o, t) {
  const { b, v } = o;
  const draw4 = b.draw;
  const at5 = [Number(t.at[0]) || 0, Number(t.at[1]) || 0];
  const pen2 = { ...t.pen, at: at5, text: str3(v["words"]) ?? "" };
  const [i, add] = [ref(), ref()];
  if (draw4)
    o.wires.push((c) => {
      const [input5, el4] = [i.current, add.current];
      if (!input5 || !el4) return;
      input5.addEventListener("input", () => pen2.text = v["words"] = input5.value);
      const run5 = gestured(el4, c, { block: b, gesture: draw4, rules: media, grab: { draw: pen2 }, item: "draw", reach: () => ({ from: [-1, -1], to: [-1, -1] }), show: () => {
      } });
      const done2 = () => {
        run5({ dir: "right" });
        [v["typing"], v["words"]] = [void 0, void 0];
      };
      el4.addEventListener("click", done2);
      input5.addEventListener("keydown", (e) => {
        if (e.key === "Enter") done2();
        if (e.key !== "Escape") return;
        v["typing"] = void 0;
        o.again();
      });
      queueMicrotask(() => input5.isConnected && input5.focus());
    });
  const style = { left: pc3(at5[0]), top: pc3(at5[1]) };
  return h4("span", "mkin", { style }, h4("input", "", { ref: i, defaultValue: pen2.text, "aria-label": "Text of the new mark" }), h4("button", "", { ref: add, type: "button", "data-key": "add" }, h4("span", "", null, "add")));
}
function zoom2(o, at5) {
  const { v } = o;
  const pct2 = ref();
  const ways = [
    ["\u2212", "Zoom out", (n) => n / 1.25],
    ["", "Fit", () => 1],
    ["+", "Zoom in", (n) => n * 1.25]
  ];
  const refs = ways.map(() => ref());
  o.wires.push(() => {
    const [w2, z, p] = [at5.w.current, at5.z.current, pct2.current];
    if (!w2 || !z || !p) return;
    const apply2 = (n) => {
      z.style.width = `${n * 100}%`;
      p.textContent = `${Math.round(n * 100)}%`;
    };
    zoomed(w2, v, { min: 1, max: 3, apply: apply2 });
    const now2 = () => typeof v["zoom"] === "number" ? v["zoom"] : 1;
    ways.forEach(([, , go3], n) => refs[n]?.current?.addEventListener("click", () => apply2(v["zoom"] = Math.min(3, Math.max(1, go3(now2()))))));
  });
  return ways.map(([t, name], n) => h4("button", "", { ref: refs[n], type: "button", "aria-label": name }, t ? h4("span", "", null, t) : h4("span", "mkzm", { ref: pct2 })));
}

// react/src/backdrop.ts
var import_react44 = __toESM(require_react(), 1);
var data = (d3) => Object.fromEntries(Object.entries(d3).map(([k, v]) => [`data-${k}`, v]));
function layer2(b) {
  if (!b) return null;
  const items2 = b.items.map((it, i) => {
    const { vars: vars4, data: d3 } = itemAttrs(it);
    const at5 = { key: i, style: vars4, ...data(d3) };
    const all = frames(it.image);
    if (it.land) return h4("div", "bd-i", { ...at5, "data-slot": "", "data-frames": JSON.stringify(all) });
    return h4("div", "bd-i", at5, ...all.map(([n, src]) => h4("img", "", { key: n, src, alt: "", "aria-hidden": "true", "data-frame": n, hidden: n !== "rest" })));
  });
  return h4("div", "bd", { role: "img", "aria-label": b.label }, ...items2);
}
var holder2 = (cls, b) => b ? `${cls} has-bd` : cls;
function useBackdrop(ref3, b) {
  (0, import_react44.useLayoutEffect)(() => ref3.current && b ? backdrop(ref3.current) : void 0, [ref3, b]);
}

// react/src/kinds/hero.ts
var hidden3 = { alt: "", "aria-hidden": "true" };
function hero2({ b, hooks: hooks2 }) {
  const cx = (0, import_react45.useContext)(Cx);
  const [broken, setBroken] = (0, import_react45.useState)(false);
  const ref3 = (0, import_react45.useRef)(null);
  useBackdrop(ref3, b.backdrop);
  const acts3 = (b.actions ?? []).map((a2, i) => {
    const tap = a2.tap;
    const go3 = tap ? () => (haptic(a2.haptic), cx.tap(tap)) : () => void cx.act({ action: a2.action ?? "", block: b.id, values: a2.values ?? {}, confirm: a2.confirm, haptic: a2.haptic, form: a2.form });
    const url2 = urlOf2(tap);
    return act2(a2, i === 0 ? "primary" : "", cx, url2, url2 ? void 0 : go3);
  });
  const logo = heroArt(b.logo);
  const mark4 = broken ? void 0 : heroArt(b.wordmark);
  const title3 = mark4 ? h4("h1", "b-hero__title has-wordmark", null, h4("span", "b-sr", null, b.title), h4("span", "b-hero__wordmark", { "aria-hidden": "true", style: { "--wm": heroMask(mark4) } }, h4("img", "", { src: mark4, ...hidden3, onError: () => setBroken(true) }))) : h4("h1", "b-hero__title", null, b.title);
  const sub = b.subtitle ? h4("p", "b-hero__subtitle", null, b.subtitle) : null;
  return h4("header", holder2("hero", b.backdrop), { ...hooks2, ref: ref3 }, layer2(b.backdrop), logo ? h4("img", "b-hero__logo", { src: logo, ...hidden3 }) : null, title3, sub, b.media ? still3(b.media, {}) : null, acts3.length ? h4("div", "bar b-hero__actions", null, ...acts3) : null);
}

// react/src/kinds/hover_card.ts
var import_react46 = __toESM(require_react(), 1);
var toned = (s) => typeof s === "string" ? { text: s, tone: null } : s;
function hoverCard2({ b, hooks: hooks2 }) {
  const cx = (0, import_react46.useContext)(Cx);
  const at5 = (0, import_react46.useRef)(null);
  const pop2 = (0, import_react46.useRef)(null);
  const pv = (0, import_react46.useRef)(null);
  const tap = b.open === "tap";
  const nav3 = !tap && navigates(b.trigger);
  const after = b.dismiss?.after_ms;
  const side2 = b.side;
  (0, import_react46.useLayoutEffect)(() => {
    const t = at5.current, p = pop2.current;
    return t && p ? alive(tap, t, p, after, { side: side2, navigates: nav3, preview: pv.current }) : void 0;
  }, [side2, nav3, tap, after]);
  const said9 = named5(b);
  const hide = () => pop2.current?.hidePopover();
  const s = b.subtitle ? toned(b.subtitle) : null;
  const acts3 = (b.actions ?? []).map((a2, n) => {
    const tap2 = a2.tap;
    const go3 = () => (tap2 ? cx.tap(tap2) : void cx.act({ action: a2.action ?? "", block: b.id, values: a2.values ?? {}, confirm: a2.confirm, form: a2.form }), hide());
    const url2 = urlOf2(tap2);
    return (0, import_react46.createElement)(import_react46.Fragment, { key: n }, act2(a2, "", cx, url2, url2 ? void 0 : go3));
  });
  const sh = shell(tap, b.id ?? said9, cx.screen, said9, b.dismiss);
  const own4 = tap || inert(b.trigger) ? { tabIndex: 0, role: "button", "aria-label": said9 } : {};
  return h4(
    "div",
    "hva",
    hooks2,
    h4("div", "hvt", { ref: at5, ...own4 }, (0, import_react46.createElement)(Block, { b: b.trigger })),
    nav3 ? btn4("\u22EF", "hvp", void 0, void 0, { ref: pv, "aria-label": `Preview ${said9}` }) : null,
    h4(
      "div",
      sh.cls,
      { ref: pop2, ...sh.at },
      h4("span", sh.mark, { "aria-hidden": "true" }),
      head4(b, cx, said9, hide),
      s ? h4("p", `hvs ${s.tone ?? ""}`.trimEnd(), null, ticked3(s.text, cx)) : null,
      ...kids4(b.blocks),
      acts3.length ? h4("div", "bar hvf", null, ...acts3) : null
    )
  );
}
function head4(b, cx, said9, hide) {
  return h4(
    "div",
    "hvh",
    null,
    b.figure ? avatars2(b.figure, b.id ?? said9, cx.locale?.lang === "th") : null,
    b.title ? h4("b", "hvn", null, b.title) : null,
    b.badge ? badge2("hvb", b.badge, cx) : null,
    btn4("\xD7", "hvx", void 0, void 0, { "aria-label": "Close", onClick: hide })
  );
}

// react/src/kinds/images.ts
var import_react47 = __toESM(require_react(), 1);
function images2({ b, hooks: hooks2 }) {
  const cx = (0, import_react47.useContext)(Cx);
  const picture = (i) => {
    if (!linkable(i.src)) return h4("span", "", null, i.alt ?? "");
    const src = i.src.replace(/^[/]/, "");
    return h4("a", "", out(src), h4("img", "", { src, alt: i.alt ?? "", loading: "lazy" }));
  };
  const item6 = (i, n) => h4("figure", "b-images__item", { key: n }, picture(i), ...i.badge ? [" ", badge2("b-images__badge", i.badge, cx)] : [], i.caption ? h4("figcaption", "m b-images__caption", null, i.caption) : null);
  return h4("div", "imgs", hooks2, ...b.items.map(item6));
}

// react/src/kinds/import.ts
var import_react48 = __toESM(require_react(), 1);
function import_2({ b, hooks: hooks2 }) {
  const cx = (0, import_react48.useContext)(Cx);
  const root = (0, import_react48.useRef)(null);
  (0, import_react48.useLayoutEffect)(() => {
    const box6 = root.current;
    if (box6) void Promise.resolve().then(() => (init_import2(), import_exports)).then((m) => m.draw(box6, b, cx));
  }, [b, cx]);
  return h4("section", "im", { ...hooks2, ref: root });
}

// react/src/kinds/keyrow.ts
var import_react49 = __toESM(require_react(), 1);
function keyrow2({ b, hooks: hooks2 }) {
  const cx = (0, import_react49.useContext)(Cx);
  const [ctrl, latch] = (0, import_react49.useState)(false);
  const tap = (key4) => () => {
    if (key4 !== "ctrl") void cx.act({ action: b.action, block: b.id, values: { key: key4, ctrl } });
    latch(key4 === "ctrl" && !ctrl);
  };
  const keys5 = keyrowKeys.map(([label6, key4]) => btn4(label6, "key", void 0, key4 === "ctrl" ? null : b.action, { key: key4, "aria-label": key4, "aria-pressed": key4 === "ctrl" ? String(ctrl) : void 0, onClick: tap(key4) }));
  return h4("div", "keys", hooks2, ...keys5);
}

// react/src/kinds/lines.ts
var import_react50 = __toESM(require_react(), 1);
var drafts = /* @__PURE__ */ new Map();
var timers = /* @__PURE__ */ new Map();
function totals(k) {
  let named7 = false;
  const each = k.b.columns.map((x) => {
    if (k.sums.has(x.name)) return h4("span", "num", null, h4("span", "tk", null, label2(x)), h4("b", "", null, money2(total2(k, x.name), k.scale)));
    const first4 = !named7;
    named7 = true;
    return first4 ? h4("span", "tl", null, "total") : h4("span", "", null);
  });
  return h4("div", "lqt", null, h4("span", "", null), ...each, tools(k) ? h4("span", "", null) : null);
}
var text6 = (v) => typeof v === "string" || typeof v === "number" ? String(v) : "";
function input3(k, r, i, x, bad) {
  const v = r.values[x.name];
  const m = k.sums.has(x.name) ? minor(v, k.scale) : null;
  const put = (e) => {
    r.values[x.name] = e.currentTarget.value;
    k.redraw();
    k.check();
  };
  const own4 = {
    key: `${k.d.gen}:${x.name}`,
    name: `${k.b.name}.${i}.${x.name}`,
    defaultValue: m === null ? text6(v) : money2(m, k.scale),
    "aria-label": `${label2(x)}, line ${i + 1}`,
    "aria-invalid": bad === "err" ? "true" : void 0,
    onChange: put
  };
  if (x.type !== "picker") return h4("input", "", { ...own4, type: "text", autoComplete: "off", placeholder: hint2(x) ?? "", inputMode: num5(k, x) ? "decimal" : "text" });
  const options3 = "options" in x && Array.isArray(x.options) ? x.options.map(String) : [];
  return h4("select", "", own4, ...["", ...options3].map((o) => h4("option", "", { key: o, value: o }, o || (hint2(x) ?? "choose\u2026"))));
}
function box2(k, r, i, x, bad) {
  const rich2 = x.type === "text" && x.rich;
  const second = under2(x);
  const write = (name, value3) => {
    r.values[name] = value3;
    k.redraw();
    k.check();
  };
  const cell5 = () => {
    if (ro(k, x)) return h4("span", "lqv", { "data-row": r.id, "data-cell": x.name }, rich2 ? formatted(shown5(k, r, x), k.cx.locale) : shown5(k, r, x));
    if (!rich2) return input3(k, r, i, x, bad);
    return (0, import_react50.createElement)(Editor, { locale: k.cx.locale, attrs: { name: `${k.b.name}.${i}.${x.name}`, "aria-label": `${label2(x)}, line ${i + 1}`, rows: x.type === "text" && typeof x.lines === "number" ? Math.max(1, x.lines) : 2, "aria-invalid": bad === "err" ? true : void 0, placeholder: hint2(x) ?? "", autoComplete: "off" }, rich: true, value: text6(r.values[x.name]), put: (s) => write(x.name, s) });
  };
  const v = cell5();
  const more = second == null ? null : h4("input", "", { type: "text", name: `${k.b.name}.${i}.${second}`, "aria-label": `${second}, line ${i + 1}`, readOnly: ro(k, x), value: text6(r.values[second]), onChange: (e) => write(second, e.target.value) });
  return h4(rich2 || second ? "div" : "label", `lqc${num5(k, x) ? " num" : ""}${ro(k, x) ? " ro" : ""}${bad ? ` ${bad}` : ""}`, { key: x.name }, h4("span", "lqk", null, label2(x)), v, more);
}
function noted(k, r, i) {
  const put = (e) => {
    r.values["note"] = e.currentTarget.value;
    k.check();
  };
  const f = h4("input", "", { key: `${k.d.gen}:note`, type: "text", autoComplete: "off", name: `${k.b.name}.${i}.note`, defaultValue: text6(r.values["note"]), "aria-label": `Note, line ${i + 1}`, onChange: put });
  return h4("label", "lqc lqnote", null, h4("span", "lqtag", null, "Note"), f);
}
function tail(k, r, i, fold5) {
  const open2 = k.d.open.has(r.id);
  const flip2 = () => {
    if (open2) k.d.open.delete(r.id);
    else k.d.open.add(r.id);
    k.redraw();
  };
  const chev = folds(k, r) ? btn4(open2 ? "\u25BE" : "\u25B8", "lqch", void 0, void 0, { "aria-expanded": String(open2), "aria-controls": fold5, "aria-label": `details, line ${i + 1}`, onClick: flip2 }) : null;
  const acts3 = (r.menu ?? []).map((a2) => ({ ...a2, values: { ...a2.values, row: r.id } }));
  const more = menu2(`row-${r.id}`, "\u22EF", acts3, "lqm", { block: k.b.id, said: `More, line ${i + 1}` });
  const gone2 = () => {
    k.d.rows = drop(k.d.rows, r.id);
    k.change((e) => e.querySelectorAll(".lqx")[i] ?? e.querySelector(".lqa button"));
  };
  const x = fixed2(k) ? null : btn4("\xD7", "lqx", void 0, void 0, { "aria-label": `remove line ${i + 1}`, onClick: gone2 }, k.d.rows.length <= (k.b.min ?? 0));
  return h4("span", "lqo", null, chev, more, x);
}
function line4(k, r, i) {
  const mine = errors(k).filter((e) => e.row === r.id);
  const fold5 = `${k.cx.screen}-${String(k.b.id)}-${r.id}-detail`.replace(/[^\w-]/g, "-");
  const cls = ["lqr", mark(mine), note(r) ? "note" : "", r.parent == null ? "" : "sub"].filter(Boolean).join(" ");
  const cols2 = note(r) ? [noted(k, r, i)] : k.b.columns.map((x) => box2(k, r, i, x, mark(mine, x.name)));
  const row8 = h4("div", cls, { key: r.id, role: "group", "aria-label": `line ${i + 1}` }, h4("i", "lqn", null, String(i + 1)), ...cols2, tools(k) ? tail(k, r, i, fold5) : null);
  const said9 = mine.filter((e) => e.message).map((e, j) => h4("p", e.tone === "warn" ? "lqe warn" : "lqe", { key: `${r.id}:e${j}` }, e.message));
  if (!folds(k, r)) return [row8, ...said9];
  const more = h4("div", "lqd", { key: `${r.id}:d`, id: fold5, hidden: !k.d.open.has(r.id), role: "group", "aria-label": `details, line ${i + 1}` }, ...(k.b.detail ?? []).map((x) => box2(k, r, i, x, "")), ...kids4(r.blocks ?? []));
  return [row8, ...said9, more];
}
function foot(k) {
  const { b, cx } = k;
  const bal = b.balance ? balance(k, b.balance) : null;
  const s = b.submit;
  const note3 = holds2(k, bal?.off === true);
  const send3 = () => {
    if (s) void cx.act({ action: s.action, block: b.id, values: { ...s.values, [b.name]: rows(k) } }).then((ok) => ok && drafts.delete(k.key));
  };
  const go3 = s ? h4("div", "ra", null, note3 ? h4("p", "m lqw", null, `${note3} to ${s.label}`) : null, btn4(s.label, "", void 0, s.action, { onClick: send3 }, Boolean(note3) || s.off === true)) : null;
  const said9 = bal ? h4("p", bal.off ? "lqb off" : "lqb ok", { role: "status" }, bal.say) : null;
  return h4("div", "lqf", null, k.sums.size ? totals(k) : null, said9, go3);
}
function lines4({ b, hooks: hooks2 }) {
  const cx = (0, import_react50.useContext)(Cx);
  const [, redraw] = (0, import_react50.useReducer)((n) => n + 1, 0);
  const focus = (0, import_react50.useRef)(null);
  const root = (0, import_react50.useRef)(null);
  const key4 = `${cx.screen}:${String(b.id)}`;
  const base2 = JSON.stringify(b.items);
  const was = drafts.get(key4);
  const d3 = was?.base === base2 ? was : { base: base2, rows: b.items.map((r) => ({ ...r, values: { ...r.values } })), gen: 0, open: new Set(b.items.filter((r) => r.open).map((r) => r.id)) };
  drafts.set(key4, d3);
  (0, import_react50.useLayoutEffect)(() => {
    const f = focus.current;
    focus.current = null;
    if (f && root.current) f(root.current)?.focus();
  });
  const [saved, edited2] = useAutosave(b.autosave, cx, b.id, () => ({ [b.name]: rows(k) }));
  const check2 = () => {
    edited2();
    const a2 = b.action;
    if (!a2) return;
    clearTimeout(timers.get(key4));
    timers.set(key4, setTimeout(() => void cx.act({ action: a2, block: b.id, values: { [b.name]: rows(k) } }), 400));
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
  const head7 = h4("div", "lqh", { "aria-hidden": "true" }, h4("span", "", null), ...b.columns.map((x) => h4("span", num5(k, x) ? "num" : "", null, label2(x))), tools(k) ? h4("span", "", null) : null);
  const width = (x) => {
    if (k.sums.has(x.name)) return "14ch";
    if (num5(k, x)) return "10ch";
    return x.type === "picker" ? "minmax(0,1.4fr)" : "minmax(0,2fr)";
  };
  const cols2 = ["3ch", ...b.columns.map(width), ...tools(k) ? [d3.rows.some((r) => folds(k, r) || r.menu?.length) ? "auto" : "32px"] : []];
  const adder = fixed2(k) ? null : h4("div", "lqa", null, btn4(b.add ?? "", "", void 0, void 0, { onClick: add }, b.max != null && d3.rows.length >= b.max));
  const loose = errors(k).filter((e) => e.row == null && e.message).map((e, j) => h4("p", e.tone === "warn" ? "lqe warn" : "lqe", { key: `e${j}` }, e.message));
  const empty4 = d3.rows.length ? null : h4("p", "empty", null, b.empty ?? "no lines yet");
  return h4("div", "lq", { ...hooks2, ref: root, style: { "--lq-cols": cols2.join(" ") } }, head7, empty4, ...d3.rows.flatMap((r, i) => line4(k, r, i)), ...loose, adder, foot(k), saved);
}

// react/src/kinds/list.ts
var import_react53 = __toESM(require_react(), 1);
init_windowed();

// react/src/kinds/row/feed.ts
var import_react51 = __toESM(require_react(), 1);
init_tree();
function node3(i, compact) {
  const t = i.tone ?? "mute";
  const svg2 = compact ? null : svgIcon2(i.icon);
  return h4("span", "fdr", null, h4("i", svg2 ? `fdn ${t} ic` : `fdn ${t}`, { role: "img", "aria-label": toneWord(t) }, svg2));
}
function Face2({ a: a2 }) {
  const [broken, setBroken] = (0, import_react51.useState)(false);
  const svg2 = a2.avatar ? null : svgIcon2(a2.icon);
  const img = a2.avatar && linkable(a2.avatar) && !broken;
  const face8 = img ? h4("img", "", { src: a2.avatar, alt: "", onError: () => setBroken(true) }) : svg2 ?? initial(a2.name);
  return h4("span", svg2 ? "fdav ic" : "fdav", { "aria-hidden": "true", style: { "--who": `var(--cat-${hue(a2.name)})` } }, face8);
}
function actor(a2, compact) {
  const name = h4("span", "fdan", null, a2.name);
  return h4("span", "feed-author", null, compact ? null : (0, import_react51.createElement)(Face2, { a: a2 }), name);
}
var meta = (i) => (i.meta ?? []).map((m) => typeof m === "string" ? m : value(m.text)).filter((m) => m !== "").join(" \xB7 ");
function title(i, cx) {
  const t = i.tap;
  if (!t) return h4("span", "fdt", null, i.title ?? "");
  const url2 = urlOf2(t);
  const tap = t.action != null ? { ...t, values: { id: i.id ?? "", ...t.values } } : t;
  const kids5 = [i.title ?? "", h4("span", "fdtc", { "aria-hidden": "true" }, "\u203A")];
  return url2 ? h4("a", "fdt tap", out(url2), ...kids5) : h4("button", "fdt tap", { type: "button", "data-action": sends3(tap), onClick: () => cx.tap(tap) }, ...kids5);
}
function entry(i, compact, open2, flip2, cx) {
  const head7 = h4("div", "fdh", null, i.actor ? actor(i.actor, compact) : null, title(i, cx), i.badge ? tag2("fdbd", i.badge, cx) : null, i.time != null ? h4("span", "fdtm", null, ticked3(i.time, cx)) : null);
  const detail = i.detail ?? [];
  const box6 = detail.length ? h4("div", "fdd", null, h4("button", "fdx", { type: "button", "aria-expanded": String(open2), onClick: flip2 }, svgIcon2("chevron-left"), h4("span", "", null, i.detail_label || "Details")), open2 ? h4("div", "fdp", null, ...kids4(detail)) : null) : null;
  const m = meta(i);
  const main = h4("div", "fdm", null, head7, m && !compact ? h4("div", "fdmt", null, m) : null, i.body ? h4("p", "fdb", null, i.body) : null, box6);
  const at5 = { key: i.id ?? "", "data-block": "row", "data-id": i.id ?? void 0, "data-tone": i.tone ?? void 0, role: "group", "aria-label": named2(i, "row") };
  return h4("div", `fdi ${i.tone ?? "mute"} b b-row`, at5, node3(i, compact), main);
}
function feed2({ b, hooks: hooks2, compact }) {
  const cx = (0, import_react51.useContext)(Cx);
  const [opened3, setOpened] = (0, import_react51.useState)({});
  const isOpen = (i) => opened3[i.id ?? ""] ?? i.open === true;
  const rows5 = b.rows.filter((r) => r.type === "row");
  const list6 = h4("div", b.more != null ? "fdl more" : "fdl", null, ...rows5.map((i) => entry(i, compact, isOpen(i), () => setOpened((o) => ({ ...o, [i.id ?? ""]: !isOpen(i) })), cx)));
  const more = b.more;
  const url2 = typeof more === "string" && linkable(more) ? more : void 0;
  const label6 = "Load earlier\u2026";
  const load = more == null || !url2 && typeof more === "string" ? null : h4(
    "div",
    "fdmo",
    null,
    h4("i", "fdmd", { "aria-hidden": "true" }),
    url2 || typeof more === "string" ? h4("a", "fdmb", out(url2 ?? ""), label6) : h4("button", "fdmb", { type: "button", "data-action": more.action || void 0, onClick: () => void cx.act({ action: more.action, block: b.id, values: { cursor: more.cursor } }) }, label6)
  );
  return h4("div", compact ? "fdw compact" : "fdw", hooks2, list6, load);
}

// react/src/kinds/row/sources.ts
var import_react52 = __toESM(require_react(), 1);
function title2(i, cx) {
  const t = i.tap;
  if (!t) return h4("span", "srct", null, i.title ?? "");
  const url2 = urlOf2(t);
  const tap = t.action != null ? { ...t, values: { id: i.id ?? "", ...t.values } } : t;
  const kids5 = [i.title ?? "", h4("span", "srcx", { "aria-hidden": "true" }, url2 ? "\u2197" : "\u203A")];
  return url2 ? h4("a", "srct tap", out(url2), ...kids5) : h4("button", "srct tap", { type: "button", "data-action": sends3(tap), onClick: () => cx.tap(tap) }, ...kids5);
}
function entry2(i, n, list6, cx) {
  const sub = typeof i.subtitle === "string" ? i.subtitle : value(i.subtitle?.text ?? "");
  return h4(
    "li",
    "srci",
    { key: n, id: list6 ? `${list6}-${n}` : void 0 },
    h4("span", "srcn", { "aria-hidden": "true" }, String(n)),
    h4("div", "srcm", null, title2(i, cx), sub ? h4("span", "srcs", null, sub) : null, i.body ? h4("span", "srcb", null, i.body) : null)
  );
}
function sources2({ b, hooks: hooks2 }) {
  const cx = (0, import_react52.useContext)(Cx);
  const rows5 = b.rows.filter((r) => r.type === "row");
  return h4("div", "srcw", hooks2, h4("ol", "srcl", null, ...rows5.map((r, i) => entry2(r, i + 1, b.id, cx))));
}

// react/src/kinds/list.ts
var rec4 = (v) => typeof v === "object" && v !== null;
var Tiles = (0, import_react53.createContext)([]);
var Across = (0, import_react53.createContext)(false);
function list4(p) {
  if (p.b.style === "feed" && p.b.rows.some((r) => r.type === "row")) return (0, import_react53.createElement)(feed2, { ...p, compact: p.b.density === "compact" });
  if (p.b.style === "sources" && p.b.rows.some((r) => r.type === "row")) return (0, import_react53.createElement)(sources2, p);
  return (0, import_react53.createElement)(!p.b.across && windowed(p.b.virtualize, p.b.rows.length) ? windowedRows : rows3, p);
}
function useReorder(ref3, b, on) {
  const cx = (0, import_react53.useContext)(Cx);
  const act5 = (0, import_react53.useRef)(cx.act);
  act5.current = cx.act;
  (0, import_react53.useLayoutEffect)(() => {
    const l = ref3.current;
    const g = b.reorder;
    if (!l || !g) return;
    const drawn6 = () => Array.from(l.children).filter((e) => e instanceof HTMLElement && !e.classList.contains("vpad"));
    const at5 = (id) => drawn6().find((e) => e.dataset["id"] === id);
    const show3 = (order2) => {
      const d3 = drawn6();
      const gap = d3.length > 1 && d3[0] && d3[1] ? d3[1].offsetTop - d3[0].offsetTop - d3[0].offsetHeight : 0;
      let y = d3[0]?.offsetTop ?? 0;
      for (const e of (order2 ?? []).flatMap((id) => at5(id) ?? [])) {
        e.style.transform = `translateY(${y - e.offsetTop}px)`;
        y += e.offsetHeight + gap;
      }
      if (!order2) d3.forEach((e) => e.style.transform = "");
    };
    const c = { act: (a2) => act5.current({ action: g.action, block: b.id, values: rec4(a2.values) ? a2.values : null }) };
    const added = [];
    for (const r of b.rows) {
      const e = r.id ? at5(r.id) : void 0;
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
  const rows5 = s?.q ? b.rows.filter((r) => hits(said3(r), s.q)) : b.rows;
  const none2 = s?.q && !s.n ? h4("div", "lsm sm", null, fill2(word3(cx, "nomatch"), { q: s.q }), " ", btn4(word3(cx, "clear"), "", void 0, void 0, { onClick: () => cx.put(s.name, "") })) : null;
  const wide2 = Math.max(0, ...b.rows.filter((r) => r.type === "row").map((r) => drawn2(r.figure)));
  const pairs2 = b.style === "pairs";
  const faces2 = wide2 > 1 ? { "--faces": String(wide2) } : void 0;
  const style = pairs2 ? { "--cols": String(Math.min(3, Math.max(1, b.columns ?? 2))) } : faces2;
  return { rows: rows5, none: none2, pairs: pairs2, style };
}
function rows3({ b, hooks: hooks2 }) {
  const cx = (0, import_react53.useContext)(Cx);
  const ref3 = (0, import_react53.useRef)(null);
  (0, import_react53.useEffect)(() => b.across && ref3.current ? scrollFade(ref3.current, "x") : void 0, [b.across]);
  useReorder(ref3, b, []);
  const { rows: rows5, none: none2, pairs: pairs2, style } = shape2(b, cx);
  const empty4 = !b.rows.length && b.empty ? emptyView(b.empty, cx, b.id) : null;
  const across2 = b.across ? "list across" : "list";
  const tiles2 = (0, import_react53.createElement)(Across.Provider, { value: !!b.across }, (0, import_react53.createElement)(Tiles.Provider, { value: rows5 }, ...kids4(rows5)));
  return h4("div", pairs2 ? "list prs" : across2, { ...hooks2, ref: ref3, style }, empty4, tiles2, none2);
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
function windowedRows({ b, hooks: hooks2 }) {
  const cx = (0, import_react53.useContext)(Cx);
  const ref3 = (0, import_react53.useRef)(null);
  const w2 = (0, import_react53.useRef)({ top: 0, view: 0, hs: new Heights(56), go: -1 }).current;
  const [, draw4] = (0, import_react53.useReducer)((n) => n + 1, 0);
  const { rows: rows5, none: none2, pairs: pairs2, style } = shape2(b, cx);
  const key4 = (i) => rows5[i]?.id ?? `#${i}`;
  const tall3 = (i) => w2.hs.of(key4(i));
  const win = span2(rows5.length, tall3, w2.top, viewHeight(w2.view));
  useReorder(ref3, b, [win.start, win.end]);
  (0, import_react53.useLayoutEffect)(() => void (ref3.current && settle2(ref3.current, w2, win, rows5.length, key4, tall3) && draw4()));
  const scroll = () => {
    const l = ref3.current;
    if (!l) return;
    w2.top = l.scrollTop;
    w2.view = l.clientHeight;
    const now2 = span2(rows5.length, tall3, w2.top, w2.view);
    if (now2.start !== win.start || now2.end !== win.end) draw4();
  };
  const keyed3 = (e) => {
    const l = ref3.current, move = MOVES2[e.key];
    const row8 = e.target instanceof Element ? e.target.closest("[data-vi]") : null;
    if (!l || !move || !row8 || row8.parentElement !== l) return;
    e.preventDefault();
    if (!reach(l, w2, win, move(Number(row8.dataset["vi"]), rows5.length - 1, Math.max(1, Math.floor(l.clientHeight / 56))), tall3)) draw4();
  };
  const pad4 = (k, px5) => h4("div", "vpad", { key: k, "aria-hidden": "true", style: { blockSize: `${px5}px` } });
  const shown10 = rows5.slice(win.start, win.end);
  const body7 = (0, import_react53.createElement)(Across.Provider, { value: false }, (0, import_react53.createElement)(Tiles.Provider, { value: shown10 }, ...kids4(shown10)));
  return h4("div", pairs2 ? "list prs" : "list", { ...hooks2, ref: ref3, style, tabIndex: -1, "data-virtual": "true", onScroll: scroll, onKeyDown: keyed3 }, pad4("~top", win.top), body7, pad4("~bottom", win.bottom), none2);
}

// react/src/kinds/message.ts
var import_react54 = __toESM(require_react(), 1);
init_clock();
init_words();
function AutoTraceRail({ tools: tools3 }) {
  const [open2, setOpen] = (0, import_react54.useState)(false);
  const names3 = tools3.map((t) => "name" in t && typeof t.name === "string" ? t.name : "");
  const [lead2, meta2] = autoGroupSummary(names3, tools3.length);
  const full2 = `${lead2}${meta2}`;
  return h4(
    "div",
    "tr-rail",
    null,
    h4(
      "button",
      "tr-head",
      { type: "button", "aria-label": full2, "aria-expanded": String(open2), onClick: () => setOpen((o) => !o) },
      h4("i", "tr-g", { "data-state": "done", "aria-hidden": "true" }, "\u2713"),
      h4("span", "tr-sum", null, lead2, meta2 ? h4("span", "tr-meta", null, meta2) : null),
      h4("span", "tr-chev", { "aria-hidden": "true" }, "\u203A")
    ),
    open2 ? h4("div", "tr-list", null, ...kids4(tools3)) : null
  );
}
var image = (f) => f.src != null && linkable(f.src);
function Doing({ name, a: a2 }) {
  const [, tick5] = (0, import_react54.useState)(0);
  const [said9, setSaid] = (0, import_react54.useState)(null);
  (0, import_react54.useEffect)(() => {
    const t = setInterval(() => tick5((n) => n + 1), 1e3);
    return () => clearInterval(t);
  }, []);
  (0, import_react54.useEffect)(() => {
    const t = setTimeout(() => setSaid(a2.phrase), 1e3);
    return () => clearTimeout(t);
  }, [a2.phrase]);
  const s = secs(a2.since);
  const swept = a2.shimmer !== false;
  return h4(
    "p",
    swept ? "mact msh" : "mact",
    { role: "status", "aria-live": "polite", "aria-atomic": "true", title: a2.shimmer ? a2.phrase : void 0 },
    h4("span", "b-sr", null, said9 === a2.phrase ? `${name}: ${a2.phrase}` : ""),
    h4("span", "maw", null, h4("span", "map", { title: a2.phrase, "aria-hidden": "true" }, a2.phrase), swept ? h4("span", "msw", { "aria-hidden": "true", "data-p": a2.phrase }) : null),
    h4("span", "mat", { "aria-hidden": "true" }, s >= 10 && !a2.shimmer ? `\xB7 ${clock(s)}` : "")
  );
}
var SMILEY = ["M14.5 3.3A9 9 0 1 0 20.7 9.5", "M8.5 14.5a4.5 4.5 0 0 0 7 0", "M9 9.5h.01", "M15 9.5h.01", "M19 2v6", "M16 5h6"];
var seen2 = /* @__PURE__ */ new Map();
function Divider({ b, hooks: hooks2 }) {
  const cx = (0, import_react54.useContext)(Cx);
  const ref3 = (0, import_react54.useRef)(null);
  const tap = b.tap;
  const url2 = urlOf2(tap);
  (0, import_react54.useEffect)(() => {
    const m = ref3.current;
    const more = m?.querySelector(":scope > .dvm");
    const pop2 = more?.nextElementSibling;
    if (m && more && pop2 instanceof HTMLElement) held4(m, () => pop2.showPopover({ source: more }));
  }, []);
  const line7 = (k) => h4("span", "dvl", { key: k, "aria-hidden": "true" });
  const mid = tap ? btn4(`${b.name} \u203A`, "dvt tap", url2, sends3(tap), { "aria-label": b.name, onClick: url2 ? void 0 : () => cx.tap(tap) }) : h4("span", "dvt", null, b.name);
  return h4(
    "article",
    "msg dv",
    { ...hooks2, ref: ref3 },
    line7("a"),
    mid,
    line7("b"),
    menu2("menu", "\u22EF", b.menu ?? [], "dvm", { block: b.id, said: `More: ${b.name}`, bare: true }),
    b.blocks?.length ? h4("div", "mb", null, ...kids4(b.blocks)) : null
  );
}
function file(f, n, tap) {
  const url2 = urlOf2(f.tap);
  const [x, rest] = ext(f.name);
  const shown10 = image(f) ? [h4("img", "", { key: "i", src: f.src, alt: f.name, loading: "lazy" })] : [h4("span", "mfx", { key: "x" }, x), h4("span", "mfn", { key: "n" }, rest)];
  const attrs = { key: n, title: f.name, "aria-label": f.name };
  const cls = image(f) ? "" : "mff";
  if (url2) return h4("a", cls, { ...attrs, ...out(url2) }, ...shown10);
  return h4("button", cls, { ...attrs, type: "button", "data-action": sends3(f.tap), onClick: () => tap(f) }, ...shown10);
}
function box3(files, tap) {
  if (!files.length) return null;
  const images3 = files.filter(image);
  const one = (f, n) => file(f, n, tap);
  return h4("div", "mf b-message__files", null, images3.length ? h4("div", "mfi", null, ...images3.map(one)) : null, ...files.filter((f) => !image(f)).map(one));
}
function face5(b, attrs) {
  const group3 = b.look === "group";
  if (b.role === "system" || b.role === "owner") return null;
  if (group3) return h4("span", "gav", attrs, initial(b.name));
  if (b.avatar != null && linkable(b.avatar)) return h4("img", "mav b-message__avatar", { ...attrs, src: b.avatar, alt: "" });
  return h4("span", "mav ini", { ...attrs, "data-face": faceName(null, b.name) }, initial(b.name));
}
function head5(b, th3) {
  const group3 = b.look === "group";
  if (b.activity?.shimmer || b.role === "owner") return null;
  const asks2 = b.mood === "needs-you" ? h4("span", "b-sr", null, words["asks"]?.[th3 ? 1 : 0] ?? "") : null;
  return h4("div", "mh", null, h4("span", "mn b-message__name", null, b.name, asks2), group3 ? null : h4("span", "mr", null, roleWord(b.role)), b.time ? h4("time", "mt", null, b.time) : null);
}
function chip2(r, was, live3, send3) {
  const before2 = was?.get(r.emoji);
  const moved7 = was == null ? "" : before2 == null ? " pop" : r.count > before2 ? " up" : "";
  const pill4 = h4("span", "rxpill", null, r.mine ? h4("span", "rxm", { "aria-hidden": "true" }, "\u2713") : null, h4("span", "rxe", null, r.emoji), h4("span", "rxn", null, counted(r.count)));
  const k = { key: r.emoji, "aria-label": reactionName(r) };
  return live3 ? h4("button", `rxc${r.mine ? " mine" : ""}${moved7}`, { ...k, type: "button", "aria-pressed": String(!!r.mine), onClick: () => send3(r.emoji, !r.mine) }, pill4) : h4("span", `rxc${r.mine ? " mine" : ""}`, { ...k, role: "img" }, pill4);
}
var smiley = () => h4("svg", "rxi", { viewBox: "0 0 24 24", "aria-hidden": "true" }, ...SMILEY.map((d3) => h4("path", "", { key: d3, d: d3 })));
function messageBlocks(b) {
  const blocks3 = b.blocks ?? [];
  return messageRuns(blocks3, isSettledTool).flatMap(([start2, end, grouped3]) => {
    const slice = blocks3.slice(start2, end);
    if (!grouped3) return kids4(slice);
    const first4 = slice[0];
    const tag3 = first4 && "id" in first4 && first4.id ? String(first4.id) : String(start2);
    return [(0, import_react54.createElement)(AutoTraceRail, { key: `trace:${b.id ?? ""}:${tag3}`, tools: slice })];
  });
}
function body2(b, attached, owner) {
  const parts2 = [...messageBlocks(b), owner ? null : attached, b.activity ? (0, import_react54.createElement)(Doing, { name: b.name, a: b.activity }) : null];
  const time3 = owner && b.time && !b.activity?.shimmer ? h4("time", "mt", null, b.time) : null;
  return [h4("div", "mb", null, ...parts2), owner ? attached : null, time3];
}
function Said({ b, hooks: hooks2 }) {
  const cx = (0, import_react54.useContext)(Cx);
  const key4 = `${cx.screen}:${String(b.id)}`;
  const arriving2 = useArrival(key4, b.role !== "system" && !!b.arriving);
  const moved7 = useMood(b.mood, { "aria-hidden": "true", "data-arriving": arriving2 });
  const ref3 = (0, import_react54.useRef)(null);
  const add = (0, import_react54.useRef)(null);
  const [list6, setList] = (0, import_react54.useState)(() => shownReactions(b.reactions));
  const raw = (0, import_react54.useRef)(b.reactions);
  (0, import_react54.useEffect)(() => {
    if (raw.current === b.reactions) return;
    raw.current = b.reactions;
    setList(shownReactions(b.reactions));
  }, [b.reactions]);
  const was = seen2.get(key4);
  (0, import_react54.useEffect)(() => void seen2.set(key4, new Map(list6.map((r) => [r.emoji, r.count]))), [key4, list6]);
  const action = b.react ?? null;
  const send3 = (emoji, on) => {
    if (!action) return;
    const before2 = list6;
    setList(reacted(list6, emoji, on));
    void cx.act({ action, block: b.id, values: { emoji, on } }).then((ok) => ok || setList(before2));
  };
  const opener4 = () => {
    const m = ref3.current;
    return (add.current?.isConnected && list6.length ? add.current : m?.querySelector(":scope > .mmo")) ?? m;
  };
  const open2 = (o) => {
    const m = ref3.current;
    if (m && o) picker2(m, o, { mine: (e) => list6.some((r) => r.emoji === e && !!r.mine), pick: (e) => send3(e, true) });
  };
  const openRef = (0, import_react54.useRef)(open2);
  openRef.current = open2;
  (0, import_react54.useEffect)(() => {
    const mb = ref3.current?.querySelector(":scope > .mb");
    if (mb && action) held4(mb, () => openRef.current(opener4()));
  }, []);
  const group3 = b.look === "group";
  const shimmer = !!b.activity?.shimmer;
  const cls = ["msg", group3 ? "grp" : "", shimmer ? "shimmer" : ""].filter(Boolean).join(" ");
  const style = group3 ? { "--who": `var(--cat-${hue(b.name, b.color)})` } : void 0;
  const live3 = action != null;
  const plus2 = live3 ? h4("button", "rxc rxa", { key: "add", ref: add, type: "button", "aria-label": "Add reaction", "aria-haspopup": "dialog", "aria-expanded": "false", onClick: () => open2(add.current) }, h4("span", "rxpill", null, smiley())) : null;
  const rx = b.role !== "system" && (b.reactions || b.react) ? h4("div", "rxr", { role: "group", "aria-label": "Reactions", hidden: list6.length ? void 0 : true }, ...list6.map((r) => chip2(r, was, live3, send3)), list6.length ? plus2 : null) : null;
  const more = b.role === "system" ? null : menu2("menu", "\u22EF", b.menu ?? [], "mmo", { block: b.id, said: `More: ${b.name}`, bare: true, first: b.react ? { label: "Add reaction\u2026", go: () => open2(opener4()) } : void 0 });
  const merged2 = { ...hooks2, ref: ref3, style, className: [hooks2.className, cls].filter(Boolean).join(" ") };
  const attached = box3(b.files ?? [], (f) => cx.tap(f.tap));
  return h4("article", "", merged2, face5(b, moved7), head5(b, cx.locale.lang === "th"), ...body2(b, attached, b.role === "owner" && !group3), rx, more);
}
function message2({ b, hooks: hooks2 }) {
  return b.role === "system" && !b.activity ? (0, import_react54.createElement)(Divider, { b, hooks: hooks2 }) : (0, import_react54.createElement)(Said, { b, hooks: hooks2 });
}

// react/src/kinds/modal.ts
var import_react55 = __toESM(require_react(), 1);
function body3(b) {
  const cols2 = split(b);
  if (!cols2) return kids4(b.blocks);
  const [start2, main, end] = cols2;
  const col = (cls, bs) => bs.length ? h4("div", cls, null, ...kids4(bs)) : null;
  return [h4("div", "mdq", null, col("mdq-s", start2), h4("div", "mdq-m", null, ...kids4(main)), col("mdq-e", end))];
}
function modal3({ b, hooks: hooks2 }) {
  const cx = (0, import_react55.useContext)(Cx);
  const d3 = (0, import_react55.useRef)(null);
  const send3 = (0, import_react55.useRef)(cx.act);
  send3.current = cx.act;
  const now2 = (0, import_react55.useRef)(b);
  now2.current = b;
  const v = variant(b);
  (0, import_react55.useLayoutEffect)(() => {
    const e = d3.current;
    return e ? framed(e, now2.current, { done: (a2) => send3.current(a2), now: () => now2.current }) : void 0;
  }, [b.id, v, moves(b), swipes(b)]);
  const mid = `${b.id ?? "modal"}-m`;
  const own4 = { tabIndex: -1, ...v === "tool" ? { role: "dialog" } : { role: v === "alert" ? "alertdialog" : "dialog", "aria-modal": "true", "aria-describedby": v === "alert" && b.message ? mid : void 0 } };
  const ok = b.ok ?? b.done?.label ?? (v === "alert" ? "ok" : null);
  const cancel = ok != null || v === "alert" ? b.cancel : null;
  const acts3 = (b.actions ?? []).map((a2) => {
    const tap = a2.tap;
    const go3 = tap ? () => cx.tap(tap) : () => void cx.act({ action: a2.action ?? "", block: b.id, values: a2.values ?? {}, confirm: a2.confirm, form: a2.form });
    const url2 = urlOf2(tap);
    return act2(a2, "mda", cx, url2, url2 ? void 0 : go3);
  });
  const head7 = v === "alert" ? h4("header", "mdh", null, h4("span", "mdt", null, b.title)) : h4(
    "header",
    "mdh",
    null,
    moves(b) ? h4("span", "mdg", { "aria-hidden": "true" }, "\u22EE\u22EE") : null,
    h4("span", "mdt", moves(b) ? { tabIndex: 0, "aria-roledescription": "movable heading" } : null, b.title),
    b.meta ? h4("span", "mdu", null, b.meta) : null,
    ...acts3,
    v === "tool" ? btn4("\u2013", "mdn", void 0, void 0, { "aria-label": "minimise" }) : null,
    btn4("\xD7", "mdx", void 0, void 0, { "aria-label": "close" })
  );
  const stv = toneVar(b.status?.tone);
  const status3 = b.status ? h4("span", `sbl ${b.status.tone ?? ""}`.trim(), null, h4("i", "sbd", stv ? { style: { "--tc": stv } } : null), ticked3(b.status.text, cx)) : null;
  const foot3 = cancel != null || ok != null || status3 ? h4("footer", "mdf", null, status3, cancel != null ? btn4(cancel, "mdc", void 0, void 0, {}) : null, ok != null ? btn4(ok, `mdo${b.destructive ? " bad" : ""}`, void 0, b.done?.action, {}, doneOff(b, cx.state)) : null) : null;
  return h4(
    "dialog",
    boxed(b),
    { ...hooks2, ...own4, "aria-busy": b.busy ? "true" : void 0, ref: d3 },
    swipes(b) ? h4("div", "mdk", { role: "button", tabIndex: 0, "aria-label": "close" }) : null,
    head7,
    h4("div", "mdb", null, b.message ? h4("p", "mdm", { id: mid }, b.message) : null, ...body3(b)),
    foot3,
    v === "tool" ? h4("span", "mdz", { role: "slider", tabIndex: 0, "aria-label": "resize", "aria-valuemin": "280", "aria-valuenow": "360", "aria-valuetext": "360 by 440" }) : null,
    v === "tool" ? h4("span", "mde", { "aria-hidden": "true" }) : null
  );
}

// react/src/kinds/nav.ts
var import_react58 = __toESM(require_react(), 1);

// react/src/kinds/sidebar.ts
var import_react56 = __toESM(require_react(), 1);
var shelf = () => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};
var kept4 = {
  get: (k) => shelf()?.getItem(k) ?? null,
  put: (k, v) => {
    if (v === null) shelf()?.removeItem(k);
    else shelf()?.setItem(k, v);
  }
};
var badge3 = (b) => {
  if (!b) return null;
  const [shown10, said9] = sideCount(b);
  const tv = toneVar(b.tone);
  return h4("span", b.tone ? `tag ${b.tone}` : "tag", tv ? { style: { "--tc": tv } } : null, h4("span", "", { "aria-hidden": "true" }, shown10), h4("span", "b-sr", null, said9));
};
var icon2 = (l) => {
  if (l.image) return h4("img", "sdi", { src: l.image, alt: "", "aria-hidden": "true" });
  const line7 = svgIcon2(l.icon, "sdi");
  if (line7) return line7;
  const [g, initials] = sideIcon(l);
  return h4("i", initials ? "sdi av" : "sdi", { "aria-hidden": "true" }, g);
};
var muted2 = (l, cx) => {
  const m = "muted" in l ? l.muted : null;
  if (!m) return null;
  const tap = m.tap;
  const url2 = urlOf2(tap);
  const own4 = { "aria-label": word(cx.locale.lang, "unavailable", { label: l.label }), "data-action": sends3(tap) || void 0 };
  return url2 ? ["a", { ...own4, href: url2 }] : ["button", { ...own4, type: "button", onClick: tap ? () => cx.tap(tap) : void 0 }];
};
var link2 = (l, child, cx, cls = "sdk") => {
  const m = muted2(l, cx);
  const kids5 = [child ? null : icon2(l), h4("span", "sdl", null, l.label), badge3(l.badge)];
  if (m) return h4(m[0], `${cls} muted`, { ...m[1], "aria-current": l.current ? "page" : void 0, title: l.label }, ...kids5);
  return h4(
    linkable(l.href ?? "") ? "a" : "span",
    cls,
    { href: linkable(l.href ?? "") ? l.href ?? void 0 : void 0, "aria-current": l.current ? "page" : void 0, title: l.label },
    ...kids5
  );
};
function parent(l, id, cx) {
  const kids5 = l.children ?? [];
  const inner = kids5.some((k) => k.current);
  const open2 = l.open === true || inner;
  return [
    h4("button", inner ? "sdk in" : "sdk", { key: "b", type: "button", "aria-controls": id, "aria-expanded": String(open2), title: l.label }, icon2(l), h4("span", "sdl", null, l.label), badge3(l.badge), h4("i", "sdc", { "aria-hidden": "true" }, "\u25B8")),
    h4("ul", "sdsub", { key: "u", id, hidden: !open2 || void 0 }, ...kids5.map((k) => h4("li", "", null, link2(k, true, cx))))
  ];
}
var button4 = (cls, name, ...text8) => h4("button", cls, { type: "button", "aria-label": name }, ...text8.map((t) => h4("span", "", null, t)));
var groupList = (b, id, cx) => b.groups.flatMap(
  (g, gi) => g.links.length ? [
    h4(
      "section",
      "sdgr",
      { "aria-labelledby": g.title ? `${id}-t${gi}` : void 0 },
      g.title ? h4("h3", "sdgt", { id: `${id}-t${gi}` }, g.title) : null,
      h4("ul", "", null, ...g.links.map((l, li2) => h4("li", "", null, ...l.children ? parent(l, `${id}-g${gi}-${li2}`, cx) : [link2(l, false, cx)])))
    )
  ] : []
);
function runGo(where, b, cx) {
  if (typeof where === "string") location.assign(where);
  else if (where && typeof where === "object") {
    const k = actionOf(where);
    if (k !== void 0 && cx.v.acts.has(k)) return;
    const url2 = urlOf2(where.tap);
    if (url2) location.assign(url2);
    else if (where.tap) {
      haptic(where.haptic);
      cx.tap(where.tap);
    } else void cx.act({ action: where.action ?? "", block: b.id, values: where.values, confirm: where.confirm, haptic: where.haptic, form: where.form });
  }
}
function sidebar2({ b, hooks: hooks2 }) {
  const cx = (0, import_react56.useContext)(Cx);
  const lang = cx.locale.lang;
  const ref3 = (0, import_react56.useRef)(null);
  const [only, setOnly] = (0, import_react56.useState)();
  const id = `sd-${b.id ?? "side"}`;
  const { tabs, more, here } = sideTabs(b);
  const parents = (0, import_react56.useRef)(/* @__PURE__ */ new Map());
  const show3 = (0, import_react56.useRef)((by) => setOnly(by ? parents.current.get(by.title) ?? null : void 0));
  (0, import_react56.useLayoutEffect)(() => ref3.current ? behave(ref3.current, `sidebar-pin:${b.id ?? "side"}`, kept4, b.pinned === true, show3.current, void 0, lang) : void 0, [b, lang]);
  const open2 = only === void 0 ? null : sideSheet(b, only, [], "More", cx.v.acts);
  (0, import_react56.useLayoutEffect)(() => {
    if (open2?.here) ref3.current?.querySelector(`dialog [data-id="${CSS.escape(open2.here)}"]`)?.setAttribute("aria-current", "page");
  });
  const go3 = (t) => {
    const at5 = t.values?.["at"];
    runGo(typeof at5 === "number" ? open2?.to[at5] : void 0, b, cx);
  };
  const opener4 = (cls, name, ...inner) => h4("button", cls, { type: "button", title: name, "aria-label": name, "aria-haspopup": "dialog", "aria-expanded": "false" }, ...inner);
  parents.current.clear();
  const tab = (l) => {
    const has2 = "children" in l && !!l.children || "menu" in l && !!l.menu?.length;
    if (!has2) return link2(l, false, cx);
    const inner = "children" in l && l.children?.some((k) => k.current);
    parents.current.set(l.label, l);
    return opener4(inner ? "sdk sdm in" : "sdk sdm", l.label, icon2(l), h4("span", "sdl", null, l.label), badge3(l.badge));
  };
  const groups3 = groupList(b, id, cx);
  const phone2 = b.phone === "drawer";
  const foot3 = b.footer?.length ? h4("div", "sdf", null, h4("ul", "", null, ...b.footer.map((l, fi) => h4("li", "", null, l.menu?.length ? menu2(`foot-${fi}`, l.label, l.menu, "sdk", { block: b.id, title: l.label, kids: [icon2(l), h4("span", "sdl", null, l.label), badge3(l.badge)] }) : link2(l, false, cx))))) : null;
  return h4(
    "div",
    "sd",
    { ...hooks2, ref: ref3, "data-phone": b.phone === "tabs" ? void 0 : b.phone ?? void 0 },
    phone2 ? null : h4("ul", "sdtb", null, ...tabs.map((l) => h4("li", "", null, tab(l))), more ? h4("li", "", null, opener4(here ? "sdk sdm in" : "sdk sdm", "More", h4("i", "sdi", { "aria-hidden": "true" }, "\u2022\u2022\u2022"), h4("span", "sdl", null, "More"))) : null),
    h4(
      "div",
      "sdp",
      { id, ...asDrawer2(phone2, id) },
      h4("div", "sdh", null, b.brand ? link2(b.brand, false, cx, "sdk sdb") : null, button4("sdpin", word(lang, "pinSide"), word(lang, "pin"), word(lang, "unpin"))),
      h4("div", "sdg", null, ...groups3.length ? groups3 : [h4("p", "empty", null, b.empty ?? "No pages yet")]),
      foot3
    ),
    open2 ? (0, import_react56.createElement)(Cx.Provider, { value: { ...cx, tap: go3 } }, ...kids4([{ type: "sheet", ...open2.sheet }])) : null
  );
}

// react/src/kinds/nav/trail.ts
var import_react57 = __toESM(require_react(), 1);
function level(i, cls, cx, more = {}) {
  const tap = i.tap;
  const url2 = urlOf2(tap);
  const kids5 = [svgIcon2(i.icon, "cri"), h4("span", "crt", null, i.label)];
  more = { title: i.label, ...more };
  if (!tap) return h4("span", cls, more, ...kids5);
  if (url2) return h4("a", cls, { ...more, ...out(url2) }, ...kids5);
  return h4("button", cls, { type: "button", "data-action": sends3(tap), ...more, onClick: () => cx.tap(tap) }, ...kids5);
}
var current = (i) => h4("span", "crc", { "aria-current": "page", title: i.label }, h4("span", "crt", null, i.label));
function Menu2({ items: items2, folded: folded3 }) {
  const cx = (0, import_react57.useContext)(Cx);
  const [open2, setOpen] = (0, import_react57.useState)(false);
  const d3 = (0, import_react57.useRef)(null);
  const sum = (0, import_react57.useRef)(null);
  const shut5 = () => {
    if (d3.current) d3.current.open = false;
    sum.current?.focus();
  };
  (0, import_react57.useEffect)(() => {
    if (!open2) return;
    const away2 = (e) => e.target instanceof Node && d3.current && !d3.current.contains(e.target) && (d3.current.open = false);
    document.addEventListener("pointerdown", away2);
    return () => document.removeEventListener("pointerdown", away2);
  }, [open2]);
  const keyed3 = (e) => {
    const all = Array.from(d3.current?.querySelectorAll(".cro") ?? []);
    const at5 = all.findIndex((x) => x === document.activeElement);
    const to2 = crumbStep(e.key, at5, all.length);
    if (e.key === "Escape" && open2) shut5();
    else if (to2 >= 0 && open2) all[to2]?.focus();
    else return;
    e.preventDefault();
  };
  const picked4 = (e) => e.target instanceof Element && e.target.closest(".cro") && shut5();
  const list6 = folded3.flatMap((n) => items2[n] ? [level(items2[n], "cro", cx, { key: n, role: "menuitem" })] : []);
  return h4(
    "details",
    "crm",
    { ref: d3, onToggle: () => setOpen(d3.current?.open === true), onKeyDown: keyed3 },
    h4("summary", "crk", { ref: sum, "aria-label": `${folded3.length} more levels`, "aria-haspopup": "menu", "aria-expanded": String(open2) }, "\u2026"),
    h4("div", "crd", { role: "menu", onClick: picked4 }, ...list6)
  );
}
function trail2({ b, hooks: hooks2 }) {
  const cx = (0, import_react57.useContext)(Cx);
  const items2 = b.items ?? [];
  const last = items2[items2.length - 1];
  if (!last) return h4("nav", "crb", hooks2);
  const before2 = items2.slice(0, -1);
  const trail4 = crumbTrail(b);
  const menu5 = (folded3) => (0, import_react57.createElement)(Menu2, { items: items2, folded: folded3 });
  const slot2 = (n) => {
    if (n == null) return menu5(trail4.folded);
    const i = before2[n];
    return i ? level(i, "crk", cx) : current(last);
  };
  const shown10 = trail4.shown.map((n, k) => h4("li", "", { key: k }, slot2(n)));
  const back2 = [...before2].reverse().find((i) => i.tap != null);
  return h4(
    "nav",
    "crb",
    hooks2,
    h4("ol", "crl", null, ...shown10),
    h4("div", "crp", null, back2 ? level(back2, "crk crx", cx, { "aria-label": `Back to ${back2.label}` }) : null, items2.length >= 3 ? menu5(before2.map((_, n) => n)) : null, current(last))
  );
}

// react/src/kinds/nav.ts
var badge4 = (l) => {
  if (!l.badge) return null;
  const [shown10, said9] = sideCount(l.badge);
  const tv = toneVar(l.badge.tone);
  return h4("span", l.badge.tone ? `tag ${l.badge.tone}` : "tag", tv ? { style: { "--tc": tv } } : null, h4("span", "", { "aria-hidden": "true" }, shown10), h4("span", "b-sr", null, said9));
};
var link3 = (l, cls = "") => h4(
  linkable(l.href ?? "") ? "a" : "span",
  cls,
  { href: linkable(l.href ?? "") ? l.href ?? void 0 : void 0, "aria-current": l.current ? "page" : void 0 },
  svgIcon2(l.icon) ?? (l.icon ? h4("i", "", { "aria-hidden": "true" }, l.icon) : null),
  l.label,
  badge4(l)
);
function nav2({ b, hooks: hooks2 }) {
  if (b.variant === "trail") return (0, import_react58.createElement)(trail2, { b, hooks: hooks2 });
  if (b.variant !== "bar") return (0, import_react58.createElement)(sidebar2, { b, hooks: hooks2 });
  const links = [...b.groups.flatMap((g) => g.links), ...b.footer ?? []];
  return h4("nav", "nav", hooks2, b.brand ? link3(b.brand, "brand") : null, ...links.map((l) => link3(l)));
}

// react/src/kinds/pages.ts
var import_react59 = __toESM(require_react(), 1);
var key3 = (label6, name) => h4("button", "", { type: "button", "aria-label": name }, h4("span", "", null, label6));
function pages2({ b, hooks: hooks2 }) {
  const root = (0, import_react59.useRef)(null);
  const a2 = typeof document === "undefined" ? null : document.activeElement;
  const had = a2 && root.current?.contains(a2) ? a2.getAttribute("aria-label") : null;
  (0, import_react59.useLayoutEffect)(() => void (root.current && paging(root.current, b, had)), [b]);
  const [title3, n] = [b.title || "Document", b.pages.length];
  const wide2 = Math.max(1, ...b.pages.map((p) => p.width));
  const bar6 = n ? [key3("\u2039", "previous page"), key3("\u203A", "next page"), h4("i", "", null), key3("\u2212", "zoom out"), key3("fit", "fit to width"), key3("+", "zoom in")] : [];
  if (b.file && linkable(b.file)) bar6.push(...n ? [h4("i", "", null)] : [], btn4("pdf", "", b.file, void 0, { "aria-label": `download ${title3} as PDF` }));
  const sheet7 = (p, i) => h4("figure", "dc", { style: { "--pw": p.width / wide2, "--a": `${p.width} / ${p.height}` } }, h4("img", "", { loading: "lazy", alt: `Page ${i + 1} of ${n}. ${p.alt}`, width: p.width, height: p.height, src: linkable(p.src) ? p.src : "" }));
  const body7 = n ? h4("div", "dcw", { role: "region", "aria-label": `${title3}, ${n} pages`, tabIndex: 0 }, h4("div", "dck", null, ...b.pages.map(sheet7))) : h4("div", "dce", null, "No pages yet");
  const head7 = h4("div", "dch", null, h4("b", "dct", null, title3), h4("span", "dcc", null, n ? null : "no pages"), bar6.length ? h4("div", "dcb", null, ...bar6) : null);
  return h4("section", "dcs", { ...hooks2, ref: root }, (0, import_react59.createElement)(import_react59.Fragment, { key: JSON.stringify(b) }, head7, b.note ? h4("p", "dcn", null, b.note) : null, body7));
}

// react/src/kinds/pagination.ts
var import_react60 = __toESM(require_react(), 1);
function pagination2({ b, hooks: hooks2 }) {
  const cx = (0, import_react60.useContext)(Cx);
  const start2 = () => ({ page: b.page, size: pageSize(b), sized: b.per_page != null });
  const [at5, setAt] = (0, import_react60.useState)(start2);
  (0, import_react60.useEffect)(() => setAt(start2()), [b.page, b.per_page]);
  const nav3 = (0, import_react60.useRef)(null);
  const had = (0, import_react60.useRef)(null);
  (0, import_react60.useLayoutEffect)(() => {
    const label6 = had.current;
    had.current = null;
    if (label6 == null || !nav3.current) return;
    const same6 = Array.from(nav3.current.querySelectorAll("[aria-label]")).filter((x) => !x.matches(":disabled"));
    (same6.find((x) => x.getAttribute("aria-label") === label6) ?? same6.find((x) => x.classList.contains("pnb")))?.focus();
  }, [at5]);
  const set = (to2) => {
    const f = document.activeElement;
    had.current = f instanceof HTMLElement && nav3.current?.contains(f) ? f.getAttribute("aria-label") : null;
    setAt(to2);
    if (b.name) cx.put(b.name, to2.page);
  };
  const send3 = (to2) => {
    if (b.tap) return cx.tap(pageFilled(b.tap, to2.page, to2.size));
    if (b.action) return void cx.act({ action: b.action, block: b.id, values: { ...b.values, page: to2.page, ...to2.sized ? { per_page: to2.size } : {} } });
    set(to2);
  };
  const p = { page: at5.page, pages: b.pages ?? null, total: b.total ?? null, per_page: at5.size };
  const [cur, n] = [pageAt(p), pageCount(p)];
  const go3 = (page) => ({ ...at5, page });
  const link4 = (to2, cls, label6, text8) => {
    const tap = b.tap ? pageFilled(b.tap, to2.page, to2.size) : null;
    const url2 = urlOf2(tap);
    if (url2) return h4("a", cls, { "aria-label": label6, ...out(url2) }, text8);
    return h4("button", cls, { type: "button", "aria-label": label6, "data-action": tap ? sends3(tap) : b.action ?? void 0, onClick: () => send3(to2) }, text8);
  };
  const step7 = (to2, label6, text8) => to2 ? link4(to2, "pnb", label6, text8) : h4("button", "pnb", { type: "button", "aria-label": label6, disabled: true }, text8);
  const slots2 = pageWindow(cur, n).map((k, i) => {
    if (k == null) return h4("li", "pnz", { key: `g${i}`, "aria-hidden": "true" }, "\u2026");
    return h4("li", "", { key: k }, k === cur ? h4("span", "pnp", { "aria-current": "page" }, String(k)) : link4(go3(k), "pnp", `Page ${k}`, String(k)));
  });
  const sizes = b.sizes ?? [];
  const pick3 = sizes.length ? h4(
    "label",
    "pns",
    null,
    h4("span", "", null, "Per page"),
    h4("select", "", { name: "per_page", defaultValue: String(at5.size), onChange: (e) => send3({ page: 1, size: Number(e.target.value), sized: true }) }, ...sizes.map((s) => h4("option", "", { key: s, value: String(s) }, String(s))))
  ) : null;
  return h4(
    "nav",
    "pnv",
    { ...hooks2, ref: nav3 },
    h4("span", "pnr", null, pageRange(p)),
    h4("div", "pnl", null, step7(cur > 1 ? go3(cur - 1) : null, "Previous page", "\u2039"), h4("ol", "pnn", null, ...slots2), h4("span", "pno", null, pageOf(p)), step7(cur < n ? go3(cur + 1) : null, "Next page", "\u203A")),
    pick3
  );
}

// react/src/kinds/prose.ts
var import_react61 = __toESM(require_react(), 1);
function rhythmAttrs(rhythm) {
  const { preset, vars: vars4 } = proseRhythm(rhythm);
  if (!preset && !vars4) return null;
  return { ...preset ? { "data-rhythm": preset } : null, ...vars4 ? { style: vars4 } : null };
}
var MARKS = [["code", "code"], ["i", "italic"], ["b", "bold"], ["s", "strike"]];
var leaf = (s) => s.image != null && linkable(s.image) ? h4("img", "pimg", { src: s.image, alt: s.text, loading: "lazy" }) : s.text;
var linked = {
  onClick: (e) => (e.preventDefault(), citeJump(e.currentTarget)),
  onPointerEnter: (e) => citePeek(e.currentTarget),
  onFocus: (e) => citePeek(e.currentTarget),
  onPointerLeave: citeUnpeek,
  onBlur: citeUnpeek,
  onKeyDown: (e) => e.key === "Escape" && citeUnpeek()
};
var pill2 = (n, src) => src ? h4("a", "pcite", { href: `#${src}-${n}`, role: "doc-noteref", "aria-label": `Source ${n}`, ...linked }, String(n)) : h4("span", "pcite", { role: "doc-noteref", "aria-label": `Source ${n}` }, String(n));
var spans = (ss, src) => ss.map((s) => {
  if (s.cite != null) return pill2(s.cite, src);
  if (s.check != null) return h4("input", "", { type: "checkbox", checked: s.check, disabled: true, readOnly: true });
  if (s.kbd?.length) return kbds2(s.kbd, false, s.text || void 0);
  let n = leaf(s);
  for (const [tag3, k] of MARKS) if (s[k]) n = h4(tag3, "", null, n);
  return s.link != null && linkable(s.link) ? h4("a", "", { href: s.link }, n) : n;
});
var li = (i, src) => i[0]?.check != null ? h4("li", "task", null, h4("label", "", null, ...spans(i, src))) : h4("li", "", null, ...spans(i, src));
function list5(p, src) {
  const depth = p.depth ? { "data-depth": String(p.depth) } : null;
  const start2 = p.ordered && p.start != null ? { start: p.start } : null;
  return h4(p.ordered ? "ol" : "ul", "", { ...start2, ...depth }, ...p.items.map((i) => li(i, src)));
}
var cell3 = (tag3, align, ss, src) => h4(tag3, "", align != null && align !== "auto" ? { "data-align": align } : null, ...spans(ss, src));
function table4(p, src) {
  const row8 = (tag3, cells) => h4("tr", "", null, ...cells.map((c, i) => cell3(tag3, p.align?.[i], c, src)));
  return h4("div", "ptable", null, h4("table", "", null, h4("thead", "", null, row8("th", p.head)), h4("tbody", "", null, ...p.rows.map((r) => row8("td", r)))));
}
function code(p, th3, streaming, block) {
  const numbered = p.first != null || p.line != null || p.mark != null;
  return (0, import_react61.createElement)(CodeBox, {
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
      return h4(`h${Math.min(6, Math.max(1, p.level))}`, "", null, ...spans(p.spans, src));
    case "para":
      return h4("p", "", null, ...spans(p.spans, src));
    case "quote":
      return h4("blockquote", "", null, ...spans(p.spans, src));
    case "list":
      return list5(p, src);
    case "table":
      return table4(p, src);
    case "code":
      return code(p, th3, streaming, block);
    case "rule":
      return h4("hr", "", null);
  }
}
var PartView = (0, import_react61.memo)(function PartView2({ p, th: th3, streaming, src, block }) {
  return part2(p, th3, streaming, src, block);
});
function prose2({ b, hooks: hooks2 }) {
  const th3 = (0, import_react61.useContext)(Cx).locale.lang === "th";
  const streaming = !!b.streaming;
  const attrs = { ...hooks2, ...rhythmAttrs(b.rhythm), ...streaming ? { "aria-busy": "true" } : null };
  return h4("div", "prose", attrs, ...(b.parts ?? []).map((p, i) => (0, import_react61.createElement)(PartView, { key: i, p, th: th3, streaming, src: b.sources, block: b.id })));
}

// react/src/kinds/row.ts
var import_react66 = __toESM(require_react(), 1);
init_words();

// react/src/peek.ts
var import_react62 = __toESM(require_react(), 1);
function Peek({ b, from, done: done2 }) {
  const cx = (0, import_react62.useContext)(Cx);
  const d3 = (0, import_react62.useRef)(null);
  const m = (0, import_react62.useRef)(null);
  (0, import_react62.useEffect)(() => {
    d3.current?.showModal();
    d3.current?.querySelector(".pkp,[role=menuitem]")?.focus();
  }, []);
  (0, import_react62.useEffect)(() => {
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
  const fig = b.figure?.avatars?.length ? avatars2(b.figure, `${cx.screen}:${String(b.id)}:peek`, cx.locale.lang === "th") : null;
  const head7 = h4("div", "pkh", null, fig, h4("span", "pkt", null, title3), b.value != null ? h4("span", "pkv", null, ticked3(b.value, cx)) : null);
  const keys5 = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go3());
  const card3 = h4("div", "pkp as-surface", { tabIndex: 0, role: "button", "aria-label": `Open ${title3}`.trim(), onClick: go3, onKeyDown: keys5 }, head7, h4("div", "pkb", null, ...kids4(b.peek)));
  const picked4 = (e) => e.target instanceof Element && e.target.closest("[role=menuitem]") && close3();
  const menu5 = b.menu?.length ? h4("div", "mnu pkm as-surface", { ref: m, role: "menu", "aria-label": title3, onClickCapture: picked4 }, ...entries(b.menu, cx, b.id)) : null;
  const stop3 = (e) => e.stopPropagation();
  const own4 = {
    ref: d3,
    "aria-label": title3,
    onClose: () => (done2(), from()?.focus()),
    onClick: (e) => (stop3(e), e.target === e.currentTarget && close3()),
    onKeyDown: (e) => (stop3(e), e.key === "Escape" && (e.preventDefault(), close3())),
    onContextMenu: stop3
  };
  return h4("dialog", "pk", own4, b.peek?.length ? card3 : null, menu5);
}

// react/src/kinds/steps.ts
var import_react65 = __toESM(require_react(), 1);

// react/src/kinds/steps/play.ts
var import_react63 = __toESM(require_react(), 1);
var OWN2 = "button, a, input, select, textarea, [tabindex]";
function useLook(b, at5, box6) {
  const was = (0, import_react63.useRef)(at5);
  (0, import_react63.useEffect)(() => {
    const [prev, s] = [was.current, box6.current];
    was.current = at5;
    if (!s) return;
    const byId = (id) => [...(s.closest("[data-block=screen]") ?? s).querySelectorAll("[data-block][data-id]")].find((e) => e.dataset["id"] === id);
    for (const [id, mood] of storyMoods(b, at5)) {
      const e = byId(id);
      if (mood === null) e?.removeAttribute("data-mood");
      else e?.setAttribute("data-mood", mood);
    }
    if (prev[0] === at5[0] && prev[1] === at5[1] || calm(s)) return;
    const now2 = storyHidden(b, at5);
    const rising = [...storyHidden(b, prev)].filter((id) => !now2.has(id)).flatMap((id) => byId(id) ?? []);
    for (const e of rising) if (!rising.some((p) => p !== e && p.contains(e))) once(e, "sty-in");
  }, [at5[0], at5[1]]);
}
function useAutoplay(b, at5, go3, box6, run5) {
  const [playing, setPlaying] = (0, import_react63.useState)(false);
  const [seen3, setSeen] = (0, import_react63.useState)(false);
  (0, import_react63.useEffect)(() => {
    if (!playing || !seen3) return;
    const t = setTimeout(() => {
      const next = storyNext(b, at5);
      if (next) go3(next);
      else setPlaying(false);
    }, b.stories[at5[0]]?.steps[at5[1] - 1]?.hold ?? 2e3);
    return () => clearTimeout(t);
  }, [playing, seen3, at5[0], at5[1]]);
  (0, import_react63.useEffect)(() => {
    const s = box6.current;
    if (!s || typeof IntersectionObserver === "undefined") return;
    const o = new IntersectionObserver(
      ([e]) => {
        const on = onScreen(e);
        setSeen(on);
        if (!on || run5.current.started || run5.current.stopped || calm(s)) return;
        run5.current.started = true;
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
function captions(b, at5, go3) {
  const lit3 = storyLit(b, at5[1]);
  const caps = (b.captions ?? []).map(
    (c, i) => h4(
      "li",
      "",
      { key: i },
      h4("button", "pick oc-card", { type: "button", "aria-current": i === lit3 ? "step" : void 0, onClick: () => go3([at5[0], c.step]) }, h4("span", "oc-l", null, c.title), c.subtitle ? h4("small", "oc-s", null, c.subtitle) : null)
    )
  );
  return caps.length ? h4("ol", "oc sty-k", { "aria-label": "Captions" }, ...caps) : null;
}
function stepsPlay2({ b: steps4, hooks: hooks2 }) {
  const b = { ...steps4, stories: steps4.stories ?? [] };
  const cx = (0, import_react63.useContext)(Cx);
  const at5 = storyAt(b, b.id ? cx.state[b.id] : null);
  const box6 = (0, import_react63.useRef)(null);
  const group3 = (0, import_react63.useRef)(null);
  const pause = (0, import_react63.useRef)(null);
  const chips6 = (0, import_react63.useRef)([]);
  const run5 = (0, import_react63.useRef)({ started: false, stopped: false });
  const [polite, setPolite] = (0, import_react63.useState)(false);
  const go3 = (next) => void (b.id && cx.put(b.id, storyHeld(b, next)));
  (0, import_react63.useEffect)(() => group3.current ? scrollFade(group3.current, "x") : void 0, []);
  useLook(b, at5, box6);
  const [playing, setPlaying] = useAutoplay(b, at5, go3, box6, run5);
  const user = (e) => {
    if (e.target instanceof Node && pause.current?.contains(e.target)) return;
    run5.current.stopped = true;
    setPlaying(false);
    setPolite(true);
  };
  const toggle5 = () => {
    if (!playing && !run5.current.started) {
      run5.current.started = true;
      go3([0, 1]);
    }
    setPolite(playing);
    setPlaying(!playing);
  };
  const keys5 = (e) => {
    const n = b.stories.length;
    const to2 = { ArrowRight: at5[0] + 1, ArrowDown: at5[0] + 1, ArrowLeft: at5[0] - 1 + n, ArrowUp: at5[0] - 1 + n, Home: 0, End: n - 1 };
    const k = to2[e.key];
    if (k === void 0) return;
    e.preventDefault();
    go3([k % n, 1]);
    chips6.current[k % n]?.focus();
  };
  const step7 = (e) => {
    if (e.target instanceof Element && e.target.closest(OWN2)) return;
    const len = b.stories[at5[0]]?.steps.length ?? 0;
    go3([at5[0], at5[1] < len ? at5[1] + 1 : 1]);
  };
  const chip3 = (label6, i) => {
    const on = i === at5[0];
    const ref3 = (e) => void (chips6.current[i] = e);
    return h4("button", on ? "on as-tint" : "", { key: i, ref: ref3, type: "button", role: "radio", "aria-checked": on, tabIndex: on ? 0 : -1, onClick: () => go3([i, 1]) }, h4("span", "as-chip-label", null, label6));
  };
  const head7 = h4(
    "div",
    "sty-h",
    null,
    h4("div", "chips across sty-c", { ref: group3, role: "radiogroup", "aria-label": "Story", onKeyDown: keys5 }, ...b.stories.map((x, i) => chip3(x.label, i))),
    h4("button", "sty-p", { ref: pause, type: "button", "aria-label": playing ? "Pause demo" : "Play demo", onClick: toggle5 }, h4("span", "as-button-label", null, playing ? "Pause" : "Play"))
  );
  return h4("section", "sty", { ...hooks2, role: "region", ref: box6, onPointerDown: user, onKeyDown: user, onFocus: user }, b.title ? h4("div", "sh as-section-label", null, b.title) : null, head7, h4("p", "m sty-l", { "aria-live": playing || !polite ? "off" : "polite" }, storyLine(b, at5)), h4("div", "sty-s", { onClick: step7 }, ...kids4(b.blocks ?? [])), captions(b, at5, go3));
}

// react/src/kinds/steps/ticks.ts
var import_react64 = __toESM(require_react(), 1);
var marks3 = (i) => {
  const tv = toneVar(i.tone);
  return { "data-tone": i.tone ?? void 0, style: tv ? { "--tc": tv } : void 0, "aria-current": i.current === true ? "step" : void 0 };
};
function segment(i, n, cx) {
  const tap = i.tap;
  if (!tap) return h4("li", "", { key: n }, h4("span", "tqi", marks3(i)));
  const url2 = urlOf2(tap);
  const own4 = { ...marks3(i), title: ticksReading(i), "aria-label": ticksReading(i) };
  const x = url2 ? h4("a", "tqi", { ...own4, ...out(url2) }) : h4("button", "tqi", { type: "button", ...own4, "data-action": sends3(tap), onClick: () => cx.tap(tap) });
  return h4("li", "", { key: n }, x);
}
function useTip(box6, strip2, tip, at5, hint3) {
  (0, import_react64.useLayoutEffect)(() => {
    const t = tip.current;
    const seg = strip2.current?.children[at5];
    const o = box6.current;
    if (!t || !seg || !o) return;
    const r = o.getBoundingClientRect();
    const s = seg.getBoundingClientRect();
    t.style.left = `${Math.max(0, Math.min(o.clientWidth - t.offsetWidth, s.left - r.left - o.clientLeft + s.width / 2 - t.offsetWidth / 2))}px`;
    t.style.top = `${s.top - r.top - o.clientTop - t.offsetHeight}px`;
  }, [at5, hint3]);
}
function scrubbed(strip2, at5, n, first4, go3) {
  const near2 = (x) => {
    const all = Array.from(strip2.current?.children ?? []);
    const k = all.findIndex((s) => s.getBoundingClientRect().right >= x);
    return k < 0 ? all.length - 1 : k;
  };
  const focused = () => document.activeElement === strip2.current;
  return {
    ref: strip2,
    tabIndex: 0,
    onKeyDown: (e) => {
      const to2 = ticksKey(e.key, at5, n);
      if (to2 == null) return;
      e.preventDefault();
      go3(to2, true);
    },
    onFocus: () => go3(at5, true),
    onBlur: () => go3(at5, false),
    onPointerDown: (e) => go3(near2(e.clientX), true),
    onPointerMove: (e) => go3(near2(e.clientX), true),
    onPointerLeave: () => go3(focused() ? at5 : first4, focused()),
    onPointerUp: (e) => e.pointerType !== "mouse" && go3(first4, false)
  };
}
function ticks4({ b, hooks: hooks2 }) {
  const cx = (0, import_react64.useContext)(Cx);
  const first4 = ticksShown(b);
  const [at5, setAt] = (0, import_react64.useState)(first4);
  const [hint3, setHint] = (0, import_react64.useState)(false);
  const box6 = (0, import_react64.useRef)(null);
  const strip2 = (0, import_react64.useRef)(null);
  const tip = (0, import_react64.useRef)(null);
  useTip(box6, strip2, tip, at5, hint3);
  const compact = b.compact === true;
  const head7 = b.title || b.summary ? h4("div", "tqh", null, b.title ? h4("span", "tqt", null, b.title) : null, b.summary ? h4("span", "tqs", null, b.summary) : null) : null;
  const items2 = b.items ?? [];
  const cls = compact ? "tqk cmp" : "tqk as-surface";
  if (!items2.length) return h4("div", cls, hooks2, head7, compact ? null : h4("p", "empty", null, ticksEmpty(b)));
  const shown10 = items2[Math.min(at5, items2.length - 1)];
  const reading = shown10 ? ticksReading(shown10) : "";
  const said9 = `${ticksName(b)}: ${items2.length} segments`;
  const dense = items2.length > 12 ? " dense" : "";
  const foot3 = b.from || b.to ? h4("div", "tqf", null, h4("span", "", null, b.from ?? ""), h4("span", "", null, b.to ?? "")) : null;
  if (ticksTappable(b)) return h4("div", cls, hooks2, head7, h4("ol", `tqb tap${dense}`, { "aria-label": said9 }, ...items2.map((i, n) => segment(i, n, cx))), foot3);
  const own4 = { ...scrubbed(strip2, at5, items2.length, first4, (n, on) => (setAt(n), setHint(on))), "aria-label": `${said9}, ${reading}` };
  const segs = items2.map((i, n) => h4("li", n === at5 && hint3 ? "tqi on" : "tqi", { key: n, ...marks3(i) }));
  const tipped = hint3 ? h4("small", "tqq", { ref: tip, "aria-hidden": "true" }, reading) : null;
  return h4("div", cls, { ...hooks2, ref: box6 }, head7, h4("ol", `tqb${dense}`, own4, ...segs), compact ? null : h4("p", "tqr", { "aria-live": "polite" }, reading), foot3, tipped);
}

// react/src/kinds/steps.ts
var WORD2 = { done: "done", now: "current", todo: "to do" };
function stage(s, i, n, at5, cx) {
  const state3 = ["done", "now", "todo"][Math.sign(i - at5) + 1] ?? "todo";
  const tap = state3 === "done" ? s.tap ?? null : null;
  const url2 = urlOf2(tap);
  const own4 = { "aria-label": `${s.label}, step ${i + 1} of ${n}, ${WORD2[state3]}`, title: s.label };
  const mark4 = h4("span", "spr", { "aria-hidden": "true" }, i < at5 ? h4("i", "spm as-mark as-tint", { "data-mark": "done" }, "\u2713") : h4("i", "spm", null, String(i + 1)), h4("span", "spk", null));
  const sub = s.sub || (i === at5 ? `step ${i + 1} of ${n}` : "");
  const kids5 = [mark4, h4("span", "spn", null, s.label), sub ? h4("span", "sps", null, sub) : null];
  const pressed5 = tap && !url2 ? { "data-action": sends3(tap), ...press2(() => cx.tap(tap)) } : null;
  const cls = tap ? "spc tap" : "spc";
  const x = url2 ? h4("a", cls, { ...own4, ...out(url2) }, ...kids5) : h4("div", cls, { ...own4, ...pressed5 }, ...kids5);
  return h4("li", `spi ${state3}`, { "aria-current": i === at5 ? "step" : void 0 }, x);
}
function dots2(list6, at5) {
  const n = list6.length;
  const cur = list6[at5];
  const dot2 = (s, i) => {
    const state3 = ["done", "now", "todo"][Math.sign(i - at5) + 1] ?? "todo";
    return h4("li", state3, { "aria-label": `Step ${i + 1} of ${n}: ${s.label}, ${WORD2[state3]}`, "aria-current": i === at5 ? "step" : void 0 });
  };
  return h4("ol", "spo", { "aria-label": cur ? `Step ${at5 + 1} of ${n}: ${cur.label}` : `All ${n} steps done` }, ...list6.map(dot2));
}
var percent2 = (r) => Math.max(0, Math.min(100, Math.round(r.value)));
function meter2(tag3, base2, r, more, ...kids5) {
  const v = percent2(r);
  const aria2 = { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(v), "aria-label": r.label, "aria-valuetext": r.sub ? `${v}%, ${r.sub}` : void 0 };
  return h4(tag3, `${base2}${r.tone ? ` ${r.tone}` : ""}${v === 0 ? " zero" : ""}`, { ...aria2, ...more }, ...kids5);
}
function bar3(r) {
  const v = percent2(r);
  const tv = toneVar(r.tone);
  const more = tv ? { style: v !== 0 ? { "--tk": tv, "--tx": tv } : { "--tx": tv } } : null;
  const t = h4("span", "pgt", null, h4("b", "", { style: { "--v": v } }));
  return meter2("div", "pgr", r, more, h4("span", "pgn", null, r.label), h4("span", "pgv", null, `${v}%`), t, r.sub ? h4("span", "pgs", null, r.sub) : null);
}
function steps3({ b, hooks: hooks2 }) {
  const cx = (0, import_react65.useContext)(Cx);
  if (b.style === "ticks") return (0, import_react65.createElement)(ticks4, { b, hooks: hooks2 });
  if (b.style === "play") return (0, import_react65.createElement)(stepsPlay2, { b, hooks: hooks2 });
  const list6 = b.steps ?? [];
  const bars2 = b.bars ?? [];
  const n = list6.length;
  const end = b.done ? n : -1;
  const at5 = b.current != null ? list6.findIndex((s) => s.id === b.current) : end;
  if (n ? at5 < 0 : !bars2.length) return (0, import_react65.createElement)(Fallen, { b });
  const title3 = b.title ? h4("div", "sh as-section-label", null, b.title) : null;
  if (!n) return h4("div", "pg", hooks2, title3, h4("div", bars2.length > 1 ? "pgl rows" : "pgl", null, ...bars2.map(bar3)));
  if (b.style === "dots") return h4("div", "spd", hooks2, title3, dots2(list6, at5));
  const cur = list6[at5];
  const tail2 = cur?.sub ? ` \xB7 ${cur.sub}` : "";
  const x = cur ? [h4("b", "", null, cur.label), h4("span", "m", null, `step ${at5 + 1} of ${n}${tail2}`)] : [h4("b", "", null, "All done"), h4("span", "m", null, `${n} of ${n}`)];
  return h4("div", "sp", hooks2, title3, h4("ol", "spl", null, ...list6.map((s, i) => stage(s, i, n, at5, cx))), h4("div", "spx", { "aria-hidden": "true" }, ...x));
}

// react/src/kinds/row.ts
function marked3(l, cx) {
  return typeof l.text === "string" && l.hits?.length ? hitRuns(l.text, l.hits).map((r) => r.hit ? h4("b", "", null, r.text) : r.text) : [ticked3(l.text, cx)];
}
function round3(d3, now2, cx) {
  const tap = now2 ? null : d3.tap ?? null;
  const url2 = urlOf2(tap);
  const parts2 = [h4("span", "rdn", null, d3.name), h4("span", "rdu", null, d3.summary ?? ""), d3.since ? h4("span", "rdt", null, ticked3({ since: d3.since }, cx)) : null, tap ? h4("span", "rc", null, "\u203A") : null];
  const pressed5 = tap && { "data-action": sends3(tap), ...press2(() => cx.tap(tap)) };
  const l = url2 ? h4("a", "rdl tap", out(url2), ...parts2) : h4("div", tap ? "rdl tap" : "rdl", pressed5 || null, ...parts2);
  const links = d3.links ?? [];
  const lines6 = d3.lane?.lines ?? [];
  const line7 = (t, i) => d3.state === "working" && i === lines6.length - 1 ? h4("div", "live", null, `\u258D ${t}`) : h4("div", "", null, t);
  const lane2 = d3.lane ? [h4("div", "rdh", null, [d3.lane.name, d3.lane.harness, d3.lane.model, d3.lane.host].filter(Boolean).join(" \xB7 ")), h4("div", "rdo", null, ...lines6.map(line7))] : [];
  const link4 = links.map((k) => btn4(k.label, "", urlOf2(k.tap), sends3(k.tap), { onClick: urlOf2(k.tap) ? void 0 : () => cx.tap(k.tap) }));
  const body7 = now2 && (d3.lane || d3.blocks?.length || links.length) ? h4("div", "rdb", null, ...lane2, ...kids4(d3.blocks), links.length ? h4("div", "rdk", null, ...link4) : null) : null;
  return h4("li", `rd ${d3.state}${now2 ? " now" : ""}`, null, h4("i", "rdm", { "aria-label": d3.state }), h4("div", "rdx", null, l, body7));
}
var word4 = /^[\w-]+$/;
var go = (x, block, cx) => () => x.tap ? (haptic(x.haptic), cx.tap(x.tap)) : void cx.act({ action: x.action ?? "", block, values: x.values ?? {}, confirm: x.confirm, haptic: x.haptic, form: x.form });
function pressable2(a2, i, block, cx, more = "") {
  const url2 = urlOf2(a2.tap);
  const bad = [a2.tone === "bad" ? "bad" : "", more].filter(Boolean).join(" ");
  if (!a2.icon) return (0, import_react66.createElement)(import_react66.Fragment, { key: i }, act2(a2, bad, cx, url2, url2 ? void 0 : go(a2, block, cx)));
  const k = actionOf(a2);
  const face8 = svgIcon2(a2.icon) ?? h4("span", "as-button-label", null, word4.test(a2.icon) ? a2.label : a2.icon);
  const own4 = {
    key: i,
    "aria-label": a2.label,
    "aria-pressed": a2.pressed != null ? String(a2.pressed) : void 0,
    "aria-keyshortcuts": a2.kbd?.length ? kbdAriaShortcuts(a2.kbd) : void 0,
    title: a2.label,
    "data-action": sends3(a2.tap, a2.action),
    "data-act": k || void 0
  };
  const cls = `ia ${bad}`.trim();
  if (url2) return h4("a", `btn ${cls}`, { ...own4, ...out(url2) }, face8);
  return h4("button", cls, { ...own4, type: "button", disabled: k !== void 0 && cx.v.acts.has(k) || void 0, onClick: go(a2, block, cx) }, face8);
}
function buttons(b, cx) {
  if (!b.buttons?.length) return null;
  const joined = Boolean(b.buttons_joined) && b.buttons.length >= 2;
  return h4(
    "span",
    joined ? "rbs b-row__buttons b-btng" : "rbs b-row__buttons",
    { ...joined ? { role: "group", "aria-label": b.title || "Actions" } : null, onClick: (e) => e.stopPropagation() },
    ...b.buttons.map((a2, i) => pressable2(a2, i, b.id, cx))
  );
}
function trail3(b, cx) {
  const on = { block: b.id, said: `More ${b.title ?? ""}`.trim() };
  const own4 = b.menu ?? [];
  const all = b.buttons ?? [];
  const more = menu2("menu", "\u22EF", own4, all.length ? "rbm" : "", on);
  const folded3 = all.length ? menu2("fold", "\u22EF", [...all, ...own4], "rbf", on) : null;
  const a2 = b.button;
  if (!a2 && !more && !folded3) return null;
  const url2 = a2 ? urlOf2(a2.tap) : void 0;
  return h4("span", "rb b-row__trail", { onClick: (e) => e.stopPropagation() }, a2 ? act2(a2, a2.tone === "bad" ? "bad" : "", cx, url2, url2 ? void 0 : go(a2, b.id, cx)) : null, more, folded3);
}
var dot = (b, cx) => b.unread ? h4("i", "rud b-row__unread", { role: "img", "aria-label": words["dot"]?.[cx.locale.lang === "th" ? 1 : 0] ?? "" }) : null;
function useFold(me, on) {
  (0, import_react66.useEffect)(() => {
    const r = me.current;
    if (!on || !r || typeof ResizeObserver !== "function") return;
    const o = new ResizeObserver(() => fold(r));
    o.observe(r);
    return () => o.disconnect();
  }, [me, on]);
}
function tick3(b, cx) {
  const t = b.tick;
  if (!t) return null;
  const live3 = t.action != null && !t.disabled;
  const change = (e) => void cx.act({ action: t.action ?? "", block: b.id, values: { ...t.values, checked: e.target.checked } });
  const box6 = h4("input", "", { type: "checkbox", checked: !!t.checked, disabled: !live3 || void 0, "aria-label": b.title ?? "", "data-action": live3 ? t.action ?? void 0 : void 0, onChange: live3 ? change : void 0, readOnly: !live3 || void 0 });
  return h4("label", "rtk b-row__tick", { onClick: (e) => e.stopPropagation() }, box6);
}
var rail = (b) => b.rail ? h4("span", "rrl b-row__rail", null, h4("span", "rrn", null, b.rail.label), b.rail.sub ? h4("span", "rrs", null, b.rail.sub) : null) : null;
function row5({ b, hooks: hooks2 }) {
  const cx = (0, import_react66.useContext)(Cx);
  const tile = (0, import_react66.useContext)(Tiles).includes(b) ? " as-surface" : "";
  const [flip2, setFlip] = (0, import_react66.useState)(false);
  const x0 = (0, import_react66.useRef)(0);
  const across2 = (0, import_react66.useContext)(Across);
  const me = (0, import_react66.useRef)(null);
  const [peeking, setPeeking] = (0, import_react66.useState)(false);
  const peeks2 = !b.rounds?.length && !b.cells?.length && (!!b.peek?.length || across2 && !!b.menu?.length);
  (0, import_react66.useEffect)(() => peeks2 && me.current ? held(me.current, () => setPeeking(true)) : void 0, [peeks2]);
  useFold(me, !!b.buttons?.length);
  const lifted = peeking ? (0, import_react66.createElement)(Peek, { key: "peek", b, from: () => me.current, done: () => setPeeking(false) }) : null;
  const toggle5 = () => setFlip((f) => !f);
  const cls = `row${b.style === "link" ? " link" : ""}${b.sticky ? " sticky" : ""}${b.indent ? " in" + Math.min(b.indent, 3) : ""}${b.muted ? " muted" : ""}`;
  const rounds = b.rounds ?? [];
  const last = rounds[rounds.length - 1];
  const open2 = last !== void 0 && last.state === "needs" !== flip2;
  const sub = b.subtitle == null || open2 ? null : typeof b.subtitle === "string" ? { text: b.subtitle } : b.subtitle;
  const stv = toneVar(sub?.tone);
  const badge5 = b.badge ? [" ", badge2("b-row__badge", b.badge, cx)] : [];
  const changed = word3(cx, "changed");
  const changedDot = b.changed ? h4("span", "b-changed", { role: "img", "aria-label": changed, title: changed }) : null;
  const barStyle = b.bar ? (() => {
    const v = percent2(b.bar);
    const btv = v !== 0 ? toneVar(b.bar.tone) : void 0;
    return { "--v": v, ...btv ? { "--tk": btv } : void 0 };
  })() : void 0;
  const main = h4("span", "rm", null, b.key == null ? null : h4("span", "rk b-row__key", null, b.key), h4("span", "rt b-row__title as-title-label", null, b.title ?? "", changedDot), ...badge5, sub ? h4("span", `rs b-row__subtitle ${sub.tone ?? ""}${stv ? " toned" : ""}${sub.hits?.length ? " hit" : ""}`, stv ? { style: { "--tc": stv } } : null, ...marked3(sub, cx)) : null, ...open2 ? [] : (b.meta ?? []).map((m) => typeof m === "string" ? { text: m } : m).map((m, i) => {
    const mtv = toneVar(m.tone);
    return h4("span", `rs b-row__meta ${m.tone ?? ""}${mtv ? " toned" : ""}`, { key: `m${i}`, style: mtv ? { "--tc": mtv } : void 0 }, ticked3(m.text, cx));
  }), chips3("span", "rcp b-row__badges", "b-row__chip", b.badges, cx), b.bar ? meter2("span", "rpg", b.bar, { style: barStyle }, h4("b", "", null)) : null);
  const parts2 = [rail(b), tick3(b, cx), b.figure?.avatars?.length ? avatars2(b.figure, `${cx.screen}:${String(b.id)}`, cx.locale.lang === "th", " b-row__figure") : b.figure ? figure2(b.figure, "b-row__figure") : null, main, b.value != null ? h4("span", "rv b-row__value", null, ticked3(b.value, cx)) : null, buttons(b, cx), trail3(b, cx), dot(b, cx)];
  const told = across2 && b.id ? unread(b, cx.locale.lang === "th") : "";
  const id = { "data-id": b.id ?? "", "aria-current": b.current ? "page" : void 0, "aria-description": told || void 0, "data-dot": told && [...value(b.badge?.text ?? "")].length < 2 ? "" : void 0 };
  if (b.cells?.length) {
    return h4("div", `${cls} paired${tile}`, { ...hooks2, ...id }, rail(b), h4("div", "rcs b-row__cells", null, ...kids4(b.cells)));
  }
  if (last) {
    const r = h4("div", `${cls} tap`, { ...id, ref: me, "aria-expanded": String(open2), ...press2(toggle5) }, ...parts2, h4("span", "rc", null, "\u203A"));
    return h4("div", `rr${open2 ? " open" : ""}`, hooks2, r, open2 ? h4("ol", "rds", null, ...rounds.map((d3) => round3(d3, d3 === last, cx))) : null);
  }
  const tap = b.muted ? b.muted.tap : b.tap;
  const url2 = urlOf2(tap);
  const swipe = b.swipe ?? [];
  const tapped = !url2 && (tap != null || swipe.length > 0);
  const own4 = { ...id, ref: me, ...tapped ? { "data-action": sends3(tap), ...press2(() => tap ? cx.tap(tap) : toggle5()) } : null };
  const rc = url2 || tapped ? `${cls} tap` : cls;
  if (!swipe.length) return url2 ? h4("a", `${rc}${tile}`, { ...hooks2, ...own4, ...out(url2) }, ...parts2, lifted) : h4("div", `${rc}${tile}`, { ...hooks2, ...own4 }, ...parts2, lifted);
  const touch = { onTouchStart: (e) => x0.current = e.touches[0]?.clientX ?? x0.current, onTouchEnd: (e) => x0.current - (e.changedTouches[0]?.clientX ?? x0.current) > 40 && !flip2 && toggle5() };
  const go3 = (s) => () => void cx.act({ action: s.action ?? "", block: b.id, values: s.values ?? {}, confirm: s.confirm, haptic: s.haptic });
  const bar6 = h4("div", "ra b-row__actions", { hidden: !flip2 }, ...swipe.map((s) => act2(s, s.tone === "bad" ? "bad" : "", cx, void 0, go3(s))));
  return h4("div", `rw${tile}`, hooks2, h4("div", rc, { ...own4, ...touch }, ...parts2, lifted), bar6);
}

// react/src/kinds/run.ts
var import_react67 = __toESM(require_react(), 1);
function run2({ b, hooks: hooks2 }) {
  const cx = (0, import_react67.useContext)(Cx);
  const go3 = (choice3) => () => void cx.act({ action: b.action, block: b.id, values: { choice: choice3, sha: b.sha } });
  const meta2 = [b.dir, b.touches, b.sha && `sha ${b.sha}`].filter(Boolean).join(" \xB7 ");
  const bar6 = h4("div", "bar", null, ...["approve", "deny"].map((c) => btn4(c, c === "deny" ? "bad" : "primary", void 0, b.action, { key: c, onClick: go3(c) })));
  return h4("div", "run as-surface", hooks2, ...settled2(b.settled, [h4("pre", "cmd", null, b.command), h4("p", "m", null, meta2), bar6]));
}

// react/src/kinds/scene.ts
var import_react68 = __toESM(require_react(), 1);
function lane(l, cx) {
  const url2 = urlOf2(l.tap);
  const tap = l.tap;
  const own4 = { "data-id": l.id, "aria-label": `${l.title}, ${l.state}` };
  const go3 = tap && !url2 ? { ...press2(() => cx.tap(tap)), "data-action": sends3(tap) } : null;
  const meta2 = [l.stage, l.tool, l.since ? { since: l.since } : null].filter((v) => v != null && v !== "").map((m) => ticked3(m, cx));
  const x = meta2.length ? h4("span", "lnx", null, ...meta2.flatMap((m, i) => i ? [" \xB7 ", m] : [m])) : null;
  const body7 = h4("span", "lnb", null, h4("span", "lnh", null, h4("span", "lnt", null, l.title), h4("span", "lns", null, l.state)), x);
  return h4(url2 ? "a" : "div", `ln ${l.state}${tap ? " tap" : ""}`, { ...own4, ...go3, ...url2 ? out(url2) : null }, h4("i", "lnm", null), body7);
}
function scene2({ b, hooks: hooks2 }) {
  const cx = (0, import_react68.useContext)(Cx);
  const lanes3 = b.lanes ?? [];
  return h4("div", "scn", hooks2, b.label ? h4("div", "sh as-section-label", null, b.label) : null, lanes3.length ? h4("ul", "scl", null, ...lanes3.map((l) => h4("li", "", { key: l.id }, lane(l, cx)))) : null);
}

// react/src/kinds/screen.ts
var import_react70 = __toESM(require_react(), 1);

// react/src/chrome.ts
var import_react69 = __toESM(require_react(), 1);
function pressed4(a2, cls, cx, round4 = false, inner, name) {
  const k = actionOf(a2);
  const url2 = urlOf2(a2.tap);
  const go3 = () => a2.tap ? (haptic(a2.haptic), cx.tap(a2.tap)) : void cx.act({ action: a2.action ?? "", values: a2.values, confirm: a2.confirm, haptic: a2.haptic, form: a2.form });
  const svg2 = svgIcon2(a2.icon);
  const keys5 = !inner && !(svg2 && round4) && a2.kbd?.length ? kbds2(a2.kbd, true) : null;
  const kids5 = inner ?? (svg2 && round4 ? [svg2] : [svg2, h4("span", "", null, a2.label), keys5]);
  const attrs = {
    "data-action": sends3(a2.tap, a2.action),
    "data-act": k || void 0,
    "aria-label": name ?? (svg2 && round4 ? a2.label : void 0),
    "aria-pressed": a2.pressed != null ? String(a2.pressed) : void 0,
    "aria-keyshortcuts": a2.kbd?.length ? kbdAriaShortcuts(a2.kbd) : void 0
  };
  if (url2) return h4("a", `btn ${cls}`, { ...attrs, ...out(url2) }, ...kids5);
  return h4("button", cls, { ...attrs, type: "button", onClick: go3, disabled: k !== void 0 && cx.v.acts.has(k) || void 0 }, ...kids5);
}
var corner2 = (a2, cx) => h4("div", "scr-corner", null, pressed4(a2, "scr-rnd", cx, true));
var find3 = (s, cx) => h4("div", "scr-find", null, field2({ ...s, type: "search" }, `draft:${cx.screen}:find:`, cx, { sent: {}, wait: () => {
}, form: `${cx.screen}:find`, solo: true }));
function footer4(f, cx) {
  const title3 = f.title || "";
  const sub = f.subtitle || "";
  const acts3 = f.actions ?? [];
  const one = (a2, primary, key4) => {
    const cls = [primary && "primary", a2.tone === "bad" && "bad"].filter(Boolean).join(" ");
    if (a2.menu) return (0, import_react69.createElement)(import_react69.Fragment, { key: key4 }, menu2(a2.label, a2.label, a2.menu, cls, { kbd: a2.kbd, pressed: a2.pressed, icon: a2.icon }));
    const svg2 = svgIcon2(a2.icon);
    const keys5 = a2.kbd?.length ? kbds2(a2.kbd, true) : null;
    const inner = [svg2, h4("span", "as-button-label", null, a2.label), keys5];
    const k = actionOf(a2);
    const url2 = urlOf2(a2.tap);
    const go3 = () => a2.tap ? (haptic(a2.haptic), cx.tap(a2.tap)) : void cx.act({ action: a2.action ?? "", values: a2.values, confirm: a2.confirm, haptic: a2.haptic, form: a2.form });
    const attrs = {
      key: key4,
      "data-action": sends3(a2.tap, a2.action),
      "data-act": k || void 0,
      "aria-pressed": a2.pressed != null ? String(a2.pressed) : void 0,
      "aria-keyshortcuts": a2.kbd?.length ? kbdAriaShortcuts(a2.kbd) : void 0
    };
    if (url2) return h4("a", `btn ${cls}`.trim(), { ...attrs, ...out(url2) }, ...inner);
    return h4("button", cls, { ...attrs, type: "button", onClick: go3, disabled: k !== void 0 && cx.v.acts.has(k) || void 0 }, ...inner);
  };
  const summary = title3 || sub ? h4("div", "scr-fs", null, title3 ? h4("span", "scr-ft", null, title3) : null, sub ? h4("span", "scr-fu", null, sub) : null) : null;
  const buttons2 = [...acts3.map((a2, i) => one(a2, false, `a-${i}`)), ...f.primary ? [one(f.primary, true, "p")] : []];
  const bar6 = buttons2.length ? h4("div", "scr-fa", null, ...buttons2) : null;
  return h4("div", "scr-foot", { role: "region", "aria-label": title3 || "Actions" }, summary, bar6);
}
function pill3(p, side2) {
  return (0, import_react69.createElement)(Pill2, { p, side: side2 });
}
function Pill2({ p, side: side2 }) {
  const [open2, setOpen] = (0, import_react69.useState)(p.open === true);
  (0, import_react69.useEffect)(() => setOpen(p.open === true), [p.open]);
  const col = () => side2 ? document.getElementById(side2) : null;
  (0, import_react69.useEffect)(() => {
    const c = col();
    if (!c) return;
    c.classList.toggle("shut", !open2);
    const sync2 = () => (setOpen(drawerShown2(c)), drawerShown2(c) && c.focus());
    c.addEventListener("toggle", sync2);
    return () => c.removeEventListener("toggle", sync2);
  });
  const click = () => {
    const c = col();
    if (!c) return;
    if (getComputedStyle(c).position !== "static") return void c.togglePopover();
    setOpen(!open2);
    if (!open2) queueMicrotask(() => c.focus());
  };
  const avs = (p.avatars ?? []).filter(Boolean).map((a2, i) => h4("span", "scr-av", { key: i }, a2));
  const attrs = { type: "button", "aria-label": p.title, "aria-expanded": String(open2), "aria-controls": side2 ?? void 0, onClick: click };
  return h4("div", "scr-pill-at", null, h4("button", "scr-pill", attrs, ...avs, h4("span", "as-button-label", null, p.title)));
}
var clock3 = (n) => [Math.floor(n / 60), n % 60].map((v) => String(v).padStart(2, "0")).join(":");
function call2(k, cx) {
  return (0, import_react69.createElement)(Call, { k, cx });
}
function Call({ k, cx }) {
  const [n, setN] = (0, import_react69.useState)(k.since);
  (0, import_react69.useEffect)(() => {
    setN(k.since);
    const t = setInterval(() => setN((x) => x + 1), 1e3);
    return () => clearInterval(t);
  }, [k.since]);
  const wave = h4("span", "scr-wave", { "aria-hidden": "true" }, h4("i", "", null), h4("i", "", null), h4("i", "", null), h4("i", "", null));
  const inner = [k.avatar ? h4("span", "scr-av", null, k.avatar) : null, wave, h4("i", "scr-dot", null), h4("span", "scr-time", null, clock3(n))];
  const tap = pressed4(k.tap, "scr-ctap", cx, false, inner, `${k.title}, ${clock3(n)}, ${k.tap.label}`);
  return h4("div", "scr-call-at", null, h4("div", "scr-call", null, tap, pressed4(k.end, "scr-end", cx)));
}

// react/src/kinds/screen.ts
var widths = /* @__PURE__ */ new Set(["narrow", "medium", "wide"]);
var PULL = 36;
var IDLE = 240;
function face6(f, i) {
  const a2 = f.avatar ?? "";
  return /[/.]/.test(a2) && linkable(a2) ? h4("img", "mav", { key: i, src: a2, alt: "" }) : h4("span", "mav ini", { key: i, "data-face": faceName(null, a2) }, initial(a2));
}
function faces(b) {
  const fs = (b.header?.figures ?? []).slice(0, 3);
  return fs.length ? h4("span", fs.length > 1 ? "shf grp" : "shf", { "aria-hidden": "true" }, ...fs.map(face6)) : null;
}
function finder(f, find4, { q, setQ, send: send3 }) {
  const said9 = f.placeholder ?? "Search";
  const shut5 = () => (q && send3.now(""), setQ(""), find4.shut());
  const input5 = h4("input", "", {
    ref: find4.input,
    type: "search",
    name: "q",
    value: q,
    placeholder: said9,
    "aria-label": said9,
    autoComplete: "off",
    onChange: (e) => (setQ(e.target.value), send3.key(e.target.value)),
    onKeyDown: (e) => e.key === "Escape" && (e.preventDefault(), shut5())
  });
  const clear = h4("button", "sbx", { type: "button", hidden: !q, onClick: () => (send3.now(""), setQ(""), find4.input.current?.focus()) }, h4("span", "as-button-label", null, "Clear"));
  const cancel = h4("button", "sfc", { type: "button", onClick: shut5 }, h4("span", "as-button-label", null, "Cancel"));
  const submit = (e) => (e.preventDefault(), send3.now(q));
  return h4("form", "sfind", { role: "search", "data-open": find4.open || q ? "" : void 0, onSubmit: submit }, h4("span", "sb", null, svgIcon2("search"), input5, clear), cancel);
}
function dismiss2(s, at5, find4) {
  const box6 = s.querySelector(".sfind");
  if (box6 && at5 > box6.offsetHeight && box6.hasAttribute("data-open") && !find4.input.current?.value) find4.shut();
}
function useMoves(root, b, find4, setMoving) {
  const float2 = b.header?.look === "floating";
  const searching = !!b.search;
  (0, import_react70.useEffect)(() => {
    const s = root.current;
    if (!s || !(float2 || searching)) return;
    const m = s.querySelector(":scope > .msgs");
    const y = () => Math.max(m?.scrollTop ?? 0, scrollY);
    let wait;
    let [from, pulled2] = [0, 0];
    const scroll = (e) => {
      if (e.target !== m && e.target !== document) return;
      if (e.target === m && isPinning(m)) return;
      const at5 = y();
      if (searching) dismiss2(s, at5, find4);
      if (!float2) return;
      clearTimeout(wait);
      if (at5 <= 8) return setMoving(false);
      if (at5 > 16) setMoving(true);
      wait = setTimeout(() => setMoving(false), IDLE);
    };
    const touch = (e) => from = y() <= 0 ? e.touches[0]?.clientY ?? 0 : Infinity;
    const drag = (e) => searching && (e.touches[0]?.clientY ?? 0) - from >= PULL && find4.show(false);
    const wheel = (e) => {
      pulled2 = y() <= 0 && e.deltaY < 0 ? pulled2 - e.deltaY : 0;
      if (searching && pulled2 >= PULL) find4.show(false);
    };
    const key4 = (e) => {
      if (!searching || e.defaultPrevented || !["mod+f", "mod+k"].some((k) => pressed(k, e, apple()))) return;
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
  const go3 = (m) => () => m.tap ? (haptic(m.haptic), cx.tap(m.tap)) : void cx.act({ action: m.action ?? "", values: m.values, confirm: m.confirm, haptic: m.haptic, form: m.form });
  const button5 = (a2, cls) => act2(a2, cls, cx, urlOf2(a2.tap), urlOf2(a2.tap) ? void 0 : go3(a2));
  const iconic = (a2) => {
    const x = button5(a2, "b-screen__actions");
    const svg2 = float2 ? svgIcon2(a2.icon) : null;
    return svg2 ? (0, import_react70.cloneElement)(x, { "aria-label": a2.label }, svg2) : x;
  };
  const acts3 = (b.actions ?? []).map((a2) => a2.menu ? menu2(a2.label, a2.label, a2.menu, "b-screen__actions", { kbd: a2.kbd, pressed: a2.pressed, icon: a2.icon }) : iconic(a2));
  if (b.done) acts3.push((0, import_react70.cloneElement)(button5(b.done, "primary b-screen__done"), { disabled: b.done.off === true }));
  const t = b.toggle;
  const tv = toneVar(t?.tone);
  const flip2 = t ? { label: t.pressed === true ? t.on : t.off, action: t.action, values: { on: t.pressed !== true }, pressed: t.pressed === true } : null;
  const chip3 = t && flip2 ? (0, import_react70.cloneElement)(button5(flip2, `sbt ${t.tone ?? ""}`.trim()), tv ? { style: { "--t": tv } } : {}) : null;
  const said9 = b.back?.startsWith("/") ? "Back" : b.back ?? "";
  const back2 = said9 ? button5({ label: float2 ? said9 : `\u2039 ${said9}`, action: "back" }, "b-back") : null;
  const chevron = float2 ? svgIcon2("chevron-left") : null;
  return { chip: chip3, back: back2 && chevron ? (0, import_react70.cloneElement)(back2, { "aria-label": said9 }, chevron) : back2, acts: float2 && acts3.length ? [h4("span", "sha", null, ...acts3)] : acts3 };
}
function words4(b, cx) {
  const mark4 = b.mark ? h4("span", "sbm", null, b.mark) : null;
  const trail4 = (b.trail ?? []).flatMap((t) => [h4("span", "sbc", null, t), h4("span", "sbs", { "aria-hidden": "true" }, "/")]);
  const aside2 = b.aside ? h4("span", "sba", null, b.aside) : null;
  const stv = toneVar(b.status?.tone);
  const status3 = b.status ? h4("span", `sbl ${b.status.tone ?? ""}`.trim(), null, h4("i", "sbd", stv ? { style: { "--tc": stv } } : null), ticked3(b.status.text, cx)) : null;
  const stack2 = b.figure?.avatars?.length ? avatars2(b.figure, `${cx.screen}:${String(b.id)}`, cx.locale.lang === "th") : null;
  return { mark: mark4, trail: trail4, stack: stack2, aside: aside2, status: status3 };
}
function top2(b, cx, find4) {
  const float2 = b.header?.look === "floating";
  const { chip: chip3, back: back2, acts: acts3 } = controls(b, cx, float2);
  const { mark: mark4, trail: trail4, stack: stack2, aside: aside2, status: status3 } = words4(b, cx);
  const title3 = h4("span", float2 ? "tw b-screen__title as-screen-label as-surface" : "tw b-screen__title as-screen-label", null, b.title ?? "");
  const nav3 = (b.blocks ?? []).find((x) => navDrawer(x));
  const ham = nav3 ? drawerOpener2("sdo", `sd-${nav3.id ?? "side"}`, nav3.label, "\u2630") : null;
  const opener4 = b.search ? h4("button", "sfo", { type: "button", title: "Search (\u2318K / \u2318F)", "aria-label": "Search", onClick: () => find4.show(true) }, svgIcon2("search")) : null;
  return b.bar !== false && (b.title || back2 || acts3.length || nav3 || b.search) ? h4("p", float2 ? "tabh float" : "tabh", null, ham, back2, mark4, ...trail4, faces(b), stack2, title3, aside2, chip3, ...acts3, status3, opener4) : null;
}
function useSearch(b, cx, find4) {
  const val = b.search?.value ?? "";
  const [seen3, setSeen] = (0, import_react70.useState)(val);
  const [q, setQ] = (0, import_react70.useState)(val);
  if (seen3 !== val) {
    setSeen(val);
    setQ(val);
  }
  const action = b.search?.action ?? "";
  const send3 = (0, import_react70.useMemo)(() => typing((v) => cx.act({ action, values: { q: v } }), () => {
  }), [action, cx]);
  const box6 = b.search ? finder(b.search, find4, { q, setQ, send: send3 }) : null;
  const hits2 = b.search?.value ? b.search.results ?? [] : null;
  const none2 = hits2 && !hits2.length ? h4("p", "sfn", null, `No chats or messages match \u201C${b.search?.value ?? ""}\u201D.`) : null;
  return { box: box6, hits: hits2, none: none2 };
}
function tabRow(b, labels, cx) {
  const name = `scr-${String(b.id ?? "screen")}-tab`;
  const key4 = `tab:${cx.screen}:${name}`;
  const kept5 = Number(cx.store.get(key4));
  const at5 = kept5 > 0 && kept5 < labels.length ? kept5 : 0;
  const tab = (label6, i) => h4("label", "scr-tab", { key: i }, h4("input", "", { type: "radio", name, value: String(i), defaultChecked: i === at5, onChange: () => cx.store.put(key4, i ? String(i) : null) }), label6);
  return h4("div", "scr-tabs", { role: "radiogroup", "aria-label": b.title || "Sections" }, ...labels.map(tab));
}
function split2(b, split3, cls, attrs, lead2, barFoot, foot3, cx) {
  const at5 = String(b.id ?? "screen");
  const cols2 = [[split3[1], true], [split3[3], false]].map(([bs, start2]) => bs.length ? { bs, k: sideColumn(bs, start2, at5, start2 ? void 0 : b.pill) } : null);
  const open2 = cols2.map((c) => c?.k.drawer ? drawerOpener2("scr-open", c.k.id, null, c.k.drawer) : null);
  const side2 = cols2.map((c) => c ? h4("aside", c.k.cls, { "aria-label": c.k.label, tabIndex: b.pill && !c.k.cls.includes("start") ? -1 : void 0, ...asDrawer2(c.k.drawer !== null, c.k.id) }, ...kids4(c.bs)) : null);
  const lid = b.pill ? pill3(b.pill, cols2[1]?.k.id ?? null) : null;
  const tabs = phoneTabs(b, split3[2], split3[3]);
  return h4("div", `${cls} split`, attrs, ...lead2, ...kids4(split3[0]), h4("div", "scr-cols", null, tabs ? tabRow(b, tabs, cx) : null, ...open2, side2[0], h4("div", "scr-main", { "data-kids": "" }, lid, ...kids4(split3[2]), barFoot), side2[1]), foot3);
}
function useScroll(root, follow, at5, hasMsgs) {
  const [jump, setJump] = (0, import_react70.useState)({ show: false, unread: false });
  const go3 = (0, import_react70.useRef)(() => {
  });
  (0, import_react70.useEffect)(() => {
    const s = root.current;
    const m = s?.querySelector(":scope > .msgs");
    if (!s || !m || !hasMsgs) return setJump({ show: false, unread: false });
    const stopFade = scrollFade(m, "y");
    if (!follow) {
      setJump({ show: false, unread: false });
      return stopFade;
    }
    const ctrl = scrollFollow(s, m, { at: at5, onChange: setJump });
    go3.current = ctrl.jump;
    return () => {
      stopFade();
      ctrl.stop();
    };
  }, [root, follow, at5, hasMsgs]);
  return { jump, onJump: () => go3.current() };
}
function screen2({ b, hooks: hooks2 }) {
  const cx = (0, import_react70.useContext)(Cx);
  const root = (0, import_react70.useRef)(null);
  const opens2 = b.at;
  (0, import_react70.useLayoutEffect)(() => void (root.current && opens2 && openAt(root.current, opens2)), []);
  const input5 = (0, import_react70.useRef)(null);
  const [open2, setOpen] = (0, import_react70.useState)(false);
  const [moving, setMoving] = (0, import_react70.useState)(false);
  const seek = (0, import_react70.useMemo)(() => ({ open: open2, input: input5, show: (focus) => (setOpen(true), focus && queueMicrotask(() => input5.current?.focus())), shut: () => setOpen(false) }), [open2]);
  useMoves(root, b, seek, setMoving);
  const head7 = [top2(b, cx, seek), b.chrome?.corner ? corner2(b.chrome.corner, cx) : null, b.call ? call2(b.call, cx) : null];
  const barFoot = b.footer ? footer4(b.footer, cx) : null;
  const foot3 = b.chrome?.search ? find3(b.chrome.search, cx) : null;
  const float2 = b.header?.look === "floating";
  const follow = b.follow ?? screenFollows(b);
  const search3 = useSearch(b, cx, seek);
  const hasMsgs = (!!search3.hits || !columns(b)) && (!!b.focus || float2 || follow);
  const { jump, onJump } = useScroll(root, follow, b.at, hasMsgs);
  const attrs = { ...hooks2, ref: root, "data-id": String(b.id), "data-width": b.width && widths.has(b.width) ? b.width : void 0 };
  const cls = ["scr", b.narrow && "narrow", float2 && "float", follow && "follow", moving && "moving"].filter(Boolean).join(" ");
  return body4(b, search3, { cls, attrs, head: head7, barFoot, foot: foot3, float: float2, follow, jump, onJump, cx });
}
function body4(b, { box: box6, hits: hits2, none: none2 }, { cls, attrs, head: head7, barFoot, foot: foot3, float: float2, follow, jump, onJump, cx }) {
  const bs = hits2 ?? b.blocks ?? [];
  const cols2 = hits2 ? null : columns(b);
  if (cols2) return split2(b, cols2, cls, attrs, [box6, ...head7], barFoot, foot3, cx);
  const lead2 = b.pill ? pill3(b.pill, null) : null;
  if (!b.focus && !float2 && !follow) return h4("div", cls, attrs, box6, ...head7, lead2, none2, ...kids4(bs), barFoot, foot3);
  const kept5 = bs.filter(stays);
  const at5 = kept5.findIndex((x) => x.type === "composer");
  const cut = at5 < 0 ? kept5.length : at5;
  const jumpPill = jump.show ? h4("div", "scr-jump-at", null, h4("button", "scr-jump as-surface", { type: "button", "data-unread": jump.unread ? "" : void 0, "aria-label": jump.unread ? "Jump to latest, new messages" : "Jump to latest", onClick: onJump }, svgIcon2("arrow-down"), h4("span", "", null, "Jump to latest"), h4("i", "scr-jump-dot", { "aria-hidden": "true" }))) : null;
  return h4("div", cls, attrs, ...kids4(kept5.slice(0, cut)), ...float2 ? head7 : [], h4("div", "msgs", null, box6, ...float2 ? [] : head7, lead2, none2, ...kids4(bs.filter((x) => !stays(x)))), jumpPill, ...kids4(kept5.slice(cut)), barFoot, foot3);
}

// react/src/kinds/secret.ts
var import_react71 = __toESM(require_react(), 1);
function secret4({ b, hooks: hooks2 }) {
  const cx = (0, import_react71.useContext)(Cx);
  const [v, setV] = (0, import_react71.useState)("");
  const [sending, setSending] = (0, import_react71.useState)(false);
  const field4 = (0, import_react71.useRef)(null);
  const send3 = () => {
    if (!v) return field4.current?.focus();
    setSending(true);
    void cx.act({ action: b.action, block: b.id, values: { ...b.values, [b.name]: v } }).then((ok) => ok && setV("")).finally(() => setSending(false));
  };
  const enter = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    send3();
  };
  const own4 = { ref: field4, type: "password", name: b.name, value: v, placeholder: b.set ? "paste to replace" : b.placeholder ?? "", autoComplete: "new-password", spellCheck: false };
  const input5 = h4("input", "", { ...own4, onChange: (e) => setV(e.target.value), onKeyDown: enter });
  const k = h4("span", "fk", null, b.label ?? b.name, b.set ? h4("span", "set", null, "set \u2713") : null);
  const note3 = h4("div", "ra", null, h4("p", "m sn", null, "sent to the app only, never to the agent"), btn4(sending ? "sending\u2026" : "send", "", void 0, b.action, { onClick: send3 }));
  return h4("div", "secret as-surface", hooks2, ...settled2(b.settled, [h4("label", "fd", null, k, input5), note3]));
}

// react/src/kinds/section.ts
var import_react72 = __toESM(require_react(), 1);
init_clock();

// react/src/device.ts
var off = { "aria-hidden": "true" };
function device2({ b, hooks: hooks2 }) {
  const title3 = h4("span", "dev-t", null, b.header ?? "");
  const chrome = b.frame === "window" ? [h4("div", "dev-h", null, h4("span", "dev-d", off, h4("i", "", null), h4("i", "", null), h4("i", "", null)), title3)] : [h4("i", "dev-n", off), h4("div", "dev-h", null, title3)];
  return h4("div", deviceClass(b), hooks2, ...chrome, h4("div", "dev-s", null, h4("div", "dev-k", null, ...kids4(b.blocks))));
}

// react/src/kinds/section.ts
var GROUP = { waiting: "needs", blocked: "needs", asleep: "idle", in: "working" };
var SH = { needs: "r", working: "g" };
function TraceSection({ b, hooks: hooks2 }) {
  const [open2, setOpen] = (0, import_react72.useState)(() => b.fold?.open === true);
  const [, tick5] = (0, import_react72.useState)(0);
  const summary = traceSummary(b.blocks, b.header);
  (0, import_react72.useEffect)(() => {
    if (!summary.live || b.header) return;
    const t = setInterval(() => tick5((n) => n + 1), 1e3);
    return () => clearInterval(t);
  }, [summary.live, b.header]);
  const live3 = summary.live && !b.header ? traceSummary(b.blocks, b.header, (iso3) => secs(iso3) * 1e3) : summary;
  const prefix = summary.live && !b.header && live3.lead.startsWith(summary.lead);
  const leadText = prefix ? summary.lead : live3.lead;
  const extra = prefix ? live3.lead.slice(summary.lead.length) : "";
  const col = b.column;
  const at5 = col ? { ...hooks2, style: colStyle(col) } : hooks2;
  const cls = `${secClass(b)} tr-sec`;
  const head7 = h4(
    "button",
    "tr-head",
    { type: "button", "aria-label": live3.full, "aria-expanded": String(open2), onClick: () => setOpen((o) => !o) },
    h4("i", "tr-g", { "data-state": summary.state, "aria-hidden": "true" }, summary.glyph),
    h4("span", "tr-sum", null, leadText, extra ? h4("span", "tr-live", null, extra) : null, summary.meta ? h4("span", "tr-meta", null, summary.meta) : null),
    h4("span", "tr-chev", { "aria-hidden": "true" }, "\u203A")
  );
  const list6 = open2 ? (0, import_react72.createElement)(SourceIndexContext.Provider, { value: sourceIndexMap(b.blocks) }, h4("div", "tr-list", null, ...kids4(b.blocks))) : null;
  return h4("section", cls, at5, head7, list6, b.footer ? h4("p", "m foot", null, b.footer) : null);
}
function section3({ b, hooks: hooks2 }) {
  if (b.look === "trace") return (0, import_react72.createElement)(TraceSection, { b, hooks: hooks2 });
  if (b.frame === "window" || b.frame === "phone") return device2({ b, hooks: hooks2 });
  return plain3({ b, hooks: hooks2 });
}
function tabbed2(b, cx, tabs) {
  const pick3 = (t) => h4("button", "", { key: t.id, type: "button", "aria-pressed": t.selected, "data-action": "fold", onClick: () => void cx.act({ action: "fold", block: b.id, values: { tab: t.id } }) }, h4("span", "as-button-label", null, t.label));
  const panes = tabs.map((t, i) => (0, import_react72.createElement)(Block, { key: t.id, b: b.blocks[i] ?? {}, pane: t.selected ? void 0 : "off" }));
  return [h4("div", "col-tabs", { role: "group", "aria-label": b.header ?? b.id }, ...tabs.map(pick3)), h4("div", "cols", null, ...panes)];
}
function body5(b, cx) {
  const tabs = phoneTabs2(b);
  if (tabs.length) return tabbed2(b, cx, tabs);
  return b.columns ? [h4("div", "cols", null, ...kids4(b.blocks))] : kids4(b.blocks);
}
function plain3({ b, hooks: hooks2 }) {
  const cx = (0, import_react72.useContext)(Cx);
  const w2 = (b.header ?? "").split(" ")[0] ?? "";
  const k = GROUP[w2] ?? w2;
  const open2 = b.fold?.open ?? null;
  const ref3 = (0, import_react72.useRef)(null);
  const act5 = (0, import_react72.useRef)(cx.act);
  act5.current = cx.act;
  (0, import_react72.useLayoutEffect)(() => {
    const s = ref3.current;
    if (!s || !b.stretch || open2 === false) return;
    const before2 = new Set(s.children);
    grip(s, b, { act: (a2) => act5.current({ action: a2.action, block: a2.block ?? void 0, values: a2.values }) });
    return () => Array.from(s.children).forEach((n) => before2.has(n) || n.remove());
  }, [b, open2]);
  (0, import_react72.useLayoutEffect)(() => {
    if (ref3.current) shutOver(ref3.current, open2 === false ? b.blocks : null);
  }, [b.blocks, open2]);
  useBackdrop(ref3, b.backdrop);
  const lanes3 = (0, import_react72.useRef)(null);
  (0, import_react72.useLayoutEffect)(() => {
    const row8 = lanes3.current;
    const g = b.move;
    if (!row8 || !g) return;
    return handles(row8, b, g, { act: (a2) => act5.current({ action: a2.action, block: a2.block ?? void 0, values: a2.values }) });
  }, [b]);
  const flip2 = () => void cx.act({ action: "fold", block: b.id, values: { open: !open2 } });
  const said9 = open2 === null ? b.header : btn4(b.header, "sf", void 0, "fold", { "aria-expanded": String(open2), onClick: flip2 }, false, "as-header-label");
  const head7 = b.header ? h4("h3", `sh ${open2 === null ? "as-header-label " : ""}${SH[k] ?? ""}`, null, said9) : null;
  const col = b.column;
  const at5 = col ? { ...hooks2, style: colStyle(col) } : hooks2;
  const cls = secClass(b);
  const bar6 = b.bar?.length ? h4("div", "sbar", null, ...b.bar.map((a2) => pressed4(a2, "scr-rnd", cx, true))) : null;
  const foot3 = b.foot ? h4("div", "sfoot", null, pressed4(b.foot.profile, "sfp", cx), pressed4(b.foot.quick, "scr-rnd", cx, true)) : null;
  if (open2 === false) return h4("section", cls, { ...at5, ref: ref3 }, bar6, head7);
  if (b.move) {
    const row8 = laid2(b, {}).map(
      (l) => h4("div", "lane", { key: l.id, "data-lane": l.id, "data-block": "section", "data-id": l.id, role: "region", "aria-label": l.header }, h4("h4", "lh", null, h4("span", "", null, l.header), h4("span", "ln", { "aria-label": counted2(l.cards.length) }, String(l.cards.length))), h4("div", "lc", l.list ? { "data-block": "list", "data-id": l.list, role: "group", "aria-label": l.list } : null, ...l.cards.length ? kids4(l.cards) : [h4("p", "empty", null, l.empty)]))
    );
    return h4("section", cls, { ...at5, ref: ref3 }, head7, h4("div", "lanes", { ref: lanes3 }, ...row8));
  }
  return h4("section", holder2(cls, b.backdrop), { ...at5, ref: ref3 }, layer2(b.backdrop), bar6, head7, ...body5(b, cx), b.footer ? h4("p", "m foot", null, b.footer) : null, foot3);
}

// react/src/kinds/skeleton.ts
var bone = (b, key4) => typeof b === "string" ? h4("i", b, { key: key4 }) : h4("div", b.cls, { key: key4 }, ...b.kids.map(bone));
function skeleton2({ b, hooks: hooks2 }) {
  const grid5 = b.variant === "table" ? { "--sk-cols": skeletonColumns(b) } : void 0;
  return h4("div", skeletonClass(b), styled({ ...hooks2, "aria-busy": "true", "aria-label": skeletonName(b) }, grid5), h4("div", "skw", { "aria-hidden": "true" }, ...skeletonBones(b).map(bone)));
}

// react/src/kinds/stat.ts
var import_react73 = __toESM(require_react(), 1);
function stat2({ b, hooks: hooks2 }) {
  const cx = (0, import_react73.useContext)(Cx);
  const pick3 = b.items && b.pick?.name ? b.pick : void 0;
  let picked4 = null;
  if (pick3) {
    if (Object.prototype.hasOwnProperty.call(cx.state, pick3.name)) picked4 = cx.state[pick3.name];
    else picked4 = pick3.default ?? null;
  }
  const tile = (i) => {
    const sp = i.spark ?? [];
    const hi = Math.max(1, ...sp);
    const points3 = sp.map((v, x) => `${x},${10 - v / hi * 10}`).join(" ");
    const spark2 = h4("svg", "spark", { viewBox: `0 0 ${sp.length - 1} 10`, preserveAspectRatio: "none", "aria-hidden": "true" }, h4("polyline", "", { points: points3 }));
    const unit4 = i.unit ? [" ", h4("small", "", null, i.unit)] : [];
    const id = pick3 && "id" in i && i.id ? i.id : void 0;
    const fig = figureTileView(i.figure, " st-it");
    const cls = `st as-surface${fig ? " has-fig" : ""} ${i.tone ?? ""}`;
    const tv = toneVar(i.tone);
    const style = tv ? { "--st-c": tv } : void 0;
    if (pick3 && id) {
      const on = picked4 === id;
      const props = {
        type: "button",
        "data-pick": pick3.name,
        "data-tile": id,
        "aria-pressed": on ? "true" : "false",
        style,
        onClick: () => cx.put(pick3.name, on ? null : id)
      };
      return h4("button", cls, props, fig, h4("b", "b-stat__value", null, ticked3(i.value, cx)), ...unit4, h4("span", "m", null, i.label ?? ""), sp.length > 1 ? spark2 : null);
    }
    return h4("div", cls, style ? { style } : null, fig, h4("b", "b-stat__value", null, ticked3(i.value, cx)), ...unit4, h4("span", "m", null, i.label ?? ""), sp.length > 1 ? spark2 : null);
  };
  return h4("div", "stats", hooks2, ...(b.items ?? [b]).map(tile));
}

// react/src/kinds/table.ts
var import_react75 = __toESM(require_react(), 1);

// react/src/columns.ts
function colgroup2(cols2, lead2, widths2) {
  const pre = Array.from({ length: lead2 }, (_, i) => h4("col", "", { key: `p${i}` }));
  const items2 = cols2.map((x) => {
    const width = colWidthCss(widths2[x.id], x.width);
    return h4("col", "", { key: x.id, style: width ? { width } : void 0 });
  });
  return h4("colgroup", "", null, ...pre, ...items2);
}
function resizeHandle2(x, currentPx, commit) {
  const val = colWidthValue(x, currentPx);
  return h4("div", "tbrs", {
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
function bands2(b, cols2, handles2, pick3) {
  const runs = banded(b, cols2);
  if (!runs.length) return null;
  const edges = pinEdges(cols2);
  let at5 = 0;
  const ths = runs.map(([label6, span3], i) => {
    const run5 = cols2.slice(at5, at5 += span3);
    const cls = `${label6 === null ? "" : "band"}${bandPin(run5, edges)}`;
    return h4("th", cls, { key: i, scope: "colgroup", colSpan: span3 }, label6 ?? "");
  });
  return h4("tr", "tbbd", null, handles2 ? h4("th", "tbg", null) : null, pick3 ? h4("th", "tbc", null) : null, ...ths);
}
function columnsPanel2(b, l, tick5, press5, set) {
  const all = arranged(b, l);
  const rows5 = all.map((x, i) => {
    const show3 = (on) => set({ ...l, hidden: on ? l.hidden.filter((id) => id !== x.id) : [...l.hidden, x.id] });
    const step7 = (by, t, said9) => press5(t, `Move ${x.label} ${said9}`, () => set(moved2(b, l, x.id, by)), i === 0 || i + by < 1 || i + by >= all.length);
    return h4("div", "tbmr", { key: x.id }, h4("label", "", null, tick5(i === 0 || !l.hidden.includes(x.id), `Show ${x.label}`, show3, i === 0), x.label), step7(-1, "\u2191", "earlier"), step7(1, "\u2193", "later"));
  });
  const reset = l.widths && Object.keys(l.widths).length ? btn4("reset widths", "", void 0, void 0, {
    key: "rw",
    onClick: () => {
      const { widths: _, ...rest } = l;
      set(rest);
    }
  }) : null;
  return h4("div", "tbm", { role: "group", "aria-label": "Columns" }, ...rows5, reset);
}
function densityPanel2(now2, pick3, close3, lang) {
  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close3();
    }
  };
  const items2 = DENSITIES.map(
    ([value3, key4]) => h4("button", "tbmd", { key: value3, type: "button", role: "radio", "aria-checked": String(value3 === now2), onClick: () => pick3(value3) }, word(lang, key4))
  );
  return h4("div", "tbm", { role: "radiogroup", "aria-label": word(lang, "rowDensity"), onKeyDown }, ...items2);
}

// react/src/table-cell.ts
var thai = () => document.documentElement.lang.startsWith("th");
var shown8 = (c, v) => cellText(c, v, thai());
var pk2 = (p) => `${p.row}
${p.col}`;
var isIds2 = (v) => Array.isArray(v) && v.every((x) => typeof x === "string");
var isEdit2 = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && "value" in v;
function badgeNode(b) {
  const tv = toneVar(b.tone);
  const attrs = b.hint || tv ? { title: b.hint || void 0, "aria-description": b.hint || void 0, style: tv ? { "--tc": tv } : void 0 } : null;
  return h4("span", b.tone ? `tag ${b.tone} tbdg` : "tag tbdg", attrs, b.text);
}
function wrapCell2(kids5, typed5, badge5, sub, ing, bad, edit2) {
  const under3 = sub ? [h4("span", "tbsub", { key: "sub" }, sub)] : [];
  if (!badge5) return [...typed5 ? [h4("span", "tbf", null, ...kids5)] : kids5, ...edit2, ...under3];
  const inner = typed5 ? h4("span", ["tbe", ing ? "ing" : "", bad ? "bad" : ""].filter(Boolean).join(" "), null, h4("span", "tbf", null, ...kids5), ...edit2) : h4("span", "tbtx", null, ...kids5);
  return [h4("span", "tbv", null, inner, badgeNode(badge5)), ...under3];
}
function groupHead2(g, lead2, items2, span3) {
  return h4("td", "start p-title tbgh", { key: "head", colSpan: span3 }, lead2, h4("span", "tbgl", null, g.label), g.meta ? h4("span", "tbgm", null, g.meta) : null, h4("span", "tbgn", null, String(items2)));
}
function sheetNode(inner, typed5, badge5, ing, bad, attrs) {
  const cls = [ing ? "ing" : "", bad ? "bad" : ""].filter(Boolean).join(" ");
  if (!badge5) return h4("span", ["shv", cls].filter(Boolean).join(" "), attrs, ...inner);
  const slot2 = h4("span", [typed5 ? "tbe" : "tbtx", typed5 ? cls : ""].filter(Boolean).join(" "), null, ...inner);
  return h4("span", "shv has-bdg", attrs, slot2, badgeNode(badge5));
}
function cell4(tag3, c, part3, kids5, blank2, attrs = {}, edges, px5, wrap = false) {
  const sized4 = px5 !== void 0 || !!c.width;
  const edge3 = edges && (edges.start === c.id || edges.end === c.id);
  const body7 = wrap && tag3 === "td" && sized4 && edge3 && kids5.length ? [h4("span", "tbtr", null, ...kids5)] : kids5;
  const cls = `${atEnd(c) ? "end" : "start"} k-${c.kind} p-${part3}${sized4 ? " w" : ""}${px5 !== void 0 ? " rw" : ""}${c.highlight ? " hl" : ""}${blank2 ? " nil" : ""}${pin(c, edges)}`;
  const width = colWidthCss(px5, c.width);
  const style = width ? { "--w": width } : void 0;
  return h4(tag3, cls, { "data-l": c.label, ...attrs, style }, ...body7);
}
var slide2 = slideRows;
function fillBar2(b, f) {
  const col = f && f.rows.length ? b.columns.find((c) => c.id === f.col) : void 0;
  if (!f || !col) return null;
  return h4("div", "tbfs", { role: "status", "aria-live": "polite" }, fillStatus(col, f.value, f.rows.length, thai()));
}
var liveFill = /* @__PURE__ */ new WeakMap();
function fillHandle(ops) {
  const wire2 = (el4) => {
    if (!el4) return;
    const first4 = !liveFill.has(el4);
    liveFill.set(el4, ops);
    if (!first4) return;
    wireFill(el4, {
      box: () => liveFill.get(el4)?.box() ?? null,
      rows: () => liveFill.get(el4)?.rows() ?? [],
      b: () => liveFill.get(el4)?.b() ?? ops.b(),
      row: ops.row,
      col: ops.col,
      show: (f) => liveFill.get(el4)?.show(f),
      send: (v, ids2) => liveFill.get(el4)?.send(v, ids2)
    });
  };
  return h4("span", "tbfh", { key: "fh", "aria-hidden": "true", title: "Drag to fill down (Ctrl/\u2318+D)", ref: wire2 });
}
function fillButton2(b, rows5, r, x, liveRow, send3) {
  const targets = fillTargets(b, rows5, r.id, x.id);
  if (!targets.length) return null;
  const onClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    commitFill(b, liveRow() ?? r, x, e.currentTarget.parentElement?.querySelector(".tbi") ?? null, targets, send3);
  };
  const onMouseDown = (e) => e.preventDefault();
  return btn4("Fill down", "shfd", void 0, void 0, { key: "fd", "aria-label": `Fill down ${x.label}`, onMouseDown, onClick });
}

// react/src/table+window.ts
var import_react74 = __toESM(require_react(), 1);
init_windowed();
function reveal2(v, d3, row8) {
  const win = v.win, k = v.lines.findIndex((i) => d3.rows[i]?.id === row8);
  if (!win || k < 0 || k >= win.start && k < win.end) return;
  const h5 = tall2(v, d3);
  v.st.top = Math.max(0, offset(k, h5) - Math.max(0, (viewHeight(v.st.view) - h5(k)) / 2));
  v.st.jump = true;
  v.win = span2(v.lines.length, h5, v.st.top, viewHeight(v.st.view));
}
var lines5 = (d3) => {
  const seen3 = new Set(drawn3(d3.rows));
  return d3.rows.flatMap((r, i) => seen3.has(r) ? [i] : []);
};
var heads = (v) => v.b.bands?.length ? 2 : 1;
var tall2 = (v, d3) => (k) => v.st.hs.of(d3.rows[v.lines[k] ?? 0]?.id ?? "");
function pad3(d3, key4, px5) {
  const span3 = (d3.handles ? 1 : 0) + (d3.pick ? 1 : 0) + d3.cols.length + (d3.ed ? 1 : 0);
  return h4("tr", "tbv-pad", { key: key4, "aria-hidden": "true" }, h4("td", "", { colSpan: span3, style: { blockSize: `${px5}px` } }));
}
function useWindow(v, d3) {
  const { b, st } = v;
  v.lines = lines5(d3);
  if (windowed(b.virtualize, b.rows.length)) v.win = span2(v.lines.length, tall2(v, d3), st.top, viewHeight(st.view));
  const moved7 = (win2, top3) => {
    const now2 = span2(v.lines.length, tall2(v, d3), top3, st.view);
    return now2.start !== win2.start || now2.end !== win2.end || Math.abs(now2.top - win2.top) > 1 || Math.abs(now2.bottom - win2.bottom) > 1;
  };
  (0, import_react74.useLayoutEffect)(() => {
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
    if (moved7(win2, st.top)) v.draw();
  });
  const win = v.win;
  if (!win) return { port: null, count: void 0 };
  const onScroll = (e) => {
    const port = e.currentTarget, tb = port.querySelector("tbody");
    if (!tb) return;
    st.top = Math.max(0, port.getBoundingClientRect().top - tb.getBoundingClientRect().top);
    st.view = port.clientHeight;
    if (moved7(win, st.top)) v.draw();
  };
  return { port: { tabIndex: 0, "aria-label": b.title ?? "Table", onScroll }, count: v.lines.length + heads(v) };
}
function windowRows2(v, d3, draw4) {
  const win = v.win;
  const row8 = (k) => {
    const i = v.lines[k] ?? 0, r = d3.rows[i];
    if (!r) return [];
    const [tr, ...rest] = draw4(i, r);
    return [win && (0, import_react74.isValidElement)(tr) ? (0, import_react74.cloneElement)(tr, { "aria-rowindex": k + 1 + heads(v) }) : tr, ...rest];
  };
  return win ? [win.top ? pad3(d3, "~top", win.top) : null, ...Array.from({ length: win.end - win.start }, (_, n) => row8(win.start + n)).flat(), win.bottom ? pad3(d3, "~bottom", win.bottom) : null] : v.lines.flatMap((_, k) => row8(k));
}

// react/src/table-detail.ts
var detailOf = (r, x) => r.detail?.find((d3) => (d3.column ?? null) === (x?.id ?? null));
function toggle4(b, r, d3, x, label6, send3) {
  const open2 = d3.open === true;
  const values6 = { row: r.id, ...x ? { column: x.id } : {}, open: !open2 };
  const attrs = { key: `fold:${x?.id ?? ""}`, "aria-label": `${open2 ? "Close" : "Open"} ${x ? `${x.label} of ` : ""}${named3(b, r)}`, "aria-expanded": String(open2), onClick: (e) => (e.stopPropagation(), send3("fold", values6)) };
  return btn4(label6, x ? "tbxp" : "tbfd", void 0, "fold", attrs);
}
function opener3(b, r, x, first4, text8, content2, send3) {
  const own4 = detailOf(r, x), row8 = first4 ? detailOf(r, null) : void 0;
  const body7 = own4 ? [toggle4(b, r, own4, x, text8, send3)] : content2;
  return row8 ? [toggle4(b, r, row8, null, row8.open === true ? "\u25BE" : "\u25B8", send3), ...body7] : body7;
}
function details2(r, span3) {
  const open2 = (r.detail ?? []).filter((d3) => d3.open === true);
  return open2.map((d3) => h4("tr", "tbdt", { key: `${r.id}/${d3.column ?? ""}`, "data-id": `${r.id}/${d3.column ?? ""}` }, h4("td", "", { colSpan: span3 }, ...kids4(d3.blocks))));
}

// react/src/kinds/table.ts
var FORMAT = { csv: "CSV", xlsx: "Excel" };
var w = (v, k, vars4) => word(v.lang, k, vars4);
var send2 = (v, action, values6) => void v.c.act({ action, block: v.b.id, values: values6 });
var go2 = (v, f) => ({ onClick: () => (f(), v.draw()) });
var sent4 = (v, row8, col) => {
  const c = held2(v.c, { block: v.b, rules: grid, grab: { row: row8, column: col }, item: pk2({ row: row8, col }) });
  return isEdit2(c) ? c.value : void 0;
};
var waits2 = (v, r) => v.b.columns.some((x) => sent4(v, r.id, x.id) !== void 0);
var sort = (v) => v.b.columns.find((x) => x.id === v.st.sort?.by);
var layout = (st) => ({ hidden: [...st.hidden], order: st.order, ...st.density ? { density: st.density } : {}, ...Object.keys(st.widths).length ? { widths: st.widths } : {} });
var saveLayout = (v, l) => (v.st.hidden = new Set(l.hidden), v.st.order = l.order, v.st.density = l.density, v.st.widths = { ...l.widths }, v.keep(), v.draw());
var setWidth = (v, id, px5) => {
  const next = { ...v.st.widths };
  if (px5 === null) delete next[id];
  else next[id] = px5;
  const { widths: _, ...base2 } = layout(v.st);
  saveLayout(v, Object.keys(next).length ? { ...base2, widths: next } : base2);
};
var narrowed = (st) => !!st.q || st.filters.length > 0;
var applyFilters = (v, next) => (v.st.filters = next, saveTableFilters(v.b, v.cx.store, v.cx.screen, next), v.draw(), v.b.filters?.action && send2(v, v.b.filters.action, { query: v.st.q, filters: next }));
var unfilter = (v) => (clearTimeout(v.st.qTimer), v.st.q = "", v.st.filters = [], saveTableFilters(v.b, v.cx.store, v.cx.screen, []), v.b.filters?.action && send2(v, v.b.filters.action, { query: "", filters: [] }));
var cellAt2 = (v, p) => Array.from(v.box.current?.querySelectorAll("tbody td[data-c]") ?? []).find((td) => td.dataset["c"] === p.col && td.parentElement?.dataset["id"] === p.row);
var fit5 = (ids2, i, by) => ids2[Math.max(0, Math.min(ids2.length - 1, ids2.indexOf(i) + by))] ?? i;
function tick4(v, on, label6, set, mixed = false, cls = "", off2 = false) {
  const ref3 = (e) => {
    if (e) e.indeterminate = mixed;
  };
  const change = (e) => (set(e.target.checked), v.draw());
  return h4("input", cls, { type: "checkbox", checked: on, disabled: off2 || void 0, "aria-label": label6, ref: ref3, onClick: (e) => e.stopPropagation(), onChange: change });
}
var box4 = (v, r, x, on, live3) => h4("input", "tbck", { type: "checkbox", checked: on, readOnly: true, disabled: !live3 || void 0, tabIndex: -1, "aria-label": `${x.label}, ${named3(v.b, r)}`, onClick: (e) => e.preventDefault() });
function flip(v, p) {
  const { b, st } = v;
  const r = b.rows.find((r2) => r2.id === p.row);
  if (!b.edit || !r || sent4(v, p.row, p.col) !== void 0) return;
  const show3 = (at5) => (at5 === "refused" && (st.no = pk2(p)), v.draw());
  st.no = "";
  ticked2(cellAt2(v, p), v.c, { block: b, gesture: b.edit, rules: grid, grab: { row: p.row, column: p.col }, item: pk2(p), show: show3 }, String(cellValue(r.cells[p.col]) !== true));
}
function picker4(v, r, x, field4) {
  const { b, st } = v;
  const p = { row: r.id, col: x.id };
  const k = `${field4 ? "f" : "c"}
${pk2(p)}`;
  const g = b.edit;
  if (st.pick !== k || !g) return null;
  const pick3 = (value3) => {
    const show3 = (at5) => (at5 === "refused" && (st.no = pk2(p)), v.draw());
    st.no = st.pick = "";
    ticked2(cellAt2(v, p), v.c, { block: b, gesture: g, rules: grid, grab: { row: r.id, column: x.id }, item: pk2(p), show: show3 }, value3);
    v.draw();
  };
  const closed = () => st.pick === k && (st.pick = "", v.draw());
  return options2(`${b.id ?? ""}-${k}`, `${x.label}, ${named3(b, r)}`, x.options ?? [], cellValue(r.cells[x.id]), pick3, closed, field4);
}
var pickTick = (v, on, label6, set, mixed = false, cls = "") => h4("label", cls ? `tbtk ${cls}` : "tbtk", { onClick: (e) => e.stopPropagation() }, tick4(v, on, label6, set, mixed));
var every = (v, d3, cls = "") => pickTick(v, d3.all, "Select all shown rows", (on) => v.st.sel = new Set(on ? d3.items.map((r) => r.id) : []), d3.sel > 0 && !d3.all, cls);
var menu4 = (v, name, label6) => btn4(label6, "", void 0, void 0, { "aria-expanded": String(v.st.menu === name), ...go2(v, () => v.st.menu = v.st.menu === name ? "" : name) });
function exporter(v, d3, f) {
  const label6 = v.b.export?.length === 1 ? `${w(v, "export")} ${(FORMAT[f] ?? f).toLowerCase()}` : FORMAT[f] ?? f;
  const values6 = () => ({ format: f, columns: d3.cols.map((x) => x.id), sort: v.st.sort, q: v.st.q, facets: legacyFacets(v.st.filters), filters: v.st.filters, rows: [...v.st.sel] });
  return btn4(label6, "", void 0, "export", { onClick: () => send2(v, "export", values6()) });
}
function sorter(v, d3) {
  const opts = [h4("option", "", { value: "" }, w(v, "sortSent"))];
  for (const x of d3.cols) if (x.sort !== false) for (const dir of ["asc", "desc"]) opts.push(h4("option", "", { value: `${x.id}:${dir}` }, w(v, "sortBy", { col: x.label.toLowerCase(), dir: dir === "asc" ? "\u2191" : "\u2193" })));
  const change = (e) => {
    const [by, dir] = e.target.value.split(":");
    v.st.sort = by && (dir === "asc" || dir === "desc") ? { by, dir } : null;
    v.draw();
  };
  return h4("select", "tbs", { "aria-label": w(v, "sortLabel"), value: v.st.sort ? `${v.st.sort.by}:${v.st.sort.dir}` : "", onChange: change }, ...opts);
}
function bar4(v, d3) {
  const { b, st } = v, n = b.rows.filter((r) => !r.group).length, dens = densityOf(b, st);
  if (!n && !b.title && !d3.sel && !st.filters.length && !b.filters) return [];
  const ui = tableFilterUi2(b, v.cx, v.box, st.filters, st.q, d3.sel, n, (next) => applyFilters(v, next), () => (unfilter(v), v.draw()));
  const emit = (act5, vals) => send2(v, act5, vals);
  const onQ = (e) => applyTableSearch(b, st, e.target.value, v.draw, emit);
  const onQKey = (e) => submitTableSearchOnEnter(e.key, b, st, emit);
  const q = h4("input", "tbq", { key: "q", type: "search", placeholder: w(v, "filter"), value: st.q, "aria-label": `Filter ${b.title ?? "rows"}`, onChange: onQ, onKeyDown: onQKey });
  const out2 = [];
  if (d3.pick) out2.push(every(v, d3, "tbk"));
  if (d3.sel) {
    out2.push(h4("b", "tbt", null, w(v, "selected", { n: d3.sel })));
    for (const a2 of b.select?.actions ?? []) out2.push(btn4(a2.label, a2.bad ? "bad" : "", void 0, a2.action, { onClick: () => send2(v, a2.action, { rows: [...st.sel] }) }));
    out2.push(h4("span", "tbn", null));
  } else out2.push(b.title ? h4("b", "tbt", null, b.title) : null, b.hide?.includes("count") ? null : h4("span", "tbn", null, narrowed(st) ? w(v, "rowsOf", { n: d3.items.length, m: n }) : w(v, n === 1 ? "row1" : "rowsN", { n })));
  if (b.reorder && !d3.sel && (st.sort || narrowed(st))) out2.push(h4("span", "tbn", null, `${st.sort ? "sorted" : "filtered"}, so rows stay put`), btn4(w(v, "asSent"), "", void 0, void 0, go2(v, () => (st.sort = null, unfilter(v)))));
  if (n && !d3.sel) {
    if (b.filter !== false) out2.push(q);
    if (ui.inline) out2.push(ui.inline);
    out2.push(sorter(v, d3));
    if (b.columns.length > 2 && !b.hide?.includes("columns")) out2.push(menu4(v, "columns", st.hidden.size ? w(v, "colsHidden", { n: st.hidden.size }) : w(v, "columns")));
    if (!b.hide?.includes("density")) out2.push(menu4(v, "density", densityLabel(dens, v.lang)));
  }
  const formats = n ? b.export ?? [] : [];
  if (formats.length === 1 && formats[0]) out2.push(exporter(v, d3, formats[0]));
  else if (formats.length) out2.push(menu4(v, "export", w(v, "export")));
  if (d3.sel) out2.push(btn4(w(v, "clear"), "", void 0, void 0, go2(v, () => st.sel.clear())));
  const menus = [];
  const tk = (on, label6, set, off2 = false) => tick4(v, on, label6, set, false, "", off2);
  const press5 = (t, label6, f, off2) => btn4(t, "", void 0, void 0, { "aria-label": label6, ...go2(v, f) }, off2);
  if (st.menu === "columns" && !d3.sel && n && !b.hide?.includes("columns")) menus.push(columnsPanel2(b, layout(st), tk, press5, (l) => saveLayout(v, l)));
  if (st.menu === "density" && !d3.sel && n && !b.hide?.includes("density"))
    menus.push(
      densityPanel2(
        dens,
        (val) => (st.menu = "", saveLayout(v, { ...layout(st), density: val })),
        () => (st.menu = "", v.draw(), Array.from(v.box.current?.querySelectorAll(".tbh button") ?? []).find((e) => e.textContent?.startsWith(w(v, "density")))?.focus()),
        v.lang
      )
    );
  const note3 = d3.sel ? w(v, "exportSel", { n: d3.sel }) : w(v, "exportAll", { n: d3.items.length });
  if (st.menu === "export" && formats.length > 1) menus.push(h4("div", "tbm", null, ...formats.map((f) => exporter(v, d3, f)), h4("p", "note", null, note3)));
  return [h4("div", "tbh", { key: "tbh" }, ...out2), ...ui.strip ? [ui.strip] : [], ...menus];
}
function head6(v, d3) {
  const ths = d3.cols.map((x) => {
    const on = v.st.sort?.by === x.id ? v.st.sort.dir : null;
    const u = unit(x);
    const label6 = [h4("span", "", null, x.label), u ? h4("span", "tbu", null, u) : null, h4("i", "", null, on === "asc" ? "\u2191" : on === "desc" ? "\u2193" : "")];
    const cycle = () => v.st.sort = on === "desc" ? null : { by: x.id, dir: on === "asc" ? "desc" : "asc" };
    const inner = x.sort === false ? label6 : [h4("button", "tsh", { type: "button", ...go2(v, cycle) }, ...label6)];
    const kids5 = [...inner, resizeHandle2(x, v.st.widths[x.id], (px5) => setWidth(v, x.id, px5))];
    const fs = v.b.edit ? fillScope(v.b, x) : null;
    return cell4("th", x, "meta", kids5, false, { key: x.id, scope: "col", "aria-sort": on === "asc" ? "ascending" : on === "desc" ? "descending" : void 0, "data-fill": fs ?? void 0 }, d3.edges, v.st.widths[x.id]);
  });
  return h4("thead", "", null, bands2(v.b, d3.cols, d3.handles, d3.pick), h4("tr", "", null, d3.handles ? h4("th", "tbg", null) : null, d3.pick ? h4("th", "tbc", null, every(v, d3)) : null, ...ths));
}
function sendFill(v, col, value3, ids2) {
  v.st.no = "";
  applyFill(v.b, v.c, col, value3, ids2, (p, at5) => (at5 === "refused" && (v.st.no = pk2(p)), v.draw()), (p) => cellAt2(v, p));
  v.draw();
}
function grip2(v, r) {
  const g = v.b.reorder;
  if (!g || !grid.word(v.b, r.id)) return h4("td", "tbg", null);
  const wire2 = (hd) => {
    const td = hd?.parentElement;
    if (!hd || !td || v.wired.has(hd)) return;
    v.wired.add(hd);
    const reach2 = (_, dy) => Math.round(dy / (td.offsetHeight || 1));
    gestured(hd, v.c, { block: v.b, gesture: g, rules: grid, grab: r.id, item: r.id, reach: reach2, show: (o) => slide2(v.b, v.box.current, isIds2(o) ? o : null, r.id) });
  };
  return h4("td", "tbg", null, h4("button", "b-hd", { type: "button", "aria-label": `Move ${named3(v.b, r)}`, "data-act": g.action, ref: wire2 }, "\u2261"));
}
function input4(v, r, x, field4) {
  const { b, st } = v;
  const p = { row: r.id, col: x.id };
  const ik = `${field4 ? "f" : "c"}
${pk2(p)}`;
  const was = cellValue(r.cells[x.id]);
  const typed5 = field4 ? null : st.open?.typed ?? null;
  const gesture2 = b.edit;
  const wire2 = (e) => {
    if (!e || !gesture2 || v.wired.has(e)) return;
    v.wired.add(e);
    if (!field4 && e.offsetParent === null) return st.open = null, v.draw();
    const show3 = (now2, ch) => {
      if (now2 === "previewing" && isEdit2(ch)) st.typed = { ...p, value: ch.value };
      if (now2 === "refused") st.no = pk2(p);
      if (now2 !== "previewing" && now2 !== "dragging") st.typed = null;
      if (now2 === "dragging") st.bad.add(ik);
      else st.bad.delete(ik);
      if (now2 !== "pressed") v.draw();
    };
    const left = (how) => {
      st.bad.delete(ik);
      if (field4) return st.fields.set(x.id, (st.fields.get(x.id) ?? 0) + 1), v.draw();
      st.open = null;
      const d3 = shows(v), ids2 = along(d3.rows, p.col), cols2 = d3.cols.map((i) => i.id);
      const [dr, dc] = { down: [1, 0], right: [0, 1], left: [0, -1] }[how] ?? [0, 0];
      if (how !== "blur") st.cur = { row: fit5(ids2, p.row, dr), col: fit5(cols2, p.col, dc) }, st.focus = true;
      v.draw();
    };
    edited(e, v.c, { block: b, gesture: gesture2, rules: grid, grab: { row: p.row, column: p.col }, item: pk2(p), show: show3, left });
    if (!field4) st.no = "", e.focus();
  };
  const value3 = typed5 ?? (typeof was === "number" ? String(was) : typeof was === "string" ? was : "");
  const box6 = h4("input", "tbi", { key: `${ik}
${st.fields.get(x.id) ?? 0}`, defaultValue: value3, "aria-label": `${x.label}, ${named3(b, r)}`, "aria-invalid": st.bad.has(ik) ? "true" : void 0, ref: wire2 });
  return [box6, st.bad.has(ik) ? h4("span", "tbx", null, x.kind === "date" ? "not a date (2026-01-31)" : x.kind === "pick" ? "not an option" : "not a number") : null];
}
function fold4(v, r) {
  const open2 = r.fold?.open;
  if (open2 === void 0) return null;
  const go3 = (e) => (e.stopPropagation(), send2(v, "fold", { row: r.id, open: !open2 }));
  return btn4(open2 ? "\u25BE" : "\u25B8", "tbfd", void 0, "fold", { key: "fold", "aria-label": `${open2 ? "Collapse" : "Expand"} ${named3(v.b, r)}`, "aria-expanded": String(open2), onClick: go3 });
}
function group2(v, d3, i) {
  const r = d3.rows[i] ?? { id: "", cells: {} };
  const items2 = itemsOf(d3.rows, i);
  const tds = r.head ? [groupHead2(r.head, fold4(v, r), items2.length, d3.cols.length)] : d3.cols.map((x, j) => {
    if (j === 0) return own2(v, d3, r, x, j, waits2(v, r), [fold4(v, r)], [h4("span", "tbgn", null, String(items2.length))], false);
    if (r.cells[x.id] !== void 0) return own2(v, d3, r, x, j, waits2(v, r));
    const sub = x.total && x.total !== "count" ? total(x, items2) : null;
    const wait = sub && cellRole(v.b, x) === "app" && items2.some((it) => waits2(v, it));
    return cell4("td", x, d3.role[j] ?? "meta", sub ? [sub[1]] : [], !sub, { key: x.id, className: wait ? "wait" : void 0 }, d3.edges, v.st.widths[x.id]);
  });
  const rtv = toneVar(r.tone);
  return h4("tr", `grp ${tone(r)}`.trim(), { key: r.id, "data-id": r.id, style: rtv ? { "--t": rtv } : void 0 }, d3.handles ? grip2(v, r) : null, d3.pick ? h4("td", "tbc", null) : null, ...tds);
}
function actBtn2(a2, block, cx) {
  const url2 = urlOf2(a2.tap);
  const cls = ["tba", a2.style ?? "", a2.tone ?? ""].filter(Boolean).join(" ");
  const k = actionOf(a2), tv = toneVar(a2.tone);
  const onClick = (e) => {
    e.stopPropagation();
    if (!url2) {
      if (a2.tap) haptic(a2.haptic), cx.tap(a2.tap);
      else void cx.act({ action: a2.action ?? "", block, values: a2.values ?? {}, confirm: a2.confirm, haptic: a2.haptic, form: a2.form });
    }
  };
  return btn4(a2.label, cls, url2, sends3(a2.tap, a2.action), { "data-act": k || void 0, style: tv ? { "--tc": tv } : void 0, onClick }, k !== void 0 && cx.v.acts.has(k));
}
function content(v, r, x, typed5) {
  const raw = at2(r, x.id), c = cellValue(raw), t = shown8(x, raw);
  if (x.kind === "check" && (typeof c === "boolean" || typed5)) return [box4(v, r, x, c === true, typed5)];
  if (c === void 0) return [];
  if (x.kind === "act" && isAct(c)) return [actBtn2(c, v.b.id, v.cx)];
  if (Array.isArray(c)) {
    const tv2 = toneVar(x.tone);
    return x.kind === "spark" && c.length ? [h4("svg", `tbsp ${x.tone ?? ""}`, { viewBox: "0 0 100 24", preserveAspectRatio: "none", role: "img", "aria-label": t, style: tv2 ? { "--tc": tv2 } : void 0 }, h4("polyline", "", { points: sparkPoints(c) }))] : [t];
  }
  if (typeof c === "object" && "text" in c) {
    const tv2 = toneVar(c.tone);
    return [h4("span", `tag ${c.tone ?? ""}`, tv2 ? { style: { "--tc": tv2 } } : null, t)];
  }
  if (x.kind !== "bar") return [t];
  const max = x.max ?? Math.max(1, ...v.b.rows.map((r2) => cellValue(at2(r2, x.id))).filter((n) => typeof n === "number"));
  const tv = toneVar(x.tone);
  return [h4("span", `tbb ${x.tone ?? ""}`, tv ? { style: { "--tc": tv } } : null, h4("i", "", { style: { width: `${Math.min(1, Math.max(0, Number(c) / max)) * 100}%` } })), t];
}
function marks4(v, r, x, wait, out2, ing) {
  const p = pk2({ row: r.id, col: x.id }), f = v.st.fill;
  return [out2 ? "sent" : "", wait ? "wait" : "", v.st.no === p ? "no" : "", ing ? "ing" : "", ing && v.st.bad.has(`c
${p}`) ? "bad" : "", r.estimated?.includes(x.id) ? "est" : "", f?.row === r.id && f.col === x.id ? "fill-src" : "", f?.col === x.id && f.rows.includes(r.id) ? "fill" : ""].filter(Boolean).join(" ");
}
function aria(v, d3, r, x, typed5, out2, fs) {
  const { b } = v;
  const c = at2(r, x.id), t = shown8(x, c), k = cellRole(b, x), p = { row: r.id, col: x.id };
  return {
    title: x.width && c !== void 0 ? t : void 0,
    ...d3.ed ? { "data-c": x.id, tabIndex: d3.tab === pk2(p) ? 0 : -1, "aria-label": [x.label, named3(b, r), ...t ? [t] : []].join(", ") } : {},
    "data-act": typed5 && b.edit ? b.edit.action : void 0,
    ...fs ? { "data-fill": fs, "aria-keyshortcuts": "Control+D Meta+D Alt+ArrowDown" } : {},
    ...k === "fx" ? { "aria-readonly": "true", "aria-description": "worked out" } : {},
    "aria-busy": out2 ? "true" : void 0
  };
}
function ownFill(v, d3, r, x, typed5) {
  const fs = d3.ed && !r.group && typed5 ? fillScope(v.b, x) : null;
  if (!fs || !fillTargets(v.b, d3.rows, r.id, x.id).length) return [fs, null];
  return [fs, fillHandle({ box: () => v.box.current, rows: () => shows(v).rows, b: () => v.b, row: r.id, col: x.id, show: (f) => (v.st.fill = f, v.draw()), send: (val, ids2) => sendFill(v, x.id, val, ids2) })];
}
function ownWrap(wrap, field4, badge5, ing, fh, picking, kidsLen) {
  return wrap && !field4 && !badge5 && !ing && !fh && !picking && kidsLen > 0;
}
function own2(v, d3, r, x, i, wait, lead2 = [], tail2 = [], wrap = true) {
  const { b, st } = v;
  const c = at2(r, x.id), k = cellRole(b, x), p = { row: r.id, col: x.id };
  const typed5 = k === "ed" && !r.fixed, field4 = typed5 && x.kind !== "check", badge5 = cellBadge(c), kids5 = r.group ? content(v, r, x, typed5) : opener3(b, r, x, i === 0, shown8(x, c), content(v, r, x, typed5), (a2, vs) => send2(v, a2, vs));
  const out2 = sent4(v, r.id, x.id) !== void 0, ing = st.open !== null && pk2(st.open) === pk2(p), bad = ing && st.bad.has(`c
${pk2(p)}`);
  const [fs, fh] = ownFill(v, d3, r, x, typed5);
  const attrs = { key: x.id, className: marks4(v, r, x, k === "app" && wait, out2, ing && !badge5) || void 0, ...aria(v, d3, r, x, typed5, out2, fs) };
  const inner = [...lead2, ...wrapCell2(kids5, field4, badge5, cellSub(c), ing, bad, ing ? input4(v, r, x, false) : []), ...tail2, fh, picker4(v, r, x, false)];
  const canWrap = ownWrap(wrap, field4, badge5, ing, fh, st.pick === `c
${pk2(p)}`, kids5.length);
  return cell4("td", x, d3.role[i] ?? "meta", inner, c === void 0 && !typed5, attrs, d3.edges, st.widths[x.id], canWrap);
}
function item3(v, d3, r) {
  const { b, st } = v;
  const cls = [r.tap && !d3.ed ? "tap" : "", st.changed.has(r.id) ? "chg" : "", st.fresh.has(r.id) ? "b-late" : "", st.sel.has(r.id) ? "sel" : "", tone(r)].filter(Boolean).join(" ");
  const tap = r.tap;
  const wait = waits2(v, r);
  const tds = d3.cols.map((x, i) => own2(v, d3, r, x, i, wait));
  const edit2 = d3.ed ? h4("td", "tbo", null, h4("button", "", { type: "button", "aria-label": `Edit ${named3(b, r)}`, ...go2(v, () => st.sheet = r.id) }, "\u203A")) : null;
  const pick3 = d3.pick ? h4("td", "tbc", null, pickTick(v, st.sel.has(r.id), `Select ${r.id}`, (on) => on ? st.sel.add(r.id) : st.sel.delete(r.id))) : null;
  const rtv = toneVar(r.tone);
  return h4("tr", cls, { key: r.id, "data-id": r.id, style: rtv ? { "--t": rtv } : void 0, onClick: tap && !d3.ed ? () => v.tap(tap) : void 0 }, d3.handles ? grip2(v, r) : null, pick3, ...tds, edit2);
}
function body6(v, d3, cx) {
  const { b, st } = v;
  const span3 = d3.cols.length + (d3.pick ? 1 : 0) + (d3.handles ? 1 : 0) + (d3.ed ? 1 : 0);
  const rows5 = windowRows2(v, d3, (i, r) => r.group ? [group2(v, d3, i)] : [item3(v, d3, r), ...details2(r, span3)]);
  if (!d3.items.length) {
    const clear = b.rows.length ? btn4(w(v, "clear"), "", void 0, void 0, go2(v, () => (unfilter(v), v.unseek()))) : null;
    const p = b.rows.length ? h4("p", "empty", null, st.q ? `${w(v, "nomatch", { q: st.q })} ` : "No rows match the filters. ", clear) : emptyView(b.empty ?? "No rows yet.", cx, b.id);
    rows5.push(h4("tr", "", { key: "~" }, h4("td", "", { colSpan: d3.cols.length + (d3.pick ? 1 : 0) + (d3.handles ? 1 : 0) }, p)));
  }
  return h4("tbody", "", d3.ed ? keys2(v) : null, ...rows5);
}
function foot2(v, d3) {
  if (!d3.items.length || !d3.cols.some((x) => x.total)) return null;
  const wait = d3.items.some((r) => waits2(v, r));
  const firstPin = d3.cols[0] ? pin(d3.cols[0], d3.edges) : "";
  const tds = d3.cols.slice(1).map((x, j) => {
    const i = j + 1;
    const t = total(x, d3.items);
    const part3 = d3.role[i] === "title" ? "meta" : d3.role[i] ?? "meta";
    return cell4("td", x, part3, t ? [...t[0] ? [h4("span", "agg", null, t[0]), " "] : [], t[1]] : [], !t, { key: x.id, className: t && wait && cellRole(v.b, x) === "app" ? "wait" : void 0 }, d3.edges, v.st.widths[x.id]);
  });
  return h4("tfoot", "", null, h4("tr", "", null, d3.handles ? h4("td", "tbg", null) : null, d3.pick ? h4("td", "tbc", null) : null, h4("th", `p-title${firstPin}`, { scope: "row" }, w(v, "total")), ...tds));
}
var live2 = (v, r) => liveTableRow(v.b, r, (row8, col) => sent4(v, row8, col), v.st.typed, v.st.fill);
function shows(v) {
  const { b, st } = v;
  const cols2 = laid(b, layout(st));
  const out2 = b.rows.map((r) => held2(v.c, { block: b, rules: grid, grab: r.id, item: r.id })).find(isIds2);
  const all = (out2 ? out2.flatMap((id) => b.rows.find((r) => r.id === id) ?? []) : b.rows).map((r) => live2(v, r));
  const { rows: rows5, items: items2, sel } = projectTableRows(b, cols2, all, st.filters, st.q, sort(v), st.sort?.dir, st.sel, shown8);
  const handles2 = !!b.reorder && !st.sort && !narrowed(st);
  const cur = st.cur && drawn3(rows5).some((r) => r.id === st.cur?.row) && cols2.some((x) => x.id === st.cur?.col) ? pk2(st.cur) : null;
  const first4 = items2[0] && cols2[0] ? pk2({ row: items2[0].id, col: cols2[0].id }) : "";
  return { cols: cols2, edges: pinEdges(cols2), role: roles3(cols2), rows: rows5, items: items2, pick: !!b.select && b.rows.length > 0, sel, all: sel > 0 && sel === items2.length, handles: handles2, ed: !!b.edit, tab: cur ?? first4 };
}
function open(v, p, typed5 = null) {
  const td = cellAt2(v, p);
  const now2 = v.st.open !== null && pk2(v.st.open) === pk2(p);
  if (!v.b.edit || !td || now2 || td.getAttribute("aria-disabled") === "true" || sent4(v, p.row, p.col) !== void 0 || !grid.word(v.b, { row: p.row, column: p.col })) return;
  if (v.b.columns.some((x) => x.id === p.col && x.kind === "check")) return typed5 === null ? flip(v, p) : void 0;
  if (typed5 === null && v.b.columns.some((x) => x.id === p.col && x.kind === "pick")) return void (v.st.pick = `c
${pk2(p)}`);
  v.st.open = { ...p, typed: typed5 };
}
function keys2(v) {
  const onKeyDown = (e) => {
    const page = Math.max(1, Math.floor(viewHeight(v.st.view) / 44));
    const moves2 = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], PageUp: [-page, 0], PageDown: [page, 0], Home: [-Infinity, 0], End: [Infinity, 0] };
    const td = e.target instanceof Element ? e.target.closest("td[data-c]") : null;
    const row8 = td?.parentElement?.dataset["id"], col = td?.dataset["c"];
    if (!td || !row8 || !col || td.closest(".tbl") !== v.box.current) return;
    const p = { row: row8, col }, d3 = shows(v);
    if (tryFillKey(e, v.b, d3.rows, p, (val, ids3) => (v.st.open = null, v.st.cur = p, v.st.focus = true, sendFill(v, col, val, ids3)))) return;
    if (e.target !== td) return;
    const m = moves2[e.key], ids2 = along(d3.rows, col), cols2 = d3.cols.map((i) => i.id);
    if (m) v.st.cur = { row: fit5(ids2, row8, m[0]), col: fit5(cols2, col, m[1]) }, v.st.focus = true, reveal2(v, d3, v.st.cur.row);
    else if (e.key === "Enter" || e.key === " " && v.b.columns.some((x) => x.id === col && x.kind === "check")) open(v, p);
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && e.key !== " ") open(v, p, e.key);
    else return;
    e.preventDefault();
    v.draw();
  };
  const onClick = (e) => {
    const td = e.target instanceof Element ? e.target.closest("td[data-c]") : null;
    const row8 = td?.parentElement?.dataset["id"];
    if (!td || !row8 || !td.dataset["c"] || td.closest(".tbl") !== v.box.current || td.querySelector(".tbi, .mnu") || e.target instanceof Element && e.target.closest(".mnu, .tbfh, .tba")) return;
    v.st.cur = { row: row8, col: td.dataset["c"] };
    open(v, v.st.cur);
    v.draw();
  };
  return { onKeyDown, onClick };
}
function field3(v, r, x, typed5, ing) {
  const val = cellValue(at2(r, x.id));
  if (!typed5) return x.kind === "act" && isAct(val) ? [actBtn2(val, v.b.id, v.cx)] : [shown8(x, at2(r, x.id))];
  if (x.kind === "check") return [box4(v, r, x, val === true, true)];
  if (x.kind !== "pick") return ing ? input4(v, r, x, true) : [];
  const choose2 = () => (v.st.pick = `f
${pk2({ row: r.id, col: x.id })}`, v.draw());
  return [h4("button", "", { key: "pick", type: "button", onClick: choose2 }, h4("span", "", null, shown8(x, at2(r, x.id)))), picker4(v, r, x, true)];
}
function sheet(v, d3) {
  const { b, st } = v;
  const r = d3.items.find((i) => i.id === st.sheet);
  if (!r) return null;
  const g = [...d3.rows].reverse().find((x, i, all) => x.group && all.indexOf(r) < i);
  const mine = g ? itemsOf(d3.rows, d3.rows.indexOf(g)) : [];
  const where = g ? h4("span", "shp", null, `${named3(b, g)} \xB7 ${mine.indexOf(r) + 1} of ${mine.length}`) : null;
  const tap = r.tap;
  const top3 = h4("div", "b-sheet__head", null, h4("b", "b-sheet__title", null, named3(b, r), where), tap ? btn4("open", "", void 0, void 0, { onClick: () => v.tap(tap) }) : null, btn4("done", "", void 0, void 0, go2(v, () => st.sheet = "")));
  const fields2 = b.columns.map((x) => {
    const k = cellRole(b, x), u = unit(x), typed5 = k === "ed" && !r.fixed, out2 = sent4(v, r.id, x.id) !== void 0, tickable = typed5 && x.kind === "check";
    const ing = typed5 && !tickable && x.kind !== "pick" && !out2 && grid.word(b, { row: r.id, column: x.id }) !== null;
    const bad = ing && st.bad.has(`f
${pk2({ row: r.id, col: x.id })}`);
    const flips = tickable ? { onClick: () => flip(v, { row: r.id, col: x.id }) } : null;
    const into = sheetNode(field3(v, r, x, typed5, ing), typed5 && !tickable && x.kind !== "pick", cellBadge(at2(r, x.id)), ing, bad, flips);
    const fd = typed5 && fillScope(b, x) ? fillButton2(b, d3.rows, r, x, () => shows(v).rows.find((i) => i.id === r.id), (val, ids2) => sendFill(v, x.id, val, ids2)) : null;
    const cls = [out2 ? "sent" : "", k === "app" && waits2(v, r) ? "wait" : ""].filter(Boolean).join(" ");
    return h4("label", `fd shf ${atEnd(x) ? "end" : "start"}`, { className: cls || void 0 }, h4("span", "fk", null, x.label, u ? h4("span", "tbu", null, u) : null), into, fd);
  });
  return h4("div", "tbsh", { key: `sheet${st.gen}` }, h4("div", "b-sheet__card", { role: "dialog", "aria-label": `Edit ${named3(b, r)}` }, top3, ...fields2));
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
function table5({ b, hooks: hooks2 }) {
  const cx = (0, import_react75.useContext)(Cx);
  const live3 = (0, import_react75.useRef)(cx);
  live3.current = cx;
  const keep3 = (0, import_react75.useRef)(/* @__PURE__ */ new Map());
  const wired2 = (0, import_react75.useRef)(/* @__PURE__ */ new WeakSet());
  const box6 = (0, import_react75.useRef)(null);
  const kept5 = (0, import_react75.useRef)(null);
  const [, draw4] = (0, import_react75.useReducer)((n) => n + 1, 0);
  const k = b.id ? `b:table:${cx.screen}:${b.id}` : null;
  const st = state2(b, cx, kept5.current ??= init(b, cx, (k ? readLayout(cx.store.get(k)) : null) ?? layoutOf(b)));
  const save3 = () => k && cx.store.put(k, JSON.stringify(layout(st)));
  const sought = cx.seek[b.id ?? ""];
  if (sought) st.q = sought.q;
  const v = { b, lang: cx.locale.lang, cx, c: { act: (a2) => live3.current.act(a2), held: keep3.current }, tap: (t2) => live3.current.tap(t2), unseek: () => sought && cx.put(sought.name, ""), keep: () => void save3(), st, box: box6, wired: wired2.current, draw: draw4, win: null, lines: [] };
  (0, import_react75.useLayoutEffect)(() => frameFades(box6.current?.querySelector(".tb-frame"), b.columns.some((x) => x.pin)));
  const d3 = shows(v);
  const { port, count } = useWindow(v, d3);
  (0, import_react75.useLayoutEffect)(() => {
    if (!st.focus || !st.cur) return;
    st.focus = false;
    cellAt2(v, st.cur)?.focus();
  });
  const lead2 = (d3.handles ? 1 : 0) + (d3.pick ? 1 : 0);
  const dens = densityOf(b, st);
  const t = h4("table", "", { role: d3.ed ? "grid" : void 0, "aria-rowcount": count }, h4("caption", "", null, b.title ?? "Table"), colgroup2(d3.cols, lead2, st.widths), head6(v, d3), body6(v, d3, cx), foot2(v, d3));
  const fades = ["s", "e", "t", "b"].map((e) => h4("i", `tb-fade ${e}`, { key: e, "aria-hidden": "true" }));
  const cls = ["tbl as-surface", d3.sel > 0 ? "bulk" : "", b.edit || b.reorder ? "ed" : ""].filter(Boolean).join(" ");
  return h4("div", cls, { ...hooks2, ref: box6, "data-phone": b.phone === "grid" ? "grid" : void 0, "data-density": dens !== "default" ? dens : void 0, "data-virtual": port ? "true" : void 0 }, ...bar4(v, d3), h4("div", "tb-frame", { key: `w${st.gen}` }, h4("div", "tbw", port, t), ...fades), fillBar2(b, st.fill), sheet(v, d3));
}

// react/src/kinds/terminal.ts
var import_react76 = __toESM(require_react(), 1);
var run3 = (r, i) => {
  const look = { key: i, className: face2(r) || void 0, style: pen(r) };
  return r.link ? h4("a", "", { ...look, ...out(r.link) }, r.text) : h4("span", "", look, r.text);
};
var row6 = (r, i) => h4("div", "txr", { key: i }, ...r.runs.map(run3));
var same5 = (a2, b) => a2?.cols === b?.cols && a2?.rows === b?.rows;
function terminal2({ b, hooks: hooks2 }) {
  const cx = (0, import_react76.useContext)(Cx);
  const view3 = (0, import_react76.useRef)(null);
  const grid5 = (0, import_react76.useRef)(null);
  const box6 = (0, import_react76.useRef)(null);
  const live3 = (0, import_react76.useRef)({ b, cx, box: outbox(), due: false, following: true, end: 0, settle: 0 });
  live3.current.b = b;
  live3.current.cx = cx;
  const send3 = (events) => {
    const { b: t, cx: c, box: o } = live3.current;
    if (!events || !t.input) return;
    const answer = (ok) => send3(post(o, { answer: ok ? "ok" : "failed" }));
    c.act({ action: t.input, block: t.id ?? void 0, values: { events } }).then(answer, () => answer(false));
  };
  const push = (e) => {
    const l = live3.current;
    post(l.box, { event: e });
    if (l.due) return;
    l.due = true;
    queueMicrotask(() => {
      l.due = false;
      send3(post(l.box, { frame: true }));
    });
  };
  const fitted = () => {
    const [v, g] = [view3.current, grid5.current];
    const first4 = g?.querySelector(".txr");
    if (!v || !g || !first4) return;
    return fit4(v.clientWidth, v.clientHeight, g.getBoundingClientRect().width / live3.current.b.cols, first4.getBoundingClientRect().height);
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
  const caret2 = h4("i", "txc", { key: "c", style: { "--row": (b.history?.length ?? 0) + b.cursor.row, "--col": b.cursor.col }, "data-shape": shape3, "data-hidden": b.cursor.hidden === true ? "" : void 0 });
  const focus = () => getSelection()?.isCollapsed !== false && box6.current?.focus({ preventScroll: true });
  const scroller3 = h4("div", "txv", { ref: view3, style: { "--rows": b.rows.length }, onScroll: scrolled, onClick: b.input ? focus : void 0 }, h4("div", "txg", { ref: grid5, style: { "--cols": b.cols, "--used-rows": usedRows(b) } }, ...all.map(row6), caret2));
  return h4("div", b.input ? "term" : "term ro", hooks2, scroller3, b.input ? typing3(b, box6, push, refit) : h4("div", "txo", null, "Read only"));
}
function useFollow(view3, live3, refit) {
  (0, import_react76.useLayoutEffect)(() => {
    const v = view3.current;
    if (v) v.scrollTop = live3.current.following ? v.scrollHeight : v.scrollHeight - live3.current.end;
  });
  (0, import_react76.useEffect)(() => {
    const v = view3.current;
    if (!v) return;
    const l = live3.current;
    const watch = new ResizeObserver(() => {
      if (l.following) v.scrollTop = v.scrollHeight;
      if (!l.b.input) return;
      clearTimeout(l.settle);
      l.settle = window.setTimeout(() => refit(l.sent), SETTLE_MS);
    });
    watch.observe(v);
    return () => {
      watch.disconnect();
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
function typing3(b, box6, push, refit) {
  const text8 = () => {
    const t = box6.current?.value ?? "";
    if (box6.current) box6.current.value = "";
    if (t) push({ on: "text", text: t });
  };
  const focused = () => {
    push({ on: "focus" });
    refit({ cols: b.cols, rows: b.rows.length });
  };
  const key4 = (e) => {
    if (e.nativeEvent.isComposing || e.key === "Process" || e.key === "Dead") return;
    const t = typed(pressed3(e, /Mac|iPhone|iPad/.test(navigator.platform)));
    if (t?.on !== "key") return;
    e.preventDefault();
    push(t);
  };
  const input5 = (e) => !(e.nativeEvent instanceof InputEvent && e.nativeEvent.isComposing) && text8();
  const paste = (e) => {
    e.preventDefault();
    const t = e.clipboardData.getData("text/plain");
    if (t) push({ on: "paste", text: t });
  };
  return h4("textarea", "txk", {
    ref: box6,
    "aria-label": `Type in ${b.title}`,
    autoCapitalize: "off",
    autoComplete: "off",
    autoCorrect: "off",
    spellCheck: false,
    onFocus: focused,
    onBlur: () => push({ on: "blur" }),
    onKeyDown: key4,
    onInput: input5,
    onCompositionEnd: text8,
    onPaste: paste
  });
}

// react/src/kinds/text.ts
var import_react77 = __toESM(require_react(), 1);
function text7({ b, hooks: hooks2 }) {
  const cx = (0, import_react77.useContext)(Cx);
  if (b.parts) return (0, import_react77.createElement)(prose2, { b, hooks: hooks2 });
  const tv = toneVar(b.tone);
  return h4("div", `txt ${b.tone ?? ""}`.trimEnd(), styled({ ...hooks2, ...rhythmAttrs(b.rhythm), "data-md": b.markdown ?? "" }, tv ? { "--txt-c": tv } : void 0), ...md2(b.markdown, cx.screen.startsWith("thread-"), cx.locale.lang === "th"));
}

// react/src/kinds/timeline.ts
var import_react78 = __toESM(require_react(), 1);
init_timeline();
var ref2 = () => ({ current: null });
var vars2 = (v) => ({ style: Object.fromEntries(Object.entries(v).map(([k, n]) => [`--${k}`, n])) });
var clip = (a2, b, x) => ({ o: Math.max(a2, x.f) - x.f, d: Math.min(b, x.t) - Math.max(a2, x.f) + 1 });
var label5 = (month, year) => {
  const full2 = MONTH_NAMES[month] ?? "";
  const forms = [full2.slice(0, 3), `${full2.slice(0, 3)} ${year}`, `${full2} ${year}`];
  return h4("b", "", null, ...forms.map((t, i) => h4("s", "", i < 2 ? { "aria-hidden": "true" } : null, h4("i", "", null, t))));
};
var isSpan = (v) => typeof v === "object" && v !== null && "start" in v && "end" in v;
function axis3(x, off2, aside2) {
  const mo = [];
  const dy = [];
  for (let d3 = x.f; d3 <= x.t; ) {
    const { month, year } = parts(d3);
    let k = 0;
    while (d3 + k <= x.t && parts(d3 + k).month === month) k++;
    mo.push(h4("span", "", vars2({ k }), label5(month, year)));
    d3 += k;
  }
  for (let d3 = x.f; d3 <= x.t; d3++) {
    const isToday = x.today === d3;
    const { date: date3, weekday } = parts(d3);
    const items2 = x.z === 1 ? [h4("b", "", null, String(date3)), h4("i", "", null, WEEKDAYS[weekday] ?? "")] : x.z === 2 && (weekday === 1 || d3 === x.f) ? [h4("b", "", null, String(date3))] : [];
    const cls = [off2.has(d3) ? "off" : "", isToday ? "today" : ""].filter(Boolean).join(" ");
    dy.push(h4("span", cls, isToday ? { "aria-current": "date" } : null, ...items2));
  }
  const head7 = aside2 !== null ? h4("div", "tmlead", null, h4("div", "tmc", null), h4("div", "tmca", null, aside2)) : h4("div", "tmc", null);
  return h4("div", "tmhd", null, head7, h4("div", "tmx", null, h4("div", "tmm", null, ...mo), h4("div", "tmd", null, ...dy)));
}
function shown9(ghost, tag3, home, to2, px5, text8) {
  ghost.classList.toggle("on", to2 !== null);
  ghost.style.transform = to2 ? `translateX(${(to2.o - home.o) * px5}px) scaleX(${to2.d / home.d})` : "";
  tag3.textContent = text8;
  tag3.classList.toggle("on", text8 !== "");
  tag3.style.transform = to2 ? `translateX(${(to2.o - home.o) * px5}px)` : "";
}
function bar5(b, row8, x, y, gap, ax, wires) {
  const [s, e] = [day(x.start) ?? 0, day(x.end) ?? 0];
  const home = clip(s, e, ax);
  const cats = barSeries(x.series);
  const kind = cats.length === 0 ? x.tone : cats.length === 1 ? "cat" : "cats";
  const cls = ["tmb", kind, x.fixed ? "fix" : "", s < ax.f ? "cs" : "", e > ax.t ? "ce" : "", home.d <= 1 && gap >= 2 && x.label ? "out" : ""];
  const [w2, ghost, tip, body7] = [ref2(), ref2(), ref2(), ref2()];
  const move = row8.move ?? b.move;
  const stretch = row8.stretch ?? b.stretch;
  const movable = ax.live && (move != null || stretch != null) && !x.fixed;
  const grips = [];
  const grip3 = (part3) => {
    const g = ref2();
    grips.push(h4("span", part3 === "start" ? "tmgs" : "tmge", { ref: g, role: "button", "aria-label": `${part3 === "start" ? "Start" : "End"} of ${x.label ?? "bar"}`, tabIndex: stretch ? -1 : void 0 }));
    return g;
  };
  const all = movable ? [
    [body7, "body", move],
    [stretch != null && ax.z === 1 && s >= ax.f ? grip3("start") : null, "start", stretch],
    [stretch != null && ax.z === 1 && e <= ax.t ? grip3("end") : null, "end", stretch]
  ] : [];
  const own4 = { ref: body7, "aria-label": barName(x), role: movable ? "button" : "listitem", "aria-roledescription": movable ? "bar" : void 0, tabIndex: x.tap || movable && move ? -1 : void 0 };
  wires.push((c) => {
    const [we, gh, tg, bd] = [w2.current, ghost.current, tip.current, body7.current];
    if (!we || !gh || !tg || !bd || c.wired.has(bd)) return;
    c.wired.add(bd);
    const tap = x.tap;
    if (tap) {
      bd.addEventListener("click", () => c.tap(tap));
      bd.addEventListener("keydown", (k) => k.key === "Enter" && !k.defaultPrevented && bd.dataset["phase"] !== "previewing" && c.tap(tap));
    }
    for (const [r, part3, gesture2] of all) {
      const g = r?.current;
      if (!g || !gesture2) continue;
      const grab = { bar: x.id, part: part3 };
      const item6 = `${x.id}${part3 === "body" ? "" : part3 === "start" ? "<" : ">"}`;
      const show3 = (span3) => {
        const [a2, z] = span3 ? [day(span3.start) ?? s, day(span3.end) ?? e] : [s, e];
        const px5 = ax.lane() / ax.n;
        const text8 = span3 ? words2(span3.start, span3.end) : g.dataset["phase"] === "dragging" ? "no drop here" : "";
        if (part3 !== "body") return shown9(gh, tg, home, span3 ? clip(a2, z, ax) : null, px5, text8);
        we.style.transform = span3 ? `translate(${(a2 - s) * px5}px, -3px)` : "";
        shown9(gh, tg, home, null, px5, text8);
        gh.classList.toggle("on", span3 !== null);
        tg.style.transform = span3 ? `translateX(${(a2 - s) * px5}px)` : "";
      };
      gestured(g, c, { block: b, gesture: gesture2, rules: timeline, grab, item: item6, reach: (dx) => ({ days: Math.round(dx / (ax.lane() / ax.n)) }), show: show3 });
      const heldOut = held2(c, { block: b, rules: timeline, grab, item: item6 });
      if (isSpan(heldOut)) show3(heldOut);
      if (ax.z > 1) g.addEventListener("pointerdown", (p) => p.stopImmediatePropagation(), { capture: true });
    }
  });
  const bg = cats.length > 1 ? h4("div", "tmbg", { "aria-hidden": "true" }, ...cats.map((k) => h4("i", "", vars2({ k: `var(--cat-${k})` })))) : null;
  const items2 = [bg, x.progress != null ? h4("i", "tmp", vars2({ p: x.progress / 100 })) : null, h4("span", "tmbx", null, x.label ?? ""), h4("div", "tmbb", own4), ...grips];
  const tv = cats.length === 0 ? toneVar(x.tone) : void 0;
  const style = cats.length === 1 ? { ...home, y, gap, k: `var(--cat-${cats[0]})` } : tv ? { ...home, y, gap, tt: tv } : { ...home, y, gap };
  return [h4("div", "tmgh", { ref: ghost, ...vars2({ ...home, y }) }), h4("div", cls.filter(Boolean).join(" "), { ref: w2, ...vars2(style) }, ...items2), h4("span", "tmtag", { ref: tip, ...vars2({ o: home.o, y }) })];
}
function draw3(b, r, ax, gesture2, wires) {
  const [hit, ghost, tip] = [ref2(), ref2(), ref2()];
  const home = { o: 0, d: 1 };
  wires.push((c) => {
    const [ht, gh, tg, lane2] = [hit.current, ghost.current, tip.current, hit.current?.parentElement];
    if (!ht || !gh || !tg || !lane2 || c.wired.has(ht)) return;
    c.wired.add(ht);
    let from = null;
    ht.addEventListener("pointerdown", (p) => {
      const at5 = Math.floor((p.clientX - lane2.getBoundingClientRect().left) / (ax.lane() / ax.n));
      from = firstFree(b, r) === null ? null : iso(ax.f + at5);
    });
    const grab = { row: r.id };
    const show3 = (span3) => {
      const to2 = span3 ? clip(day(span3.start) ?? ax.f, day(span3.end) ?? ax.f, ax) : null;
      shown9(gh, tg, home, to2, ax.lane() / ax.n, span3 ? words2(span3.start, span3.end) : "");
    };
    const n = lane2.children.length;
    gestured(ht, c, { block: b, gesture: gesture2, rules: timeline, grab, item: `row:${r.id}`, reach: (dx) => ({ days: Math.round(dx / (ax.lane() / ax.n)), from }), show: show3 });
    tg.after(...Array.from(lane2.children).slice(n));
    const heldOut = held2(c, { block: b, rules: timeline, grab, item: `row:${r.id}` });
    if (isSpan(heldOut)) show3(heldOut);
    if (ax.z > 1) ht.addEventListener("pointerdown", (p) => p.stopImmediatePropagation(), { capture: true });
  });
  return [h4("div", "tmbb", { ref: hit, "aria-label": `${r.title}, Add a bar`, role: "button", tabIndex: -1 }), h4("div", "tmgh st as-surface", { ref: ghost, ...vars2({ ...home, y: 0 }) }), h4("span", "tmtag", { ref: tip, ...vars2({ o: 0, y: 0 }) })];
}
var asideText = (v, cx) => typeof v === "object" && "get" in v ? cx.v.values[v.get] ?? "" : value(v);
var trackDetail = (r, aside2) => aside2 !== null && r.fold?.open === true && r.detail?.length ? [h4("div", "tmdet", { key: `${r.id}:det` }, ...kids4(r.detail))] : [];
function trackMeta(b, r, menuScope, cx) {
  const flags = r.flags ?? [];
  const rowActs = r.actions ?? [];
  if (flags.length === 0 && rowActs.length === 0) return null;
  const fl = flags.length > 0 ? h4("div", "tmfl", null, ...flags.map((f, i) => (0, import_react78.createElement)(import_react78.Fragment, { key: i }, badge2("", f, cx)))) : null;
  const actBar = rowActs.length > 0 ? h4(
    "div",
    "tmact",
    null,
    ...rowActs.map((a2, i) => {
      const name = menuScope ? `track-${menuScope}-${r.id}` : `track-${r.id}`;
      return a2.menu?.length ? menu2(name, "\u22EF", a2.menu, "tmam", { block: b.id, said: a2.label || "More" }) : pressable2(a2, i, b.id, cx);
    })
  ) : null;
  return h4("div", "tmmt", null, fl, actBar);
}
function trackLabel(b, r, hasKids, isOpen, fold5, depth, cx) {
  const meta2 = trackMeta(b, r, fold5.menuScope, cx);
  if (!hasKids) return h4("div", "tml", null, h4("b", "", null, r.title), r.subtitle ? h4("span", "", null, r.subtitle) : null, meta2);
  const onKey = (e) => {
    if (e.key === "ArrowRight" && !isOpen) {
      e.preventDefault();
      fold5.setOpen(r.id, true, depth);
    } else if (e.key === "ArrowLeft" && isOpen) {
      e.preventDefault();
      fold5.setOpen(r.id, false, depth);
    }
  };
  const caret2 = h4(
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
    h4("span", "tmcar", { "aria-hidden": "true" }, "\u25B8")
  );
  const txt = h4("div", "tmtxt", null, h4("b", "", null, r.title), r.subtitle ? h4("span", "", null, r.subtitle) : null);
  return h4("div", "tml", null, h4("div", "tmtop", null, caret2, txt), meta2);
}
function asideCell(b, r, col, cx) {
  if (!r.aside) return h4("div", "tma", null);
  const detail = r.detail ?? [];
  if (detail.length === 0) return h4("div", "tma", null, badge2("", r.aside, cx));
  const open2 = r.fold?.open === true;
  const text8 = asideText(r.aside.text, cx);
  const name = text8 ? `${r.title}, ${col}, ${text8}` : `${r.title}, ${col}`;
  const flip2 = () => void cx.act({ action: "fold", block: b.id, values: { row: r.id, open: !open2 } });
  return h4("div", "tma", null, h4("button", "tmaf", { type: "button", "data-action": "fold", "aria-expanded": String(open2), "aria-label": name, onClick: flip2 }, tag2("", r.aside, cx)));
}
function track2(b, r, ax, off2, aside2, fold5, cx, wires, depth) {
  const hasKids = (r.children?.length ?? 0) > 0;
  const isOpen = hasKids && fold5.isOpen(r.id, depth);
  const L = lanes(r.bars);
  const marks5 = [];
  for (let d3 = ax.f; d3 <= ax.t; d3++) {
    if (off2.has(d3)) marks5.push(h4("div", "tmo", vars2({ o: d3 - ax.f })));
    else if (ax.z > 1 && parts(d3).weekday === 1) marks5.push(h4("div", "tmk", vars2({ o: d3 - ax.f })));
  }
  const drawG = r.draw ?? b.draw;
  const drawn6 = drawG && ax.live ? draw3(b, r, ax, drawG, wires) : [];
  const bars2 = r.bars.flatMap((x) => {
    const [s, e] = [day(x.start), day(x.end)];
    if (s === null || e === null || e < ax.f || s > ax.t) return [];
    const y = L.of.get(x.id) ?? 0;
    const next = r.bars.filter((q) => L.of.get(q.id) === y && (day(q.start) ?? 0) > e).map((q) => day(q.start) ?? 0);
    return bar5(b, r, x, y, Math.min(...next, ax.t + 1) - Math.min(e, ax.t) - 1, ax, wires);
  });
  const lab = trackLabel(b, r, hasKids, isOpen, fold5, depth, cx);
  const lead2 = aside2 !== null ? h4("div", "tmlead", null, lab, asideCell(b, r, aside2, cx)) : lab;
  const attrs = { key: r.id, "data-track": r.id, ...depth > 0 ? vars2({ depth }) : null };
  const nowLine = ax.today !== null ? h4("div", "tmnow", { ...vars2({ o: ax.today - ax.f }), "aria-hidden": "true" }) : null;
  const row8 = h4("div", depth > 0 ? "tmr tmch" : "tmr", attrs, lead2, h4("div", "tmn", { ...vars2({ rows: L.n }), role: "list", "aria-label": r.title }, ...marks5, ...drawn6, ...bars2, nowLine));
  const nested = hasKids && isOpen ? (r.children ?? []).flatMap((ch) => track2(b, ch, ax, off2, aside2, fold5, cx, wires, depth + 1)) : [];
  return [row8, ...trackDetail(r, aside2), ...nested];
}
function rove2(root) {
  const stops2 = () => Array.from(root.querySelectorAll("[data-grab]"));
  const focus = (e) => {
    if (!(e.target instanceof HTMLElement) || !e.target.dataset["grab"]) return;
    const at5 = e.target;
    for (const s of stops2()) s.tabIndex = s === at5 || at5.classList.contains("tmbb") && s.parentElement === at5.parentElement ? 0 : -1;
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
  const body7 = h4("div", "tmg", { ref: grid5 }, axis3(ax, off2, aside2), ...b.tracks.flatMap((r) => track2(b, r, ax, off2, aside2, fold5, cx, wires, 0)));
  return h4("div", wcls, { key: k, ref: wrap, "data-fold-one": fold5.key ?? void 0, style: { "--n": ax.n, ...px5 === null ? null : { "--day": `${px5}px` } } }, body7);
}
function timeline3({ b, hooks: hooks2 }) {
  const cx = (0, import_react78.useContext)(Cx);
  const live3 = (0, import_react78.useRef)(cx);
  live3.current = cx;
  const keep3 = (0, import_react78.useRef)(/* @__PURE__ */ new Map());
  const wired2 = (0, import_react78.useRef)(/* @__PURE__ */ new WeakSet());
  const done2 = (0, import_react78.useRef)(/* @__PURE__ */ new WeakSet());
  const [root, wrap, grid5] = [(0, import_react78.useRef)(null), (0, import_react78.useRef)(null), (0, import_react78.useRef)(null)];
  const [px5, setPx] = (0, import_react78.useState)(null);
  const one = b.fold === "one";
  const foldKey = one && b.id ? b.id : null;
  const uid = (0, import_react78.useId)();
  const menuScope = b.id ? null : uid;
  const [localOne, setLocalOne] = (0, import_react78.useState)(() => one ? openParent(b.tracks) : null);
  const [openMany, setOpenMany] = (0, import_react78.useState)(() => collectOpen(b.tracks));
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
  (0, import_react78.useLayoutEffect)(() => root.current ? rove2(root.current) : void 0, []);
  (0, import_react78.useLayoutEffect)(() => root.current ? watchLabels(root.current) : void 0, []);
  (0, import_react78.useLayoutEffect)(() => {
    if (done2.current.has(wires)) return;
    done2.current.add(wires);
    const c = { act: (a2) => live3.current.act(a2), tap: (x) => live3.current.tap(x), held: keep3.current, wired: wired2.current };
    for (const w2 of wires) w2(c);
    const first4 = root.current?.querySelector("[data-grab]");
    if (first4 && !root.current?.querySelector('[data-grab][tabindex="0"]')) first4.tabIndex = 0;
    if (root.current) fitLabels(root.current);
  }, [k, foldSig]);
  const head7 = h4("div", "tmh", null, h4("span", "tmt", null, b.title ?? ""), on && z > 1 ? h4("span", "tmq", null, "zoom in to drag") : null, ax ? zooms(ax, px5, setPx, wrap, grid5) : null);
  const inner = ax ? gridWrap(b, ax, px5, k, wrap, grid5, fold5, cx, wires) : h4("div", "tme", null, b.empty ?? "Nothing scheduled");
  return h4("div", `tm z${z}`, { ...hooks2, ref: root }, head7, inner);
}
function zooms(ax, px5, set, wrap, grid5) {
  const fit6 = () => Math.min(48, Math.max(24, ((wrap.current?.clientWidth ?? 0) - (grid5.current?.querySelector(".tmlead,.tml")?.offsetWidth ?? 200)) / ax.n));
  const now2 = () => px5 ?? fit6();
  const zoom3 = (name, label6, to2, end) => h4("button", "", { type: "button", "aria-label": name, disabled: end || void 0, onClick: () => set(to2()) }, label6);
  return h4(
    "div",
    "tmz",
    null,
    zoom3("zoom out", "\u2212", () => ZOOM_STEPS.find((s) => s < now2()) ?? 4, px5 === 4),
    zoom3("fit to width", "fit", () => null, px5 === null),
    zoom3("zoom in", "+", () => [...ZOOM_STEPS].reverse().find((s) => s > now2()) ?? 48, px5 === 48)
  );
}

// react/src/kinds/toast.ts
var import_react79 = __toESM(require_react(), 1);
function line5(t, cls, attrs, undo = null) {
  const tt = toneVar(t.tone, "var(--l)");
  const tf = toneVar(t.tone, "var(--fg)");
  const tone4 = t.tone === "working" || toneGlyph.has(t.tone ?? "") || tt ? t.tone ?? "" : "";
  const dots3 = tone4 === "working" ? [h4("b", "", null, "\u2022"), h4("b", "", null, "\u2022"), h4("b", "", null, "\u2022")] : [toneGlyph.get(tone4) ?? ""];
  const own4 = tt && tf ? styled(attrs ?? {}, { "--tt": tt, "--tf": tf }) : attrs;
  return h4("div", ["tst", cls, tone4].filter(Boolean).join(" "), own4, h4("i", "tsg", { "aria-hidden": "true" }, ...dots3), h4("span", "tsx", null, t.title), undo);
}
function toast2({ b, hooks: hooks2 }) {
  const cx = (0, import_react79.useContext)(Cx);
  const [busy3, setBusy] = (0, import_react79.useState)(false);
  const [gone2, setGone] = (0, import_react79.useState)(false);
  (0, import_react79.useEffect)(() => haptic(b.haptic), [b.id]);
  if (gone2) return null;
  if (!b.title) return (0, import_react79.createElement)(Fallen, { b: { ...b, fallback: b.fallback ?? { title: "Done" } } });
  const u = b.undo;
  if (!u) return line5(b, "inl", hooks2);
  const label6 = u.label || "undo";
  const go3 = async () => {
    if (busy3) return;
    setBusy(true);
    if (await cx.act({ action: u.action, block: b.id, values: u.values ?? {}, confirm: u.confirm })) setGone(true);
    else setBusy(false);
  };
  return line5(b, "inl", hooks2, btn4(busy3 ? `${label6}\u2026` : label6, "", void 0, u.action, { onClick: go3 }));
}

// react/src/kinds/tokens.ts
var import_react80 = __toESM(require_react(), 1);
var face7 = (cls, name, color) => h4("span", cls, { "aria-hidden": "true", style: { "--who": `var(--cat-${hue(name, color)})` } }, initial(name));
function useBar(b, cx) {
  const input5 = (0, import_react80.useRef)(null);
  const wait = (0, import_react80.useRef)(void 0);
  const [picked4, setPicked] = (0, import_react80.useState)(b.tokens);
  const [text8, setText] = (0, import_react80.useState)(b.query ?? "");
  const [at5, setAt] = (0, import_react80.useState)(0);
  const [shut5, setShut] = (0, import_react80.useState)(false);
  const [focused, setFocused] = (0, import_react80.useState)(false);
  (0, import_react80.useEffect)(() => setPicked(b.tokens), [b.tokens]);
  const send3 = (left, values6) => void cx.act({ action: b.action, block: b.id, values: { tokens: left.map((t) => t.id), ...values6 } });
  const remove2 = (t) => {
    const left = picked4.filter((x) => x !== t);
    setPicked(left);
    say(`Removed ${t.name}`);
    input5.current?.focus();
    send3(left, { removed: t.id });
  };
  const pick3 = (r) => {
    if (r?.id == null) return;
    const all = [...picked4, { id: r.id, name: r.title ?? r.id }];
    setPicked(all);
    setText("");
    setAt(0);
    input5.current?.focus();
    send3(all, { picked: r.id });
  };
  const typed5 = (v) => {
    setText(v);
    setShut(false);
    setAt(0);
    const f = b.filter;
    if (!f) return;
    clearTimeout(wait.current);
    wait.current = setTimeout(() => void cx.act({ action: f, block: b.id, values: { query: v } }), 120);
  };
  const vis = tokenRows(b).filter((r) => !picked4.some((t) => t.id === r.id) && tokenMatch(r, text8));
  const now2 = Math.max(0, Math.min(at5, vis.length - 1));
  const hidden4 = shut5 || !focused || !vis.length && !text8;
  const keyed3 = (k) => {
    const does = tokenKey(k.nativeEvent, { shown: vis.length, at: now2, open: !hidden4, typed: text8, tokens: picked4.length, mac: apple() });
    if (!does) return;
    k.preventDefault();
    const last = picked4[picked4.length - 1];
    if ("pick" in does) pick3(vis[does.pick]);
    else if ("drop" in does) void (last && remove2(last));
    else if ("shut" in does) setShut(true);
    else if (hidden4) setShut(false);
    else setAt((now2 + does.move + vis.length) % Math.max(vis.length, 1));
  };
  return { input: input5, picked: picked4, text: text8, vis, now: now2, hidden: hidden4, remove: remove2, pick: pick3, typed: typed5, keyed: keyed3, setFocused, setShut };
}
function option3(s, id, r, i) {
  const n = s.vis.indexOf(r);
  const key4 = tokenShortcut(n, apple());
  const keys5 = key4 ? { "aria-keyshortcuts": key4.keys, "data-key": key4.cap } : {};
  return h4("div", "tko", { key: r.id ?? i, id: `${id}-${i}`, role: "option", "aria-label": r.title ?? "", "aria-selected": String(n === s.now), hidden: n < 0 || void 0, ...keys5 }, face7("rav", r.title ?? "", null), (0, import_react80.createElement)(Block, { b: r }));
}
function combo2(s, b, id, rows5) {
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
function tokens2({ b, hooks: hooks2 }) {
  const cx = (0, import_react80.useContext)(Cx);
  const id = tokenListId(cx.screen, b.id);
  const list6 = (0, import_react80.useRef)(null);
  const s = useBar(b, cx);
  (0, import_react80.useEffect)(() => list6.current?.querySelectorAll(".tko > .row").forEach((r) => r.setAttribute("tabindex", "-1")));
  const rows5 = tokenRows(b);
  const pills2 = s.picked.map((t) => h4("span", "tok", { key: t.id }, face7("tav", t.name, t.color), h4("span", "tkn", null, t.name), btn4("\xD7", "tkx", void 0, b.action, { "aria-label": `Remove ${t.name}`, onClick: () => s.remove(t) })));
  const tapped = (e) => {
    const o = e.target instanceof Element ? e.target.closest(".tko") : null;
    const r = rows5.find((_, i) => o?.id === `${id}-${i}`);
    if (!r) return;
    e.preventDefault();
    e.stopPropagation();
    s.pick(r);
  };
  const box6 = { id, ref: list6, role: "listbox", "aria-label": b.label, onPointerDown: (e) => e.preventDefault(), onClickCapture: tapped };
  const none2 = s.vis.length > 0;
  return h4(
    "div",
    "tkb",
    hooks2,
    h4("div", "tkf", null, h4("span", "tkl", null, b.label), h4("span", "tkp", null, ...pills2), h4("input", "tki", combo2(s, b, id, rows5))),
    h4("div", "tpl", { hidden: s.hidden || void 0 }, h4("div", "tkr", box6, ...rows5.map((r, i) => option3(s, id, r, i))), h4("p", "tpe", { hidden: none2 || void 0 }, none2 ? "" : b.empty ?? "No matches"))
  );
}

// react/src/kinds/tool.ts
var import_react81 = __toESM(require_react(), 1);
init_clock();
function useLiveSeconds(active) {
  const [n, setN] = (0, import_react81.useState)(0);
  (0, import_react81.useEffect)(() => {
    if (!active) return;
    const t = setInterval(() => setN((x) => x + 1), 1e3);
    return () => clearInterval(t);
  }, [active]);
  return n;
}
function summaryText(b) {
  const base2 = b.summary ?? "";
  const dur = b.duration_ms != null ? formatDurationMs(b.duration_ms) : "";
  const text8 = base2 && dur ? `${base2} \xB7 ${dur}` : base2 || dur;
  if (b.state === "running" && b.since && b.duration_ms == null) {
    const s = secs(b.since);
    return { base: text8, live: s > 0 ? `${text8 ? " \xB7 " : ""}${formatDurationMs(s * 1e3)}` : "" };
  }
  return { base: text8, live: "" };
}
function stepGlyph(state3, doneGlyph) {
  if (state3 === "running") return "\u21BB";
  if (state3 === "failed") return "\u2715";
  return doneGlyph;
}
function ThoughtStep({ b, hooks: hooks2 }) {
  const body7 = b.body?.length ? b.body : null;
  const hasBlocks = (b.blocks?.length ?? 0) > 0;
  const opens2 = body7 != null || hasBlocks;
  const [open2, setOpen] = (0, import_react81.useState)(() => body7 != null && !hasBlocks);
  useLiveSeconds(b.state === "running" && !!b.since && b.duration_ms == null);
  const attrs = { ...hooks2, ...b.state === "running" ? { "aria-busy": "true" } : null };
  const g = stepGlyph(b.state, "\u25E6");
  const sum = summaryText(b);
  const parts2 = [
    h4("i", "tog", { key: "g", "aria-hidden": "true" }, g),
    h4("span", "ton b-tool__name", { key: "n" }, b.name),
    h4("span", "tos b-tool__summary", { key: "s" }, sum.base, sum.live ? h4("span", "tr-live", { key: "l" }, sum.live) : null)
  ];
  if (!opens2) return h4("div", "tol tr-thought", attrs, h4("div", "toh", null, ...parts2));
  const head7 = h4("button", "toh", { type: "button", "aria-label": b.name, "aria-expanded": String(open2), onClick: () => setOpen((o) => !o) }, ...parts2, h4("span", "toc", { key: "c" }, "\u203A"));
  return h4("div", "tol tr-thought has", attrs, head7, open2 && body7 != null ? h4("p", "tr-thought-body", null, body7) : null, open2 && hasBlocks ? h4("div", "tov", null, ...kids4(b.blocks)) : null);
}
function SourceStep({ b, hooks: hooks2 }) {
  const cx = (0, import_react81.useContext)(Cx);
  const idx = (0, import_react81.useContext)(SourceIndexContext).get(b) ?? 1;
  const parts2 = [
    h4("i", "tr-src-idx", { key: "i", "aria-hidden": "true" }, String(idx)),
    h4("span", "tr-src-title b-tool__name", { key: "n" }, b.name),
    b.summary ? h4("span", "tr-src-meta b-tool__summary", { key: "s" }, b.summary) : null
  ];
  const tap = b.tap;
  if (!tap) return h4("div", "tol tr-source", hooks2, h4("div", "tr-src-btn", null, ...parts2));
  const ext2 = h4("span", "tr-src-ext", { key: "e", "aria-hidden": "true" }, "\u2197");
  const url2 = urlOf2(tap);
  const label6 = `Source ${idx}: ${b.name}`;
  const go3 = url2 ? h4("a", "tr-src-btn", { ...out(url2), "aria-label": label6 }, ...parts2, ext2) : h4("button", "tr-src-btn", { type: "button", "data-action": sends3(tap), "aria-label": label6, onClick: () => cx.tap(tap) }, ...parts2, ext2);
  return h4("div", "tol tr-source", hooks2, go3);
}
function PlanStep({ b, hooks: hooks2 }) {
  const attrs = { ...hooks2, ...b.state === "running" ? { "aria-busy": "true" } : null };
  const items2 = b.items ?? [];
  const done2 = items2.filter((i) => i.state === "done").length;
  const summary = items2.length ? `${done2}/${items2.length}` : b.summary ?? "";
  const g = stepGlyph(b.state, "\u2611");
  const head7 = h4("div", "toh", null, h4("i", "tog", { "aria-hidden": "true" }, g), h4("span", "ton b-tool__name", null, b.name), h4("span", "tos b-tool__summary", null, summary));
  const list6 = items2.length ? h4(
    "ul",
    "tr-plan-list",
    null,
    ...items2.map(
      (item6, i) => h4("li", "tr-plan-item", { key: i, "data-state": item6.state }, h4("i", "tr-plan-mark", { "aria-hidden": "true" }, traceItemGlyph(item6.state)), h4("span", "", null, item6.label))
    )
  ) : null;
  return h4("div", "tol tr-plan", attrs, head7, list6);
}
function StandardTool({ b, hooks: hooks2 }) {
  const th3 = (0, import_react81.useContext)(Cx).locale.lang === "th";
  const [open2, setOpen] = (0, import_react81.useState)(false);
  useLiveSeconds(b.state === "running" && !!b.since && b.duration_ms == null);
  const attrs = { ...hooks2, ...b.state === "running" ? { "aria-busy": "true" } : null };
  const sum = summaryText(b);
  const parts2 = [
    h4("i", "tog", { key: "g", "aria-hidden": "true" }, glyph(b.state)),
    h4("span", "ton b-tool__name", { key: "n" }, b.name),
    h4("span", "tos b-tool__summary", { key: "s" }, sum.base, sum.live ? h4("span", "tr-live", { key: "l" }, sum.live) : null)
  ];
  if (b.body == null && b.blocks == null) return h4("div", "tol", attrs, ...settled2(b.settled, [h4("div", "toh", null, ...parts2)]));
  const head7 = h4("button", "toh", { type: "button", "aria-label": b.name, "aria-expanded": String(open2), onClick: () => setOpen((o) => !o) }, ...parts2, h4("span", "toc", { key: "c" }, "\u203A"));
  const body7 = b.body != null ? (0, import_react81.createElement)(CodeBox, {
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
  return h4("div", "tol has", attrs, ...settled2(b.settled, [head7, open2 ? h4("div", "tov", { key: "v" }, body7, ...kids4(b.blocks)) : null]));
}
function tool2(props) {
  if (props.b.kind === "thought") return (0, import_react81.createElement)(ThoughtStep, props);
  if (props.b.kind === "source") return (0, import_react81.createElement)(SourceStep, props);
  if (props.b.kind === "plan") return (0, import_react81.createElement)(PlanStep, props);
  return (0, import_react81.createElement)(StandardTool, props);
}

// react/src/kinds/toolbar.ts
var import_react82 = __toESM(require_react(), 1);
var low = (i) => i.priority === "low" ? " low" : "";
function status2(i, k, cx) {
  const dot2 = i.tone ? h4("i", `tsd ${i.tone}`, { "aria-hidden": "true" }) : null;
  const parts2 = [dot2, h4("span", "tsl", null, i.label), i.value != null ? h4("span", "tsv", null, ticked3(i.value, cx)) : null];
  const tap = i.tap;
  if (!tap) return h4("span", `tsi${low(i)}`, { key: k }, ...parts2);
  const url2 = urlOf2(tap);
  if (url2) return h4("a", `tsi tap${low(i)}`, { key: k, href: url2, target: "_blank", rel: "noopener" }, ...parts2);
  return h4("button", `tsi tap${low(i)}`, { key: k, type: "button", "data-action": sends3(tap) ?? void 0, onClick: () => cx.tap(tap) }, ...parts2);
}
function item4(i, k, block, cx) {
  const cls = `tli ${i.style ?? ""}${i.icon ? " ic" : ""}${low(i)}`.replace(/\s+/g, " ").trim();
  if (i.group?.length) return h4("div", `b-btng tlg${low(i)}`, { key: k, role: "group", "aria-label": i.label }, ...i.group.map((x, n) => item4(x, n, block, cx)));
  if (i.menu?.length && !i.tap) return menu2(`tb-${i.id ?? i.label}`, i.label, i.menu, cls, { block, icon: i.icon, pressed: i.pressed, said: i.label });
  const tap = i.tap;
  const url2 = urlOf2(tap);
  const go3 = tap && !url2 ? () => void (i.confirm ? cx.act({ action: tap.action ?? "", block, values: tap.values ?? {}, confirm: i.confirm }) : cx.tap(tap)) : void 0;
  const count = i.value != null ? h4("span", "tlv", null, ticked3(i.value, cx)) : null;
  return btn4(i.label, cls, url2, sends3(tap), { key: k, onClick: go3, "aria-label": i.icon ? i.label : void 0 }, false, void 0, void 0, { icon: i.icon, pressed: i.pressed, tail: count });
}
function toolbar3({ b, hooks: hooks2 }) {
  const cx = (0, import_react82.useContext)(Cx);
  const quiet = b.style === "status";
  const more = b.overflow ?? [];
  const fold5 = quiet ? [] : folded2(b);
  const said9 = `More: ${b.label}`;
  const slots2 = slots(b).map(
    ([name, items2]) => h4(
      "div",
      `tls ${name}`,
      { key: name },
      ...items2.map((i, k) => quiet ? status2(i, k, cx) : item4(i, k, b.id, cx)),
      ...name === "end" && !quiet ? [menu2("more", "\u22EF", more, fold5.length ? "tlo wide" : "tlo", { block: b.id, said: said9 }), fold5.length ? menu2("fold", "\u22EF", [...fold5, ...more], "tlo fold", { block: b.id, said: said9 }) : null] : []
    )
  );
  return h4("div", quiet ? "tlb st" : "tlb", hooks2, ...slots2);
}

// react/src/kinds/tree.ts
var import_react83 = __toESM(require_react(), 1);
var word5 = /^[\w-]+$/;
function toned2(v) {
  if (v == null) return null;
  return typeof v === "string" ? { text: v } : v;
}
var withId = (n, a2) => ({ ...a2, values: { id: n.id, ...a2.values }, ...a2.menu ? { menu: a2.menu.map((m) => withId(n, m)) } : {} });
var tapOf2 = (n, t) => t.action != null ? { ...t, values: { id: n.id, ...t.values } } : t;
var stop2 = (e) => e.stopPropagation();
function lead(level2, branch2) {
  const rails = Array.from({ length: level2 - 1 }, (_, i) => h4("i", "", { key: i }));
  return h4("span", "trg", { "aria-hidden": "true" }, ...rails, h4("span", branch2 ? "trc" : "trc leaf", null, svgIcon2("chevron-left")));
}
function mark3(n) {
  const t = n.tone ?? "";
  const svg2 = svgIcon2(n.icon, `tric ${t}`.trim());
  if (svg2) return svg2;
  if (n.icon && !word5.test(n.icon)) return h4("span", `tric ${t}`.trim(), { "aria-hidden": "true" }, n.icon);
  return n.tone ? h4("i", `trd ${t}`, { "aria-hidden": "true" }) : null;
}
function actions3(n, b, cx) {
  const all = (n.actions ?? []).map((a2) => withId(n, a2));
  if (!all.length) return null;
  const plain4 = all.filter((a2) => !a2.menu?.length);
  const lists2 = all.filter((a2) => a2.menu?.length);
  const own4 = plain4.map((a2, i) => pressable2(a2, i, b.id, cx, "trab"));
  const menus = lists2.map((m) => menu2(`${n.id}-menu`, "\u22EF", m.menu ?? [], "tram", { block: b.id, said: `${m.label}: ${n.label}` }));
  const fold5 = plain4.length ? menu2(`${n.id}-fold`, "\u22EF", [...plain4, ...lists2.flatMap((m) => m.menu ?? [])], "traf", { block: b.id, said: `More: ${n.label}` }) : null;
  return h4("span", "tra", { onClick: stop2, onKeyDown: stop2 }, ...own4, ...menus, fold5);
}
function described(n) {
  const sub = toned2(n.subtitle);
  return [sub ? value(sub.text) : "", n.tone ? toneWord(n.tone) : "", n.badge ? value(n.badge.text) : ""].filter(Boolean).join(", ");
}
var placed3 = (level2, pos, size, tab) => ({ role: "treeitem", "aria-level": String(level2), "aria-posinset": String(pos), "aria-setsize": String(size), tabIndex: tab ? 0 : -1 });
function entries2(seen3, cx, flip2, load) {
  const order2 = [];
  const walk = (list6, parent2) => {
    for (const s of list6) {
      const n = s.node;
      const branch2 = isBranch(n);
      const tap = n.tap ? tapOf2(n, n.tap) : null;
      order2.push({
        key: n.id,
        parent: parent2,
        node: n,
        open: branch2 ? s.open : void 0,
        run: () => {
          if (tap) cx.tap(tap);
          else if (branch2) flip2(n, !s.open);
        },
        flip: (o) => flip2(n, o)
      });
      walk(s.kids, n.id);
      const more = n.more;
      if (s.more && more != null) {
        const url2 = typeof more === "string" && linkable(more) ? more : void 0;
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
  const url2 = typeof more === "string" && linkable(more) ? more : void 0;
  const label6 = url2 ? h4("a", "trml", { ...out(url2), tabIndex: -1 }, "+ Load more\u2026") : h4("span", "trml", null, "+ Load more\u2026");
  const click = (e) => {
    r.focus(k);
    if (!url2 || !(e.target instanceof Element && e.target.closest(".trml"))) r.byKey.get(k)?.run();
  };
  const own4 = { ...placed3(level2, pos, size, k === r.cur), key: k, ref: r.ref(k), "data-key": k, "aria-label": `Load more in ${n.label}`, "data-action": typeof more === "string" ? void 0 : more.action || void 0 };
  return h4("li", "tri trm", own4, h4("div", "trr", { onClick: click }, lead(level2, false), label6));
}
function item5(r, s, level2, pos, size) {
  const n = s.node;
  const branch2 = isBranch(n);
  const tap = n.tap ? tapOf2(n, n.tap) : null;
  const sub = toned2(n.subtitle);
  const body7 = h4("span", "trb", null, h4("span", "trt", null, n.label), sub ? h4("span", `trs ${sub.tone ?? ""}`.trim(), null, ticked3(sub.text, r.cx)) : null);
  const click = (e) => {
    r.focus(n.id);
    if (branch2 && e.target instanceof Element && e.target.closest(".trc")) r.flip(n, !s.open);
    else r.byKey.get(n.id)?.run();
  };
  const row8 = h4("div", "trr", { onClick: click }, lead(level2, branch2), mark3(n), body7, n.badge ? tag2("trbd", n.badge, r.cx) : null, actions3(n, r.b, r.cx));
  const count = s.kids.length + (s.more && n.more != null ? 1 : 0);
  const group3 = count ? h4("ul", "trk", { role: "group" }, ...s.kids.map((k, i) => item5(r, k, level2 + 1, i + 1, count)), s.more && n.more != null ? moreRow(r, n, n.more, level2 + 1, count, count) : null) : null;
  const own4 = {
    ...placed3(level2, pos, size, n.id === r.cur),
    key: n.id,
    ref: r.ref(n.id),
    "data-key": n.id,
    "aria-label": n.label,
    "aria-description": described(n) || void 0,
    "aria-selected": String(n.selected === true),
    "aria-expanded": branch2 ? String(s.open) : void 0,
    "data-action": tap ? sends3(tap) : void 0
  };
  return h4("li", branch2 ? "tri br" : "tri", own4, row8, group3);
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
  const moved7 = step5(order2, i, e.key);
  if (moved7 !== null) return moved7;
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
function filterBox(search3, q, input5, set, clear) {
  return h4(
    "div",
    "trf",
    null,
    svgIcon2("search", "trsi"),
    h4("input", "trq", { ref: input5, type: "search", value: q, placeholder: search3.placeholder ?? "", "aria-label": search3.placeholder || "Filter", onChange: (e) => set(e.target.value) }),
    h4("button", "trx", { type: "button", "aria-label": "Clear filter", hidden: !q, onClick: clear }, "\xD7")
  );
}
function tree_2({ b, hooks: hooks2 }) {
  const cx = (0, import_react83.useContext)(Cx);
  const [opened3, setOpened] = (0, import_react83.useState)({});
  const [q, setQ] = (0, import_react83.useState)(b.search?.value ?? "");
  const [at5, setAt] = (0, import_react83.useState)("");
  const [busy3, setBusy] = (0, import_react83.useState)();
  const lis = (0, import_react83.useRef)(/* @__PURE__ */ new Map());
  const want = (0, import_react83.useRef)(null);
  const live3 = (0, import_react83.useRef)({ cx, b });
  live3.current = { cx, b };
  const sender = (0, import_react83.useRef)(null);
  const send3 = sender.current ??= typing((v) => {
    const { cx: cx2, b: b2 } = live3.current;
    return b2.search?.action ? cx2.act({ action: b2.search.action, block: b2.id, values: { q: v } }) : void 0;
  }, setBusy);
  const input5 = (0, import_react83.useRef)(null);
  (0, import_react83.useLayoutEffect)(() => {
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
  const cur = (order2.find((x) => x.key === at5) ?? order2.find((x) => x.node?.selected === true) ?? order2[0])?.key;
  const byKey = new Map(order2.map((x) => [x.key, x]));
  const ref3 = (k) => (e) => void (e ? lis.current.set(k, e) : lis.current.delete(k));
  const r = { b, cx, cur, byKey, ref: ref3, focus, flip: flip2 };
  const search3 = b.search;
  const set = (v) => (setQ(v), search3?.action ? send3.key(v) : void 0);
  const clear = () => {
    setQ("");
    if (search3?.action) send3.now("");
    input5.current?.focus();
  };
  const filter3 = search3 ? filterBox(search3, q, input5, set, clear) : null;
  const title3 = b.title ? h4("div", "trh b-tree__title as-title-label", null, b.title) : null;
  const onKeyDown = (e) => keys3(order2, byKey, focus, e);
  const list6 = h4("ul", "trl", { role: "tree", "aria-label": b.title || "Tree", "aria-busy": busy3 == null ? void 0 : String(busy3), hidden: !seen3.length, onKeyDown }, ...seen3.map((s, i) => item5(r, s, 1, i + 1, seen3.length)));
  const none2 = h4("p", "empty tre", { role: "status", hidden: !!seen3.length }, treeEmpty(b));
  return h4("div", b.density === "compact" ? "trw compact" : "trw", hooks2, title3, filter3, list6, none2);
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
function web2({ b, hooks: hooks2 }) {
  const url2 = parsed(b.src);
  const style = { height: `${b.height}px` };
  if (!url2 || !["http:", "https:"].includes(url2.protocol)) return h4("div", "web", hooks2, h4("div", "wf none", { style }, "This page can't be shown here."));
  const shown10 = b.src.replace(/^https?:[/]{2}/i, "").replace(/[?#].*$/, "").replace(/\/$/, "");
  const frame5 = h4("iframe", "wf", { style, sandbox, allow: "", referrerPolicy: "no-referrer", loading: "lazy", title: shown10, src: url2.href });
  return h4("div", "web", hooks2, frame5, h4("div", "wm", null, h4("span", "wu", null, shown10), h4("a", "", out(url2.href), "open \u2197")));
}

// react/src/gen/views.ts
var views4 = { alert: alert2, boxplot: boxplot2, button: button3, card: card2, carousel: carousel2, chart: chart4, chips: chips4, choice: choice2, command: command2, composer: composer2, config: config2, diagram: diagram2, diff: diff2, editor: editor2, face: face4, filter: filter2, form: form2, gauge: gauge2, heat: heat2, hero: hero2, hover_card: hoverCard2, images: images2, import: import_2, keyrow: keyrow2, lines: lines4, list: list4, media: media3, message: message2, modal: modal3, nav: nav2, pages: pages2, pagination: pagination2, plot: plot3, prose: prose2, row: row5, run: run2, scene: scene2, screen: screen2, secret: secret4, section: section3, sheet: modal3, sidebar: sidebar2, skeleton: skeleton2, stat: stat2, steps: steps3, table: table5, terminal: terminal2, text: text7, timeline: timeline3, toast: toast2, tokens: tokens2, tool: tool2, toolbar: toolbar3, tree: tree_2, web: web2 };

// react/src/island.ts
var import_react84 = __toESM(require_react(), 1);
function Mark({ on }) {
  (0, import_react84.useLayoutEffect)(() => {
    on(true);
    return () => on(false);
  }, [on]);
  return null;
}
function Isle({ b, attrs }) {
  const cx = (0, import_react84.useContext)(Cx);
  const [live3, setLive] = (0, import_react84.useState)(false);
  const C = Object.prototype.hasOwnProperty.call(cx.islands, b.name) ? cx.islands[b.name] : void 0;
  const fallback4 = row7(b.fallback, cx);
  const id = b.id ?? "";
  const emit = (name, values6) => b.events?.includes(name) ? void cx.act({ action: name, block: id, values: values6 ?? {} }) : cx.report({ what: "dropped", block: id, event: name });
  const s = b.size;
  const ratio = s?.aspect ?? (s?.width && s.height ? `${s.width} / ${s.height}` : void 0);
  const style = { overflow: "hidden", aspectRatio: ratio, maxWidth: ratio && s?.width ? s.width : void 0 };
  const inner = C && (0, import_react84.createElement)(Boundary, { b, report: cx.report, fallback: fallback4 }, (0, import_react84.createElement)(import_react84.Suspense, { fallback: fallback4 }, (0, import_react84.createElement)(Mark, { on: setLive }), (0, import_react84.createElement)(C, { props: b.props ?? {}, emit })));
  return h4("div", "", { ...attrs, "data-fallback": C && live3 ? void 0 : "", style }, inner || fallback4);
}

// react/src/block.ts
var isBlk2 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var core = (b) => Object.prototype.hasOwnProperty.call(hooks, String(b["type"]));
var isIsland = (b) => b["type"] === "island" && typeof b["name"] === "string" && isBlk2(b["fallback"]);
var isFallback = (v) => isBlk2(v) && typeof v["title"] === "string";
function hooksOf(b, cx, fallback4, cont = false, ahead = false, pane) {
  const t = String(b["type"]);
  const id = typeof b["id"] === "string" ? b["id"] : void 0;
  const v = core(b) ? hooks[b.type].variant : null;
  return {
    className: `b${core(b) ? "" : " b-app"} b-${t}${cont ? " cont" : ""}${t === "message" && b["look"] === "group" && (b["role"] !== "system" || b["activity"] != null) && !ahead ? " run-end" : ""}`,
    "data-block": t,
    "data-id": id,
    "data-variant": v && b[v] != null ? String(b[v]) : void 0,
    "data-tone": typeof b["tone"] === "string" ? b["tone"] : void 0,
    "data-fallback": fallback4 ? "" : void 0,
    "data-pane": pane,
    hidden: id !== void 0 && cx.v.hidden.has(id) ? true : void 0,
    "aria-busy": id !== void 0 && cx.busy.has(id) ? true : void 0,
    role: role(b, t),
    "aria-label": named2(b, t)
  };
}
function row7(f, cx) {
  const tap = f.tap;
  const pressed5 = tap ? press2(() => cx.tap(tap)) : null;
  const sub = f.subtitle != null ? h4("span", "rs b-row__subtitle", null, f.subtitle) : null;
  return h4("div", tap ? "row tap" : "row", pressed5, h4("span", "rm", null, h4("span", "rt b-row__title as-title-label", null, f.title), sub));
}
var said8 = (a2, b) => b?.["type"] === "message" && a2?.["type"] === "message" && a2["role"] === b["role"] && a2["name"] === b["name"];
var kids4 = (bs, join2 = true) => {
  const all = Array.isArray(bs) ? bs.filter(isBlk2) : [];
  const one = (b, i) => (0, import_react85.createElement)(Block, { key: typeof b["id"] === "string" ? b["id"] : `~${i}`, b, cont: said8(all[i - 1], b), ahead: said8(b, all[i + 1]) });
  const out2 = [];
  for (let i = 0; i < all.length; ) {
    const cur = all[i];
    if (!cur) break;
    const g = join2 ? buttonGroup(cur) : null;
    if (g && buttonGroup(all[i + 1]) === g) {
      let j = i + 1;
      while (j < all.length && buttonGroup(all[j]) === g) j += 1;
      const items2 = [];
      for (let k = i; k < j; k += 1) {
        const item6 = all[k];
        if (item6) items2.push(one(item6, k));
      }
      out2.push(h4("div", "b-btng", { key: `g:${g}:${i}`, role: "group", "aria-label": g }, ...items2));
      i = j;
      continue;
    }
    out2.push(one(cur, i));
    i += 1;
  }
  return out2;
};
function Fallen({ b }) {
  const cx = (0, import_react85.useContext)(Cx);
  const f = b["fallback"] ?? { title: String(b["type"]) };
  return h4("div", "", hooksOf(b, cx, true), isFallback(f) ? row7(f, cx) : null, ...kids4(b["blocks"]));
}
var Boundary = class extends import_react85.Component {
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
  const V = views4[t];
  return V ? (0, import_react85.createElement)(V, { b, hooks: attrs }) : void 0;
};
function Draw({ b, cont, ahead, pane }) {
  const cx = (0, import_react85.useContext)(Cx);
  if (isIsland(b)) return (0, import_react85.createElement)(Isle, { b, attrs: hooksOf(b, cx, false) });
  if (core(b)) return own3(b.type, b, hooksOf(b, cx, false, cont, ahead, pane)) ?? (0, import_react85.createElement)(Fallen, { b });
  const K = cx.kinds[String(b["type"])];
  const act5 = (a2) => cx.act({ ...a2, block: typeof b["id"] === "string" ? b["id"] : null });
  return K ? h4("div", "", hooksOf(b, cx, false), (0, import_react85.createElement)(K, { block: { ...b, type: String(b["type"]) }, act: act5 })) : (0, import_react85.createElement)(Fallen, { b });
}
var Block = (0, import_react85.memo)(function Block2({ b, cont = false, ahead = false, pane }) {
  const cx = (0, import_react85.useContext)(Cx);
  return (0, import_react85.createElement)(Boundary, { b, report: cx.report, fallback: (0, import_react85.createElement)(Fallen, { b }) }, (0, import_react85.createElement)(Draw, { b, cont, ahead, pane }));
});

// react/src/command.ts
var import_react86 = __toESM(require_react(), 1);

// react/src/view.ts
var native2 = Object.keys(hooks).filter((k) => Object.prototype.hasOwnProperty.call(views4, k));

// shot/shot.ts
init_schemes();
init_tree();

// shot/at.ts
var step6 = (n, sibs) => n.id ? `${n.kind}#${n.id}` : `${n.kind}~${sibs.filter((s) => !s.id && s.kind === n.kind).indexOf(n)}`;
var blocks = (n, at5 = "", sibs = [n]) => {
  const here = at5 ? `${at5}/${step6(n, sibs)}` : step6(n, sibs);
  return [{ n, at: here }, ...n.children.flatMap((c) => blocks(c, here, n.children))];
};
function at4(e) {
  const b = e?.closest("[data-block]");
  if (!b) return "";
  const up = b.parentElement?.closest("[data-block]") ?? null;
  const sibs = Array.from((up ?? document).querySelectorAll("[data-block]")).filter((c) => (c.parentElement?.closest("[data-block]") ?? null) === up);
  const me = b.dataset.id ? `${b.dataset.block}#${b.dataset.id}` : `${b.dataset.block}~${sibs.filter((s) => !s.dataset.id && s.dataset.block === b.dataset.block).indexOf(b)}`;
  return up ? `${at4(up)}/${me}` : me;
}

// shot/file.ts
import { realpathSync, statSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
var inside = (root, p) => {
  try {
    const d3 = realpathSync(root), f = realpathSync(resolve(d3, decodeURIComponent(p.split(/[?#]/)[0])));
    return f.startsWith(d3 + sep) && statSync(f).isFile() ? f : null;
  } catch {
    return null;
  }
};
function mediaFile(folders, path2) {
  if (!/\.(?:png|jpe?g|webp|gif|avif|svg)(?:[?#]|$)/i.test(path2)) return null;
  for (const folder of folders) {
    const file2 = inside(folder, path2);
    if (file2 && /\.(?:png|jpe?g|webp|gif|avif|svg)$/i.test(file2)) return file2;
  }
  return null;
}
var base = (f) => resolve(f).startsWith(resolve() + sep) ? resolve() : dirname(resolve(f));
var served = (dir, files) => files.map((f, i) => `${dir}/${i}/${relative(base(f), resolve(f)).split(sep).map(encodeURIComponent).join("/")}`);
var beside3 = (files, p) => {
  const [, i, rest] = /^(\d+)\/(.*)$/.exec(p) ?? [];
  const f = rest === void 0 ? void 0 : files[Number(i)];
  return f === void 0 ? null : inside(base(f), rest);
};
async function pick2(page, f, dropped) {
  const input5 = page.locator(`[data-field="${f.field}"] input[type=file]`).first();
  if (!await input5.count()) return dropped.push(`file ${f.field}`);
  await page.evaluate((m) => window.h.handler = m, f.handler);
  await input5.setInputFiles({ name: f.name, mimeType: f.mime, buffer: Buffer.alloc(f.size) });
  if (f.handler !== "waits") await page.locator(`[data-field="${f.field}"] .fui.uploading`).filter({ hasText: f.name }).first().waitFor({ state: "detached" });
}
var leaks = (sent5) => sent5.filter((a2) => JSON.stringify(a2).includes("data:")).map((a2) => `sent: a data: URL in ${a2.action}`);
async function sign2(page, s, report) {
  const full2 = page.locator("dialog.sigd[open]");
  if (s.done) {
    if (!await full2.count()) return;
    const ok = full2.locator(".sigb button").last();
    if (!await ok.isEnabled()) return report.dropped.push(`sign done ${s.field}`);
    await ok.click();
    return full2.waitFor({ state: "detached" });
  }
  const pad4 = page.locator(`[data-field="${s.field}"] .sigp:not(.off)`).first();
  if (!await pad4.count()) return report.dropped.push(`sign ${s.field}`);
  const rect = (b2) => b2 && [b2.x, b2.y, b2.width, b2.height];
  const at5 = rect(await pad4.boundingBox());
  await stroke(page, pad4);
  const b = await full2.count() ? await full2.boundingBox() : null;
  if (b) await stroke(page, full2.locator(".sigp"));
  (report.signs ??= []).push({ field: s.field, pad: at5, full: rect(b) });
}
async function stroke(page, pad4) {
  const b = await pad4.boundingBox();
  const y = b.y + b.height * 0.6;
  await page.mouse.move(b.x + b.width * 0.2, y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(b.x + b.width * (0.2 + i * 0.05), y - Math.sin(i) * b.height * 0.2);
  await page.mouse.up();
}

// shot/slide.ts
async function slide3(page, s, dropped) {
  const input5 = page.locator(`[data-field="${s.field}"] input[type=range]`).first();
  if (!await input5.count() || !await input5.isVisible() || !await input5.isEnabled()) return dropped.push(`slide ${s.field}`);
  await input5.evaluate((i, to2) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(i, String(to2));
    for (const e of ["input", "change"]) i.dispatchEvent(new Event(e, { bubbles: true }));
  }, s.to);
}

// shot/keys.ts
var NAMES = { enter: "Enter", tab: "Tab", esc: "Escape", backspace: "Backspace", delete: "Delete", insert: "Insert", up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight", home: "Home", end: "End", "page-up": "PageUp", "page-down": "PageDown" };
async function keys4(page, s, dropped) {
  const k = s.key ?? s.paste;
  const box6 = page.locator(`[data-block][data-id="${k.id}"] textarea`).first();
  if (s.key?.via === "row" || !await box6.count()) return dropped.push(s.key ? `key ${s.key.key}` : `paste ${s.paste.id}`);
  if (s.paste) {
    await box6.focus();
    return box6.evaluate((e, text8) => {
      const d3 = new DataTransfer();
      d3.setData("text/plain", text8);
      e.dispatchEvent(new ClipboardEvent("paste", { clipboardData: d3, bubbles: true, cancelable: true }));
    }, s.paste.text);
  }
  const mods = [s.key.ctrl && "Control", s.key.alt && "Alt", s.key.shift && "Shift"].filter(Boolean);
  return box6.press([...mods, NAMES[s.key.key] ?? s.key.key.replace(/^f(\d+)$/, "F$1")].join("+"));
}

// shot/gesture.ts
var KEY = { left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp", down: "ArrowDown" };
async function gesture(page, s) {
  if (s.release) {
    await page.mouse.up();
    await page.evaluate(() => window.h.hold = false);
    return;
  }
  if (s.refuse)
    return page.evaluate(() => {
      const T = window.__pwClock?.builtins ?? window;
      window.h.wait?.(false);
      return new Promise((done2) => T.requestAnimationFrame(() => T.requestAnimationFrame(done2)));
    });
  const g = s.gesture;
  if (g.grab?.column) return typed4(page, g);
  const grip3 = page.locator(`[data-block][data-id="${g.id}"] [data-grab="${JSON.stringify(g.grab).replace(/"/g, '\\"')}"]`).first();
  await page.evaluate(() => window.h.hold = true);
  if (g.via === "pointer") {
    const b = await grip3.boundingBox();
    const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (const [dx, dy] of g.reach) await page.mouse.move(x + dx, y + dy, { steps: 4 });
    if (g.hold) return;
    await page.mouse.up();
  } else if (g.via === "keys") {
    await grip3.focus();
    await page.keyboard.press("Space");
    for (const n of g.reach) await page.keyboard.press(`${n.big ? "Shift+" : ""}${KEY[n.dir]}`);
    await page.keyboard.press("Enter");
  } else for (const name of g.reach) await grip3.locator("xpath=..").locator("button.b-sr", { hasText: name }).first().dispatchEvent("click");
  await page.evaluate(() => window.h.hold = false);
}
async function typed4(page, g) {
  const td = page.locator(`[data-block][data-id="${g.id}"] tr[data-id="${g.grab.row}"] > td[data-c="${g.grab.column}"]`).first();
  await page.evaluate(() => window.h.hold = true);
  const box6 = td.locator("input[type=checkbox]");
  if (await box6.count()) return ticked4(page, g, td, box6);
  if ((await td.getAttribute("class"))?.split(" ").includes("k-pick")) return picked3(page, g, td);
  if (g.via === "pointer") await td.click();
  else await td.focus(), await page.keyboard.press("Enter");
  const input5 = td.locator("input");
  await input5.fill(String(g.reach[0] ?? ""));
  if (g.via === "action") await input5.evaluate((e) => e.blur());
  else await page.keyboard.press(g.via === "keys" ? "Tab" : "Enter");
  await page.evaluate(() => window.h.hold = false);
}
async function picked3(page, g, td) {
  if (g.via === "pointer") await td.click();
  else await td.focus(), await page.keyboard.press("Enter");
  const item6 = page.locator(`.mnu:popover-open [data-value=${JSON.stringify(String(g.reach[0] ?? "").trim())}]`);
  if (!await item6.count()) await page.keyboard.press("Escape");
  else if (g.via === "keys") {
    for (let i = 0; i < 99 && !await item6.evaluate((e) => e === document.activeElement); i++) await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
  } else await item6.click();
  await page.evaluate(() => window.h.hold = false);
}
async function ticked4(page, g, td, box6) {
  const want = String(g.reach[0] ?? "");
  if ((want === "true" || want === "false") && String(await box6.isChecked()) !== want) {
    if (g.via === "pointer") await td.click();
    else await td.focus(), await page.keyboard.press(g.via === "keys" ? "Space" : "Enter");
  }
  await page.evaluate(() => window.h.hold = false);
}
async function menuTap(page, t, dropped) {
  const drop2 = () => void dropped.push(`tap ${t.id} menu ${t.menu}${t.entry ? ` entry ${t.entry}` : ""}`);
  const button5 = page.locator(`xpath=//*[@data-menu="${t.menu}"][ancestor::*[@data-block][1][@data-id="${t.id}"]]`).first();
  if (!await button5.count()) return drop2();
  if (!t.entry) return button5.click();
  const item6 = page.locator(`[id="${await button5.getAttribute("popovertarget")}"]:popover-open`).getByRole("menuitem", { name: t.entry, exact: true });
  return await item6.count() && await item6.isEnabled() ? item6.click() : drop2();
}

// shot/look.ts
import { inflateSync } from "node:zlib";
var TOKENS2 = ["--seam", "--radius", "--dot-size", "--dot-gap", "--dot"];
var TOLERANCE = 2;
var paeth = (a2, b, c) => {
  const pa = Math.abs(b - c), pb = Math.abs(a2 - c), pc4 = Math.abs(a2 + b - 2 * c);
  return pa <= pb && pa <= pc4 ? a2 : pb <= pc4 ? b : c;
};
function pixels(png2) {
  const idat = [];
  let width = 0, bpp = 4;
  for (let i = 8; i < png2.length; i += 12 + png2.readUInt32BE(i)) {
    const type = png2.toString("latin1", i + 4, i + 8), body7 = png2.subarray(i + 8, i + 8 + png2.readUInt32BE(i));
    if (type === "IHDR") width = body7.readUInt32BE(0), bpp = body7[9] === 6 ? 4 : 3;
    if (type === "IDAT") idat.push(body7);
  }
  const raw = inflateSync(Buffer.concat(idat)), stride2 = width * bpp, rows5 = [];
  let prev = new Uint8Array(stride2);
  for (let p = 0; p < raw.length; p += stride2 + 1) {
    const f = raw[p], line7 = raw.subarray(p + 1, p + 1 + stride2);
    for (let x = 0; x < stride2; x++) {
      const a2 = x >= bpp ? line7[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      line7[x] += f === 1 ? a2 : f === 2 ? b : f === 3 ? a2 + b >> 1 : f === 4 ? paeth(a2, b, c) : 0;
    }
    rows5.push(prev = line7);
  }
  return (x, y) => [...rows5[Math.floor(y)]?.subarray(Math.floor(x) * bpp, Math.floor(x) * bpp + 3) ?? []];
}
var rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
var near = (got, want) => got.length === 3 && got.every((v, i) => Math.abs(v - want[i]) <= TOLERANCE);
var box5 = (n) => {
  const [x, y, w2, h5] = n.rect ?? [0, 0, 0, 0];
  return { x, y, w: w2, h: h5, bottom: y + h5 };
};
var rows4 = (n) => n.children.filter((c) => c.kind === "row").length > 1 ? n.children.filter((c) => c.kind === "row") : n.children.map(rows4).find(Boolean);
function measure(png2, tree2, colours, style, scale2 = 1) {
  const at5 = pixels(png2);
  const [seam, radius, size, gap] = TOKENS2.slice(0, 4).map((k) => parseFloat(style[k]));
  const [bg, card3, edge3] = ["--bg", "--card", "--edge"].map((k) => rgb(colours[k]));
  const dot2 = style["--dot"] === "transparent" ? bg : rgb(style["--dot"].replace(/^var\((--[\w-]+)\)$/, (_, k) => colours[k]));
  const ground = (x, y) => x % gap >= gap - size && y % gap >= gap - size ? dot2 : bg;
  const tiles2 = rows4(tree2), [s0, s1] = tree2.children.map(box5);
  if (!tiles2 || !s1) return ["look: no two sibling rows and two sections to measure"];
  const [a2, b] = tiles2.map(box5);
  const yd = Math.ceil((s0.bottom + 1 + size) / gap) * gap - size / 2, xd = Math.floor(s0.w * 0.75 / gap) * gap - size / 2;
  const facts = [
    ["the corner", a2.x, a2.y, radius === 0 ? edge3 : ground(a2.x, a2.y)],
    ["the edge", a2.x, a2.y + a2.h / 2, edge3],
    ["inside the 1px edge", a2.x + 1, a2.y + a2.h / 2, card3],
    ["the fill", a2.x + 4, a2.y + a2.h / 2, card3],
    ["the page in the seam", a2.x + a2.w / 2, a2.bottom + seam / 2, ground(a2.x + a2.w / 2, a2.bottom + seam / 2)],
    ["a grid dot", xd, yd, dot2],
    ["the page between dots", xd - gap / 2, yd, bg]
  ];
  const out2 = facts.filter(([, x, y, want]) => !near(at5(x * scale2, y * scale2), want)).map(([what, x, y, want]) => `look: ${what} at ${x},${y} is rgb(${at5(x * scale2, y * scale2)}), expected rgb(${want})`);
  if (Math.abs(b.y - a2.bottom - seam) > 0.5) out2.push(`look: the seam is ${b.y - a2.bottom}, the token says ${seam}`);
  if ((s1.y - s0.bottom) % gap) out2.push(`look: the section gap ${s1.y - s0.bottom} is no multiple of the dot gap ${gap}`);
  return out2;
}
var declared = (page) => page.evaluate((keys5) => Object.fromEntries(keys5.map((k) => [k, getComputedStyle(document.documentElement).getPropertyValue(k).trim()])), TOKENS2);
var wearing = () => {
  const kinds4 = {}, rects2 = {};
  for (const e of document.querySelectorAll("#root :is([class*='as-'], button, a.btn)")) {
    const kind = e.closest("[data-block]")?.dataset.block, r = e.getBoundingClientRect();
    const fs = [...e.classList].filter((c) => c.startsWith("as-")).map((c) => c.slice(3)).concat(e.matches("button, a.btn") ? ["button"] : []);
    for (const f of fs) {
      if (kind) (kinds4[kind] ??= /* @__PURE__ */ new Set()).add(f);
      if (r.width && r.height) (rects2[f] ??= []).push([r.x + scrollX, r.y + scrollY, r.width, r.height]);
    }
  }
  return { kinds: Object.fromEntries(Object.entries(kinds4).map(([k, s]) => [k, [...s]])), rects: rects2 };
};
async function wore(page, report, look) {
  const { kinds: kinds4, rects: rects2 } = await page.evaluate(wearing);
  const all = { ...report.worn };
  for (const [k, fs] of Object.entries(kinds4)) all[k] = [.../* @__PURE__ */ new Set([...all[k] ?? [], ...fs])].sort();
  report.worn = Object.fromEntries(Object.entries(all).sort());
  return look ? { png: await page.screenshot({ fullPage: true }), rects: rects2 } : void 0;
}

// shot/worn.ts
init_schemes();
import { readFileSync } from "node:fs";
var pair2 = `${css(defaultPair.light)}@media (prefers-color-scheme: dark){${css(defaultPair.dark)}}`;
var strip = (words5) => `body::before{content:"${words5.replace(/[\\"]/g, "\\$&")}";position:fixed;top:0;left:0;right:0;z-index:2147483647;pointer-events:none;padding:4px 8px;font:600 12px/16px system-ui,sans-serif;background:var(--fg);color:var(--bg)}`;
var worn = (theme, banner) => `${tiles}${theme ? readFileSync(theme.css, "utf8") : pair2}html{color:var(--fg)}${banner ? strip(banner) : ""}`;

// shot/clock.ts
var NOW = "2026-01-01T09:00:00Z";
async function fix(page, clock4, steps4) {
  const at5 = Date.parse(clock4.now), elapsed = clock4.elapsed ?? 0;
  if (!elapsed && !steps4.some((s) => s.clock)) return page.clock.setFixedTime(at5).then(() => async () => {
  });
  await page.clock.install({ time: at5 - 6e4 });
  await page.clock.pauseAt(at5);
  return () => page.clock.runFor(elapsed);
}
var still4 = (page) => page.evaluate(() => document.getAnimations().forEach((a2) => a2.effect?.getComputedTiming().iterations === Infinity ? (a2.currentTime = 0, a2.pause()) : a2.finish()));

// shot/probe/anti-slop.ts
var anti_slop_exports = {};
__export(anti_slop_exports, {
  rule: () => rule2,
  sheet: () => sheet2
});
var bare = (text8) => text8.replace(/[/][*][\s\S]*?[*][/]/g, (c) => c.replace(/[^\n]/g, " "));
var lineOf = (text8, i) => text8.slice(0, i).split("\n").length;
var BLUR_TOKENS = ["--glass-blur", "--blur-peek", "--overlay-blur", "--shell-blur"];
var MUTED = /* @__PURE__ */ new Set(["--mute", "--muted", "--sub", "--gray", "--grey"]);
var COLORED = /* @__PURE__ */ new Set(["--l", "--g", "--a", "--r", "--p", "--c", "--accent", "--tint", "--wash", "--ok", "--warn", "--bad"]);
var COLORED_PRE = ["--fk-", "--cat-", "--tone-", "--info", "--brand", "--primary"];
var START_BORDER = /* @__PURE__ */ new Set(["border-left", "border-inline-start", "border-left-width", "border-inline-start-width", "border-left-color", "border-inline-start-color"]);
var END_BORDER = /* @__PURE__ */ new Set(["border-right", "border-inline-end", "border-right-width", "border-inline-end-width"]);
var vars3 = (value3) => Array.from(value3.toLowerCase().matchAll(/var\(\s*(--[\w-]+)/g), (m) => m[1]);
var isCard2 = (sel) => /\.b-card\b|\[data-card|\bcard\b/i.test(sel);
var hasRadius = (decls) => decls.some(({ prop, value: value3 }) => prop.includes("border") && prop.includes("radius") && !/^(0|0px|none)$/i.test(value3.trim()));
var visibleBorder = (v) => !/^(none|0|0px|transparent|unset|initial)$/i.test(v.trim()) && !/^0(?:px)?\s/i.test(v.trim());
var rawBlur = (v) => {
  const low2 = v.toLowerCase();
  if (BLUR_TOKENS.some((t) => low2.includes(t))) return false;
  const m = low2.match(/blur\(\s*([^)]*)\)/);
  return Boolean(m && !/^(0|0px|0rem|0em)?$/.test(m[1].trim()));
};
var coloredSurface = (v) => vars3(v).some((t) => COLORED.has(t) || COLORED_PRE.some((p) => t.startsWith(p)));
var coloredSelector = (sel) => {
  if (/\.as-tint\b|data-variant=["']?tint\b/i.test(sel)) return true;
  return Array.from(sel.matchAll(/data-tone=["']?([\w-]+)/gi), (m) => m[1].toLowerCase()).some((t) => !["mute", "idle", "neutral"].includes(t));
};
function blocks2(text8) {
  const css2 = bare(text8), open2 = [], done2 = [];
  let from = 0;
  for (const m of css2.matchAll(/[{};]/g)) {
    const chunk = css2.slice(from, m.index), colon = chunk.indexOf(":");
    if (m[0] === "{") {
      const sel = chunk.trim();
      const kf = Boolean(open2.at(-1)?.kf) || sel.toLowerCase().startsWith("@keyframes");
      open2.push({ sel, kf, decls: [] });
    } else if (colon > 0 && open2.length > 0) {
      open2.at(-1).decls.push({ line: lineOf(css2, from + chunk.search(/\S/)), prop: chunk.slice(0, colon).trim().toLowerCase(), value: chunk.slice(colon + 1).trim() });
    }
    if (m[0] === "}" && open2.length > 0) done2.push(open2.pop());
    from = m.index + 1;
  }
  return done2;
}
var rule2 = "css/anti-slop";
var sheet2 = (text8) => {
  const out2 = [];
  for (const { sel, kf, decls } of blocks2(text8)) {
    if (!sel || sel.startsWith("@") || kf) continue;
    const rounded = isCard2(sel) || hasRadius(decls);
    const balanced = decls.some((d3) => END_BORDER.has(d3.prop));
    const colored = coloredSelector(sel) || decls.some((d3) => (d3.prop === "background" || d3.prop === "background-color") && coloredSurface(d3.value));
    for (const d3 of decls) {
      if (rounded && !balanced && START_BORDER.has(d3.prop) && visibleBorder(d3.value)) out2.push({ line: d3.line, detail: `side-tab: ${d3.prop}: ${d3.value}` });
      if ((d3.prop === "backdrop-filter" || d3.prop === "-webkit-backdrop-filter") && rawBlur(d3.value)) out2.push({ line: d3.line, detail: `backdrop-filter: ${d3.value}` });
      if (colored && d3.prop === "color" && vars3(d3.value).some((t) => MUTED.has(t))) out2.push({ line: d3.line, detail: `gray-on-color: color: ${d3.value}` });
    }
  }
  return out2;
};

// shot/probe/clipped-text.ts
var clipped_text_exports = {};
__export(clipped_text_exports, {
  rule: () => rule3,
  shot: () => shot
});
var CUT = () => Array.from(document.querySelectorAll("#root *")).filter((e) => Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim()) && e.checkVisibility() && e.getBoundingClientRect().width > 1).filter((e) => {
  const s = getComputedStyle(e), hides = (o) => o === "hidden" || o === "clip";
  const wide2 = hides(s.overflowX) && e.scrollWidth > e.clientWidth + 1 && s.textOverflow !== "ellipsis";
  const tall3 = hides(s.overflowY) && e.scrollHeight > e.clientHeight + 1 && s.webkitLineClamp === "none";
  return wide2 || tall3;
}).map((e) => ({ at: at(e), detail: `the text needs ${e.scrollWidth} by ${e.scrollHeight} px in a ${e.clientWidth} by ${e.clientHeight} px box` }));
var rule3 = "render/clipped-text";
var shot = ({ page }) => page.evaluate(CUT);

// shot/probe/code-overflow.ts
var code_overflow_exports = {};
__export(code_overflow_exports, {
  rule: () => rule4,
  shot: () => shot2
});
var TOL = 1.5;
var COLLECT = () => {
  const scrollsX = (el4) => /auto|scroll/.test(getComputedStyle(el4).overflowX);
  const root = document.getElementById("root");
  if (!root) return { vw: window.innerWidth, boxes: [] };
  const hasAncScroll = (el4) => {
    for (let p = el4.parentElement; p && p !== root; p = p.parentElement) if (scrollsX(p)) return true;
    return false;
  };
  const readPre = (pre) => {
    const rr = pre.getBoundingClientRect();
    const code2 = pre.querySelector("code");
    const cr = code2 && code2.checkVisibility() ? code2.getBoundingClientRect() : rr;
    return { at: at(pre), right: rr.right, scroll: scrollsX(pre), scrollWidth: pre.scrollWidth, clientWidth: pre.clientWidth, codeRight: cr.right };
  };
  const boxes = [];
  for (const box6 of root.querySelectorAll(".pcode")) {
    const br = box6.getBoundingClientRect();
    if (!box6.checkVisibility() || br.width <= 1) continue;
    const p = box6.parentElement;
    const pr = p && p.checkVisibility() ? p.getBoundingClientRect() : null;
    const pres = Array.from(box6.querySelectorAll("pre")).filter((e) => e.checkVisibility()).map(readPre);
    boxes.push({
      at: at(box6),
      left: br.left,
      right: br.right,
      width: br.width,
      scroll: scrollsX(box6),
      ancScroll: hasAncScroll(box6),
      pr: pr ? { right: pr.right, width: pr.width } : null,
      pres
    });
  }
  return { vw: window.innerWidth, boxes };
};
var checkPre = (box6, pre) => {
  if (!box6.scroll && pre.right > box6.right + TOL) {
    return [{ at: pre.at, detail: `<pre> right edge (${Math.round(pre.right)} px) exceeds .pcode card (${Math.round(box6.right)} px)` }];
  }
  if (!pre.scroll && !box6.scroll && (pre.scrollWidth > pre.clientWidth + TOL || pre.codeRight > box6.right + TOL)) {
    const content2 = Math.max(pre.scrollWidth, pre.codeRight - box6.left);
    return [{ at: pre.at, detail: `code content (${Math.round(content2)} px) overflows .pcode card (${Math.round(box6.width)} px) without horizontal scroll` }];
  }
  return [];
};
var checkBox = (box6, vw) => {
  const pr = box6.pr;
  if (!box6.ancScroll && pr && pr.width > 1 && (box6.right > pr.right + TOL || box6.right > vw + TOL)) {
    const cap = Math.min(pr.right, vw);
    return [{ at: box6.at, detail: `code card right edge (${Math.round(box6.right)} px) exceeds parent container (${Math.round(cap)} px)` }];
  }
  return box6.pres.flatMap((pre) => checkPre(box6, pre));
};
var rule4 = "render/code-overflow";
var shot2 = async ({ page }) => {
  const { vw, boxes } = await page.evaluate(COLLECT);
  return boxes.flatMap((box6) => checkBox(box6, vw));
};

// shot/probe/console.ts
var console_exports = {};
__export(console_exports, {
  rule: () => rule5,
  shot: () => shot3
});
var rule5 = "render/console";
var shot3 = ({ logged }) => logged.splice(0).map((detail) => ({ at: "", detail }));

// shot/probe/contrast.ts
var contrast_exports = {};
__export(contrast_exports, {
  rule: () => rule6,
  shot: () => shot4
});
var LOW = () => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const alphas = /* @__PURE__ */ new Map();
  const alpha = (s) => {
    let a2 = alphas.get(s);
    if (a2 !== void 0) return a2;
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = s;
    cx.fillRect(0, 0, 1, 1);
    a2 = cx.getImageData(0, 0, 1, 1).data[3];
    alphas.set(s, a2);
    return a2;
  };
  const lum = ([r, g, b]) => [r, g, b].map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const behind2 = (e) => {
    const layers2 = [];
    for (let p = e; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.backgroundImage !== "none" && p !== document.documentElement || p.matches("img, video, canvas, svg")) return null;
      const a2 = alpha(s.backgroundColor);
      if (a2 > 0) layers2.push(s.backgroundColor);
      if (a2 === 255) break;
    }
    cx.fillStyle = "#fff";
    cx.fillRect(0, 0, 1, 1);
    for (let i = layers2.length - 1; i >= 0; i--) {
      cx.fillStyle = layers2[i];
      cx.fillRect(0, 0, 1, 1);
    }
    return [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const texts = Array.from(document.querySelectorAll("#root *")).filter((e) => Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim()) && e.checkVisibility() && e.getBoundingClientRect().width > 1);
  return texts.flatMap((e) => {
    if (e.closest(':disabled,[aria-disabled="true"]')) return [];
    const s = getComputedStyle(e), bg = behind2(e);
    if (!bg) return [];
    cx.fillStyle = s.color;
    cx.fillRect(0, 0, 1, 1);
    const fg = [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3);
    const [a2, b] = [lum(fg), lum(bg)];
    const ratio = (Math.max(a2, b) + 0.05) / (Math.min(a2, b) + 0.05);
    const size = parseFloat(s.fontSize), large = size >= 24 || size >= 18.66 && Number(s.fontWeight) >= 700;
    return ratio < (large ? 3 : 4.5) ? [{ at: at(e), detail: `${ratio.toFixed(2)}:1 at ${size} px` }] : [];
  });
};
var rule6 = "render/contrast";
var shot4 = ({ page }) => page.evaluate(LOW);

// shot/probe/dropped.ts
var dropped_exports = {};
__export(dropped_exports, {
  rule: () => rule7,
  shot: () => shot5
});
var rule7 = "render/dropped";
var shot5 = async ({ page, blocks: blocks3 }) => (await page.evaluate(() => window.h.dropped)).filter((d3) => d3.startsWith("event ")).map((d3) => ({ at: blocks3.find(({ n }) => n.id === d3.split(" ")[1])?.at ?? "", detail: `the island sent ${d3.split(" ")[2]}` }));

// shot/probe/fixed-escape.ts
var fixed_escape_exports = {};
__export(fixed_escape_exports, {
  rule: () => rule8,
  shot: () => shot6
});
var SELECTORS = {
  overlayRoot: "dialog.md, .sd, .tsts, .mdtab, .mdp, .mfv, .scd, .mklp",
  topBar: "header, nav, .tabh, .nav, [role=banner], [role=navigation]",
  sampleHost: "[data-preview], [data-sample], .preview, .sample, .gallery"
};
var COLLECT2 = ({ overlayRoot, topBar, sampleHost }) => {
  const overlayKinds = /* @__PURE__ */ new Set(["screen", "modal", "sheet", "nav", "sidebar", "toast"]);
  const root = document.getElementById("root");
  if (!root) return { flows: [], fixed: [] };
  const rect = (el4) => {
    const r = el4.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
  };
  const flowEls = Array.from(root.querySelectorAll("[data-block]")).filter(
    (b) => b.checkVisibility() && getComputedStyle(b).position !== "fixed"
  );
  const flows = flowEls.map((b, i) => ({ i, at: at(b), r: rect(b) }));
  const fixed3 = [];
  for (const el4 of root.querySelectorAll("*")) {
    if (!el4.checkVisibility() || el4.matches(":popover-open") || getComputedStyle(el4).position !== "fixed") continue;
    const anc = [];
    for (let p = el4.parentElement; p && p !== root; p = p.parentElement) anc.push(p);
    if (anc.some((p) => getComputedStyle(p).position === "fixed")) continue;
    const host = anc.find((p) => p.matches(sampleHost) || p.matches("[data-block]") && !overlayKinds.has(p.dataset.block));
    const related = flowEls.flatMap((b, i) => el4.contains(b) || b.contains(el4) ? [i] : []);
    fixed3.push({
      at: at(el4),
      r: rect(el4),
      overlayRoot: el4.matches(overlayRoot),
      topBar: el4.matches(topBar),
      host: host ? { at: at(host), tag: host.tagName.toLowerCase(), r: rect(host) } : null,
      related
    });
  }
  return { flows, fixed: fixed3 };
};
var over3 = (a2, b) => Math.min(a2.right, b.right) - Math.max(a2.left, b.left) > 0.5 && Math.min(a2.bottom, b.bottom) - Math.max(a2.top, b.top) > 0.5;
var sized3 = (r) => r.width > 1 && r.height > 1;
var escapedHost = (r, hr) => r.left < hr.left - 2 || r.right > hr.right + 2 || r.top < hr.top - 2 || r.bottom > hr.bottom + 2;
var checkHosted = (item6, covers2) => {
  if (!escapedHost(item6.r, item6.host.r) && !covers2) return [];
  const why = covers2 ? `covers ${covers2.at}` : `escapes ${item6.host.at || item6.host.tag}`;
  return [{ at: item6.at || item6.host.at, detail: `position: fixed element inside non-overlay container ${why}` }];
};
var checkFixed = (item6, flows) => {
  if (!sized3(item6.r)) return [];
  const skip = new Set(item6.related);
  const covers2 = flows.find((f) => !skip.has(f.i) && over3(item6.r, f.r));
  if (item6.host) return checkHosted(item6, covers2);
  if (!item6.overlayRoot && !(item6.r.top <= 2 && item6.topBar) && covers2) {
    return [{ at: item6.at, detail: `uncontained position: fixed element covers ${covers2.at}` }];
  }
  return [];
};
var rule8 = "render/fixed-escape";
var shot6 = async ({ page }) => {
  const { flows, fixed: fixed3 } = await page.evaluate(COLLECT2, SELECTORS);
  const activeFlows = flows.filter((f) => sized3(f.r));
  return fixed3.flatMap((item6) => checkFixed(item6, activeFlows));
};

// shot/probe/fixed-width.ts
var fixed_width_exports = {};
__export(fixed_width_exports, {
  rule: () => rule9,
  sheet: () => sheet3
});

// shot/css.ts
var bare2 = (text8) => text8.replace(/[/][*][\s\S]*?[*][/]/g, (c) => c.replace(/[^\n]/g, " "));
var line6 = (text8, i) => text8.slice(0, i).split("\n").length;
function declarations(text8) {
  const css2 = bare2(text8), out2 = [], open2 = [];
  let from = 0;
  for (const m of css2.matchAll(/[{};]/g)) {
    const chunk = css2.slice(from, m.index), colon = chunk.indexOf(":");
    if (m[0] === "{") open2.push(chunk.trim());
    else if (colon > 0) out2.push({ line: line6(css2, from + chunk.search(/\S/)), prop: chunk.slice(0, colon).trim().toLowerCase(), value: chunk.slice(colon + 1).trim(), under: open2.slice() });
    if (m[0] === "}") open2.pop();
    from = m.index + 1;
  }
  return out2;
}
var selectors = (text8) => Array.from(bare2(text8).matchAll(/(?:^|[{};])([^{};@]+)\{/g), (m) => ({ line: line6(text8, m.index + m[0].length - 1 - m[1].trimStart().length), selector: m[1].trim() }));

// shot/probe/fixed-width.ts
var rule9 = "css/fixed-width";
var sheet3 = (text8) => declarations(text8).filter(({ prop, value: value3 }) => (prop === "width" || prop === "min-width") && /^[\d.]+px$/.test(value3) && parseFloat(value3) > 390).map(({ line: line7, prop, value: value3 }) => ({ line: line7, detail: `${prop}: ${value3}` }));

// shot/probe/motion.ts
var motion_exports = {};
__export(motion_exports, {
  rule: () => rule10,
  sheet: () => sheet4
});
var CHEAP = ["transform", "opacity"];
var rule10 = "css/motion";
var sheet4 = (text8) => declarations(text8).flatMap(({ line: line7, prop, value: value3, under: under3 }) => {
  if (under3.some((u) => u.startsWith("@keyframes"))) return CHEAP.includes(prop) ? [] : [{ line: line7, detail: `${prop} in ${under3.at(-2)}` }];
  if (prop !== "transition" && prop !== "transition-property") return [];
  return value3.split(",").map((p) => p.trim().split(/\s+/)[0]).filter((p) => !CHEAP.includes(p) && !/^[\d.]+m?s$/.test(p) && p !== "none").map((p) => ({ line: line7, detail: `${prop}: ${p}` }));
});

// shot/probe/no-name.ts
var no_name_exports = {};
__export(no_name_exports, {
  rule: () => rule11,
  shot: () => shot7
});
var UNNAMED = () => {
  const said9 = (e) => e.getAttribute("aria-label") || e.labels?.length || e.getAttribute("placeholder") || e.textContent.trim() || e.querySelector("img[alt]:not([alt=''])");
  const ok = (e) => e.matches("img") ? e.hasAttribute("alt") : e.matches("svg") ? e.matches("[role=img][aria-label]") : said9(e);
  return Array.from(document.querySelectorAll("#root :is(button, a[href], input, textarea, select, [role=button], [role=switch], [tabindex], img, svg)")).filter((e) => !e.closest("[hidden], [aria-hidden=true]") && !ok(e)).map((e) => ({ at: at(e), detail: `an unnamed ${e.matches("img, svg") ? "image" : e.tagName.toLowerCase()}` }));
};
var rule11 = "render/no-name";
var shot7 = async ({ blocks: blocks3, page }) => [
  ...blocks3.filter(({ n }) => !n.role || !n.name).map(({ n, at: at5 }) => ({ at: at5, detail: n.role ? "the block has no name" : "the block has no role" })),
  ...await page.evaluate(UNNAMED)
];

// shot/probe/no-size.ts
var no_size_exports = {};
__export(no_size_exports, {
  rule: () => rule12,
  shot: () => shot8
});
var rule12 = "render/no-size";
var shot8 = ({ blocks: blocks3 }) => blocks3.filter(({ n }) => n.drawn !== "hidden" && !(n.rect?.[2] > 0 && n.rect?.[3] > 0)).map(({ n, at: at5 }) => ({ at: at5, detail: `${n.rect?.[2] ?? 0} by ${n.rect?.[3] ?? 0} px` }));

// shot/probe/overflow.ts
var overflow_exports = {};
__export(overflow_exports, {
  rule: () => rule13,
  shot: () => shot9
});
var rule13 = "render/overflow";
var shot9 = async ({ blocks: blocks3, width, page }) => {
  const scrolled = new Set(
    await page.evaluate(
      () => Array.from(document.querySelectorAll("[data-block]")).filter((e) => {
        for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true;
        return false;
      }).map((e) => at(e))
    )
  );
  const out2 = blocks3.filter(({ at: at5 }) => !scrolled.has(at5)).filter(({ n: { rect: [x, , w2] = [0, 0, 0] } }) => x < -0.5 || x + w2 > width + 0.5).map(({ n: { rect: [x, , w2] }, at: at5 }) => ({ at: at5, detail: `the block spans ${Math.round(x)} to ${Math.round(x + w2)} px in a ${width} px screen` }));
  const wide2 = await page.evaluate(() => document.documentElement.scrollWidth);
  if (wide2 > width) out2.push({ at: "", detail: `the page is ${wide2} px wide in a ${width} px screen` });
  return out2;
};

// shot/probe/overlap.ts
var overlap_exports = {};
__export(overlap_exports, {
  rule: () => rule14,
  shot: () => shot10
});
var over4 = (a2, b) => Math.min(a2[0] + a2[2], b[0] + b[2]) - Math.max(a2[0], b[0]) > 0.5 && Math.min(a2[1] + a2[3], b[1] + b[3]) - Math.max(a2[1], b[1]) > 0.5;
var backdrops = () => Array.from(document.querySelectorAll(".has-bd > .bd"), (layer3) => {
  const holder3 = layer3.parentElement;
  const box6 = (r) => [r.left, r.top, r.width, r.height];
  const own4 = (e) => !layer3.contains(e) && !e.closest(".bd-perch");
  const walk = document.createTreeWalker(holder3, NodeFilter.SHOW_TEXT);
  const words5 = [];
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    if (!t.textContent.trim() || !own4(t.parentElement) || t.parentElement.closest(".b-sr")) continue;
    const r = document.createRange();
    r.selectNodeContents(t);
    words5.push(...Array.from(r.getClientRects(), box6));
  }
  const buttons2 = Array.from(holder3.querySelectorAll("button, a[href], input, select, textarea, [role=button]"), (e) => own4(e) && box6(e.getBoundingClientRect())).filter(Boolean);
  const square = (r) => r.height ? box6(r) : [r.left, r.top - r.width / 2, r.width, r.width];
  const items2 = Array.from(layer3.querySelectorAll(":scope > .bd-i"), (e) => square(e.getBoundingClientRect()));
  return { at: at(holder3), kind: holder3.dataset.block, words: words5, buttons: buttons2, items: items2 };
});
var rule14 = "render/overlap";
var shot10 = async ({ blocks: blocks3, page }) => {
  const fixed3 = new Set(
    await page.evaluate(
      () => Array.from(document.querySelectorAll("[data-block]")).filter((e) => e.dataset.block === "modal" || e.dataset.block === "sheet" || e.classList.contains("sd")).map((e) => at(e))
    )
  );
  const siblings = blocks3.flatMap(({ n, at: at5 }) => {
    const kids5 = blocks3.filter((b) => n.children.includes(b.n) && b.n.drawn !== "hidden" && !fixed3.has(b.at));
    return kids5.flatMap((a2, i) => kids5.slice(i + 1).filter((b) => over4(a2.n.rect, b.n.rect)).map((b) => ({ at: a2.at, detail: `it covers ${b.at.slice(at5.length + 1)}` })));
  });
  const items2 = (await page.evaluate(backdrops)).flatMap(
    ({ at: at5, kind, words: words5, buttons: buttons2, items: items3 }) => items3.flatMap((r, i) => {
      const hit = [...words5.some((w2) => over4(r, w2)) ? ["words"] : [], ...buttons2.some((b) => over4(r, b)) ? ["buttons"] : []];
      return r[2] && r[3] && hit.length ? [{ at: at5, detail: `backdrop item ${i} covers its ${kind}'s ${hit.join(" and ")}` }] : [];
    })
  );
  return [...siblings, ...items2];
};

// shot/probe/private-selector.ts
var private_selector_exports = {};
__export(private_selector_exports, {
  rule: () => rule15,
  sheet: () => sheet5
});
init_hooks();
var OWN3 = /* @__PURE__ */ new Set([...Object.entries(hooks).flatMap(([k, h5]) => [`b-${k}`, ...h5.parts.map((p) => `b-${k}__${p}`)]), ...finishes.map((f) => `as-${f}`)]);
var rule15 = "css/private-selector";
var sheet5 = (text8) => selectors(text8).flatMap(({ line: line7, selector }) => Array.from(selector.matchAll(/\.((?:b|as)-[\w-]+)/g), (m) => m[1]).filter((c) => !OWN3.has(c)).map((c) => ({ line: line7, detail: `.${c} in ${selector}` })));

// shot/probe/raw-colour.ts
var raw_colour_exports = {};
__export(raw_colour_exports, {
  rule: () => rule16,
  sheet: () => sheet6
});
var NAMED2 = new Set(
  "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen accentcolor accentcolortext activetext buttonborder buttonface buttontext canvas canvastext field fieldtext graytext highlight highlighttext linktext mark marktext selecteditem selecteditemtext visitedtext".split(" ")
);
var PAINTS = /(^|-)colou?r$|^(fill|stroke|background|outline|box-shadow|text-shadow|text-decoration|column-rule|-webkit-text-stroke|border(-(top|right|bottom|left|block|inline)(-(start|end))?)?)$/;
var RAW = /#[\da-f]+\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\(|[a-z-]+/gi;
var rule16 = "css/raw-colour";
var sheet6 = (text8) => declarations(text8).filter(({ prop }) => !prop.startsWith("--") && PAINTS.test(prop)).flatMap(
  ({ line: line7, prop, value: value3 }) => Array.from(value3.replace(/url\([^)]*\)|var\(\s*--[\w-]+/gi, "").matchAll(RAW), (m) => m[0]).filter((t) => !/^[a-z-]+$/i.test(t) || NAMED2.has(t.toLowerCase())).map((t) => ({ line: line7, detail: `${prop}: ${t}` }))
);

// shot/probe/sibling-alignment.ts
var sibling_alignment_exports = {};
__export(sibling_alignment_exports, {
  rule: () => rule17,
  shot: () => shot11
});
var TOL2 = 2;
var SKIP = ".tabh, .sd, .dev.phone, .scr-foot, .scr-find, .scr-corner, .scr-pill-at, .scr-call-at, .tsts, dialog.md, [popover], [data-full-bleed], .full-bleed";
var COLLECT3 = (skip) => {
  const isHorizontal = (parent2) => {
    const ps = getComputedStyle(parent2);
    if (ps.display.includes("flex") && ps.flexDirection.startsWith("row")) return true;
    return ps.display.includes("grid") && ps.gridTemplateColumns.trim().split(/\s+/).length > 1;
  };
  const groups3 = /* @__PURE__ */ new Map();
  for (const el4 of document.querySelectorAll('#root [data-block="section"], #root [data-block="card"]')) {
    if (!el4.checkVisibility() || el4.matches(skip)) continue;
    const s = getComputedStyle(el4);
    if (/^(fixed|sticky|absolute)$/.test(s.position)) continue;
    const p = el4.parentElement;
    if (!p || isHorizontal(p) || p.closest(".rail, .shut")) continue;
    if (!groups3.has(p)) {
      const pr = p.getBoundingClientRect();
      const ps = getComputedStyle(p);
      groups3.set(p, {
        pl: pr.left + (parseFloat(ps.paddingLeft) || 0),
        pr: pr.right - (parseFloat(ps.paddingRight) || 0),
        items: []
      });
    }
    const r = el4.getBoundingClientRect();
    groups3.get(p).items.push({ at: at(el4), left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height });
  }
  return Array.from(groups3.values());
};
var med = (xs) => [...xs].sort((x, y) => x - y)[Math.floor(xs.length / 2)];
var refBounds = (stacked, pl, pr) => {
  if (stacked.length > 2) return [med(stacked.map((x) => x.left)), med(stacked.map((x) => x.right))];
  const fits2 = (r) => Math.abs(r.left - pl) <= TOL2 && Math.abs(r.right - pr) <= TOL2;
  const ref3 = fits2(stacked[1]) && !fits2(stacked[0]) ? stacked[1] : stacked[0];
  return [ref3.left, ref3.right];
};
var checkGroup = ({ pl, pr, items: items2 }) => {
  const sized4 = items2.filter((r) => r.width > 1 && r.height > 1);
  if (sized4.length < 2) return [];
  const stacked = sized4.filter((a2) => sized4.every((b) => a2 === b || a2.bottom <= b.top + TOL2 || b.bottom <= a2.top + TOL2));
  if (stacked.length < 2) return [];
  const [refL, refR] = refBounds(stacked, pl, pr);
  return stacked.filter((r) => Math.abs(r.left - refL) > TOL2 || Math.abs(r.right - refR) > TOL2).map((r) => ({
    at: r.at,
    detail: `left/right ${Math.round(r.left)}..${Math.round(r.right)} px differs from sibling alignment ${Math.round(refL)}..${Math.round(refR)} px`
  }));
};
var rule17 = "render/sibling-alignment";
var shot11 = async ({ page }) => (await page.evaluate(COLLECT3, SKIP)).flatMap(checkGroup);

// shot/probe/sticky-budget.ts
var sticky_budget_exports = {};
__export(sticky_budget_exports, {
  rule: () => rule18,
  shot: () => shot12
});
var MAX_RATIO = 0.18;
var NARROW = 599;
var SELECTORS2 = {
  skip: "dialog, .md, .mfv, .scd, .tsts, [popover], :popover-open, :modal, .scr-side, th, td, .tbh, .tmc, .tml, .tmlead, .tmdet",
  bar: "header, nav, .tabh, .nav, .scr-corner, .scr-pill-at, .scr-call-at, [role=banner], [role=navigation], [data-block=nav]"
};
var COLLECT4 = ({ skip, bar: bar6 }) => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const root = document.getElementById("root");
  if (!root) return { vw, vh, bars: [] };
  const isPinned = (el4) => /^(sticky|fixed)$/.test(getComputedStyle(el4).position);
  const nestedPin = (el4) => {
    for (let p = el4.parentElement; p && p !== root; p = p.parentElement) if (isPinned(p)) return true;
    return false;
  };
  const bars2 = [];
  for (const el4 of root.querySelectorAll("*")) {
    if (!el4.checkVisibility() || el4.matches(skip) || el4.closest("dialog.md")) continue;
    const s = getComputedStyle(el4);
    if (!/^(sticky|fixed)$/.test(s.position)) continue;
    if (s.position === "sticky" && s.top === "auto") continue;
    if (nestedPin(el4)) continue;
    const r = el4.getBoundingClientRect();
    bars2.push({ at: at(el4), top: r.top, width: r.width, height: r.height, chrome: el4.matches(bar6) });
  }
  return { vw, vh, bars: bars2 };
};
var topBars = (bars2, vw, vh) => bars2.filter((b) => b.width > 1 && b.height > 1 && b.top >= -2 && b.top < vh * 0.3 && (b.chrome || b.width >= vw * 0.5));
var checkBars = (bars2, vw, vh) => {
  if (vw > NARROW || vh <= 0) return [];
  const limit = vh * MAX_RATIO;
  const active = topBars(bars2, vw, vh);
  const out2 = active.filter((b) => b.height > limit).map((b) => {
    const pct3 = Math.round(b.height / vh * 100);
    return {
      at: b.at,
      detail: `sticky/fixed top bar is ${Math.round(b.height)} px (${pct3}% of ${vh} px viewport, budget <= 18% / ${Math.floor(limit)} px)`
    };
  });
  if (out2.length) return out2;
  if (active.length <= 1) return [];
  const total3 = active.reduce((sum, b) => sum + b.height, 0);
  if (total3 <= limit) return [];
  const pct2 = Math.round(total3 / vh * 100);
  return [{
    at: active[active.length - 1].at,
    detail: `stacked sticky/fixed top bars total ${Math.round(total3)} px (${pct2}% of ${vh} px viewport, budget <= 18% / ${Math.floor(limit)} px)`
  }];
};
var rule18 = "render/sticky-budget";
var shot12 = async ({ page, width, height }) => {
  if (width && width > NARROW) return [];
  const { vw, vh, bars: bars2 } = await page.evaluate(COLLECT4, SELECTORS2);
  return checkBars(bars2, width || vw, height || vh);
};

// shot/probe/tap-target.ts
var tap_target_exports = {};
__export(tap_target_exports, {
  rule: () => rule19,
  shot: () => shot13
});
var SMALL2 = () => Array.from(document.querySelectorAll("#root :is(button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=switch], [role=checkbox], [role=tab])")).filter((e) => !e.closest("[hidden], [aria-hidden=true], .b-sr") && !e.matches(".tbck") && !(e.matches("a") && e.closest("p, li, td"))).map((e) => [e, (e.closest("label") ?? e).getBoundingClientRect()]).filter(([e, r]) => r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 44 && !e.matches(".tmb > .tmbb, .tmgs, .tmge"))).map(([e, r]) => ({ at: at(e), detail: `the ${e.tagName.toLowerCase()} is ${Math.round(r.width)} by ${Math.round(r.height)} px` }));
var rule19 = "render/tap-target";
var shot13 = ({ page }) => (page.viewportSize()?.width ?? 0) < 600 ? page.evaluate(SMALL2) : [];

// shot/probe/tree.ts
var tree_exports = {};
__export(tree_exports, {
  rule: () => rule20,
  shot: () => shot14
});
var who = (n) => `${n.kind}${n.id ? `#${n.id}` : ""} ${n.drawn}`;
function diff3(got, want, at5, out2) {
  if (got?.kind === want.kind && (got.drawn === "hidden" ? want.drawn === "native" : want.kind === "island" && got.drawn !== want.drawn)) return;
  if (!got || want.kind !== got.kind || (want.id ?? null) !== (got.id ?? null) || want.drawn !== got.drawn) return out2.push({ at: at5, detail: `drew ${got ? who(got) : "nothing"}, expected ${who(want)}` });
  if (want.role !== got.role || want.name !== got.name) out2.push({ at: at5, detail: `drew ${got.role} "${got.name}", expected ${want.role} "${want.name}"` });
  if (want.children.length !== got.children.length) out2.push({ at: at5, detail: `${got.children.length} children, expected ${want.children.length}` });
  want.children.forEach((c, i) => diff3(got.children[i], c, `${at5}/${step6(c, want.children)}`, out2));
}
var rule20 = "render/tree";
var shot14 = ({ tree: tree2, want }) => {
  const out2 = [];
  if (!want) return out2;
  if (tree2) diff3(tree2, want, step6(want, [want]), out2);
  else out2.push({ at: "", detail: "drew nothing" });
  return out2;
};

// shot/probe/truncated.ts
var truncated_exports = {};
__export(truncated_exports, {
  rule: () => rule21,
  shot: () => shot15
});
var CUT2 = () => Array.from(document.querySelectorAll("#root *")).filter((e) => Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim()) && e.checkVisibility() && e.getBoundingClientRect().width > 1).filter((e) => {
  const s = getComputedStyle(e);
  return s.textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1 || s.webkitLineClamp !== "none" && e.scrollHeight > e.clientHeight + 1;
}).map((e) => ({ at: at(e), detail: `"${e.textContent.trim().slice(0, 40)}" ends in an ellipsis` }));
var rule21 = "render/truncated";
var shot15 = ({ page }) => page.evaluate(CUT2);

// shot/probes.ts
var PROBES = [anti_slop_exports, clipped_text_exports, code_overflow_exports, console_exports, contrast_exports, dropped_exports, fixed_escape_exports, fixed_width_exports, motion_exports, no_name_exports, no_size_exports, overflow_exports, overlap_exports, private_selector_exports, raw_colour_exports, sibling_alignment_exports, sticky_budget_exports, tap_target_exports, tree_exports, truncated_exports];

// shot/shot.ts
var BASE = "http://blocks.test/";
var BUDGET_MS = 16.7;
var dist = (f) => readFileSync2(new URL(`../dist/${f}`, import.meta.url));
var ECHO = `customElements.define("x-echo", class extends HTMLElement {
  set props(p) { this.textContent = JSON.stringify(p); this.dispatchEvent(new CustomEvent("blocks-event", { bubbles: true, detail: { name: "echo", values: p } })); }
});`;
var CHECKED = ["render/tree", "render/no-size", "render/overflow", "render/overlap", "render/no-name"];
var bundled;
var reactJs = () => bundled ??= createRequire(import.meta.url)("esbuild").buildSync({ entryPoints: [new URL("./react.ts", import.meta.url).pathname], bundle: true, format: "iife", globalName: "R", write: false, define: { "process.env.NODE_ENV": '"production"' } }).outputFiles[0].text;
var PAGE = (css2, scripts, adapter) => `<!doctype html><meta charset=utf-8><link rel=stylesheet href=blocks.css><link rel=stylesheet href=look.css>${served("css", css2).map((h5) => `<link rel=stylesheet href="${h5}">`).join("")}<body><div id=root></div><script type=module>import * as B from "./blocks.js"; window.B = B;</script><script>${ECHO}var at = ${at4};</script>${served("js", scripts).map((h5) => `<script src="${h5}"></script>`).join("")}${adapter === "react" ? "<script src=react.js></script>" : ""}`;
var sheets2 = (file2) => PROBES.filter((p) => p.sheet).flatMap((p) => p.sheet(readFileSync2(file2, "utf8")).map((s) => ({ rule: p.rule, at: "", file: file2, ...s })));
function boot(screen3) {
  const B = window.B, T = window.__pwClock?.builtins ?? window;
  const root = document.getElementById("root");
  const h5 = { model: screen3, sent: [], dropped: [], files: [] };
  const file2 = (_, a2) => (h5.files.push(a2.name), h5.handler === "fails" ? Promise.reject(new Error("refused")) : h5.handler === "waits" ? new Promise(() => {
  }) : Promise.resolve({ id: `file-${h5.files.length}`, name: a2.name }));
  const ctx = {
    file: file2,
    screen: String(screen3.id ?? ""),
    locale: screen3.locale,
    act: async (a2) => (h5.sent.push({ screen: ctx.screen, action: a2.action, block: a2.block ?? null, values: a2.values ?? null }), h5.hold ? new Promise((done2) => h5.wait = done2) : true),
    tap: (t) => typeof t?.action === "string" && ctx.act({ action: t.action, values: t.values }),
    open: /* @__PURE__ */ new Set(),
    theme: B.plain,
    store: { get: () => null, put: () => {
    } },
    drop: (what) => h5.dropped.push(what),
    apps: window.blocksApps,
    held: /* @__PURE__ */ new Map()
  };
  const R2 = window.R, out2 = { sent: (a2) => (h5.sent.push(a2), h5.hold ? new Promise((done2) => h5.wait = done2) : true), dropped: (w2) => h5.dropped.push(w2), file: file2 };
  const sync2 = R2 ? () => {
  } : B.behave(root, () => h5.model);
  h5.paint = R2 ? () => h5.react ? h5.react.set(h5.model) : h5.react = R2.boot(root, h5.model, out2) : () => (root.replaceChildren(...[B.render(h5.model, ctx)].filter(Boolean)), sync2());
  h5.ops = (ops) => (h5.model = ops?.length && B.apply(h5.model, ops) || h5.model, h5.paint());
  h5.patch = [];
  const p = B.patcher({ root, draw: (b) => B.render(b, ctx), grow: B.grow, sync: { plot: B.plotSync, terminal: B.terminalSync }, model: () => (h5.t = T.performance.now(), h5.model), saved: () => (sync2(), h5.patch.push(T.performance.now() - h5.t)) });
  h5.frame = (f) => {
    const next = f.screen ?? (f.ops?.length && B.apply(h5.model, f.ops));
    if (next) h5.model = next;
    if (f.screen || R2) h5.paint();
    else if (next) p.queue(f.ops);
  };
  h5.meter = () => {
    const out3 = [];
    let on = true, busy3 = 0;
    const tick5 = () => {
      if (!on) return;
      const t02 = T.performance.now();
      T.requestAnimationFrame(tick5);
      const ch = new MessageChannel();
      ch.port1.onmessage = () => (out3.push(T.performance.now() - t02 + busy3), busy3 = 0);
      ch.port2.postMessage(0);
    };
    T.requestAnimationFrame(tick5);
    return { add: (ms) => busy3 += ms, stop: () => (on = false, out3.slice()) };
  };
  const settle3 = (m, done2) => T.requestAnimationFrame(() => T.requestAnimationFrame(() => done2(m.stop())));
  h5.burst = (frames2) => new Promise((done2) => {
    const m = h5.meter(), took = [];
    const id = T.setInterval(() => {
      const t02 = T.performance.now();
      h5.frame(frames2[took.length]);
      took.push(T.performance.now() - t02);
      m.add(took.at(-1));
      if (took.length === frames2.length) T.clearInterval(id), settle3(m, (f) => done2({ took, frames: f }));
    }, 1e3 / 60);
  });
  h5.scroll = (id) => new Promise((done2) => {
    const el4 = root.querySelector(`[data-block][data-id="${CSS.escape(id)}"]`);
    const m = h5.meter();
    el4?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    let last, still5 = 0, n = 0;
    const watch = () => {
      const y = el4?.getBoundingClientRect().top;
      still5 = y === last ? still5 + 1 : 0;
      last = y;
      if (still5 < 5 && ++n < 600) T.requestAnimationFrame(watch);
      else settle3(m, done2);
    };
    T.requestAnimationFrame(watch);
  });
  h5.dump = () => B.dump(root)[0] ?? null;
  h5.ids = () => ({
    blocks: Array.from(root.querySelectorAll("[data-block][data-id]"), (e) => e.dataset.id),
    actions: Array.from(root.querySelectorAll("[data-action]"), (e) => e.dataset.action)
  });
  root.addEventListener("redraw", h5.paint);
  window.h = h5;
  const t0 = T.performance.now();
  h5.paint();
  return new Promise((done2) => T.requestAnimationFrame(() => T.requestAnimationFrame(() => done2(T.performance.now() - t0))));
}
var patched = (patch) => {
  const sorted2 = [...patch].sort((a2, b) => a2 - b);
  return { longest_patch_ms: sorted2.at(-1), p99_patch_ms: sorted2[Math.ceil(sorted2.length * 0.99) - 1] };
};
async function shot16({ screen: screen3, steps: steps4 = [], name = "shot", size = "390x844", css: css2 = [], scripts = [], media: media4 = [], kinds: kinds4 = [], expect: expect2, ids: ids2, check: check2 = false, probes = false, scheme = "light", look = false, adapter = "html", browser, theme, banner, clock: clock4 = { now: NOW }, root }) {
  const [width, height] = size.split("x").map(Number);
  const own4 = browser ?? await webkit.launch();
  const page = await own4.newPage({ viewport: { width, height }, colorScheme: scheme });
  try {
    await page.route("**/*", (r) => {
      const p = r.request().url().slice(BASE.length);
      if (!r.request().url().startsWith(BASE)) return r.abort();
      if (p === "") return r.fulfill({ body: PAGE(css2, scripts, adapter), contentType: "text/html" });
      if (p === "react.js") return r.fulfill({ body: reactJs(), contentType: "text/javascript" });
      if (p === "look.css") return r.fulfill({ body: worn(theme, banner), contentType: "text/css" });
      if (p === "blocks.js" || p === "import.js" || p === "scan.js" || p === "blocks.css") return r.fulfill({ body: dist(p), contentType: p.endsWith(".css") ? "text/css" : "text/javascript" });
      const f = p.startsWith("css/") ? beside3(css2, p.slice(4)) : p.startsWith("js/") ? beside3(scripts, p.slice(3)) : media4.length && p.startsWith("media/") ? mediaFile(media4, p.slice(6)) : root && inside(root, p);
      return f ? r.fulfill({ path: f }) : r.fulfill({ status: 404 });
    });
    const logged = [];
    if (probes || check2) page.on("pageerror", (e) => logged.push(e.message)).on("console", (m) => m.type() === "error" && !m.text().startsWith("Failed to load resource") && logged.push(m.text()));
    const painted2 = await fix(page, clock4, steps4);
    await page.goto(BASE);
    await page.waitForFunction(() => window.B);
    const report = { shots: [], sent: [], dropped: [], timings: { first_paint_ms: await page.evaluate(boot, screen3).finally(painted2), steps_ms: [] } };
    const pngs = {}, trees = {}, seen3 = [], faults = [], frames2 = [], parts2 = {};
    const script = steps4.some((s) => s.shot) ? steps4 : [...steps4, { shot: { name } }];
    for (let i = 0; i < script.length; i++) {
      const s = script[i];
      if (s.frame) {
        let j = i;
        while (script[j + 1]?.frame) j++;
        const run5 = await page.evaluate((fs) => window.h.burst(fs), script.slice(i, j + 1).map((x) => x.frame));
        report.timings.steps_ms.push(...run5.took);
        frames2.push(...run5.frames);
        i = j;
        continue;
      }
      const t0 = performance.now();
      const on = (id) => page.locator(`[data-block][data-id="${id}"], [data-act="${id}"]`).first();
      const hit = async (id, what) => {
        const t = on(id).locator(`xpath=descendant-or-self::*[${what}]`).first();
        return await t.count() ? t : on(id);
      };
      const live3 = async (t) => await t.isVisible() && await t.isEnabled();
      const tap = s.tap?.menu ? void await menuTap(page, s.tap, report.dropped) : s.tap && (await on(s.tap.id).locator("[data-submit], details:not([open]) > summary.pfold").count() ? on(s.tap.id).locator("[data-submit], details:not([open]) > summary.pfold").first() : await hit(s.tap.id, "self::button or self::a or self::summary or @role='button'"));
      const type = s.type && await hit(s.type.id, "self::input or self::textarea");
      if (tap) await (await live3(tap) ? tap.click() : report.dropped.push(`tap ${s.tap.id}`));
      if (type) await (await live3(type) && await type.isEditable().catch(() => false) ? (await type.fill(s.type.text), s.type.enter && await type.press("Enter")) : report.dropped.push(`type ${s.type.id}`));
      if (s.scroll) frames2.push(...await page.evaluate((id) => window.h.scroll(id), s.scroll.id));
      if (s.hover) await (s.hover.track ? page.locator(`[data-block][data-id="${s.hover.id}"] [data-track="${s.hover.track}"]`).first() : on(s.hover.id)).hover();
      if (s.answer) await page.evaluate((ops) => (window.h.ops(ops), window.h.wait?.(true)), s.answer.ops ?? []);
      await (s.key || s.paste ? keys4(page, s, report.dropped) : s.gesture || s.refuse || s.release ? gesture(page, s) : s.file ? pick2(page, s.file, report.dropped) : s.sign ? sign2(page, s.sign, report) : s.slide ? slide3(page, s.slide, report.dropped) : s.clock ? page.clock.runFor(s.clock.ms) : null);
      if (s.shot) {
        const n = s.shot.name;
        await still4(page);
        [pngs[n], trees[n], parts2[n]] = [await page.screenshot(), await page.evaluate(() => window.h.dump()), await wore(page, report, look)];
        report.shots.push(n);
        const f = await page.evaluate(() => document.activeElement instanceof HTMLInputElement ? `${document.activeElement.name}@${document.activeElement.selectionStart}` : "");
        if (f) (report.focus ??= {})[n] = f;
        const expanded = probes && !expect2 ? await page.$$eval('.card[data-id] > .fold[aria-expanded="true"]', (rows5) => rows5.map((row8) => row8.parentElement.dataset.id)) : [];
        const want = expect2 ?? (probes ? tree(await page.evaluate(() => window.h.model), [...adapter === "react" ? native2 : native, ...kinds4], void 0, new Set(expanded)) : void 0);
        const cx = { page, width, height, logged, tree: trees[n], want, blocks: trees[n] ? blocks(trees[n]) : [] };
        for (const p of PROBES.filter((p2) => p2.shot && (probes || check2 && CHECKED.includes(p2.rule)))) seen3.push(...(await p.shot(cx)).map((s2) => ({ rule: p.rule, shot: n, ...s2 })));
        if (check2 && look) faults.push(...measure(pngs[n], trees[n], defaultPair[scheme].tokens, await declared(page)).map((f2) => `${n}: ${f2}`));
        const drew = ids2 && await page.evaluate(() => window.h.ids());
        if (check2 && ids2 && JSON.stringify(drew) !== JSON.stringify(ids2)) faults.push(`${n}: drew ids ${JSON.stringify(drew)}, expected ${JSON.stringify(ids2)}`);
      }
      report.timings.steps_ms.push(performance.now() - t0);
    }
    [report.sent, report.files] = await page.evaluate(() => [window.h.sent, window.h.files]);
    report.dropped.push(...await page.evaluate(() => window.h.dropped));
    if (frames2.length) Object.assign(report.timings, { longest_frame_ms: Math.max(...frames2), frames_over_budget: frames2.filter((f) => f > BUDGET_MS).length });
    const patch = await page.evaluate(() => window.h.patch);
    if (patch.length) Object.assign(report.timings, patched(patch));
    faults.unshift(...seen3.map((s) => `${s.shot}: ${s.rule} ${s.at}: ${s.detail}`), ...leaks(report.sent));
    return { report, pngs, trees, seen: seen3, faults, parts: parts2 };
  } finally {
    await page.close();
    if (!browser) await own4.close();
  }
}

// shot/cli.ts
var { values: a } = parseArgs({
  options: {
    plan: { type: "string" },
    screen: { type: "string" },
    size: { type: "string", default: "390x844" },
    css: { type: "string", multiple: true, default: [] },
    script: { type: "string" },
    expect: { type: "string" },
    ids: { type: "string" },
    check: { type: "boolean", default: false },
    scheme: { type: "string", default: "light" },
    measure: { type: "boolean", default: false },
    adapter: { type: "string", default: "html" },
    out: { type: "string" }
  }
});
if (!a.plan && (!a.screen || !a.out)) {
  process.stderr.write(
    "usage: blocks-shot --plan <plan.json> | --screen <file> [--size 390x844] [--css <file>]\u2026 [--script <steps.json>] [--expect <tree.json>] [--ids <ids.json>] [--check] [--scheme light|dark] [--measure] [--adapter html|react] --out <dir>\n"
  );
  process.exit(2);
}
var json = (f) => JSON.parse(readFileSync3(f, "utf8"));
var save2 = (dir, run5) => {
  mkdirSync(dir, { recursive: true });
  for (const n of run5.report.shots) {
    writeFileSync(join(dir, `${n}.png`), run5.pngs[n]);
    writeFileSync(join(dir, `${n}.tree.json`), JSON.stringify(run5.trees[n], null, 2) + "\n");
  }
  writeFileSync(join(dir, "report.json"), JSON.stringify(run5.report, null, 2) + "\n");
};
if (a.plan) {
  try {
    const plan3 = json(a.plan), seen3 = [];
    const browser = await webkit2.launch();
    try {
      for (const r of plan3.runs) {
        const run5 = await shot16({ ...r, theme: plan3.theme, banner: plan3.banner, screen: json(r.screen), root: dirname2(r.screen), name: basename(r.screen, ".json"), browser });
        save2(join(plan3.out, r.name), run5);
        seen3.push(...run5.seen.map((s) => ({ ...s, run: r.name })));
      }
    } finally {
      await browser.close();
    }
    mkdirSync(plan3.out, { recursive: true });
    for (const f of new Set(plan3.runs.filter((r) => r.probes).flatMap((r) => r.css))) seen3.push(...sheets2(f));
    writeFileSync(join(plan3.out, "seen.json"), JSON.stringify(seen3, null, 2) + "\n");
  } catch (e) {
    process.stderr.write(`blocks-shot --plan: ${e.stack ?? e}
`);
    process.exit(2);
  }
  process.exit(0);
}
var run4 = await shot16({
  screen: json(a.screen),
  root: dirname2(a.screen),
  steps: a.script ? json(a.script) : [],
  name: basename(a.screen, ".json"),
  size: a.size,
  css: a.css,
  expect: a.expect ? json(a.expect) : void 0,
  ids: a.ids ? json(a.ids) : void 0,
  check: a.check,
  scheme: a.scheme,
  look: a.measure,
  adapter: a.adapter
});
save2(a.out, run4);
for (const f of a.check ? [...run4.faults, ...a.css.flatMap((f2) => sheets2(f2).map((s) => `${s.file}:${s.line}: ${s.rule}: ${s.detail}`))] : run4.faults) process.stderr.write(`${f}
`);
process.exit(run4.faults.length || a.check && a.css.some((f) => sheets2(f).length) ? 1 : 0);
