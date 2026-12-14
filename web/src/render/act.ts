import type { Act, Confirm, Haptic, Tap } from "../gen/types.ts";
import { linkable } from "../core/check.ts";
import { actionOf } from "../core/eval.ts";
import { haptic } from "../core/haptic.ts";
import { type Ctx, sent } from "./ctx.ts";
import { decorate } from "./dom.ts";

export { linkable };
export const urlOf = (t?: Tap | null): string | undefined => (t?.url != null && linkable(t.url) ? t.url : undefined);
/// The action a tap sends: the tap's own when it goes nowhere else, else `action`.
export const sends = (t?: Tap | null, action?: unknown): unknown => (t ? (t.url != null || t.open != null || t.sheet != null ? null : t.action) : action);
/// Marks `e` with the action a tap on it sends, as `data-action`.
export const acts = <E extends HTMLElement>(e: E, action: unknown): E => {
  if (typeof action === "string" && action) e.dataset["action"] = action;
  return e;
};
/// Marks an act's button with the action its `enabled` turns off, as `data-act`, and applies its pressed and kbd metadata.
export const offable = <E extends HTMLElement>(e: E, a: Act): E => {
  const k = actionOf(a);
  if (k) e.dataset["act"] = k;
  return decorate(e, { kbd: a.kbd, pressed: a.pressed });
};

const drawn = new WeakMap<Element, () => Record<string, unknown> | null>();

/// Lets a button or act naming the form `f` read the values its fields send, or null while it waits on a file or hold.
export const readable = (f: Element, read: () => Record<string, unknown> | null) => void drawn.set(f, read);

function formNear(from: Element, id: string): { f: Element; v: Record<string, unknown> } | null | undefined {
  for (let e: Element | null = from; e; e = e.parentElement) {
    const f = [e, ...e.querySelectorAll<HTMLElement>(".form")].find((x): x is HTMLElement => x instanceof HTMLElement && x.dataset["id"] === id && drawn.has(x));
    const read = f && drawn.get(f);
    if (f && read) {
      const v = read();
      return v === null ? null : { f, v };
    }
  }
  return undefined;
}

type Trigger = { action?: string | null | undefined; values?: Record<string, unknown> | null | undefined; confirm?: Confirm | null | undefined; haptic?: Haptic | null | undefined; form?: string | null | undefined; tap?: Tap | null | undefined };

/// Runs a button or act `a` pressed at `x`: follows its tap, else sends its action with the named form's values over its own.
export function fire(a: Trigger, x: HTMLElement, c: Ctx, block?: string | null) {
  if (a.tap) return (haptic(a.haptic), c.tap(a.tap));
  const f = a.form ? formNear(x, a.form) : undefined;
  if (f === null) return;
  const values = f ? { ...a.values, ...f.v } : (a.values ?? {});
  const post = { action: a.action, ...(block !== undefined ? { block } : {}), values, confirm: a.confirm, haptic: a.haptic };
  void c.act(post, x).then((ok) => ok && f && sent(f.f, c.store));
}

export function toggle(e: HTMLElement, id: unknown, c: Ctx, folds = false) {
  const k = `${folds ? "" : "sw:"}${id}`;
  if (c.open.has(k)) c.open.delete(k);
  else c.open.add(k);
  if (folds) e.dispatchEvent(new CustomEvent("redraw", { bubbles: true }));
  else if (e.nextElementSibling instanceof HTMLElement) e.nextElementSibling.hidden = !c.open.has(k);
}
