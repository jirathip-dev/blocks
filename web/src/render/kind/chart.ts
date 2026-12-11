import { at, axis, chart as rules, guides, H, isEmpty, isLine, label, pickOf, type PointGrab, readout, rects, shown, slices, stepOf, th, tint, toggled, trace, value, yTicks } from "../../core/kind/chart.ts";
import type { Chart, Named, PointMove, Series, Tone } from "../../gen/types.ts";
import { gestured, held } from "../../gesture.ts";
import { sends } from "../act.ts";
import type { Ctx } from "../ctx.ts";
import { esc, nodes } from "../dom.ts";
import { boxplot } from "./boxplot.ts";
import { heat } from "./heat.ts";
import { plot } from "./plot.ts";

const num = (x: number) => String(Math.round(x * 100) / 100 + 0);

export const colour = (tone: Tone | null | undefined, i: number) => `--k:${tint(tone, i)}`;

function svg(c: Named, lo: number, hi: number): string {
  const n = c.x.length, w = num(n * 10);
  const { grid, base } = guides(lo, hi);
  let out = `<svg viewBox="0 0 ${w} ${num(H)}" preserveAspectRatio="none" aria-hidden="true">`;
  for (const y of grid) out += `<line class="grid" x1="0" x2="${w}" y1="${num(y)}" y2="${num(y)}"/>`;
  for (const r of rects(c, lo, hi))
    out += `<rect class="s" x="${num(r.x)}" width="${num(r.width)}" y="${num(r.y)}" height="${num(r.height)}" style="${colour(r.tone, r.si)}"/>`;
  out += `<line class="base" x1="0" x2="${w}" y1="${num(base)}" y2="${num(base)}"/>`;
  c.series.forEach((s, si) => {
    if (!isLine(c, s)) return;
    out += `<path class="s${s.dash === true ? " dash" : ""}" d="${trace(c, s, lo, hi)}" style="${colour(s.tone, si)}"/>`;
  });
  return out + "</svg>";
}

const top = (v: number, lo: number, hi: number) => (1 - (v - lo) / (hi - lo)) * 100;
const pct = (share: number) => `${Math.round(share).toFixed(0)}%`;
const tag = (t: string, cls: string, text: string, attrs = "") => `<${t}${cls ? ` class="${cls}"` : ""}${attrs}>${esc(text)}</${t}>`;

function tapBtn(c: Named, cls: string, attrs: string): string {
  const a = sends(c.tap);
  return `<button class="${cls}"${attrs} type="button"${typeof a === "string" && a ? ` data-action="${esc(a)}"` : ""}>`;
}

const key = (c: Named, s: Series, si: number) => `<i class="chk${isLine(c, s) ? " chkl" : ""}${s.dash === true ? " chkd" : ""}" style="${colour(s.tone, si)}"></i>`;

function legend(c: Named, i: number | null): string {
  let out = `<div class="chl">`;
  const x = i === null ? undefined : c.x[i];
  if (x !== undefined) out += tag("span", "chx", label(c, x, true));
  c.series.forEach((s, si) => {
    out += `<span>${key(c, s, si)}${esc(s.name)}`;
    if (i !== null) out += tag("b", "", value(at(s, i), c));
    out += "</span>";
  });
  return out + "</div>";
}

function tip(c: Named, i: number): string {
  const x = c.x[i], n = c.x.length, before = i < n / 2;
  if (x === undefined || c.series.length < 2) return "";
  let out = `<div class="chtip" aria-hidden="true" style="${before ? `left:${num(((i + 1) / n) * 100)}` : `right:${num(((n - i) / n) * 100)}`}%">${tag("b", "", label(c, x, true))}`;
  c.series.forEach((s, si) => (out += `<span>${key(c, s, si)}${esc(s.name)}${tag("b", "", value(at(s, i), c))}</span>`));
  return out + "</div>";
}

