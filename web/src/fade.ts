import { observePins } from "./pin.ts";
import { bottomGap, FADE_EPS, fadeEdge, FOLLOW_NEAR, followStep, type FollowState } from "./core/tree.ts";

type Axis = "x" | "y" | "xy";
type FadeOpts = { host?: HTMLElement; table?: HTMLTableElement };
type FollowView = { show: boolean; unread: boolean };
type FollowOpts = { at?: string | null | undefined; held?: { top: number; following: boolean } | undefined; onChange: (view: FollowView) => void };
type Anchor = { el: HTMLElement; top: number };

function reducedMotion(): boolean {
  return !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/// Returns whether a scroll event on `el` matches an in-flight programmatic follow pin.
export function isPinning(el: HTMLElement | null): boolean {
  const raw = el?.dataset["pinning"];
  if (!el || raw == null) return false;
  return Math.abs(el.scrollTop - Number(raw)) <= FADE_EPS;
}

function isTableCtrl(cell: HTMLTableCellElement | undefined): boolean {
  return !!cell && (cell.classList.contains("tbg") || cell.classList.contains("tbc"));
}

function pinnedStartWidth(cells: HTMLTableCellElement[]): number {
  let width = 0;
  let stuckLead = true;
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    if (!cell) continue;
    const sticky = (cell.classList.contains("pin-s") && !cell.classList.contains("pin-off")) || (stuckLead && (i === 0 || isTableCtrl(cell) || isTableCtrl(cells[i - 1])));
    if (sticky) width += cell.offsetWidth;
    else stuckLead = false;
  }
  return width;
}

function pinnedEndWidth(cells: HTMLTableCellElement[]): number {
  let width = 0;
  for (let i = cells.length - 1; i >= 0; i--) {
    const cell = cells[i];
    if (!cell || !cell.classList.contains("pin-e") || cell.classList.contains("pin-off")) break;
    width += cell.offsetWidth;
  }
  return width;
}

function tableSeams(table: HTMLTableElement, host: HTMLElement): void {
  const row = table.tHead?.rows.item(table.tHead.rows.length - 1) ?? table.tBodies.item(0)?.rows.item(0);
  const cells = row ? Array.from(row.cells) : [];
  host.style.setProperty("--tb-pin-s", `${pinnedStartWidth(cells)}px`);
  host.style.setProperty("--tb-pin-e", `${pinnedEndWidth(cells)}px`);
  host.style.setProperty("--tb-head-h", `${table.tHead?.offsetHeight ?? 0}px`);
  host.style.setProperty("--tb-foot-h", `${table.tFoot?.offsetHeight ?? 0}px`);
}

/// Tracks overflow on `el` and keeps `data-fade-x` and `data-fade-y` synchronized.
export function scrollFade(el: HTMLElement, axis: Axis, opts?: FadeOpts): () => void {
  const target = opts?.host ?? el;
  let live = true;
  const update = () => {
    if (!live || !el.isConnected || (el.clientWidth === 0 && el.clientHeight === 0)) return;
    if (axis === "x" || axis === "xy") {
      const edge = fadeEdge(el.scrollLeft, el.clientWidth, el.scrollWidth);
      el.dataset["fadeX"] = edge;
      if (target !== el) target.dataset["fadeX"] = edge;
    }
    if (axis === "y" || axis === "xy") {
      const edge = fadeEdge(el.scrollTop, el.clientHeight, el.scrollHeight);
      el.dataset["fadeY"] = edge;
      if (target !== el) target.dataset["fadeY"] = edge;
    }
    if (opts?.table && opts.host) tableSeams(opts.table, opts.host);
  };
  el.addEventListener("scroll", update, { passive: true });
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
  ro?.observe(el);
  if (opts?.table) ro?.observe(opts.table);
  const mo = typeof MutationObserver === "function" ? new MutationObserver(update) : null;
  mo?.observe(el, { childList: true });
  update();
  if (!el.isConnected) queueMicrotask(update);
  return () => {
    live = false;
    el.removeEventListener("scroll", update);
    ro?.disconnect();
    mo?.disconnect();
  };
}

/// Wraps a table scroll container in a positioned frame with inner-seam and vertical fade overlays.
export function tableFrame(tbw: HTMLElement, table: HTMLTableElement): { frame: HTMLElement; stop: () => void } {
  const frame = document.createElement("div");
  frame.className = "tb-frame";
  frame.append(tbw);
  for (const edge of ["s", "e", "t", "b"]) {
    const fade = document.createElement("i");
    fade.className = `tb-fade ${edge}`;
    fade.setAttribute("aria-hidden", "true");
    frame.append(fade);
  }
  return { frame, stop: scrollFade(tbw, "xy", { host: frame, table }) };
}

