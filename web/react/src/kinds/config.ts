import { type RefObject, useContext, useEffect, useRef, useState } from "react";
import type { Form } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { btn, type V } from "../draw.ts";
import { h } from "../h.ts";
import { useAutosave } from "../save.ts";
import { cols, field, footer, type Held, holding, useFormRef, values } from "./form.ts";

const typed = (i: HTMLInputElement | HTMLSelectElement): string | number | boolean => {
  if (i instanceof HTMLSelectElement) return i.value;
  const tick = i.closest(".tk")?.querySelector(":scope > input[type=checkbox]");
  if (tick instanceof HTMLInputElement) return tick.checked && i.value;
  if (i.type === "checkbox") return i.checked;
  return i.type === "range" ? Number(i.value) : i.value;
};

const useHeard = (b: Form, root: RefObject<HTMLDivElement | null>, commit: RefObject<(name: string, v: unknown) => void>) =>
  useEffect(() => {
    const f = root.current;
    const open = b.fields.find((x) => x.open);
    if (open) f?.querySelector<HTMLElement>(`[name="${CSS.escape(open.name)}"]`)?.focus();
    const last: Record<string, unknown> = {};
    const due: Record<string, ReturnType<typeof setTimeout>> = {};
    const send = (t: HTMLInputElement | HTMLSelectElement) => {
      clearTimeout(due[t.name]);
      const v = typed(t);
      if (b.live && t.name in last && last[t.name] === v) return;
      last[t.name] = v;
      commit.current(t.name, v);
    };
    const control = (e: Event) => {
      const t = e.target instanceof HTMLInputElement && !e.target.name ? e.target.closest(".tk")?.querySelector("input[name]") : e.target;
      return t instanceof HTMLSelectElement || (t instanceof HTMLInputElement && t.type !== "file") ? t : null;
    };
    const heard = (e: Event) => {
      const t = control(e);
      if (t) send(t);
    };
    const typing = (e: Event) => {
      const t = control(e);
      if (!t) return;
      clearTimeout(due[t.name]);
      due[t.name] = setTimeout(() => send(t), 300);
    };
    f?.addEventListener("change", heard);
    if (b.live) f?.addEventListener("input", typing);
    return () => {
      f?.removeEventListener("change", heard);
      f?.removeEventListener("input", typing);
      Object.values(due).forEach(clearTimeout);
    };
  }, []);

export function config({ b, hooks }: V<Form>) {
  const cx = useContext(Cx);
  const live = useRef(cx);
  live.current = cx;
  const root = useRef<HTMLDivElement>(null);
  const sent = useRef<Record<string, unknown>>({});
  const form = b.id ?? "";
  useFormRef(b.id, () => (holding(b.fields, live.current, form) ? null : values(b.fields, sent.current, live.current, form)), () => b.fields.forEach((x) => live.current.put(x.name, undefined, form)));
  const [notes, setNotes] = useState<Record<string, [string, string]>>({});
  const [saved, edited] = useAutosave(b.autosave, cx, b.id, () => values(b.fields, sent.current, live.current, form));
  const save = (name: string, v: unknown) => {
    const a = b.autosave ? undefined : b.action;
    if (!a || v === undefined) return;
    const x = b.fields.find((f) => f.name === name);
    const say = (n: [string, string] | null) => setNotes((o) => ({ ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== name)), ...(n ? { [name]: n } : null) }));
    say(["fn", "saving…"]);
    void live.current.act({ action: a, block: b.id, values: { [name]: v === "" && x?.type === "text" && x.keyboard === "number" ? null : v } }).then((ok) => (ok ? (say(null), live.current.put(name, undefined, form)) : say(["fn err", "not saved"])));
  };
  const commit = useRef(save);
  commit.current = save;
  useHeard(b, root, commit);
  const s = b.submit;
  const go = (extra?: Record<string, unknown>) => {
    if (!s || s.off || holding(b.fields, cx, form)) return;
    const v = { ...values(b.fields, sent.current, cx, form), ...extra };
    void cx.act({ action: s.action, block: b.id, values: { ...s.values, ...v } }).then((ok) => ok && b.fields.forEach((x) => cx.put(x.name, undefined, form)));
  };
  const held: Held = {
    sent: sent.current,
    wait: (n, w) => w.up + w.failed === 0 && save(n, sent.current[n]),
    form,
    block: b.id ?? undefined,
    send: !s && b.action && !b.autosave ? save : undefined,
    submit: s ? (n, v) => go({ [n]: v }) : undefined,
  };
  const rows = b.fields.map((x) => field(x, `draft:${cx.screen}:${String(b.id)}:`, cx, held, notes[x.name]));
  const bar = s ? footer(b, cx, btn(s.label, "", undefined, s.action, { onClick: () => go() }, !!s.off || holding(b.fields, cx, form)), "bar") : null;
  const [wide, grid] = cols(b);
  const heard = b.autosave ? { onInput: edited, onChange: edited } : null;
  return h("div", `form cfg as-surface${wide}`, { ...hooks, ...heard, ref: root, "data-id": b.id ?? "", style: grid }, ...rows, saved, bar);
}
