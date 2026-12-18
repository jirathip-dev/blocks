import { checkedNavigation } from "../navigation.ts";
import { btn, el, h } from "../render/dom.ts";
import { isScreen, type Resolved } from "./layout.ts";
import { current, format, parse, type Route } from "./route.ts";

type Pane = { path: () => string; to: (path: string) => void; title: () => string; close: () => void };
type Kit = { pane: (source: string, path: string, box: HTMLElement, drawn: () => void, detail?: boolean) => Pane; part: (n: Resolved, box: HTMLElement) => void };
/// A `nav` with a `detail` slot, drawn from the hash: its taps, its box and its undo.
export type Split = { box: HTMLElement; owns: Set<string>; sheet: (path: string) => void; thread: (id: string) => void; open: (path: string) => boolean; close: () => void };

type Screen = Resolved & { source: string; path: string };
type Under = { under?: string };
type State = {
  kit: Kit;
  mains: Screen[];
  home: Screen | undefined;
  det: Resolved | undefined;
  sides: HTMLElement[];
  box: HTMLElement;
  list: HTMLElement;
  body: HTMLElement;
  lead: HTMLElement;
  route: Route;
  main?: { n: Screen; pane: Pane } | undefined;
  open?: Pane | undefined;
  opener: HTMLElement | null;
  heading: boolean;
  top: number;
};

const shown = (r: Route, n: Screen) => `${n.path}${r.rest ? `/${r.rest}` : ""}${r.query ? `?${r.query}` : ""}`;
const without = (r: Route): Route => ({ node: r.node, ...(r.rest && { rest: r.rest }), ...(r.query && { query: r.query }) });

function mark(x: State) {
  for (const b of x.sides) {
    const links = [...b.querySelectorAll<HTMLAnchorElement>("a")].filter((a) => !a.matches(".sdb, .brand") && !a.closest(".b-trail"));
    const hrefs = links.map((a) => a.getAttribute("href") ?? "");
    const at = current(x.route, hrefs);
    const href = at === undefined ? undefined : hrefs[at];
    links.forEach((a, i) => (hrefs[i] === href ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  }
  for (const r of x.list.querySelectorAll<HTMLElement>(".tap")) if (r.dataset["sheet"]) r.toggleAttribute("aria-current", r.dataset["sheet"] === x.route.detail);
}

function head(x: State) {
  const pushed = x.box.dataset["detail"] === "push";
  const title = x.main?.pane.title() ?? "";
  x.lead.replaceChildren(h("span", "", pushed ? `‹ ${title}` : "close"));
  x.lead.setAttribute("aria-label", pushed ? `back to ${title}` : "close detail");
}

function focus(x: State) {
  const t = x.heading ? x.body.querySelector<HTMLElement>(".b-screen__title") : null;
  if (!t) return;
  t.tabIndex = -1;
  t.focus();
  x.heading = document.activeElement !== t;
}

function detail(x: State, r: Route, source: string) {
  const popped = !r.detail && !!x.open && x.box.dataset["detail"] === "push";
  if (r.detail && x.det) {
    x.heading = !x.open || x.open.path() !== r.detail;
    if (!x.open) {
      x.top = scrollY;
      x.open = x.kit.pane(isScreen(x.det) ? x.det.source : source, r.detail, x.body, () => focus(x), true);
    } else if (x.open.path() !== r.detail) x.open.to(r.detail);
  } else if (x.open) {
    x.open.close();
    x.open = undefined;
    x.body.replaceChildren();
  }
  let at = "none";
  if (x.open) at = x.det?.place === "panel" ? "panel" : "push";
  x.box.dataset["detail"] = at;
  if (at === "panel" && (x.body.parentElement?.clientWidth ?? 0) < x.list.clientWidth) x.box.dataset["detail"] = "push";
  head(x);
  focus(x);
  if (popped) scrollTo(0, x.top);
  if (x.open || !x.opener) return;
  x.opener.focus({ preventScroll: true });
  x.opener = null;
}

function render(x: State) {
  let r = parse(location.hash);
  const n = x.mains.find((m) => m.id === r.node);
  const to = n ?? x.home;
  if (!to) return;
  if (!n) {
    r = { node: to.id };
    history.replaceState(null, "", format(r));
  }
  x.route = r;
  const path = shown(r, to);
  if (x.main?.n !== to) {
    x.main?.pane.close();
    x.main = { n: to, pane: x.kit.pane(to.source, path, x.list, () => {
      head(x);
      mark(x);
    }) };
  } else if (x.main.pane.path() !== path) x.main.pane.to(path);
  detail(x, r, to.source);
  mark(x);
}

function go(x: State, r: Route, push: boolean, state: Under = {}) {
  if (push) history.pushState(state, "", format(r));
  else history.replaceState(state, "", format(r));
  render(x);
}

function kept(): Under {
  const { state } = history;
  return state ?? {};
}

function shut(x: State) {
  const back = without(x.route);
  const under = kept();
  if (under.under === format(back)) history.back();
  else go(x, back, false);
}

function opened(x: State, path: string) {
  const n = x.main?.n;
  const tail = n && path.startsWith(n.path) ? path.slice(n.path.length) : undefined;
  if (!n || tail === undefined || !/^([/?]|$)/.test(tail)) return false;
  const next = parse(`${n.id}${tail}`);
  if (next.rest === x.route.rest) go(x, { ...next, ...(x.route.detail && { detail: x.route.detail }) }, false, kept());
  else go(x, next, true);
  return true;
}

/// Draws `root`'s side, the `main` node the hash names and the hash's detail beside it on wide (pushed on compact), and follows the hash.
export function split(root: Resolved, kit: Kit): Split {
  const slot = (k: string) => (root.slots?.[k] ?? []).filter((n) => n.place !== "hidden");
  const mains = slot("main").filter(isScreen);
  const config = root.config ?? {};
  const sideNodes = slot("side");
  const sides = sideNodes.map(() => el("section", "b-part"));
  const list = el("main", "b-main");
  list.dataset["slot"] = "main";
  const [body, lead] = [el("div", "b-detail__body"), btn("", "b-back")];
  const box = h("div", "b-split", ...sides, list, h("section", "b-detail", h("div", "b-detail__head", lead), body));
  for (const [name, value] of Object.entries(checkedNavigation(config))) box.setAttribute(name, value);
  const det = slot("detail")[0];
  const home = mains.find((n) => n.id === config["home"]) ?? mains[0];
  const x: State = { kit, mains, home, det, sides, box, list, body, lead, route: { node: "" }, opener: null, heading: false, top: 0 };
  lead.onclick = () => shut(x);
  box.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented || !x.open) return;
    e.preventDefault();
    shut(x);
  });
  const kept: Pane[] = [];
  sideNodes.forEach((n, i) => {
    const b = sides[i] ?? el("section");
    b.dataset["place"] = n.place;
    if (isScreen(n)) kept.push(kit.pane(n.source, n.path, b, () => mark(x)));
    else kit.part(n, b);
  });
  const follow = () => render(x);
  addEventListener("hashchange", follow);
  render(x);
  return {
    box,
    owns: new Set([...sideNodes, ...mains, ...(det ? [det] : [])].map((n) => n.id)),
    sheet(path) {
      x.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      go(x, { ...x.route, detail: path }, true, { under: format(x.route) });
    },
    thread(id) {
      const t = config["thread"];
      if (typeof t === "string") go(x, { node: t, rest: id }, true);
    },
    open: (path) => opened(x, path),
    close() {
      removeEventListener("hashchange", follow);
      for (const p of [x.main?.pane, x.open, ...kept]) p?.close();
    },
  };
}
