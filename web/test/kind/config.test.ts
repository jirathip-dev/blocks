import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { ctx, part, render } from "../kit.ts";

const settings = (more = {}) => ({
  type: "config",
  id: "edgar",
  fields: [
    { type: "text", name: "agent", label: "User agent", value: "parrot", doc: "sent to SEC" },
    { type: "text", name: "base", value: "https://x.test", keyboard: "url", was: "https://www.sec.gov" },
    { type: "text", name: "every", value: 4.5, keyboard: "number", error: "must be under 4", doc: "minutes" },
    { type: "toggle", name: "on", label: "On", value: true },
    { type: "picker", name: "form", value: "8-K", options: ["10-K", "10-Q"] },
    { type: "secret", name: "key", set: true, value: "hidden" },
    { type: "secret", name: "token", placeholder: "paste a token" },
    { type: "secret", name: "pin", open: true },
  ],
  ...more,
});
const rows = (e) => e.children.filter((x) => x.classList.contains("fd"));
const ctl = (r) => r.querySelector("input, select, textarea");
const later = () => new Promise((r) => setImmediate(r));

test("each fixtures/fields form draws every field with its type's view, its words in the screen's language", () => {
  const at = new URL("../../../fixtures/fields/", import.meta.url);
  const want = { text: ["text", null], toggle: ["checkbox", "switch"], check: ["checkbox", null], segmented: ["radio", null], picker: [undefined, null], secret: ["password", null], search: ["search", null], upload: ["file", null], slider: ["range", null], date: ["date", null], time: ["time", null], number: ["text", "spinbutton"], colour: ["radio", null], lines: [undefined, null] };
  for (const f of readdirSync(at).filter((n) => n.endsWith(".json"))) {
    const screen = JSON.parse(readFileSync(new URL(f, at), "utf8"));
    const form = screen.blocks[0];
    const r = rows(render(form, ctx({ locale: screen.locale })));
    deepStrictEqual(r.length, form.fields.length, f);
    for (const [i, x] of form.fields.entries()) {
      if (x.type === "tick") {
        const [tick, typed] = r[i].querySelectorAll("input");
        deepStrictEqual([tick.type, tick.name || "", typed.name, typed.type, typed.disabled, part(r[i], "ta").children.at(-1).className.split(" ")[0]], ["checkbox", "", x.name, "text", x.on !== true, "fn"], `${f} ${x.name}`);
        continue;
      }
      if (x.type === "scan" || x.type === "signature") {
        deepStrictEqual([part(r[i], "fu").dataset.field, ctl(r[i])], [x.name, null], `${f} ${x.name}: no file input: the scanner or the pad makes the file`);
        continue;
      }
      if (x.type === "cascader" || (x.type === "date" && x.range)) {
        const face = r[i].querySelector(x.type === "cascader" ? ".cst" : ".dtt");
        deepStrictEqual([part(r[i], x.type === "cascader" ? "cs" : "dtq").dataset.field, face.getAttribute("aria-label"), face.getAttribute(x.type === "cascader" ? "role" : "aria-haspopup")], [x.name, x.label, x.type === "cascader" ? "combobox" : "dialog"], `${f} ${x.name}: one trigger opens the menu or the calendar`);
        continue;
      }
      if (x.type === "picker" && x.multi) {
        deepStrictEqual([part(r[i], "cb").dataset.field, ctl(r[i]).getAttribute("role"), ctl(r[i]).getAttribute("aria-label")], [x.name, "combobox", x.label], `${f} ${x.name}: the search box picks; its picks send under the field's name`);
        continue;
      }
      const name = x.type === "upload" ? part(r[i], "fu").dataset.field : ctl(r[i]).name;
      deepStrictEqual([name, ctl(r[i]).type, ctl(r[i]).getAttribute("role")], [x.name, ...(x.keyboard === "url" ? ["url", null] : want[x.as ?? (x.lines ? "lines" : x.type)])], `${f} ${x.name}`);
    }
  }
  const secret = { type: "form", id: "keys", fields: [{ type: "secret", name: "key" }, { type: "text", name: "who", was: "Ada" }] };
  const th = rows(render(secret, ctx({ locale: { lang: "th" } })));
  deepStrictEqual([ctl(th[0]).placeholder, part(th[1], "fn").textContent], ["ยังไม่ได้ตั้ง", "เดิม Ada"]);
  deepStrictEqual(ctl(rows(render(secret, ctx()))[0]).placeholder, "not set");
});

