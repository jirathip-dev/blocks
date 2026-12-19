import { createElement, type MouseEvent, type ReactNode, type RefObject, useContext, useEffect, useRef, useState } from "react";
import { type Form, padFields, padKeys, padNext, padTyped, type PadKey } from "../../src/core/index.ts";
import { Cx } from "./act.ts";
import { word } from "./fields/_view.ts";
import { h } from "./h.ts";

type Edit = { at: number; was: string };
type Pad = { at: { current: number }; edits: { current: Edit[] } };

const typeInto = (i: HTMLInputElement, v: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(i, v);
  i.dispatchEvent(new Event("input", { bubbles: true }));
};

const keep = (e: MouseEvent) => e.preventDefault();

const inputsOf = (box: RefObject<HTMLDivElement | null>, named: string): HTMLInputElement[] => {
  const drawn = [...(box.current?.parentElement?.querySelectorAll("input") ?? [])];
  return named
    .split("\n")
    .map((n) => drawn.find((i) => i.name === n))
    .filter((i): i is HTMLInputElement => i !== undefined && !i.disabled && !i.readOnly);
};

function press(p: Pad, all: HTMLInputElement[], key: PadKey): void {
  if (key === "undo") {
    const e = p.edits.current.pop();
    const i = e ? all[e.at] : undefined;
    if (!e || !i) return;
    typeInto(i, e.was);
    i.focus();
  } else if (key === "next") {
    const n = padNext(all.map((i) => i.value), p.at.current);
    if (n != null) all[n]?.focus();
  } else {
    const i = all[p.at.current];
    if (!i) return;
    p.edits.current.push({ at: p.at.current, was: i.value });
    typeInto(i, padTyped(i.value, key));
    if (document.activeElement !== i) i.focus();
  }
}

function usePadWatch(box: RefObject<HTMLDivElement | null>, named: string, p: Pad, paint: () => void): void {
  useEffect(() => {
    const all = inputsOf(box, named);
    for (const i of all) i.inputMode = "none";
    if (p.at.current < 0 && all.length) p.at.current = Math.max(0, all.findIndex((i) => !i.value.trim()));
  });
  useEffect(() => {
    const f = box.current?.parentElement;
    if (!f) return;
    const focus = (e: FocusEvent) => {
      const n = inputsOf(box, named).findIndex((i) => i === e.target);
      if (n < 0) return;
      p.at.current = n;
      paint();
    };
    f.addEventListener("focusin", focus);
    f.addEventListener("input", paint);
    paint();
    return () => {
      f.removeEventListener("focusin", focus);
      f.removeEventListener("input", paint);
    };
  }, [named]);
}

function Numpad({ b }: { b: Form }) {
  const cx = useContext(Cx);
  const box = useRef<HTMLDivElement>(null);
  const p: Pad = { at: useRef(-1), edits: useRef<Edit[]>([]) };
  const [can, setCan] = useState({ undo: false, next: true });
  const named = padFields(b)
    .map((x) => x.name)
    .join("\n");
  const paint = () => setCan({ undo: p.edits.current.length > 0, next: padNext(inputsOf(box, named).map((i) => i.value), p.at.current) != null });
  usePadWatch(box, named, p, paint);
  const w = (k: string) => word(cx, k);
  const off = (key: PadKey) => (key === "undo" && !can.undo) || (key === "next" && !can.next) || undefined;
  const tap = (key: PadKey) => (press(p, inputsOf(box, named), key), paint());
  return h(
    "div",
    "numpad",
    { ref: box, role: "group", "aria-label": w("numpad") },
    ...padKeys.map(([key, glyph, say]) =>
      h("button", `pk${glyph ? "" : ` ${key}`}`, { key, type: "button", "aria-label": say ? w(say) : undefined, disabled: off(key), onMouseDown: keep, onClick: () => tap(key) }, h("span", "as-button-label", null, glyph ?? w(say ?? ""))),
    ),
  );
}

/// The number pad under a form that asks for one and has a field it types into: it types into the focused pad field (else the first empty one) with the phone's keyboard kept down.
export const numpad = (b: Form): ReactNode => (padFields(b).length ? createElement(Numpad, { b, key: "numpad" }) : null);
