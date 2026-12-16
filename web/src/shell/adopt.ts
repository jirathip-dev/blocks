import type { Answer, Block, Op } from "../gen/types.ts";
import { behave } from "../behave.ts";
import { find, start, view } from "../core/eval.ts";
import type { GroupState } from "../core/kind/form.ts";
import { render } from "../render/block.ts";
import { press } from "../render/kind/chips.ts";
import { apply } from "../core/apply.ts";
import { type Blk, blks, isBlk } from "../core/tree.ts";
import { linkable } from "../render/act.ts";
import { type Ctx, obj, type Post, posted, type Store } from "../render/ctx.ts";
import { wireCopy } from "../render/text.ts";
import { type Drawn, stream } from "../stream.ts";
import { plain, type Theme } from "../theme.ts";
import { type AppBlocks, host } from "./host.ts";
import { looks, type Worn, wearer } from "./look.ts";
import { sheet } from "./sheet.ts";
import { local } from "./store.ts";
import { decode } from "../core/code.ts";
import { haptic } from "../core/haptic.ts";
import { peek } from "../menu.ts";
import { fold } from "../fold.ts";
import { words } from "../gen/words.ts";
import { toasts } from "../toasts.ts";
import { land } from "../opened.ts";

const drawn = (v: unknown): [string, string][] => {
  if (Array.isArray(v)) return v.flatMap(drawn);
  if (!isBlk(v)) return [];
  const own: [string, string][] = typeof v["id"] === "string" && typeof v["type"] === "string" ? [[v["id"], v["type"]]] : [];
  return [...own, ...Object.values(v).flatMap(drawn)];
};

type Overlay = Extract<Block, { type: "modal" | "sheet" | "toast" }>;

const overlay = (v: unknown): v is Overlay => isBlk(v) && (v["type"] === "modal" || v["type"] === "sheet" || v["type"] === "toast");

const overlays = (v: unknown): Overlay[] => {
  if (Array.isArray(v)) return v.flatMap(overlays);
  if (!isBlk(v)) return [];
  return overlay(v) ? [v] : Object.values(v).flatMap(overlays);
};

function fits(model: Block, root: HTMLElement): boolean {
  const want = new Map(drawn(obj(model)));
  const els = Array.from(root.querySelectorAll<HTMLElement>("[data-block]"));
  const top = [obj(model), ...blks(obj(model)["blocks"])];
  const off =
    els.find((e) => e.dataset["id"] && want.get(e.dataset["id"]) !== e.dataset["block"])?.dataset["id"] ??
    top.find((b) => typeof b["id"] === "string" && !els.some((e) => e.dataset["id"] === b["id"] && e.dataset["block"] === b["type"]))?.["id"];
  if (off === undefined) return true;
  console.warn(`blocks: the page stays static, block ${off} is missing or differs`);
  return false;
}

const held = (data: HTMLElement, screen: Block): Drawn | undefined => {
  const { epoch, rev } = data.dataset;
  return epoch !== undefined && /^\d+$/.test(rev ?? "") ? { epoch, rev: Number(rev), screen } : undefined;
};

const foldTrackIds = (ts: Blk[]): string[] =>
  ts.flatMap((r) => {
    const cs = blks(r["children"]);
    return cs.length > 0 ? [String(r["id"] ?? ""), ...foldTrackIds(cs)] : [];
  });

const trackDetailBlocks = (ts: Blk[]): Blk[] => ts.flatMap((r) => [...blks(r["detail"]), ...trackDetailBlocks(blks(r["children"]))]);

const unnamedFoldTimelines = (b: Blk): Blk[] => [
  ...(b["type"] === "timeline" && !b["id"] && foldTrackIds(blks(b["tracks"])).length > 0 ? [b] : []),
  ...["blocks", "rows", "cells", "buttons"].flatMap((k) => blks(b[k]).flatMap(unnamedFoldTimelines)),
  ...[...blks(b["rounds"]), ...blks(b["items"])].flatMap((r) => blks(r["blocks"]).flatMap(unnamedFoldTimelines)),
  ...(b["type"] === "row" ? blks(b["detail"]).flatMap(unnamedFoldTimelines) : []),
  ...trackDetailBlocks(blks(b["tracks"])).flatMap(unnamedFoldTimelines),
];

