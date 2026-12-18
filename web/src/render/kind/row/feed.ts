import { toneWord } from "../../../core/kind/tree.ts";
import { named } from "../../../core/tree.ts";
import { hue, initial } from "../../../core/kind/message.ts";
import type { Block, List, Row, RowActor } from "../../../gen/types.ts";
import { acts, linkable, sends, urlOf } from "../../act.ts";
import { tag } from "../../badge.ts";
import { kids } from "../../block.ts";
import type { Ctx } from "../../ctx.ts";
import { el, h, href } from "../../dom.ts";
import { svgIcon } from "../../icon.ts";
import { ticked } from "../../text.ts";
import { value } from "../../../core/text.ts";

const hidden = <E extends Element>(e: E): E => (e.setAttribute("aria-hidden", "true"), e);

function node(i: Row, compact: boolean): HTMLElement {
  const t = i.tone ?? "mute";
  const svg = compact ? null : svgIcon(i.icon);
  const n = h("i", svg ? `fdn ${t} ic` : `fdn ${t}`, ...(svg ? [svg] : []));
  n.setAttribute("role", "img");
  n.setAttribute("aria-label", toneWord(t));
  return h("span", "fdr", n);
}

function actor(a: RowActor, compact: boolean): HTMLElement {
  const name = h("span", "fdan", a.name);
  if (compact) return h("span", "feed-author", name);
  const face = hidden(el("span", "fdav"));
  face.style.setProperty("--who", `var(--cat-${hue(a.name)})`);
  const svg = a.avatar ? null : svgIcon(a.icon);
  if (a.avatar && linkable(a.avatar)) {
    const img = Object.assign(el("img"), { src: a.avatar, alt: "" });
    img.onerror = () => face.replaceChildren(initial(a.name));
    face.append(img);
  } else if (svg) {
    face.append(svg);
    face.classList.add("ic");
  } else face.append(initial(a.name));
  return h("span", "feed-author", face, name);
}

const meta = (i: Row) => (i.meta ?? []).map((m) => (typeof m === "string" ? m : value(m.text))).filter((m) => m !== "").join(" · ");

function title(i: Row, c: Ctx): HTMLElement {
  const t = i.tap;
  if (!t) return h("span", "fdt", i.title ?? "");
  const url = urlOf(t);
  const tap = t.action != null ? { ...t, values: { id: i.id ?? "", ...t.values } } : t;
  const x = url ? href(el("a", "fdt tap"), url) : acts(Object.assign(el("button", "fdt tap"), { type: "button" as const }), sends(tap));
  x.append(i.title ?? "", hidden(h("span", "fdtc", "›")));
  if (!url) x.onclick = () => c.tap(tap);
  return x;
}

function entry(i: Row, compact: boolean, c: Ctx): HTMLElement {
  const head = h("div", "fdh", ...(i.actor ? [actor(i.actor, compact)] : []), title(i, c));
  if (i.badge) head.append(tag("fdbd", i.badge));
  if (i.time != null) head.append(h("span", "fdtm", ticked(i.time)));
  const main = h("div", "fdm", head);
  const m = meta(i);
  if (m && !compact) main.append(h("div", "fdmt", m));
  if (i.body) main.append(h("p", "fdb", i.body));
  const detail = i.detail ?? [];
  if (detail.length) {
    const k = `fd/${i.id ?? ""}`;
    const open = () => c.open.has(`${k}+`) || (!c.open.has(`${k}-`) && i.open === true);
    const x = Object.assign(el("button", "fdx"), { type: "button" as const });
    const svg = svgIcon("chevron-left");
    if (svg) x.append(svg);
    x.append(h("span", "", i.detail_label || "Details"));
    const box = h("div", "fdd", x);
    let panel: HTMLElement | null = null;
    const show = () => {
      const on = open();
      x.setAttribute("aria-expanded", String(on));
      panel?.remove();
      panel = on ? h("div", "fdp", ...kids(detail, c)) : null;
      if (panel) box.append(panel);
    };
    x.onclick = () => {
      const on = !open();
      c.open.delete(`${k}+`);
      c.open.delete(`${k}-`);
      c.open.add(`${k}${on ? "+" : "-"}`);
      show();
    };
    show();
    main.append(box);
  }
  const e = h("div", `fdi ${i.tone ?? "mute"} b b-row`, node(i, compact), main);
  e.dataset["block"] = "row";
  if (i.id != null) e.dataset["id"] = i.id;
  if (i.tone != null) e.dataset["tone"] = i.tone;
  e.setAttribute("role", "group");
  e.setAttribute("aria-label", named(i, "row"));
  return e;
}

/// A list styled `feed`: its rows down one rail, each a tone dot or ringed icon, its actor, title, time and body, its detail blocks behind a disclosure, and a control that loads earlier entries.
export function feed(b: List, compact: boolean, c: Ctx): HTMLElement {
  const root = el("div", compact ? "fdw compact" : "fdw");
  const rows = b.rows.filter((r): r is Block & Row => r.type === "row");
  root.append(h("div", b.more != null ? "fdl more" : "fdl", ...rows.map((i) => entry(i, compact, c))));
  const more = b.more;
  const url = typeof more === "string" && linkable(more) ? more : undefined;
  if (more != null && (url || typeof more !== "string")) {
    const label = "Load earlier…";
    const x = url ? href(el("a", "fdmb"), url) : Object.assign(el("button", "fdmb"), { type: "button" as const });
    x.append(label);
    if (typeof more !== "string") {
      acts(x, more.action);
      x.onclick = () => void c.act({ action: more.action, block: b.id, values: { cursor: more.cursor } }, x);
    }
    root.append(h("div", "fdmo", hidden(el("i", "fdmd")), x));
  }
  return root;
}
