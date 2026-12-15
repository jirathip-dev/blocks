import { ev, find, list, lit, own, read, rec, sound, start, type State, view } from "./core/eval.ts";
import { doneOff } from "./core/kind/modal.ts";

const typed = (i: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string | number | boolean => {
  if (!(i instanceof HTMLInputElement)) return i.value;
  if (i.type === "checkbox") return i.checked;
  return i.type === "range" ? Number(i.value) : i.value;
};

const syncPicked = (root: HTMLElement, s: State): void => {
  root.querySelectorAll<HTMLButtonElement>("button.st[data-pick][data-tile]").forEach((b) => {
    const k = b.dataset["pick"] ?? "";
    b.setAttribute("aria-pressed", k !== "" && s[k] === b.dataset["tile"] ? "true" : "false");
  });
};

const syncFolded = (root: HTMLElement, s: State): void => {
  root.querySelectorAll<HTMLElement>(".tmw[data-fold-one]").forEach((w) => {
    const k = w.dataset["foldOne"] ?? "";
    if (!k || !own(s, k)) return;
    const want = typeof s[k] === "string" ? s[k] : "";
    const cur = w.querySelector<HTMLButtonElement>(".tmr:not(.tmch) .tmcbt[aria-expanded=true]")?.dataset["fold"] ?? "";
    if (cur !== want) w.dispatchEvent(new CustomEvent("tm-fold", { detail: { open: want || null } }));
  });
};

const sender = (e: HTMLElement, m: unknown, s: State): [Element | null, boolean] => {
  const t = e.dataset["block"];
  if (t === "modal") return [e.querySelector(":scope > .mdf > .mdo"), doneOff(rec(m) ? find(m, e.dataset["id"] ?? "") : undefined, s)];
  return [t === "form" ? e.querySelector("[data-submit]") : e, false];
};

const pickTile = (target: EventTarget | null, state: () => State, edits: State): boolean => {
  const tile = target instanceof Element ? target.closest<HTMLButtonElement>("button.st[data-pick][data-tile]") : null;
  if (!tile) return false;
  const name = tile.dataset["pick"] ?? "";
  const id = tile.dataset["tile"] ?? "";
  if (name && id) edits[name] = state()[name] === id ? null : id;
  return true;
};

const filterState = (e: Event, edits: State): boolean => {
  if (!(e instanceof CustomEvent) || !rec(e.detail)) return false;
  for (const [k, v] of Object.entries(e.detail)) edits[k] = lit(null, v);
  return true;
};
const tapClick = (target: EventTarget | null, model: () => unknown, state: () => State, edits: State): boolean => {
  if (pickTile(target, state, edits)) return true;
  const id = target instanceof Element ? target.closest<HTMLElement>("[data-block]")?.dataset["id"] : undefined;
  const m = model();
  const tap = id && rec(m) ? find(m, id)?.["tap"] : undefined;
  const sets = rec(tap) ? list(tap["set"]) : [];
  for (const x of sets) {
    const to = read(x["to"]);
    if (typeof x["key"] === "string" && to !== undefined && sound(to)) edits[x["key"]] = ev(to, state());
  }
  return sets.length > 0;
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
    const s = state();
    const v = view(model(), s);
    syncFolded(root, s);
    root.querySelectorAll<HTMLElement>("[data-block][data-id]").forEach((e) => {
      const id = e.dataset["id"] ?? "";
      e.hidden = v.hidden.has(id);
      const off = v.disabled.has(id) || e.hasAttribute("data-busy");
      if (e.dataset["block"] === "button" && !(e instanceof HTMLButtonElement)) {
        e.querySelectorAll<HTMLButtonElement>(":scope > button").forEach((b) => {
          b.disabled = off || b.hasAttribute("data-busy");
        });
        return;
      }
      const [go, held] = sender(e, model(), s);
      if (go instanceof HTMLButtonElement) go.disabled = off || held;
    });
    root.querySelectorAll<HTMLButtonElement>("button[data-act]").forEach((b) => (b.disabled = v.acts.has(b.dataset["act"] ?? "")));
    root.querySelectorAll<HTMLElement>("td[data-act]").forEach((t) => t.toggleAttribute("aria-disabled", v.acts.has(t.dataset["act"] ?? "")));
    root.querySelectorAll<HTMLElement>("[data-get]").forEach((e) => (e.textContent = v.values[e.dataset["get"] ?? ""] ?? ""));
    syncPicked(root, s);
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
  root.addEventListener("filterstate", (e) => filterState(e, edits) && sync());
  root.addEventListener("behave-sync", sync);
  root.addEventListener("click", (e) => {
    if (tapClick(e.target, model, state, edits)) sync();
  });
  return sync;
}