const live = (root: HTMLElement, model: Block, c: Ctx) => {
  root.querySelectorAll<HTMLElement>(":is([data-block=keyrow], [data-block=tokens], [data-block=hover_card], [data-virtual=true], [data-block=filter], [data-block=tree], [data-block=list].fdw, [data-block=timeline]:has(.tmcbt), [data-block=steps].sty, [data-block=message]:is(.grp, .dv, :has(> .rxr, > .mma, > .mmo)))[data-id]").forEach((e) => {
    const b = find(obj(model), e.dataset["id"] ?? "");
    const d = b && render(b, c);
    if (d) e.replaceWith(d);
  });
  const unnamed = unnamedFoldTimelines(obj(model));
  if (unnamed.length) {
    root.querySelectorAll<HTMLElement>("[data-block=timeline]").forEach((e) => {
      if (e.dataset["id"]) return;
      const folds = Array.from(e.querySelectorAll<HTMLElement>(".tmcbt")).map((x) => x.dataset["fold"] ?? "");
      if (!folds.length) return;
      const idx = unnamed.findIndex((b) => {
        const ids = foldTrackIds(blks(b["tracks"]));
        return folds.every((f) => ids.includes(f));
      });
      if (idx < 0) return;
      const [b] = unnamed.splice(idx, 1);
      const d = b && render(b, c);
      if (d) e.replaceWith(d);
    });
  }
  wireGroups(root, model, c.act);
};

type Wearer = ReturnType<typeof wearer>;

function shared(given: string, schemes: Record<string, Worn>, store: Store, w: Wearer & { show: (name: string | null, keep?: Store) => void }, notes: ReturnType<typeof toasts>) {
  history.replaceState(null, "", location.pathname + location.hash);
  const was = store.get("b:look");
  try {
    const { scheme } = decode(given);
    w.show(w.named(given) ?? given, store);
    const known = scheme === null || Object.prototype.hasOwnProperty.call(schemes, scheme);
    const title = known ? "Wearing a shared look" : `No scheme “${scheme}” here: wearing the shared style on the default colours`;
    notes.say({ title, tone: known ? "ok" : "warn", undo: { action: "look" } }, async () => (w.show(was, store), true));
  } catch (e) {
    notes.say({ title: `${e instanceof Error ? e.message : "not a look code"}: your look is unchanged`, tone: "bad" });
  }
}

function worn(sheet: unknown, store: Store, wear: (name: string | null, keep?: Store) => void): boolean {
  if (typeof sheet !== "string" || sheet === "look:shared") return false;
  if (sheet === "look:back") wear(store.get("b:look"));
  else if (sheet.startsWith("wear:")) wear(sheet.slice(5));
  else if (sheet.startsWith("look:")) wear(sheet.slice(5), store);
  else return false;
  return true;
}

function landed(j: Answer, take: (ops: Op[]) => void) {
  haptic(j.toast?.haptic);
  if (j.ops?.length) take(j.ops);
  if (j.open && linkable(j.open)) location.assign(j.open);
}

function rows(root: HTMLElement) {
  if (typeof ResizeObserver !== "function") return;
  for (const s of root.querySelectorAll<HTMLElement>(".rbs")) {
    const r = s.parentElement;
    if (r instanceof HTMLElement && r.classList.contains("row")) new ResizeObserver(() => fold(r)).observe(r);
  }
}

function fields(root: HTMLElement, th: 0 | 1) {
  const say = (k: string) => words[k]?.[th] ?? "";
  for (const box of root.querySelectorAll<HTMLElement>(".fed")) {
    const t = box.querySelector<HTMLInputElement>("input");
    for (const b of box.querySelectorAll<HTMLButtonElement>("button.fet")) {
      const label = b.firstElementChild ?? b;
      if (t && b.hasAttribute("aria-pressed")) {
        b.onclick = () => {
          const shown = t.type === "password";
          t.type = shown ? "text" : "password";
          b.setAttribute("aria-pressed", String(shown));
          label.textContent = say(shown ? "conceal" : "reveal");
        };
      } else if (b.dataset["copy"] !== undefined) {
        b.onclick = (e) => {
          e.stopPropagation();
          const text = t?.value ?? t?.getAttribute("value") ?? b.dataset["copy"] ?? "";
          void navigator.clipboard?.writeText(text).then(() => {
            label.textContent = say("copied");
            setTimeout(() => (label.textContent = say("copy")), 1500);
          });
        };
      }
    }
  }
}

const ARIA_CHECKED: Record<GroupState, string> = { all: "true", some: "mixed", none: "false" };

function groupState(total: number, on: number): GroupState {
  if (total > 0 && on === total) return "all";
  return on > 0 ? "some" : "none";
}

function applyTri(chk: HTMLInputElement, state: GroupState) {
  chk.checked = state === "all";
  chk.indeterminate = state === "some";
  chk.setAttribute("aria-checked", ARIA_CHECKED[state]);
  chk.toggleAttribute("data-mixed", state === "some");
}

