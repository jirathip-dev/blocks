import type { Affix } from "../gen/types.ts";

/// Whether this is an Apple device, where `mod` is ⌘ rather than Ctrl.
export const apple = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/// Whether `e` is `key`, a letter or digit with an optional `mod+` (⌘ on Apple, Ctrl elsewhere).
export function pressed(key: string, e: KeyboardEvent, mac: boolean): boolean {
  const mod = key.startsWith("mod+");
  const k = mod ? key.slice(4) : key;
  const held = mac ? e.metaKey : e.ctrlKey;
  return e.key.toLowerCase() === k.toLowerCase() && held === mod && !e.altKey && (mac ? !e.ctrlKey : !e.metaKey);
}

/// `key` as a person reads it: ⌘K on Apple, Ctrl K elsewhere.
export const said = (key: string, mac: boolean) => (key.startsWith("mod+") ? `${mac ? "⌘" : "Ctrl "}${key.slice(4).toUpperCase()}` : key.toUpperCase());

/// Resolves `"mod"` to `"⌘"` on Apple platforms and `"Ctrl"` elsewhere.
export const kbdKey = (key: string, mac = apple()): string => {
  if (key === "mod") return mac ? "⌘" : "Ctrl";
  if (key === "ctrl") return mac ? "⌃" : "Ctrl";
  if (key === "alt") return mac ? "⌥" : "Alt";
  return key === "shift" ? "⇧" : key;
};

const ARIA_KEYS: Record<string, string> = {
  "⌘": "Meta",
  Cmd: "Meta",
  Command: "Meta",
  Meta: "Meta",
  "⌃": "Control",
  Ctrl: "Control",
  ctrl: "Control",
  Control: "Control",
  "⌥": "Alt",
  Opt: "Alt",
  Option: "Alt",
  Alt: "Alt",
  alt: "Alt",
  "⇧": "Shift",
  Shift: "Shift",
  shift: "Shift",
  "↩": "Enter",
  "↵": "Enter",
  Return: "Enter",
  Enter: "Enter",
  "⌫": "Backspace",
  Backspace: "Backspace",
  "⌦": "Delete",
  Del: "Delete",
  Delete: "Delete",
  Esc: "Escape",
  Escape: "Escape",
  "⇥": "Tab",
  Tab: "Tab",
  "␣": "Space",
  Space: "Space",
  "↑": "ArrowUp",
  "↓": "ArrowDown",
  "←": "ArrowLeft",
  "→": "ArrowRight",
};

const SPOKEN_KEYS: Record<string, string> = {
  "⌘": "Command",
  "⇧": "Shift",
  "⌥": "Option",
  "⌃": "Control",
  Ctrl: "Control",
  ctrl: "Control",
  shift: "Shift",
  "↩": "Return",
  "↵": "Return",
  "⌫": "Delete",
  Esc: "Escape",
  "⇥": "Tab",
  "␣": "Space",
};

const ariaKey = (k: string, mac: boolean): string => {
  if (k === "mod") return mac ? "Meta" : "Control";
  return ARIA_KEYS[k] ?? k;
};

const spokenKey = (k: string, mac: boolean): string => {
  if (k === "mod") return mac ? "Command" : "Control";
  if (k === "alt") return mac ? "Option" : "Alt";
  return SPOKEN_KEYS[k] ?? k;
};

/// Formats a `kbd` chord for the ARIA `aria-keyshortcuts` attribute.
export const kbdAriaShortcuts = (keys: readonly string[], mac = apple()): string => keys.map((k) => ariaKey(k, mac)).join("+");

/// Expands keycap symbols into a spoken accessible label for prose keycaps.
export const kbdAriaLabel = (keys: readonly string[], mac = apple()): string => keys.map((k) => spokenKey(k, mac)).join(" ");

/// Normalizes an `Affix` into its text, icon, or kbd payload.
export function affixParts(a: Affix | null | undefined): { text?: string; icon?: string; kbd?: string[] } | null {
  if (a == null) return null;
  if (typeof a === "string") return a ? { text: a } : null;
  if (a.text) return { text: a.text };
  if (a.icon) return { icon: a.icon };
  if (a.kbd?.length) return { kbd: a.kbd };
  return null;
}
