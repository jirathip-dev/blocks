import { createElement, useContext, useEffect, useState } from "react";
import { clock, secs } from "../../../src/core/clock.ts";
import { type Activity, type Attachment, ext, faceName, initial, linkable, type Message, roleWord } from "../../../src/core/index.ts";
import { Cx } from "../act.ts";
import { kids } from "../block.ts";
import { out, sends, urlOf, type V } from "../draw.ts";
import { h } from "../h.ts";

const image = (f: Attachment) => f.src != null && linkable(f.src);

function Doing({ name, a }: { name: string; a: Activity }) {
  const [, tick] = useState(0);
  const [said, setSaid] = useState<string | null>(null);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setSaid(a.phrase), 1000);
    return () => clearTimeout(t);
  }, [a.phrase]);
  const s = secs(a.since);
  return h(
    "p",
    "mact",
    { role: "status", "aria-live": "polite", "aria-atomic": "true" },
    h("span", "b-sr", null, said === a.phrase ? `${name}: ${a.phrase}` : ""),
    h("span", "maw", null, h("span", "map", { title: a.phrase, "aria-hidden": "true" }, a.phrase)),
    h("span", "mat", { "aria-hidden": "true" }, s >= 10 ? `· ${clock(s)}` : ""),
  );
}

export function message({ b, hooks }: V<Message>) {
  const cx = useContext(Cx);
  const file = (f: Attachment, n: number) => {
    const url = urlOf(f.tap);
    const [x, rest] = ext(f.name);
    const shown = image(f) ? [h("img", "", { key: "i", src: f.src, alt: f.name, loading: "lazy" })] : [h("span", "mfx", { key: "x" }, x), h("span", "mfn", { key: "n" }, rest)];
    const attrs = { key: n, title: f.name, "aria-label": f.name };
    const cls = image(f) ? "" : "mff";
    if (url) return h("a", cls, { ...attrs, ...out(url) }, ...shown);
    return h("button", cls, { ...attrs, type: "button", "data-action": sends(f.tap), onClick: () => cx.tap(f.tap) }, ...shown);
  };
  const face =
    b.role === "system" ? null : b.avatar != null && linkable(b.avatar) ? h("img", "mav b-message__avatar", { src: b.avatar, alt: "", "aria-hidden": "true" }) : h("span", "mav ini", { "aria-hidden": "true", "data-face": faceName(null, b.name) }, initial(b.name));
  const files = b.files ?? [];
  const images = files.filter(image);
  const box = files.length ? h("div", "mf b-message__files", null, images.length ? h("div", "mfi", null, ...images.map(file)) : null, ...files.filter((f) => !image(f)).map(file)) : null;
  const head = h("div", "mh", null, h("span", "mn b-message__name", null, b.name), h("span", "mr", null, roleWord(b.role)), b.time ? h("time", "mt", null, b.time) : null);
  return h("article", "msg", hooks, face, head, h("div", "mb", null, ...kids(b.blocks), box, b.activity ? createElement(Doing, { name: b.name, a: b.activity }) : null));
}