function wireOpenGroup(
  chk: HTMLInputElement,
  body: HTMLElement,
  send: (patch: Record<string, boolean>) => void,
) {
  const visible = () =>
    Array.from(body.querySelectorAll<HTMLInputElement>(".fd.tg input")).filter(
      (i) => i.type === "checkbox" && i.name && !i.closest<HTMLElement>(".fd")?.hidden,
    );
  const stateOf = (): GroupState => {
    const vs = visible();
    const on = vs.filter((i) => i.checked).length;
    return groupState(vs.length, on);
  };
  const sync = () => {
    const vs = visible();
    if (!vs.length) return;
    applyTri(chk, stateOf());
    chk.disabled = !vs.some((i) => !i.disabled);
  };
  body.addEventListener("change", sync);
  chk.onchange = () => {
    const next = stateOf() !== "all";
    const patch: Record<string, boolean> = {};
    for (const i of visible()) {
      if (i.disabled) continue;
      i.checked = next;
      patch[i.name] = next;
      i.dispatchEvent(new Event("input", { bubbles: true }));
    }
    sync();
    send(patch);
  };
}

function wireFoldedGroup(
  gEl: HTMLElement,
  chk: HTMLInputElement,
  model: Block,
  blk: Blk | undefined,
  send: (patch: Record<string, boolean>) => void,
) {
  const key = gEl.dataset["group"] ?? "";
  const gObj = blks(blk?.["groups"]).find((g) => (typeof g["id"] === "string" && g["id"] ? g["id"] : String(g["label"] ?? "")) === key);
  if (!gObj) return;
  const toggles = blks(gObj["fields"]).filter((f) => f["type"] === "toggle" && typeof f["name"] === "string");
  const vals: Record<string, boolean> = {};
  for (const f of toggles) vals[String(f["name"])] = f["value"] === true;
  const evalView = () => view(model, { ...start(model), ...vals });
  const stateOf = (hidden: ReadonlySet<string>): GroupState => {
    const vs = toggles.filter((f) => !hidden.has(String(f["name"])));
    const on = vs.filter((f) => vals[String(f["name"])] === true).length;
    return groupState(vs.length, on);
  };
  chk.onchange = () => {
    const v = evalView();
    const next = stateOf(v.hidden) !== "all";
    const patch: Record<string, boolean> = {};
    for (const f of toggles) {
      const name = String(f["name"]);
      if (v.hidden.has(name) || v.disabled.has(name)) continue;
      vals[name] = next;
      patch[name] = next;
      gEl.dispatchEvent(new CustomEvent("field", { bubbles: true, detail: { name, value: next } }));
    }
    applyTri(chk, stateOf(evalView().hidden));
    send(patch);
  };
}

function enclosingBlockId(el: HTMLElement): string | undefined {
  let p = el.parentElement;
  while (p) {
    if (p.dataset["block"]) return p.dataset["id"] || undefined;
    p = p.parentElement;
  }
  return undefined;
}

function wireGroups(root: HTMLElement, model: Block, act: (a: Post) => Promise<boolean>) {
  for (const gEl of root.querySelectorAll<HTMLElement>(".cfg-g")) {
    const head = Array.from(gEl.children).find((c): c is HTMLElement => c instanceof HTMLElement && c.classList.contains("cfg-gh"));
    const chk = head?.querySelector<HTMLInputElement>("input.cfg-chk");
    if (!chk) continue;
    if (chk.hasAttribute("data-mixed")) chk.indeterminate = true;
    const blockId = enclosingBlockId(gEl);
    const blk = blockId ? find(obj(model), blockId) : undefined;
    const liveAction = blk && !blk["submit"] && !blk["autosave"] && typeof blk["action"] === "string" ? blk["action"] : undefined;
    const send = (patch: Record<string, boolean>) => {
      if (liveAction && Object.keys(patch).length) void act({ action: liveAction, block: blockId, values: patch });
    };
    const body = Array.from(gEl.children).find((c): c is HTMLElement => c instanceof HTMLElement && c.classList.contains("cfg-gb"));
    if (body) wireOpenGroup(chk, body, send);
    else wireFoldedGroup(gEl, chk, model, blk, send);
  }
}

function wireChips(root: HTMLElement, model: Block) {
  for (const s of root.querySelectorAll<HTMLElement>(".chips[data-id]")) {
    const blk = find(obj(model), s.dataset["id"] ?? "");
    if (!blk || typeof blk["action"] === "string") continue;
    const all = Array.from(s.querySelectorAll<HTMLElement>(":scope > button, :scope > .tab > button:first-child"));
    for (const x of all) x.addEventListener("click", () => press(x, all, blk["multi"] === true));
  }
}

function wire(root: HTMLElement, model: Block) {
  wireChips(root, model);
  for (const b of root.querySelectorAll<HTMLElement>(".pvo")) if (b.nextElementSibling instanceof HTMLElement) peek(b, b.nextElementSibling);
  rows(root);
  const th = obj(obj(model)["locale"])["lang"] === "th";
  fields(root, th ? 1 : 0);
  wireCopy(root, th);
}