test("a slider's label follows the thumb with nothing sent, keeps a draft, and a live config sends the number once, on let go", async () => {
  const [sent, kept] = [[], new Map()];
  const store = { get: (k) => kept.get(k) ?? null, put: (k, v) => (v == null ? kept.delete(k) : kept.set(k, v)) };
  const size = { type: "config", id: "text-size", action: "text-size", fields: [{ type: "slider", name: "size", label: "Text size", min: 80, max: 130, step: 5, unit: "%", value: 110 }] };
  const [r] = rows(render(size, ctx({ store, act: async (a) => (sent.push(a), true) })));
  const i = ctl(r);
  deepStrictEqual([r.className, i.type, i.min, i.max, i.step, i.getAttribute("aria-label"), i.getAttribute("aria-valuetext"), part(r, "fsv").textContent], ["fd sl", "range", "80", "130", "5", "Text size", "110\u00a0%", "110\u00a0%"]);
  i.value = "120";
  for (const [t, f] of i.listeners) if (t === "input") f();
  deepStrictEqual([part(r, "fsv").textContent, i.getAttribute("aria-valuetext"), part(r, "fs").getAttribute("style"), sent], ["120\u00a0%", "120\u00a0%", "--v:0.8", []]);
  deepStrictEqual(part(rows(render(size, ctx({ store })))[0], "fsv").textContent, "120\u00a0%", "a redraw takes the draft");
  i.onchange();
  await later();
  deepStrictEqual(sent, [{ action: "text-size", block: "text-size", values: { size: 120 } }]);
});

test("a date field shows its day in the screen's date style over the native picker, starts on today and sends the ISO day it picks", async () => {
  const sent = [];
  const day = (more, locale) => rows(render({ type: "config", id: "visit", action: "visit", fields: [{ type: "date", name: "on", label: "Inspected on", min: "2026-01-01", max: "2026-12-31", ...more }] }, ctx({ locale, act: async (a) => (sent.push(a), true) })))[0];
  const r = day({ value: "2026-12-09" }, { lang: "en" });
  const i = ctl(r);
  deepStrictEqual([r.className, i.type, i.name, i.min, i.max, i.value, part(r, "dtv").textContent], ["fd dt", "date", "on", "2026-01-01", "2026-12-31", "2026-12-09", "9 Dec 2026"]);
  deepStrictEqual(part(day({ value: "2026-12-09" }, { lang: "th", era: "be" }), "dtv").textContent, "9 ธ.ค. 2569");
  deepStrictEqual([ctl(day({ today: true }, { today: "2026-03-05" })).value, part(day({ today: true }, { today: "2026-03-05" }), "dtv").textContent], ["2026-03-05", "5 Mar 2026"]);
  const empty = day({}, { lang: "th" });
  deepStrictEqual([ctl(empty).value, part(empty, "dtv").className, part(empty, "dtv").textContent], ["", "dtv none", "เลือกวัน"]);
  i.value = "2026-06-01";
  i.onchange();
  await later();
  deepStrictEqual([part(r, "dtv").textContent, sent], ["1 Jun 2026", [{ action: "visit", block: "visit", values: { on: "2026-06-01" } }]]);
});

test("a time field shows 24-hour HH:MM over the native time picker with step in seconds and sends the picked HH:MM", async () => {
  const sent = [];
  const clock = (more, locale) => rows(render({ type: "config", id: "shift", action: "shift", fields: [{ type: "time", name: "start", label: "Start time", min: "06:00", max: "22:00", step: 15, ...more }] }, ctx({ locale, act: async (a) => (sent.push(a), true) })))[0];
  const r = clock({ value: "08:00" }, { lang: "en" });
  const i = ctl(r);
  deepStrictEqual([r.className, i.type, i.name, i.min, i.max, i.step, i.value, part(r, "dtv").textContent], ["fd time-field", "time", "start", "06:00", "22:00", "900", "08:00", "08:00"]);
  const emptyEn = clock({}, { lang: "en" });
  deepStrictEqual([ctl(emptyEn).value, part(emptyEn, "dtv").className, part(emptyEn, "dtv").textContent], ["", "dtv none", "Pick a time"]);
  const emptyTh = clock({}, { lang: "th" });
  deepStrictEqual([ctl(emptyTh).value, part(emptyTh, "dtv").className, part(emptyTh, "dtv").textContent], ["", "dtv none", "เลือกเวลา"]);
  i.value = "19:30";
  i.onchange();
  await later();
  deepStrictEqual([part(r, "dtv").textContent, sent], ["19:30", [{ action: "shift", block: "shift", values: { start: "19:30" } }]]);
});

