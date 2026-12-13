import type { Scheme } from "../gen/schemes.ts";
import type { Action, Block, Toast } from "../gen/types.ts";
import { type Editing, editor } from "../arrange.ts";
import { behave } from "../behave.ts";
import { apply } from "../core/apply.ts";
import { haptic } from "../core/haptic.ts";
import { type Blk, isBlk } from "../core/tree.ts";
import { settle } from "../motion.ts";
import { obj, type OnMic, type Post, posted, type Store } from "../render/ctx.ts";
import { btn, el, h } from "../render/dom.ts";
import { tick } from "../render/text.ts";
import { plain, type Theme } from "../theme.ts";
import { type Settle, toasts, type Undo } from "../toasts.ts";
import { type AppBlocks, type Host, host } from "./host.ts";
import { ALWAYS, type CapabilityHandlers, type DeclaredOf, isScreen, type Layout, requireCapabilities, type Resolved, resolved, SHEET, walk } from "./layout.ts";
import { type Commands, commands } from "./command.ts";
import { looks, row, wearer } from "./look.ts";
import { confirmer, type Sheet, sheet } from "./sheet.ts";
import { type Source, Refused, served } from "./source.ts";
import { type Split, split } from "./split.ts";
import { local } from "./store.ts";

export type { OnMic };

type FromServers = { url: (source: string, path: string) => string; sources?: Record<string, Source> };
type FromTheApp = { url?: undefined; sources: Record<string, Source> };

type MountBase<L extends Layout> = {
  root: HTMLElement;
  layout: L;
  blocks?: AppBlocks;
  components?: Record<string, (n: Resolved) => HTMLElement | null>;
  css?: string[];
  theme?: Theme;
  schemes?: Record<string, Scheme>;
  look?: string;
  store?: Store;
  edit?: Editing;
} & (FromServers | FromTheApp);

/// What a page hands `mount`, requiring `file` or `mic` whenever `L` declares them in `capabilities`.
export type MountFor<L extends Layout> = MountBase<L> & CapabilityHandlers<DeclaredOf<NoInfer<L>>>;
/// What a page hands `mount`: where to draw, the layout, its sources (a server's `url`, the app's own `sources`), and the app's own parts.
export type Mount = MountFor<Layout>;

type Wear = (name: string | null, keep?: Store) => void;
type Step = { path: string; title: string };
type View = { source: string; path: string; back: Step[]; box: HTMLElement; body: HTMLElement; model?: Block | undefined; error?: string | undefined; detail?: boolean | undefined; built: Set<string>; host: Host; stop?: (() => void) | undefined; sync: () => void; drawn?: () => void };
type Tab = { node: Resolved; button: HTMLElement; pane: HTMLElement; view?: View | undefined };
type Shell = {
  o: Mount;
  store: Store;
  theme: Theme;
  warned: Set<string>;
  live: (source: string) => Source;
  notes: ReturnType<typeof toasts>;
  ask: (c: Blk) => Promise<boolean>;
  sheet: Sheet;
  sheetView?: View | undefined;
  split?: Split | undefined;
  cmd?: Commands | undefined;
  cmdView?: View | undefined;
  here?: (() => View | undefined) | undefined;
  menu?: { label: string; go: () => void }[] | undefined;
};

/// Draws `o.layout` into `o.root`: its tabs, cards and menu, each screen kept and live on its source's one stream.
export function mount<const L extends Layout>(o: MountFor<L>): { layout(next: Layout): void; close(): void };
export function mount(o: Mount): { layout(next: Layout): void; close(): void } {
  requireCapabilities(o, o.layout);
  const store = o.store ?? local();
  const theme = o.theme ?? plain;
  const warned = new Set<string>();
  for (const href of o.css ?? []) document.head.append(Object.assign(el("link"), { rel: "stylesheet", href }));
  const { look, wear } = wearer(o.schemes ?? {}, theme, null, o.look ?? null);
  wear(store.get("b:look"));
  const wide = matchMedia("(min-width: 1000px)");
  const ed = o.edit && editor(o.edit, o.root);
  let shell: { close(): void } = { close() {} };
  const change = () => {
    shell.close();
    shell = draw(o, store, theme, warned, wear, wide.matches, ed ? [ed.tab] : []);
    ed?.draw(resolved(o.layout.root, wide.matches), wide.matches ? "wide" : "compact");
  };
  change();
  wide.addEventListener("change", change);
  const timer = setInterval(() => tick(o.root), 1000);
  return {
    layout(next) {
      requireCapabilities(o, next);
      o = { ...o, layout: next };
      change();
    },
    close() {
      ed?.sheet.remove();
      wide.removeEventListener("change", change);
      clearInterval(timer);
      shell.close();
      look.remove();
    },
  };
}

