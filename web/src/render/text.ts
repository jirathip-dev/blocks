import type { Label, Toned } from "../gen/types.ts";
import { words } from "../gen/words.ts";
import { splitFence, value } from "../core/text.ts";
import { codeLang, codeLines as readCode, roleClass, type Run } from "../core/syntax.ts";
import { isBlk } from "../core/tree.ts";
import { el, esc, h } from "./dom.ts";

export const tone = (v: Toned): Label => (typeof v === "string" ? { text: v } : v);

export const copyWord = (k: "copy" | "copied", th: boolean): string => words[k]?.[th ? 1 : 0] ?? "";

function copyTextOf(box: Element): string {
  return Array.from(box.querySelectorAll("pre"), (pre) => {
    const clns = pre.querySelector(":scope > .clns");
    return clns ? Array.from(clns.children, (c) => (c.querySelector(":scope > .ctx") ?? c).textContent ?? "").join("\n") : (pre.textContent ?? "");
  }).join("\n");
}

/// A line-number gutter: the first drawn line's number, the tap a number sends, and the marked line.
export type Gutter = { first: number; digits: number; tap?: ((line: number) => void) | undefined; mark?: number | null | undefined };

export const drawRuns = (runs: readonly Run[]): Node[] => runs.map(([r, t]) => (r ? h("span", roleClass(r), t) : document.createTextNode(t)));

/// The coloured runs of each line of a fence's `text`, or undefined when its `lang` is not one blocks colours.
export const coloured = (lang: string | null | undefined, text: string): Run[][] | undefined => (codeLang(lang) ? readCode(lang, text) : undefined);

function number(n: number, g: Gutter): HTMLElement {
  if (!g.tap) {
    const s = h("span", "cno", String(n));
    s.setAttribute("aria-hidden", "true");
    return s;
  }
  const b = h("button", "cno", String(n));
  b.type = "button";
  b.setAttribute("aria-label", `Line ${n}`);
  const tap = g.tap;
  b.onclick = (e) => {
    e.stopPropagation();
    tap(n);
  };
  return b;
}

/// Build a `<code>` element: `.clns` / `.cln` line spans when `highlight` is non-empty or a `gutter` numbers them, each line's `runs` coloured.
export function codeLines(text: string, lang: string, highlight: ReadonlySet<number>, startLine = 1, runs?: Run[][], gutter?: Gutter): HTMLElement {
  const sx = runs ? [lang, "sx"].filter(Boolean).join(" ") : lang;
  if (!highlight.size && !gutter) {
    if (!runs) return h("code", lang, text);
    const shown = runs.slice(0, text.split("\n").length);
    return h("code", sx, ...shown.flatMap((r, i) => (i ? [document.createTextNode("\n"), ...drawRuns(r)] : drawRuns(r))));
  }
  const cls = sx ? `${sx} clns` : "clns";
  const rows = text.split("\n").map((line, i) => {
    const at = startLine + i;
    const lit = highlight.has(at) || (gutter?.mark != null && gutter.mark === gutter.first + at - 1);
    const r = runs?.[i];
    const body = r ? drawRuns(r) : [line];
    if (!gutter) return h("span", lit ? "cln hl" : "cln", ...body);
    return h("span", lit ? "cln hl" : "cln", number(gutter.first + at - 1, gutter), h("span", "ctx", ...body));
  });
  const code = h("code", cls, ...rows);
  if (gutter) code.style.setProperty("--gw", String(gutter.digits));
  return code;
}

/// Wire a Copy button on every `.pcode` and `.tob-box` under `root`.
export function wireCopy(root: Element, th: boolean): void {
  const boxes = root.matches(".pcode, .tob-box") ? [root] : Array.from(root.querySelectorAll(".pcode, .tob-box"));
  for (const box of boxes) {
    const b = box.querySelector<HTMLButtonElement>(".cpy");
    if (!b) continue;
    const label = b.querySelector(".as-button-label") ?? b.firstElementChild ?? b;
    let timer: ReturnType<typeof setTimeout> | undefined;
    b.onclick = (e) => {
      e.stopPropagation();
      const text = copyTextOf(box);
      void navigator.clipboard?.writeText(text).then(() => {
        label.textContent = copyWord("copied", th);
        clearTimeout(timer);
        timer = setTimeout(() => {
          label.textContent = copyWord("copy", th);
        }, 1500);
      });
    };
  }
}

