import { value } from "../../../core/text.ts";
import type { Block, List, Row } from "../../../gen/types.ts";
import { acts, sends, urlOf } from "../../act.ts";
import type { Ctx } from "../../ctx.ts";
import { el, h, href } from "../../dom.ts";

const hidden = <E extends Element>(e: E): E => (e.setAttribute("aria-hidden", "true"), e);

function title(i: Row, c: Ctx): HTMLElement {
  const t = i.tap;
  if (!t) return h("span", "srct", i.title ?? "");
  const url = urlOf(t);
  const tap = t.action != null ? { ...t, values: { id: i.id ?? "", ...t.values } } : t;
  const x = url ? href(el("a", "srct tap"), url) : acts(Object.assign(el("button", "srct tap"), { type: "button" as const }), sends(tap));
  x.append(i.title ?? "", hidden(h("span", "srcx", url ? "↗" : "›")));
  if (!url) x.onclick = () => c.tap(tap);
  return x;
}

function entry(i: Row, n: number, list: string | null | undefined, c: Ctx): HTMLElement {
  const m = h("div", "srcm", title(i, c));
  if (i.subtitle) m.append(h("span", "srcs", typeof i.subtitle === "string" ? i.subtitle : value(i.subtitle.text)));
  if (i.body) m.append(h("span", "srcb", i.body));
  const e = h("li", "srci", hidden(h("span", "srcn", String(n))), m);
  if (list) e.id = `${list}-${n}`;
  return e;
}

/// A list styled `sources`: its rows as a hairlined numbered list, each anchored `<list id>-<n>` so a citation pill can jump to it.
export function sources(b: List, c: Ctx): HTMLElement {
  const rows = b.rows.filter((r): r is Block & Row => r.type === "row");
  return h("div", "srcw", h("ol", "srcl", ...rows.map((r, i) => entry(r, i + 1, b.id, c))));
}
