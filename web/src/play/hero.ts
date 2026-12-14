import { faceFrames } from "../core/kind/face.ts";
import { h } from "../shell.ts";

type Pace = { motion: number; ease: string };
type Box = { top: number; left: number; width: number; height: number };

const ART: Record<string, string> = { default: "media/tiles.svg", paper: "media/hero-paper.svg", playful: "media/hero-playful.svg" };
const PENS = [
  [0, 100, 0, 480],
  [1, 220, 28, 220],
  [7, 380, 32, 200],
  [14, 560, 80, 260],
  [17, 700, 22, 180],
  [29, 920, 24, 160],
  [35, 1020, 20, 90],
] as const;

let turn = 0;

function pace(): Pace | null {
  const s = getComputedStyle(document.documentElement);
  const m = Number.parseFloat(s.getPropertyValue("--motion"));
  const motion = Number.isFinite(m) ? m : 1;
  if (motion <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  return { motion, ease: s.getPropertyValue("--ease").trim() || "ease" };
}

const boxOf = (e: HTMLElement): Box => ({ top: e.offsetTop, left: e.offsetLeft, width: e.offsetWidth, height: e.offsetHeight });

function over(media: HTMLElement, cls: string, b: Box, ...kids: Node[]): HTMLElement {
  const o = h("div", `hm ${cls}`, ...kids);
  o.setAttribute("aria-hidden", "true");
  Object.assign(o.style, { top: `${b.top}px`, left: `${b.left}px`, width: `${b.width}px`, height: `${b.height}px` });
  media.append(o);
  return o;
}

const settled = (e: Element, then: () => void) =>
  void Promise.all(e.getAnimations({ subtree: true }).map((a) => a.finished)).then(then, () => {});

const gone = (o: HTMLElement, after = () => {}) =>
  settled(o, () => {
    if (!o.isConnected) return;
    o.remove();
    after();
  });

function wrap(e: Element, cls: string, vars: Record<string, string>): Element {
  const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
  g.setAttribute("class", cls);
  for (const [k, v] of Object.entries(vars)) g.style.setProperty(k, v);
  e.replaceWith(g);
  g.append(e);
  return g;
}

function pen(i: number): { delay: number; duration: number } {
  const [from, delay, step, duration] = PENS.filter(([f]) => f <= i).pop() ?? PENS[0];
  return { delay: delay + step * (i - from), duration };
}

const parts: Record<string, (s: SVGSVGElement, p: Pace) => void> = {
  default: (s) => s.querySelectorAll("rect").forEach((r, i) => wrap(r, "hm-tile", { "--i": String(i) })),
  paper: (s, p) => {
    s.querySelector("g")?.setAttribute("stroke", "currentColor");
    s.querySelectorAll("path").forEach((path, i) => {
      const { delay, duration } = pen(i);
      path.setAttribute("pathLength", "1");
      path.style.strokeDasharray = "1";
      path.animate([{ strokeDashoffset: "1" }, { strokeDashoffset: "0" }], { delay: delay * p.motion, duration: duration * p.motion, easing: p.ease, fill: "backwards" });
    });
  },
  playful: (s) => {
    let i = 0;
    Array.from(s.children).forEach((g) => {
      const m = /^(translate\([^)]*\))\s*rotate\(([^)]*)\)$/.exec(g.getAttribute("transform") ?? "");
      if (!m?.[1] || !m[2]) return;
      g.setAttribute("transform", m[1]);
      const inner = document.createElementNS("http://www.w3.org/2000/svg", "g");
      inner.setAttribute("class", "hm-sticker");
      inner.style.setProperty("--i", String(i++));
      inner.style.setProperty("--tilt", `${m[2]}deg`);
      inner.append(...Array.from(g.childNodes));
      g.append(inner);
    });
  },
};

async function art(media: HTMLElement, look: string, p: Pace, mine: number) {
  const img = media.querySelector("img");
  const url = ART[look];
  const draw = parts[look];
  if (!img || !url || !draw) return;
  const text = await fetch(url).then(
    (r) => (r.ok ? r.text() : ""),
    () => "",
  );
  const got = new DOMParser().parseFromString(text, "image/svg+xml").documentElement;
  if (mine !== turn || !(got instanceof SVGSVGElement)) return;
  const s = document.importNode(got, true);
  draw(s, p);
  media.classList.add("hm-on");
  gone(over(media, "hm-art", boxOf(img), s), () => media.classList.remove("hm-on"));
}

function terminal(hero: HTMLElement, media: HTMLElement | null) {
  const face = h("span", "face", ...faceFrames("kook", "", "idle").map((t) => h("i", "", t)));
  Object.assign(face.dataset, { face: "kook", state: "idle" });
  face.setAttribute("aria-hidden", "true");
  hero.querySelector("h1")?.append(face);
  const cap = media?.querySelector("figcaption");
  if (!media || !cap) return;
  gone(over(media, "hm-cut hm-wire", { top: 0, left: 0, width: media.clientWidth, height: cap.offsetTop }, h("i", "")));
  gone(over(media, "hm-cut hm-cli", boxOf(cap), h("i", "hm-type"), h("i", "hm-tree")));
}

function paperCap(h1: HTMLElement | null) {
  const t = h1?.textContent ?? "";
  if (!h1 || !t) return;
  const cap = h("span", "hm-cap", t.slice(0, 1));
  h1.replaceChildren(cap, h("span", "", t.slice(1)));
  settled(h1, () => {
    if (cap.isConnected) h1.textContent = t;
  });
}

function enter(hero: HTMLElement, title: string, again: boolean) {
  const mine = ++turn;
  const media = hero.querySelector<HTMLElement>(":scope>.media");
  hero.querySelectorAll(".hm, h1>.face").forEach((e) => e.remove());
  media?.classList.remove("hm-on");
  const h1 = hero.querySelector("h1");
  if (h1) h1.textContent = title;
  const p = pace();
  if (again)
    hero.getAnimations({ subtree: true }).forEach((a) => {
      a.cancel();
      a.play();
    });
  if (!p) return;
  const look = document.documentElement.dataset["look"] ?? "default";
  if (look === "terminal") terminal(hero, media);
  if (look === "paper") paperCap(h1);
  if (media) void art(media, look, p, mine);
}

const hero = document.querySelector<HTMLElement>("main>.scr>[data-id=hero]");
if (hero) {
  const title = hero.querySelector("h1")?.textContent ?? "";
  let worn = document.documentElement.dataset["look"];
  enter(hero, title, false);
  new MutationObserver(() => {
    const now = document.documentElement.dataset["look"];
    if (now === worn) return;
    worn = now;
    enter(hero, title, true);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-look"] });
}
