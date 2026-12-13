import { useContext, useState } from "react";
import { type Keyrow, keyrowKeys } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { btn, type V } from "../draw.ts";
import { h } from "../h.ts";

export function keyrow({ b, hooks }: V<Keyrow>) {
  const cx = useContext(Cx);
  const [ctrl, latch] = useState(false);
  const tap = (key: string) => () => {
    if (key !== "ctrl") void cx.act({ action: b.action, block: b.id, values: { key, ctrl } });
    latch(key === "ctrl" && !ctrl);
  };
  const keys = keyrowKeys.map(([label, key]) => btn(label, "key", undefined, key === "ctrl" ? null : b.action, { key, "aria-label": key, "aria-pressed": key === "ctrl" ? String(ctrl) : undefined, onClick: tap(key) }));
  return h("div", "keys", hooks, ...keys);
}
