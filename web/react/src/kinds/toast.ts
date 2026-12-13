import { createElement, type ReactNode, useContext, useEffect, useState } from "react";
import { haptic, type Toast, toneGlyph, toneVar } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { Fallen } from "../block.ts";
import { btn, type V } from "../draw.ts";
import { type Attrs, h, styled } from "../h.ts";

function line(t: Toast, cls: string, attrs: Attrs | null, undo: ReactNode = null) {
  const tt = toneVar(t.tone, "var(--l)");
  const tf = toneVar(t.tone, "var(--fg)");
  const tone = t.tone === "working" || toneGlyph.has(t.tone ?? "") || tt ? (t.tone ?? "") : "";
  const dots = tone === "working" ? [h("b", "", null, "•"), h("b", "", null, "•"), h("b", "", null, "•")] : [toneGlyph.get(tone) ?? ""];
  const own = tt && tf ? styled(attrs ?? {}, { "--tt": tt, "--tf": tf }) : attrs;
  return h("div", ["tst", cls, tone].filter(Boolean).join(" "), own, h("i", "tsg", { "aria-hidden": "true" }, ...dots), h("span", "tsx", null, t.title), undo);
}

export function toast({ b, hooks }: V<Toast>) {
  const cx = useContext(Cx);
  const [busy, setBusy] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => haptic(b.haptic), [b.id]);
  if (gone) return null;
  if (!b.title) return createElement(Fallen, { b: { ...b, fallback: b.fallback ?? { title: "Done" } } });
  const u = b.undo;
  if (!u) return line(b, "inl", hooks);
  const label = u.label || "undo";
  const go = async () => {
    if (busy) return;
    setBusy(true);
    if (await cx.act({ action: u.action, block: b.id, values: u.values ?? {}, confirm: u.confirm })) setGone(true);
    else setBusy(false);
  };
  return line(b, "inl", hooks, btn(busy ? `${label}…` : label, "", undefined, u.action, { onClick: go }));
}
