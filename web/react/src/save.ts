import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Autosave, SaveState } from "../../src/core/index.ts";
import { said } from "../../src/core/kind/form.ts";
import type { Ctx } from "./act.ts";
import { h } from "./h.ts";

/// A form's or lines' autosave, as the HTML renderer's: its status line, and `edited` that marks it unsaved and sends once `wait` ms after the last edit; a refused send shows the conflict and sends no more.
export function useAutosave(a: Autosave | null | undefined, cx: Ctx, block: string | null | undefined, values: () => Record<string, unknown>): [ReactNode, () => void] {
  const [state, set] = useState<SaveState | null>(a?.state ?? null);
  const now = useRef(state);
  const latest = useRef({ cx, values });
  latest.current = { cx, values };
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const go = (s: SaveState | null) => {
    now.current = s;
    set(s);
  };
  useEffect(() => go(a?.state ?? null), [a?.state, a?.version]);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!a) return [null, () => {}];
  const send = () => {
    go("saving");
    const v = { ...latest.current.values(), ...(a.version != null ? { version: a.version } : {}) };
    void latest.current.cx
      .act({ action: a.action, block, values: v })
      .catch(() => false)
      .then((ok) => now.current === "saving" && go(ok ? "saved" : "conflict"));
  };
  const edited = () => {
    if (now.current === "conflict") return;
    go("dirty");
    clearTimeout(timer.current);
    timer.current = setTimeout(send, a.wait ?? 800);
  };
  return [h("p", "save", { role: "status", "data-state": state ?? "" }, said(state)), edited];
}
