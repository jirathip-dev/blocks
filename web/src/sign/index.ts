import { type FileRow, fill, type OnFile, type Picked, send, sized, slug } from "../core/field/files.ts";
import type { Rules } from "../core/gesture.ts";
import type { SignatureField } from "../gen/types.ts";
import { steered } from "../gesture.ts";

type Pt = { x: number; y: number; w: number };
type Word = (key: string) => string;
type Pad = { el: HTMLElement; clear(): void; png(): Promise<Blob | null> };
type Opts = { w: Word; file?: OnFile | undefined; about: Omit<Picked, "name" | "mime" | "size" | "progress" | "signal">; changed(ids: string[], busy: { up: number; failed: number }, commit: boolean): void };

const WIDE = 600;
const MARGIN = 16;
const MAX: [number, number] = [1200, 400];

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", ...kids: (Node | string)[]) => {
  const e = document.createElement(tag);
  e.className = cls;
  e.append(...kids);
  return e;
};
const btn = (label: string, f: () => unknown, cls = "", name = "", off = false) => {
  const b = Object.assign(el("button", cls, el("span", "", label)), { type: "button", disabled: off, onclick: f });
  if (name) b.setAttribute("aria-label", name);
  return b;
};
const hidden = <T extends HTMLElement>(e: T) => (e.setAttribute("aria-hidden", "true"), e);

function ink(x: CanvasRenderingContext2D, strokes: Pt[][], k: number, dx: number, dy: number) {
  x.lineCap = "round";
  x.lineJoin = "round";
  const at = (p: Pt) => [(p.x - dx) * k, (p.y - dy) * k] as const;
  for (const s of strokes) {
    const first = s[0];
    if (!first) continue;
    if (s.length === 1) {
      x.beginPath();
      x.arc(...at(first), (first.w * k) / 2, 0, Math.PI * 2);
      x.fill();
      continue;
    }
    let from = at(first);
    s.forEach((p, i) => {
      const next = s[i + 1];
      if (!i) return;
      const to = next ? at({ x: (p.x + next.x) / 2, y: (p.y + next.y) / 2, w: p.w }) : at(p);
      x.beginPath();
      x.moveTo(...from);
      x.quadraticCurveTo(...at(p), ...to);
      x.lineWidth = p.w * k;
      x.stroke();
      from = to;
    });
  }
}

function png(strokes: Pt[][]): Promise<Blob | null> {
  const all = strokes.flat();
  if (!all.length) return Promise.resolve(null);
  const x0 = Math.min(...all.map((p) => p.x - p.w)) - MARGIN, y0 = Math.min(...all.map((p) => p.y - p.w)) - MARGIN;
  const bw = Math.max(...all.map((p) => p.x + p.w)) + MARGIN - x0, bh = Math.max(...all.map((p) => p.y + p.w)) + MARGIN - y0;
  const k = Math.min(2, MAX[0] / bw, MAX[1] / bh);
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(bw * k), height: Math.round(bh * k) });
  const x = c.getContext("2d");
  if (x) ink(x, strokes, k, x0, y0);
  return new Promise((done) => c.toBlob(done, "image/png"));
}

function lettered(name: string, face: string): Promise<Blob | null> {
  const size = 64, c = document.createElement("canvas"), x = c.getContext("2d");
  if (!x || !name) return Promise.resolve(null);
  x.font = `${size}px ${face}`;
  const bw = x.measureText(name).width + MARGIN * 2, bh = size * 1.5 + MARGIN * 2, k = Math.min(2, MAX[0] / bw, MAX[1] / bh);
  Object.assign(c, { width: Math.round(bw * k), height: Math.round(bh * k) });
  x.font = `${size * k}px ${face}`;
  x.textBaseline = "middle";
  x.fillText(name, MARGIN * k, c.height / 2);
  return new Promise((done) => c.toBlob(done, "image/png"));
}

