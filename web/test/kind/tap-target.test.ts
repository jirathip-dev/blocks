import { deepStrictEqual } from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { webkit } from "playwright";
import { rules as axes } from "../../src/gen/schemes.ts";
import { shot } from "../../shot/shot.ts";

const base = process.env.DROVER_SCRATCH_TARGET ?? tmpdir();
mkdirSync(base, { recursive: true });
const out = mkdtempSync(join(base, "tap-target-"));

const screen = {
  type: "screen",
  id: "s",
  title: "Tap targets",
  blocks: [
    {
      type: "nav",
      id: "bar",
      label: "Site",
      variant: "bar",
      brand: { label: "App", href: "/" },
      groups: [{ links: [{ label: "Home", href: "/home", current: true }, { label: "ID", href: "/id" }] }],
    },
    { type: "button", id: "plain", label: "Save", style: "plain", action: "save" },
    { type: "button", id: "short", label: "OK", style: "plain", action: "ok" },
    { type: "button", id: "primary", label: "Submit", style: "primary", action: "submit" },
    { type: "button", id: "danger", label: "Delete", style: "destructive", action: "delete" },
    {
      type: "choice",
      id: "pick",
      action: "choose",
      question: "Pick one",
      options: [{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }],
      other: { placeholder: "Other" },
    },
    {
      type: "choice",
      id: "chips",
      name: "status",
      action: "filter",
      selected: "open",
      options: [{ value: "open", label: "Open" }, { value: "all", label: "All" }],
    },
    {
      type: "choice",
      id: "tiles",
      action: "open-app",
      options: [{ value: "mail", label: "Mail", src: "/mail.png" }, { value: "files", label: "Files", src: "/files.png" }],
    },
    {
      type: "row",
      id: "row-btn",
      title: "Worker",
      button: { label: "Approve", action: "approve" },
      menu: [{ label: "Edit", action: "edit" }],
    },
    { type: "row", id: "row-short", title: "Short", button: { label: "Go", action: "go" } },
    { type: "row", id: "row-tick", title: "Technical", tick: { checked: true, action: "tick-doc" }, button: { label: "Attach", action: "attach" } },
    {
      type: "form",
      id: "say",
      submit: { label: "Send", action: "send" },
      fields: [{ type: "text", name: "note", label: "Note" }],
    },
    {
      type: "form",
      id: "split",
      beside: { label: "Cancel", action: "cancel" },
      submit: { label: "Accept", action: "accept" },
      fields: [{ type: "text", name: "signed", label: "Signed" }],
    },
    {
      type: "form",
      id: "cols",
      columns: 2,
      submit: { label: "Apply", action: "apply" },
      fields: [{ type: "text", name: "a", label: "A" }, { type: "text", name: "b", label: "B" }],
    },
    {
      type: "form",
      id: "up",
      submit: { label: "Save", action: "save" },
      fields: [
        {
          type: "upload",
          name: "photos",
          label: "Photos",
          accept: ["image"],
          many: true,
          files: [{ id: "f-1", name: "site.jpg" }],
        },
      ],
    },
  ],
};

test("at 390 plain buttons, choice options, bar nav links, row buttons and ticks, form submit and upload buttons are at least 44 by 44 px in every look", async () => {
  const looks: [string, string][] = [
    ["fit", ""],
    ...Object.entries(axes).flatMap(([axis, o]) => Object.entries(o).filter(([, css]) => css).map(([k, css]): [string, string] => [`${axis}=${k}`, css])),
    ["filled+fill+nested", [axes.buttons.filled, axes.frames.fill, axes.current.fill, axes.corners.nested].join("")],
    ["readable+filled", [axes.sizes.readable, axes.buttons.filled].join("")],
  ];
  const browser = await webkit.launch();
  try {
    for (const [name, css] of looks) {
      const look = join(out, `look-${name.replace(/[^a-z0-9]/gi, "_")}.css`);
      writeFileSync(look, css);
      const { seen } = await shot({ screen, browser, probes: true, size: "390x844", css: [look] });
      deepStrictEqual(
        seen.filter((s) => s.rule === "render/tap-target").map((s) => `${s.at}: ${s.detail}`),
        [],
        name,
      );
    }
  } finally {
    await browser.close();
  }
});

test("at 390 a stock composer's textarea has a name and its buttons are at least 44 by 44 px", async () => {
  const chat = { type: "screen", id: "c", title: "Chat", blocks: [{ type: "composer", id: "say", action: "say", acts: { stop: "stop" }, queued: [] }] };
  const browser = await webkit.launch();
  try {
    const { seen } = await shot({ screen: chat, browser, probes: true, size: "390x844" });
    deepStrictEqual(
      seen.filter((s) => s.rule === "render/tap-target" || s.rule === "render/no-name").map((s) => `${s.rule} ${s.at}: ${s.detail}`),
      [],
    );
  } finally {
    await browser.close();
  }
});