const say = (s: Shell, v: View, t: Toast | null | undefined, first = false, settle?: Settle) => {
  const u = t?.undo;
  const undo: Undo | undefined = u ? (b) => act(s, v, { action: u.action, values: u.values, confirm: u.confirm }, b, true) : undefined;
  if (settle) settle(t ?? null, undo);
  else if (t) s.notes.say(t, undo, first);
};

const titled = (v: View) => String(obj(v.model)["title"] ?? "") || v.path;

const named = <E extends HTMLElement>(e: E, title: string) => {
  e.append(title.length > 20 ? `${title.slice(0, 19)}…` : title);
  if (title.length > 20) e.setAttribute("aria-label", title);
  return e;
};

function trail(s: Shell, v: View, prev: Step) {
  const links = v.back.map((step, i) => {
    const a = named(el("a"), step.title);
    a.href = "#";
    a.onclick = (e) => {
      e.preventDefault();
      jump(s, v, i);
    };
    return a;
  });
  const hidden = links.length > 3 ? links.splice(1, links.length - 2) : [];
  const here = named(el("span"), titled(v));
  here.setAttribute("aria-current", "page");
  const items = links.map((a) => h("li", "", a));
  if (hidden.length) {
    const list = h("div", "b-trail__menu", ...hidden);
    list.setAttribute("role", "menu");
    list.hidden = true;
    for (const a of hidden) a.setAttribute("role", "menuitem");
    const more = btn("…");
    more.setAttribute("aria-label", `${hidden.length} more screens`);
    more.setAttribute("aria-haspopup", "menu");
    more.setAttribute("aria-expanded", "false");
    more.onclick = () => {
      list.hidden = !list.hidden;
      more.setAttribute("aria-expanded", String(!list.hidden));
    };
    items.splice(1, 0, h("li", "", more, list));
  }
  const b = btn(`‹ ${prev.title}`, "b-back");
  b.onclick = () => back(s, v);
  const nav = h("nav", "b-trail", h("ol", "", ...items, h("li", "", here)), b);
  nav.setAttribute("aria-label", "Breadcrumb");
  return nav;
}

const inner = (m: Block): Block => {
  const blocks: unknown = obj(m)["blocks"];
  return m.type === "modal" || m.type === "sheet" || m.type === "screen" ? { type: "screen", id: m.id ?? null, blocks: Array.isArray(blocks) ? blocks : null } : m;
};

function inlineSheet(m: Block): Block {
  if (m.type !== "modal" && m.type !== "sheet") return m;
  const lead: Block[] = m.message ? [{ type: "text", markdown: m.message }] : [];
  const blocks: Block[] = Array.isArray(m.blocks) ? m.blocks : [];
  return { type: "screen", id: m.id ?? null, title: m.title, aside: m.meta ?? null, actions: m.actions ?? null, status: m.status ?? null, locale: m.locale ?? null, blocks: [...lead, ...blocks] };
}

function modelFor(s: Shell, v: View, m: Block): Block {
  if (v === s.cmdView) return inner(m);
  return v.detail ? inlineSheet(m) : m;
}
const allowsSheet = (s: Shell, v: View) => !!v.detail || v === s.sheetView || v === s.cmdView;

function isValidPane(s: Shell, v: View, raw: unknown): raw is Block {
  if (!isBlk(raw) || Array.isArray(raw)) return false;
  const t = raw["type"];
  if (t === "screen") return true;
  return allowsSheet(s, v) && (t === "sheet" || t === "modal");
}

function shapeOf(raw: unknown): string {
  if (raw === null) return "null";
  if (Array.isArray(raw)) return `array(length=${raw.length})`;
  if (typeof raw !== "object") return typeof raw;
  const t = obj(raw)["type"];
  if (typeof t === "string" && t) return `object(type="${t}")`;
  return `object(keys=[${Object.keys(raw).slice(0, 5).join(",")}])`;
}