async function overPage(href: string, draw: ReturnType<typeof host>["draw"], notes: ReturnType<typeof toasts>) {
  const text = await fetch(href).then((r) => r.text(), () => "");
  const found = new DOMParser().parseFromString(text, "text/html").getElementById("blocks-screen")?.textContent;
  const [b] = overlays(JSON.parse(found || "null"));
  if (b?.type === "toast") return notes.say(b);
  const d = b && draw(b);
  if (!d) return;
  d.addEventListener("close", () => d.remove(), true);
  document.body.append(d);
}

function submits(act: (a: Post) => Promise<boolean>) {
  document.addEventListener("submit", (e) => {
    const f = e.target;
    if (!(f instanceof HTMLFormElement) || !f.elements.namedItem("_action")) return;
    e.preventDefault();
    const v: Blk = {};
    new FormData(f).forEach((x, k) => (v[k] = x));
    const { _block, _action, _screen, ...values } = v;
    void act({ action: _action, block: _block || undefined, values });
  });
}

/// Takes over a page `site` wrote without redrawing it: its forms post in place and the stream patches it; false: it stays static.
export function adopt(o: { theme?: Theme; store?: Store; blocks?: AppBlocks } = {}): boolean {
  const data = document.getElementById("blocks-screen");
  const root = document.querySelector("main");
  if (!data || !root) return false;
  let model: Block = JSON.parse(data.textContent ?? "null");
  if (!fits(model, root)) return false;
  land(root);
  const screen = String(obj(model)["id"] ?? "");
  wire(root, model);
  const theme = o.theme ?? plain;
  const store = o.store ?? local();
  const schemes: Record<string, Worn> = JSON.parse(data.dataset["looks"] || "{}");
  const w = wearer(schemes, theme, document.head.querySelector("style"));
  const notes = toasts();
  document.body.append(notes.box);
  const wear = w.wear;
  wear(store.get("b:look"));
  const given = typeof location.search === "string" ? new URLSearchParams(location.search).get("look") : null;
  if (given !== null) shared(given, schemes, store, { ...w, show: wear }, notes);
  const lk = sheet(() => {});
  const lookSheet = () => {
    lk.show("look", [looks(schemes, store, wear, lookSheet)]);
    if (!lk.box.isConnected) document.body.append(lk.box);
  };
  document.addEventListener("click", (e) => {
    const s = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-sheet],[data-copy]") : null;
    if (!s || s.classList.contains("fet")) return;
    s.closest<HTMLElement>("[popover]")?.hidePopover();
    tap({ sheet: s.dataset["sheet"], copy: s.dataset["copy"] });
  });
  const act = async (a: Post): Promise<boolean> => {
    if (isBlk(a.confirm) && !confirm(String(a.confirm["title"] ?? ""))) return false;
    haptic(a.haptic);
    const r = await fetch(data.dataset["action"] ?? "", { method: "POST", headers: { "content-type": "application/json" }, body: posted(screen, a) }).catch(() => undefined);
    landed((await r?.json().catch(() => undefined)) ?? {}, take);
    return !!r?.ok;
  };
  const tap = (t: unknown) => {
    const x = obj(t);
    if (typeof x["url"] === "string") { if (linkable(x["url"])) open(x["url"], "_blank", "noopener"); }
    else if (typeof x["open"] === "string") { if (linkable(x["open"])) location.assign(x["open"]); }
    else if (typeof x["action"] === "string") void act({ action: x["action"], values: x["values"] });
    else if (x["sheet"] === "look") lookSheet();
    else if (typeof x["sheet"] === "string" && x["sheet"].endsWith(".html") && linkable(x["sheet"])) void over(x["sheet"]);
    else if (!worn(x["sheet"], store, wear) && typeof x["copy"] === "string") void navigator.clipboard?.writeText(x["copy"]);
  };
  const over = (href: string) => overPage(href, page.draw, notes);
  const locale = () => (model.type === "screen" || model.type === "modal" || model.type === "sheet" ? (model.locale ?? undefined) : undefined);
  const page = host({ theme, store, apps: o.blocks }, { screen: () => screen, locale, act, tap });
  live(root, model, page.ctx());
  const p = page.patch(root, () => model);
  behave(root, () => model);
  const take = (ops: Op[]) => {
    model = apply(model, ops) ?? model;
    p.queue(ops);
  };
  submits(act);
  if (data.dataset["stream"])
    stream({ url: data.dataset["stream"], state: (s) => (root.dataset["stream"] = s) }).open(location.pathname, (s, ops) => {
      const same = JSON.stringify(s) === JSON.stringify(model);
      model = s;
      if (ops) return void (p.queue(ops), p.flush());
      if (same) return;
      root.replaceChildren(...[page.draw(s)].filter((e): e is HTMLElement => e !== null));
    }, held(data, model));
  return true;
}
