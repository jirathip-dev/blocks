import type { HoverDismiss } from "./gen/types.ts";
import { hovering, panel, placed } from "./hover.ts";
import { popoverId } from "./menu.ts";

const tipPanel = (screen: string, key: string, said: string, dismiss: HoverDismiss | null | undefined) => ({
  id: popoverId(screen, `tip-${key}`),
  popover: dismiss?.tap_outside === false ? "manual" : "auto",
  role: "dialog",
  "aria-label": said,
});

const px = (e: Element, name: string) => parseFloat(getComputedStyle(e).getPropertyValue(name)) || 0;

function place(anchor: HTMLElement, pop: HTMLElement): void {
  const r = anchor.getBoundingClientRect();
  const rtl = getComputedStyle(anchor).direction === "rtl";
  const w = pop.offsetWidth, gap = px(pop, "--s3"), mid = r.left + r.width / 2;
  const p = placed({ x: r.left, y: r.top, w: r.width, h: r.height }, w, pop.offsetHeight, innerWidth, innerHeight, null, rtl, px(pop, "--s2"), gap);
  const x = Math.max(gap, Math.min(mid - w / 2, innerWidth - gap - w));
  const edge = px(pop, "--radius") + px(pop, "--s2");
  pop.style.setProperty("translate", `${x}px ${p.y}px`);
  pop.style.setProperty("--tp-at", `${Math.max(edge, Math.min(mid - x, w - edge))}px`);
  pop.dataset["side"] = p.side;
}

function tipping(anchor: HTMLElement, pop: HTMLElement, after: number | null | undefined): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let was = false;
  const open = () => pop.matches(":popover-open");
  const sized = new ResizeObserver(() => open() && place(anchor, pop));
  const pressed = () => void (was = open());
  const tapped = () => {
    const shut = was;
    was = false;
    if (shut) return void (open() && pop.hidePopover());
    if (!open()) pop.showPopover();
  };
  const keyed = (e: KeyboardEvent) => {
    if (e.target !== anchor || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    pressed();
    tapped();
  };
  const toggled = () => {
    const now = open();
    anchor.setAttribute("aria-expanded", String(now));
    clearTimeout(timer);
    if (!now) return sized.disconnect();
    place(anchor, pop);
    sized.observe(pop);
    if (after != null) timer = setTimeout(() => open() && pop.hidePopover(), after);
  };
  const keys = (e: Event) => e instanceof KeyboardEvent && keyed(e);
  anchor.setAttribute("aria-expanded", "false");
  anchor.addEventListener("pointerdown", pressed);
  anchor.addEventListener("click", tapped);
  anchor.addEventListener("keydown", keys);
  pop.addEventListener("toggle", toggled);
  return () => {
    clearTimeout(timer);
    sized.disconnect();
    anchor.removeEventListener("pointerdown", pressed);
    anchor.removeEventListener("click", tapped);
    anchor.removeEventListener("keydown", keys);
    pop.removeEventListener("toggle", toggled);
  };
}

/// A hover card's floating panel: a tip's arrowed callout when `tap`, else the hover panel; its class, its marker's class and its attributes.
export const shell = (tap: boolean, key: string, screen: string, said: string, dismiss: HoverDismiss | null | undefined) =>
  tap
    ? { cls: "tpc as-surface", mark: "tpw", at: tipPanel(screen, key, said, dismiss) }
    : { cls: "hvc as-surface", mark: "hvg", at: panel(screen, key, said) };

/// Brings a hover card to life: tipping, folding after `after` ms, when `tap`, else hovering; returns what stops it.
export const alive = (tap: boolean, trigger: HTMLElement, pop: HTMLElement, after: number | null | undefined, o: Parameters<typeof hovering>[2]): (() => void) =>
  tap ? tipping(trigger, pop, after) : hovering(trigger, pop, o);
