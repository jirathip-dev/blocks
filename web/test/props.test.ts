import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import fc from "fast-check";
import { apply, evaluate, hooks, tree } from "../src/core/index.ts";
import { step } from "../src/core/gesture.ts";
import { current, format, parse } from "../src/shell/route.ts";
import { Mirror } from "../src/stream.ts";

const idArb = fc.stringMatching(/^[a-z][a-z0-9-]{0,7}$/).filter((s) => s !== "l" && s !== "s");
const safeText = fc.string({ minLength: 1, maxLength: 24 }).filter((s) => !/[#/?~]/.test(s));
const segArb = fc.array(fc.stringMatching(/^[a-z0-9_-]{1,6}$/), { minLength: 1, maxLength: 4 }).map((parts) => parts.join("/"));
const screenOf = (rows) => ({ type: "screen", id: "s", title: "S", blocks: [{ type: "list", id: "l", rows }] });
const knownKinds = Object.keys(hooks);

test("law: Mirror hello version negotiation, epoch reset and rev monotonicity hold for all versions and revs", () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 10 }), fc.integer({ min: 0, max: 10 }), fc.string({ minLength: 1, maxLength: 6 }), fc.string({ minLength: 1, maxLength: 6 }), fc.integer({ min: 1, max: 100 }), fc.integer({ min: 0, max: 100 }), (clientV, serverV, ep1, ep2, rev1, rev2) => {
      const m = new Mirror(clientV);
      m.open("k");
      const out = m.hello({ v: serverV, sid: "s1", epoch: ep1, keys: 8 });
      let wantOut;
      if (serverV > clientV) wantOut = "app";
      else if (serverV + 1 < clientV) wantOut = "server";
      strictEqual(out, wantOut);
      if (wantOut !== undefined) {
        deepStrictEqual(m.have(), []);
        strictEqual(m.frame({ k: "k", rev: rev1, screen: screenOf([]) }), "old");
        return;
      }
      strictEqual(m.frame({ k: "k", rev: rev1, screen: screenOf([{ type: "row", id: "r1", title: "a" }]) }), "replaced");
      deepStrictEqual(m.have(), [{ k: "k", rev: rev1 }]);
      if (rev2 <= rev1) {
        strictEqual(m.frame({ k: "k", from: rev1, rev: rev2, ops: [] }), "old");
      } else {
        const fromBad = rev1 + 1;
        strictEqual(m.frame({ k: "k", from: fromBad, rev: rev2, ops: [] }), "gap");
        strictEqual(m.frame({ k: "k", from: rev1, rev: rev2, ops: [{ op: "future-unknown" }] }), "gap");
        deepStrictEqual(m.have(), [{ k: "k" }]);
      }
      if (ep2 !== ep1) {
        strictEqual(m.hello({ v: serverV, sid: "s2", epoch: ep2, keys: 8 }), undefined);
        deepStrictEqual(m.have(), [{ k: "k" }]);
      }
    }),
    { numRuns: 150 },
  );
});

test("law: apply is pure, empty ops is identity, insert+remove round-trips, merge updates target only and unknown ops return undefined", () => {
  fc.assert(
    fc.property(fc.uniqueArray(idArb, { minLength: 1, maxLength: 6 }), fc.string({ maxLength: 20 }), fc.string({ maxLength: 20 }), (ids, freshTitle, mergedTitle) => {
      const rows = ids.map((id) => ({ type: "row", id, title: `t-${id}` }));
      const base = screenOf(rows);
      const snap = JSON.stringify(base);
      deepStrictEqual(apply(base, []), base);
      strictEqual(JSON.stringify(base), snap);

      const addedId = `new-${ids.join("-")}`;
      const inserted = apply(base, [{ op: "insert", into: "l", block: { type: "row", id: addedId, title: freshTitle } }]);
      ok(inserted !== undefined);
      strictEqual(inserted.blocks[0].rows.length, rows.length + 1);
      const removed = apply(inserted, [{ op: "remove", id: addedId }]);
      deepStrictEqual(removed, base);

      const target = ids[0];
      const merged = apply(base, [{ op: "merge", id: target, fields: { title: mergedTitle } }]);
      ok(merged !== undefined);
      strictEqual(merged.blocks[0].rows[0].title, mergedTitle);
      deepStrictEqual(merged.blocks[0].rows.slice(1), rows.slice(1));
      strictEqual(JSON.stringify(base), snap);

      strictEqual(apply(base, [{ op: "unknown-future-op" }]), undefined);
    }),
    { numRuns: 150 },
  );
});

