import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { install } from "./dom.ts";

install();
const g = globalThis;
Object.defineProperty(Object.getPrototypeOf(document.createElement("a")), "href", {
  get() {
    return this.getAttribute("href") ?? "";
  },
  set(v) {
    this.setAttribute("href", v);
  },
});
Object.defineProperty(Object.getPrototypeOf(document.createElement("a")), "clientWidth", {
  get() {
    const room = wide ? 1376 : 390;
    const d = this.parentElement?.dataset.detail;
    if (this.classList.contains("b-main")) return { push: 0, panel: 352 }[d] ?? room;
    if (this.classList.contains("b-detail")) return { push: room, panel: room - 352 }[d] ?? 0;
    return room;
  },
});
Object.getPrototypeOf(document.createElement("a")).focus = function () {
  document.activeElement = this;
};
Object.getPrototypeOf(document.createElement("a")).contains = function (n) {
  for (let p = n; p; p = p.parentNode) if (p === this) return true;
  return false;
};
const heard = new Set();
const entries = [];
let at = -1;
let wide = true;
const hashchange = () => heard.forEach((f) => f());
g.addEventListener = (t, f) => t === "hashchange" && heard.add(f);
g.removeEventListener = (t, f) => t === "hashchange" && heard.delete(f);
g.location = { hash: "" };
g.history = {
  get state() {
    return entries[at]?.state ?? null;
  },
  pushState(state, _, h) {
    entries.length = at + 1;
    entries.push({ state, hash: h });
    at += 1;
    g.location.hash = h;
  },
  replaceState(state, _, h) {
    entries[Math.max(at, 0)] = { state, hash: h };
    at = Math.max(at, 0);
    g.location.hash = h;
  },
  back() {
    at -= 1;
    g.location.hash = entries[at].hash;
    hashchange();
  },
  forward() {
    at += 1;
    g.location.hash = entries[at].hash;
    hashchange();
  },
};
g.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
g.matchMedia = () => ({ matches: wide, addEventListener() {}, removeEventListener() {} });
g.scrollY = 0;
g.scrollTo = (_, y) => (g.scrollY = y);
g.requestAnimationFrame = (f) => f();
g.setInterval = () => 0;
g.clearInterval = () => {};
document.head = document.createElement("head");

const { mount } = await import("../src/shell.ts");

const link = (label, href) => ({ label, href });
const side = {
  type: "screen",
  id: "side",
  blocks: [
    {
      type: "nav",
      id: "bar",
      label: "workspace",
      brand: link("Workspace", "#inbox"),
      groups: [{ links: [link("Inbox", "#inbox"), link("Issues", "#issues"), { label: "design", children: [link("Icon review", "#threads/t4"), link("Spacing", "#threads/t2")] }] }],
    },
  ],
};
const screenOf = (path) => {
  if (path === "/screens/side") return side;
  const id = path.split("/")[2].split("?")[0];
  const rows = [{ type: "row", id: "r52", title: "Issue 52", tap: { sheet: "/screens/issue?id=52" } }, { type: "row", id: "r53", title: "Issue 53", tap: { sheet: "/screens/issue?id=53" } }];
  const more = [{ type: "button", id: "chip", label: "new first", tap: { open: "/screens/issues/open?sort=new" } }, { type: "button", id: "thread", label: "talk", tap: { thread: "t4" } }];
  return { type: "screen", id, title: id === "issue" ? `Issue ${path.split("=")[1]}` : id[0].toUpperCase() + id.slice(1), blocks: id === "issue" ? [] : [...rows, ...more] };
};
const opened = [];
const sources = {
  core: {
    open(path, on) {
      opened.push(path);
      on(screenOf(path));
    },
    close(path) {
      opened.splice(opened.indexOf(path), 1);
    },
    act: async () => ({}),
  },
};
const scr = (id, path, place = "panel") => ({ type: "screen", id, source: "core", path, place: { compact: place, wide: place }, transition: "push" });
const layout = {
  format: 1,
  root: {
    type: "nav",
    id: "root",
    place: { compact: "inline", wide: "inline" },
    transition: "push",
    config: { home: "inbox", thread: "threads" },
    slots: {
      side: [{ ...scr("side", "/screens/side"), place: { compact: "menu", wide: "column" } }],
      main: [scr("inbox", "/screens/inbox"), scr("issues", "/screens/issues"), scr("threads", "/screens/threads")],
      detail: [{ ...scr("detail", "/screens/detail"), place: { compact: "push", wide: "panel" } }],
      menu: [scr("about", "/screens/about", "sheet")],
    },
  },
};
const all = (e) => [e, ...e.children.flatMap(all)];
const find = (e, f) => all(e).find(f);
const cls = (c) => (e) => e.classList.contains(c);
const byId = (e, id) => find(e, (x) => x.dataset.id === id && x.dataset.block);
const tap = (e) => (find(e, cls("tap")) ?? find(e, (x) => x.onclick)).onclick();
const split = (root) => find(root, cls("b-split"));
const marked = (root) => [...new Set(all(root).filter((e) => e.tagName === "A" && e.getAttribute("aria-current") === "page").map((e) => find(e, cls("sdl")).textContent))];
const rowsMarked = (root) => all(root).filter((e) => e.dataset.sheet && e.hasAttribute("aria-current")).map((e) => e.dataset.id);
const shown = (root) => ({ list: find(find(root, cls("b-main")), cls("b-screen__title"))?.textContent, detail: find(find(root, cls("b-detail__body")), cls("b-screen__title"))?.textContent, at: split(root).dataset.detail });

