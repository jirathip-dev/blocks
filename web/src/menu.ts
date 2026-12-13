const MOVES: Record<string, (at: number, last: number) => number> = {
  ArrowDown: (at, last) => (at >= last ? 0 : at + 1),
  ArrowUp: (at, last) => (at <= 0 ? last : at - 1),
  Home: () => 0,
  End: (_, last) => last,
};

/// The private id of the popover of the menu `name` on `screen`.
export const popoverId = (screen: string, name: string) => `m-${screen}-${name}`.replace(/[^\w-]/g, "-");

/// Moves the focus among the items of the menu `box` on the arrow, Home and End keys.
export function arrows(box: HTMLElement): (e: KeyboardEvent) => void {
  return (e) => {
    const move = MOVES[e.key];
    const all = Array.from(box.querySelectorAll<HTMLElement>("[role=menuitem], [role=menuitemradio]")).filter((x) => !x.matches(":disabled"));
    if (!move || !all.length) return;
    e.preventDefault();
    all[move(all.findIndex((x) => x === document.activeElement), all.length - 1)]?.focus();
  };
}

/// Brings a drawn menu to life: `aria-expanded`, focus on open, the arrow keys, and closing on a pick before the entry runs; returns what stops it.
export function wired(button: HTMLElement, popover: HTMLElement): () => void {
  const items = () => Array.from(popover.querySelectorAll<HTMLElement>("[role=menuitem], [role=menuitemradio]")).filter((e) => !e.matches(":disabled"));
  const toggled = () => {
    const open = popover.matches(":popover-open");
    button.setAttribute("aria-expanded", String(open));
    if (open) items()[0]?.focus();
  };
  const opens = (e: KeyboardEvent) => {
    if (e.key !== "ArrowDown" || popover.matches(":popover-open")) return;
    e.preventDefault();
    popover.showPopover();
  };
  const moves = arrows(popover);
  const keys = (e: KeyboardEvent) => {
    if (e.key === "Escape" && popover.matches(":popover-open")) {
      e.preventDefault();
      e.stopPropagation();
      popover.hidePopover();
      button.focus();
      return;
    }
    moves(e);
  };
  const picks = (e: Event) => {
    if (!(e.target instanceof Element) || !e.target.closest("[role=menuitem], [role=menuitemradio]")) return;
    popover.hidePopover();
    button.focus();
  };
  popover.addEventListener("toggle", toggled);
  popover.addEventListener("keydown", keys);
  popover.addEventListener("click", picks, true);
  button.addEventListener("keydown", opens);
  return () => {
    popover.removeEventListener("toggle", toggled);
    popover.removeEventListener("keydown", keys);
    popover.removeEventListener("click", picks, true);
    button.removeEventListener("keydown", opens);
  };
}

/// Opens a badge's preview `pop` while a mouse rests on `button` or on it, keeps it open once the badge is clicked, and mirrors it in `aria-expanded`; returns what stops it.
export function peek(button: HTMLElement, pop: HTMLElement): () => void {
  let hovered = false;
  const open = () => pop.matches(":popover-open");
  const enter = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || open()) return;
    hovered = true;
    pop.showPopover({ source: button });
  };
  const leave = (e: PointerEvent) => {
    const to = e.relatedTarget;
    if (e.pointerType !== "mouse" || !hovered || (to instanceof Node && (button.contains(to) || pop.contains(to)))) return;
    pop.hidePopover();
  };
  const pin = (e: Event) => {
    if (!hovered || !open()) return;
    hovered = false;
    e.preventDefault();
  };
  const toggled = () => {
    if (!open()) hovered = false;
    button.setAttribute("aria-expanded", String(open()));
  };
  button.addEventListener("pointerenter", enter);
  button.addEventListener("pointerleave", leave);
  button.addEventListener("click", pin);
  pop.addEventListener("pointerleave", leave);
  pop.addEventListener("toggle", toggled);
  return () => {
    button.removeEventListener("pointerenter", enter);
    button.removeEventListener("pointerleave", leave);
    button.removeEventListener("click", pin);
    pop.removeEventListener("pointerleave", leave);
    pop.removeEventListener("toggle", toggled);
  };
}
