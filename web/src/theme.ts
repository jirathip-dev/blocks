import { imageUrl } from "./core/check.ts";
import { css, type Pair, type Scale } from "./core/look.ts";
import { figured, figureTile, iconFallback, swatchOf, tileTone } from "./core/text.ts";
import type { Scheme } from "./gen/schemes.ts";
import type { Figure } from "./gen/types.ts";
import { svgIcon } from "./render/icon.ts";

export type ThemeJson = { label: string; scheme: { dark: string; light: string }; sprites: boolean; moments: boolean; words: Record<string, string> };
export type Theme = { figure(f: Figure): Node | null; word(key: string, plain: string): Node; css(look: Scheme | Pair, style?: Scale): string };

const NS = "http://www.w3.org/2000/svg";

export { css, tiles } from "./core/look.ts";

const tag = (name: string, cls: string, text = "") => {
  const e = document.createElement(name);
  e.className = cls;
  e.textContent = text;
  return e;
};

/// Renders a tinted (or bare) Icon Tile element for a built-in line icon name, image URL, or glyph.
export function iconTileNode(icon: string, tone: string | null | undefined, bare: boolean, extra = ""): HTMLElement {
  const tc = tileTone(tone);
  const cls = `itile${bare ? " bare" : ""}${tc ? ` ${tc}` : ""}${extra}`;
  const box = tag("span", cls);
  box.setAttribute("aria-hidden", "true");
  const svg = svgIcon(icon, "it-svg");
  if (svg) {
    box.append(svg);
  } else if (imageUrl(icon)) {
    const img = document.createElement("img");
    img.className = "it-img";
    img.setAttribute("src", icon);
    img.setAttribute("alt", "");
    box.append(img);
  } else {
    box.append(tag("span", "it-gl", iconFallback(icon)));
  }
  return box;
}

/// Renders a Figure's icon as an Icon Tile element, or null when the figure has no icon.
export function figureTileNode(f: Figure | null | undefined, extra = ""): HTMLElement | null {
  const spec = figureTile(f);
  return spec ? iconTileNode(spec.icon, spec.tone, spec.bare, extra) : null;
}

function avatarNode(av: string): Node {
  if (imageUrl(av)) {
    const img = document.createElement("img");
    img.className = "rfv";
    img.setAttribute("src", av);
    img.setAttribute("alt", "");
    img.setAttribute("aria-hidden", "true");
    return img;
  }
  const ini = tag("span", "rfv ini", Array.from(av).slice(0, 2).join("").toUpperCase());
  ini.setAttribute("aria-hidden", "true");
  return ini;
}

function shown(f: Figure, art: Node | null): Node {
  const sw = swatchOf(f);
  if (sw) {
    const chip = tag("span", "rsw");
    chip.setAttribute("role", "img");
    chip.setAttribute("aria-label", sw.said);
    chip.title = sw.said;
    chip.style.setProperty("--sw", sw.fill);
    return chip;
  }
  const av = f.avatar?.trim();
  if (av) return avatarNode(av);
  const tile = figureTileNode(f);
  if (tile) return tile;
  const s = String(f.state);
  const { glyph, word, tone } = figured(s);
  const box = tag("span", `rsg ${s}`);
  box.setAttribute("role", "img");
  box.setAttribute("aria-label", word);
  box.title = word;
  box.append(art ?? tag("i", `gl ${tone}`, glyph));
  return box;
}

function said(key: string, plain: string, words: Record<string, string>): Node {
  const w = Object.prototype.hasOwnProperty.call(words, key) ? words[key] : "";
  if (!w) return document.createTextNode(plain);
  const out = document.createDocumentFragment();
  out.append(tag("b", "thw", w), tag("small", "pw", ` · ${plain}`));
  return out;
}

/// The theme with no art: each state's glyph and the plain words.
export const plain: Theme = { figure: (f) => shown(f, null), word: (k, p) => said(k, p, {}), css };

/// The port over a swag pack at `base`: its `s-<state>` sprites once `sprites.svg` has loaded, else the glyphs; its words.
export function packs(look: { theme: ThemeJson; base: string }): Theme {
  const art = new Map<string, Element>();
  if (look.theme.sprites)
    fetch(`${look.base}sprites.svg`)
      .then((r) => (r.ok ? r.text() : ""))
      .then((t) => new DOMParser().parseFromString(t, "image/svg+xml").querySelectorAll("symbol[id]").forEach((s) => art.set(s.id, s)))
      .catch(() => undefined);
  const sprite = (f: Figure): Node | null => {
    const s = art.get(`s-${f.state === "working" ? (f.tool ?? "run") : f.state}`);
    if (!s) return null;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "rsp");
    svg.setAttribute("viewBox", s.getAttribute("viewBox") ?? "0 0 132 100");
    svg.setAttribute("aria-hidden", "true");
    svg.append(...Array.from(s.cloneNode(true).childNodes));
    return svg;
  };
  return { figure: (f) => shown(f, sprite(f)), word: (k, p) => said(k, p, look.theme.words), css };
}