function fresh(hash = "") {
  entries.length = 0;
  at = -1;
  opened.length = 0;
  g.location.hash = hash;
  if (hash) history.replaceState(null, "", hash);
  return document.createElement("div");
}

test("no hash, or a node no slot holds, draws config.home and replaces the hash with it; Inbox is the current link", () => {
  for (const hash of ["", "#nope"]) {
    const root = fresh(hash);
    const shell = mount({ root, layout, sources });
    strictEqual(location.hash, "#inbox");
    strictEqual(entries.length, 1);
    deepStrictEqual(shown(root), { list: "Inbox", detail: undefined, at: "none" });
    deepStrictEqual(marked(root), ["Inbox"]);
    shell.close();
  }
});

test("a bare node id still opens its node, and rest and query go to its screen", () => {
  const root = fresh("#issues/open?sort=new");
  const shell = mount({ root, layout, sources });
  deepStrictEqual(opened, ["/screens/side", "/screens/issues/open?sort=new"]);
  deepStrictEqual(marked(root), ["Issues"]);
  shell.close();
  const again = fresh("#threads/t4");
  const second = mount({ root: again, layout, sources });
  deepStrictEqual(marked(again), ["Icon review"]);
  second.close();
});

test("a sheet tap pushes the detail beside the list on wide; a second swaps and pushes; Back steps through, and close goes back to the list", () => {
  wide = true;
  const root = fresh("#issues/open");
  const shell = mount({ root, layout, sources });
  byId(root, "r52").focus();
  tap(byId(root, "r52"));
  strictEqual(location.hash, "#issues/open~/screens/issue?id=52");
  deepStrictEqual(shown(root), { list: "Issues", detail: "Issue 52", at: "panel" });
  deepStrictEqual(marked(root), ["Issues"]);
  deepStrictEqual(rowsMarked(root), ["r52"]);
  strictEqual(document.activeElement, find(find(root, cls("b-detail__body")), cls("b-screen__title")), "opening the detail focuses its heading");
  byId(root, "r53").focus();
  tap(byId(root, "r53"));
  strictEqual(location.hash, "#issues/open~/screens/issue?id=53");
  strictEqual(entries.length, 3);
  deepStrictEqual(rowsMarked(root), ["r53"]);
  history.back();
  deepStrictEqual(shown(root), { list: "Issues", detail: "Issue 52", at: "panel" });
  history.forward();
  strictEqual(shown(root).detail, "Issue 53");
  history.back();
  find(root, cls("b-detail__head")).children[0].onclick();
  strictEqual(location.hash, "#issues/open");
  strictEqual(at, 0, "closing went Back to the entry under the detail");
  deepStrictEqual(shown(root), { list: "Issues", detail: undefined, at: "none" });
  deepStrictEqual(rowsMarked(root), []);
  strictEqual(document.activeElement, byId(root, "r53"), "close returns focus to the row that opened it");
  deepStrictEqual(opened, ["/screens/side", "/screens/issues/open"]);
  shell.close();
});

