import { type RefObject, useContext, useEffect, useRef, useState } from "react";
import { type At, type Steps, type Story, storyAt, storyHeld, storyHidden, storyLine, storyLit, storyMoods, storyNext } from "../../../../src/core/index.ts";
import { scrollFade } from "../../../../src/fade.ts";
import { once } from "../../../../src/motion.ts";
import { calm, onScreen, SEEN } from "../../../../src/paging.ts";
import { Cx } from "../../act.ts";
import { kids } from "../../block.ts";
import type { V } from "../../draw.ts";
import { h } from "../../h.ts";

const OWN = "button, a, input, select, textarea, [tabindex]";

type Run = { started: boolean; stopped: boolean };

function useLook(b: Story, at: At, box: RefObject<HTMLElement | null>): void {
  const was = useRef<At>(at);
  useEffect(() => {
    const [prev, s] = [was.current, box.current];
    was.current = at;
    if (!s) return;
    const byId = (id: string) => [...(s.closest("[data-block=screen]") ?? s).querySelectorAll<HTMLElement>("[data-block][data-id]")].find((e) => e.dataset["id"] === id);
    for (const [id, mood] of storyMoods(b, at)) {
      const e = byId(id);
      if (mood === null) e?.removeAttribute("data-mood");
      else e?.setAttribute("data-mood", mood);
    }
    if ((prev[0] === at[0] && prev[1] === at[1]) || calm(s)) return;
    const now = storyHidden(b, at);
    const rising = [...storyHidden(b, prev)].filter((id) => !now.has(id)).flatMap((id) => byId(id) ?? []);
    for (const e of rising) if (!rising.some((p) => p !== e && p.contains(e))) once(e, "sty-in");
  }, [at[0], at[1]]);
}

function useAutoplay(b: Story, at: At, go: (next: At) => void, box: RefObject<HTMLElement | null>, run: RefObject<Run>) {
  const [playing, setPlaying] = useState(false);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!playing || !seen) return;
    const t = setTimeout(() => {
      const next = storyNext(b, at);
      if (next) go(next);
      else setPlaying(false);
    }, b.stories[at[0]]?.steps[at[1] - 1]?.hold ?? 2000);
    return () => clearTimeout(t);
  }, [playing, seen, at[0], at[1]]);
  useEffect(() => {
    const s = box.current;
    if (!s || typeof IntersectionObserver === "undefined") return;
    const o = new IntersectionObserver(
      ([e]) => {
        const on = onScreen(e);
        setSeen(on);
        if (!on || run.current.started || run.current.stopped || calm(s)) return;
        run.current.started = true;
        go([0, 1]);
        setPlaying(true);
      },
      { threshold: SEEN },
    );
    o.observe(s);
    return () => o.disconnect();
  }, []);
  return [playing, setPlaying] as const;
}

function captions(b: Story, at: At, go: (next: At) => void) {
  const lit = storyLit(b, at[1]);
  const caps = (b.captions ?? []).map((c, i) =>
    h(
      "li",
      "",
      { key: i },
      h("button", "pick oc-card", { type: "button", "aria-current": i === lit ? "step" : undefined, onClick: () => go([at[0], c.step]) }, h("span", "oc-l", null, c.title), c.subtitle ? h("small", "oc-s", null, c.subtitle) : null),
    ),
  );
  return caps.length ? h("ol", "oc sty-k", { "aria-label": "Captions" }, ...caps) : null;
}

export function stepsPlay({ b: steps, hooks }: V<Steps>) {
  const b: Story = { ...steps, stories: steps.stories ?? [] };
  const cx = useContext(Cx);
  const at = storyAt(b, b.id ? cx.state[b.id] : null);
  const box = useRef<HTMLElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const pause = useRef<HTMLButtonElement>(null);
  const chips = useRef<(HTMLButtonElement | null)[]>([]);
  const run = useRef<Run>({ started: false, stopped: false });
  const [polite, setPolite] = useState(false);
  const go = (next: At) => void (b.id && cx.put(b.id, storyHeld(b, next)));
  useEffect(() => (group.current ? scrollFade(group.current, "x") : undefined), []);
  useLook(b, at, box);
  const [playing, setPlaying] = useAutoplay(b, at, go, box, run);
  const user = (e: { target: unknown }) => {
    if (e.target instanceof Node && pause.current?.contains(e.target)) return;
    run.current.stopped = true;
    setPlaying(false);
    setPolite(true);
  };
  const toggle = () => {
    if (!playing && !run.current.started) {
      run.current.started = true;
      go([0, 1]);
    }
    setPolite(playing);
    setPlaying(!playing);
  };
  const keys = (e: { key: string; preventDefault: () => void }) => {
    const n = b.stories.length;
    const to: Record<string, number> = { ArrowRight: at[0] + 1, ArrowDown: at[0] + 1, ArrowLeft: at[0] - 1 + n, ArrowUp: at[0] - 1 + n, Home: 0, End: n - 1 };
    const k = to[e.key];
    if (k === undefined) return;
    e.preventDefault();
    go([k % n, 1]);
    chips.current[k % n]?.focus();
  };
  const step = (e: { target: unknown }) => {
    if (e.target instanceof Element && e.target.closest(OWN)) return;
    const len = b.stories[at[0]]?.steps.length ?? 0;
    go([at[0], at[1] < len ? at[1] + 1 : 1]);
  };
  const chip = (label: string, i: number) => {
    const on = i === at[0];
    const ref = (e: HTMLButtonElement | null) => void (chips.current[i] = e);
    return h("button", on ? "on as-tint" : "", { key: i, ref, type: "button", role: "radio", "aria-checked": on, tabIndex: on ? 0 : -1, onClick: () => go([i, 1]) }, h("span", "as-chip-label", null, label));
  };
  const head = h(
    "div",
    "sty-h",
    null,
    h("div", "chips across sty-c", { ref: group, role: "radiogroup", "aria-label": "Story", onKeyDown: keys }, ...b.stories.map((x, i) => chip(x.label, i))),
    h("button", "sty-p", { ref: pause, type: "button", "aria-label": playing ? "Pause demo" : "Play demo", onClick: toggle }, h("span", "as-button-label", null, playing ? "Pause" : "Play")),
  );
  return h("section", "sty", { ...hooks, role: "region", ref: box, onPointerDown: user, onKeyDown: user, onFocus: user }, b.title ? h("div", "sh as-section-label", null, b.title) : null, head, h("p", "m sty-l", { "aria-live": playing || !polite ? "off" : "polite" }, storyLine(b, at)), h("div", "sty-s", { onClick: step }, ...kids(b.blocks ?? [])), captions(b, at, go));
}
