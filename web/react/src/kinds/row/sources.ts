import { useContext } from "react";
import type { Block, List, Row } from "../../../../src/core/index.ts";
import { value } from "../../../../src/core/text.ts";
import { type Ctx, Cx } from "../../act.ts";
import { out, sends, urlOf, type V } from "../../draw.ts";
import { h } from "../../h.ts";

function title(i: Row, cx: Ctx) {
  const t = i.tap;
  if (!t) return h("span", "srct", null, i.title ?? "");
  const url = urlOf(t);
  const tap = t.action != null ? { ...t, values: { id: i.id ?? "", ...t.values } } : t;
  const kids = [i.title ?? "", h("span", "srcx", { "aria-hidden": "true" }, url ? "↗" : "›")];
  return url ? h("a", "srct tap", out(url), ...kids) : h("button", "srct tap", { type: "button", "data-action": sends(tap), onClick: () => cx.tap(tap) }, ...kids);
}

function entry(i: Row, n: number, list: string | null | undefined, cx: Ctx) {
  const sub = typeof i.subtitle === "string" ? i.subtitle : value(i.subtitle?.text ?? "");
  return h(
    "li",
    "srci",
    { key: n, id: list ? `${list}-${n}` : undefined },
    h("span", "srcn", { "aria-hidden": "true" }, String(n)),
    h("div", "srcm", null, title(i, cx), sub ? h("span", "srcs", null, sub) : null, i.body ? h("span", "srcb", null, i.body) : null),
  );
}

/// A list styled `sources`: its rows as a hairlined numbered list, each anchored `<list id>-<n>` so a citation pill can jump to it.
export function sources({ b, hooks }: V<List>) {
  const cx = useContext(Cx);
  const rows = b.rows.filter((r): r is Block & Row => r.type === "row");
  return h("div", "srcw", hooks, h("ol", "srcl", null, ...rows.map((r, i) => entry(r, i + 1, b.id, cx))));
}
