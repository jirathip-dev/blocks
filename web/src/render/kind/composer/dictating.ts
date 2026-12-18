import type { Dictating } from "../../../gen/types.ts";
import type { Blk } from "../../../core/tree.ts";
import { dictated, dictationHeard, dictationLevel } from "../../../core/kind/dictating.ts";
import { btn, el, h, kbds } from "../../dom.ts";

type Post = (action: string, values: Blk, x?: HTMLElement) => Promise<boolean>;

/// A composer's dictation in place of its pill: the words heard after `typed`, a waveform at the level, Stop (Esc) and Send (Return).
export function dictating(d: Dictating, typed: string, post: Post, nonce: () => string): HTMLElement {
  const text = dictated(typed, d);
  const heard = dictationHeard(d);
  const said = h("p", "cpd-t", ...(typed.trim() ? [h("span", "cpd-f", typed.trim()), " "] : []), h("span", "cpd-h", (d.heard ?? "").trim()));
  const wave = h("span", "cpd-w", el("i"), el("i"), el("i"), el("i"), el("i"), el("i"), el("i"));
  wave.setAttribute("aria-hidden", "true");
  wave.style.setProperty("--lv", String(dictationLevel(d)));
  const stop = btn("Stop", "cpd-s", undefined, d.stop);
  stop.setAttribute("aria-label", "Stop and edit");
  stop.append(kbds(["Esc"], stop));
  const halt = () => void post(d.stop, { text }, stop);
  stop.onclick = halt;
  const go = Object.assign(btn("Send", "primary cpd-g", undefined, d.send), { disabled: !heard });
  go.append(kbds(["↩"], go));
  const send = () => void (heard && post(d.send, { text, nonce: nonce() }, go));
  go.onclick = send;
  const box = h("div", "cpd as-surface", h("div", "cpd-l", said), h("div", "cpd-r", wave, stop, go));
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Dictating");
  box.tabIndex = -1;
  box.onkeydown = (e) => {
    if (e.key === "Escape") halt();
    else if (e.key === "Enter" && !e.shiftKey) send();
    else return;
    e.preventDefault();
  };
  setTimeout(() => {
    const a = document.activeElement;
    if (box.isConnected && (!a || a === document.body)) box.focus({ preventScroll: true });
  });
  return box;
}
