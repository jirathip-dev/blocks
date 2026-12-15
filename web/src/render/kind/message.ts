import { clock, secs } from "../../core/clock.ts";
import { faceName } from "../../core/kind/face.ts";
import { autoGroupSummary, counted, ext, hue, initial, isSettledTool, messageRuns, reacted, reactionName, roleWord, shownReactions } from "../../core/kind/message.ts";
import type { Activity, Attachment, Message, Reaction } from "../../gen/types.ts";
import { acts, linkable, sends, urlOf } from "../act.ts";
import { kids } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { btn, el, h, href } from "../dom.ts";
import { menu } from "../menu.ts";
import { held, type Picks, picker, smileyPlus } from "../../picker.ts";
import { arrive } from "../stack.ts";
import { moved } from "../mood.ts";
import { words } from "../../gen/words.ts";

function initials(name: string): HTMLElement {
  const i = h("span", "mav ini", initial(name));
  i.dataset["face"] = faceName(null, name);
  return i;
}

const hidden = <E extends Element>(e: E): E => (e.setAttribute("aria-hidden", "true"), e);

function avatar(b: Message): HTMLElement | null {
  if (b.role === "system" || b.role === "owner") return null;
  if (b.look === "group") return hidden(h("span", "gav", initial(b.name)));
  const a = b.avatar != null && linkable(b.avatar) ? Object.assign(el("img", "mav b-message__avatar"), { src: b.avatar, alt: "" }) : initials(b.name);
  return hidden(a);
}

type Doing = { phrase: string; said: boolean };
const doing = new Map<string, Doing>();

const shown = (text: string, cls: string): HTMLElement => {
  const p = h("span", cls, text);
  p.title = text;
  return hidden(p);
};

const leaves = (e: HTMLElement): HTMLElement => {
  const drop = (): void => e.remove();
  queueMicrotask(() => e.getAnimations().forEach((a) => a.finished.then(drop, drop)));
  return e;
};

const sheen = (phrase: string) => {
  const w = hidden(el("span", "msw"));
  w.dataset["p"] = phrase;
  return w;
};