test("a config draws every field as a settings row: name, one note, its control", () => {
  const e = render(settings(), ctx());
  deepStrictEqual([e.className, e.dataset.block, e.dataset.id], ["form cfg as-surface b b-config", "config", "edgar"]);
  const r = rows(e);
  deepStrictEqual(
    r.map((x) => x.className),
    ["fd", "fd", "fd err", "fd tg", "fd", "fd", "fd", "fd open"],
  );
  deepStrictEqual(
    r.map((x) => [part(x, "fk").textContent, part(x, "fn").className, part(x, "fn").textContent]),
    [
      ["User agent", "fn", "sent to SEC"],
      ["base", "fn was", "was https://www.sec.gov"],
      ["every", "fn err", "must be under 4"],
      ["On", "fn", ""],
      ["form", "fn", ""],
      ["key", "fn", ""],
      ["token", "fn", ""],
      ["pin", "fn", ""],
    ],
  );
  const c = r.map(ctl);
  deepStrictEqual(
    c.map((i) => [i.tagName, i.name, i.type, i.value, i.placeholder, i.inputMode]),
    [
      ["INPUT", "agent", "text", "parrot", "", undefined],
      ["INPUT", "base", "url", "https://x.test", "", "url"],
      ["INPUT", "every", "text", "4.5", "", "decimal"],
      ["INPUT", "on", "checkbox", undefined, undefined, undefined],
      ["SELECT", "form", undefined, undefined, undefined, undefined],
      ["INPUT", "key", "password", "", "set ✓ · type to replace", undefined],
      ["INPUT", "token", "password", "", "paste a token", undefined],
      ["INPUT", "pin", "password", "", "not set", undefined],
    ],
  );
  strictEqual(c[2].getAttribute("aria-invalid"), "true");
  strictEqual(c[0].getAttribute("aria-invalid"), null);
  deepStrictEqual([c[3].checked, c[3].getAttribute("role")], [true, "switch"]);
  deepStrictEqual(c[4].children.map((o) => [o.value, o.selected]), [["8-K", true], ["10-K", false], ["10-Q", false]]);
  strictEqual(e.querySelector("button"), null);
});

test("a config's open field takes the focus once, when it is first drawn", async () => {
  const c = ctx({ screen: "focus" });
  let n = 0;
  for (let k = 0; k < 2; k++) ctl(rows(render(settings(), c))[7]).focus = () => n++;
  await later();
  strictEqual(n, 1);
});

test("a config with an action saves each change at once and says so, or that it was not saved", async () => {
  const sent = [];
  let ok = true;
  const c = ctx({ act: async (a) => (sent.push(a), ok) });
  const e = render(settings({ action: "save" }), c);
  const r = rows(e);
  const on = ctl(r[3]);
  on.checked = false;
  on.onchange();
  strictEqual(part(r[3], "fn").textContent, "saving…");
  await later();
  deepStrictEqual(sent, [{ action: "save", block: "edgar", values: { on: false } }]);
  deepStrictEqual([part(r[3], "fn").className, part(r[3], "fn").textContent], ["fn", ""]);
  ok = false;
  ctl(r[0]).value = "bot";
  ctl(r[0]).onchange();
  await later();
  deepStrictEqual(sent[1].values, { agent: "bot" });
  deepStrictEqual([part(r[0], "fn").className, part(r[0], "fn").textContent], ["fn err", "not saved"]);
  ctl(r[5]).onchange();
  await later();
  strictEqual(sent.length, 2);
  strictEqual(render(settings(), c).querySelector("input").onchange, undefined);
});

test("a config with a submit sends every field over its values from its button, never an empty secret", async () => {
  const sent = [];
  const c = ctx({ act: async (a, b) => (sent.push([a, b]), true) });
  const e = render(settings({ submit: { action: "store", label: "save", values: { app: "edgar" } } }), c);
  const go = e.querySelector("button");
  strictEqual(go.parentNode.className, "bar");
  strictEqual(go.hasAttribute("disabled"), false);
  ctl(rows(e)[6]).value = "t0k";
  ctl(rows(e)[4]).value = "10-K";
  go.onclick();
  await later();
  deepStrictEqual(sent[0][0], {
    action: "store",
    block: "edgar",
    values: { app: "edgar", agent: "parrot", base: "https://x.test", every: "4.5", on: true, form: "10-K", token: "t0k" },
  });
  strictEqual(sent[0][1], go);
  const off = render(settings({ submit: { action: "store", label: "save", off: true } }), c);
  strictEqual(off.querySelector("button").hasAttribute("disabled"), true);
});

