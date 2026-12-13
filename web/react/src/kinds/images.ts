import { useContext } from "react";
import { type Images, linkable } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { badge, out, type V } from "../draw.ts";
import { h } from "../h.ts";

export function images({ b, hooks }: V<Images>) {
  const cx = useContext(Cx);
  const picture = (i: Images["items"][number]) => {
    if (!linkable(i.src)) return h("span", "", null, i.alt ?? "");
    const src = i.src.replace(/^[/]/, "");
    return h("a", "", out(src), h("img", "", { src, alt: i.alt ?? "", loading: "lazy" }));
  };
  const item = (i: Images["items"][number], n: number) =>
    h("figure", "b-images__item", { key: n }, picture(i), ...(i.badge ? [" ", badge("b-images__badge", i.badge, cx)] : []), i.caption ? h("figcaption", "m b-images__caption", null, i.caption) : null);
  return h("div", "imgs", hooks, ...b.items.map(item));
}
