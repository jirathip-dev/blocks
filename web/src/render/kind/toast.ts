import { haptic } from "../../core/haptic.ts";
import { toneGlyph, toneVar } from "../../core/text.ts";
import type { Toast } from "../../gen/types.ts";
import { fallback } from "../block.ts";
import type { Ctx } from "../ctx.ts";
import { btn, h } from "../dom.ts";


/// A toast's tick, glyph and text, in its tone: `ok`, `warn`, `bad`, `working` (three stepping dots), else plain.
export function line(t: Toast, cls: string): HTMLElement {
  const tone = t.tone === "working" || toneGlyph.has(t.tone ?? "") ? (t.tone ?? "") : "";
  const tv = toneVar(t.tone);
  const glyph = tone === "working" ? h("i", "tsg", h("b", "", "•"), h("b", "", "•"), h("b", "", "•")) : h("i", "tsg", toneGlyph.get(tone) ?? "");
  glyph.setAttribute("aria-hidden", "true");
  const e = h("div", ["tst", cls, tone || (tv ? t.tone : "")].filter(Boolean).join(" "), glyph, h("span", "tsx", t.title));
  if (tv) {
    e.style.setProperty("--tt", `var(--tone-${t.tone},var(--l))`);
    e.style.setProperty("--tf", `var(--tone-${t.tone},var(--fg))`);
  }
  return e;
}

/// Sends an undo from its button `b`, showing `label…` while it goes; `sent` runs once it went.
export function undoing(b: HTMLElement, send: (b: HTMLElement) => Promise<boolean>, sent: () => void) {
  const label = b.textContent ?? "";
  b.onclick = async () => {
    if (b.hasAttribute("aria-busy")) return;
    b.replaceChildren(h("span", "", `${label}…`));
    if (await send(b)) return sent();
    b.replaceChildren(h("span", "", label));
  };
}

export function toast(b: Toast, c: Ctx): HTMLElement {
  if (!b.title) return fallback({ ...b, fallback: b.fallback ?? { title: "Done" } }, c);
  const felt = `haptic:${String(b.id)}`;
  if (b.haptic && b.id != null && !c.open.has(felt)) {
    c.open.add(felt);
    haptic(b.haptic);
  }
  const e = line(b, "inl");
  const u = b.undo;
  if (!u) return e;
  const x = btn(u.label || "undo", "", undefined, u.action);
  undoing(x, (x) => c.act({ action: u.action, block: b.id, values: u.values ?? {}, confirm: u.confirm }, x), () => e.remove());
  e.append(x);
  return e;
}
