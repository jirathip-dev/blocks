import { ok, strictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ctx, part, render } from "../kit.ts";

const { packs, plain } = await import("../../src/theme.ts");

test("a row's figure.avatar draws an image for a URL or path, initials otherwise, and honours a custom theme.figure hook", () => {
  for (const url of ["https://example.com/nori.png", "media/sample.svg", "data:image/png;base64,iVBORw0KGgo="]) {
    const r = render({ type: "row", id: "r", title: "Nori", figure: { avatar: url } }, ctx());
    const f = part(r, "b-row__figure");
    strictEqual(f?.tagName, "IMG", url);
    strictEqual(f?.getAttribute("src"), url, url);
    strictEqual(f?.getAttribute("alt"), "", url);
    strictEqual(f?.getAttribute("aria-hidden"), "true", url);
    ok(f?.classList.contains("rfv"), url);
  }
  for (const [input, want] of [["JK", "JK"], ["ana", "AN"], ["javascript:alert(1)", "JA"]] as const) {
    const r = render({ type: "row", id: "r", title: "Jay", figure: { avatar: input } }, ctx());
    const f = part(r, "b-row__figure");
    strictEqual(f?.tagName, "SPAN", input);
    strictEqual(f?.textContent, want, input);
    strictEqual(f?.getAttribute("aria-hidden"), "true", input);
    ok(f?.classList.contains("rfv") && f?.classList.contains("ini"), input);
  }
  const custom = render(
    { type: "row", id: "r", title: "Nori", figure: { avatar: "https://example.com/nori.png" } },
    ctx({
      theme: {
        ...plain,
        figure: (fig) => {
          const el = document.createElement("em");
          el.textContent = fig.avatar ?? "";
          return el;
        },
      },
    }),
  );
  const f = part(custom, "b-row__figure");
  strictEqual(f?.tagName, "EM");
  strictEqual(f?.textContent, "https://example.com/nori.png");
});

test("a row's figure.avatar takes precedence over a pack's state sprite when both avatar and state are set", async () => {
  const theme = JSON.parse(readFileSync(new URL("../../../fixtures/packs/plain/theme.json", import.meta.url), "utf8"));
  const oldFetch = globalThis.fetch;
  const oldParser = globalThis.DOMParser;
  const sym = document.createElementNS("http://www.w3.org/2000/svg", "symbol");
  sym.id = "s-needs";
  sym.setAttribute("viewBox", "0 0 132 100");
  sym.cloneNode = () => ({ childNodes: [document.createElementNS("http://www.w3.org/2000/svg", "circle")] });
  let parsed = () => {};
  const ready = new Promise<void>((r) => (parsed = r));
  globalThis.fetch = async () => ({ ok: true, text: async () => "<svg/>" });
  globalThis.DOMParser = class {
    parseFromString() {
      parsed();
      return { querySelectorAll: () => [sym] };
    }
  };
  try {
    const t = packs({ theme: { ...theme, sprites: true }, base: "/packs/plain/" });
    await ready;
    await Promise.resolve();
    const stateOnly = render({ type: "row", id: "s", title: "State", figure: { state: "needs" } }, ctx({ theme: t }));
    ok(part(stateOnly, "rsp"), "pack sprite draws when only state is set");
    const withAvatar = render(
      { type: "row", id: "a", title: "Nori", figure: { avatar: "https://example.com/nori.png", state: "needs" } },
      ctx({ theme: t }),
    );
    const f = part(withAvatar, "b-row__figure");
    strictEqual(f?.tagName, "IMG");
    strictEqual(f?.getAttribute("src"), "https://example.com/nori.png");
  } finally {
    globalThis.fetch = oldFetch;
    globalThis.DOMParser = oldParser;
  }
});