test("a form sends on its own field rules whatever their names, and not while a check fails or nothing is typed", async () => {
  const sent = [];
  const c = ctx({ act: async (a) => (sent.push(a), true) });
  const qty = { type: "text", name: "qty", checks: [{ ok: { is: { pattern: "number", value: { get: "qty" } } }, say: "a number" }] };
  const order = { type: "form", id: "order", fields: [{ type: "text", name: "name" }, qty], submit: { label: "order", action: "order" } };
  const e = render(order, c);
  ctl(rows(e)[0]).value = "ada";
  ctl(rows(e)[1]).value = "many";
  e.querySelector("button").onclick();
  await later();
  deepStrictEqual(sent, []);
  ctl(rows(e)[1]).value = "3";
  e.querySelector("button").onclick();
  await later();
  deepStrictEqual(sent, [{ action: "order", block: "order", values: { name: "ada", qty: "3" } }]);
  const say = render({ type: "form", id: "say", fields: [{ type: "text", name: "text", value: "" }], submit: { label: "Send", action: "say" } }, c);
  say.querySelector("button").onclick();
  await later();
  strictEqual(sent.length, 1);
});

test("a button in a card sends the form it names over its own values, an empty note too, and a button naming none sends only its own", async () => {
  const sent = [];
  const c = ctx({ act: async (a) => (sent.push(a), true) });
  const decide = (id, label, form) => ({ type: "button", id, label, action: "decide", values: { decision: id }, ...(form ? { form } : {}) });
  const card = {
    type: "card",
    id: "po-7",
    title: "PO 7",
    blocks: [{ type: "form", id: "note-7", fields: [{ type: "text", name: "note", label: "Note" }] }],
    buttons: [decide("approve", "Approve", "note-7"), decide("reject", "Reject", "note-7"), decide("later", "Later")],
  };
  const e = render(card, c);
  const press = async (label) => (e.querySelectorAll("button").find((b) => b.textContent === label).onclick(), await later());
  await press("Approve");
  ctl(rows(e.querySelector(".form"))[0]).value = "over budget";
  await press("Reject");
  await press("Later");
  deepStrictEqual(sent, [
    { action: "decide", block: "approve", values: { decision: "approve", note: "" }, confirm: undefined, haptic: undefined },
    { action: "decide", block: "reject", values: { decision: "reject", note: "over budget" }, confirm: undefined, haptic: undefined },
    { action: "decide", block: "later", values: { decision: "later" }, confirm: undefined, haptic: undefined },
  ]);
});

test("an act on form.beside or modal.actions sends the form it names over its own values", async () => {
  const sent = [];
  const c = ctx({ act: async (a) => (sent.push(a), true) });
  const f = render(
    {
      type: "form",
      id: "review",
      fields: [{ type: "text", name: "note", label: "Note" }],
      submit: { label: "Approve", action: "approve", empty: true },
      beside: { label: "Reject", action: "reject", values: { decision: "reject" }, form: "review" },
    },
    c,
  );
  ctl(rows(f)[0]).value = "needs quote";
  f.querySelectorAll("button").find((b) => b.textContent === "Reject").onclick();
  await later();
  const m = render(
    {
      type: "modal",
      id: "dlg",
      title: "Decide",
      actions: [{ label: "Send back", action: "back", values: { decision: "back" }, form: "m-note" }],
      blocks: [{ type: "form", id: "m-note", fields: [{ type: "text", name: "note", label: "Note", value: "missing po" }] }],
    },
    c,
  );
  m.querySelectorAll("button").find((b) => b.textContent === "Send back").onclick();
  await later();
  deepStrictEqual(sent, [
    { action: "reject", values: { decision: "reject", note: "needs quote" }, confirm: undefined, haptic: undefined },
    { action: "back", block: "dlg", values: { decision: "back", note: "missing po" }, confirm: undefined, haptic: undefined },
  ]);
});

