const bare = (text) => text.replace(/[/][*][\s\S]*?[*][/]/g, (c) => c.replace(/[^\n]/g, " "));
const lineOf = (text, i) => text.slice(0, i).split("\n").length;

const BLUR_TOKENS = ["--glass-blur", "--blur-peek", "--overlay-blur", "--shell-blur"];
const MUTED = new Set(["--mute", "--muted", "--sub", "--gray", "--grey"]);
const COLORED = new Set(["--l", "--g", "--a", "--r", "--p", "--c", "--accent", "--tint", "--wash", "--ok", "--warn", "--bad"]);
const COLORED_PRE = ["--fk-", "--cat-", "--tone-", "--info", "--brand", "--primary"];
const START_BORDER = new Set(["border-left", "border-inline-start", "border-left-width", "border-inline-start-width", "border-left-color", "border-inline-start-color"]);
const END_BORDER = new Set(["border-right", "border-inline-end", "border-right-width", "border-inline-end-width"]);

const vars = (value) => Array.from(value.toLowerCase().matchAll(/var\(\s*(--[\w-]+)/g), (m) => m[1]);
const isCard = (sel) => /\.b-card\b|\[data-card|\bcard\b/i.test(sel);
const hasRadius = (decls) => decls.some(({ prop, value }) => prop.includes("border") && prop.includes("radius") && !/^(0|0px|none)$/i.test(value.trim()));
const visibleBorder = (v) => !/^(none|0|0px|transparent|unset|initial)$/i.test(v.trim()) && !/^0(?:px)?\s/i.test(v.trim());
const rawBlur = (v) => {
  const low = v.toLowerCase();
  if (BLUR_TOKENS.some((t) => low.includes(t))) return false;
  const m = low.match(/blur\(\s*([^)]*)\)/);
  return Boolean(m && !/^(0|0px|0rem|0em)?$/.test(m[1].trim()));
};
const coloredSurface = (v) => vars(v).some((t) => COLORED.has(t) || COLORED_PRE.some((p) => t.startsWith(p)));
const coloredSelector = (sel) => {
  if (/\.as-tint\b|data-variant=["']?tint\b/i.test(sel)) return true;
  return Array.from(sel.matchAll(/data-tone=["']?([\w-]+)/gi), (m) => m[1].toLowerCase()).some((t) => !["mute", "idle", "neutral"].includes(t));
};

function blocks(text) {
  const css = bare(text), open = [], done = [];
  let from = 0;
  for (const m of css.matchAll(/[{};]/g)) {
    const chunk = css.slice(from, m.index), colon = chunk.indexOf(":");
    if (m[0] === "{") {
      const sel = chunk.trim();
      const kf = Boolean(open.at(-1)?.kf) || sel.toLowerCase().startsWith("@keyframes");
      open.push({ sel, kf, decls: [] });
    } else if (colon > 0 && open.length > 0) {
      open.at(-1).decls.push({ line: lineOf(css, from + chunk.search(/\S/)), prop: chunk.slice(0, colon).trim().toLowerCase(), value: chunk.slice(colon + 1).trim() });
    }
    if (m[0] === "}" && open.length > 0) done.push(open.pop());
    from = m.index + 1;
  }
  return done;
}

export const rule = "css/anti-slop";
export const sheet = (text) => {
  const out = [];
  for (const { sel, kf, decls } of blocks(text)) {
    if (!sel || sel.startsWith("@") || kf) continue;
    const rounded = isCard(sel) || hasRadius(decls);
    const balanced = decls.some((d) => END_BORDER.has(d.prop));
    const colored = coloredSelector(sel) || decls.some((d) => (d.prop === "background" || d.prop === "background-color") && coloredSurface(d.value));
    for (const d of decls) {
      if (rounded && !balanced && START_BORDER.has(d.prop) && visibleBorder(d.value)) out.push({ line: d.line, detail: `side-tab: ${d.prop}: ${d.value}` });
      if ((d.prop === "backdrop-filter" || d.prop === "-webkit-backdrop-filter") && rawBlur(d.value)) out.push({ line: d.line, detail: `backdrop-filter: ${d.value}` });
      if (colored && d.prop === "color" && vars(d.value).some((t) => MUTED.has(t))) out.push({ line: d.line, detail: `gray-on-color: color: ${d.value}` });
    }
  }
  return out;
};
