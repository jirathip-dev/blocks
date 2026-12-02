import { readFileSync } from "node:fs";
import { defaultPair } from "../src/gen/schemes.ts";
import { tiles, css as wear } from "../src/theme.ts";

const pair = `${wear(defaultPair.light)}@media (prefers-color-scheme: dark){${wear(defaultPair.dark)}}`;
const strip = (words) =>
  `body::before{content:"${words.replace(/[\\"]/g, "\\$&")}";position:fixed;top:0;left:0;right:0;z-index:2147483647;pointer-events:none;padding:4px 8px;font:600 12px/16px system-ui,sans-serif;background:var(--fg);color:var(--bg)}`;

/// The look a harness wears: the plan's theme in place of the default pair, and its banner as one strip across the top edge, outside the screen's root.
export const worn = (theme, banner) => `${tiles}${theme ? readFileSync(theme.css, "utf8") : pair}html{color:var(--fg)}${banner ? strip(banner) : ""}`;
