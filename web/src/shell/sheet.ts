import type { Blk } from "../core/tree.ts";
import { asked } from "../modal.ts";
import { btn, el } from "../render/dom.ts";
import { box as modal } from "../render/kind/modal.ts";

/// A sheet: a modal over the page around a body; `closed` runs before it closes or shows anew.
export type Sheet = ReturnType<typeof sheet>;

/// Where a sheet's back button goes, and the title it names.
export type Back = { title: string; go: () => void };

/// The sheet, hidden; it closes when its modal does.
export function sheet(closed: () => void) {
  const box = el("div", "b-sheet");
  const body = el("div", "b-sheet__body");
  box.hidden = true;
  const close = () => {
    closed();
    box.hidden = true;
    box.replaceChildren();
  };
  box.addEventListener("close", close, true);
  const frame = (title: string, prev?: Back, own = false) => {
    const lead = prev && Object.assign(btn(`‹ ${prev.title}`, "b-back"), { onclick: prev.go });
    if (own && lead) body.querySelector(".mdt")?.before(lead);
    box.replaceChildren(own ? body : modal({ title, blocks: [] }, [body], { done: async () => true, lead }));
    box.hidden = false;
  };
  const show = (title: string, kids: HTMLElement[], prev?: Back) => {
    closed();
    body.replaceChildren(...kids);
    frame(title, prev);
  };
  return { box, body, close, frame, show };
}

/// The confirm dialog over everything in `host`, a modal included: `ask(c)` shows `c`'s title and message and resolves with the button pressed.
export const confirmer =
  (host: HTMLElement) =>
  (c: Blk): Promise<boolean> =>
    asked({ title: String(c["title"] ?? ""), message: c["message"] ? String(c["message"]) : null, ok: c["ok"] ? String(c["ok"]) : null, destructive: c["destructive"] === true }, host);
