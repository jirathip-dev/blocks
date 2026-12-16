import { bounds, clamp, floats, type Framed, gone, moves, opening, modal as rules, type ModalGrab, type Place, tabOf, TOOL, variant } from "./core/kind/modal.ts";
import { toneVar } from "./core/text.ts";
import type { Confirm, Modal } from "./gen/types.ts";
import { btn, h } from "./render/dom.ts";
import { steered } from "./gesture.ts";
import { back, grow } from "./share.ts";

/// Where a modal's kept place lives: the shell's store, else this browser's local storage.
export type Kept = { get(key: string): string | null; put(key: string, value: string | null): void };
/// What a modal sends when its main button is pressed: the done action with the values of the fields inside it.
export type Done = (a: { action: string; block?: string | null | undefined; values: Record<string, unknown> }) => Promise<boolean>;

const PHONE = "(max-width: 600px)";

const local: Kept = {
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
  },
};

const num = (v: unknown, or: number) => (typeof v === "number" && Number.isFinite(v) ? v : or);

function read(store: Kept, key: string | null): (Place & { min: boolean }) | null {
  const s = key ? store.get(key) : null;
  if (!s) return null;
  try {
    const v: unknown = JSON.parse(s);
    if (typeof v !== "object" || v === null) return null;
    const o = Object.fromEntries(Object.entries(v));
    return { x: num(o["x"], 0), y: num(o["y"], 0), w: num(o["w"], TOOL.w), h: num(o["h"], TOOL.h), min: o["min"] === true };
  } catch {
    return null;
  }
}

const shown = (e: HTMLElement) => e.tabIndex >= 0 && !e.closest("[hidden]") && (typeof e.getClientRects !== "function" || e.getClientRects().length > 0);
const focusable = (d: HTMLElement) => Array.from(d.querySelectorAll<HTMLElement>("button, input, select, textarea, a[href], [tabindex]")).filter(shown);
const phone = () => typeof matchMedia === "function" && matchMedia(PHONE).matches;
const onButton = (e: UIEvent) => e.target instanceof Element && e.target.closest("button") !== null;

function fields(d: HTMLElement): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const i of d.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input[name], select[name], textarea[name]")) {
    if (i instanceof HTMLInputElement && i.type === "checkbox") out[i.name] = i.checked;
    else out[i.name] = i.value;
  }
  return out;
}

/// Asks `c` in a confirm in the top layer, above any open modal, drawn inside `host`; resolves with the button pressed, Escape is cancel.
export function asked(c: Confirm, host: Element): Promise<boolean> {
  const d = h("dialog", "b-confirm as-surface", h("p", "", h("b", "", c.title)), ...(c.message ? [h("p", "m", c.message)] : []));
  d.setAttribute("role", "alertdialog");
  d.setAttribute("aria-label", c.title);
  const no = btn("cancel");
  const yes = btn(c.ok ?? "ok", c.destructive ? "bad" : "");
  d.append(h("div", "bar", no, yes));
  const back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  return new Promise((done) => {
    const end = (v: boolean) => {
      d.remove();
      if (back?.isConnected) back.focus();
      done(v);
    };
    no.onclick = () => end(false);
    yes.onclick = () => end(true);
    d.addEventListener("cancel", (e) => (e.preventDefault(), end(false)));
    host.append(d);
    try {
      d.showModal();
    } catch {
      d.setAttribute("open", "");
    }
    yes.focus();
  });
}

let pills: HTMLElement | undefined;
const tray = () => {
  if (!pills?.isConnected) {
    pills = Object.assign(document.createElement("nav"), { className: "mdp" });
    pills.setAttribute("aria-label", "minimised windows");
    document.body.append(pills);
  }
  return pills;
};

type Live = { d: HTMLDialogElement; readonly b: Modal; v: ReturnType<typeof variant>; store: Kept; key: string | null; place: Place; min: boolean; on: boolean; opener: HTMLElement | null; pill: HTMLButtonElement; tab: HTMLButtonElement | null; stop: () => void; done: Done; sending: boolean; dirty: boolean };