test("a form whose submit allows empty sends with every field empty unless a check fails", async () => {
  const sent = [];
  const c = ctx({ act: async (a) => (sent.push(a), true) });
  const note = (empty, checks) => ({
    type: "form",
    id: "note",
    fields: [{ type: "text", name: "note", ...(checks ? { checks } : {}) }],
    submit: { label: "Approve", action: "approve", ...(empty ? { empty } : {}) },
  });
  render(note(false), c).querySelector("button").onclick();
  await later();
  deepStrictEqual(sent, []);
  render(note(true, [{ ok: { is: { value: { get: "note" }, pattern: "filled" } }, say: "required" }]), c).querySelector("button").onclick();
  await later();
  deepStrictEqual(sent, []);
  render(note(true), c).querySelector("button").onclick();
  await later();
  deepStrictEqual(sent, [{ action: "approve", block: "note", values: { note: "" } }]);
});

test("a field's optional badge draws as a toned chip beside its label and a popover badge keeps the input labelled", () => {
  const c = ctx();
  const block = {
    type: "config",
    id: "plan",
    action: "toggle-plan",
    fields: [
      { type: "toggle", as: "check", name: "pour", label: "Pour slab B", doc: "May 12 – May 14", badge: { text: "2 days late", tone: "bad" }, value: true },
      { type: "toggle", as: "check", name: "rebar", label: "Inspect rebar", doc: "May 15", badge: { text: "Tomorrow", tone: "ok" }, value: true },
      { type: "toggle", as: "check", name: "curb", label: "Form north curb", doc: "May 17 – May 18", badge: { text: "In 2 days", tone: "mute" }, value: false },
      { type: "toggle", as: "check", name: "plain", label: "No badge", doc: "May 19", value: false },
      { type: "toggle", as: "check", name: "peek", label: "Docs check", badge: { text: "1/2", tone: "info", popover: { title: "Docs", items: [{ text: "Quote", tone: "ok" }] } }, value: false },
      { type: "tick", name: "ada", label: "Ada", badge: { text: "New", tone: "warn" }, on: true, value: "4" },
    ],
  };
  const e = render(block, c);
  const r = rows(e);
  deepStrictEqual(
    r.slice(0, 4).map((x) => {
      const b = x.querySelector(".b-field__badge");
      return [x.tagName, part(x, "fk").textContent, b?.className ?? null, b?.textContent ?? null, part(x, "fn").textContent];
    }),
    [
      ["LABEL", "Pour slab B", "tag b-field__badge bad", "×2 days late", "May 12 – May 14"],
      ["LABEL", "Inspect rebar", "tag b-field__badge ok", "✓Tomorrow", "May 15"],
      ["LABEL", "Form north curb", "tag b-field__badge mute", "In 2 days", "May 17 – May 18"],
      ["LABEL", "No badge", null, null, "May 19"],
    ],
  );
  const pop = r[4];
  strictEqual(pop.tagName, "DIV");
  strictEqual(pop.querySelector(".b-field__badge").tagName, "BUTTON");
  strictEqual(ctl(pop).getAttribute("aria-label"), "Docs check");
  const tk = r[5];
  strictEqual(tk.querySelector(".b-field__badge").className, "tag b-field__badge warn");
  strictEqual(tk.querySelector(".b-field__badge").textContent, "!New");
});

const crewCard = () => ({
  type: "card",
  id: "crew-card",
  title: "Crew",
  blocks: [
    {
      type: "config",
      id: "crew",
      action: "toggle-crew",
      groups: [
        {
          id: "team-a",
          label: "Team A",
          meta: "1/2 · 16 h",
          fold: { open: true },
          fields: [
            { type: "toggle", as: "check", name: "ann", label: "Ann", value: true },
            { type: "toggle", as: "check", name: "bo", label: "Bo", value: false },
          ],
        },
        {
          id: "team-b",
          label: "Team B",
          meta: "2/2 · 16 h",
          fold: { open: false },
          fields: [
            { type: "toggle", as: "check", name: "cy", label: "Cy", value: true },
            { type: "toggle", as: "check", name: "di", label: "Di", value: true },
          ],
        },
        {
          label: "Team C",
          fold: { open: true },
          fields: [{ type: "toggle", as: "check", name: "ed", label: "Ed", value: false }],
        },
      ],
    },
  ],
});

const chkState = (chk) => [chk.checked, chk.indeterminate, chk.getAttribute("aria-checked")];