function centre(c: Named, i: number | null): string {
  const parts = slices(c);
  const p = (i === null ? undefined : parts[i]) ?? parts.find((p) => p.name === c.selected);
  return `<div class="mid">${tag("b", "", value(p ? p.v : parts.reduce((a, p) => a + p.v, 0), c))}${tag("span", "", p ? p.name : th(c) ? "รวม" : "Total")}</div>`;
}

function table(c: Named, head: string[], rows: string[][]): string {
  const tr = (r: string[], t: string) => `<tr>${r.map((x) => tag(t, "", x)).join("")}</tr>`;
  return `<details>${tag("summary", "", th(c) ? "ตาราง" : "Table")}<div class="tw"><table>${tr(head, "th")}${rows.map((r) => tr(r, "td")).join("")}</table></div></details>`;
}


function bars(c: Named): string {
  const n = c.x.length, empty = isEmpty(c), picked = pickOf(c);
  const [lo, hi] = axis(c);
  let out = legend(c, readout(c, null));
  out += `<div class="chg"><div class="chy">`;
  for (const [t, v] of yTicks(lo, hi)) out += tag("span", "", empty ? "" : value(v, c), ` style="top:${num(100 - t * 100)}%"`);
  out += `</div><div class="chp">`;
  const band = (i: number) => `left:${num((i / n) * 100)}%;width:${num(100 / n)}%`;
  if (picked !== null) out += `<i class="chb" style="${band(picked)}"></i>`;
  out += svg(c, lo, hi);
  c.series.forEach((s, si) => {
    const v = picked === null || !isLine(c, s) ? undefined : at(s, picked);
    if (picked === null || v === undefined) return;
    const top = ((H - ((v - lo) / (hi - lo)) * H) / H) * 100;
    out += `<i class="chd" style="left:${num(((picked + 0.5) / n) * 100)}%;top:${num(top)}%;${colour(s.tone, si)}"></i>`;
  });
  if (empty) out += tag("div", "che", c.empty ?? "No data yet");
  else
    c.x.forEach((x, i) => {
      const name = `${label(c, x, true)}: ${c.series.map((s) => `${s.name} ${value(at(s, i), c)}`).join(", ")}`;
      out += `${tapBtn(c, "chc", ` style="${band(i)}" aria-label="${esc(name)}"${picked === i ? ` aria-pressed="true"` : ""}`)}</button>`;
    });
  c.series.forEach((s, si) =>
    s.values.forEach((v, i) => {
      const x = c.x[i];
      if (x === undefined || !rules.word(c, { series: s.name, at: x })) return;
      const name = `${s.name}, ${label(c, x, true)}: ${shown(c, s, v)}`;
      out += `<span class="chqw"><span class="chq" role="button" tabindex="-1" data-si="${si}" data-i="${i}" aria-roledescription="editable point" aria-label="${esc(name)}" style="${band(i)};top:${num(top(v, lo, hi))}%;${colour(s.tone, si)}"></span></span>`;
    }),
  );
  out += `</div><div class="chx2">`;
  const wide = Math.max(1, Math.ceil(n / 12)), phone = Math.max(1, Math.ceil(n / 6));
  c.x.forEach((x, i) => {
    const cls = [i % wide === 0 ? "w" : "", i % phone === 0 ? "p" : "", picked === i ? "sel" : ""].filter(Boolean).join(" ");
    out += tag("span", cls, label(c, x, false), ` style="left:${num(((i + 0.5) / n) * 100)}%"`);
  });
  out += "</div></div>";
  const rows = c.x.map((x, i) => [label(c, x, true), ...c.series.map((s) => value(at(s, i), c))]);
  return out + table(c, ["", ...c.series.map((s) => s.name)], rows);
}