/// Attach an automatic Wrap toggle before Copy whenever unwrapped code overflows horizontally.
export function wireCodeWrap(box: HTMLElement, head: HTMLElement): void {
  if (head.querySelector(".wrp")) return;
  const pill = h("span", "ctl-pill", "Wrap");
  const wrp = h("button", "wrp", pill);
  wrp.type = "button";
  wrp.setAttribute("aria-label", "Wrap lines");
  wrp.setAttribute("aria-pressed", "false");
  let wrapped = false;
  let unwrappedWidth = 0;
  const apply = () => {
    box.classList.toggle("is-wrapped", wrapped);
    wrp.setAttribute("aria-pressed", String(wrapped));
    pill.textContent = wrapped ? "✓ Wrap" : "Wrap";
  };
  const mount = (show: boolean) => {
    if (show && wrp.parentElement !== head) {
      const cpy = head.querySelector(".cpy");
      if (cpy) head.insertBefore(wrp, cpy);
      else head.append(wrp);
    } else if (!show && wrp.parentElement === head) {
      wrp.remove();
    }
  };
  const measure = () => {
    const pres = Array.from(box.querySelectorAll<HTMLElement>("pre"));
    let avail = 0;
    let need = 0;
    for (const p of pres) {
      if (p.clientWidth > avail) avail = p.clientWidth;
      if (!wrapped && p.scrollWidth > need) need = p.scrollWidth;
    }
    if (avail <= 0) return;
    if (!wrapped) unwrappedWidth = need;
    const over = unwrappedWidth > avail + 1;
    mount(over);
    if (!over && wrapped) {
      wrapped = false;
      apply();
    }
  };
  wrp.onclick = (e) => {
    e.stopPropagation();
    wrapped = !wrapped;
    apply();
  };
  box.addEventListener("toggle", () => queueMicrotask(measure), true);
  if (typeof ResizeObserver === "function") new ResizeObserver(measure).observe(box);
  queueMicrotask(measure);
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(measure);
}

export function md(s: unknown, refs = false, th = false): string {
  const link = new RegExp(String.raw`\[([^\]]+)\]\((https?:[^)\s]+)\)|(https?:\/\/[^\s<]*[^\s<.,;:!?)])|\b(${refs ? "t\\d+" : "(?!)"})\b`, "g");
  const a = (_: string, t: string, u: string, bare: string, ref: string) =>
    ref ? `<a href="#" data-thread="${ref}">${ref}</a>` : `<a href="${u ?? bare}" target=_blank rel=noopener>${t ?? bare}</a>`;
  return String(s ?? "")
    .split("```")
    .map((part, i) => {
      if (i % 2) {
        const [lang, body] = splitFence(part);
        const tag = lang ? `<span class="pcode-l">${esc(lang)}</span>` : "";
        const runs = coloured(lang, body);
        const drawn = runs ? runs.map((l) => l.map(([r, t]) => (r ? `<span class="${roleClass(r)}">${esc(t)}</span>` : esc(t))).join("")).join("\n") : esc(body);
        const cls = lang ? ` class="lang-${esc(lang)}${runs ? " sx" : ""}"` : "";
        return `<div class="pcode"><div class="pcode-h">${tag}<button type="button" class="cpy"><span class="ctl-pill as-button-label">${esc(copyWord("copy", th))}</span></button></div><pre><code${cls}>${drawn}</code></pre></div>`;
      }
      const plain = i > 0 && part.startsWith("\n") ? part.slice(1) : part;
      return esc(plain).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/~~([^~]+)~~/g, "<s>$1</s>").replace(link, a).replace(/\n/g, "<br>");
    })
    .join("");
}

/// The rich text field's Markdown as `md` draws it, plus what its toolbar writes: italic, underline (`<ins>`), bulleted and numbered lists, a blank line between paragraphs.
export function rich(s: unknown, th = false): string {
  return String(s ?? "")
    .split(/(```[\s\S]*?```)/)
    .map((part, i) => (i % 2 ? md(part, false, th) : blocks(part, th)))
    .join("");
}

const listTag = (bullet: string | undefined) => (bullet ? "ul" : "ol");

function blocks(s: string, th: boolean): string {
  const out: string[] = [];
  let list = "";
  let para: string[] = [];
  const shut = () => {
    if (para.length) out.push(`<p>${para.join("<br>")}</p>`);
    if (list) out.push(`</${list}>`);
    para = [];
    list = "";
  };
  for (const line of s.split("\n")) {
    const m = /^\s*(?:([-*+])|\d+[.)])\s+(.*)$/.exec(line);
    const tag = m ? listTag(m[1]) : "";
    const body = marks(md(m ? m[2] : line, false, th));
    if (tag !== list || !line.trim()) shut();
    if (tag && !list) out.push(`<${(list = tag)}>`);
    if (tag) out.push(`<li>${body}</li>`);
    else if (line.trim()) para.push(body);
  }
  shut();
  return out.join("");
}

const marks = (html: string) => html.replace(/&#60;ins&#62;(.+?)&#60;\/ins&#62;/g, "<ins>$1</ins>").replace(/(^|[^*\w])\*(?=\S)([^*]+?)\*(?![*\w])/g, "$1<i>$2</i>");

export const ticked = (v: unknown): Node | string => {
  if (isBlk(v) && typeof v["get"] === "string") {
    const s = el("span", "");
    s.dataset["get"] = v["get"];
    return s;
  }
  if (!(isBlk(v) && ("since" in v || "until" in v))) return value(v);
  const s = h("span", "", value(v));
  s.dataset["tick"] = JSON.stringify(v);
  return s;
};
/// Redraws every age under `root`; the shell calls it once a second.
export const tick = (root: ParentNode) =>
  root.querySelectorAll<HTMLElement>("[data-tick]").forEach((e) => {
    const t = value(JSON.parse(e.dataset["tick"] ?? "null"));
    if (e.textContent !== t) e.textContent = t;
  });
