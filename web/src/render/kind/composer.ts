import type { Composer, Queued } from "../../gen/types.ts";
import type { Blk } from "../../core/tree.ts";
import { type FileRow, send as upload } from "../../core/field/files.ts";
import { clock, secs } from "../../core/clock.ts";
import { nonce } from "../../core/nonce.ts";
import { barSeries } from "../../core/kind/timeline.ts";
import { scrollFade } from "../../fade.ts";
import { fillInto } from "../../prompt.ts";
import { acts } from "../act.ts";
import { type Ctx, obj, warnNoFile } from "../ctx.ts";
import { btn, el, h } from "../dom.ts";
import { menu } from "../menu.ts";
import { dictating } from "./composer/dictating.ts";

type Draft = { files: FileRow[]; picks: Blk; nonce?: string | undefined; q?: number; st?: string | undefined; steer?: boolean; stopping?: boolean };
const drafts = new Map<string, Draft>();
const SAID: Record<string, string> = { sending: "sending…", sent: "✓ sent", failed: "not sent" };
type Post = (action: string, values: Blk, x?: HTMLElement) => Promise<boolean>;

function pilled(b: Composer, c: Ctx, go: HTMLElement, post: Post) {
  const [call, mic] = [b.acts?.["call"] ?? "", b.acts?.["mic"] ?? ""];
  const dictate = mic ? [btn("mic", "cpm", undefined, mic)] : [];
  for (const x of dictate) {
    x.setAttribute("aria-label", "Dictate");
    x.onclick = () => (c.mic ? void c.mic({ screen: c.screen, block: b.id ?? undefined, action: mic }) : void post(mic, {}, x));
  }
  go.className = "primary cpg";
  go.replaceChildren(...[h("span", "cpc", "call"), h("span", "cps", "send")].map((x) => (x.setAttribute("aria-hidden", "true"), x)));
  const morph = (empty: boolean) => {
    const calls = empty && !!call;
    go.dataset["morph"] = calls ? "call" : "send";
    go.setAttribute("aria-label", calls ? "Call" : "Send");
    acts(go, calls ? call : b.action);
  };
  return { dictate, morph };
}

function attached(d: Draft, draw: () => void, retry: (file: FileRow) => void): HTMLElement {
  const th = el("div", "th");
  d.files.forEach((a, i) => {
    const t = h("span", `tb ${a.state}`, a.src ? Object.assign(el("img"), { alt: a.name, src: a.src }) : h("span", "", a.name));
    if (a.state === "failed") {
      const warning = h("span", "r", "Upload failed");
      warning.setAttribute("role", "alert");
      warning.setAttribute("aria-label", `Upload failed for ${a.name}`);
      const again = btn("retry");
      again.setAttribute("aria-label", `retry ${a.name}`);
      again.onclick = () => (retry(a), draw());
      t.append(warning, again);
    }
    const x = btn("×");
    x.setAttribute("aria-label", `remove ${a.name}`);
    x.onclick = () => {
      d.files.splice(i, 1)[0]?.stop?.abort();
      draw();
    };
    t.append(x);
    th.append(t);
  });
  scrollFade(th, "x");
  return th;
}

function chip(n: string, all: string[], cur: string, model: string, post: Post, pick: (v: string) => void): HTMLElement {
  if (!all.length && model) {
    const open = btn(cur || n, "", undefined, model);
    open.onclick = () => post(model, { open: n }, open);
    return open;
  }
  const s = el("select");
  s.setAttribute("aria-label", n);
  if (!cur) s.append(new Option(n, "", true, true));
  for (const o of all) s.append(new Option(o, o, o === cur, o === cur));
  s.onchange = () => (model ? post(model, { [n]: s.value }, s) : pick(s.value));
  return s;
}

function iconed(s: HTMLElement, icon: string | null | undefined): HTMLElement {
  if (!icon) return s;
  const glyph = h("span", "pki", icon);
  glyph.setAttribute("aria-hidden", "true");
  return h("span", "pkc", glyph, s);
}

function tinted(ta: HTMLTextAreaElement, b: Composer): HTMLTextAreaElement {
  const [caret] = barSeries(b.caret);
  if (caret != null) ta.style.caretColor = `var(--cat-${caret})`;
  return ta;
}

