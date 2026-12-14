import { deepStrictEqual } from "node:assert/strict";
import { test } from "node:test";
import { ctx, part, render } from "../kit.ts";

const later = () => new Promise((r) => setImmediate(r));
const fire = (e, type, ev = {}) => e.listeners.filter(([t]) => t === type).forEach(([, f]) => f({ target: e, preventDefault() {}, stopPropagation() {}, ...ev }));
const leaf = (v) => ({ value: v, label: v });
const options = [
  { value: "prod", label: "prod", children: [{ value: "blocks", label: "blocks", children: [leaf("main"), leaf("staging")] }, { value: "archive", label: "archive", disabled: true, children: [leaf("old")] }] },
  { value: "lab", label: "lab", children: [{ value: "shed", label: "shed", children: [leaf("main")] }] },
];
const live = (more = {}, locale = {}) => {
  const sent = [];
  const e = render({ type: "config", id: "f", action: "set", fields: [{ type: "cascader", name: "target", label: "Target branch", options, ...more }] }, ctx({ locale, act: async (a) => (sent.push(a.values), true) }));
  const row = e.children.find((x) => x.classList.contains("fd"));
  return { row, sent, face: row.querySelector(".cst"), menu: part(row, "csm") };
};
const columns = (menu) => menu.querySelectorAll(".csl").map((l) => l.children.map((o) => o.children[0].textContent));
const option = (menu, col, text) => menu.querySelectorAll(".csl")[col].children.find((o) => o.children[0].textContent === text);

test("a cascader's trigger shows the picked path and opens one column a level; a leaf sends the whole path and closes", async () => {
  const { row, face, menu, sent } = live({ value: ["prod", "blocks", "staging"] });
  deepStrictEqual([row.className, face.getAttribute("role"), face.getAttribute("aria-expanded"), part(face, "csp").textContent], ["fd cd", "combobox", "false", "prod / blocks / staging"]);
  fire(face, "click");
  deepStrictEqual([menu.hidden, face.getAttribute("aria-expanded"), columns(menu)], [false, "true", [["prod", "lab"], ["blocks", "archive"], ["main", "staging"]]]);
  deepStrictEqual(option(menu, 1, "archive").getAttribute("aria-disabled"), "true");
  fire(option(menu, 1, "archive"), "click");
  deepStrictEqual(columns(menu).length, 3, "a greyed out branch neither opens nor sends");
  fire(option(menu, 0, "lab"), "click");
  deepStrictEqual(columns(menu), [["prod", "lab"], ["shed"]]);
  fire(option(menu, 1, "shed"), "click");
  fire(option(menu, 2, "main"), "click");
  await later();
  deepStrictEqual([sent, menu.hidden, part(face, "csp").textContent], [[{ target: ["lab", "shed", "main"] }], true, "lab / shed / main"]);
});

test("change_on_select sends a branch at its click and keeps the menu open; the phone footer names the path it picks", async () => {
  const { face, menu, sent } = live({ change_on_select: true, path_separator: " › " });
  deepStrictEqual(part(face, "csp").textContent, "Select…");
  fire(face, "click");
  fire(option(menu, 0, "prod"), "click");
  await later();
  deepStrictEqual([sent, menu.hidden, part(menu, "csk").textContent], [[{ target: ["prod"] }], false, "Select prod"]);
  fire(option(menu, 1, "blocks"), "click");
  deepStrictEqual([part(face, "csp").textContent, part(menu, "csb").hidden, part(menu, "csb").textContent], ["prod › blocks", false, "‹ prod"]);
  fire(part(menu, "csb"), "click");
  deepStrictEqual(columns(menu).length, 2, "back closes the last level");
});

test("search filters every path as typed, a hit sends its path, and no hit says so in the screen's language", async () => {
  const { face, menu, sent } = live({ search: true }, { lang: "th" });
  fire(face, "click");
  const q = part(menu, "csq");
  deepStrictEqual(q.placeholder, "พิมพ์เพื่อกรอง…");
  q.value = "MAIN";
  fire(q, "input");
  deepStrictEqual(columns(menu), [["prod / blocks / main", "lab / shed / main"]]);
  fire(menu.querySelector(".csl").children[1], "click");
  await later();
  deepStrictEqual(sent, [{ target: ["lab", "shed", "main"] }]);
  fire(face, "click");
  q.value = "zzz";
  fire(q, "input");
  deepStrictEqual(part(menu, "csz").textContent, "ไม่พบรายการที่ตรงกัน");
});