test("a config group draws a tri-state header that sends one action for the group, syncs with rows, and folds", async () => {
  const sent = [];
  const card = render(crewCard(), ctx({ act: async (a) => (sent.push(a), true) }));
  const groups = card.querySelectorAll(".cfg-g");
  strictEqual(groups.length, 3);
  const [ga, gb, gc] = groups;
  const [chkA, chkB, chkC] = [ga, gb, gc].map((g) => g.querySelector(".cfg-chk"));
  deepStrictEqual([...chkState(chkA), chkA.hasAttribute("data-mixed")], [false, true, "mixed", true]);
  deepStrictEqual([...chkState(chkB), chkB.hasAttribute("data-mixed")], [true, false, "true", false]);
  deepStrictEqual([...chkState(chkC), chkC.hasAttribute("data-mixed")], [false, false, "false", false]);
  strictEqual(ga.querySelectorAll(".fd").length, 2);
  strictEqual(gb.querySelectorAll(".fd").length, 0);
  strictEqual(part(ga, "cfg-gl").textContent, "Team A");
  strictEqual(part(ga, "cfg-gm").textContent, "1/2 · 16 h");

  chkA.onchange();
  await later();
  deepStrictEqual(chkState(chkA), [true, false, "true"]);
  deepStrictEqual(ga.querySelectorAll(".fd").map((r) => ctl(r).checked), [true, true]);

  chkA.onchange();
  await later();
  deepStrictEqual(chkState(chkA), [false, false, "false"]);

  const ann = ga.querySelectorAll(".fd").map(ctl).find((i) => i.name === "ann");
  ann.checked = true;
  ann.onchange();
  await later();
  deepStrictEqual(chkState(chkA), [false, true, "mixed"]);

  chkB.onchange();
  await later();
  deepStrictEqual(chkState(chkB), [false, false, "false"]);

  ga.querySelector(".cfg-fold").onclick();
  gb.querySelector(".cfg-fold").onclick();
  gc.querySelector(".cfg-fold").onclick();
  await later();

  deepStrictEqual(sent, [
    { action: "toggle-crew", block: "crew", values: { ann: true, bo: true } },
    { action: "toggle-crew", block: "crew", values: { ann: false, bo: false } },
    { action: "toggle-crew", block: "crew", values: { ann: true } },
    { action: "toggle-crew", block: "crew", values: { cy: false, di: false } },
    { action: "fold", block: "crew", values: { group: "team-a", open: false } },
    { action: "fold", block: "crew", values: { group: "team-b", open: true } },
    { action: "fold", block: "crew", values: { group: "Team C", open: false } },
  ]);
});

test("a config group dispatches input events for open rows and honours expressions on folded groups", async () => {
  const sent = [];
  const block = {
    type: "config",
    id: "crew",
    action: "toggle-crew",
    fields: [{ type: "toggle", name: "lock", label: "Lock", value: true }],
    groups: [
      {
        id: "open-g",
        label: "Open",
        fold: { open: true },
        fields: [
          { type: "toggle", as: "check", name: "a1", label: "A1", value: false },
          { type: "toggle", as: "check", name: "a2", label: "A2", value: false },
        ],
      },
      {
        id: "folded-g",
        label: "Folded",
        fold: { open: false },
        fields: [
          { type: "toggle", as: "check", name: "b1", label: "B1", value: false, enabled: { not: { get: "lock" } } },
          { type: "toggle", as: "check", name: "b2", label: "B2", value: false, show: { not: { get: "lock" } } },
          { type: "toggle", as: "check", name: "b3", label: "B3", value: false },
        ],
      },
    ],
  };
  const el = render(block, ctx({ act: async (a) => (sent.push(a), true) }));
  const [gOpen, gFolded] = el.querySelectorAll(".cfg-g");
  const inputs = [];
  for (const box of gOpen.querySelectorAll(".fd").map(ctl)) {
    box.dispatchEvent = (ev) => (inputs.push([box.name, ev.type]), true);
  }
  gOpen.querySelector(".cfg-chk").onchange();
  await later();
  deepStrictEqual(inputs, [["a1", "input"], ["a2", "input"]]);

  const chkFolded = gFolded.querySelector(".cfg-chk");
  chkFolded.onchange();
  await later();
  deepStrictEqual(sent, [
    { action: "toggle-crew", block: "crew", values: { a1: true, a2: true } },
    { action: "toggle-crew", block: "crew", values: { b3: true } },
  ]);
});

