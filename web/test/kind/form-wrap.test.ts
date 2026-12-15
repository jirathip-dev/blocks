import { deepStrictEqual, ok } from "node:assert/strict";
import { test } from "node:test";
import { open } from "./webkit.ts";

const phone = open({ width: 390, height: 844 });

const draw = (block) =>
  phone.page.evaluate((block) => {
    const ctx = { screen: "s", act: async () => true, tap: () => {}, open: new Set(), theme: window.B.plain, store: { get: () => null, put: () => {} } };
    document.getElementById("root").replaceChildren(window.B.render({ type: "screen", id: "s", blocks: [block] }, ctx));
    const form = document.querySelector(".b-form").getBoundingClientRect();
    const go = document.querySelector("[data-submit]").getBoundingClientRect();
    const fields = [...document.querySelectorAll(".b-form .fd")].map((x) => x.getBoundingClientRect());
    const past = [...document.querySelectorAll(".b-form *")].filter((x) => x.getBoundingClientRect().right > form.right + 0.5).map((x) => x.className || x.tagName);
    return { page: document.documentElement.scrollWidth, form: form.right, go: { left: go.left, right: go.right, top: go.top }, under: fields.every((f) => go.top >= f.bottom - 0.5), past };
  }, block);

const submit = (label) => ({ label, action: "go" });
const issue = { type: "form", id: "add", fields: [{ type: "text", name: "title", label: "Issue title", placeholder: "What is broken on site" }], submit: submit("Add issue") };
const range = {
  type: "form",
  id: "range",
  fields: [
    { type: "picker", name: "from", label: "From", options: ["08:00–11:00", "11:00–14:00"], value: "08:00–11:00" },
    { type: "picker", name: "to", label: "To", options: ["08:00–11:00", "11:00–14:00"], value: "11:00–14:00" },
  ],
  submit: submit("Apply to range"),
};

for (const [name, block] of [["one text field", issue], ["two pickers", range], ["one text field in a card", { type: "card", id: "c", title: "Issues", blocks: [issue] }]]) {
  test(`at 390 a form's submit beside ${name} stays inside the page and the form`, async () => {
    const r = await draw(block);
    ok(r.page <= 390, JSON.stringify(r));
    deepStrictEqual(r.past, [], JSON.stringify(r));
    ok(r.go.right <= r.form + 0.5, JSON.stringify(r));
  });
}

test("at 390 a submit that does not fit beside its field wraps under it", async () => {
  const r = await draw({ ...issue, submit: submit("Add this issue to the site's open list") });
  ok(r.under && r.page <= 390 && r.go.right <= r.form + 0.5, JSON.stringify(r));
});