const invalidMsg = (s: Shell, v: View, raw: unknown) => `[blocks] pane ${v.path} expected ${allowsSheet(s, v) ? "Screen or Sheet" : "Screen"}, received ${shapeOf(raw)}`;

function paneError(msg: string): HTMLElement {
  const box = h("div", "b-pane-error txt bad", msg);
  box.setAttribute("role", "alert");
  box.setAttribute("aria-label", msg);
  return box;
}

function paint(s: Shell, v: View) {
  let e: HTMLElement | null = null;
  if (v.error) e = paneError(v.error);
  else if (v.model) e = v.host.draw(modelFor(s, v, v.model));
  v.body.replaceChildren(...(e ? [e] : []));
  if (e && !v.error && s.cmd && v.box.classList.contains("b-pane")) {
    const top = e.querySelector(".tabh");
    if (top) top.append(s.cmd.button());
    else e.prepend(h("p", "tabh", s.cmd.button()));
  }
  const prev = v.back[v.back.length - 1];
  v.box.replaceChildren(...(prev && v !== s.sheetView ? [trail(s, v, prev)] : []), v.body);
  v.sync();
  v.drawn?.();
  if (v === s.sheetView) s.sheet.frame(String(obj(v.model)["title"] ?? ""), prev && { title: prev.title, go: () => back(s, v) }, v.model?.type === "modal" || v.model?.type === "sheet");
  if (!e || v.built.has(v.path)) return;
  v.built.add(v.path);
  requestAnimationFrame(() => settle(v.body));
}

function view(s: Shell, source: string, path: string, box: HTMLElement): View {
  const body = el("div", "b-view");
  const screen = () => String(v.model?.id ?? v.path);
  const locale = () => (v.model && (v.model.type === "screen" || v.model.type === "modal" || v.model.type === "sheet") ? (v.model.locale ?? undefined) : undefined);
  const own = { theme: s.theme, store: s.store, apps: s.o.blocks, file: s.o.file, mic: s.o.mic, warned: s.warned, get menu() { return s.menu; } };
  const v: View = { source, path, back: [], box, body, built: new Set(), host: host(own, { screen, locale, act: (a, b) => act(s, v, a, b), tap: (t) => tap(s, v, t) }), sync: () => {} };
  v.sync = behave(body, () => v.model);
  v.body.addEventListener("redraw", () => paint(s, v));
  return v;
}

function show(s: Shell, v: View) {
  const kept = v.path.includes("?") ? null : `b:${v.source}${v.path}`;
  const was = kept && s.store.get(kept);
  if (!v.model && was) {
    try {
      const parsed: unknown = JSON.parse(was);
      if (isValidPane(s, v, parsed)) v.model = parsed;
      else if (kept) s.store.put(kept, null);
    } catch {
      if (kept) s.store.put(kept, null);
    }
  }
  paint(s, v);
  const p = v.host.patch(v.body, () => (v.model ? modelFor(s, v, v.model) : { type: "screen" }), v.sync);
  const st = s.live(v.source);
  st.open(v.path, (screen, ops) => {
    if (!isValidPane(s, v, screen)) {
      const msg = invalidMsg(s, v, screen);
      v.model = undefined;
      v.error = msg;
      globalThis.console.error(msg);
      return paint(s, v);
    }
    v.error = undefined;
    v.model = screen;
    if (kept) s.store.put(kept, JSON.stringify(screen));
    if (!ops) return paint(s, v);
    p.queue(ops);
    p.flush();
  });
  v.stop = () => {
    p.drop();
    st.close(v.path);
  };
}

const hide = (v?: View) => {
  v?.stop?.();
  if (v) v.stop = undefined;
};

function go(s: Shell, v: View, path: string, push = true) {
  hide(v);
  if (push) v.back.push({ path: v.path, title: titled(v) });
  v.path = path;
  v.model = undefined;
  v.error = undefined;
  v.host.open.clear();
  show(s, v);
}

const jump = (s: Shell, v: View, i: number) => {
  const p = v.back[i];
  if (!p) return;
  v.back.length = i;
  go(s, v, p.path, false);
};

const back = (s: Shell, v: View) => jump(s, v, v.back.length - 1);

