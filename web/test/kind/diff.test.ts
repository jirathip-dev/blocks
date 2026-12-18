import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { all, ctx, part, render } from "../kit.ts";

test("a diff draws its file, summary, each hunk's @@ line and its lines marked added, removed or context", () => {
  const b = { type: "diff", id: "d", file: "a.ts", summary: "+1 −1", hunks: [{ at: "@@ -1 +1 @@", lines: ["-x", "+y", " z", "\\ No newline", ""] }, { at: "@@ -9 +9 @@", lines: [] }] };
  const c = ctx();
  const e = render(b, c);
  strictEqual(e.className, "df b b-diff");
  strictEqual(e.getAttribute("aria-label"), "a.ts");
  const d = fold(e, "dfd");
  ok(d.open && d.children[0]?.classList.contains("dfh"));
  deepStrictEqual([part(e, "dff")?.textContent, part(e, "dfs")?.textContent], ["a.ts", "+1 −1"]);
  deepStrictEqual(all(e).filter((x) => x.classList.contains("dfk")).map((x) => x.textContent), ["@@ -1 +1 @@", "@@ -9 +9 @@"]);
  deepStrictEqual(
    all(e).filter((x) => x.classList.contains("dfl")).map((x) => [x.className, x.children[0].textContent, x.textContent]),
    [["dfl del", "-", "-x"], ["dfl add", "+", "+y"], ["dfl ctx", " ", " z"], ["dfl ctx", "\\", "\\ No newline"], ["dfl ctx", " ", " "]],
  );
  d.open = false;
  d.ontoggle();
  ok(!fold(render(b, c), "dfd").open);
});

test("a diff with no hunks draws only its header, and one with no file or hunks list its fallback", () => {
  const e = render({ type: "diff", file: "gone.rs", hunks: [] }, ctx());
  ok(!part(e, "dfb") && !part(e, "dfs"));
  strictEqual(part(e, "dff")?.textContent, "gone.rs");
  const f = render({ type: "diff", id: "x", file: "a", fallback: { title: "Change" } }, ctx());
  ok(f.hasAttribute("data-fallback"));
  strictEqual(part(f, "b-row__title")?.textContent, "Change");
});

type Fold = { open: boolean; ontoggle: () => void; classList: DOMTokenList; children: Fold[]; textContent: string };
const fold = (e: unknown, cls: string): Fold => part(e, cls);
const of = (e: Fold, cls: string) => all(e).filter((x: Fold) => x.classList.contains(cls));

test("a diff draws its old path, status, counts, numbered lines and folds a long unchanged run behind an N unchanged lines row", () => {
  const same = Array.from({ length: 12 }, (_, i) => ` k${i}`);
  const b = { type: "diff", id: "r", file: "b.rs", from: "a.rs", status: "renamed", added: 1, removed: 1, folded: false, hunks: [{ at: "@@ -7,13 +9,13 @@", old: 7, new: 9, lines: ["-x", "+y", ...same] }] };
  const c = ctx();
  const e = render(b, c);
  deepStrictEqual([part(e, "dff")?.textContent, part(e, "dft")?.textContent, part(e, "dfc")?.textContent], ["a.rs → b.rs", "renamed", "+1−1"]);
  const d = fold(e, "dfd");
  ok(d.open && d.children[0]?.classList.contains("dfh"));
  deepStrictEqual(of(fold(e, "dfb"), "dfl").slice(0, 4).map((l) => of(l, "dfn").map((n) => n.textContent)), [["7", ""], ["", "9"], ["8", "10"], ["9", "11"]]);
  const run = fold(e, "dfu");
  ok(!run.open);
  deepStrictEqual([part(e, "dfz")?.textContent, of(run, "dfl").length, of(fold(e, "dfb"), "dfl").length], ["6 unchanged lines", 6, 14]);
  run.open = true;
  run.ontoggle();
  ok(fold(render(b, c), "dfu").open);
  d.open = false;
  d.ontoggle();
  ok(!fold(render(b, c), "dfd").open);
});

test("a folded diff starts shut, and a trimmed one draws one row of its tag and counts with no hunks", () => {
  ok(!fold(render({ type: "diff", file: "a", folded: true, hunks: [{ at: "@@", lines: ["+a"] }] }, ctx()), "dfd").open);
  const t = render({ type: "diff", file: "Cargo.lock", trimmed: "lockfile", added: 3, removed: 2, folded: false, hunks: [{ at: "@@", lines: ["+a"] }] }, ctx());
  ok(!part(t, "dfb") && !part(t, "dfd"));
  deepStrictEqual([part(t, "dft")?.textContent, ...of(fold(t, "dfc"), "add").map((x) => x.textContent), ...of(fold(t, "dfc"), "del").map((x) => x.textContent)], ["lockfile", "+3", "−2"]);
});

test("diff syntax keeps the literal patch, including unknown languages", () => {
  const lines = ['-let msg = "hi";', '+let msg = "<b>hello</b>";'];
  for (const file of ["src/a.rs", "example.unknown"]) {
    const e = render({ type: "diff", file, hunks: [{ at: "@@", lines }] }, ctx());
    strictEqual(Boolean(part(e, "sx-k")), file.endsWith(".rs"));
    deepStrictEqual(all(e).filter((x) => x.classList.contains("dfl")).map((x) => x.textContent), lines);
  }
});
