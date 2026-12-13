import type { Autosave, SaveState } from "../gen/types.ts";
import type { Ctx } from "./ctx.ts";
import { el } from "./dom.ts";
import { said } from "../core/kind/form.ts";


/// A form's or lines' autosave: `status` shows its state; `edited` marks it unsaved and sends `action` once, `wait` ms after the last edit, with `values` and the version; a refused send shows the conflict and sends no more.
export function autosave(a: Autosave, c: Ctx, block: string | null | undefined, values: () => Record<string, unknown>): { status: HTMLElement; edited: () => void } {
  const status = el("p", "save");
  status.setAttribute("role", "status");
  let state: SaveState | null = a.state ?? null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const show = (s: SaveState | null) => {
    state = s;
    status.dataset["state"] = s ?? "";
    status.textContent = said(s);
  };
  show(state);
  const send = () => {
    show("saving");
    void c
      .act({ action: a.action, block, values: { ...values(), ...(a.version != null ? { version: a.version } : {}) } })
      .catch(() => false)
      .then((ok) => state === "saving" && show(ok ? "saved" : "conflict"));
  };
  const edited = () => {
    if (state === "conflict") return;
    show("dirty");
    clearTimeout(timer);
    timer = setTimeout(send, a.wait ?? 800);
  };
  return { status, edited };
}
