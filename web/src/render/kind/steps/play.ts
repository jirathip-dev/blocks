import { type At, isStory, type Story, storyAt, storyHeld, storyHidden, storyLine, storyLit, storyMoods, storyNext } from "../../../core/kind/steps/play.ts";
import type { Steps } from "../../../gen/types.ts";
import { scrollFade } from "../../../fade.ts";
import { once } from "../../../motion.ts";
import { calm, onScreen, SEEN } from "../../../paging.ts";
import { kids } from "../../block.ts";
import type { Ctx } from "../../ctx.ts";
import { btn, el, h } from "../../dom.ts";

const OWN = "button, a, input, select, textarea, [tabindex]";

type Parts = { s: HTMLElement; chips: HTMLElement[]; group: HTMLElement; pause: HTMLElement; line: HTMLElement; stage: HTMLElement; caps: HTMLElement[] };
type Run = { at: At; timer: ReturnType<typeof setTimeout> | undefined; playing: boolean; started: boolean; seen: boolean; stopped: boolean };

function parts(b: Story, c: Ctx): Parts {
  const s = el("section", "sty");
  s.setAttribute("role", "region");
  const chips = b.stories.map((x) => {
    const chip = btn(x.label, "", undefined, undefined, "as-chip-label");
    chip.setAttribute("role", "radio");
    return chip;
  });
  const group = h("div", "chips across sty-c", ...chips);
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-label", "Story");
  scrollFade(group, "x");
  const pause = btn("Play", "sty-p");
  pause.setAttribute("aria-label", "Play demo");
  const line = h("p", "m sty-l");
  line.setAttribute("aria-live", "off");
  const stage = h("div", "sty-s", ...kids(b.blocks ?? [], c));
  const caps = (b.captions ?? []).map((x) => {
    const cap = btn(x.title, "pick oc-card", undefined, undefined, "oc-l");
    if (x.subtitle) cap.append(h("small", "oc-s", x.subtitle));
    return cap;
  });
  if (b.title) s.append(h("div", "sh as-section-label", b.title));
  s.append(h("div", "sty-h", group, pause), line, stage);
  if (caps.length) {
    const list = h("ol", "oc sty-k", ...caps.map((x) => h("li", "", x)));
    list.setAttribute("aria-label", "Captions");
    s.append(list);
  }
  return { s, chips, group, pause, line, stage, caps };
}

function paint(b: Story, d: Parts, at: At): void {
  d.chips.forEach((x, i) => {
    const on = i === at[0];
    x.className = on ? "on as-tint" : "";
    x.setAttribute("aria-checked", String(on));
    x.tabIndex = on ? 0 : -1;
  });
  const lit = storyLit(b, at[1]);
  d.caps.forEach((x, i) => (i === lit ? x.setAttribute("aria-current", "step") : x.removeAttribute("aria-current")));
  d.line.textContent = storyLine(b, at);
}

const byId = (s: HTMLElement, id: string) => [...(s.closest("[data-block=screen]") ?? s).querySelectorAll<HTMLElement>("[data-block][data-id]")].find((e) => e.dataset["id"] === id);

function moods(b: Story, s: HTMLElement, at: At): void {
  for (const [id, mood] of storyMoods(b, at)) {
    const e = byId(s, id);
    if (mood === null) e?.removeAttribute("data-mood");
    else e?.setAttribute("data-mood", mood);
  }
}

function go(b: Story, d: Parts, r: Run, next: At): void {
  const was = storyHidden(b, r.at);
  r.at = next;
  paint(b, d, next);
  d.s.dispatchEvent(new CustomEvent("field", { bubbles: true, detail: { name: b.id, value: storyHeld(b, next) } }));
  moods(b, d.s, next);
  if (calm(d.s)) return;
  const now = storyHidden(b, next);
  const rising = [...was].filter((id) => !now.has(id)).flatMap((id) => byId(d.s, id) ?? []);
  for (const e of rising) if (!rising.some((p) => p !== e && p.contains(e))) once(e, "sty-in");
}

function tick(b: Story, d: Parts, r: Run): void {
  clearTimeout(r.timer);
  r.timer = undefined;
  if (!r.playing || !r.seen) return;
  const hold = b.stories[r.at[0]]?.steps[r.at[1] - 1]?.hold ?? 2000;
  r.timer = setTimeout(() => {
    const next = storyNext(b, r.at);
    if (next) go(b, d, r, next);
    else play(b, d, r, false);
    tick(b, d, r);
  }, hold);
}

function play(b: Story, d: Parts, r: Run, on: boolean): void {
  r.playing = on;
  d.pause.firstElementChild?.replaceChildren(on ? "Pause" : "Play");
  d.pause.setAttribute("aria-label", on ? "Pause demo" : "Play demo");
  d.line.setAttribute("aria-live", on ? "off" : "polite");
  if (on && !r.started) {
    r.started = true;
    go(b, d, r, [0, 1]);
  }
  tick(b, d, r);
}

function wire(b: Story, d: Parts, r: Run): void {
  const user = (e: Event) => {
    if (e.target instanceof Node && d.pause.contains(e.target)) return;
    r.stopped = true;
    if (r.playing) play(b, d, r, false);
    d.line.setAttribute("aria-live", "polite");
  };
  for (const t of ["pointerdown", "keydown", "focusin"]) d.s.addEventListener(t, user);
  d.pause.onclick = () => play(b, d, r, !r.playing);
  d.chips.forEach((x, i) => (x.onclick = () => go(b, d, r, [i, 1])));
  d.group.onkeydown = (e) => {
    const n = d.chips.length;
    const keys: Record<string, number> = { ArrowRight: r.at[0] + 1, ArrowDown: r.at[0] + 1, ArrowLeft: r.at[0] - 1 + n, ArrowUp: r.at[0] - 1 + n, Home: 0, End: n - 1 };
    const to = keys[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(b, d, r, [to % n, 1]);
    d.chips[r.at[0]]?.focus();
  };
  d.caps.forEach((x, i) => (x.onclick = () => go(b, d, r, [r.at[0], b.captions?.[i]?.step ?? 1])));
  d.stage.addEventListener("click", (e) => {
    if (e.target instanceof Element && e.target.closest(OWN)) return;
    const len = b.stories[r.at[0]]?.steps.length ?? 0;
    go(b, d, r, [r.at[0], r.at[1] < len ? r.at[1] + 1 : 1]);
  });
}

export function stepsPlay(steps: Steps, c: Ctx): HTMLElement | null {
  const b: Record<string, unknown> = steps;
  if (!isStory(b)) return null;
  const d = parts(b, c);
  const r: Run = { at: storyAt(b, null), timer: undefined, playing: false, started: false, seen: false, stopped: false };
  paint(b, d, r.at);
  queueMicrotask(() => moods(b, d.s, r.at));
  wire(b, d, r);
  if (typeof IntersectionObserver !== "undefined")
    new IntersectionObserver(
      ([e]) => {
        r.seen = onScreen(e) && d.s.isConnected;
        if (r.seen && !r.started && !r.stopped && !calm(d.s)) play(b, d, r, true);
        else tick(b, d, r);
      },
      { threshold: SEEN },
    ).observe(d.s);
  return d.s;
}
