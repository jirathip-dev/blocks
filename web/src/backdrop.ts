import { blinks, pose, progress, transform, type Box, type Perch, type Placed, type Point } from "./core/backdrop.ts";

/// One frame's image: decorative, hidden but for the resting one.
export function frame([name, src]: [string, string]): HTMLImageElement {
  const i = Object.assign(document.createElement("img"), { src, alt: "" });
  i.setAttribute("aria-hidden", "true");
  i.dataset["frame"] = name;
  i.hidden = name !== "rest";
  return i;
}

type Bird = {
  slot: HTMLElement;
  node: HTMLElement;
  placed: Placed | null;
  land: string | null;
  moved: boolean;
  target: HTMLElement | null;
  perch: Perch | null;
  frames: Map<string, HTMLImageElement>;
  shown: string;
  blink: boolean;
  timer: ReturnType<typeof setTimeout> | null;
  next: () => number;
};

const BLINK_MS = 140;

const reduce = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;
const px = (e: Element, name: string) => Number.parseFloat(getComputedStyle(e).getPropertyValue(name)) || 0;

function scroller(e: HTMLElement): HTMLElement {
  for (let p = e.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight) return p;
  }
  return document.scrollingElement instanceof HTMLElement ? document.scrollingElement : document.documentElement;
}

function framesOf(slot: HTMLElement): HTMLImageElement[] {
  const imgs = Array.from(slot.querySelectorAll<HTMLImageElement>(":scope > img"));
  if (imgs.length) return imgs;
  let data: unknown = [];
  try {
    data = JSON.parse(slot.dataset["frames"] ?? "[]");
  } catch {
    data = [];
  }
  const pairs = Array.isArray(data) ? data.filter((p): p is [string, string] => Array.isArray(p) && typeof p[0] === "string" && typeof p[1] === "string") : [];
  return pairs.map(frame);
}

function bird(slot: HTMLElement, i: number): Bird {
  const land = slot.dataset["land"] ?? null;
  let node = slot;
  let moved = false;
  if (land !== null) {
    moved = slot.querySelector(":scope > img") !== null;
    node = document.createElement("div");
    node.className = "bd-f";
    node.style.setProperty("--lx", slot.style.getPropertyValue("--lx"));
    node.append(...framesOf(slot));
    slot.append(node);
  }
  const frames = new Map(Array.from(node.querySelectorAll<HTMLImageElement>(":scope > img")).map((f) => [f.dataset["frame"] ?? "", f]));
  return { slot, node, placed: null, land, moved, target: null, perch: null, frames, shown: "rest", blink: false, timer: null, next: blinks(i) };
}

function show(b: Bird, name: string) {
  const want = b.frames.has(name) ? name : "rest";
  if (want === b.shown) return;
  const was = b.frames.get(b.shown);
  const now = b.frames.get(want);
  if (was) was.hidden = true;
  if (now) now.hidden = false;
  b.shown = want;
}

function perchIn(t: HTMLElement, owner: string, perches: Set<HTMLElement>): HTMLElement {
  const have = Array.from(t.children).find((c): c is HTMLElement => c instanceof HTMLElement && c.classList.contains("bd-perch") && c.dataset["bdOwner"] === owner);
  if (have) return have;
  const p = document.createElement("div");
  p.className = "bd-perch";
  p.dataset["bdOwner"] = owner;
  if (getComputedStyle(t).position === "static") t.classList.add("has-perch");
  t.append(p);
  perches.add(p);
  return p;
}

function perch(b: Bird, at: Placed, target: HTMLElement, r: DOMRect): Perch {
  const tr = target.getBoundingClientRect();
  const w = b.slot.offsetWidth || 1;
  const near = px(b.slot, "--bd-hi") || w;
  const tall = near * ((b.node.offsetHeight || w) / w);
  const x = tr.left - r.left + (tr.width * px(b.slot, "--lx")) / 100;
  return { x: x - at.x, y: tr.top - r.top - tall / 2 - at.y, scale: near / w };
}

