/// A rich text box's text and its selection, what each toolbar mark takes and gives back.
export type Typed = { value: string; start: number; end: number };

/// The selection wrapped in `open` and `close` (`**` bold, `*` italic, `<ins>` underline); with nothing selected the caret lands between them.
export function marked(t: Typed, open: string, close = open): Typed {
  const start = t.start + open.length;
  const end = t.end + open.length;
  return { value: t.value.slice(0, t.start) + open + t.value.slice(t.start, t.end) + close + t.value.slice(t.end), start, end };
}

const ITEM = /^(\s*)(?:[-*+]|\d+[.)])\s+/;

/// Each line the selection touches made an item of a bulleted (`- `) or numbered (`1. `, `2. `) list, any list mark it had replaced.
export function listed(t: Typed, numbered: boolean): Typed {
  return lines(t, (line, i) => line.replace(ITEM, "$1").replace(/^(\s*)/, `$1${numbered ? `${i + 1}. ` : "- "}`));
}

/// The lines the selection touches with every mark and list mark taken out.
export function plain(t: Typed): Typed {
  return lines(t, (line) => line.replace(ITEM, "$1").replace(/<\/?ins>|\*\*|~~|\*/g, ""));
}

function lines(t: Typed, f: (line: string, i: number) => string): Typed {
  const from = t.start > 0 ? t.value.lastIndexOf("\n", t.start - 1) + 1 : 0;
  const stop = t.value.indexOf("\n", t.end);
  const to = stop < 0 ? t.value.length : stop;
  const out = t.value.slice(from, to).split("\n").map(f).join("\n");
  return { value: t.value.slice(0, from) + out + t.value.slice(to), start: from, end: from + out.length };
}
