import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { all, ctx, render } from "../kit.ts";

const approval = (menu) => ({ type: "card", id: "ap-7", title: "Approval 7", meta: "today", menu });

test("a card's menu is a ⋯ button ending its header line, its popover's entries each sending their own action or tap on the card's id", async () => {
  const sent = [];
  const c = ctx({ act: async (a) => (sent.push(a), true), tap: (t) => sent.push({ tap: t }) });
  const e = render(approval([{ label: "Project summary", action: "summary", values: { p: 1 } }, { label: "Open project", tap: { open: "project" } }]), c);
  const head = all(e).find((x) => x.classList.contains("ch"));
  const button = head.children.at(-2);
  const pop = head.children.at(-1);
  deepStrictEqual([button.tagName, button.textContent, button.dataset.menu, button.getAttribute("aria-label"), button.getAttribute("aria-haspopup"), button.getAttribute("popovertarget")], ["BUTTON", "⋯", "menu", "More Approval 7", "menu", pop.id]);
  deepStrictEqual([pop.getAttribute("role"), pop.children.map((x) => [x.getAttribute("role"), x.textContent])], ["menu", [["menuitem", "Project summary"], ["menuitem", "Open project"]]]);
  for (const x of pop.children) x.onclick();
  strictEqual(sent.length, 2);
  deepStrictEqual([sent[0].action, sent[0].block, sent[0].values, sent[1]], ["summary", "ap-7", { p: 1 }, { tap: { open: "project" } }]);
});

test("a card with an empty or missing menu draws no ⋯, and a card with only a menu still gets its header line", () => {
  for (const m of [undefined, []]) strictEqual(all(render(approval(m), ctx())).filter((x) => x.getAttribute?.("aria-haspopup") === "menu").length, 0);
  const e = render({ type: "card", id: "bare", menu: [{ label: "Hide", action: "hide" }] }, ctx());
  const head = all(e).find((x) => x.classList.contains("ch"));
  deepStrictEqual([head?.children.at(-2)?.dataset.menu, head?.children.at(-2)?.getAttribute("aria-label")], ["menu", "More"]);
});