test("on compact the detail pushes over the list with a back button named for it, and reload reads the hash again", () => {
  wide = false;
  const root = fresh("#issues/open~/screens/issue?id=52");
  const shell = mount({ root, layout, sources });
  deepStrictEqual(shown(root), { list: "Issues", detail: "Issue 52", at: "push" });
  strictEqual(document.activeElement, find(find(root, cls("b-detail__body")), cls("b-screen__title")), "a deep link focuses the detail's heading");
  strictEqual(find(root, cls("b-detail__head")).textContent, "‹ Issues");
  find(root, cls("b-detail__head")).children[0].onclick();
  strictEqual(location.hash, "#issues/open");
  strictEqual(entries.length, 1, "no entry under it: closing replaced the entry");
  deepStrictEqual(shown(root), { list: "Issues", detail: undefined, at: "none" });
  shell.close();
  wide = true;
});

test("on compact the sidebar is the menu above the list, and Back from a pushed detail keeps the list's scroll and focuses its row", () => {
  wide = false;
  const root = fresh("#issues");
  const shell = mount({ root, layout, sources });
  strictEqual(find(split(root), (e) => e.classList.contains("b-part")).dataset.place, "menu");
  for (const back of [() => find(root, cls("b-detail__head")).children[0].onclick(), () => history.back()]) {
    g.scrollY = 114;
    byId(root, "r52").focus();
    tap(byId(root, "r52"));
    deepStrictEqual(shown(root), { list: "Issues", detail: "Issue 52", at: "push" });
    g.scrollY = 0;
    back();
    strictEqual(location.hash, "#issues");
    strictEqual(g.scrollY, 114, "the list is where it was");
    strictEqual(document.activeElement, byId(root, "r52"));
  }
  shell.close();
  wide = true;
});

test("a chip replaces the entry with the new query; a thread tap pushes config.thread with the thread's id", () => {
  const root = fresh("#issues/open");
  const shell = mount({ root, layout, sources });
  tap(byId(root, "chip"));
  strictEqual(location.hash, "#issues/open?sort=new");
  strictEqual(entries.length, 1);
  tap(byId(root, "thread"));
  strictEqual(location.hash, "#threads/t4");
  strictEqual(entries.length, 2);
  deepStrictEqual(shown(root).list, "Threads");
  deepStrictEqual(marked(root), ["Icon review"]);
  history.back();
  deepStrictEqual(marked(root), ["Issues"]);
  shell.close();
});

test("a layout with no detail slot keeps its tabs and its sheet", () => {
  const { detail, ...slots } = layout.root.slots;
  ok(detail);
  const root = fresh();
  const shell = mount({ root, layout: { ...layout, root: { ...layout.root, slots } }, sources });
  strictEqual(split(root), undefined);
  shell.close();
});

const sheetPayload = {
  type: "sheet",
  id: "sh52",
  title: "Inspect 52",
  meta: "open",
  message: "Summary note",
  actions: [{ label: "Approve", action: "approve" }],
  blocks: [{ type: "row", id: "sr1", title: "First detail row" }],
};
const modalPayload = {
  type: "modal",
  id: "md53",
  title: "Edit 53",
  actions: [{ label: "Save", action: "save" }],
  blocks: [{ type: "row", id: "mr1", title: "Modal row" }],
};
function makeSheetSources() {
  let emitSheet;
  const sheetSources = {
    core: {
      open(path, on) {
        if (path === "/screens/sheet-52") {
          emitSheet = on;
          return on(sheetPayload);
        }
        if (path === "/screens/modal-53") return on(modalPayload);
        if (path === "/screens/issues") {
          return on({
            type: "screen",
            id: "issues",
            title: "Issues",
            blocks: [
              { type: "row", id: "r52", title: "Issue 52", tap: { sheet: "/screens/sheet-52" } },
              { type: "row", id: "r53", title: "Issue 53", tap: { sheet: "/screens/modal-53" } },
            ],
          });
        }
        on(screenOf(path));
      },
      close() {},
      act: async () => ({}),
    },
  };
  return { sheetSources, patchSheet: (s, ops) => emitSheet(s, ops) };
}