/// Wires the edge fades, and the pin seams when `pins`, on an already drawn `.tb-frame`.
export function frameFades(frame: HTMLElement | null | undefined, pins: boolean): (() => void) | undefined {
  const wrap = frame?.querySelector<HTMLElement>(".tbw"), t = wrap?.querySelector("table");
  if (!frame || !wrap || !t) return undefined;
  const stopFade = scrollFade(wrap, "xy", { host: frame, table: t });
  const stopPins = pins ? observePins(wrap, t) : undefined;
  return () => (stopFade(), stopPins?.());
}

function visibleAnchor(scroller: HTMLElement): Anchor | null {
  if (typeof scroller.getBoundingClientRect !== "function") return null;
  const edge = scroller.getBoundingClientRect().top;
  let fallback: Anchor | null = null;
  for (const child of Array.from(scroller.children)) {
    if (!(child instanceof HTMLElement) || child.hidden || typeof child.getBoundingClientRect !== "function") continue;
    const rect = child.getBoundingClientRect();
    if (rect.height <= 0) continue;
    const rel = rect.top - edge;
    if (rel >= -1) return { el: child, top: rel };
    if (!fallback && rect.bottom > edge + 1) fallback = { el: child, top: rel };
  }
  return fallback;
}

function pinBottom(scroller: HTMLElement, smooth: boolean): boolean {
  const target = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
  if (Math.abs(scroller.scrollTop - target) <= 1) {
    delete scroller.dataset["pinning"];
    return false;
  }
  scroller.dataset["pinning"] = String(Math.round(target));
  if (smooth && !reducedMotion() && typeof scroller.scrollTo === "function") {
    scroller.scrollTo({ top: target, behavior: "smooth" });
  } else {
    scroller.scrollTop = target;
  }
  return true;
}

function adjustAnchor(scroller: HTMLElement, anchor: Anchor | null): Anchor | null {
  if (typeof scroller.getBoundingClientRect !== "function") return null;
  if (!anchor || !anchor.el.isConnected || typeof anchor.el.getBoundingClientRect !== "function") return visibleAnchor(scroller);
  const now = anchor.el.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
  const delta = now - anchor.top;
  if (Math.abs(delta) >= 1) scroller.scrollTop += delta;
  return visibleAnchor(scroller);
}

function followEvents(
  screenEl: HTMLElement,
  scroller: HTMLElement,
  handlers: { onGrowth: (arrived: boolean) => void; onScroll: () => void; cancelJump: () => void; jump: () => void },
): () => void {
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => handlers.onGrowth(false)) : null;
  const observeKids = () => {
    if (!ro) return;
    for (const child of Array.from(scroller.children)) ro.observe(child);
  };
  ro?.observe(scroller);
  observeKids();
  const mo =
    typeof MutationObserver === "function"
      ? new MutationObserver((records) => {
          observeKids();
          handlers.onGrowth(records.some((r) => r.type === "characterData" || r.addedNodes.length > 0));
        })
      : null;
  mo?.observe(scroller, { childList: true, subtree: true, characterData: true });
  scroller.addEventListener("scroll", handlers.onScroll, { passive: true });
  scroller.addEventListener("wheel", handlers.cancelJump, { passive: true });
  scroller.addEventListener("touchstart", handlers.cancelJump, { passive: true });
  scroller.addEventListener("pointerdown", handlers.cancelJump, { passive: true });
  screenEl.addEventListener("blocks-sent", handlers.jump);
  return () => {
    ro?.disconnect();
    mo?.disconnect();
    scroller.removeEventListener("scroll", handlers.onScroll);
    scroller.removeEventListener("wheel", handlers.cancelJump);
    scroller.removeEventListener("touchstart", handlers.cancelJump);
    scroller.removeEventListener("pointerdown", handlers.cancelJump);
    screenEl.removeEventListener("blocks-sent", handlers.jump);
  };
}

type FollowCtx = {
  scroller: HTMLElement;
  onChange: (view: FollowView) => void;
  state: FollowState;
  jumping: boolean;
  anchor: Anchor | null;
  lastHeight: number;
  lastScrollTop: number;
  lastView: FollowView;
};