class Flock {
  readonly birds: Bird[];
  readonly landers: Bird[];
  readonly owner: string;
  readonly root: HTMLElement;
  readonly media = reduce();
  readonly perches = new Set<HTMLElement>();
  readonly shown = new Map<Element, boolean>();
  readonly resize = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.relayout()) : null;
  readonly io = typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => this.onSeen(es)) : null;
  readonly mo = new MutationObserver(() => this.onMutate());
  still = false;
  box: Box = { w: 0, h: 0 };
  left = 0;
  top = 0;
  edge = 0;
  scroll: HTMLElement = document.documentElement;
  pointer: Point | null = null;
  frameId = 0;
  laid = false;
  seen = true;
  live = true;

  readonly holder: HTMLElement;
  readonly layer: HTMLElement;

  constructor(holder: HTMLElement, layer: HTMLElement) {
    this.holder = holder;
    this.layer = layer;
    this.birds = Array.from(layer.querySelectorAll<HTMLElement>(":scope > .bd-i")).map(bird);
    this.landers = this.birds.filter((b) => b.land !== null);
    this.owner = holder.dataset["id"] ?? holder.id;
    this.root = holder.closest<HTMLElement>('[data-block="screen"]') ?? document.body;
    this.still = !!this.media?.matches;
    this.media?.addEventListener("change", this.onMedia);
    this.mo.observe(this.root, { childList: true, subtree: true });
    this.onMedia();
  }

  find(id: string): HTMLElement | null {
    return this.root.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`) ?? document.getElementById(id);
  }

  target(b: Bird): HTMLElement | null {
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
      b.placed = s.offsetParent === null ? null : { x: s.offsetLeft, y: s.offsetTop, depth: px(s, "--depth"), faces: s.dataset["faces"] ?? null, looks: [...b.frames.keys()] };
      b.target = this.target(b);
      b.perch = b.target && b.placed ? perch(b, b.placed, b.target, r) : null;
    }
    this.draw();
  }

  draw() {
    this.frameId = 0;
    if (!this.holder.isConnected) return this.stop();
    const p = this.still ? 0 : progress(this.scroll.scrollTop - this.top, this.box);
    const at = this.pointer && !this.still ? { x: this.pointer.x - this.left, y: this.pointer.y - (this.edge + this.top - this.scroll.scrollTop) } : null;
    for (const b of this.birds) if (b.placed) this.drawOne(b, b.placed, p, at);
  }

  drawOne(b: Bird, placed: Placed, p: number, at: Point | null) {
    const perched = b.perch !== null && (this.still || p >= 1);
    if (b.land !== null) {
      const into = perched && b.target ? perchIn(b.target, this.owner, this.perches) : b.slot;
      if (b.node.parentElement !== into) into.append(b.node);
    }
    const near = at && perched && b.perch ? { x: at.x - b.perch.x, y: at.y - b.perch.y } : at;
    const pz = pose(placed, this.box, perched ? 0 : p, near, perched ? null : b.perch);
    b.node.style.transform = this.still ? "" : transform(perched ? { ...pz, x: 0, y: 0, scale: 1 } : pz);
    show(b, b.blink ? "blink" : pz.frame);
  }

  mark = () => {
    if (this.live && this.seen && !this.frameId) this.frameId = requestAnimationFrame(() => (this.laid ? this.draw() : this.layout()));
  };

  relayout() {
    this.laid = false;
    this.mark();
  }

  blink(b: Bird) {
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

  awake = () => {
    this.rest();
    if (this.still || !this.seen || document.visibilityState === "hidden") return;
    for (const b of this.birds) if (b.frames.has("blink")) this.blink(b);
  };

  onPointer = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    this.pointer = { x: e.clientX, y: e.clientY };
    this.mark();
  };

  onMedia = () => {
    this.still = !!this.media?.matches;
    this.layer.toggleAttribute("data-live", !this.still);
    this.listen(!this.still);
    this.awake();
    this.relayout();
  };

  onSeen(es: IntersectionObserverEntry[]) {
    for (const e of es) this.shown.set(e.target, e.isIntersecting);
    this.seen = [...this.shown.values()].some(Boolean);
    this.awake();
    this.mark();
  }

  onMutate() {
    if (!this.holder.isConnected) return this.stop();
    if (this.landers.some((b) => (b.target ? !b.target.isConnected : this.target(b) !== null))) this.relayout();
  }

  listen(on: boolean) {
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
    const watched = [this.holder, ...this.landers.map((b) => (b.land === null ? null : this.find(b.land)))];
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
}

/// Moves the backdrop drawn first in `holder`: its items face the pointer, drift on scroll and land on their blocks; with Reduce Motion one still, landed items perched. Returns the stop.
export function backdrop(holder: HTMLElement): () => void {
  const layer = holder.querySelector<HTMLElement>(":scope > .bd");
  if (!layer) return () => {};
  const flock = new Flock(holder, layer);
  return () => flock.stop();
}