function activity(b: Message, a: Activity, key: string): HTMLElement {
  const was = doing.get(key);
  const moved = was != null && was.phrase !== a.phrase;
  const d: Doing = { phrase: a.phrase, said: was?.phrase === a.phrase && was.said };
  doing.set(key, d);
  const live = h("span", "b-sr", d.said ? `${b.name}: ${a.phrase}` : "");
  const swept = a.shimmer !== false;
  const well = h("span", "maw", ...(was && moved ? [leaves(shown(was.phrase, "map mao"))] : []), shown(a.phrase, moved ? "map mai" : "map"), ...(swept ? [sheen(a.phrase)] : []));
  const t = hidden(h("span", "mat"));
  const row = h("p", swept ? "mact msh" : "mact", live, well, t);
  if (a.shimmer) row.title = a.phrase;
  for (const [k, v] of Object.entries({ role: "status", "aria-live": "polite", "aria-atomic": "true" })) row.setAttribute(k, v);
  const tick = () => {
    const s = secs(a.since);
    t.textContent = s >= 10 && !a.shimmer ? `· ${clock(s)}` : "";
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

const seen = new Map<string, Map<string, number>>();

function landed(before: number | undefined, count: number): string {
  if (before == null) return " pop";
  return count > before ? " up" : "";
}

function chip(r: Reaction, was: Map<string, number> | undefined, live: boolean, flip: (r: Reaction) => void): HTMLElement {
  const pill = h("span", "rxpill", ...(r.mine ? [hidden(h("span", "rxm", "✓"))] : []), h("span", "rxe", r.emoji), h("span", "rxn", counted(r.count)));
  const before = was?.get(r.emoji);
  const moved = was == null ? "" : landed(before, r.count);
  const c: HTMLElement = live ? Object.assign(el("button", `rxc${r.mine ? " mine" : ""}${moved}`), { type: "button" }) : el("span", `rxc${r.mine ? " mine" : ""}`);
  c.append(pill);
  c.setAttribute("aria-label", reactionName(r));
  if (!live) c.setAttribute("role", "img");
  else {
    c.setAttribute("aria-pressed", String(!!r.mine));
    c.onclick = () => flip(r);
  }
  return c;
}

type Reactions = Picks & { row: HTMLElement; add: HTMLElement | null; send: (e: string, on: boolean) => void };

function reactions(b: Message, c: Ctx, key: string, open: (opener: HTMLElement) => void): Reactions {
  const action = b.react ?? null;
  let list = shownReactions(b.reactions);
  const row = h("div", "rxr");
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Reactions");
  const add = action ? Object.assign(h("button", "rxc rxa", h("span", "rxpill", smileyPlus())), { type: "button" }) : null;
  if (add) {
    add.setAttribute("aria-label", "Add reaction");
    add.setAttribute("aria-haspopup", "dialog");
    add.setAttribute("aria-expanded", "false");
    add.onclick = () => open(add);
  }
  const draw = () => {
    const was = seen.get(key);
    seen.set(key, new Map(list.map((r) => [r.emoji, r.count])));
    row.replaceChildren(...list.map((r) => chip(r, was, action != null, (x) => send(x.emoji, !x.mine))), ...(add && list.length ? [add] : []));
    row.hidden = !list.length;
  };
  const send = (emoji: string, on: boolean) => {
    if (!action) return;
    const before = list;
    list = reacted(list, emoji, on);
    draw();
    void c.act({ action, block: b.id, values: { emoji, on } }, row).then((ok) => {
      if (ok) return;
      list = before;
      draw();
    });
  };
  draw();
  return { row, add, mine: (e) => list.some((r) => r.emoji === e && !!r.mine), pick: (e) => send(e, true), send };
}

function divider(b: Message, c: Ctx): HTMLElement {
  const m = el("article", "msg dv");
  const line = () => hidden(el("span", "dvl"));
  const tap = b.tap;
  const url = urlOf(tap);
  const mid = tap ? btn(`${b.name} ›`, "dvt tap", url, sends(tap)) : h("span", "dvt", b.name);
  if (tap) {
    mid.setAttribute("aria-label", b.name);
    if (!url) mid.onclick = () => c.tap(tap);
  }
  m.append(line(), mid, line());
  const [more, pop] = menu("menu", "⋯", b.menu ?? [], "dvm", c, { block: b.id, said: `More: ${b.name}` });
  if (more && pop) {
    pop.classList.remove("as-surface");
    m.append(more, pop);
    held(m, () => pop.showPopover({ source: more }));
  }
  if (b.blocks?.length) m.append(h("div", "mb", ...kids(b.blocks, c)));
  return m;
}

function head(b: Message, group: boolean, th: boolean): HTMLElement | null {
  if (b.activity?.shimmer || b.role === "owner") return null;
  const asks = b.mood === "needs-you" ? [h("span", "b-sr", words["asks"]?.[th ? 1 : 0] ?? "")] : [];
  return h("div", "mh", h("span", "mn b-message__name", b.name, ...asks), ...(group ? [] : [h("span", "mr", roleWord(b.role))]), ...(b.time ? [h("time", "mt", b.time)] : []));
}

function files(list: Attachment[], c: Ctx): HTMLElement[] {
  if (!list.length) return [];
  const images = list.filter((f) => f.src != null && linkable(f.src));
  const box = h("div", "mf b-message__files");
  if (images.length) box.append(h("div", "mfi", ...images.map((f) => file(f, c))));
  box.append(...list.filter((f) => !images.includes(f)).map((f) => file(f, c)));
  return [box];
}

function doings(b: Message, body: HTMLElement, key: string): void {
  const was = doing.get(key);
  if (b.activity) body.append(activity(b, b.activity, key));
  else if (was) {
    doing.delete(key);
    body.classList.add("mho");
    body.append(hidden(leaves(h("p", "mact mao", h("span", "maw", shown(was.phrase, "map"))))));
  }
}

function reacts(m: HTMLElement, body: HTMLElement, b: Message, c: Ctx, key: string): void {
  let opener: HTMLElement | null = null;
  const rx = reactions(b, c, key, (o) => picker(m, o, rx));
  if (b.reactions || b.react) m.append(rx.row);
  const [more, pop] = menu("menu", "⋯", b.menu ?? [], "mmo", c, { block: b.id, said: `More: ${b.name}`, first: b.react ? { label: "Add reaction…", go: () => picker(m, rx.add?.isConnected && !rx.row.hidden ? rx.add : (opener ?? m), rx) } : undefined });
  if (more && pop) {
    pop.classList.remove("as-surface");
    opener = more;
    m.append(more, pop);
  }
  if (b.react) held(body, () => picker(m, rx.add && !rx.row.hidden ? rx.add : (opener ?? m), rx));
}

function messageBlocks(b: Message, c: Ctx): HTMLElement[] {
  const blocks = b.blocks ?? [];
  const out: HTMLElement[] = [];
  for (const [start, end, grouped] of messageRuns(blocks, isSettledTool)) {
    const slice = blocks.slice(start, end);
    if (!grouped) {
      out.push(...kids(slice, c));
      continue;
    }
    const first = slice[0];
    const tag = first && "id" in first && first.id ? String(first.id) : String(start);
    const key = `trace:${b.id ?? ""}:${tag}`;
    const names = slice.map((t) => ("name" in t && typeof t.name === "string" ? t.name : ""));
    const [lead, meta] = autoGroupSummary(names, slice.length);
    const full = `${lead}${meta}`;
    const g = h("i", "tr-g", "✓");
    g.dataset["state"] = "done";
    g.setAttribute("aria-hidden", "true");
    const sum = h("span", "tr-sum", lead, ...(meta ? [h("span", "tr-meta", meta)] : []));
    const chev = h("span", "tr-chev", "›");
    chev.setAttribute("aria-hidden", "true");
    const headBtn = h("button", "tr-head", g, sum, chev);
    headBtn.type = "button";
    headBtn.setAttribute("aria-label", full);
    const rail = h("div", "tr-rail", headBtn);
    let list: HTMLElement | null = null;
    const show = () => {
      const open = c.open.has(key);
      headBtn.setAttribute("aria-expanded", String(open));
      list?.remove();
      list = open ? h("div", "tr-list", ...kids(slice, c)) : null;
      if (list) headBtn.after(list);
    };
    headBtn.onclick = () => (c.open.has(key) ? c.open.delete(key) : c.open.add(key), show());
    show();
    out.push(rail);
  }
  return out;
}

export function message(b: Message, c: Ctx): HTMLElement {
  const key = `${c.screen}:${String(b.id)}`;
  if (b.role === "system" && !b.activity && !doing.has(key)) return divider(b, c);
  const m = el("article", "msg");
  const group = b.look === "group";
  const owner = b.role === "owner" && !group;
  if (group) {
    m.classList.add("grp", "run-end");
    m.style.setProperty("--who", `var(--cat-${hue(b.name, b.color)})`);
  }
  if (b.activity?.shimmer) m.classList.add("shimmer");
  const face = avatar(b);
  if (face) arrive(face, key, !!b.arriving);
  if (face) moved(face, key, b.mood);
  m.append(...[face, head(b, group, c.locale?.lang === "th")].filter((e) => e != null));
  const attached = files(b.files ?? [], c);
  const body = h("div", "mb", ...messageBlocks(b, c), ...(owner ? [] : attached));
  doings(b, body, key);
  m.append(body);
  if (owner) {
    m.append(...attached);
    if (b.time && !b.activity?.shimmer) m.append(h("time", "mt", b.time));
  }
  if (b.role !== "system") reacts(m, body, b, c, key);
  return m;
}