function pad(w: Word, o: { off: boolean; open?: (() => void) | undefined; inPlace?: (() => boolean) | undefined; drawn?: (() => void) | undefined }): Pad {
  const canvas = hidden(el("canvas"));
  const box = el("div", o.off ? "sigp off" : "sigp", canvas, hidden(el("span", "sigx", "×")), hidden(el("span", "sigh", w(o.off ? "signOff" : "signHere"))));
  box.setAttribute("role", "img");
  const strokes: Pt[][] = [];
  let last: { x: number; y: number; t: number } | undefined;
  const name = () => box.setAttribute("aria-label", `${w("signPad")}: ${w(strokes.length ? "signed" : "signEmpty")}`);
  const paint = (live: Pt[] | null) => {
    const r = window.devicePixelRatio || 1, cw = Math.round(box.clientWidth * r), ch = Math.round(box.clientHeight * r);
    if (canvas.width !== cw || canvas.height !== ch) Object.assign(canvas, { width: cw, height: ch });
    const x = canvas.getContext("2d");
    box.classList.toggle("ink", strokes.length > 0 || !!live);
    name();
    if (!x) return;
    x.clearRect(0, 0, cw, ch);
    x.strokeStyle = x.fillStyle = getComputedStyle(box).color;
    ink(x, live ? [...strokes, live] : strokes, r, 0, 0);
  };
  const point = (e: PointerEvent): Pt => {
    const b = box.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    const pen = e.pointerType === "pen" && e.pressure > 0;
    const speed = last && e.timeStamp > last.t ? Math.hypot(x - last.x, y - last.y) / (e.timeStamp - last.t) : 0;
    last = { x, y, t: e.timeStamp };
    return { x, y, w: pen ? 1.5 + 1.5 * e.pressure : 3 - 1.5 * Math.min(1, speed / 2) };
  };
  const opens = () => !!o.open && !(o.inPlace?.() ?? false);
  if (o.open && !o.off) {
    box.tabIndex = 0;
    box.onclick = () => opens() && o.open?.();
    box.onkeydown = (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      o.open?.();
    };
  }
  if (!o.off) {
    let cur: Pt[] = [];
    const done = (s: Pt[]) => (strokes.push(s), (cur = []), paint(null), o.drawn?.(), true);
    box.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || opens()) return;
      last = undefined;
      cur = [point(e)];
    });
    box.addEventListener("pointermove", (e) => {
      if (!cur.length || !e.buttons) return;
      const all = e.getCoalescedEvents?.() ?? [];
      for (const c of all.length ? all : [e]) cur.push(point(c));
    });
    const rules: Rules<null, null, Pt[], Pt[]> = { word: () => "draw", start: () => [], candidate: (_b, _g, r) => r, nudge: () => null, steps: () => [], says: () => w("signed") };
    steered(box, { rules, grab: null, now: () => null, reach: () => [...cur], show: (c) => paint(c), send: done, tap: () => cur.length && done(cur), skip: opens });
  }
  name();
  return { el: box, clear: () => ((strokes.length = 0), paint(null)), png: () => png(strokes) };
}

function sign(label: string, w: Word): Promise<Blob | undefined> {
  const dlg = el("dialog", "sigd");
  dlg.setAttribute("aria-label", label);
  return new Promise((done) => {
    const close = (out?: Blob) => (dlg.close(), dlg.remove(), done(out));
    const ok = btn(w("signDone"), async () => close((await p.png()) ?? undefined), "primary", "", true);
    const clear = btn(w("signClear"), () => (p.clear(), (ok.disabled = clear.disabled = true)), "", "", true);
    const p = pad(w, { off: false, drawn: () => (ok.disabled = clear.disabled = false) });
    const head = el("div", "sign", btn(w("cancel"), () => close()), el("span", "tw", label));
    dlg.append(el("div", "sigw", head, el("p", "sigt", w("sideways")), p.el, el("div", "sigb", clear, ok)));
    dlg.addEventListener("cancel", (e) => (e.preventDefault(), close()));
    document.body.append(dlg);
    dlg.showModal();
  });
}

function inked(src: string, label: string): HTMLElement {
  const i = el("span", "sigi");
  i.setAttribute("role", "img");
  i.setAttribute("aria-label", label);
  i.style.setProperty("--sig", `url("${src.replace(/"/g, "%22")}")`);
  return i;
}

