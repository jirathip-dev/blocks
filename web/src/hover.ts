import type { Block, HoverSide } from "./gen/types.ts";
import { popoverId } from "./menu.ts";

const OPEN_MS = 300;
const CLOSE_MS = 150;
const WARM_MS = 400;

/// A rectangle on the viewport.
export type Box = { x: number; y: number; w: number; h: number };
/// The side a card was placed on.
export type Placed = { x: number; y: number; side: "top" | "bottom" | "start" | "end" };

const FOCUSABLE = "a[href],button,input,select,textarea,[tabindex]";
const PHONE = "(max-width: 599px)";

/// A hover card's name: its title, else its trigger's title, label or text.
export const named = (b: { title?: string | null; trigger: Block }): string =>
  b.title ?? ["title", "label", "markdown"].map((k) => (k in b.trigger ? Reflect.get(b.trigger, k) : null)).find((v): v is string => typeof v === "string" && v !== "") ?? "Preview";

/// Whether a trigger block taps through on its own: a tap, an action or a url of its own.
export const navigates = (b: Block): boolean => ["tap", "action", "url"].some((k) => k in b && Reflect.get(b, k) != null);

/// Where a card `w`×`h` goes beside the trigger `t` in a `vw`×`vh` viewport: `off` from it on its `side`, flipped to the other side when it does not fit there, then kept `gap` inside every edge.
export function placed(t: Box, w: number, h: number, vw: number, vh: number, side: HoverSide | null | undefined, rtl: boolean, off: number, gap: number): Placed {
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, Math.max(lo, hi)));
  const across = side === "start" || side === "end";
  if (across) {
    const after = (side === "end") !== rtl;
    const right = t.x + t.w + off, left = t.x - off - w;
    const fitsRight = right + w <= vw - gap, fitsLeft = left >= gap;
    const goRight = after ? fitsRight || !fitsLeft : !fitsLeft && fitsRight;
    const x = clamp(goRight ? right : left, gap, vw - gap - w);
    return { x, y: clamp(t.y, gap, vh - gap - h), side: goRight === !rtl ? "end" : "start" };
  }
  const below = t.y + t.h + off, above = t.y - off - h;
  const fitsBelow = below + h <= vh - gap, fitsAbove = above >= gap;
  const down = side === "top" ? !fitsAbove && fitsBelow : fitsBelow || !fitsAbove;
  const x = clamp(rtl ? t.x + t.w - w : t.x, gap, vw - gap - w);
  return { x, y: clamp(down ? below : above, gap, vh - gap - h), side: down ? "bottom" : "top" };
}

let warm = Number.NEGATIVE_INFINITY;
let shut: (() => void) | null = null;

const px = (e: Element, name: string) => parseFloat(getComputedStyle(e).getPropertyValue(name)) || 0;

/// Whether a trigger holds nothing a keyboard reaches, so its wrapper takes the focus itself.
export const inert = (b: Block): boolean => !navigates(b) && !["button", "choice", "chips", "form", "config"].includes(b.type);

type Opts = { side?: HoverSide | null | undefined; navigates: boolean; preview?: HTMLElement | null };
type Ctl = { open: () => boolean; inside: (n: unknown) => boolean; show: () => void; hide: () => void; later: (f: () => void, ms: number) => void; stop: () => void; home: () => void; touched: boolean };

function position(trigger: HTMLElement, pop: HTMLElement, side: HoverSide | null | undefined): void {
  if (matchMedia(PHONE).matches) return pop.style.removeProperty("translate"), void delete pop.dataset["side"];
  const r = trigger.getBoundingClientRect();
  const rtl = getComputedStyle(trigger).direction === "rtl";
  const p = placed({ x: r.left, y: r.top, w: r.width, h: r.height }, pop.offsetWidth, pop.offsetHeight, innerWidth, innerHeight, side, rtl, px(pop, "--s2"), px(pop, "--s3"));
  pop.style.setProperty("translate", `${p.x}px ${p.y}px`);
  pop.dataset["side"] = p.side;
}

function control(trigger: HTMLElement, pop: HTMLElement, o: Opts): Ctl {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const open = () => pop.matches(":popover-open");
  const stop = () => clearTimeout(timer);
  const c: Ctl = {
    open,
    stop,
    touched: false,
    inside: (n) => n instanceof Node && (trigger.contains(n) || pop.contains(n) || !!o.preview?.contains(n)),
    home: () => (trigger.matches(FOCUSABLE) ? trigger : trigger.querySelector<HTMLElement>(FOCUSABLE))?.focus(),
    show: () => {
      stop();
      if (open()) return;
      if (shut && shut !== c.hide) shut();
      pop.showPopover();
      position(trigger, pop, o.side);
    },
    hide: () => {
      stop();
      if (open()) pop.hidePopover();
    },
    later: (f, ms) => {
      stop();
      timer = setTimeout(f, ms);
    },
  };
  return c;
}