function emitFollow(ctx: FollowCtx): void {
  ctx.scroller.dataset["following"] = ctx.state.following ? "1" : "0";
  const show = !ctx.state.following && ctx.scroller.scrollHeight - ctx.scroller.clientHeight > FADE_EPS;
  const unread = show && ctx.state.unread;
  if (show === ctx.lastView.show && unread === ctx.lastView.unread) return;
  ctx.lastView = { show, unread };
  ctx.onChange(ctx.lastView);
}

function followGrowth(ctx: FollowCtx, arrived: boolean): void {
  const { scroller } = ctx;
  const grew = scroller.scrollHeight > ctx.lastHeight + 1;
  if (ctx.state.following) {
    if (!pinBottom(scroller, false)) ctx.jumping = false;
  } else {
    ctx.anchor = adjustAnchor(scroller, ctx.anchor);
    if (arrived && (grew || scroller.scrollHeight - scroller.clientHeight > FADE_EPS)) ctx.state = followStep(ctx.state, "arrive");
  }
  ctx.lastScrollTop = scroller.scrollTop;
  ctx.lastHeight = scroller.scrollHeight;
  emitFollow(ctx);
}

function followScroll(ctx: FollowCtx): void {
  const { scroller } = ctx;
  const gap = bottomGap(scroller.scrollTop, scroller.clientHeight, scroller.scrollHeight);
  if (isPinning(scroller)) {
    delete scroller.dataset["pinning"];
    ctx.jumping = false;
    ctx.lastScrollTop = scroller.scrollTop;
    return emitFollow(ctx);
  }
  if (ctx.jumping) {
    if (gap <= FOLLOW_NEAR) {
      ctx.jumping = false;
      delete scroller.dataset["pinning"];
      ctx.state = followStep(ctx.state, "jump");
      ctx.lastScrollTop = scroller.scrollTop;
      emitFollow(ctx);
    }
    return;
  }
  delete scroller.dataset["pinning"];
  const moved = Math.abs(scroller.scrollTop - ctx.lastScrollTop) > 1;
  if (!moved && ctx.state.following && scroller.scrollHeight > ctx.lastHeight + 1) {
    pinBottom(scroller, false);
    ctx.lastScrollTop = scroller.scrollTop;
    ctx.lastHeight = scroller.scrollHeight;
    return emitFollow(ctx);
  }
  if (moved || !ctx.state.following || gap <= FOLLOW_NEAR) ctx.state = followStep(ctx.state, "scroll", gap);
  if (ctx.state.following) ctx.anchor = null;
  else if (!ctx.anchor || moved) ctx.anchor = visibleAnchor(scroller);
  ctx.lastScrollTop = scroller.scrollTop;
  ctx.lastHeight = scroller.scrollHeight;
  emitFollow(ctx);
}

/// Wires jump-free bottom-anchored streaming follow on a screen viewport.
export function scrollFollow(screenEl: HTMLElement, scroller: HTMLElement, opts: FollowOpts): { jump: () => void; stop: () => void } {
  const opened = !!opts.at && !!screenEl.querySelector(".msg.lit");
  const ctx: FollowCtx = {
    scroller,
    onChange: opts.onChange,
    state: { following: opts.held ? opts.held.following : !opened, unread: false },
    jumping: false,
    anchor: null,
    lastHeight: scroller.scrollHeight,
    lastScrollTop: scroller.scrollTop,
    lastView: { show: false, unread: false },
  };
  const cancelJump = () => {
    if (!ctx.jumping) return;
    ctx.jumping = false;
    delete scroller.dataset["pinning"];
  };
  const jump = () => {
    ctx.state = followStep(ctx.state, "jump");
    ctx.jumping = !reducedMotion();
    ctx.anchor = null;
    emitFollow(ctx);
    if (!pinBottom(scroller, true)) ctx.jumping = false;
    ctx.lastScrollTop = scroller.scrollTop;
  };
  const stop = followEvents(screenEl, scroller, {
    onGrowth: (arrived) => followGrowth(ctx, arrived),
    onScroll: () => followScroll(ctx),
    cancelJump,
    jump,
  });
  const held = opts.held;
  if (held && !held.following) queueMicrotask(() => ((scroller.scrollTop = held.top), (ctx.lastScrollTop = scroller.scrollTop), (ctx.anchor = visibleAnchor(scroller))));
  else if (ctx.state.following) pinBottom(scroller, false);
  else ctx.anchor = visibleAnchor(scroller);
  ctx.lastScrollTop = scroller.scrollTop;
  emitFollow(ctx);
  return { jump, stop };
}
