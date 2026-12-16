import type { Island, IslandSize } from "../../gen/types.ts";
import { island as mount, isTag } from "../../island.ts";
import { fallback } from "../block.ts";
import type { Ctx } from "../ctx.ts";

const hold = (e: HTMLElement, s: IslandSize | null | undefined) => {
  const ratio = s?.aspect ?? (s?.width && s.height ? `${s.width} / ${s.height}` : null);
  if (!ratio) return e;
  e.style.aspectRatio = ratio;
  if (s?.width) e.style.maxWidth = `${s.width}px`;
  return e;
};

export function island(b: Island, c: Ctx): HTMLElement {
  return hold(
    isTag(b.name)
      ? mount(b, [...fallback(b, c).childNodes], (action, values) => void c.act({ action, block: b.id, values }), (n) => c.drop?.(`event ${b.id ?? ""} ${n}`))
      : fallback(b, c),
    b.size,
  );
}
