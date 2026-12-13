import { ev, find, list, lit, own, read, rec, sound, start, type State, view } from "./core/eval.ts";

const typed = (i: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string | number | boolean => {
  if (!(i instanceof HTMLInputElement)) return i.value;
  if (i.type === "checkbox") return i.checked;
  return i.type === "range" ? Number(i.value) : i.value;
};

/// Keeps the blocks under `root` in step with local state: typing, a toggle, a pick or a tap's `set` changes it, nothing is sent.
export function behave(root: HTMLElement, model: () => unknown): () => void {
  const edits: State = {};
  const touched = new Set<string>();
  const state = () => {
    const s = start(model());
    for (const [k, v] of Object.entries(edits)) if (own(s, k)) s[k] = v;
    return s;
  };
  const sync = () => {
    const v = view(model(), state());
    root.querySelectorAll<HTMLElement>("[data-block][data-id]").forEach((e) => {
      const id = e.dataset["id"] ?? "";
      e.hidden = v.hidden.has(id);
      const go = e.dataset["block"] === "form" ? e.querySelector("[data-submit]") : e;
      if (go instanceof HTMLButtonElement) go.disabled = v.disabled.has(id) || e.hasAttribute("data-busy");
    });
    root.querySelectorAll<HTMLButtonElement>("button[data-act]").forEach((b) => (b.disabled = v.acts.has(b.dataset["act"] ?? "")));
    root.querySelectorAll<HTMLElement>("td[data-act]").forEach((t) => t.toggleAttribute("aria-disabled", v.acts.has(t.dataset["act"] ?? "")));
    root.querySelectorAll<HTMLElement>("[data-get]").forEach((e) => (e.textContent = v.values[e.dataset["get"] ?? ""] ?? ""));
    root.querySelectorAll<HTMLElement>(".fd input[name], .fd select[name], .fd textarea[name], .fd [data-field]").forEach((i) => {
      const l = i.closest<HTMLElement>(".fd");
      const name = i.dataset["field"] ?? i.getAttribute("name") ?? "";
      if (!l) return;
      l.hidden = v.hidden.has(name);
      if (i instanceof HTMLInputElement || i instanceof HTMLSelectElement || i instanceof HTMLTextAreaElement) i.disabled = v.disabled.has(name) || i.hasAttribute("data-off");
      const say = touched.has(name) ? (v.says[name] ?? "") : "";
      const m = l.querySelector(":scope > .fe") ?? (say ? l.appendChild(Object.assign(document.createElement("span"), { className: "fe" })) : null);
      if (m) m.textContent = say;
    });
  };
  root.addEventListener("input", (e) => {
    const i = e.target;
    if (!(i instanceof HTMLInputElement || i instanceof HTMLSelectElement || i instanceof HTMLTextAreaElement) || !i.name) return;
    edits[i.name] = typed(i);
    touched.add(i.name);
    sync();
  });
  root.addEventListener("field", (e) => {
    if (!(e instanceof CustomEvent) || !rec(e.detail) || typeof e.detail["name"] !== "string") return;
    edits[e.detail["name"]] = lit(null, e.detail["value"]);
    touched.add(e.detail["name"]);
    sync();
  });
  root.addEventListener("click", (e) => {
    const id = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-block]")?.dataset["id"] : undefined;
    const m = model();
    const tap = id && rec(m) ? find(m, id)?.["tap"] : undefined;
    const sets = rec(tap) ? list(tap["set"]) : [];
    for (const x of sets) {
      const to = read(x["to"]);
      if (typeof x["key"] === "string" && to !== undefined && sound(to)) edits[x["key"]] = ev(to, state());
    }
    if (sets.length) sync();
  });
  return sync;
}
