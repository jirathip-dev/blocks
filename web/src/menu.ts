const MOVES: Record<string, (at: number, last: number) => number> = {
  ArrowDown: (at, last) => (at >= last ? 0 : at + 1),
  ArrowUp: (at, last) => (at <= 0 ? last : at - 1),
  Home: () => 0,
  End: (_, last) => last,
};

/// The private id of the popover of the menu `name` on `screen`.
export const popoverId = (screen: string, name: string) => `m-${screen}-${name}`.replace(/[^\w-]/g, "-");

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
  const moves = (e: KeyboardEvent) => {
    const move = MOVES[e.key];
    const all = items();
    if (!move || !all.length) return;
    e.preventDefault();
    all[move(all.findIndex((x) => x === document.activeElement), all.length - 1)]?.focus();
  };
  const picks = (e: Event) => {
    if (!(e.target instanceof Element) || !e.target.closest("[role=menuitem], [role=menuitemradio]")) return;
    popover.hidePopover();
    button.focus();
  };
  popover.addEventListener("toggle", toggled);
  popover.addEventListener("keydown", moves);
  popover.addEventListener("click", picks, true);
  button.addEventListener("keydown", opens);
  return () => {
    popover.removeEventListener("toggle", toggled);
    popover.removeEventListener("keydown", moves);
    popover.removeEventListener("click", picks, true);
    button.removeEventListener("keydown", opens);
  };
}