/// Draws a signature field into `box`: its pad, or with [type your name instead] a name input drawn in a script face, or its signature small with [change]; read-only, the image only. The PNG goes to the file handler as `<label>.png`.
export function signing(box: HTMLElement, x: SignatureField, o: Opts): { sent(): string[]; busy(): { up: number; failed: number } } {
  const w = o.w, label = x.label ?? x.name, off = !o.file, locked = x.enabled === false;
  let row: FileRow | undefined = x.file ? { name: x.file.name ?? x.file.id, size: 0, mime: "image/png", state: "done", part: 1, id: x.file.id, src: x.file.src ?? undefined } : undefined;
  let kept: FileRow | undefined, editing = !row, p: Pad | undefined, typing = false, alt: string | undefined;
  const typed = Object.assign(el("input", "sigy"), { type: "text", autocomplete: "name" });
  typed.setAttribute("aria-label", `${w("signName")}: ${label}`);
  typed.onchange = async () => {
    const name = typed.value.trim();
    if (!name) return clear();
    const blob = await lettered(name, getComputedStyle(typed).fontFamily);
    if (typed.value.trim() === name) take(blob, false, name);
  };
  const ids = () => (row?.state === "done" && row.id != null ? [row.id] : []);
  const busy = () => ({ up: row?.state === "uploading" ? 1 : 0, failed: row?.state === "failed" ? 1 : 0 });
  const changed = (commit: boolean) => (paint(), o.changed(ids(), busy(), commit));
  const go = (r: FileRow) => o.file && send(r, o.file, o.about, () => row === r && changed(r.state === "done"));
  const take = (blob: Blob | null | undefined, inPlace: boolean, name?: string) => {
    if (!blob) return;
    alt = name;
    if (row !== kept) row?.stop?.abort();
    const r: FileRow = { name: `${slug(label, "signature")}.png`, size: blob.size, mime: "image/png", state: "uploading", part: 0, blob, src: URL.createObjectURL(blob) };
    [row, kept, editing] = [r, undefined, inPlace];
    if (!inPlace) p = undefined;
    changed(false);
    go(r);
  };
  const wide = () => box.clientWidth >= WIDE;
  const full = async () => take(await sign(label, w), false);
  const line = (r: FileRow) => {
    if (r.state === "uploading") return fill(w("uploading"), { p: Math.round(r.part * 100) });
    if (r.state === "failed") return w("failed");
    return [r.name, r.size ? sized(r.size) : ""].filter(Boolean).join(" · ");
  };
  const shown = (r: FileRow) => (r.src ? inked(r.src, alt ?? label) : el("span", "fun", r.name));
  const named = (k: string, f: () => unknown, dim = off) => btn(w(k), f, "", `${w(k)}: ${label}`, dim);
  const clear = () => (p?.clear(), (typed.value = ""), row !== kept && row?.stop?.abort(), (row = kept), changed(true));
  const paint = (to?: string) => {
    const held = document.activeElement instanceof HTMLElement && box.contains(document.activeElement) ? document.activeElement.getAttribute("aria-label") : null;
    draw();
    const focus = to ?? held;
    if (focus) ([...box.querySelectorAll<HTMLElement>("[aria-label]")].find((e) => e.getAttribute("aria-label") === focus) ?? box.querySelector("button"))?.focus();
  };
  const draw = () => {
    const error = x.error ? [el("span", "fe", x.error)] : [];
    if (locked) return box.replaceChildren(...error, ...(row ? [shown(row)] : []));
    const status = row && (!editing || row.state !== "done") ? [el("span", row.state === "failed" ? "fus bad" : "fus", line(row))] : [];
    const retry = row?.state === "failed" ? [named("retry", () => row && go(row), false)] : [];
    if (row && !editing) {
      const change = named("signChange", () => (wide() || typing ? (([kept, editing, p] = [row, true, undefined]), paint()) : full()));
      return box.replaceChildren(...error, shown(row), el("div", "fub", ...status, ...retry, change));
    }
    const at = (p ??= pad(w, { off, open: full, inPlace: wide, drawn: async () => take(await at.png(), true) }));
    const swap = x.typed === false || off ? [] : [named(typing ? "signDraw" : "signType", () => ((typing = !typing), paint(typing ? `${w("signName")}: ${label}` : `${w("signType")}: ${label}`)))];
    const back = kept ? [named("cancel", () => (([row, kept, editing, p] = [kept, undefined, false, undefined]), paint()), false)] : [];
    box.replaceChildren(...error, typing ? typed : at.el, el("div", "fub", named("signClear", clear), ...swap, ...back, ...status, ...retry));
  };
  paint();
  return { sent: ids, busy };
}