function attachBtn(b: Composer, c: Ctx, pill: boolean) {
  if (!c.file && !b.add?.menu?.length) warnNoFile("composer", c.warned);
  return Object.assign(btn("+", pill ? "cpa" : ""), { disabled: !c.file });
}

function uploads(b: Composer, c: Ctx, d: Draft, pick: HTMLInputElement, draw: () => void): (r: FileRow) => void {
  const transfer = (r: FileRow) => {
    if (c.file) upload(r, c.file, { screen: c.screen, block: b.id ?? undefined, field: "files" }, draw);
  };
  pick.onchange = () => {
    const fresh = Array.from(pick.files ?? [], (blob): FileRow => ({ name: blob.name, size: blob.size, mime: blob.type, state: "uploading", part: 0, blob })).slice(0, 10 - d.files.length);
    d.files = [...d.files, ...fresh];
    [pick.value, d.st, d.nonce] = ["", "", undefined];
    fresh.forEach(transfer);
    draw();
  };
  return transfer;
}

export function composer(b: Composer, c: Ctx): HTMLElement {
  const key = `draft:${c.screen}:${String(b.id)}:text`;
  const act = (k: string) => b.acts?.[k] ?? "";
  const d: Draft = drafts.get(key) ?? { files: [], picks: {} };
  drafts.set(key, d);
  const f = el("div", "cmp");
  f.dataset["id"] = b.id ?? "";
  const pill = b.look === "pill";
  const seed = b.values?.["text"];
  const ta = tinted(el("textarea"), b);
  if (pill && typeof seed === "string") ta.textContent = seed;
  Object.assign(ta, { name: "text", rows: 1, value: c.store.get(key) ?? ta.textContent, placeholder: b.placeholder ?? "" });
  const grow = () => {
    ta.style.height = "auto";
    ta.style.height = `${ta.scrollHeight}px`;
  };
  const pick = Object.assign(el("input"), { type: "file", multiple: true, hidden: true });
  const post: Post = async (action, values, x) => c.act({ action, block: b.id, values: { ...b.values, ...values } }, x);
  const row = el("div", pill ? "cr cpr as-surface" : "cr");
  const add = attachBtn(b, c, pill);
  const go = btn("", "primary", undefined, b.action);
  const plus = b.add?.menu?.length ? menu("add", "+", b.add.menu, pill ? "cpa" : "", c, { block: b.id, said: "More", open: "Close" }) : [add, pick];
  const p = pill ? pilled(b, c, go, post) : null;
  const empty = () => !ta.value.trim() && !d.files.length;
  const st = btn("steer");
  const send = async (steer = false) => {
    const done = d.files.filter((r) => r.state === "done");
    if ((!ta.value.trim() && !done.length) || done.length !== d.files.length) return;
    const queue = !steer && (b.working || d.q != null) ? act("queue") : "";
    const action = steer ? act("steer") : queue || b.action;
    const v: Blk = { ...d.picks, text: ta.value, files: done.map(({ id, name, src }) => ({ id, name, src: src ?? null })), nonce: (d.nonce ??= nonce()) };
    if (queue && d.q != null) v["q"] = d.q;
    [d.st, d.steer] = ["sending", false];
    draw();
    if (await post(action, v, steer ? undefined : go)) {
      Object.assign(d, { files: [], nonce: undefined, q: undefined, st: "sent" });
      ta.value = "";
      c.store.put(key, null);
      grow();
      f.dispatchEvent(new CustomEvent("blocks-sent", { bubbles: true }));
    } else d.st = "failed";
    draw();
  };
  ta.oninput = () => {
    c.store.put(key, ta.value || null);
    [d.st, d.nonce] = [d.st === "sent" ? "" : d.st, undefined];
    grow();
    p?.morph(empty());
  };
  ta.onkeydown = (e) => {
    if (e.key !== "Enter" || !(e.metaKey || e.ctrlKey)) return;
    e.preventDefault();
    send();
  };
  const transfer = uploads(b, c, d, pick, draw);
  add.setAttribute("aria-label", "attach");
  add.onclick = () => pick.click();
  let held = false;
  let hold = 0;
  go.onpointerdown = () => {
    held = false;
    hold = window.setTimeout(() => {
      held = true;
      if (b.working && act("steer")) {
        d.steer = true;
        draw();
      }
    }, 500);
  };
  go.onpointerup = go.onpointerleave = () => clearTimeout(hold);
  go.oncontextmenu = (e) => e.preventDefault();
  go.onclick = () => {
    if (!held) void (go.dataset["morph"] === "call" ? post(act("call"), {}, go) : send());
    held = false;
  };
  st.onclick = () => send(true);
  row.append(...plus, ta, ...(p?.dictate ?? []), go);
  function working(): HTMLElement {
    const p = el("div", "pill");
    const tick = () => {
      if (!navigator.onLine) return p.replaceChildren(el("span", "r", "offline · tap to retry"));
      const s = secs(String(obj(b.working)["since"]));
      const fig = c.theme.figure({ state: "working" });
      p.replaceChildren(...(fig ? [fig] : []), h("span", "pt", d.stopping ? "stopping…" : `working ${clock(s)}`));
      const x = btn("stop", "bad", undefined, act("stop"));
      x.onclick = async (e) => {
        e.stopPropagation();
        if (!(await post(act("stop"), {}, x))) return;
        d.stopping = true;
        tick();
      };
      if (act("stop") && !d.stopping) p.append(x);
    };
    p.onclick = () => navigator.onLine || f.dispatchEvent(new CustomEvent("redraw", { bubbles: true }));
    tick();
    const t = setInterval(() => (p.isConnected ? tick() : clearInterval(t)), 1000);
    return p;
  }
  function queued({ q, text }: Queued): HTMLElement {
    const r = h("div", "qd", h("span", "qt", text));
    r.dataset["q"] = String(q);
    const now = btn("send now", "primary", undefined, act("steer"));
    const edit = btn("edit");
    const rm = btn("remove", "bad", undefined, act("unqueue"));
    now.onclick = () => post(act("steer"), { q }, now);
    edit.onclick = () => {
      [d.q, ta.value, d.nonce] = [q, text, undefined];
      c.store.put(key, text);
      grow();
      ta.focus();
      draw();
    };
    rm.onclick = () => post(act("unqueue"), { q }, rm);
    r.append(now, edit, rm);
    return r;
  }
  function status(): HTMLElement {
    const s = h("p", `cs ${d.st === "failed" ? "r" : "m"}`, SAID[d.st ?? ""] ?? "");
    if (d.st !== "failed") return s;
    const x = btn("retry", "bad");
    x.onclick = () => send();
    s.append(" ", x);
    return s;
  }
  function draw() {
    if (!b.working) d.stopping = d.steer = false;
    const top: HTMLElement[] = b.working ? [working()] : [];
    top.push(...(b.queued ?? []).map(queued));
    if (d.files.length) top.push(attached(d, draw, transfer));
    if (d.files.some((r) => r.state !== "done")) go.setAttribute("aria-disabled", "true"); else go.removeAttribute("aria-disabled");
    if (d.st) top.push(status());
    ta.setAttribute("aria-label", (ta.placeholder = b.placeholder ?? "") || "Message");
    const said = d.q != null ? "save" : b.working ? "queue" : (b.label ?? "");
    if (p) p.morph(empty());
    else go.setAttribute("aria-label", ((go.firstElementChild ?? go).textContent = said) || "send");
    if (d.st === "sending") go.setAttribute("aria-busy", "true"); else go.removeAttribute("aria-busy");
    if (d.steer) row.append(st); else st.remove();
    const picks = el("div", "pk");
    for (const { name: n, ...ch } of b.chips ?? []) {
      const pick = (v: string) => ((d.picks[n] = v), draw());
      picks.append(iconed(chip(n, ch.all, String(d.picks[n] ?? ch.cur ?? ""), act("model"), post, pick), ch.icon));
    }
    const main = pill && b.dictating ? dictating(b.dictating, ta.value, post, () => (d.nonce ??= nonce())) : row;
    for (const k of Array.from(f.children)) if (k !== main) k.remove();
    if (main.parentNode !== f) f.append(main);
    if (pill && picks.childElementCount) top.push(picks);
    main.before(...top);
    if (!pill && picks.childElementCount) row.after(picks);
  }
  draw();
  setTimeout(grow);
  return fillInto(f, ta);
}
