import { clock, secs } from "../../core/clock.ts";
import { faceName } from "../../core/kind/face.ts";
import { ext, initial, roleWord } from "../../core/kind/message.ts";
import type { Activity, Attachment, Message } from "../../gen/types.ts";
import { acts, linkable, sends, urlOf } from "../act.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { el, h, href } from "../dom.ts";

function initials(name: string): HTMLElement {
  const i = h("span", "mav ini", initial(name));
  i.dataset["face"] = faceName(null, name);
  return i;
}

function avatar(b: Message): HTMLElement | null {
  if (b.role === "system") return null;
  const a = b.avatar != null && linkable(b.avatar) ? Object.assign(el("img", "mav b-message__avatar"), { src: b.avatar, alt: "" }) : initials(b.name);
  a.setAttribute("aria-hidden", "true");
  return a;
}

type Doing = { phrase: string; said: boolean };
const doing = new Map<string, Doing>();

const shown = (text: string, cls: string): HTMLElement => {
  const p = h("span", cls, text);
  p.title = text;
  p.setAttribute("aria-hidden", "true");
  return p;
};

const leaves = (e: HTMLElement): HTMLElement => {
  const drop = (): void => e.remove();
  queueMicrotask(() => e.getAnimations().forEach((a) => a.finished.then(drop, drop)));
  return e;
};

function activity(b: Message, a: Activity, key: string): HTMLElement {
  const was = doing.get(key);
  const moved = was != null && was.phrase !== a.phrase;
  const d: Doing = { phrase: a.phrase, said: was?.phrase === a.phrase && was.said };
  doing.set(key, d);
  const live = h("span", "b-sr", d.said ? `${b.name}: ${a.phrase}` : "");
  const well = h("span", "maw", ...(was && moved ? [leaves(shown(was.phrase, "map mao"))] : []), shown(a.phrase, moved ? "map mai" : "map"));
  const t = h("span", "mat");
  t.setAttribute("aria-hidden", "true");
  const row = h("p", "mact", live, well, t);
  for (const [k, v] of Object.entries({ role: "status", "aria-live": "polite", "aria-atomic": "true" })) row.setAttribute(k, v);
  const tick = () => {
    const s = secs(a.since);
    t.textContent = s >= 10 ? `· ${clock(s)}` : "";
  };
  tick();
  const every = setInterval(() => (row.isConnected ? tick() : clearInterval(every)), 1000);
  if (!d.said)
    setTimeout(() => {
      if (doing.get(key) !== d) return;
      d.said = true;
      live.textContent = `${b.name}: ${a.phrase}`;
    }, 1000);
  return row;
}

function file(f: Attachment, c: Ctx): HTMLElement {
  const url = urlOf(f.tap);
  const [x, rest] = ext(f.name);
  const shown = f.src != null && linkable(f.src) ? [Object.assign(el("img"), { src: f.src, alt: f.name, loading: "lazy" })] : [h("span", "mfx", x), h("span", "mfn", rest)];
  const e = url ? href(el("a", f.src ? "" : "mff"), url) : Object.assign(el("button", f.src ? "" : "mff"), { type: "button" });
  if (!url) acts(e, sends(f.tap)).onclick = () => c.tap(f.tap);
  e.title = f.name;
  e.setAttribute("aria-label", f.name);
  e.append(...shown);
  return e;
}

export function message(b: Message, c: Ctx): HTMLElement {
  const m = el("article", "msg");
  const face = avatar(b);
  if (face) m.append(face);
  m.append(h("div", "mh", h("span", "mn b-message__name", b.name), h("span", "mr", roleWord(b.role)), ...(b.time ? [h("time", "mt", b.time)] : [])));
  const body = h("div", "mb", ...kids(b.blocks, c));
  const files = b.files ?? [];
  if (files.length) {
    const images = files.filter((f) => f.src != null && linkable(f.src));
    const box = h("div", "mf b-message__files");
    if (images.length) box.append(h("div", "mfi", ...images.map((f) => file(f, c))));
    box.append(...files.filter((f) => !images.includes(f)).map((f) => file(f, c)));
    body.append(box);
  }
  const key = `${c.screen}:${String(b.id)}`;
  const was = doing.get(key);
  if (b.activity) body.append(activity(b, b.activity, key));
  else if (was) {
    doing.delete(key);
    const gone = leaves(h("p", "mact mao", h("span", "maw", shown(was.phrase, "map"))));
    gone.setAttribute("aria-hidden", "true");
    body.classList.add("mho");
    body.append(gone);
  }
  m.append(body);
  return m;
}
