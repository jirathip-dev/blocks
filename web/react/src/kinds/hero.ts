import { useContext, useRef, useState } from "react";
import { haptic, type Hero, heroArt, heroMask } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { act, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";
import { still } from "./media.ts";
import { holder, layer, useBackdrop } from "../backdrop.ts";

const hidden = { alt: "", "aria-hidden": "true" };

export function hero({ b, hooks }: V<Hero>) {
  const cx = useContext(Cx);
  const [broken, setBroken] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useBackdrop(ref, b.backdrop);
  const acts = (b.actions ?? []).map((a, i) => {
    const tap = a.tap;
    const go = tap ? () => (haptic(a.haptic), cx.tap(tap)) : () => void cx.act({ action: a.action ?? "", block: b.id, values: a.values ?? {}, confirm: a.confirm, haptic: a.haptic, form: a.form });
    const url = urlOf(tap);
    return act(a, i === 0 ? "primary" : "", cx, url, url ? undefined : go);
  });
  const logo = heroArt(b.logo);
  const mark = broken ? undefined : heroArt(b.wordmark);
  const title = mark
    ? h("h1", "b-hero__title has-wordmark", null, h("span", "b-sr", null, b.title), h("span", "b-hero__wordmark", { "aria-hidden": "true", style: { "--wm": heroMask(mark) } }, h("img", "", { src: mark, ...hidden, onError: () => setBroken(true) })))
    : h("h1", "b-hero__title", null, b.title);
  const sub = b.subtitle ? h("p", "b-hero__subtitle", null, b.subtitle) : null;
  return h("header", holder("hero", b.backdrop), { ...hooks, ref }, layer(b.backdrop), logo ? h("img", "b-hero__logo", { src: logo, ...hidden }) : null, title, sub, b.media ? still(b.media, {}) : null, acts.length ? h("div", "bar b-hero__actions", null, ...acts) : null);
}
