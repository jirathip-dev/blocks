import { padFields, padKeys, padNext, padTyped, type PadKey } from "../core/kind/numpad.ts";
import type { Form } from "../gen/types.ts";
import { word } from "./field/_view.ts";
import type { Ctx } from "./ctx.ts";
import { btn, el } from "./dom.ts";

type Pad = { inputs: HTMLInputElement[]; edits: { at: number; was: string }[]; typed: Set<HTMLInputElement>; at: number };

const put = (p: Pad, i: HTMLInputElement, v: string) => {
  i.value = v;
  p.typed.add(i);
  i.dispatchEvent(new Event("input", { bubbles: true }));
};

const nextOf = (p: Pad) => padNext(p.inputs.map((i) => i.value), p.at);

function press(p: Pad, key: PadKey): void {
  if (key === "undo") {
    const e = p.edits.pop();
    const i = e ? p.inputs[e.at] : undefined;
    if (!e || !i) return;
    put(p, i, e.was);
    i.focus();
  } else if (key === "next") {
    const n = nextOf(p);
    if (n != null) p.inputs[n]?.focus();
  } else {
    const i = p.inputs[p.at];
    if (!i) return;
    p.edits.push({ at: p.at, was: i.value });
    put(p, i, padTyped(i.value, key));
    if (document.activeElement !== i) i.focus();
  }
}

function watch(p: Pad, paint: () => void): void {
  for (const [n, i] of p.inputs.entries()) {
    i.inputMode = "none";
    i.addEventListener("focus", () => {
      p.at = n;
      paint();
    });
    i.addEventListener("blur", () => {
      if (p.typed.delete(i)) i.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
}

/// Appends `b`'s number pad to its form `f` when it asks for one: it types into the focused pad field (else the first empty one) with the phone's keyboard kept down.
export function numpad(f: HTMLElement, b: Form, c: Ctx): void {
  const drawn = [...f.querySelectorAll("input")];
  const inputs = padFields(b)
    .map((x) => drawn.find((i) => i.name === x.name))
    .filter((i): i is HTMLInputElement => i !== undefined && !i.disabled && !i.readOnly);
  if (!inputs.length) return;
  const fc = { locale: c.locale ?? {}, store: c.store, key: "", screen: c.screen };
  const w = (k: string) => word(fc, k);
  const p: Pad = { inputs, edits: [], typed: new Set(), at: Math.max(0, inputs.findIndex((i) => !i.value.trim())) };
  const pad = el("div", "numpad");
  pad.setAttribute("role", "group");
  pad.setAttribute("aria-label", w("numpad"));
  const keys = new Map<PadKey, HTMLButtonElement | HTMLAnchorElement>();
  const paint = () => {
    keys.get("undo")?.toggleAttribute("disabled", !p.edits.length);
    keys.get("next")?.toggleAttribute("disabled", nextOf(p) == null);
  };
  for (const [key, glyph, say] of padKeys) {
    const k = btn(glyph ?? w(say ?? ""), `pk${glyph ? "" : ` ${key}`}`);
    if (say) k.setAttribute("aria-label", w(say));
    k.addEventListener("mousedown", (e) => e.preventDefault());
    k.addEventListener("click", () => (press(p, key), paint()));
    keys.set(key, k);
    pad.append(k);
  }
  watch(p, paint);
  f.addEventListener("input", paint);
  paint();
  f.append(pad);
}
