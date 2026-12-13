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