function donut(c: Named): string {
  const parts = slices(c);
  const total = parts.reduce((a, p) => a + p.v, 0);
  const share = (v: number) => (total > 0 ? (v / total) * 100 : 0);
  const sel = parts.find((p) => p.name === c.selected);
  let ring = `<svg viewBox="0 0 100 100" aria-hidden="true">`, off = 0;
  parts.forEach((p, i) => {
    const len = share(p.v);
    ring += `<circle cx="50" cy="50" r="40" pathLength="100" stroke-dasharray="${num(Math.max(0, len - 0.8))} ${num(100 - len + 0.8)}" stroke-dashoffset="${num(-off)}"${sel === p ? ` class="sel"` : ""} style="${colour(p.tone, i)}"/>`;
    off += len;
  });
  let out = `<div class="chn"><div class="ring">${ring}</svg>${centre(c, null)}</div><div class="rows">`;
  parts.forEach((p, i) => {
    const aria = `${p.name}: ${value(p.v, c)}, ${pct(share(p.v))}`;
    out += `${tapBtn(c, sel === p ? "chr sel" : "chr", ` aria-label="${esc(aria)}"`)}<i class="chk" style="${colour(p.tone, i)}"></i>${tag("span", "nm", p.name)}${tag("b", "", value(p.v, c))}${tag("i", "pc", pct(share(p.v)))}</button>`;
  });
  out += "</div></div>";
  return out + table(c, ["", c.series[0]?.name ?? "", "%"], parts.map((p) => [p.name, value(p.v, c), pct(share(p.v))]));
}

const inner = (c: Named) => tag("div", "cht", c.title) + (c.chart === "donut" ? donut(c) : bars(c));

export function chart(b: Chart, ctx: Ctx): HTMLElement {
  if (b.chart === "plot") return plot(b);
  if (b.chart === "box") return boxplot(b, ctx);
  return b.chart === "heat" ? heat(b, ctx) : named(b, ctx);
}

function named(b: Named, ctx: Ctx): HTMLElement {
  const root = document.createElement("div");
  root.className = "card chart as-surface";
  let now: Named = b;
  const keys = () => (now.chart === "donut" ? slices(now).map((p) => p.name) : now.x);
  const draw = () => {
    root.replaceChildren(...nodes(inner(now)));
    root.querySelectorAll<HTMLButtonElement>(".chc,.chr").forEach((e, i) => {
      const x = keys()[i] ?? "";
      e.onclick = () => {
        now = { ...now, selected: toggled(now, x) };
        draw();
        const a = sends(b.tap);
        if (now.selected !== null && typeof a === "string" && a) void ctx.act({ action: a, block: b.id, values: { ...b.tap?.values, x } });
      };
      e.onmouseenter = e.onfocus = () => over(i);
      e.onmouseleave = e.onblur = () => over(null);
    });
    root.querySelectorAll<SVGElement>(".ring circle").forEach((e, i) => {
      e.onmouseenter = () => over(i);
      e.onmouseleave = () => over(null);
    });
    if (now.move) points(root, now, ctx, now.move);
  };
  const over = (i: number | null) => {
    if (now.chart === "donut") {
      root.querySelector(".mid")?.replaceWith(...nodes(centre(now, i)));
      root.querySelectorAll(".ring circle").forEach((e, k) => e.classList.toggle("on", k === i));
      return;
    }
    root.querySelector(".chl")?.replaceWith(...nodes(legend(now, readout(now, i))));
    root.querySelector(".chtip")?.remove();
    if (i !== null) root.querySelector(".chp")?.append(...nodes(tip(now, i)));
  };
  draw();
  rove(root);
  return root;
}

