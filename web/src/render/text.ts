import type { Label, Toned } from "../gen/types.ts";
import { words } from "../gen/words.ts";
import { splitFence, value } from "../core/text.ts";
import { isBlk } from "../core/tree.ts";
import { el, esc, h } from "./dom.ts";

export const tone = (v: Toned): Label => (typeof v === "string" ? { text: v } : v);

export const copyWord = (k: "copy" | "copied", th: boolean): string => words[k]?.[th ? 1 : 0] ?? "";

function copyTextOf(box: Element): string {
  return Array.from(box.querySelectorAll("pre"), (pre) => {
    const clns = pre.querySelector(":scope > .clns");
    return clns ? Array.from(clns.children, (c) => c.textContent ?? "").join("\n") : (pre.textContent ?? "");
  }).join("\n");
}

/// Build a `<code>` element, emitting `.clns` / `.cln` line spans only when `highlight` is non-empty.
export function codeLines(text: string, lang: string, highlight: ReadonlySet<number>, startLine = 1): HTMLElement {
  if (!highlight.size) return h("code", lang, text);
  const cls = lang ? `${lang} clns` : "clns";
  const rows = text.split("\n").map((line, i) => h("span", highlight.has(startLine + i) ? "cln hl" : "cln", line));
  return h("code", cls, ...rows);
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
        const cls = lang ? ` class="lang-${esc(lang)}"` : "";
        return `<div class="pcode"><div class="pcode-h">${tag}<button type="button" class="cpy"><span class="ctl-pill as-button-label">${esc(copyWord("copy", th))}</span></button></div><pre><code${cls}>${esc(body)}</code></pre></div>`;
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