const part = (s: Live, cls: string) => s.d.querySelector<HTMLElement>(`.${cls}`);

function framing(s: Live): Framed {
  const r = s.d.getBoundingClientRect();
  return { b: s.b, at: s.v === "tool" ? s.place : { ...s.place, w: r.width, h: r.height }, vw: innerWidth, vh: innerHeight };
}

function draw(s: Live, p: Place) {
  s.d.style.setProperty("--mx", `${p.x}px`);
  s.d.style.setProperty("--my", `${p.y}px`);
  if (s.v !== "tool") return;
  s.d.style.setProperty("--tw", `${p.w}px`);
  s.d.style.setProperty("--th", `${p.h}px`);
  const z = part(s, "mdz");
  z?.setAttribute("aria-valuenow", String(p.w));
  z?.setAttribute("aria-valuetext", `${p.w} by ${p.h}`);
}

const save = (s: Live) => s.key && s.store.put(s.key, JSON.stringify(s.v === "tool" ? { ...s.place, min: s.min } : { x: s.place.x, y: s.place.y }));

function fit(s: Live) {
  if (!s.on) return;
  if (!s.d.isConnected) return s.stop();
  s.d.classList.remove("full");
  if (phone()) {
    const body = part(s, "mdb");
    s.d.style.removeProperty("--sy");
    s.d.classList.toggle("full", floats(s.b) && !!body && body.scrollHeight > body.clientHeight);
    return draw(s, { ...s.place, x: 0, y: 0 });
  }
  const f = framing(s);
  s.place = { ...clamp(f.at, f.vw, f.vh), ...(s.v === "tool" ? {} : { w: s.place.w, h: s.place.h }) };
  draw(s, s.place);
}

function fold(s: Live, to: boolean) {
  s.min = to && !phone();
  s.d.hidden = s.min;
  if (s.min) tray().append(s.pill);
  else s.pill.remove();
  if (pills && !pills.childElementCount) pills.remove();
  save(s);
  if (!s.min) part(s, "mdt")?.focus();
}

function close(s: Live) {
  s.pill.remove();
  if (pills && !pills.childElementCount) pills.remove();
  if (s.d.open) back(s.d, () => s.d.close());
  if (s.tab) return shut(s, s.tab);
  s.stop();
  if (s.opener?.isConnected) s.opener.focus();
}

const busy = (s: Live) => s.sending || s.d.getAttribute("aria-busy") === "true";

async function dismiss(s: Live) {
  if (busy(s) || !s.d.open) return;
  const ask = s.b.unsaved;
  if (ask && s.dirty && !(await asked(ask, s.d.parentElement ?? document.body))) return;
  const a = s.b.close;
  if (a) void s.done({ action: a, block: s.b.id, values: {} });
  close(s);
}

const outside = (d: HTMLElement, e: MouseEvent) => {
  const r = d.getBoundingClientRect();
  return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
};

function away(s: Live) {
  if (s.v === "tool" || s.v === "alert") return;
  let down = false;
  s.d.addEventListener("pointerdown", (e) => (down = outside(s.d, e)));
  s.d.addEventListener("click", (e) => down && outside(s.d, e) && void dismiss(s));
}

const opened = (s: Live) => (s.b.id ? `b:modal:${s.b.id}:open` : null);

function shut(s: Live, tab: HTMLButtonElement, focus = true) {
  tab.hidden = false;
  const k = opened(s);
  if (k) s.store.put(k, null);
  if (focus) tab.focus();
}

function show(s: Live) {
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
  fit(s);
  if (rising) grow(s.d);
}

function tabbed(s: Live): HTMLButtonElement | null {
  const t = tabOf(s.b);
  if (!t) return null;
  const x = Object.assign(document.createElement("button"), { type: "button", className: t.cls });
  const tv = toneVar(t.tone);
  if (tv) x.style.setProperty("--tc", tv);
  x.setAttribute("aria-haspopup", "dialog");
  x.append(Object.assign(document.createElement("span"), { textContent: t.label }));
  if (t.flag) x.append(Object.assign(document.createElement("span"), { className: "mdtab-f", textContent: t.flag }));
  x.addEventListener("click", () => (show(s), first(s)?.focus()));
  document.body.append(x);
  return x;
}

