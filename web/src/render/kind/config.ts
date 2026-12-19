import type { Field, Form } from "../../gen/types.ts";
import { readable } from "../act.ts";
import { blocked, columns, type Drawn, field, footer, saving, values } from "./form.ts";
import { groups } from "../group.ts";
import { numpad } from "../numpad.ts";
import { type Ctx, sent } from "../ctx.ts";
import { btn, el } from "../dom.ts";

const focused = new Set<string>();

export function config(b: Form, c: Ctx): HTMLElement {
  const f = columns(b, el("div", "form cfg as-surface"));
  f.dataset["id"] = b.id ?? "";
  const key = `draft:${c.screen}:${String(b.id)}:`;
  const liveAction = b.submit || b.autosave ? undefined : (b.action ?? undefined);
  const live = (d: Drawn) => {
    const [a, n] = [b.action, d.row.querySelector<HTMLElement>("span.fn")];
    const v = values([d]);
    if (!a || !n || !Object.keys(v).length) return;
    const [was, said] = [n.className, n.textContent];
    const say = (cls: string, text: string) => Object.assign(n, { className: cls, textContent: text });
    say("fn", "saving…");
    void c.act({ action: a, block: b.id, values: v }).then((ok) => (ok ? (say(was, said), sent(d.row, c.store)) : say("fn err", "not saved")));
  };
  let send = () => {};
  const drawField = (x: Field) => {
    const d: Drawn = field(x, key, c, b.action && !b.autosave ? () => live(d) : undefined, b.id ?? undefined, b.submit ? () => send() : undefined);
    const i = d.row.querySelector<HTMLElement>("input, select");
    if (i && x.open && !focused.has(key + x.name)) {
      focused.add(key + x.name);
      queueMicrotask(() => i.focus());
    }
    return d;
  };
  const top = (b.fields ?? []).map(drawField);
  const all: Drawn[] = [...top];
  const groupEls = groups(b, c, drawField, all, liveAction);
  f.append(...top.map((d) => d.row), ...groupEls);
  numpad(f, b, c);
  readable(f, () => (blocked(all) ? null : values(all)));
  saving(f, b, c, all);
  const s = b.submit;
  if (!s) return f;
  const go = btn(s.label, "", undefined, s.action);
  const hold = () => go.toggleAttribute("disabled", !!s.off || all.some((d) => d.held?.()));
  for (const e of ["input", "change"]) f.addEventListener(e, hold);
  hold();
  send = () => {
    if (go.hasAttribute("disabled")) return;
    void c.act({ action: s.action, block: b.id, values: { ...s.values, ...values(all) } }, go).then((ok) => ok && sent(f, c.store));
  };
  go.onclick = send;
  f.append(footer(b, c, go, "bar"));
  return f;
}
