const NAMES = { enter: "Enter", tab: "Tab", esc: "Escape", backspace: "Backspace", delete: "Delete", insert: "Insert", up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight", home: "Home", end: "End", "page-up": "PageUp", "page-down": "PageDown" };

/// Runs a `key` step, a key pressed with its modifiers in terminal `id`, or a `paste` step, the clipboard's text pasted there; one with nothing to type into, or a keys row's button this view lacks, goes in `dropped`.
export async function keys(page, s, dropped) {
  const k = s.key ?? s.paste;
  const box = page.locator(`[data-block][data-id="${k.id}"] textarea`).first();
  if (s.key?.via === "row" || !(await box.count())) return dropped.push(s.key ? `key ${s.key.key}` : `paste ${s.paste.id}`);
  if (s.paste) {
    await box.focus();
    return box.evaluate((e, text) => {
      const d = new DataTransfer();
      d.setData("text/plain", text);
      e.dispatchEvent(new ClipboardEvent("paste", { clipboardData: d, bubbles: true, cancelable: true }));
    }, s.paste.text);
  }
  const mods = [s.key.ctrl && "Control", s.key.alt && "Alt", s.key.shift && "Shift"].filter(Boolean);
  return box.press([...mods, NAMES[s.key.key] ?? s.key.key.replace(/^f(\d+)$/, "F$1")].join("+"));
}
