import { btn, el, h } from "../render/dom.ts";

/// The command bar's drawing: its dialog, a fresh top-bar button each call, and what opens, closes and redraws it.
export type Commands = ReturnType<typeof commands>;

const apple = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

function pressed(key: string, e: KeyboardEvent, mac: boolean): boolean {
  const mod = key.startsWith("mod+");
  const k = mod ? key.slice(4) : key;
  const held = mac ? e.metaKey : e.ctrlKey;
  return e.key.toLowerCase() === k.toLowerCase() && held === mod && !e.altKey && (mac ? !e.ctrlKey : !e.metaKey);
}

const said = (key: string, mac: boolean) => (key.startsWith("mod+") ? `${mac ? "⌘" : "Ctrl "}${key.slice(4).toUpperCase()}` : key.toUpperCase());

type Opts = { label: string; key: string; body: HTMLElement; read: (q: string) => void; stop: () => void };
type Bar = { o: Opts; d: HTMLDialogElement; typed: string; at: number; last: HTMLInputElement | null; opener: HTMLElement | null; wait?: ReturnType<typeof setTimeout> | undefined; fresh: boolean };

const field = (b: Bar) => b.o.body.querySelector<HTMLInputElement>('input[type="search"]');
const rows = (b: Bar) => Array.from(b.o.body.querySelectorAll<HTMLElement>(".row.tap"));

function mark(b: Bar, scroll: boolean) {
  const all = rows(b);
  b.at = Math.max(0, Math.min(b.at, all.length - 1));
  all.forEach((r, i) => {
    r.id ||= `b-cmd-${i}`;
    r.setAttribute("role", "option");
    r.setAttribute("aria-selected", String(i === b.at));
  });
  const on = all[b.at];
  const f = field(b);
  if (on) f?.setAttribute("aria-activedescendant", on.id);
  else f?.removeAttribute("aria-activedescendant");
  if (on && scroll) on.scrollIntoView({ block: "nearest" });
}

function close(b: Bar) {
  if (!b.d.open) return;
  clearTimeout(b.wait);
  b.d.close();
  b.o.stop();
  if (b.opener?.isConnected) b.opener.focus();
}

function open(b: Bar) {
  if (b.d.open) return close(b);
  b.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  b.typed = "";
  b.last = null;
  b.fresh = true;
  b.d.showModal();
  b.o.read("");
}

function drawn(b: Bar) {
  const f = field(b);
  const lost = b.d.open && (b.fresh || !b.d.contains(document.activeElement));
  if (f) {
    const caret = b.last?.selectionStart ?? b.typed.length;
    f.value = b.typed;
    f.setAttribute("role", "combobox");
    f.setAttribute("aria-expanded", "true");
    f.setAttribute("aria-controls", b.o.body.id);
    b.last = f;
    if (lost) f.setSelectionRange(caret, caret);
  }
  const to = f ?? rows(b)[0];
  if (lost && to) {
    to.focus();
    b.fresh = false;
  }
  b.at = 0;
  mark(b, false);
}

const stop = (e: Event) => (e.preventDefault(), e.stopPropagation());

const moves: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

function keyed(b: Bar, e: KeyboardEvent) {
  const move = moves[e.key] ?? 0;
  if (e.key === "Escape") {
    stop(e);
    close(b);
  } else if (move) {
    stop(e);
    b.at += move;
    mark(b, true);
  } else if (e.key === "Enter" && e.target === field(b)) {
    stop(e);
    const r = rows(b)[b.at];
    close(b);
    r?.click();
  }
}

function typed(b: Bar, e: Event) {
  if (e.target !== field(b)) return;
  e.stopPropagation();
  b.typed = field(b)?.value ?? "";
  clearTimeout(b.wait);
  b.wait = setTimeout(() => b.o.read(b.typed), 120);
}

function cleared(b: Bar, e: Event) {
  if (!(e.target instanceof Element && e.target.closest(".sbx"))) return;
  stop(e);
  const f = field(b);
  if (f) f.value = "";
  b.typed = "";
  clearTimeout(b.wait);
  f?.focus();
  b.o.read("");
}

function button(b: Bar) {
  const x = btn(`Search ${said(b.o.key, apple())}`, "b-cmd__open");
  const icon = h("i", "b-cmd__icon", "⌕");
  icon.setAttribute("aria-hidden", "true");
  x.prepend(icon);
  x.setAttribute("aria-label", "Search");
  x.setAttribute("aria-keyshortcuts", b.o.key.replace("mod+", apple() ? "Meta+" : "Control+"));
  x.onclick = () => open(b);
  return x;
}

/// The bar around `body`: `read(q)` asks for the node's screen at a query ("" for none), `stop` ends the read; `drawn` runs after each paint.
export function commands(o: Opts) {
  const d = el("dialog", "md dlg b-cmd");
  d.setAttribute("aria-label", o.label);
  d.setAttribute("aria-modal", "true");
  d.dataset["live"] = "";
  const x = btn("×", "mdx");
  x.setAttribute("aria-label", "close");
  o.body.id = "b-cmd-rows";
  o.body.setAttribute("role", "listbox");
  o.body.setAttribute("aria-label", o.label);
  d.append(h("header", "mdh", h("span", "mdt", o.label), x), h("div", "mdb", o.body), h("footer", "b-cmd__keys", "↑ ↓ move · Enter runs · Esc closes"));
  const b: Bar = { o, d, typed: "", at: 0, last: null, opener: null, fresh: false };
  x.addEventListener("click", () => close(b));
  d.addEventListener("cancel", (e) => (e.preventDefault(), close(b)));
  d.addEventListener("click", (e) => e.target === d && close(b));
  d.addEventListener("input", (e) => typed(b, e), true);
  d.addEventListener("click", (e) => cleared(b, e), true);
  d.addEventListener("keydown", (e) => keyed(b, e), true);
  const key = (e: KeyboardEvent) => pressed(o.key, e, apple()) && (e.preventDefault(), open(b));
  addEventListener("keydown", key, true);
  return {
    box: d,
    button: () => button(b),
    close: () => close(b),
    drawn: () => drawn(b),
    end() {
      close(b);
      removeEventListener("keydown", key, true);
      d.remove();
    },
  };
}