test("law: route parse/format round-trips clean routes, escapes ~ and current picks longest whole-segment prefix", () => {
  fc.assert(
    fc.property(idArb, fc.option(segArb, { nil: undefined }), fc.option(safeText, { nil: undefined }), fc.option(safeText, { nil: undefined }), (node, rest, query, detail) => {
      const route = { node, ...(rest ? { rest } : {}), ...(query ? { query } : {}), ...(detail ? { detail } : {}) };
      const encoded = format(route);
      ok(encoded.startsWith("#"));
      deepStrictEqual(parse(encoded), route);
      deepStrictEqual(parse(encoded.slice(1)), route);
    }),
    { numRuns: 150 },
  );
  fc.assert(
    fc.property(idArb, fc.array(fc.stringMatching(/^[a-z0-9]{1,4}$/), { minLength: 1, maxLength: 4 }), (node, segs) => {
      const full = segs.join("/");
      const short = segs[0];
      const links = [`#${node}`, `#${node}/${short}`, `#${node}/${short}x`, `#other/${full}`];
      const chosen = current(parse(`#${node}/${full}`), links);
      strictEqual(chosen, 1);
    }),
    { numRuns: 100 },
  );
});

test("law: gesture step never sends on unchanged release, sends only from previewing on changed release, and cancels to idle", () => {
  const valArb = fc.integer({ min: 0, max: 5 });
  const phaseArb = fc.oneof(
    fc.constant({ at: "idle" }),
    fc.constant({ at: "pressed" }),
    fc.constant({ at: "dragging" }),
    valArb.map((c) => ({ at: "previewing", c })),
    valArb.map((c) => ({ at: "sent", c })),
    fc.constant({ at: "confirmed" }),
    fc.string({ maxLength: 8 }).map((why) => ({ at: "refused", why })),
  );
  const eventArb = fc.oneof(
    fc.constant({ on: "press" }),
    fc.option(valArb, { nil: null }).map((c) => ({ on: "move", c })),
    fc.constant({ on: "release" }),
    fc.constant({ on: "cancel" }),
    fc.record({ on: fc.constant("answer"), ok: fc.boolean(), why: fc.option(fc.string({ maxLength: 8 }), { nil: null }) }),
    fc.constant({ on: "settled" }),
  );
  fc.assert(
    fc.property(phaseArb, eventArb, valArb, (phase, event, start) => {
      const [next, effect] = step(phase, event, start);
      if (effect && typeof effect === "object" && "send" in effect) {
        strictEqual(phase.at, "previewing");
        strictEqual(event.on, "release");
        ok(effect.send !== start);
        deepStrictEqual(next, { at: "sent", c: effect.send });
      }
      if (phase.at === "previewing" && event.on === "release" && phase.c === start) {
        deepStrictEqual(next, { at: "idle" });
        strictEqual(effect, null);
      }
      if ((phase.at === "pressed" || phase.at === "dragging" || phase.at === "previewing") && event.on === "cancel") {
        deepStrictEqual(next, { at: "idle" });
        strictEqual(effect, null);
      }
      if (phase.at === "sent" && event.on !== "answer") {
        deepStrictEqual(next, phase);
        strictEqual(effect, null);
      }
    }),
    { numRuns: 300 },
  );
});

test("law: evaluate and tree preserve show-visibility across arbitrary boolean states", () => {
  fc.assert(
    fc.property(fc.boolean(), idArb, safeText, (shown, id, title) => {
      const screen = { type: "screen", id: "s", title: "S", state: { on: shown }, blocks: [{ type: "row", id, title, show: { get: "on" } }] };
      strictEqual(evaluate({ get: "on" }, { on: shown }), shown);
      const t = tree(screen, knownKinds);
      strictEqual(t.children.length, 1);
      strictEqual(t.children[0].drawn, shown ? "native" : "hidden");
    }),
    { numRuns: 100 },
  );
});
