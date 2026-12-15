import type { Media } from "./gen/types.ts";

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, ...kids: (Node | string)[]) => {
  const e = document.createElement(tag);
  e.className = cls;
  e.append(...kids);
  return e;
};

const SWIPE = 80;
const shown = new WeakMap<Element, Media>();

const button = (cls: string, glyph: string, label: string) => {
  const b = Object.assign(el("button", cls, glyph), { type: "button" });
  b.setAttribute("aria-label", label);
  return b;
};

/// Marks `o` as the opener of picture `m`, one of the set `full` steps through.
export const opens = (o: Element, m: Media) => void shown.set(o, m);

/// The figure `f` of picture `m` with its picture in a button that opens it full screen.
export function openable(f: HTMLElement, m: Media): HTMLElement {
  const pic = f.firstElementChild;
  if (!pic) return f;
  const o = button("mfo", "", `Open full screen: ${m.alt}`);
  opens(o, m);
  f.prepend(o);
  o.append(pic);
  o.onclick = () => full(o);
  return f;
}

/// Shows the picture behind opener `from` full screen over the page: close by Esc, ✕ or a swipe down, step through the openable pictures beside it.
export function full(from: HTMLElement): HTMLDialogElement {
  const root = from.closest("[data-place]") ?? document;
  const set = Array.from(root.querySelectorAll(".mfo")).filter((e) => shown.has(e));
  if (!set.includes(from)) set.push(from);
  let at = set.indexOf(from);
  const d = el("dialog", "mfv");
  const img = el("img", "mfi");
  const cap = el("p", "mfc");
  const x = button("mfx", "✕", "Close");
  const prev = button("mfp", "‹", "Previous");
  const next = button("mfn", "›", "Next");
  const go = (to: number) => {
    const e = set[to];
    const m = e && shown.get(e);
    if (!m) return;
    at = to;
    Object.assign(img, { src: m.src, alt: m.alt });
    cap.textContent = m.caption ?? "";
    cap.hidden = !m.caption;
    d.setAttribute("aria-label", m.alt);
    prev.disabled = at === 0;
    next.disabled = at === set.length - 1;
  };
  d.append(img, cap, x, ...(set.length > 1 ? [prev, next] : []));
  x.onclick = () => d.close();
  prev.onclick = () => go(at - 1);
  next.onclick = () => go(at + 1);
  d.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") go(at - 1);
    else if (e.key === "ArrowRight") go(at + 1);
  });
  let y: number | null = null;
  d.addEventListener("pointerdown", (e) => (y = e.pointerType === "mouse" ? null : e.clientY));
  d.addEventListener("pointerup", (e) => {
    if (y !== null && e.clientY - y > SWIPE) d.close();
    y = null;
  });
  d.addEventListener("pointercancel", () => (y = null));
  d.addEventListener("close", () => {
    d.remove();
    const back = set[at];
    if (back instanceof HTMLElement) back.focus();
  });
  go(at);
  document.body.append(d);
  d.showModal();
  x.focus();
  return d;
}
