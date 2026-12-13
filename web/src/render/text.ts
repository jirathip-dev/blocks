import type { Label, Toned } from "../gen/types.ts";
import { words } from "../gen/words.ts";
import { splitFence, value } from "../core/text.ts";
import { isBlk } from "../core/tree.ts";
import { el, esc, h } from "./dom.ts";

export const tone = (v: Toned): Label => (typeof v === "string" ? { text: v } : v);

export const copyWord = (k: "copy" | "copied", th: boolean): string => words[k]?.[th ? 1 : 0] ?? "";

export function wireCopy(root: Element, th: boolean): void {
  const boxes = root.classList.contains("pcode") ? [root] : Array.from(root.querySelectorAll(".pcode"));
  for (const box of boxes) {
    const b = box.querySelector<HTMLButtonElement>(".cpy");
    if (!b) continue;
    const label = b.firstElementChild ?? b;
    let timer: ReturnType<typeof setTimeout> | undefined;
    b.onclick = (e) => {
      e.stopPropagation();
      const text = Array.from(box.querySelectorAll("pre"), (p) => p.textContent ?? "").join("\n");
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
        return `<div class="pcode"><div class="pcode-h">${tag}<button type="button" class="cpy"><span class="as-button-label">${esc(copyWord("copy", th))}</span></button></div><pre><code${cls}>${esc(body)}</code></pre></div>`;
      }
      const plain = i > 0 && part.startsWith("\n") ? part.slice(1) : part;
      return esc(plain).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/~~([^~]+)~~/g, "<s>$1</s>").replace(link, a).replace(/\n/g, "<br>");
    })
    .join("");
}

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
