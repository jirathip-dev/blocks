import { emojiFound, emojiName, quickEmoji } from "./core/kind/emoji.ts";

const hidden = <E extends Element>(e: E): E => (e.setAttribute("aria-hidden", "true"), e);
const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, ...kids: (Node | string)[]) => {
  const e = document.createElement(tag);
  e.className = cls;
  e.append(...kids);
  return e;
};

/// Runs `go` on a right-click or a 500 ms press on `e`, once its pointer is let go so the release does not close what `go` opens; a keyboard's context menu runs it at once.
export function held(e: HTMLElement, go: () => void): void {
  let wait: ReturnType<typeof setTimeout> | undefined;
  let at = [0, 0];
  let down = false;
  let due = false;
  const stop = () => clearTimeout(wait);
  const off = () => ((down = false), (due = false), stop());
  e.addEventListener("contextmenu", (x) => {
    x.preventDefault();
    stop();
    if (down) due = true;
    else go();
  });
  e.addEventListener("pointerdown", (x) => {
    [down, due, at] = [true, false, [x.clientX, x.clientY]];
    stop();
    if (x.button === 0) wait = setTimeout(() => (due = true), 500);
  });
  e.addEventListener("pointermove", (x) => Math.hypot(x.clientX - (at[0] ?? 0), x.clientY - (at[1] ?? 0)) > 10 && stop());
  e.addEventListener("pointerup", () => {
    const run = due;
    off();
    if (run) go();
  });
  for (const k of ["pointercancel", "pointerleave"]) e.addEventListener(k, off);
}

const NS = "http://www.w3.org/2000/svg";
const icon = (cls: string, paths: string[]): Element => {
  const s = document.createElementNS(NS, "svg");
  for (const [k, v] of Object.entries({ viewBox: "0 0 24 24", class: cls, "aria-hidden": "true" })) s.setAttribute(k, v);
  for (const d of paths) {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    s.append(p);
  }
  return s;
};
export const smileyPlus = (): Element => icon("rxi", ["M14.5 3.3A9 9 0 1 0 20.7 9.5", "M8.5 14.5a4.5 4.5 0 0 0 7 0", "M9 9.5h.01", "M15 9.5h.01", "M19 2v6", "M16 5h6"]);

const emojiButton = (e: string, cls: string, mine: boolean) => {
  const x = Object.assign(h("button", cls, e), { type: "button" });
  x.setAttribute("aria-label", `${e} ${emojiName(e)}`.trim());
  if (mine) x.classList.add("mine");
  return x;
};

const COLS = 8;
const STEPS: Record<string, (at: number, n: number) => number> = {
  ArrowRight: (at, n) => Math.min(at + 1, n - 1),
  ArrowLeft: (at) => Math.max(at - 1, 0),
  ArrowDown: (at, n) => (at + COLS < n ? at + COLS : at),
  ArrowUp: (at) => (at - COLS >= 0 ? at - COLS : at),
  Home: () => 0,
  End: (_, n) => n - 1,
};

function grid(name: string, all: readonly (readonly [string, string])[], pick: (e: string) => void): HTMLElement[] {
  const head = h("p", "rxgh", name);
  head.id = `rxg-${name.replace(/\W+/g, "-")}-${Math.random().toString(36).slice(2, 8)}`;
  const g = h("div", "rxg");
  g.setAttribute("role", "grid");
  g.setAttribute("aria-labelledby", head.id);
  const cells = all.map(([e], i) => {
    const x = emojiButton(e, "rxk", false);
    x.tabIndex = i === 0 ? 0 : -1;
    x.onclick = () => pick(e);
    return x;
  });
  for (let i = 0; i < cells.length; i += COLS) {
    const r = h("div", "rxgr");
    r.setAttribute("role", "row");
    r.append(
      ...cells.slice(i, i + COLS).map((x) => {
        const cell = h("span", "rxgc", x);
        cell.setAttribute("role", "gridcell");
        return cell;
      }),
    );
    g.append(r);
  }
  g.addEventListener("keydown", (k) => {
    const step = STEPS[k.key];
    const at = cells.findIndex((x) => x === document.activeElement);
    if (!step || at < 0) return;
    k.preventDefault();
    const to = cells[step(at, cells.length)];
    for (const x of cells) x.tabIndex = x === to ? 0 : -1;
    to?.focus();
  });
  return [head, g];
}

/// What the picker asks of its message: whether an emoji is mine, and what picking one does.
export type Picks = { mine: (e: string) => boolean; pick: (e: string) => void };

/// Opens the reaction picker in `home` beside `opener`: a popover on a wide screen, a bottom sheet on a phone; Esc or a tap outside closes it and gives `opener` the focus back.
export function picker(home: HTMLElement, opener: HTMLElement, r: Picks): void {
  if (home.querySelector(":scope > .rxp")) return;
  const pop = Object.assign(h("div", "rxp"), { popover: "auto" });
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", "Add reaction");
  const pick = (e: string) => {
    pop.hidePopover();
    if (!r.mine(e)) r.pick(e);
  };
  const close = Object.assign(h("button", "rxx", "×"), { type: "button" });
  close.setAttribute("aria-label", "Close");
  close.onclick = () => pop.hidePopover();
  const quick = h("div", "rxq");
  quick.setAttribute("role", "group");
  quick.setAttribute("aria-label", "Quick reactions");
  quick.append(
    ...quickEmoji.map((e) => {
      const x = emojiButton(e, "rxk", r.mine(e));
      x.replaceChildren(h("span", "rxqd", e));
      x.setAttribute("aria-pressed", String(r.mine(e)));
      x.onclick = () => pick(e);
      return x;
    }),
  );
  const input = Object.assign(h("input", ""), { type: "search", placeholder: "Search emoji" });
  input.setAttribute("aria-label", "Search emoji");
  const groups = h("div", "rxgs");
  const fill = () => {
    const found = emojiFound(input.value);
    groups.replaceChildren(...(found.length ? found.flatMap((g) => grid(g.name, g.emoji, pick)) : [h("p", "rxgh", "No emoji found")]));
  };
  input.addEventListener("input", fill);
  input.addEventListener("keydown", (k) => {
    if (k.key !== "Enter") return;
    k.preventDefault();
    const first = emojiFound(input.value)[0]?.emoji[0]?.[0];
    if (first) pick(first);
  });
  fill();
  pop.append(hidden(h("span", "rxgrip")), h("div", "rxph", h("span", "rxt", "Add reaction"), close), quick, h("label", "rxs", icon("rxi rxsi", ["M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13", "M15.5 15.5 20 20"]), input), groups);
  home.append(pop);
  opener.setAttribute("aria-expanded", "true");
  pop.addEventListener("toggle", () => {
    if (pop.matches(":popover-open")) return;
    opener.setAttribute("aria-expanded", "false");
    pop.remove();
    if (opener.isConnected) opener.focus();
  });
  pop.showPopover();
  if (!matchMedia("(max-width: 600px)").matches) {
    const a = opener.getBoundingClientRect();
    const { width: w, height: t } = pop.getBoundingClientRect();
    pop.style.top = `${Math.max(0, Math.min(a.bottom, innerHeight - t))}px`;
    pop.style.left = `${Math.max(0, Math.min(a.left, innerWidth - w))}px`;
  }
  input.focus();
}

