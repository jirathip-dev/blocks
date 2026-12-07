/// Where a split `nav` is: `#<node>[/<rest>][?<query>][~<detail>]`, the hash that is its only state.
export type Route = { node: string; rest?: string; query?: string; detail?: string };

const cut = (s: string, at: string): [string, string | undefined] => {
  const i = s.indexOf(at);
  return i < 0 ? [s, undefined] : [s.slice(0, i), s.slice(i + 1) || undefined];
};

/// `hash` read at its first `~`, then its first `?`, then its first `/`; a bare node id is `{ node }`.
export function parse(hash: string): Route {
  const [head, detail] = cut(hash.startsWith("#") ? hash.slice(1) : hash, "~");
  const [path, query] = cut(head, "?");
  const [node, rest] = cut(path, "/");
  return { node, ...(rest !== undefined && { rest }), ...(query !== undefined && { query }), ...(detail !== undefined && { detail }) };
}

/// The hash, `#` first, with a `~` in rest or query written `%7E`.
export function format(r: Route): string {
  const part = (mark: string, s?: string) => (s ? mark + s : "");
  const esc = (s?: string) => s?.split("~").join("%7E");
  return `#${r.node}${part("/", esc(r.rest))}${part("?", esc(r.query))}${part("~", r.detail)}`;
}

/// The index of the link whose href best matches: same node, its rest a whole-segment prefix of ours, the longest.
export function current(r: Route, hrefs: string[]): number | undefined {
  const mine = r.rest ?? "";
  let best: [number, number] | undefined;
  hrefs.forEach((href, i) => {
    if (!href.startsWith("#")) return;
    const link = parse(href);
    const at = link.rest ?? "";
    const under = !at || mine === at || mine.startsWith(`${at}/`);
    if (link.node === r.node && under && (!best || at.length > best[0])) best = [at.length, i];
  });
  return best?.[1];
}