function rove(root: HTMLElement) {
  const centre = (q: Element) => {
    const r = q.getBoundingClientRect();
    return r.top + r.height / 2;
  };
  root.addEventListener(
    "pointerdown",
    (e) => {
      const q = e.target instanceof HTMLElement && e.target.classList.contains("chq") ? e.target : null;
      const near = Array.from(root.querySelectorAll<HTMLElement>(`.chq[data-i="${q?.dataset["i"] ?? ""}"]`)).sort((a, b) => Math.abs(centre(a) - e.clientY) - Math.abs(centre(b) - e.clientY))[0];
      if (!q || !near || near === q || !e.isTrusted) return;
      e.stopPropagation();
      near.dispatchEvent(new PointerEvent("pointerdown", e));
    },
    { capture: true },
  );
  root.addEventListener("keydown", (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const q = e.target instanceof HTMLElement && e.target.classList.contains("chq") ? e.target : null;
    if (!q || by === undefined || e.defaultPrevented) return;
    const all = Array.from(root.querySelectorAll<HTMLElement>(`.chq[data-si="${q.dataset["si"] ?? ""}"]`));
    const next = all[all.indexOf(q) + by];
    if (!next) return;
    all.forEach((x) => (x.tabIndex = x === next ? 0 : -1));
    next.focus();
    e.preventDefault();
  });
}

function points(root: HTMLElement, now: Named, ctx: Ctx, gesture: NonNullable<Named["move"]>) {
  const [lo, hi] = axis(now);
  const seen = new Set<string>();
  root.querySelectorAll<HTMLElement>(".chq").forEach((q) => {
    const [si, i] = [Number(q.dataset["si"]), Number(q.dataset["i"])];
    const s = now.series[si], x = now.x[i], start = s?.values[i];
    if (!s || x === undefined || start === undefined) return;
    if (!seen.has(s.name)) {
      seen.add(s.name);
      q.tabIndex = 0;
    }
    const grab: PointGrab = { series: s.name, at: x };
    let dragged = false;
    const show = (m: PointMove | null) => {
      dragged ||= m !== null;
      const y = m?.y ?? start;
      const moved: Named = { ...now, series: now.series.map((o, k) => (k === si ? { ...o, values: o.values.map((v, j) => (j === i ? y : v)) } : o)) };
      q.style.top = `${num(top(y, lo, hi))}%`;
      root.querySelector(".chp svg")?.replaceWith(...nodes(svg(moved, lo, hi)));
      root.querySelector(".chl")?.replaceWith(...nodes(legend(moved, m ? i : readout(now, null))));
      root.querySelectorAll(".chq-g,.chq-t").forEach((e) => e.remove());
      if (!m || m.y === start) return;
      const d = m.y - start, item = root.querySelectorAll(".chl>span:not(.chx)")[si];
      item?.querySelector("b")?.replaceChildren(shown(now, s, m.y));
      item?.append(...nodes(tag("em", "chq-d", `${d > 0 ? "+" : "−"}${shown(now, s, Math.abs(d))} from ${shown(now, s, start)}`)));
      q.before(...nodes(`<i class="chq-g" style="left:${num(((i + 0.5) / now.x.length) * 100)}%;top:${num(top(start, lo, hi))}%"></i>`));
      root.querySelector(".chy")?.append(...nodes(tag("span", "chq-t", shown(now, s, m.y), ` style="top:${num(top(m.y, lo, hi))}%"`)));
    };
    q.addEventListener("pointerdown", () => (dragged = false));
    q.addEventListener("click", () => {
      if (!dragged) root.querySelectorAll<HTMLElement>(".chc")[i]?.click();
    });
    const px = () => ((root.querySelector<HTMLElement>(".chp")?.offsetHeight ?? H) * stepOf(now, s)) / (hi - lo);
    gestured(q, ctx, { block: now, gesture, rules, grab, item: `${s.name}\n${x}`, reach: (_, dy) => ({ steps: Math.round(-dy / px()) }), show });
    const out = held(ctx, { block: now, rules, grab, item: `${s.name}\n${x}` });
    if (isMove(out)) show(out);
  });
}

const isMove = (v: unknown): v is PointMove => typeof v === "object" && v !== null && "y" in v && typeof v.y === "number";
