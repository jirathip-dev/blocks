import type { KeyboardEvent, ReactNode } from "react";
import type { Composer } from "../../../../src/core/index.ts";
import { dictated, dictationHeard, dictationLevel } from "../../../../src/core/kind/dictating.ts";
import { btn } from "../../draw.ts";
import { h } from "../../h.ts";

type Post = (action: string, values: Record<string, unknown>) => Promise<boolean>;

/// A pill composer's dictation in place of its `row`, as the HTML renderer draws it: the words heard after `typed`, a waveform, Stop (Esc) and Send (Return); not dictating, the row.
export function dictating(b: Composer, row: ReactNode, typed: string, post: Post, nonce: () => string): ReactNode {
  const d = b.look === "pill" ? b.dictating : null;
  if (!d) return row;
  const text = dictated(typed, d);
  const heard = dictationHeard(d);
  const halt = () => void post(d.stop, { text });
  const send = () => void (heard && post(d.send, { text, nonce: nonce() }));
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape") halt();
    else if (e.key === "Enter" && !e.shiftKey) send();
    else return;
    e.preventDefault();
  };
  const said = h("p", "cpd-t", null, ...(typed.trim() ? [h("span", "cpd-f", null, typed.trim()), " "] : []), h("span", "cpd-h", null, (d.heard ?? "").trim()));
  const wave = h("span", "cpd-w", { "aria-hidden": "true", style: { "--lv": String(dictationLevel(d)) } }, ...Array.from({ length: 7 }, (_, i) => h("i", "", { key: i })));
  const stop = btn("Stop", "cpd-s", undefined, d.stop, { "aria-label": "Stop and edit", onClick: halt }, false, undefined, undefined, { kbd: ["Esc"] });
  const go = btn("Send", "primary cpd-g", undefined, d.send, { onClick: send }, !heard, undefined, undefined, { kbd: ["↩"] });
  return h("div", "cpd as-surface", { key: "cpd", role: "group", "aria-label": "Dictating", tabIndex: -1, onKeyDown: key }, h("div", "cpd-l", null, said), h("div", "cpd-r", null, wave, stop, go));
}