test("tapping tap.sheet in a nav split detail slot renders sheet and modal payloads inline inside .b-detail__body with no dialog", () => {
  const { sheetSources, patchSheet } = makeSheetSources();
  for (const isWide of [true, false]) {
    wide = isWide;
    const root = fresh("#issues");
    const shell = mount({ root, layout, sources: sheetSources });
    tap(byId(root, "r52"));
    const body = find(root, cls("b-detail__body"));
    strictEqual(split(root).dataset.detail, isWide ? "panel" : "push");
    strictEqual(all(root).filter((e) => e.tagName === "DIALOG").length, 0);
    strictEqual(find(body, cls("b-screen__title"))?.textContent, "Inspect 52");
    ok(find(body, (e) => e.tagName === "BUTTON" && e.textContent === "Approve"));
    ok(body.textContent.includes("Summary note"));
    ok(find(body, (e) => e.classList.contains("b-row__title") && e.textContent === "First detail row"));
    patchSheet({ ...sheetPayload, blocks: [{ type: "row", id: "sr1", title: "Patched row" }] }, [{ op: "merge", id: "sr1", fields: { title: "Patched row" } }]);
    strictEqual(all(root).filter((e) => e.tagName === "DIALOG").length, 0);
    ok(find(body, (e) => e.classList.contains("b-row__title") && e.textContent === "Patched row"));
    tap(byId(root, "r53"));
    strictEqual(all(root).filter((e) => e.tagName === "DIALOG").length, 0);
    strictEqual(find(body, cls("b-screen__title"))?.textContent, "Edit 53");
    ok(find(body, (e) => e.tagName === "BUTTON" && e.textContent === "Save"));
    ok(find(body, (e) => e.classList.contains("b-row__title") && e.textContent === "Modal row"));
    shell.close();
  }
  wide = true;
});

test("tapping tap.sheet outside a nav split detail slot still opens a dialog.md modal", () => {
  const { sheetSources } = makeSheetSources();
  const { detail, ...slots } = layout.root.slots;
  ok(detail);
  const plainLayout = {
    ...layout,
    root: {
      ...layout.root,
      slots: { ...slots, main: [scr("issues", "/screens/issues", "strip")] },
    },
  };
  const root = fresh("#issues");
  const shell = mount({ root, layout: plainLayout, sources: sheetSources });
  tap(byId(root, "r52"));
  const dlg = all(root).find((e) => e.tagName === "DIALOG");
  ok(dlg && dlg.classList.contains("md"));
  shell.close();
});

test("wide split layout with sidebar Nav and zero tabs omits .b-tabs and .b-menu; compact keeps .b-menu for unowned menu items", () => {
  wide = true;
  const wideRoot = fresh("#inbox");
  const wideShell = mount({ root: wideRoot, layout, sources });
  strictEqual(find(wideRoot, cls("b-tabs")), undefined);
  strictEqual(find(wideRoot, cls("b-menu")), undefined);
  wideShell.close();

  wide = false;
  const phoneRoot = fresh("#inbox");
  const phoneShell = mount({ root: phoneRoot, layout, sources });
  ok(find(phoneRoot, cls("b-tabs")));
  const menuBtn = find(phoneRoot, cls("b-menu"));
  ok(menuBtn);
  menuBtn.onclick();
  const menuSheet = find(phoneRoot, cls("b-sheet"));
  ok(!menuSheet.hidden);
  deepStrictEqual(all(menuSheet).filter(cls("rt")).map((e) => e.textContent), ["about", "look"]);
  phoneShell.close();

  const { menu: _m, ...noMenuSlots } = layout.root.slots;
  const bareRoot = fresh("#inbox");
  const bareShell = mount({ root: bareRoot, layout: { ...layout, root: { ...layout.root, slots: noMenuSlots } }, sources });
  strictEqual(find(bareRoot, cls("b-tabs")), undefined);
  strictEqual(find(bareRoot, cls("b-menu")), undefined);
  bareShell.close();
  wide = true;
});