const FOLD = { start: ["◀", "▶"], end: ["▶", "◀"] } as const;

function folds(s: Live) {
  for (const [edge, cls] of [["start", "fs"], ["end", "fe"]] as const) {
    const col = part(s, edge === "start" ? "mdq-s" : "mdq-e");
    if (!col) continue;
    const t = Object.assign(document.createElement("button"), { type: "button", className: "mdq-f", textContent: FOLD[edge][0] });
    t.setAttribute("aria-label", `fold the ${edge} column`);
    t.setAttribute("aria-expanded", "true");
    t.addEventListener("click", () => {
      const shut = s.d.classList.toggle(cls);
      t.textContent = FOLD[edge][shut ? 1 : 0];
      t.setAttribute("aria-expanded", String(!shut));
    });
    col.prepend(t);
  }
  const end = part(s, "mdq-e");
  if (end) end.prepend(stretcher(s, end));
}

function stretcher(s: Live, end: HTMLElement): HTMLElement {
  const z = Object.assign(document.createElement("span"), { className: "mdq-z", tabIndex: 0 });
  for (const [k, v] of Object.entries({ role: "separator", "aria-orientation": "vertical", "aria-label": "resize the end column" })) z.setAttribute(k, v);
  let kept: Place | null = null;
  const set = (c: Place | null) => {
    if (c) s.d.style.setProperty("--mqe", `${c.w}px`);
    else s.d.style.removeProperty("--mqe");
    z.setAttribute("aria-valuenow", String(Math.round(end.getBoundingClientRect().width)));
  };
  const now = (): Framed => ({ b: s.b, at: { x: 0, y: 0, w: Math.round(end.getBoundingClientRect().width), h: 0 }, vw: innerWidth, vh: innerHeight });
  steered(z, { rules, grab: "column", now, reach: (dx, dy) => ({ dx, dy }), show: (c) => set(c ?? kept), send: (c) => ((kept = c), set(c), true), keys: z, mark: s.d });
  return z;
}

function drive(s: Live, el: HTMLElement | null, grab: ModalGrab, keys: HTMLElement | null) {
  if (!el || !rules.word(framing(s), grab)) return;
  const handle = grab === "handle";
  const send = (c: Place) => {
    if (handle) return c.y >= gone(framing(s)) && (void dismiss(s), true);
    s.place = c;
    save(s);
    return true;
  };
  const show = (c: Place | null) => {
    if (handle) s.d.style.setProperty("--sy", `${c?.y ?? 0}px`);
    else draw(s, c ?? s.place);
  };
  steered(el, { rules, grab, now: () => framing(s), reach: (dx, dy) => ({ dx, dy }), show, send, tap: handle ? () => void dismiss(s) : undefined, keys, mark: s.d, skip: (e) => phone() !== handle || (grab === "head" && onButton(e)) });
}

function wire(s: Live) {
  const head = part(s, "mdh");
  drive(s, head, "head", part(s, "mdt"));
  drive(s, part(s, "mdk"), "handle", null);
  drive(s, part(s, "mdz"), "corner", part(s, "mdz"));
  drive(s, part(s, "mde"), "edge", null);
  part(s, "mdn")?.addEventListener("click", () => fold(s, true));
  s.pill.addEventListener("click", () => fold(s, false));
  head?.addEventListener("dblclick", (e) => {
    if (s.v === "alert" || onButton(e)) return;
    s.place = { ...s.place, x: 0, y: 0 };
    if (s.v === "tool") save(s);
    else if (s.key) s.store.put(s.key, null);
    fit(s);
  });
  part(s, "mdk")?.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), void dismiss(s)));
  for (const x of s.d.querySelectorAll<HTMLElement>(".mdx, .mdc")) x.addEventListener("click", () => void dismiss(s));
  for (const t of ["input", "change"]) s.d.addEventListener(t, () => (s.dirty = true));
  away(s);
  part(s, "mdo")?.addEventListener("click", (e) => {
    const a = s.b.done;
    if (e.currentTarget instanceof HTMLButtonElement && e.currentTarget.disabled) return;
    if (!a) return void dismiss(s);
    if (busy(s)) return;
    s.sending = true;
    void s
      .done({ action: a.action, block: s.b.id, values: { ...a.values, ...fields(s.d) } })
      .then((ok) => ok && close(s))
      .finally(() => (s.sending = false));
  });
}

