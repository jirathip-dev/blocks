import { ticksEmpty, ticksKey, ticksName, ticksReading, ticksShown, ticksTappable } from "../../../core/kind/steps/ticks.ts";
import { toneVar } from "../../../core/text.ts";
import type { Steps, StepsTick } from "../../../gen/types.ts";
import { acts, sends, urlOf } from "../../act.ts";
import type { Ctx } from "../../ctx.ts";
import { el, h, href } from "../../dom.ts";

function marked(x: HTMLElement, i: StepsTick): HTMLElement {
  if (i.tone) x.dataset["tone"] = i.tone;
  const tv = toneVar(i.tone);
  if (tv) x.style.setProperty("--tc", tv);
  if (i.current === true) x.setAttribute("aria-current", "step");
  return x;
}

function segment(i: StepsTick, c: Ctx): HTMLElement {
  const tap = i.tap;
  if (!tap) return h("li", "", marked(el("span", "tqi"), i));
  const url = urlOf(tap);
  const x = url ? href(el("a", "tqi"), url) : acts(Object.assign(el("button", "tqi"), { type: "button" }), sends(tap));
  if (!url) x.onclick = () => c.tap(tap);
  x.title = ticksReading(i);
  marked(x, i).setAttribute("aria-label", ticksReading(i));
  return h("li", "", x);
}

function tip(box: HTMLElement, strip: HTMLElement): (at: number | null, text: string) => void {
  const t = h("small", "tqq");
  t.setAttribute("aria-hidden", "true");
  return (at, text) => {
    const seg = at == null ? null : strip.children[at];
    if (!seg) return void t.remove();
    if (!t.isConnected) box.append(t);
    t.textContent = text;
    const b = box.getBoundingClientRect();
    const s = seg.getBoundingClientRect();
    const w = t.offsetWidth;
    t.style.left = `${Math.max(0, Math.min(box.clientWidth - w, s.left - b.left - box.clientLeft + s.width / 2 - w / 2))}px`;
    t.style.top = `${s.top - b.top - box.clientTop - t.offsetHeight}px`;
  };
}

function scrub(box: HTMLElement, strip: HTMLElement, items: StepsTick[], said: string, readout: HTMLElement | null) {
  const show = tip(box, strip);
  const first = ticksShown({ items });
  let at = first;
  const go = (n: number, hint: boolean) => {
    at = n;
    const i = items[n];
    if (!i) return;
    const r = ticksReading(i);
    strip.setAttribute("aria-label", `${said}, ${r}`);
    if (readout) readout.textContent = r;
    Array.from(strip.children).forEach((s, k) => s.classList.toggle("on", k === n && hint));
    show(hint ? n : null, r);
  };
  const near = (x: number) => {
    const all = Array.from(strip.children);
    const k = all.findIndex((s) => s.getBoundingClientRect().right >= x);
    return k < 0 ? all.length - 1 : k;
  };
  strip.addEventListener("keydown", (e) => {
    const n = ticksKey(e.key, at, items.length);
    if (n == null) return;
    e.preventDefault();
    go(n, true);
  });
  strip.addEventListener("focus", () => go(at, true));
  strip.addEventListener("blur", () => go(at, false));
  strip.addEventListener("pointerdown", (e) => go(near(e.clientX), true));
  strip.addEventListener("pointermove", (e) => go(near(e.clientX), true));
  strip.addEventListener("pointerleave", () => go(document.activeElement === strip ? at : first, document.activeElement === strip));
  strip.addEventListener("pointerup", (e) => e.pointerType !== "mouse" && go(first, false));
}

function head(b: Steps, box: HTMLElement) {
  if (b.title || b.summary) box.append(h("div", "tqh", ...(b.title ? [h("span", "tqt", b.title)] : []), ...(b.summary ? [h("span", "tqs", b.summary)] : [])));
}

function strip(b: Steps, items: StepsTick[], box: HTMLElement, c: Ctx) {
  const tappable = ticksTappable(b);
  const shown = items[ticksShown(b)];
  const reading = shown ? ticksReading(shown) : "";
  const said = `${ticksName(b)}: ${items.length} segments`;
  const dense = items.length > 12 ? " dense" : "";
  const ol = h("ol", tappable ? `tqb tap${dense}` : `tqb${dense}`, ...items.map((i) => (tappable ? segment(i, c) : marked(el("li", "tqi"), i))));
  box.append(ol);
  if (tappable) return void ol.setAttribute("aria-label", said);
  ol.tabIndex = 0;
  ol.setAttribute("aria-label", `${said}, ${reading}`);
  const readout = b.compact === true ? null : h("p", "tqr", reading);
  if (readout) {
    readout.setAttribute("aria-live", "polite");
    box.append(readout);
  }
  scrub(box, ol, items, said, readout);
}

export function ticks(b: Steps, c: Ctx): HTMLElement {
  const compact = b.compact === true;
  const box = el("div", compact ? "tqk cmp" : "tqk as-surface");
  head(b, box);
  const items = b.items ?? [];
  if (!items.length) {
    if (!compact) box.append(h("p", "empty", ticksEmpty(b)));
    return box;
  }
  strip(b, items, box, c);
  if (b.from || b.to) box.append(h("div", "tqf", h("span", "", b.from ?? ""), h("span", "", b.to ?? "")));
  return box;
}