function openSheet(s: Shell, source: string, path: string) {
  if (s.sheetView && !s.sheet.box.hidden) return go(s, s.sheetView, path);
  s.sheet.close();
  const v = view(s, source, path, s.sheet.body);
  s.sheetView = v;
  s.sheet.box.hidden = false;
  show(s, v);
}

function tap(s: Shell, from: View, t: unknown) {
  const x = obj(t);
  const v = from === s.cmdView ? (s.cmd?.close(), s.here?.()) ?? from : from;
  const routed = s.split;
  if (typeof x["sheet"] === "string") {
    if (routed) routed.sheet(x["sheet"]);
    else openSheet(s, v.source, x["sheet"]);
  } else if (typeof x["thread"] === "string" && routed) routed.thread(x["thread"]);
  else if (typeof x["open"] === "string") {
    if (!(v.box.dataset["slot"] === "main" && routed?.open(x["open"]))) go(s, v, x["open"]);
  }
  else if (typeof x["copy"] === "string") void navigator.clipboard?.writeText(x["copy"]).then(() => say(s, v, { title: "copied" }));
  else if (typeof x["action"] === "string") void act(s, v, { action: x["action"], values: x["values"] });
}

async function act(s: Shell, v: View, a: Post, b?: HTMLElement, first = false): Promise<boolean> {
  if (isBlk(a.confirm) && !(await s.ask(a.confirm))) return false;
  haptic(a.haptic);
  b?.setAttribute("aria-busy", "true");
  const settle = first ? undefined : s.notes.pend();
  try {
    const asked: Action = JSON.parse(posted(v.host.ctx().screen, a));
    const j = await s.live(v.source).act(v.path, asked);
    const next = v.model && j.ops?.length ? apply(v.model, j.ops) : undefined;
    if (next) {
      v.model = next;
      paint(s, v);
    }
    if (j.close && v === s.sheetView) s.sheet.close();
    if (j.open) tap(s, v, { open: j.open });
    haptic(j.toast?.haptic);
    say(s, v, j.toast, first, settle);
    return true;
  } catch (e) {
    say(s, v, e instanceof Refused ? e.toast : { title: e instanceof Error ? e.message : String(e), tone: "bad" }, first, settle);
    return false;
  } finally {
    b?.removeAttribute("aria-busy");
  }
}

function part(s: Shell, n: Resolved, box: HTMLElement): View | undefined {
  box.dataset["place"] = n.place;
  box.dataset["id"] = n.id;
  if (!isScreen(n)) {
    const c = s.o.components?.[n.type]?.(n);
    box.replaceChildren(...(c ? [c] : []));
    return undefined;
  }
  const v = view(s, n.source, n.path, box);
  show(s, v);
  return v;
}

function bar(s: Shell, n: Resolved & { source: string; path: string }, key: string): Commands {
  const box = el("div", "b-cmd__rows");
  return commands({
    label: n.label ?? n.id,
    key,
    body: box,
    read(q) {
      const path = q ? `${n.path}?q=${encodeURIComponent(q)}` : n.path;
      let v = s.cmdView;
      if (!v) {
        v = view(s, n.source, path, box);
        const own = v.sync;
        v.sync = () => (own(), s.cmd?.drawn());
        s.cmdView = v;
      } else {
        hide(v);
        v.path = path;
      }
      show(s, v);
    },
    stop: () => hide(s.cmdView),
  });
}

function strip(s: Shell, nodes: Resolved[], main: HTMLElement, bar: HTMLElement) {
  const tabs: Tab[] = nodes.filter((n) => n.place === "strip").map((node) => ({ node, button: btn(node.label ?? node.id, "b-tab"), pane: el("section", "b-pane") }));
  let cur: Tab | undefined;
  const pick = (t: Tab) => {
    const was = cur;
    if (was === t) return;
    cur = t;
    t.pane.hidden = false;
    t.button.classList.add("on");
    if (t.view) show(s, t.view);
    else t.view = part(s, t.node, t.pane);
    if (was) {
      hide(was.view);
      was.pane.hidden = true;
      was.button.classList.remove("on");
    }
    history.replaceState(null, "", `#${t.node.id}`);
  };
  for (const t of tabs) {
    t.button.onclick = () => pick(t);
    t.pane.hidden = true;
    bar.append(t.button);
    main.append(t.pane);
  }
  return { tabs, pick, cur: () => cur };
}