function keys(s: Live) {
  s.d.addEventListener("cancel", (e) => (e.preventDefault(), void dismiss(s)));
  s.d.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && s.v === "tool") return (e.preventDefault(), void dismiss(s));
    if (e.key !== "Tab" || s.v === "tool") return;
    const all = focusable(s.d);
    const at = all.findIndex((x) => x === document.activeElement);
    const n = Math.max(1, all.length);
    let step = (at + (e.shiftKey ? n - 1 : 1)) % n;
    if (at < 0) step = e.shiftKey ? n - 1 : 0;
    e.preventDefault();
    all[step]?.focus();
  });
}

const leave = (s: Live) => (e: KeyboardEvent) => {
  if (e.key !== "F6" || s.d.hidden || !s.d.open) return;
  e.preventDefault();
  if (s.d.contains(document.activeElement)) (s.opener?.isConnected ? s.opener : document.body).focus();
  else part(s, "mdt")?.focus();
};

function first(s: Live): HTMLElement | null {
  if (s.v === "alert") return (s.b.destructive ? part(s, "mdc") : null) ?? part(s, "mdo");
  if (s.v === "tool") return part(s, "mdt");
  const body = part(s, "mdb");
  const field = body ? Array.from(body.querySelectorAll<HTMLElement>("input:not([type=hidden]):not(:disabled), select:not(:disabled), textarea:not(:disabled)")).find(shown) : null;
  return field ?? s.d;
}

/// Brings a drawn modal to life once it is on the page: opens it, keeps and clamps its place, drives its drags, folds a tool window to a pill, traps focus, sends `close` on a dismiss; `now` reads the block as it is now; returns what stops it.
export function framed(d: HTMLDialogElement, b: Modal, o: { done: Done; store?: Kept | undefined; now?: () => Modal }): () => void {
  const store = o.store ?? local;
  const v = variant(b);
  const key = moves(b) && b.id ? `b:modal:${b.id}` : null;
  const kept = read(store, key);
  const start = v === "tool" ? opening(b, innerWidth, innerHeight) : { x: 0, y: 0, ...TOOL };
  const pill = Object.assign(document.createElement("button"), { type: "button" });
  pill.setAttribute("aria-label", `restore ${b.title}`);
  pill.append(Object.assign(document.createElement("span"), { textContent: `▣ ${b.title}` }));
  const place = kept ? { x: kept.x, y: kept.y, w: kept.w, h: kept.h } : start;
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const s: Live = {
    d,
    get b() {
      return o.now?.() ?? b;
    },
    v,
    store,
    key,
    place,
    min: v === "tool" && kept?.min === true,
    on: true,
    opener,
    pill,
    tab: null,
    stop: () => {},
    done: o.done,
    sending: false,
    dirty: false,
  };
  const resize = () => fit(s);
  const f6 = leave(s);
  s.stop = () => {
    s.on = false;
    removeEventListener("resize", resize);
    document.removeEventListener("keydown", f6);
    s.tab?.remove();
  };
  if (!d.hasAttribute("tabindex")) d.tabIndex = -1;
  wire(s);
  keys(s);
  addEventListener("resize", resize);
  if (v === "tool") document.addEventListener("keydown", f6);
  d.dataset["live"] = "";
  const box = bounds(b);
  if (v === "side" && box?.w) d.style.setProperty("--dw", `${box.w}px`);
  if (v === "full") folds(s);
  s.tab = tabbed(s);
  const k = opened(s);
  if (s.tab && !(k && store.get(k))) return (shut(s, s.tab, false), s.stop);
  show(s);
  if (s.min) fold(s, true);
  else first(s)?.focus();
  return s.stop;
}
