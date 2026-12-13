import type { Answer, Block, Op } from "../gen/types.ts";
import { behave } from "../behave.ts";
import { find } from "../core/eval.ts";
import { render } from "../render/block.ts";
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

const drawn = (b: Blk): [string, string][] => [
  ...(typeof b["id"] === "string" ? [[b["id"], String(b["type"])] satisfies [string, string]] : []),
  ...["blocks", "rows", "cells", "buttons"].flatMap((k) => blks(b[k]).flatMap(drawn)),
  ...blks(b["tracks"]).flatMap((r) => blks(r["detail"]).flatMap(drawn)),
];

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

const live = (root: HTMLElement, model: Block, c: Ctx) =>
  root.querySelectorAll<HTMLElement>(":is([data-block=keyrow], [data-block=tokens], [data-block=message]:is(.grp, .dv, :has(> .rxr, > .mma, > .mmo)))[data-id]").forEach((e) => {
    const b = find(obj(model), e.dataset["id"] ?? "");
    const d = b && render(b, c);
    if (d) e.replaceWith(d);
  });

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

function wire(root: HTMLElement, model: Block) {
  for (const b of root.querySelectorAll<HTMLElement>(".pvo")) if (b.nextElementSibling instanceof HTMLElement) peek(b, b.nextElementSibling);
  rows(root);
  const th = obj(obj(model)["locale"])["lang"] === "th";
  fields(root, th ? 1 : 0);
  wireCopy(root, th);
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
  const wear = (name: string | null, keep?: Store) => {
    w.wear(name, keep);
    const c = w.code();
    if (c) document.querySelectorAll('[data-id="look-code"] code').forEach((e) => (e.textContent = c));
  };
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
    if (s && !s.classList.contains("fet")) tap({ sheet: s.dataset["sheet"], copy: s.dataset["copy"] });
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
    if (typeof x["url"] === "string") {
      if (linkable(x["url"])) open(x["url"], "_blank", "noopener");
    } else if (typeof x["open"] === "string") {
      if (linkable(x["open"])) location.assign(x["open"]);
    }
    else if (typeof x["action"] === "string") void act({ action: x["action"], values: x["values"] });
    else if (x["sheet"] === "look") lookSheet();
    else if (x["sheet"] === "look:code" || x["sheet"] === "look:link") {
      const link = `${location.origin}${location.pathname}?look=${encodeURIComponent(w.code())}`;
      void navigator.clipboard?.writeText(x["sheet"] === "look:code" ? w.code() : link).then(() => notes.say({ title: "copied" }));
    } else if (!worn(x["sheet"], store, wear) && typeof x["copy"] === "string") void navigator.clipboard?.writeText(x["copy"]);
  };
  const page = host({ theme, store, apps: o.blocks }, { screen: () => screen, act, tap });
  live(root, model, page.ctx());
  const p = page.patch(root, () => model);
  behave(root, () => model);
  const take = (ops: Op[]) => {
    model = apply(model, ops) ?? model;
    p.queue(ops);
  };
  document.addEventListener("submit", (e) => {
    const f = e.target;
    if (!(f instanceof HTMLFormElement) || !f.elements.namedItem("_action")) return;
    e.preventDefault();
    const v: Blk = {};
    new FormData(f).forEach((x, k) => (v[k] = x));
    const { _block, _action, _screen, ...values } = v;
    void act({ action: _action, block: _block || undefined, values });
  });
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
