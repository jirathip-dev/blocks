import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { all, ctx, fixture, part, render } from "../kit.ts";

const text = (e) => all(e).map((x) => (x.children.length ? "" : (x.textContent ?? ""))).join(" ");
const named = (e, label) => all(e).find((x) => x.tagName === "BUTTON" && x.textContent?.includes(label));

test("a toolbar is a named toolbar of start, center and end slots whose buttons run their taps", () => {
  const taps = [];
  const e = render(fixture("toolbar"), ctx({ tap: (t) => taps.push(t) }));
  deepStrictEqual([e.getAttribute("role"), e.getAttribute("aria-label")], ["toolbar", "Lanes"]);
  deepStrictEqual(e.children.map((s) => s.className), ["tls start", "tls center", "tls end"]);
  named(e, "Board").onclick();
  deepStrictEqual(taps, [{ action: "view-board" }]);
  strictEqual(named(e, "List").getAttribute("aria-pressed"), "true");
  strictEqual(part(e, "tlg").getAttribute("aria-label"), "View");
});

test("the low item and the overflow acts fold into one phone menu while the wide menu keeps the overflow alone", () => {
  const e = render(fixture("toolbar"), ctx());
  strictEqual(named(e, "Pause all").classList.contains("low"), true);
  const pops = all(e).filter((x) => x.classList.contains("mnu"));
  const wide = pops.find((p) => p.id.endsWith("-more"));
  const fold = pops.find((p) => p.id.endsWith("-fold"));
  deepStrictEqual([text(wide).includes("Pause all"), text(wide).includes("Export")], [false, true]);
  deepStrictEqual([text(fold).includes("Pause all"), text(fold).includes("Export")], [true, true]);
});

test("a status toolbar is a quiet strip of toned values, a url item a link", () => {
  const e = render(fixture("toolbar-status"), ctx());
  deepStrictEqual([e.getAttribute("role"), e.getAttribute("aria-label")], ["status", "Fleet status"]);
  strictEqual(e.classList.contains("st"), true);
  deepStrictEqual(all(e).filter((x) => x.classList.contains("tsd")).map((x) => x.className), ["tsd ok", "tsd bad"]);
  strictEqual(all(e).find((x) => x.tagName === "A").textContent.includes("failed"), true);
  strictEqual(part(e, "tsv").textContent, "10/10");
});

test("a pairs list is a grid of its columns, its rows the pairs", () => {
  const e = render(fixture("list-pairs"), ctx());
  strictEqual(e.classList.contains("prs"), true);
  strictEqual(e.style.getPropertyValue("--cols"), "3");
  strictEqual(e.children.filter((r) => r.dataset.block === "row").length, 6);
});

test("a folded low item with a confirm asks it on the bar's block from the phone menu, as the bar does", () => {
  const acts = [];
  const e = render(fixture("toolbar"), ctx({ act: async (a) => (acts.push(a), true) }));
  const fold = all(e).find((x) => x.classList.contains("mnu") && x.id.endsWith("-fold"));
  named(fold, "Pause all").onclick();
  named(e, "Pause all").onclick();
  deepStrictEqual(acts[0], acts[1]);
  deepStrictEqual([acts[0].action, acts[0].block, acts[0].confirm?.title], ["pause", "lanes-bar", "Pause every lane?"]);
});