function toggled(trigger: HTMLElement, pop: HTMLElement, c: Ctl, keys: (e: Event) => void, scrolled: (e: Event) => void): void {
  const now = c.open();
  trigger.setAttribute("aria-expanded", String(now));
  if (now) {
    shut = c.hide;
    addEventListener("scroll", scrolled, { capture: true, passive: true });
    document.addEventListener("keydown", keys);
    return;
  }
  if (shut === c.hide) shut = null;
  warm = performance.now();
  removeEventListener("scroll", scrolled, { capture: true });
  document.removeEventListener("keydown", keys);
  if (pop.contains(document.activeElement)) c.home();
}

/// Brings a hover card to life: `pop` opens 300 ms after a mouse or pen rests on `trigger` or keyboard focus lands on it (at once within 400 ms of another closing, which it replaces), stays open while the pointer crosses onto it, closes 150 ms after the pointer leaves both, at once on Escape (focus back on the trigger), on a scroll or on focus leaving both; a tap on a trigger that does not navigate, or on `preview`, toggles it; returns what stops it.
export function hovering(trigger: HTMLElement, pop: HTMLElement, o: Opts): () => void {
  const c = control(trigger, pop, o);
  const enter = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (c.open()) return c.stop();
    c.later(c.show, (shut !== null && shut !== c.hide) || performance.now() - warm < WARM_MS ? 0 : OPEN_MS);
  };
  const leave = (e: PointerEvent) => e.pointerType === "touch" || c.inside(e.relatedTarget) || c.later(c.hide, c.open() ? CLOSE_MS : 0);
  const focused = (e: FocusEvent) => e.target instanceof Element && e.target.matches(":focus-visible") && trigger.contains(e.target) && !c.open() && c.later(c.show, OPEN_MS);
  const keys = (e: Event) => {
    if (!(e instanceof KeyboardEvent) || e.key !== "Escape" || !c.open()) return;
    e.preventDefault();
    e.stopPropagation();
    c.hide();
    c.home();
  };
  const tapped = (e: Event) => {
    if (o.navigates && e.currentTarget !== o.preview) return c.hide();
    e.preventDefault();
    if (c.open() && c.touched) c.hide();
    else c.show();
  };
  const scrolled = (e: Event) => (e.target instanceof Node && pop.contains(e.target)) || matchMedia(PHONE).matches || c.hide();
  const pressed = (e: PointerEvent) => ((c.touched = e.pointerType !== "mouse"), c.open() && !c.inside(e.target) && c.hide());
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-expanded", "false");
  const pointer = (f: (e: PointerEvent) => unknown): EventListener => (e) => void (e instanceof PointerEvent && f(e));
  const focus = (f: (e: FocusEvent) => unknown): EventListener => (e) => void (e instanceof FocusEvent && f(e));
  const blurred = focus((e) => c.inside(e.relatedTarget) || c.hide());
  const on: [EventTarget, string, EventListener][] = [
    [trigger, "pointerenter", pointer(enter)],
    [trigger, "pointerleave", pointer(leave)],
    [pop, "pointerenter", pointer(enter)],
    [pop, "pointerleave", pointer(leave)],
    [trigger, "focusin", focus(focused)],
    [trigger, "focusout", blurred],
    [pop, "focusout", blurred],
    [document, "pointerdown", pointer(pressed)],
    [trigger, "click", tapped],
    [pop, "toggle", () => toggled(trigger, pop, c, keys, scrolled)],
    ...(o.preview ? [[o.preview, "click", tapped] satisfies [EventTarget, string, EventListener]] : []),
  ];
  for (const [t, k, f] of on) t.addEventListener(k, f);
  return () => {
    c.stop();
    for (const [t, k, f] of on) t.removeEventListener(k, f);
    removeEventListener("scroll", scrolled, { capture: true });
    document.removeEventListener("keydown", keys);
  };
}

/// The attributes of a hover card's floating panel: a manual popover dialog named `said`, its id unique on `screen` by `key`.
export const panel = (screen: string, key: string, said: string) => ({ id: popoverId(screen, `hover-${key}`), popover: "manual", role: "dialog", "aria-label": said });
