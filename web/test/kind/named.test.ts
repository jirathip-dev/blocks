import { deepStrictEqual, ok } from "node:assert/strict";
import { test } from "node:test";
import { all, ctx, part, render } from "../kit.ts";

const upload = (field) => render({ type: "form", id: "f", submit: { label: "Send", action: "send" }, fields: [{ type: "upload", name: "doc", label: "Document", ...field }] }, ctx({ file: async () => ({ id: "x" }) }));
const hint = (field) => part(upload(field), "fuh")?.textContent;

test("an upload names what it takes in words, and keeps the raw types in the input's accept", () => {
  deepStrictEqual(hint({ accept: ["application/pdf", "image/*"] }), "PDF or images");
  deepStrictEqual(hint({ accept: ["image/png", "image/jpeg", ".pdf"] }), "images or PDF");
  deepStrictEqual(hint({ accept: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "text/csv"] }), "sheets");
  deepStrictEqual(hint({ accept: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".key"] }), ".docx or .key");
  deepStrictEqual(hint({ style: "photo", accept: ["image/*"] }), "photo");
  deepStrictEqual(part(upload({ accept: ["application/pdf", "image/*"] }), "fub").children.find((x) => x.tagName === "INPUT").accept, "application/pdf,image/*");
});

test("an upload names its kinds in the screen's language", () => {
  const e = render({ type: "form", id: "f", submit: { label: "Send", action: "send" }, fields: [{ type: "upload", name: "doc", accept: ["image/*", "application/pdf"] }] }, ctx({ file: async () => ({ id: "x" }), locale: { lang: "th" } }));
  deepStrictEqual(part(e, "fuh").textContent, "รูปภาพ หรือ PDF");
});

test("a named choice draws its question as the label of its chips", () => {
  const e = render({ type: "choice", id: "w", name: "weather", question: "08:00–11:00", action: "set", options: ["Unset", "Sunny", "Cloudy", "Raining"].map((v) => ({ value: v, label: v })) }, ctx());
  const q = all(e).find((x) => x.textContent === "08:00–11:00" && !x.children.length);
  ok(q, "the question is drawn");
  ok(all(e).some((x) => x.classList.contains("chips")));
  deepStrictEqual(all(e).indexOf(q) < all(e).findIndex((x) => x.tagName === "BUTTON"), true);
});