function menu(s: Shell, listed: Resolved[], wear: Wear, cur: () => Tab | undefined) {
  const lookSheet = () => s.sheet.show("look", [looks(s.o.schemes ?? {}, s.store, wear, lookSheet)], { title: "menu", go: all });
  const open = (n: Resolved) => () => {
    if (!isScreen(n)) return s.sheet.show(n.label ?? n.id, [s.o.components?.[n.type]?.(n) ?? el("div")], { title: "menu", go: all });
    const at = cur()?.view;
    if (n.place === "push" && at) {
      s.sheet.close();
      return go(s, at, n.path);
    }
    openSheet(s, n.source, n.path);
  };
  const rows = [...listed.map((n) => ({ label: n.label ?? n.id, go: open(n) })), { label: "look", go: lookSheet }];
  const all = () => s.sheet.show("menu", [h("div", "list", ...rows.map((r) => row(r.label, r.go)))]);
  return { all, rows };
}

function sources(o: Mount): (source: string) => Source {
  const servers = new Map<string, Source>();
  return (source) => {
    const url = o.url;
    const own = o.sources?.[source] ?? servers.get(source);
    if (own) return own;
    if (!url) throw new Error(`blocks: the layout's source "${source}" is not in sources and there is no url`);
    const st = served((path) => url(source, path), (x) => (o.root.dataset["stream"] = x));
    servers.set(source, st);
    return st;
  };
}

function draw(o: Mount, store: Store, theme: Theme, warned: Set<string>, wear: Wear, wide: boolean, extra: HTMLElement[]): { close(): void } {
  const every = walk(resolved(o.layout.root, wide));
  const keyed = every.find((n) => isScreen(n) && typeof n.config?.["key"] === "string");
  const nodes = every.filter((n) => n.place !== "hidden" && n !== keyed);
  const s: Shell = {
    o,
    store,
    theme,
    warned,
    live: sources(o),
    notes: toasts(),
    ask: confirmer(o.root),
    sheet: sheet(() => {
      hide(s.sheetView);
      s.sheetView = undefined;
    }),
  };
  const tabsBar = el("nav", "b-tabs");
  const key = keyed?.config?.["key"];
  if (keyed && isScreen(keyed) && typeof key === "string") s.cmd = bar(s, keyed, key);
  const pane = (source: string, path: string, box: HTMLElement, drawn: () => void, detail = false) => {
    const v = view(s, source, path, box);
    v.detail = detail;
    v.drawn = drawn;
    show(s, v);
    return { path: () => v.path, to: (p: string) => go(s, v, p, false), title: () => titled(v), close: () => hide(v) };
  };
  s.split = o.layout.root.slots?.["detail"]?.length ? split(resolved(o.layout.root, wide), { pane, part: (n, box) => part(s, n, box) }) : undefined;
  const owned = (n: Resolved) => !s.split?.owns.has(n.id);
  const main = s.split?.box ?? el("main", "b-main");
  const { tabs, pick, cur } = strip(s, nodes.filter(owned), main, tabsBar);
  s.here = () => cur()?.view;
  const placed = nodes.filter((n) => ALWAYS.includes(n.place) && owned(n));
  const parts = placed.map(() => el("section", "b-part"));
  const always = placed.map((n, i) => part(s, n, parts[i] ?? el("section")));
  const more = btn("menu", "b-tab b-menu");
  const m = menu(s, nodes.filter((n) => SHEET.includes(n.place) && owned(n)), wear, cur);
  more.onclick = m.all;
  s.menu = m.rows;
  tabsBar.append(more, ...extra);
  o.root.append(...parts, tabsBar, main, s.sheet.box, s.notes.box, ...(s.cmd ? [s.cmd.box] : []));
  const first = tabs.find((t) => `#${t.node.id}` === location.hash) ?? tabs[0];
  if (first) pick(first);
  return {
    close() {
      s.split?.close();
      s.cmd?.end();
      for (const v of [...tabs.map((t) => t.view), ...always, s.sheetView, s.cmdView]) hide(v);
      for (const e of [...parts, tabsBar, main, s.sheet.box]) e.remove();
      s.notes.close();
    },
  };
}
