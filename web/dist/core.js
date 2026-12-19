var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/gen/hooks.ts
var hooks = {
  screen: { variant: null, parts: ["title", "badge", "figure", "actions"] },
  modal: { variant: "variant", parts: ["title", "actions"] },
  sheet: { variant: "variant", parts: ["title", "actions"] },
  section: { variant: null, parts: [] },
  list: { variant: null, parts: [] },
  row: { variant: "style", parts: ["title", "subtitle", "badge", "value", "figure", "actions"] },
  card: { variant: "kind", parts: ["title", "subtitle", "badge", "actions"] },
  choice: { variant: null, parts: [] },
  form: { variant: null, parts: [] },
  config: { variant: null, parts: [] },
  secret: { variant: null, parts: [] },
  run: { variant: null, parts: [] },
  button: { variant: "style", parts: ["actions"] },
  chips: { variant: null, parts: [] },
  stat: { variant: null, parts: ["value", "figure"] },
  text: { variant: "style", parts: [] },
  images: { variant: "size", parts: [] },
  web: { variant: null, parts: [] },
  diff: { variant: null, parts: [] },
  editor: { variant: null, parts: [] },
  scene: { variant: null, parts: [] },
  diagram: { variant: null, parts: ["title"] },
  composer: { variant: "look", parts: [] },
  lines: { variant: null, parts: [] },
  prose: { variant: null, parts: [] },
  hero: { variant: "layout", parts: ["title", "subtitle", "actions"] },
  media: { variant: null, parts: [] },
  nav: { variant: null, parts: [] },
  sidebar: { variant: null, parts: [] },
  island: { variant: null, parts: [] },
  table: { variant: null, parts: ["title"] },
  steps: { variant: null, parts: ["title"] },
  chart: { variant: null, parts: ["title"] },
  toast: { variant: null, parts: ["title"] },
  pages: { variant: null, parts: ["title"] },
  timeline: { variant: null, parts: ["title"] },
  import: { variant: null, parts: ["title"] },
  message: { variant: "role", parts: ["actions"] },
  tool: { variant: "state", parts: [] },
  boxplot: { variant: null, parts: ["title"] },
  heat: { variant: null, parts: ["title"] },
  plot: { variant: null, parts: ["title"] },
  glance: { variant: null, parts: ["title", "subtitle", "value", "figure"] },
  gauge: { variant: null, parts: ["title", "value"] },
  terminal: { variant: null, parts: ["title"] },
  face: { variant: null, parts: [] },
  keyrow: { variant: null, parts: [] },
  tokens: { variant: null, parts: [] },
  alert: { variant: null, parts: ["title", "actions"] },
  filter: { variant: null, parts: [] },
  skeleton: { variant: null, parts: [] },
  pagination: { variant: null, parts: [] },
  tree: { variant: null, parts: ["title"] },
  command: { variant: null, parts: [] },
  carousel: { variant: null, parts: [] },
  toolbar: { variant: null, parts: [] },
  hover_card: { variant: null, parts: ["title", "subtitle", "badge", "figure", "actions"] }
};
var roles = { modal: "dialog", sheet: "dialog", section: "region", form: "form", config: "form", nav: "navigation", chart: "figure", plot: "figure", toast: "status", message: "article", sidebar: "navigation", heat: "figure", boxplot: "figure", glance: "status", terminal: "log", face: "img", keyrow: "toolbar", filter: "region", alert: "status", skeleton: "status", pagination: "navigation", carousel: "region", toolbar: "toolbar" };
var names = ["label", "title", "header", "question", "alt", "file", "command", "placeholder", "name"];
var hosts = { screen: "blocks", carousel: "blocks", modal: "blocks", sheet: "blocks", section: "blocks", card: "blocks", message: "blocks", tool: "blocks", list: "rows", scene: "lanes", row: "rounds", table: "rows", tokens: "rows", hover_card: "blocks", steps: "blocks" };
var walked = ["blocks", "rows", "buttons", "rounds", "lanes"];
var finishes = ["surface", "tint", "button", "mark", "gauge", "kind-label", "header-label", "group-label", "section-label", "title-label", "button-label", "chip-label", "back-label", "said-label", "picked-label", "screen-label"];

// src/gen/schemes.ts
var defaultPair = {
  "dark": {
    "label": "Default dark",
    "color-scheme": "dark",
    "tokens": {
      "--bg": "#161616",
      "--card": "#1f1f1f",
      "--edge": "#3a3a3a",
      "--line": "#2a2a2a",
      "--scrim": "#00000099",
      "--fg": "#ececec",
      "--mute": "#a3a3a3",
      "--l": "#d6d6d6",
      "--link": "#d6d6d6",
      "--g": "#769672",
      "--a": "#c5a370",
      "--r": "#bb776e",
      "--p": "#a295bb",
      "--c": "#6da1a5",
      "--fk-l": "#d6d6d6",
      "--fk-p": "#b8abce",
      "--fk-c": "#8ab9bc",
      "--fk-g": "#9bb996",
      "--fk-a": "#d1b184"
    }
  },
  "light": {
    "label": "Default light",
    "color-scheme": "light",
    "tokens": {
      "--bg": "#f6f6f6",
      "--card": "#ffffff",
      "--edge": "#d0d0d0",
      "--line": "#e4e4e4",
      "--scrim": "#0000004d",
      "--fg": "#1c1c1c",
      "--mute": "#5e5e5e",
      "--l": "#3d3d3d",
      "--link": "#3d3d3d",
      "--g": "#547850",
      "--a": "#927236",
      "--r": "#a75953",
      "--p": "#74678e",
      "--c": "#3c797d",
      "--fk-l": "#3d3d3d",
      "--fk-p": "#64597c",
      "--fk-c": "#31666a",
      "--fk-g": "#456642",
      "--fk-a": "#775d2c"
    }
  }
};
var defaultStyle = {
  "--build": "200ms",
  "--dot": "transparent",
  "--dot-gap": "16px",
  "--dot-size": "2px",
  "--ease": "cubic-bezier(0.2, 0, 0, 1)",
  "--enter": "160ms",
  "--radius": "12px",
  "--rise": "8px",
  "--seam": "2px",
  "--settle": "160ms",
  "--stagger": "40ms"
};
var rules = {
  type: { "default": ':root{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}', "mono": ":root{font-family:var(--font-code,ui-monospace,SFMono-Regular,Menlo,monospace)}", "serif": ":root{font-family:ui-serif,Georgia,Cambria,serif}", "inter": ':root{font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-feature-settings:"cv11";-webkit-font-smoothing:antialiased}:is(h1,h2,h3,.b-screen__title,.st b,.sdh .sdl){font-weight:600;letter-spacing:-.011em}.rt{font-weight:500}' },
  figures: { "tabular": "", "default": ".b-stat,.b-table,.b-lines,.b-chart{font-variant-numeric:normal}" },
  page: { "plain": "", "dots": ":root{--dot:var(--edge)}html{background:conic-gradient(from 90deg at calc(100% - var(--dot-size)) calc(100% - var(--dot-size)),var(--dot) 25%,transparent 0) 0 0/var(--dot-gap) var(--dot-gap),var(--bg)}" },
  current: { "bar": "", "fill": '.sd{--icon:16px}.sdp{border-right-color:transparent}:is(.sdh,.sdf,.sdgr+.sdgr){border-color:transparent}.sdgt{color:var(--mute);font-size:var(--fs-meta);font-weight:500}.sdk{color:var(--fg);font-weight:500}.sdk:hover{background:var(--line)}.sdi{color:var(--mute)}.sdk:is([aria-current=page],.in) .sdi{color:var(--fg)}img.sdi{width:var(--icon);height:var(--icon)}.sdk[aria-current=page],.sd[data-side=rail] .sdk.in,.sdtb .sdk:is(.in,[aria-expanded=true]){box-shadow:none;background:var(--edge);color:var(--fg);font-weight:500}.sdk .tag{border:0;padding:0;background:none;color:var(--mute);font-size:var(--fs-meta);font-weight:500}.sdk[aria-current=page] .tag,.sd[data-side=rail] .sdk.in .tag,.sdtb .sdk:is(.in,[aria-expanded=true]) .tag{color:var(--fg)}.sdk .tag.bad::before{content:"";display:inline-block;width:6px;height:6px;margin-right:5px;border-radius:50%;background:var(--r);vertical-align:1px}.chips{gap:var(--s2);padding:0}.chips button{padding:0 var(--s3);border:0;background:none;color:var(--mute);font-weight:500}:root{--tab-mark:none;--tab-fill:var(--edge)}.chips button.on{box-shadow:none;background:var(--edge);color:var(--fg)}button.st[aria-pressed=true]{box-shadow:none;background:var(--edge);border-color:var(--edge);color:var(--fg)}button.st[aria-pressed=true] :is(.m,small){color:var(--fg)}@media (min-width:600px){.sdk{min-height:28px;gap:var(--s2);padding:0 var(--s2);font-size:13px}.sdgr{padding:var(--s1) 0}.sdgr+.sdgr{margin-top:var(--s3)}.sdgt{padding:var(--s1) var(--s2);min-height:0;font-size:12px}.sd[data-side=rail] .sdk .tag{position:static}}' },
  frames: { "line": "", "fill": ':is(.as-surface,.sp,.pg,.im,.tm,.dcs,.mkbar,.rdb,.st){border-color:transparent;box-shadow:none}.sdtb{border-color:transparent}.st{background:var(--card)}.stats{gap:var(--s1);margin-inline:var(--s3)}.list{gap:0}.list>:is(.row,.rw){background:linear-gradient(var(--line),var(--line)) 50% 100%/calc(100% - 2 * var(--s3)) 1px no-repeat;border:0;box-shadow:none}.list>:is(.row,.rw):last-child{background:none}.list>.row.tap:hover{background:var(--card)}.list>.row[aria-current=page]{background:var(--edge)}.sh{color:var(--mute);font-size:var(--fs-meta);font-weight:500}.sec>.sh{margin:var(--s4) 0 var(--s1);padding:0 var(--s3)}.sec>.sh:has(>.sf){margin:0 0 var(--s2);padding:0}.sec>.sh:has(>.sf[aria-expanded=false]){margin:0}.sf{padding:var(--s2) var(--s3);background:var(--card);border:0;border-radius:var(--radius);color:var(--fg);font-size:var(--fs);font-weight:500}.sf>.as-header-label{font-size:var(--fs);font-weight:500}.sec:has(>.sh>.sf[aria-expanded=false])+.sec:has(>.sh>.sf),.sec:has(>.sh>.sf[aria-expanded=false])+form[hidden]+.sec:has(>.sh>.sf){margin-top:var(--s2)}@media (hover:hover){.sf:hover{background:color-mix(in oklab,var(--fg) var(--hover),var(--card))}}.list>.row{gap:10px;padding:0 var(--s3)}.rm{flex:0 1 auto;flex-wrap:nowrap;gap:0 10px}.rt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rs{flex-basis:auto;flex-shrink:0}:is(.rs,.rs.bad,.rs.warn,.rv){color:var(--mute);font-size:var(--fs-meta)}.list>.row[aria-current=page] :is(.rk,.rs,.rs.bad,.rs.warn,.rv){color:var(--fg)}.rv{margin-right:auto;font-variant-numeric:tabular-nums}.rv::before{content:"\xB7";margin-right:10px}.rsg{width:16px;height:16px}.rsg .gl{display:block;box-sizing:border-box;width:13px;height:13px;padding:2px;border:1.5px solid var(--mute);border-radius:50%;font-size:0;background-clip:content-box}.rsg.working .gl{border-color:var(--g);background:conic-gradient(var(--g) 0 50%,transparent 0) content-box}.rsg.needs .gl{border-color:var(--a);background:var(--a) content-box;padding:3px}.rsg.fail .gl{border-color:var(--r);padding:1px;background:linear-gradient(45deg,transparent 42%,var(--r) 42% 58%,transparent 58%) content-box,linear-gradient(-45deg,transparent 42%,var(--r) 42% 58%,transparent 58%) content-box}.rsg.done .gl{background:conic-gradient(var(--mute) 0 75%,transparent 0) content-box}.rsg.merged .gl{border-color:var(--l)}.rsg.idle .gl{border-style:dashed}.st .m{color:var(--mute)}:is(.st.warn,.st.bad):not(.has-fig) .m::before{content:"";display:inline-block;width:7px;height:7px;margin-right:6px;border-radius:50%;background:var(--a);vertical-align:1px}.st.bad:not(.has-fig) .m::before{background:var(--r)}@media (max-width:599px){.list>.row{padding:var(--s2) var(--s3)}.rm{flex:1 1 auto;flex-wrap:wrap;gap:2px var(--s2)}.rs{flex-basis:100%}.rv{margin:0}.rv::before{content:none}.rsg{align-self:flex-start;margin-top:4px}}' },
  corners: { "nested": "", "one": ":root{--r-row:var(--radius);--r-pill:var(--radius)}" },
  sizes: { "readable": "", "fit": ":root{--fs:13px;--fs-meta:11px;--hit:44px;--ctl:28px;--st-basis:0;--pitch-sm:32px;--bh-sm:28px}@media (max-width:599px){:root{--ctl:44px}.scr>.tabh:not(.float){margin:var(--s3) 0 var(--s2);padding:0 var(--s2)}.scr>.tabh:not(.float)>.b-screen__title{font-weight:400;letter-spacing:normal}}.st{flex:1 1 0;min-width:max-content;flex-direction:column;flex-wrap:nowrap;align-items:stretch;gap:0;padding:var(--s2)}.st b{font-size:var(--fs);line-height:normal}.st :is(.m,.spark){flex-basis:auto}.spark{height:var(--s3);margin-top:0}" },
  surface: { "glass": ":root{--glass-tint:color-mix(in oklab,var(--card) 92%,transparent);--glass-blur:none;--glass-rim:light-dark(color-mix(in oklab,var(--fg) 10%,transparent),color-mix(in oklab,var(--fg) 16%,transparent));--glass-shine:light-dark(color-mix(in oklab,var(--paper) 75%,transparent),color-mix(in oklab,var(--paper) 20%,transparent));--glass-lift:0 12px 32px light-dark(rgb(0 0 0/.1),rgb(0 0 0/.42))}@supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){:root{--glass-tint:color-mix(in oklab,var(--card) 78%,transparent);--glass-blur:blur(20px) saturate(160%)}.tabh:not(.float){background:color-mix(in oklab,var(--bg) 78%,transparent);-webkit-backdrop-filter:var(--glass-blur);backdrop-filter:var(--glass-blur)}}@media (prefers-reduced-transparency:reduce){:root{--glass-tint:var(--card);--glass-blur:none;--glass-rim:var(--edge);--glass-shine:transparent;--glass-lift:0 4px 12px light-dark(rgb(0 0 0/.08),rgb(0 0 0/.28))}.tabh:not(.float){background:var(--bg)}}:is(.cmp .cpr,.sdtb,.fd.sr.solo .sb,.sfind>.sb,.tabh>:is(button,a.btn):not(.primary),.sha>.b-screen__actions,.tabh.float>.b-screen__title,.mdh .mdx,.mdp>button,.mnu,dialog.md,.tst,.scr-rnd,.scr-pill,.scr-call,.scr-jump){background:var(--glass-tint);border:1px solid var(--glass-rim);box-shadow:inset 0 1px 0 var(--glass-shine),var(--glass-lift);-webkit-backdrop-filter:var(--glass-blur);backdrop-filter:var(--glass-blur)}:is(.cmp .cpr,.sdtb,.fd.sr.solo .sb,.sfind>.sb,.tabh>:is(button,a.btn):not(.primary),.sha>.b-screen__actions,.tabh.float>.b-screen__title,.mdh .mdx,.mdp>button,.cmp .cpr>button,.mdf>button,.sdtb .sdk,.scr-jump){border-radius:var(--r-pill,999px)}.tabh>:is(button,a.btn):not(.primary){min-width:var(--hit);min-height:var(--hit);color:var(--fg);font-size:var(--fs-input)}.tabh:not(.float)>:is(button,a.btn):not(.primary,.sfo){padding:0 var(--s3)}.mdh .mdx{min-width:var(--hit);min-height:var(--hit);padding:0}.tabh:not(.float){padding-bottom:var(--s1);border-bottom:1px solid var(--line)}.tabh:not(.float)>.b-screen__title,.scr>.tabh:not(.float)>.b-screen__title{display:inline-flex;align-items:center;min-height:var(--hit);padding:0;font-size:calc(var(--fs) * 1.25);font-weight:600;letter-spacing:-.02em;line-height:1.15}.tabh>[role=img]~.tw.b-screen__title.as-screen-label{display:block;padding:0;border:0;background:none;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;line-height:var(--hit)}.fd.sr.solo .fl{display:block}.form:has(>.fd.sr.solo){position:sticky;top:calc(var(--hit) + var(--s4) + var(--s1));z-index:1;background:transparent;border:0;box-shadow:none}:is(.cmp .cpr>button:not(.primary),.mdf>.mdc,.sdtb .sdk[aria-current=page],.sdtb .sdk:is(.in,[aria-expanded=true])){background:light-dark(color-mix(in oklab,var(--fg) 6%,transparent),color-mix(in oklab,var(--fg) 12%,transparent));border:1px solid var(--glass-rim);box-shadow:inset 0 1px 0 var(--glass-shine);color:var(--fg)}.mdf>button{min-height:var(--hit);padding:0 var(--s4)}.mdf>.mdo:not(.bad){color:var(--bg);background:var(--l);font-weight:600}", "dashed": ".as-surface{border-style:dashed}", "solid": ".as-surface{border-width:2px}" },
  fills: { "tint": "", "outline": ".as-tint{background:none;color:var(--l);box-shadow:inset 0 0 0 1px var(--l)}.itile:not(.bare){background:transparent;border-color:var(--it-ink)}", "solid": ".itile:not(.bare){background:var(--it-ink);border-color:transparent;color:var(--bg)}" },
  buttons: { "filled": "", "plain": "button.primary,a.btn.primary{background:none;color:var(--l);padding:0 1ch;font-weight:inherit}", "pill": "button,a.btn{border-radius:999px}:root{--r-btn:var(--r-pill,999px)}" },
  marks: { "symbols": "", "text": ".as-mark{width:auto;font-size:0}.as-mark::after{content:attr(data-mark);font-size:var(--fs-meta)}" },
  sections: { "title": "", "quiet": ".as-header-label{font-size:var(--fs-meta);font-weight:400}.as-section-label{font-size:var(--fs-meta);font-weight:400}" }
};
var curves = { "standard": "cubic-bezier(0.2, 0, 0, 1)", "calm": "cubic-bezier(0.4, 0, 0.2, 1)", "bouncy": "cubic-bezier(0.34, 1.3, 0.64, 1)", "spring": "linear(0, 0.042, 0.141, 0.267, 0.399, 0.526, 0.639, 0.735, 0.813, 0.875, 0.922, 0.957, 0.981, 0.997, 1.007, 1.012, 1.015, 1.015, 1.014, 1.012, 1)" };
var cases = { "as-is": "none", "lower": "lowercase", "upper": "uppercase" };
var drawn = { "header": ".as-header-label", "section": ".as-section-label", "title": ".as-title-label", "button": ".as-button-label", "chip": ".as-chip-label", "picked": ".as-picked-label", "screen": ".as-screen-label" };
var proseBounds = { size: [0.75, 2], leading: [1.15, 2.2], flow: [0.25, 2] };
var proseDefaults = { "body": { "size": 1, "leading": 1.55, "flow": 0.75 }, "compact": { "size": 0.95, "leading": 1.4, "flow": 0.5 }, "doc": { "size": 1.125, "leading": 1.65, "flow": 1 } };
var termColours = ["--bg", "--r", "--g", "--a", "--link", "--p", "--c", "--fg", "--mute", "--r", "--g", "--a", "--link", "--p", "--c", "--fg", "#000000", "#00005f", "#000087", "#0000af", "#0000d7", "#0000ff", "#005f00", "#005f5f", "#005f87", "#005faf", "#005fd7", "#005fff", "#008700", "#00875f", "#008787", "#0087af", "#0087d7", "#0087ff", "#00af00", "#00af5f", "#00af87", "#00afaf", "#00afd7", "#00afff", "#00d700", "#00d75f", "#00d787", "#00d7af", "#00d7d7", "#00d7ff", "#00ff00", "#00ff5f", "#00ff87", "#00ffaf", "#00ffd7", "#00ffff", "#5f0000", "#5f005f", "#5f0087", "#5f00af", "#5f00d7", "#5f00ff", "#5f5f00", "#5f5f5f", "#5f5f87", "#5f5faf", "#5f5fd7", "#5f5fff", "#5f8700", "#5f875f", "#5f8787", "#5f87af", "#5f87d7", "#5f87ff", "#5faf00", "#5faf5f", "#5faf87", "#5fafaf", "#5fafd7", "#5fafff", "#5fd700", "#5fd75f", "#5fd787", "#5fd7af", "#5fd7d7", "#5fd7ff", "#5fff00", "#5fff5f", "#5fff87", "#5fffaf", "#5fffd7", "#5fffff", "#870000", "#87005f", "#870087", "#8700af", "#8700d7", "#8700ff", "#875f00", "#875f5f", "#875f87", "#875faf", "#875fd7", "#875fff", "#878700", "#87875f", "#878787", "#8787af", "#8787d7", "#8787ff", "#87af00", "#87af5f", "#87af87", "#87afaf", "#87afd7", "#87afff", "#87d700", "#87d75f", "#87d787", "#87d7af", "#87d7d7", "#87d7ff", "#87ff00", "#87ff5f", "#87ff87", "#87ffaf", "#87ffd7", "#87ffff", "#af0000", "#af005f", "#af0087", "#af00af", "#af00d7", "#af00ff", "#af5f00", "#af5f5f", "#af5f87", "#af5faf", "#af5fd7", "#af5fff", "#af8700", "#af875f", "#af8787", "#af87af", "#af87d7", "#af87ff", "#afaf00", "#afaf5f", "#afaf87", "#afafaf", "#afafd7", "#afafff", "#afd700", "#afd75f", "#afd787", "#afd7af", "#afd7d7", "#afd7ff", "#afff00", "#afff5f", "#afff87", "#afffaf", "#afffd7", "#afffff", "#d70000", "#d7005f", "#d70087", "#d700af", "#d700d7", "#d700ff", "#d75f00", "#d75f5f", "#d75f87", "#d75faf", "#d75fd7", "#d75fff", "#d78700", "#d7875f", "#d78787", "#d787af", "#d787d7", "#d787ff", "#d7af00", "#d7af5f", "#d7af87", "#d7afaf", "#d7afd7", "#d7afff", "#d7d700", "#d7d75f", "#d7d787", "#d7d7af", "#d7d7d7", "#d7d7ff", "#d7ff00", "#d7ff5f", "#d7ff87", "#d7ffaf", "#d7ffd7", "#d7ffff", "#ff0000", "#ff005f", "#ff0087", "#ff00af", "#ff00d7", "#ff00ff", "#ff5f00", "#ff5f5f", "#ff5f87", "#ff5faf", "#ff5fd7", "#ff5fff", "#ff8700", "#ff875f", "#ff8787", "#ff87af", "#ff87d7", "#ff87ff", "#ffaf00", "#ffaf5f", "#ffaf87", "#ffafaf", "#ffafd7", "#ffafff", "#ffd700", "#ffd75f", "#ffd787", "#ffd7af", "#ffd7d7", "#ffd7ff", "#ffff00", "#ffff5f", "#ffff87", "#ffffaf", "#ffffd7", "#ffffff", "#080808", "#121212", "#1c1c1c", "#262626", "#303030", "#3a3a3a", "#444444", "#4e4e4e", "#585858", "#626262", "#6c6c6c", "#767676", "#808080", "#8a8a8a", "#949494", "#9e9e9e", "#a8a8a8", "#b2b2b2", "#bcbcbc", "#c6c6c6", "#d0d0d0", "#dadada", "#e4e4e4", "#eeeeee"];
var seriesNames = ["blue", "teal", "green", "olive", "amber", "orange", "red", "rose", "purple", "indigo", "brown", "slate"];
var seriesLight = ["#1d64bd", "#0f7c78", "#2a7f3e", "#6b7514", "#966706", "#be4e10", "#b82830", "#b3327c", "#843aa8", "#3b40ba", "#7b4d32", "#5a636a"];
var seriesDark = ["#5ca4f8", "#36c2be", "#52c870", "#a8bd38", "#e6b632", "#f57e36", "#f05b62", "#ee6cb8", "#be7ee8", "#787ef2", "#a87c64", "#98a2ab"];
var icons = { "arrow-down": [{ "line": [[8, 2.25], [8, 13.5]] }, { "line": [[3.75, 9.25], [8, 13.5], [12.25, 9.25]] }], "chat": [{ "rect": { "x": 2.25, "y": 2.75, "w": 11.5, "h": 8.5, "r": 3 } }, { "line": [[5, 11.25], [3.5, 13.75], [8, 11.25]] }], "chevron-down": [{ "line": [[2.75, 5.75], [8, 11], [13.25, 5.75]] }], "chevron-left": [{ "line": [[10.25, 2.75], [5, 8], [10.25, 13.25]] }], "folder": [{ "shape": [[2.25, 3.25], [6.25, 3.25], [7.75, 4.75], [13.75, 4.75], [13.75, 12.75], [2.25, 12.75]] }], "gate": [{ "shape": [[8, 1.75], [13.25, 3.75], [13.25, 8], [11.75, 11.25], [8, 14.25], [4.25, 11.25], [2.75, 8], [2.75, 3.75]] }, { "line": [[5.5, 8], [7.25, 9.75], [10.5, 6.5]] }], "gauge": [{ "line": [[2.25, 11.5], [2.69, 9.3], [3.93, 7.43], [5.8, 6.19], [8, 5.75], [10.2, 6.19], [12.07, 7.43], [13.31, 9.3], [13.75, 11.5]] }, { "line": [[8, 11.5], [10.5, 8.5]] }], "gear": [{ "circle": { "x": 8, "y": 8, "r": 2 } }, { "circle": { "x": 8, "y": 8, "r": 4.5 } }, { "line": [[8, 1.75], [8, 3.25]] }, { "line": [[8, 12.75], [8, 14.25]] }, { "line": [[1.75, 8], [3.25, 8]] }, { "line": [[12.75, 8], [14.25, 8]] }, { "line": [[3.6, 3.6], [4.65, 4.65]] }, { "line": [[11.35, 11.35], [12.4, 12.4]] }, { "line": [[3.6, 12.4], [4.65, 11.35]] }, { "line": [[11.35, 4.65], [12.4, 3.6]] }], "globe": [{ "circle": { "x": 8, "y": 8, "r": 5.75 } }, { "line": [[2.25, 8], [13.75, 8]] }, { "shape": [[8, 2.25], [10.25, 5], [10.75, 8], [10.25, 11], [8, 13.75], [5.75, 11], [5.25, 8], [5.75, 5]] }], "grid": [{ "rect": { "x": 2.25, "y": 2.25, "w": 4.75, "h": 4.75, "r": 1.25 } }, { "rect": { "x": 9, "y": 2.25, "w": 4.75, "h": 4.75, "r": 1.25 } }, { "rect": { "x": 2.25, "y": 9, "w": 4.75, "h": 4.75, "r": 1.25 } }, { "rect": { "x": 9, "y": 9, "w": 4.75, "h": 4.75, "r": 1.25 } }], "home": [{ "shape": [[2.25, 7], [8, 2.25], [13.75, 7], [13.75, 13.75], [2.25, 13.75]] }, { "line": [[6.25, 13.75], [6.25, 10], [9.75, 10], [9.75, 13.75]] }], "inbox": [{ "line": [[2.25, 9.5], [5.25, 9.5], [6.25, 11.25], [9.75, 11.25], [10.75, 9.5], [13.75, 9.5]] }, { "shape": [[3.5, 3.25], [12.5, 3.25], [13.75, 9.5], [13.75, 13.75], [2.25, 13.75], [2.25, 9.5]] }], "list": [{ "line": [[2.25, 4], [2.75, 4]] }, { "line": [[2.25, 8], [2.75, 8]] }, { "line": [[2.25, 12], [2.75, 12]] }, { "line": [[5.75, 4], [13.75, 4]] }, { "line": [[5.75, 8], [13.75, 8]] }, { "line": [[5.75, 12], [13.75, 12]] }], "mail": [{ "rect": { "x": 2.25, "y": 3.75, "w": 11.5, "h": 8.5, "r": 1.25 } }, { "line": [[2.75, 4.5], [8, 8.75], [13.25, 4.5]] }], "mic": [{ "rect": { "x": 5.75, "y": 1.75, "w": 4.5, "h": 7.75, "r": 2.25 } }, { "line": [[3.5, 7.5], [3.75, 9.25], [5, 10.75], [8, 11.75], [11, 10.75], [12.25, 9.25], [12.5, 7.5]] }, { "line": [[8, 11.75], [8, 14.25]] }, { "line": [[5.75, 14.25], [10.25, 14.25]] }], "phone": [{ "shape": [[3.25, 2.25], [5.75, 2.25], [6.75, 5.25], [5.25, 6.75], [9.25, 10.75], [10.75, 9.25], [13.75, 10.25], [13.75, 12.75], [12.75, 13.75], [10.5, 13.75], [6.5, 12], [4, 9.5], [2.25, 5.5], [2.25, 3.25]] }], "plus": [{ "rect": { "x": 2.25, "y": 2.25, "w": 11.5, "h": 11.5, "r": 3 } }, { "line": [[5.5, 8], [10.5, 8]] }, { "line": [[8, 5.5], [8, 10.5]] }], "pulse": [{ "line": [[2.25, 8.5], [5, 8.5], [6.5, 3.75], [9.5, 12.25], [11, 8.5], [13.75, 8.5]] }], "search": [{ "circle": { "x": 7, "y": 7, "r": 4.25 } }, { "line": [[10.25, 10.25], [13.75, 13.75]] }], "send": [{ "line": [[8, 13.75], [8, 2.5]] }, { "line": [[3.75, 6.75], [8, 2.5], [12.25, 6.75]] }], "user": [{ "circle": { "x": 8, "y": 5.5, "r": 2.75 } }, { "line": [[2.75, 13.75], [3.5, 11.25], [5.5, 9.75], [10.5, 9.75], [12.5, 11.25], [13.25, 13.75]] }] };

// src/core/gesture.ts
var WORDS = ["reorder", "move", "stretch", "edit", "draw", "remove"];

// src/core/kind/steps/play.ts
var isStory = (o) => o["type"] === "steps" && o["style"] === "play" && Array.isArray(o["stories"]);
var storyNamed = (b) => new Set(b.stories.flatMap((s) => s.steps.flatMap((x) => [...x.show ?? [], ...x.hide ?? []])));
function storyAt(b, held2) {
  if (typeof held2 === "string") {
    const cut = held2.lastIndexOf("/");
    const i = b.stories.findIndex((s) => s.id === held2.slice(0, cut));
    const n = Number(held2.slice(cut + 1));
    const len = b.stories[i]?.steps.length ?? 0;
    if (cut >= 0 && i >= 0 && /^\+?\d+$/.test(held2.slice(cut + 1)) && n >= 1 && n <= len) return [i, n];
  }
  return [0, b.stories[0]?.steps.length ?? 0];
}
var storyHeld = (b, [i, n]) => `${b.stories[i]?.id ?? ""}/${n}`;
function storyHidden(b, [i, n]) {
  const out = storyNamed(b);
  for (const s of (b.stories[i]?.steps ?? []).slice(0, n)) {
    for (const id of s.show ?? []) out.delete(id);
    for (const id of s.hide ?? []) out.add(id);
  }
  return out;
}
function storyMoods(b, [i, n]) {
  const steps2 = b.stories[i]?.steps ?? [];
  const out = new Map(steps2.flatMap((s) => (s.set ?? []).map((x) => [x.target, null])));
  for (const s of steps2.slice(0, n)) for (const x of s.set ?? []) out.set(x.target, x.mood);
  return out;
}
function storyLit(b, n) {
  let lit2;
  (b.captions ?? []).forEach((c, k) => {
    if (c.step <= n && (lit2 === void 0 || c.step >= (b.captions?.[lit2]?.step ?? 0))) lit2 = k;
  });
  return lit2;
}
function storyLine(b, [i, n]) {
  const s = b.stories[i];
  return s ? `${s.label}, step ${n} of ${s.steps.length}: ${s.steps[n - 1]?.label ?? ""}` : "";
}
function storyNext(b, [i, n]) {
  if (n < (b.stories[i]?.steps.length ?? 0)) return [i, n + 1];
  if (i + 1 < b.stories.length) return [i + 1, 1];
  return b.repeat === true ? [0, 1] : null;
}
function storySeed(b, s) {
  if (isStory(b) && typeof b.id === "string" && b.id !== "") s[b.id] = storyHeld(b, storyAt(b, null));
}
function storyHides(b, s, id, hidden) {
  if (!isStory(b) || id === void 0) return;
  for (const x of storyHidden(b, storyAt(b, s[id]))) hidden.add(x);
}
function storyUnfit(s) {
  if (s["style"] !== "play") return void 0;
  if (s["steps"] != null || s["bars"] != null || s["items"] != null) return "a play steps block with steps, bars or items";
  if (typeof s["title"] !== "string" || s["title"].trim() === "") return "a play steps block with no `title`";
  if (!isStory(s) || s.stories.length === 0) return "no story in `stories`";
  const twice = s.stories.find((x, i) => s.stories.findIndex((y) => y.id === x.id) !== i);
  if (twice) return `two stories share the id ${twice.id}`;
  const bare = s.stories.find((x) => x.steps.length === 0);
  if (bare) return `story ${bare.id}: no step`;
  const shortest = Math.min(...s.stories.map((x) => x.steps.length));
  const off2 = (s.captions ?? []).find((c) => c.step < 1 || c.step > shortest);
  return off2 && `caption ${JSON.stringify(off2.title)}: step ${off2.step} is not from 1 to ${shortest}, the shortest story's length`;
}
var items = (v) => Array.isArray(v) ? v : [];
var field = (v, k) => typeof v === "object" && v !== null && !Array.isArray(v) ? Object.entries(v).find(([f]) => f === k)?.[1] : void 0;
var StoryRefs = class {
  constructor() {
    this.named = [];
    this.moods = [];
    this.messages = /* @__PURE__ */ new Set();
  }
  walk(kind, o, id, keys) {
    if (kind === "message") {
      if (id !== void 0) this.messages.add(id);
      return;
    }
    if (o["style"] !== "play") return;
    if (id !== void 0) keys.push(id);
    for (const step2 of items(o["stories"]).flatMap((s) => items(field(s, "steps")))) {
      for (const k of ["show", "hide"]) for (const x of items(field(step2, k))) if (typeof x === "string") this.named.push([k, x]);
      for (const x of items(field(step2, "set"))) {
        const t = field(x, "target");
        if (typeof t !== "string") continue;
        this.named.push(["set", t]);
        this.moods.push(t);
      }
    }
  }
  faults(ids2) {
    const aims = this.named.filter(([, id]) => !ids2.has(id)).map(([field2, id]) => ({ fault: "aim", field: field2, id }));
    const moodless = this.moods.filter((t) => ids2.has(t) && !this.messages.has(t));
    return [...aims, ...moodless.map((t) => ({ fault: "shape", kind: "steps", why: `set gives ${t} a mood, but it is no message` }))];
  }
};

// src/core/eval.ts
var own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
var rec = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var UNKNOWN = { "?": null };
var PAIRS = { eq: 2, lt: 2, has: 2, add: 2, sub: 2, mul: 2, div: 2, pick: 3 };
var PATTERNS = ["filled", "email", "url", "number"];
function read(v) {
  if (Array.isArray(v)) return void 0;
  if (!rec(v)) return v;
  const keys = Object.keys(v);
  const k = keys[0] ?? "";
  const a = v[k];
  const one = (x) => x === void 0 ? UNKNOWN : { [k]: x };
  const list3 = (n) => {
    if (!Array.isArray(a) || n !== void 0 && a.length !== n) return UNKNOWN;
    const xs = a.map(read);
    return xs.includes(void 0) ? UNKNOWN : { [k]: xs };
  };
  if (keys.length !== 1) return UNKNOWN;
  if (k === "get") return typeof a === "string" ? v : UNKNOWN;
  if (k === "not" || k === "len") return one(read(a));
  if (k === "all" || k === "any" || k === "cat") return list3();
  if (own(PAIRS, k)) return list3(PAIRS[k]);
  if (k === "is" && rec(a) && typeof a["pattern"] === "string" && "value" in a) {
    const x = read(a["value"]);
    return x === void 0 ? UNKNOWN : { is: { value: x, pattern: a["pattern"] } };
  }
  return UNKNOWN;
}
function sound(e) {
  if (!rec(e)) return true;
  const [k = "", a] = Object.entries(e)[0] ?? [];
  if (k === "?") return false;
  if (k === "is") return rec(a) && PATTERNS.includes(String(a["pattern"])) && sound(a["value"]);
  return Array.isArray(a) ? a.every(sound) : k === "get" || sound(a);
}
var flag = (l) => l === null ? false : typeof l === "boolean" ? l : void 0;
var or = (b) => b ?? null;
var num = (f) => Number.isFinite(f) ? f : null;
var text = (l) => l === null ? "" : String(l);
var blank = /\p{White_Space}/u;
var trim = (s) => s.replace(/^\p{White_Space}+|\p{White_Space}+$/gu, "");
var points = (s) => Array.from(s, (c) => c.codePointAt(0) ?? 0);
function before(a, b) {
  const [x, y] = [points(a), points(b)];
  const i = x.findIndex((c, j) => c !== y[j]);
  return i < 0 ? x.length < y.length : i < y.length && (x[i] ?? 0) < (y[i] ?? 0);
}
function email(s) {
  const at2 = s.indexOf("@");
  if (at2 < 0) return false;
  const [user, host] = [s.slice(0, at2), s.slice(at2 + 1)];
  const dot = host.indexOf(".");
  return user !== "" && dot > 0 && dot + 1 < host.length && !host.endsWith(".") && !host.includes("@") && !blank.test(s);
}
function url(s) {
  const rest = s.startsWith("https://") ? s.slice(8) : s.startsWith("http://") ? s.slice(7) : void 0;
  return rest !== void 0 && rest !== "" && !rest.startsWith("/") && !blank.test(s);
}
function is(l, p) {
  if (p === "filled") return typeof l === "string" ? trim(l) !== "" : l !== null;
  if (p === "number" && typeof l === "number") return true;
  if (typeof l !== "string") return null;
  const t = trim(l);
  if (p === "number") return /^[+-]?([0-9]+\.?[0-9]*|\.[0-9]+)([eE][+-]?[0-9]+)?$/.test(t) && Number.isFinite(Number(t));
  return p === "email" ? email(l) : p === "url" ? url(l) : null;
}
function ev(e, s) {
  if (!rec(e)) return e === null || typeof e === "boolean" || typeof e === "number" || typeof e === "string" ? e : null;
  const [k = "", a] = Object.entries(e)[0] ?? [];
  const xs = (Array.isArray(a) ? a : [a]).map((x2) => k === "is" ? null : ev(x2, s));
  const [x = null, y = null] = xs;
  const n = typeof x === "number" && typeof y === "number" ? { x, y } : void 0;
  const flags = xs.map(flag);
  switch (k) {
    case "get":
      return typeof a === "string" && own(s, a) ? s[a] ?? null : null;
    case "not":
      return or(flag(x) === void 0 ? void 0 : !flag(x));
    case "all":
      return or(flags.includes(void 0) ? void 0 : flags.every(Boolean));
    case "any":
      return or(flags.includes(void 0) ? void 0 : flags.some(Boolean));
    case "eq":
      return x === y;
    case "lt":
      return n ? n.x < n.y : typeof x === "string" && typeof y === "string" ? before(x, y) : null;
    case "len":
      return typeof x === "string" ? points(x).length : null;
    case "has":
      return typeof x === "string" && typeof y === "string" ? x.includes(y) : null;
    case "is":
      return rec(a) ? is(ev(a["value"], s), a["pattern"]) : null;
    case "add":
      return n ? num(n.x + n.y) : null;
    case "sub":
      return n ? num(n.x - n.y) : null;
    case "mul":
      return n ? num(n.x * n.y) : null;
    case "div":
      return n ? num(n.x / n.y) : null;
    case "cat":
      return xs.map(text).join("");
    case "pick":
      return flags[0] === void 0 ? null : xs[flags[0] ? 1 : 2] ?? null;
  }
  return null;
}
function evaluate(e, s) {
  const x = read(e);
  return x === void 0 ? null : ev(x, s);
}
function holds(e, s) {
  const x = e == null ? void 0 : read(e);
  return x === void 0 || !sound(x) ? void 0 : ev(x, s) === true;
}
var list = (v) => Array.isArray(v) ? v.filter(rec) : [];
var trackDetails = (ts) => ts.flatMap((r) => [...list(r["detail"]), ...trackDetails(list(r["children"]))]);
var trackActs = (ts) => ts.flatMap((r) => [...list(r["actions"]), ...WORDS.map((w) => r[w]).filter(rec), ...trackActs(list(r["children"]))]);
var openParentId = (ts) => {
  for (const r of ts) {
    if (list(r["children"]).length > 0 && rec(r["fold"]) && r["fold"]["open"] === true && typeof r["id"] === "string") return r["id"];
  }
  return null;
};
var kids = (b) => [...list(b["blocks"]), ...list(b["rows"]), ...list(b["cells"]), ...b["type"] === "row" ? [] : list(b["buttons"]), ...[...list(b["rounds"]), ...list(b["items"])].flatMap((r) => list(r["blocks"])), ...b["type"] === "row" ? list(b["detail"]) : [], ...trackDetails(list(b["tracks"]))];
var named = (b) => [...list(b["fields"]), ...list(b["groups"]).flatMap((g) => list(g["fields"]))].filter((f) => typeof f["name"] === "string");
var actionOf = (a) => {
  const k = a["action"] ?? (rec(a["tap"]) ? a["tap"]["action"] : void 0);
  return typeof k === "string" ? k : void 0;
};
var acts = (b) => {
  const foot = rec(b["footer"]) ? [...list(b["footer"]["actions"]), ...rec(b["footer"]["primary"]) ? [b["footer"]["primary"]] : []] : [];
  const all = [...list(b["actions"]), ...list(b["swipe"]), ...list(b["menu"]), ...b["type"] === "row" ? list(b["buttons"]) : [], ...list(b["footer"]).flatMap((f) => list(f["menu"])), ...foot, ...trackActs(list(b["tracks"])), ...[b["button"], ...WORDS.map((w) => b[w])].filter(rec)];
  return [...all, ...all.flatMap((a) => list(a["menu"]))];
};
var plain = (v) => v === null || typeof v === "boolean" || typeof v === "number" || typeof v === "string" ? v : null;
var lit = (_field, held2) => Array.isArray(held2) ? held2.length || null : plain(held2);
function start(screen2) {
  const s = {};
  const seed = (b) => {
    const held2 = (f) => f["type"] === "tick" ? f["on"] === true ? f["value"] ?? "" : false : f["value"] ?? f["values"] ?? f["files"] ?? (rec(f["file"]) ? [f["file"]] : f["type"] === "slider" ? f["min"] : null);
    for (const f of named(b)) s[String(f["name"])] = lit(f, held2(f));
    if ((b["type"] === "chips" || b["type"] === "choice") && typeof b["name"] === "string") s[b["name"]] = plain(Array.isArray(b["selected"]) ? b["selected"][0] : b["selected"] ?? null);
    seedKind(b, s);
    kids(b).forEach(seed);
  };
  if (rec(screen2)) {
    for (const [k, v] of Object.entries(rec(screen2["state"]) ? screen2["state"] : {})) s[k] = plain(v);
    seed(screen2);
  }
  return s;
}
function seedKind(b, s) {
  if (b["type"] === "filter") seedFilter(b, s);
  if (b["type"] === "pagination" && typeof b["name"] === "string" && b["name"] !== "") s[b["name"]] = plain(b["page"] ?? null);
  if (b["type"] === "stat" && rec(b["pick"]) && typeof b["pick"]["name"] === "string" && b["pick"]["name"] !== "") s[b["pick"]["name"]] = plain(b["pick"]["default"] ?? null);
  if (b["type"] === "timeline" && b["fold"] === "one" && typeof b["id"] === "string" && b["id"] !== "") s[b["id"]] = openParentId(list(b["tracks"]));
  storySeed(b, s);
}
function seedFilter(b, s) {
  const name = typeof b["name"] === "string" ? b["name"] : "";
  if (!name) return;
  const active = list(b["active"]);
  const query = typeof b["query"] === "string" ? b["query"] : "";
  s[name] = active.length > 0 ? active.length : null;
  s[`${name}.query`] = query ? query : null;
  for (const f of list(b["fields"])) {
    const id = typeof f["id"] === "string" ? f["id"] : "";
    if (!id) continue;
    const kind = typeof f["kind"] === "string" ? f["kind"] : "";
    const clause = active.find((c) => c["field"] === id);
    const vals = clause && Array.isArray(clause["values"]) ? clause["values"].filter((v) => typeof v === "string") : [];
    s[`${name}.${id}.op`] = clause && typeof clause["op"] === "string" ? clause["op"] : null;
    s[`${name}.${id}`] = clause ? seedValue(kind, vals) : null;
  }
}
function seedValue(kind, vals) {
  const first2 = vals[0] ?? "";
  if (kind === "bool") {
    const lo = first2.trim().toLowerCase();
    if (["true", "yes", "1"].includes(lo)) return true;
    return ["false", "no", "0"].includes(lo) ? false : null;
  }
  if (kind !== "number" || vals.length !== 1) return vals.join(",");
  const cleaned = first2.replace(/[,\s]/g, "");
  const n = /^[+-]?([0-9]+\.?[0-9]*|\.[0-9]+)$/.test(cleaned) ? Number(cleaned) : NaN;
  return Number.isFinite(n) ? n : vals.join(",");
}
function view(screen2, s) {
  const v = { hidden: /* @__PURE__ */ new Set(), disabled: /* @__PURE__ */ new Set(), says: {}, acts: /* @__PURE__ */ new Set(), values: {} };
  const walk = (b) => {
    const id = typeof b["id"] === "string" ? b["id"] : void 0;
    if (holds(b["show"], s) === false) {
      if (id !== void 0) v.hidden.add(id);
      return;
    }
    storyHides(b, s, id, v.hidden);
    if (holds(b["enabled"], s) === false && id !== void 0) v.disabled.add(id);
    let failing = false;
    for (const f of named(b)) {
      const name = String(f["name"]);
      if (holds(f["show"], s) === false) {
        v.hidden.add(name);
        continue;
      }
      if (holds(f["enabled"], s) === false) v.disabled.add(name);
      const bad = list(f["checks"]).find((c) => typeof c["say"] === "string" && holds(c["ok"], s) === false);
      if (bad) {
        failing = true;
        v.says[name] = String(bad["say"]);
      }
    }
    if (failing && id !== void 0) v.disabled.add(id);
    for (const a of acts(b)) {
      const k = actionOf(a);
      if (k !== void 0 && holds(a["enabled"], s) === false) v.acts.add(k);
    }
    for (const i of [b, ...list(b["items"])]) {
      const k = rec(i["value"]) ? i["value"]["get"] : void 0;
      if (typeof k === "string") v.values[k] = text(own(s, k) ? s[k] ?? null : null);
    }
    kids(b).forEach(walk);
  };
  if (rec(screen2)) walk(screen2);
  return v;
}
var find = (b, id) => b["id"] === id ? b : kids(b).reduce((got, c) => got ?? find(c, id), void 0);

// src/gen/words.ts
var words = {
  was: ["was", "\u0E40\u0E14\u0E34\u0E21"],
  changed: ["changed", "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E25\u0E49\u0E27"],
  default: ["default", "\u0E04\u0E48\u0E32\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19"],
  and: [" and ", " \u0E41\u0E25\u0E30 "],
  more: [" and {n} more", " \u0E41\u0E25\u0E30\u0E2D\u0E35\u0E01 {n} \u0E04\u0E19"],
  unread: ["{n} unread", "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E2D\u0E48\u0E32\u0E19 {n}"],
  dot: ["Unread", "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E2D\u0E48\u0E32\u0E19"],
  asks: [", needs you", " \u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E04\u0E38\u0E13"],
  copy: ["Copy", "\u0E04\u0E31\u0E14\u0E25\u0E2D\u0E01"],
  copied: ["Copied", "\u0E04\u0E31\u0E14\u0E25\u0E2D\u0E01\u0E41\u0E25\u0E49\u0E27"],
  reveal: ["Show", "\u0E41\u0E2A\u0E14\u0E07"],
  conceal: ["Hide", "\u0E0B\u0E48\u0E2D\u0E19"],
  pin: ["pin", "\u0E1B\u0E31\u0E01\u0E2B\u0E21\u0E38\u0E14"],
  unpin: ["unpin", "\u0E40\u0E25\u0E34\u0E01\u0E1B\u0E31\u0E01\u0E2B\u0E21\u0E38\u0E14"],
  pinSide: ["pin sidebar", "\u0E1B\u0E31\u0E01\u0E2B\u0E21\u0E38\u0E14\u0E41\u0E16\u0E1A\u0E02\u0E49\u0E32\u0E07"],
  unpinSide: ["unpin sidebar", "\u0E40\u0E25\u0E34\u0E01\u0E1B\u0E31\u0E01\u0E2B\u0E21\u0E38\u0E14\u0E41\u0E16\u0E1A\u0E02\u0E49\u0E32\u0E07"],
  into: ["into", "\u0E25\u0E07\u0E01\u0E25\u0E38\u0E48\u0E21"],
  intoGroup: ["Into group", "\u0E25\u0E07\u0E01\u0E25\u0E38\u0E48\u0E21"],
  columns: ["columns", "\u0E04\u0E2D\u0E25\u0E31\u0E21\u0E19\u0E4C"],
  density: ["density", "\u0E04\u0E27\u0E32\u0E21\u0E2B\u0E19\u0E32\u0E41\u0E19\u0E48\u0E19"],
  densityAt: ["density \xB7 {d}", "\u0E04\u0E27\u0E32\u0E21\u0E2B\u0E19\u0E32\u0E41\u0E19\u0E48\u0E19 \xB7 {d}"],
  rowDensity: ["Row density", "\u0E04\u0E27\u0E32\u0E21\u0E2B\u0E19\u0E32\u0E41\u0E19\u0E48\u0E19\u0E02\u0E2D\u0E07\u0E41\u0E16\u0E27"],
  compact: ["Compact", "\u0E01\u0E23\u0E30\u0E0A\u0E31\u0E1A"],
  densityDefault: ["Default", "\u0E04\u0E48\u0E32\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19"],
  comfortable: ["Comfortable", "\u0E42\u0E1B\u0E23\u0E48\u0E07"],
  colsHidden: ["columns \xB7 {n} hidden", "\u0E04\u0E2D\u0E25\u0E31\u0E21\u0E19\u0E4C \xB7 \u0E0B\u0E48\u0E2D\u0E19 {n}"],
  row1: ["{n} row", "{n} \u0E41\u0E16\u0E27"],
  rowsN: ["{n} rows", "{n} \u0E41\u0E16\u0E27"],
  rowsOf: ["{n} of {m} rows", "{n} \u0E08\u0E32\u0E01 {m} \u0E41\u0E16\u0E27"],
  sort: ["sort", "\u0E40\u0E23\u0E35\u0E22\u0E07"],
  sortLabel: ["Sort", "\u0E40\u0E23\u0E35\u0E22\u0E07"],
  asSent: ["as sent", "\u0E15\u0E32\u0E21\u0E40\u0E14\u0E34\u0E21"],
  sortSent: ["sort: as sent", "\u0E40\u0E23\u0E35\u0E22\u0E07: \u0E15\u0E32\u0E21\u0E40\u0E14\u0E34\u0E21"],
  sortBy: ["sort: {col} {dir}", "\u0E40\u0E23\u0E35\u0E22\u0E07: {col} {dir}"],
  selected: ["{n} selected", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E41\u0E25\u0E49\u0E27 {n}"],
  export: ["export", "\u0E2A\u0E48\u0E07\u0E2D\u0E2D\u0E01"],
  exportSel: ["{n} selected rows", "\u0E41\u0E16\u0E27\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01 {n} \u0E41\u0E16\u0E27"],
  exportAll: ["{n} rows, as sorted and shown", "{n} \u0E41\u0E16\u0E27 \u0E15\u0E32\u0E21\u0E17\u0E35\u0E48\u0E40\u0E23\u0E35\u0E22\u0E07\u0E41\u0E25\u0E30\u0E41\u0E2A\u0E14\u0E07"],
  filter: ["filter", "\u0E01\u0E23\u0E2D\u0E07"],
  total: ["Total", "\u0E23\u0E27\u0E21"],
  dismissNamed: ["Dismiss {title}", "\u0E1B\u0E34\u0E14 {title}"],
  turnEdit: ["Edit", "\u0E41\u0E01\u0E49\u0E44\u0E02"],
  turnDone: ["Done", "\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E34\u0E49\u0E19"],
  numpad: ["Number pad", "\u0E41\u0E1B\u0E49\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02"],
  padMinus: ["Minus", "\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E2B\u0E21\u0E32\u0E22\u0E25\u0E1A"],
  padPoint: ["Decimal point", "\u0E08\u0E38\u0E14\u0E17\u0E28\u0E19\u0E34\u0E22\u0E21"],
  padUndo: ["Undo", "\u0E40\u0E25\u0E34\u0E01\u0E17\u0E33"],
  padNext: ["Next", "\u0E16\u0E31\u0E14\u0E44\u0E1B"],
  unavailable: ["{label}, unavailable", "{label}, \u0E44\u0E21\u0E48\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19"],
  bold: ["Bold", "\u0E15\u0E31\u0E27\u0E2B\u0E19\u0E32"],
  italic: ["Italic", "\u0E15\u0E31\u0E27\u0E40\u0E2D\u0E35\u0E22\u0E07"],
  underline: ["Underline", "\u0E02\u0E35\u0E14\u0E40\u0E2A\u0E49\u0E19\u0E43\u0E15\u0E49"],
  bullets: ["Bulleted list", "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E31\u0E0D\u0E25\u0E31\u0E01\u0E29\u0E13\u0E4C"],
  numbers: ["Numbered list", "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02"],
  plain: ["Clear formatting", "\u0E25\u0E49\u0E32\u0E07\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A"],
  format: ["Formatting", "\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A"],
  write: ["Write", "\u0E40\u0E02\u0E35\u0E22\u0E19"],
  preview: ["Preview", "\u0E14\u0E39\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07"],
  pickFind: ["Type to search", "\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E04\u0E49\u0E19\u0E2B\u0E32"],
  pickAdd: ["Add \u201C{q}\u201D", "\u0E40\u0E1E\u0E34\u0E48\u0E21 \u201C{q}\u201D"],
  pickDrop: ["Remove {x}", "\u0E40\u0E2D\u0E32 {x} \u0E2D\u0E2D\u0E01"],
  set: ["set \u2713 \xB7 type to replace", "\u0E15\u0E31\u0E49\u0E07\u0E44\u0E27\u0E49\u0E41\u0E25\u0E49\u0E27 \u2713 \xB7 \u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E41\u0E17\u0E19\u0E17\u0E35\u0E48"],
  unset: ["not set", "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E31\u0E49\u0E07"],
  clear: ["clear", "\u0E25\u0E49\u0E32\u0E07"],
  hits: ["{n} of {m}", "{n} \u0E08\u0E32\u0E01 {m}"],
  none: ["no match", "\u0E44\u0E21\u0E48\u0E1E\u0E1A"],
  busy: ["searching", "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E04\u0E49\u0E19\u0E2B\u0E32"],
  nomatch: ["No rows match \u201C{q}\u201D.", "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E41\u0E16\u0E27\u0E17\u0E35\u0E48\u0E15\u0E23\u0E07\u0E01\u0E31\u0E1A \u201C{q}\u201D"],
  file1: ["choose file", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E44\u0E1F\u0E25\u0E4C"],
  fileN: ["add files", "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E44\u0E1F\u0E25\u0E4C"],
  photo1: ["choose photo", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E23\u0E39\u0E1B"],
  photoN: ["add photos", "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E23\u0E39\u0E1B"],
  camera: ["take photo", "\u0E16\u0E48\u0E32\u0E22\u0E23\u0E39\u0E1B"],
  replace: ["replace", "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19"],
  remove: ["remove", "\u0E25\u0E1A"],
  retry: ["retry", "\u0E25\u0E2D\u0E07\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07"],
  dismiss: ["dismiss", "\u0E1B\u0E34\u0E14"],
  image: ["images", "\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E"],
  photo: ["photo", "\u0E23\u0E39\u0E1B\u0E16\u0E48\u0E32\u0E22"],
  pdf: ["PDF", "PDF"],
  sheet: ["sheets", "\u0E44\u0E1F\u0E25\u0E4C\u0E15\u0E32\u0E23\u0E32\u0E07"],
  or: [" or ", " \u0E2B\u0E23\u0E37\u0E2D "],
  upTo: ["up to {mb} MB", "\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 {mb} MB"],
  each: ["up to {mb} MB each", "\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 {mb} MB \u0E15\u0E48\u0E2D\u0E44\u0E1F\u0E25\u0E4C"],
  uploading: ["uploading {p} %", "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14 {p} %"],
  failed: ["upload failed", "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08"],
  onlyType: ["refused: only {types}", "\u0E44\u0E21\u0E48\u0E23\u0E31\u0E1A: \u0E23\u0E31\u0E1A\u0E40\u0E09\u0E1E\u0E32\u0E30{types}"],
  tooBig: ["refused: {size} is over {mb} MB", "\u0E44\u0E21\u0E48\u0E23\u0E31\u0E1A: {size} \u0E40\u0E01\u0E34\u0E19 {mb} MB"],
  off: ["uploads are off here", "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48"],
  wait1: ["waiting for {n} upload", "\u0E23\u0E2D\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14 {n} \u0E44\u0E1F\u0E25\u0E4C"],
  waitN: ["waiting for {n} uploads", "\u0E23\u0E2D\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14 {n} \u0E44\u0E1F\u0E25\u0E4C"],
  stuck: ["an upload failed: retry or remove it", "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08: \u0E25\u0E2D\u0E07\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07\u0E2B\u0E23\u0E37\u0E2D\u0E25\u0E1A"],
  files: ["{label}, {n} files", "{label}, {n} \u0E44\u0E1F\u0E25\u0E4C"],
  ghost: ["before photo", "\u0E23\u0E39\u0E1B\u0E01\u0E48\u0E2D\u0E19"],
  before: ["before", "\u0E01\u0E48\u0E2D\u0E19"],
  after: ["after", "\u0E2B\u0E25\u0E31\u0E07"],
  usePhoto: ["use photo", "\u0E43\u0E0A\u0E49\u0E23\u0E39\u0E1B\u0E19\u0E35\u0E49"],
  close: ["close", "\u0E1B\u0E34\u0E14"],
  camBlocked: ["the camera is blocked here", "\u0E01\u0E25\u0E49\u0E2D\u0E07\u0E16\u0E39\u0E01\u0E1B\u0E34\u0E14\u0E2D\u0E22\u0E39\u0E48"],
  camNone: ["no camera here", "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E01\u0E25\u0E49\u0E2D\u0E07\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48"],
  camPick: ["the device's own camera or photo picker opens instead, with no before photo over it", "\u0E08\u0E30\u0E40\u0E1B\u0E34\u0E14\u0E01\u0E25\u0E49\u0E2D\u0E07\u0E2B\u0E23\u0E37\u0E2D\u0E04\u0E25\u0E31\u0E07\u0E23\u0E39\u0E1B\u0E02\u0E2D\u0E07\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E41\u0E17\u0E19 \u0E42\u0E14\u0E22\u0E44\u0E21\u0E48\u0E21\u0E35\u0E23\u0E39\u0E1B\u0E01\u0E48\u0E2D\u0E19\u0E0B\u0E49\u0E2D\u0E19"],
  camOpen: ["open camera", "\u0E40\u0E1B\u0E34\u0E14\u0E01\u0E25\u0E49\u0E2D\u0E07"],
  scan: ["scan pages", "\u0E2A\u0E41\u0E01\u0E19\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23"],
  rescan: ["scan again", "\u0E2A\u0E41\u0E01\u0E19\u0E43\u0E2B\u0E21\u0E48"],
  scanHint: ["makes one A4 PDF \xB7 up to {max} pages", "\u0E44\u0E14\u0E49 PDF \u0E02\u0E19\u0E32\u0E14 A4 \u0E2B\u0E19\u0E36\u0E48\u0E07\u0E44\u0E1F\u0E25\u0E4C \xB7 \u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 {max} \u0E2B\u0E19\u0E49\u0E32"],
  editPages: ["edit pages", "\u0E41\u0E01\u0E49\u0E2B\u0E19\u0E49\u0E32"],
  scanned1: ["1 page \xB7 A4 \xB7 {kb} KB", "1 \u0E2B\u0E19\u0E49\u0E32 \xB7 A4 \xB7 {kb} KB"],
  scannedN: ["{n} pages \xB7 A4 \xB7 {kb} KB", "{n} \u0E2B\u0E19\u0E49\u0E32 \xB7 A4 \xB7 {kb} KB"],
  scanOff: ["scanning is off here", "\u0E2A\u0E41\u0E01\u0E19\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48"],
  cancel: ["cancel", "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01"],
  pickImages: ["pick images", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E23\u0E39\u0E1B"],
  pageN: ["page {n}", "\u0E2B\u0E19\u0E49\u0E32 {n}"],
  pageOf: ["page {n} of {of}", "\u0E2B\u0E19\u0E49\u0E32 {n} \u0E08\u0E32\u0E01 {of}"],
  seek: ["looking for the page's edges", "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E2B\u0E32\u0E02\u0E2D\u0E1A\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29"],
  found: ["page found: hold still and take it", "\u0E1E\u0E1A\u0E2B\u0E19\u0E49\u0E32\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29: \u0E16\u0E37\u0E2D\u0E19\u0E34\u0E48\u0E07\u0E46 \u0E41\u0E25\u0E49\u0E27\u0E16\u0E48\u0E32\u0E22"],
  noEdge: ["no page edge found: fill the frame with the page, or take it and set the corners by hand", "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E2D\u0E1A\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29: \u0E43\u0E2B\u0E49\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29\u0E40\u0E15\u0E47\u0E21\u0E01\u0E23\u0E2D\u0E1A \u0E2B\u0E23\u0E37\u0E2D\u0E16\u0E48\u0E32\u0E22\u0E41\u0E25\u0E49\u0E27\u0E15\u0E31\u0E49\u0E07\u0E21\u0E38\u0E21\u0E40\u0E2D\u0E07"],
  take: ["take page {n}", "\u0E16\u0E48\u0E32\u0E22\u0E2B\u0E19\u0E49\u0E32 {n}"],
  done1: ["done \xB7 1 page", "\u0E40\u0E2A\u0E23\u0E47\u0E08 \xB7 1 \u0E2B\u0E19\u0E49\u0E32"],
  doneN: ["done \xB7 {n} pages", "\u0E40\u0E2A\u0E23\u0E47\u0E08 \xB7 {n} \u0E2B\u0E19\u0E49\u0E32"],
  retake: ["retake", "\u0E16\u0E48\u0E32\u0E22\u0E43\u0E2B\u0E21\u0E48"],
  usePage: ["use page", "\u0E43\u0E0A\u0E49\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49"],
  reset: ["reset corners", "\u0E04\u0E37\u0E19\u0E21\u0E38\u0E21\u0E40\u0E14\u0E34\u0E21"],
  drag: ["drag a corner onto the page's edge, or press space on it and move it with the arrow keys", "\u0E25\u0E32\u0E01\u0E21\u0E38\u0E21\u0E44\u0E1B\u0E17\u0E35\u0E48\u0E02\u0E2D\u0E1A\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29"],
  tl: ["top-left corner", "\u0E21\u0E38\u0E21\u0E1A\u0E19\u0E0B\u0E49\u0E32\u0E22"],
  tr: ["top-right corner", "\u0E21\u0E38\u0E21\u0E1A\u0E19\u0E02\u0E27\u0E32"],
  br: ["bottom-right corner", "\u0E21\u0E38\u0E21\u0E25\u0E48\u0E32\u0E07\u0E02\u0E27\u0E32"],
  bl: ["bottom-left corner", "\u0E21\u0E38\u0E21\u0E25\u0E48\u0E32\u0E07\u0E0B\u0E49\u0E32\u0E22"],
  corners: ["corners", "\u0E21\u0E38\u0E21"],
  rotate: ["rotate", "\u0E2B\u0E21\u0E38\u0E19"],
  delete: ["delete", "\u0E25\u0E1A"],
  earlier: ["move earlier", "\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E02\u0E36\u0E49\u0E19"],
  later: ["move later", "\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E25\u0E07"],
  addPage: ["add page", "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E2B\u0E19\u0E49\u0E32"],
  making: ["making the PDF \xB7 page {n} of {of}", "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E17\u0E33 PDF \xB7 \u0E2B\u0E19\u0E49\u0E32 {n} \u0E08\u0E32\u0E01 {of}"],
  noCam: ["no camera here", "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E01\u0E25\u0E49\u0E2D\u0E07"],
  noCamWhy: ["pick photos of the pages instead: each one gets its corners found the same way", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E23\u0E39\u0E1B\u0E02\u0E2D\u0E07\u0E41\u0E15\u0E48\u0E25\u0E30\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E17\u0E19"],
  limit: ["{n} of {n} pages: the most one scan takes", "{n} \u0E08\u0E32\u0E01 {n} \u0E2B\u0E19\u0E49\u0E32: \u0E2A\u0E41\u0E01\u0E19\u0E44\u0E14\u0E49\u0E21\u0E32\u0E01\u0E17\u0E35\u0E48\u0E2A\u0E38\u0E14\u0E40\u0E17\u0E48\u0E32\u0E19\u0E35\u0E49"],
  review: ["review", "\u0E15\u0E23\u0E27\u0E08"],
  strip: ["pages, in order", "\u0E2B\u0E19\u0E49\u0E32\u0E15\u0E32\u0E21\u0E25\u0E33\u0E14\u0E31\u0E1A"],
  denied: ["the camera is blocked for this site", "\u0E01\u0E25\u0E49\u0E2D\u0E07\u0E16\u0E39\u0E01\u0E1B\u0E34\u0E14\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E40\u0E27\u0E47\u0E1A\u0E19\u0E35\u0E49"],
  deniedWhy: ["allow it in the browser's settings, or pick photos of the pages", "\u0E40\u0E1B\u0E34\u0E14\u0E44\u0E14\u0E49\u0E43\u0E19\u0E01\u0E32\u0E23\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C \u0E2B\u0E23\u0E37\u0E2D\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E23\u0E39\u0E1B\u0E02\u0E2D\u0E07\u0E41\u0E15\u0E48\u0E25\u0E30\u0E2B\u0E19\u0E49\u0E32"],
  day: ["Pick a day", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E27\u0E31\u0E19"],
  to: ["to", "\u0E16\u0E36\u0E07"],
  dpToday: ["Today", "\u0E27\u0E31\u0E19\u0E19\u0E35\u0E49"],
  dpYesterday: ["Yesterday", "\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E27\u0E32\u0E19"],
  dpLast7: ["Last 7 days", "7 \u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E1C\u0E48\u0E32\u0E19\u0E21\u0E32"],
  dpLast30: ["Last 30 days", "30 \u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E1C\u0E48\u0E32\u0E19\u0E21\u0E32"],
  dpThisMonth: ["This month", "\u0E40\u0E14\u0E37\u0E2D\u0E19\u0E19\u0E35\u0E49"],
  dpLastMonth: ["Last month", "\u0E40\u0E14\u0E37\u0E2D\u0E19\u0E17\u0E35\u0E48\u0E41\u0E25\u0E49\u0E27"],
  dpThisQuarter: ["This quarter", "\u0E44\u0E15\u0E23\u0E21\u0E32\u0E2A\u0E19\u0E35\u0E49"],
  dtPrev: ["Previous month", "\u0E40\u0E14\u0E37\u0E2D\u0E19\u0E01\u0E48\u0E2D\u0E19\u0E2B\u0E19\u0E49\u0E32"],
  dtNext: ["Next month", "\u0E40\u0E14\u0E37\u0E2D\u0E19\u0E16\u0E31\u0E14\u0E44\u0E1B"],
  dtDone: ["Done", "\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E2A\u0E34\u0E49\u0E19"],
  dtClear: ["Clear", "\u0E25\u0E49\u0E32\u0E07"],
  dtDays: ["{n} days", "{n} \u0E27\u0E31\u0E19"],
  dtWeek: ["Su Mo Tu We Th Fr Sa", "\u0E2D\u0E32 \u0E08 \u0E2D \u0E1E \u0E1E\u0E24 \u0E28 \u0E2A"],
  time: ["Pick a time", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E40\u0E27\u0E25\u0E32"],
  signHere: ["sign here", "\u0E40\u0E0B\u0E47\u0E19\u0E0A\u0E37\u0E48\u0E2D\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48"],
  signPad: ["signature pad", "\u0E0A\u0E48\u0E2D\u0E07\u0E40\u0E0B\u0E47\u0E19\u0E0A\u0E37\u0E48\u0E2D"],
  signEmpty: ["empty", "\u0E27\u0E48\u0E32\u0E07"],
  signed: ["signed", "\u0E40\u0E0B\u0E47\u0E19\u0E41\u0E25\u0E49\u0E27"],
  signClear: ["clear", "\u0E25\u0E49\u0E32\u0E07"],
  signDone: ["done", "\u0E40\u0E2A\u0E23\u0E47\u0E08"],
  signChange: ["change", "\u0E40\u0E0B\u0E47\u0E19\u0E43\u0E2B\u0E21\u0E48"],
  sideways: ["turn your phone sideways for more room", "\u0E2B\u0E21\u0E38\u0E19\u0E42\u0E17\u0E23\u0E28\u0E31\u0E1E\u0E17\u0E4C\u0E40\u0E1B\u0E47\u0E19\u0E41\u0E19\u0E27\u0E19\u0E2D\u0E19\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E43\u0E2B\u0E49\u0E21\u0E35\u0E17\u0E35\u0E48\u0E21\u0E32\u0E01\u0E02\u0E36\u0E49\u0E19"],
  signOff: ["signing is off here", "\u0E40\u0E0B\u0E47\u0E19\u0E0A\u0E37\u0E48\u0E2D\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48"],
  signType: ["type your name instead", "\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E0A\u0E37\u0E48\u0E2D\u0E41\u0E17\u0E19"],
  signDraw: ["draw instead", "\u0E27\u0E32\u0E14\u0E41\u0E17\u0E19"],
  signName: ["your name", "\u0E0A\u0E37\u0E48\u0E2D\u0E02\u0E2D\u0E07\u0E04\u0E38\u0E13"],
  numDec: ["Decrease {label}", "\u0E25\u0E14 {label}"],
  numInc: ["Increase {label}", "\u0E40\u0E1E\u0E34\u0E48\u0E21 {label}"],
  casPick: ["Select\u2026", "\u0E40\u0E25\u0E37\u0E2D\u0E01\u2026"],
  casFind: ["Type to filter paths\u2026", "\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E01\u0E23\u0E2D\u0E07\u2026"],
  casNone: ["No matching paths", "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E15\u0E23\u0E07\u0E01\u0E31\u0E19"],
  casBack: ["Back", "\u0E22\u0E49\u0E2D\u0E19\u0E01\u0E25\u0E31\u0E1A"],
  casSelect: ["Select {path}", "\u0E40\u0E25\u0E37\u0E2D\u0E01 {path}"]
};

// src/core/clock.ts
var now = () => Date.now();

// src/core/kind/skeleton.ts
var LOADING = "Loading\u2026";
var skeletonName = (s) => s.label || LOADING;
var LINES = { text: 3, card: 2 };
var skeletonLines = (s) => s.lines ?? LINES[s.variant ?? ""] ?? 1;
var skeletonRows = (s) => s.rows ?? (s.variant === "table" ? 5 : 4);
var skeletonColumns = (s) => s.columns ?? 4;
var skeletonClass = (s) => ["sk", s.variant ?? "line", s.width ? `w-${s.width}` : "", s.height ? `h-${s.height}` : ""].filter(Boolean).join(" ");
var repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i));
var lines = (n) => repeat(n, (i) => n > 1 && i + 1 === n ? "skb skt last" : "skb skt");
function skeletonBones(s) {
  const row2 = (cls) => ({ cls, kids: repeat(skeletonColumns(s), () => "skb") });
  switch (s.variant) {
    case "text":
      return lines(skeletonLines(s));
    case "card":
      return [{ cls: "skh", kids: ["skb skc", "skb skn", "skb skm"] }, ...lines(skeletonLines(s))];
    case "list":
      return repeat(skeletonRows(s), () => ({ cls: "skr", kids: ["skb skc", { cls: "skl", kids: ["skb skn", "skb sks"] }, "skb skm"] }));
    case "table":
      return [row2("skr skth"), ...repeat(skeletonRows(s), () => row2("skr"))];
    default:
      return ["skb"];
  }
}

// src/core/windowed.ts
var VIRTUAL_THRESHOLD = 200;
var windowed = (virtualize, n) => virtualize ?? n > VIRTUAL_THRESHOLD;

// src/core/kind/emoji.ts
var quickEmoji = ["\u{1F44D}", "\u2764\uFE0F", "\u{1F602}", "\u{1F389}", "\u{1F62E}", "\u{1F64F}"];
var groups = [
  ["Smileys & people", "\u{1F600} grinning face|\u{1F603} grinning face with big eyes|\u{1F604} grinning face with smiling eyes|\u{1F601} beaming face with smiling eyes|\u{1F606} grinning squinting face|\u{1F979} face holding back tears|\u{1F605} grinning face with sweat|\u{1F923} rolling on the floor laughing|\u{1F602} face with tears of joy|\u{1F642} slightly smiling face|\u{1F609} winking face|\u{1F60A} smiling face with smiling eyes|\u{1F607} smiling face with halo|\u{1F970} smiling face with hearts|\u{1F60D} smiling face with heart-eyes|\u{1F929} star-struck|\u{1F618} face blowing a kiss|\u{1F60B} face savoring food|\u{1F61B} face with tongue|\u{1F914} thinking face|\u{1FAE1} saluting face|\u{1F917} smiling face with open hands|\u{1F610} neutral face|\u{1F636} face without mouth|\u{1F644} face with rolling eyes|\u{1F60F} smirking face|\u{1F634} sleeping face|\u{1F913} nerd face|\u{1F60E} smiling face with sunglasses|\u{1F973} partying face|\u{1F60C} relieved face|\u{1F92F} exploding head|\u{1F62D} loudly crying face|\u{1F62E} face with open mouth|\u{1F622} crying face|\u{1F621} enraged face|\u{1F44D} thumbs up|\u{1F44E} thumbs down|\u{1F44F} clapping hands|\u{1F64C} raising hands|\u{1F64F} folded hands|\u{1F44B} waving hand|\u{1F4AA} flexed biceps|\u{1F440} eyes"],
  ["Animals & nature", "\u{1F436} dog face|\u{1F431} cat face|\u{1F98A} fox|\u{1F43B} bear|\u{1F43C} panda|\u{1F438} frog|\u{1F435} monkey face|\u{1F984} unicorn|\u{1F41D} honeybee|\u{1F98B} butterfly|\u{1F331} seedling|\u{1F338} cherry blossom|\u{1F33B} sunflower|\u{1F308} rainbow|\u2600\uFE0F sun|\u{1F319} crescent moon"],
  ["Food & drink", "\u2615 hot beverage|\u{1F355} pizza|\u{1F354} hamburger|\u{1F32E} taco|\u{1F363} sushi|\u{1F369} doughnut|\u{1F36A} cookie|\u{1F382} birthday cake|\u{1F34E} red apple|\u{1F34C} banana|\u{1F353} strawberry|\u{1F951} avocado|\u{1F37F} popcorn|\u{1F37A} beer mug|\u{1F377} wine glass|\u{1F942} clinking glasses"],
  ["Activities", "\u{1F389} party popper|\u{1F38A} confetti ball|\u{1F388} balloon|\u{1F381} wrapped gift|\u{1F3C6} trophy|\u{1F947} 1st place medal|\u26BD soccer ball|\u{1F3AE} video game"],
  ["Objects", "\u{1F4A1} light bulb|\u{1F4CC} pushpin|\u{1F4CE} paperclip|\u{1F512} locked|\u{1F511} key|\u{1F6E0}\uFE0F hammer and wrench|\u{1F4BB} laptop|\u{1F680} rocket"],
  ["Symbols", "\u2764\uFE0F red heart|\u{1F4AF} hundred points|\u{1F525} fire|\u2728 sparkles|\u2B50 star|\u2705 check mark button|\u274C cross mark|\u26A0\uFE0F warning|\u2753 red question mark|\u2795 plus"]
];
var pair = (s) => {
  const at2 = s.indexOf(" ");
  return [s.slice(0, at2), s.slice(at2 + 1)];
};
var emojiGroups = groups.map(([name, all]) => ({ name, emoji: all.split("|").map(pair) }));
var names2 = new Map(emojiGroups.flatMap((g) => g.emoji));
var emojiName = (e) => names2.get(e) ?? "";
var emojiFound = (q) => {
  const k = q.trim().toLowerCase();
  if (!k) return emojiGroups;
  return emojiGroups.map((g) => ({ name: g.name, emoji: g.emoji.filter(([e, n]) => n.includes(k) || e === k) })).filter((g) => g.emoji.length > 0);
};

// src/core/kind/timeline.ts
var slot = (c) => {
  if (typeof c === "number") return Number.isFinite(c) ? (Math.trunc(c) % seriesNames.length + seriesNames.length) % seriesNames.length : null;
  const i = seriesNames.indexOf(c);
  return i < 0 ? null : i;
};
var barSeries = (s) => s == null ? [] : (Array.isArray(s) ? s : [s]).flatMap((c) => slot(c) ?? []);

// src/core/kind/message.ts
var glyph = (state) => ({ running: "\u21BB", done: "\u2713", failed: "\u2715" })[state] ?? "\u2022";
var roleWord = (role2) => ["agent", "owner", "system"].includes(role2) ? role2 : "agent";
var ext = (name) => {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? [name.slice(dot + 1), name.slice(0, dot)] : ["", name];
};
var initial = (name) => [...name.trim()][0] ?? "";
var hue = (name, color) => barSeries(color)[0] ?? [...name].reduce((a, ch) => (a + (ch.codePointAt(0) ?? 0) % 12) % 12, 0);
function counted(n) {
  if (n < 1e3) return String(n);
  return n < 1e4 ? `${Math.floor(n / 100) / 10}k` : `${Math.floor(n / 1e3)}k`;
}
var reactionName = (r) => [`${r.emoji} ${emojiName(r.emoji)}`.trim(), String(r.count), ...r.mine ? ["you reacted"] : []].join(", ");
var shownReactions = (rs) => (rs ?? []).filter((r) => r.count > 0);
function reacted(rs, emoji, on) {
  const was = rs.find((r) => r.emoji === emoji);
  if (!was) return on ? [...rs, { emoji, count: 1, mine: true }] : rs;
  if (!!was.mine === on) return rs;
  return rs.map((r) => r === was ? { ...r, count: r.count + (on ? 1 : -1), mine: on } : r).filter((r) => r.count > 0);
}
var isRec = (v) => typeof v === "object" && v !== null;
function formatDurationMs(ms) {
  const n = Math.max(0, Math.floor(ms));
  if (n < 1e3) return `${n}ms`;
  const secs = Math.floor(n / 1e3);
  if (secs < 60) return `${secs}s`;
  return `${Math.floor(secs / 60)}m ${secs % 60}s`;
}
function traceStateGlyph(state) {
  if (state === "running") return "\u21BB";
  if (state === "failed") return "\u2715";
  return "\u2713";
}
function traceItemGlyph(state) {
  if (state === "running") return "\u21BB";
  if (state === "done") return "\u2713";
  if (state === "failed") return "\u2715";
  return "\u25CB";
}
function isSettledTool(b) {
  if (!isRec(b)) return false;
  if (b["type"] !== "tool" || b["state"] !== "done") return false;
  return b["kind"] == null || b["kind"] === "tool";
}
function messageRuns(items2, settled) {
  const out = [];
  let i = 0;
  while (i < items2.length) {
    const start2 = i;
    while (i < items2.length) {
      const cur = items2[i];
      if (cur === void 0 || !settled(cur)) break;
      i += 1;
    }
    const len = i - start2;
    if (len >= 2) out.push([start2, i, true]);
    else if (len === 1) out.push([start2, i, false]);
    else {
      out.push([i, i + 1, false]);
      i += 1;
    }
  }
  return out;
}
function autoGroupSummary(names3, count) {
  const uniq = [];
  let overflow = false;
  for (const raw of names3) {
    const name = (raw ?? "").trim();
    if (!name || uniq.includes(name)) continue;
    if (uniq.length < 3) uniq.push(name);
    else {
      overflow = true;
      break;
    }
  }
  const countText = `${count} tools`;
  if (!uniq.length) return [countText, ""];
  const lead = uniq.join(", ") + (overflow ? "\u2026" : "");
  return [lead, ` \xB7 ${countText}`];
}
function splitTraceSummary(text5) {
  const at2 = text5.indexOf(" \xB7 ");
  if (at2 === -1) return [text5, null];
  return [text5.slice(0, at2), text5.slice(at2)];
}
function highlightSet(lines3) {
  const out = /* @__PURE__ */ new Set();
  if (!lines3) return out;
  for (const n of lines3) if (Number.isInteger(n) && n >= 1) out.add(n);
  return out;
}
function sourceIndexMap(blocks) {
  const map = /* @__PURE__ */ new Map();
  let idx = 0;
  for (const b of blocks) {
    if (b["type"] === "tool" && b["kind"] === "source") {
      idx += 1;
      map.set(b, idx);
    }
  }
  return map;
}
function traceSummary(blocks, header, elapsedMs) {
  const steps2 = blocks.filter((b) => b["type"] === "tool");
  let state = "done";
  if (steps2.some((s) => s["state"] === "failed")) state = "failed";
  else if (steps2.some((s) => s["state"] === "running")) state = "running";
  const live = steps2.some((s) => s["state"] === "running" && typeof s["since"] === "string" && s["since"] !== "");
  const glyph2 = traceStateGlyph(state);
  if (header && header.length > 0) {
    const [lead2, meta2] = splitTraceSummary(header);
    return { state, glyph: glyph2, lead: lead2, meta: meta2, full: header, live };
  }
  const full = deriveTraceParts(steps2, elapsedMs);
  const [lead, meta] = splitTraceSummary(full);
  return { state, glyph: glyph2, lead, meta, full, live };
}
function thoughtDurationMs(s, elapsedMs) {
  if (typeof s["duration_ms"] === "number") return s["duration_ms"];
  if (s["state"] === "running" && typeof s["since"] === "string" && elapsedMs) return elapsedMs(s["since"]) ?? 0;
  return 0;
}
function planProgress(s) {
  const items2 = Array.isArray(s["items"]) ? s["items"] : [];
  let done = 0;
  for (const item of items2) if (isRec(item) && item["state"] === "done") done += 1;
  return [done, items2.length];
}
function formatTraceParts(c) {
  const parts = [];
  if (c.hasThought) {
    const word2 = c.thoughtRunning ? "Thinking" : "Thought";
    parts.push(c.thoughtMs > 0 ? `${word2} ${formatDurationMs(c.thoughtMs)}` : word2);
  }
  if (c.tools > 0) parts.push(c.tools === 1 ? "1 tool" : `${c.tools} tools`);
  if (c.sources > 0) parts.push(c.sources === 1 ? "1 source" : `${c.sources} sources`);
  if (c.planTotal > 0) parts.push(`Plan ${c.planDone}/${c.planTotal}`);
  return parts.length ? parts.join(" \xB7 ") : "Trace";
}
function deriveTraceParts(steps2, elapsedMs) {
  const c = { hasThought: false, thoughtRunning: false, thoughtMs: 0, tools: 0, sources: 0, planDone: 0, planTotal: 0 };
  for (const s of steps2) {
    const kind = typeof s["kind"] === "string" ? s["kind"] : "tool";
    if (kind === "thought") {
      c.hasThought = true;
      if (s["state"] === "running") c.thoughtRunning = true;
      c.thoughtMs += thoughtDurationMs(s, elapsedMs);
    } else if (kind === "source") {
      c.sources += 1;
    } else if (kind === "plan") {
      const [done, total2] = planProgress(s);
      c.planDone += done;
      c.planTotal += total2;
    } else {
      c.tools += 1;
    }
  }
  return formatTraceParts(c);
}

// src/core/tree.ts
var isBlk = (v) => typeof v === "object" && v !== null;
var blks = (v) => Array.isArray(v) ? v.filter(isBlk) : [];
var named2 = (b, t) => {
  const name = String(names.map((k) => b[k]).find((v) => typeof v === "string" && v) ?? (t === "skeleton" ? LOADING : typeof b["id"] === "string" && b["id"] ? b["id"] : t));
  return t === "row" && isBlk(b["muted"]) ? (words["unavailable"]?.[0] ?? "{label}").replace("{label}", () => name) : name;
};
var isLit = (v) => v === null || ["boolean", "number", "string"].includes(typeof v);
var isExpr = (v) => v !== void 0 && !Array.isArray(v);
var str = (b, k) => typeof b[k] === "string" && b[k] !== "" ? String(b[k]) : null;
var edge = (x) => x["type"] !== "section" ? null : x["side"] === true || x["side"] === "end" ? "end" : x["side"] === "start" ? "start" : null;
function columns(b) {
  if (b["type"] !== "screen" || b["focus"] === true) return null;
  const all = blks(b["blocks"]);
  const rest = all.filter((x) => !edge(x));
  const rail = (x) => x["type"] === "sidebar" || x["type"] === "nav" && x["variant"] !== "bar" && x["variant"] !== "trail";
  const main = rest.filter((x) => !rail(x));
  const [start2, end] = ["start", "end"].map((e) => all.filter((x) => edge(x) === e));
  return (start2?.length || end?.length) && main.length ? [rest.filter(rail), start2 ?? [], main, end ?? []] : null;
}
var PHONE_TABS = 6;
function phoneTabs(b, main, end) {
  if (isBlk(b["pill"]) || b["side_stack"] === true || !end.length || end.length > PHONE_TABS || end.some((x) => str(x, "drawer") !== null)) return null;
  const first2 = main[0]?.["type"] === "section" ? str(main[0], "header") : null;
  return [str(b, "main_tab") ?? first2 ?? str(b, "title") ?? "Main", ...end.map((x) => str(x, "tab") ?? str(x, "header") ?? "Details")];
}
function sideColumn(bs, start2, screen2, pill) {
  const shut = (x) => isBlk(x["fold"]) && x["fold"]["open"] === false;
  const rail = bs.length > 0 && bs.every(shut);
  const insp = pill ? ["insp", ...pill.open === true ? [] : ["shut"]] : [];
  const cls = ["scr-side", ...start2 ? ["start"] : [], ...rail ? ["rail"] : [], ...insp].join(" ");
  const drawer = pill ? "" : bs.map((x) => str(x, "drawer")).find((d) => d !== null) ?? null;
  return { cls, id: `scr-${screen2}-${start2 ? "start" : "end"}`, drawer, label: bs.map((x) => String(x["header"] ?? "")).join(", ") };
}
var navDrawer = (b) => (b["type"] === "nav" || b["type"] === "sidebar") && b["variant"] !== "bar" && b["phone"] === "drawer";
function found(b) {
  const s = b["type"] === "screen" && isBlk(b["search"]) ? b["search"] : null;
  return s && typeof s["value"] === "string" && s["value"] ? blks(s["results"]) : null;
}
function timelineDetails(tracks, one, open) {
  const out = [];
  for (const r of tracks) {
    const isOpen = isBlk(r["fold"]) && r["fold"]["open"] === true;
    if (isOpen && Array.isArray(r["detail"])) out.push(...r["detail"]);
    const cs = blks(r["children"]);
    const showKids = one ? open !== null && r["id"] === open : isOpen;
    if (cs.length > 0 && showKids) out.push(...timelineDetails(cs, false, null));
  }
  return out;
}
function isFoldedShut(b) {
  if (b["type"] !== "section") return false;
  const open = isBlk(b["fold"]) ? b["fold"]["open"] : void 0;
  return b["look"] === "trace" ? open !== true : open === false;
}
function messageChildren(b) {
  const blocks = Array.isArray(b["blocks"]) ? b["blocks"] : [];
  return messageRuns(blocks, isSettledTool).filter(([, , grouped3]) => !grouped3).map(([i]) => blocks[i]);
}
function timelineChildren(b) {
  if (!isBlk(b["aside"])) return [];
  const ts = blks(b["tracks"]);
  const one = b["fold"] === "one";
  return timelineDetails(ts, one, one ? openParentId(ts) : null);
}
var front = (b) => b["type"] === "card" ? blks([b["front"]]) : [];
function genericChildren(b) {
  const t = b["type"];
  const keys = ["blocks", t === "table" || t === "terminal" ? "" : "rows", t === "row" ? "" : "buttons", "cells", t === "row" && b["open"] === true ? "detail" : ""];
  const lists = [t === "hover_card" ? blks([b["trigger"]]) : front(b), ...keys.map((k) => Array.isArray(b[k]) ? b[k] : [])].flat();
  const open = t === "table" ? blks(b["rows"]).flatMap((r) => blks(r["detail"]).filter((d) => d["open"] === true)) : [];
  return lists.concat([...blks(b["rounds"]), ...blks(b["items"]), ...open].flatMap((r) => Array.isArray(r["blocks"]) ? r["blocks"] : []));
}
function under(b, drawn2, expanded) {
  if (drawn2 === "fallback") return Array.isArray(b["blocks"]) ? b["blocks"] : [];
  if (b["type"] === "card" && isBlk(b["fold"]) && !expanded.has(String(b["id"]))) return [];
  if (drawn2 === "hidden" || b["type"] === "tool" || isFoldedShut(b)) return [];
  if (b["type"] === "list" && b["across"] !== true && windowed(typeof b["virtualize"] === "boolean" ? b["virtualize"] : null, Array.isArray(b["rows"]) ? b["rows"].length : 0)) return [];
  if (b["type"] === "message") return messageChildren(b);
  if (b["type"] === "timeline") return timelineChildren(b);
  if (b["type"] === "card" && b["buttons_at"] === "header") return [...front(b), ...["buttons", "blocks"].flatMap((k) => Array.isArray(b[k]) ? b[k] : [])];
  const hits2 = found(b);
  if (hits2) return hits2;
  const split = columns(b);
  if (split) return split.flat();
  return genericChildren(b);
}
var hasList = (b, k) => Array.isArray(b[k]) && b[k].length > 0;
function buttonRole(b, tap, wrapped) {
  if (hasList(b, "menu") && (str(b, "action") != null || tap !== null)) return "group";
  return !wrapped && tap?.["url"] != null ? "link" : "button";
}
var tapOf = (b, kind) => {
  const own2 = kind === "row" && isBlk(b["muted"]) ? b["muted"]["tap"] : b["tap"];
  return isBlk(own2) ? own2 : null;
};
function role(b, kind) {
  const tap = tapOf(b, kind);
  const wrapped = ["rounds", "swipe", "cells"].some((k) => hasList(b, k));
  if (kind === "button") return buttonRole(b, tap, wrapped);
  if (kind === "row" && tap && !wrapped) return tap["url"] != null ? "link" : "button";
  if (kind === "editor") return "button";
  if ((kind === "modal" || kind === "sheet") && b["variant"] === "alert") return "alertdialog";
  if (kind === "alert" && b["tone"] === "bad") return "alert";
  if (kind === "toolbar" && b["style"] === "status") return "status";
  if (kind === "steps" && b["style"] === "play") return "region";
  return roles[kind] ?? "group";
}
function backOf(b, drawn2, expanded) {
  return drawn2 === "native" && b["type"] === "card" && isBlk(b["front"]) ? under(b, drawn2, expanded).filter((c) => c !== b["front"]) : [];
}
function node(v, kinds3, state, hide, expanded) {
  const b = isBlk(v) ? v : {};
  const kind = str(b, "type") ?? "";
  const field2 = Object.entries(hooks).find(([k]) => k === kind)?.[1].variant;
  const variant = field2 ? str(b, field2) : null;
  const shown3 = "show" in b && isExpr(b["show"]) ? evaluate(b["show"], state) : true;
  const id = str(b, "id");
  const off2 = shown3 === null || shown3 === false || id !== null && hide.has(id);
  const drawn2 = off2 ? "hidden" : kinds3.includes(kind) ? "native" : "fallback";
  const split = drawn2 === "native" ? columns(b) : null;
  const veiled = split && isBlk(b["pill"]) && b["pill"]["open"] !== true ? split[3] : backOf(b, drawn2, expanded);
  const entries = drawn2 === "native" && kind === "list" && b["style"] === "feed";
  const kid = (c) => {
    const n = node(c, kinds3, state, hide, expanded);
    const m = entries && n.kind === "row" ? { ...n, role: "group" } : n;
    return veiled.some((x) => x === c) ? { ...m, drawn: "hidden", children: [] } : m;
  };
  return { kind, id: str(b, "id"), variant, drawn: drawn2, role: role(b, kind), name: named2(b, kind), children: under(b, drawn2, expanded).map(kid) };
}
function tree(screen2, kinds3, state, expanded = /* @__PURE__ */ new Set()) {
  const b = screen2;
  const own2 = {};
  for (const [k, v] of Object.entries(isBlk(b["state"]) ? b["state"] : {})) if (isLit(v)) own2[k] = v;
  const st = state ?? own2;
  return node(b, kinds3, st, view(b, st).hidden, expanded);
}
var who = (n) => `${n.kind}${n.id ? `#${n.id}` : ""}`;
function expect(got, want, at2 = "tree", out = []) {
  if (!got || want.kind !== got.kind || (want.id ?? null) !== (got.id ?? null) || want.drawn !== got.drawn) {
    out.push(`${at2}: drew ${got ? `${who(got)} ${got.drawn}` : "nothing"}, expected ${who(want)} ${want.drawn}`);
    return out;
  }
  const here = `${at2}/${who(got)}`;
  if (want.role !== got.role || want.name !== got.name) out.push(`${here}: drew ${got.role} "${got.name}", expected ${want.role} "${want.name}"`);
  if (want.children.length !== got.children.length) out.push(`${here}: ${got.children.length} children, expected ${want.children.length}`);
  want.children.forEach((c, i) => expect(got.children[i], c, here, out));
  return out;
}
var FADE_EPS = 2;
var FOLLOW_NEAR = 48;
function fadeEdge(offset, client, scroll, eps = FADE_EPS) {
  const overflow = scroll - client;
  if (overflow <= eps) return "none";
  const at2 = Math.min(overflow, Math.max(0, Math.abs(offset)));
  const start2 = at2 > eps;
  const end = overflow - at2 > eps;
  if (start2 && end) return "both";
  if (start2) return "start";
  if (end) return "end";
  return "none";
}
function bottomGap(top, client, scroll) {
  return Math.max(0, scroll - client - top);
}
function followStep(state, event, gap = 0, near = FOLLOW_NEAR) {
  if (event === "jump") return { following: true, unread: false };
  if (event === "arrive") return state.following ? state : { following: false, unread: true };
  if (gap <= near) return { following: true, unread: false };
  return { following: false, unread: state.unread };
}
function blockStreams(b) {
  if (typeof b !== "object" || b === null) return false;
  const x = { ...b };
  if (x["type"] === "message") return true;
  if (x["type"] === "text" || x["type"] === "prose") return x["streaming"] === true;
  if (x["type"] === "list") return hasStream(x["rows"]);
  if (x["type"] === "card") return hasStream(x["blocks"]);
  if (x["type"] === "section") return !x["side"] && x["frame"] !== "window" && x["frame"] !== "phone" && hasStream(x["blocks"]);
  return false;
}
function hasStream(blocks) {
  return Array.isArray(blocks) && blocks.some(blockStreams);
}
function screenFollows(b) {
  if (b.follow != null) return b.follow;
  if (b.focus === true || b.header?.look === "floating") return true;
  return hasStream(b.blocks);
}

// src/core/text.ts
var word = (lang, key, vars2) => {
  const s = words[key]?.[lang === "th" ? 1 : 0] ?? "";
  return vars2 ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars2[k] ?? "")) : s;
};
var toneGlyph = /* @__PURE__ */ new Map([
  ["ok", "\u2713"],
  ["warn", "!"],
  ["bad", "\xD7"]
]);
var BUILTIN_TONES = /* @__PURE__ */ new Set(["ok", "warn", "bad", "info", "mute", "accent", "working", "needs", "done", "fail", "idle", "ink", "merged"]);
var TONE_NAME = /^[a-z][a-z0-9-]{0,31}$/;
var isCustomTone = (tone) => typeof tone === "string" && TONE_NAME.test(tone) && !BUILTIN_TONES.has(tone);
var toneVar = (tone, fallback3) => isCustomTone(tone) ? fallback3 ? `var(--tone-${tone},${fallback3})` : `var(--tone-${tone})` : void 0;
var GLYPH = { ok: "\u25CF", warn: "\u25CF", bad: "\u25CF", mute: "\u25CF", working: "\u25CF", needs: "!", fail: "\u2717", done: "\u2713", merged: "\u2713", idle: "\u25CB" };
var WORD = { working: "working", needs: "needs you", fail: "failed", done: "done", merged: "merged", idle: "idle" };
var TONE = { ok: "g", warn: "a", bad: "r", mute: "mute", working: "g", needs: "r", fail: "r", done: "mute", idle: "mute", merged: "g" };
var figured = (s) => ({ glyph: GLYPH[s] ?? "\xB7", word: WORD[s] ?? s, tone: TONE[s] ?? "mute" });
function value(v) {
  if (isBlk(v) && "until" in v) return String(v["label"] ?? "").replace("{rel}", `${Math.max(0, Math.round((Date.parse(String(v["until"])) - now()) / 6e4))}m`);
  if (isBlk(v) && "since" in v) {
    const s = Math.max(0, (now() - Date.parse(String(v["since"]))) / 1e3);
    if (v["label"] != null) return String(v["label"]).replace("{}", s < 120 ? `${Math.floor(s)}s` : s < 7200 ? `${Math.floor(s / 60)}m` : s < 172800 ? `${Math.floor(s / 3600)}h` : `${Math.floor(s / 86400)}d`);
    return s < 60 ? "now" : s < 3600 ? `${Math.floor(s / 60)}m` : s < 86400 ? `${Math.floor(s / 3600)}h ${Math.floor(s / 60) % 60}m` : `${Math.floor(s / 86400)}d`;
  }
  return String(v ?? "");
}
function hitRuns(text5, hits2) {
  const cps = Array.from(text5);
  const edges = [0];
  for (const g of new Intl.Segmenter(void 0, { granularity: "grapheme" }).segment(text5)) edges.push((edges[edges.length - 1] ?? 0) + Array.from(g.segment).length);
  const down = (i) => [...edges].reverse().find((e) => e <= i) ?? 0;
  const up = (i) => edges.find((e) => e >= i) ?? cps.length;
  const spans = hits2.map(([from = 0, to = 0]) => [down(Math.max(0, from)), up(Math.min(cps.length, to))]).filter(([a, b]) => a < b);
  spans.sort((x, y) => x[0] - y[0]);
  const out = [];
  let at2 = 0;
  let open = null;
  const flush = () => {
    if (!open) return;
    if (open[0] > at2) out.push({ text: cps.slice(at2, open[0]).join(""), hit: false });
    out.push({ text: cps.slice(open[0], open[1]).join(""), hit: true });
    at2 = open[1];
  };
  for (const [a, b] of spans) {
    if (open && a <= open[1]) open[1] = Math.max(open[1], b);
    else {
      flush();
      open = [a, b];
    }
  }
  flush();
  if (at2 < cps.length) out.push({ text: cps.slice(at2).join(""), hit: false });
  return out;
}
function splitFence(part) {
  const nl = part.indexOf("\n");
  const head = nl >= 0 ? part.slice(0, nl) : "";
  const lang = /^[a-z0-9_+-]+$/i.test(head) ? head : "";
  const rest = lang ? part.slice(nl + 1) : part.startsWith("\n") ? part.slice(1) : part;
  return [lang, rest.endsWith("\n") ? rest.slice(0, -1) : rest];
}
function tileTone(tone) {
  switch (tone) {
    case "ok":
    case "working":
      return "it-ok";
    case "warn":
    case "needs":
      return "it-warn";
    case "bad":
    case "fail":
      return "it-bad";
    case "info":
      return "it-info";
    case "accent":
    case "done":
      return "it-accent";
    default:
      return "";
  }
}
var ICON_WORD = /^[A-Za-z0-9_-]{2,}$/;
var iconFallback = (icon) => ICON_WORD.test(icon) ? "\u2022" : icon;
function figureTile(f) {
  if (f?.avatar?.trim() || f?.avatars?.length) return null;
  const icon = f?.icon?.trim();
  if (!icon) return null;
  if (f?.tile === false) return { icon, tone: f.state ?? null, bare: true };
  const tone = typeof f?.tile === "string" ? f.tile : f?.state ?? null;
  return { icon, tone, bare: false };
}
var HEX = /^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
var TOKEN = /^--[a-z][a-z0-9-]*$/;
function swatchOf(f) {
  const c = f?.swatch?.colour.trim() ?? "";
  const token = TOKEN.test(c);
  if (!token && !HEX.test(c)) return null;
  const v = f?.swatch?.value?.trim();
  return { fill: token ? `var(${c})` : c.toLowerCase(), said: token && v ? `${c}, ${v}` : c };
}

// src/core/gate.ts
var RAD = Math.PI / 180;
var mid = (a, b) => (a + b) / 2;
var lin = (v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
var lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
var ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
var over = ([r, g, b], [br, bg, bb], p) => {
  const mix = (x, y) => x * p + y * (1 - p);
  return [mix(r, br), mix(g, bg), mix(b, bb)];
};
var rgb = (hex) => {
  const n = parseInt(hex.slice(1, 7), 16) || 0;
  return [n >> 16, n >> 8 & 255, n & 255];
};
function lab(c) {
  const [r, g, b] = [lin(c[0]), lin(c[1]), lin(c[2])];
  const dot = ([x, y, z]) => x * r + y * g + z * b;
  const [cx, cy, cz] = [dot([0.4124, 0.3576, 0.1805]), dot([0.2126, 0.7152, 0.0722]), dot([0.0193, 0.1192, 0.9505])];
  const curve = (t) => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
  const [fx, fy, fz] = [curve(cx / 0.95047), curve(cy), curve(cz / 1.08883)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
function de(c1, c2) {
  const [[l1, a1, b1], [l2, a2, b2]] = [lab(c1), lab(c2)];
  const c = mid(Math.hypot(a1, b1), Math.hypot(a2, b2));
  const g = 0.5 * (1 - Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7)));
  const [ap1, ap2] = [a1 * (1 + g), a2 * (1 + g)];
  const [cp1, cp2] = [Math.hypot(ap1, b1), Math.hypot(ap2, b2)];
  const h = (b, a) => {
    const v = Math.atan2(b, a) / RAD;
    return v < 0 ? v + 360 : v;
  };
  const [h1, h2, dl, dc] = [h(b1, ap1), h(b2, ap2), l2 - l1, cp2 - cp1];
  const dh = cp1 * cp2 === 0 ? 0 : h2 - h1 > 180 ? h2 - h1 - 360 : h2 - h1 < -180 ? h2 - h1 + 360 : h2 - h1;
  const dH = 2 * Math.sqrt(cp1 * cp2) * Math.sin(dh * RAD / 2);
  const [lm, cm] = [mid(l1, l2), mid(cp1, cp2)];
  const hm = cp1 * cp2 === 0 ? h1 + h2 : Math.abs(h1 - h2) > 180 ? (h1 + h2 + 360) / 2 : mid(h1, h2);
  const t = 1 - 0.17 * Math.cos((hm - 30) * RAD) + 0.24 * Math.cos(2 * hm * RAD) + 0.32 * Math.cos((3 * hm + 6) * RAD) - 0.2 * Math.cos((4 * hm - 63) * RAD);
  const sl = 1 + 0.015 * (lm - 50) ** 2 / Math.sqrt(20 + (lm - 50) ** 2);
  const [sc, sh] = [1 + 0.045 * cm, 1 + 0.015 * cm * t];
  const rt = -2 * Math.sqrt(cm ** 7 / (cm ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * RAD);
  return Math.sqrt((dl / sl) ** 2 + (dc / sc) ** 2 + (dH / sh) ** 2 + rt * (dc / sc) * (dH / sh));
}
function gate(s, fills) {
  const c = (k) => rgb(s.tokens[k]);
  const checks = [];
  const [bg, r, a] = [c("--bg"), c("--r"), c("--a")];
  const needs = ["the needs-you card", over(r, bg, 0.15)];
  const tints = [["--r", ...needs], ["--r", "a red group header", over(r, bg, 0.12)], ["--a", "an amber group header", over(a, bg, 0.12)]];
  const text5 = ["--fg", "--mute", "--l", "--link", "--fk-l", "--fk-p", "--fk-c", "--fk-g", "--fk-a"];
  const states = ["--g", "--a", "--r"];
  for (const b of ["--bg", "--card"]) {
    for (const k of text5) checks.push({ what: `${k} on ${b}`, got: ratio(c(k), c(b)), min: 4.5 });
    for (const k of states) checks.push({ what: `${k} on ${b}`, got: ratio(c(k), c(b)), min: 3 });
    for (const [name, hex] of Object.entries(s.tones ?? {})) checks.push({ what: `--tone-${name} on ${b}`, got: ratio(rgb(hex), c(b)), min: 3 });
  }
  checks.push({ what: "--bg on --l", got: ratio(bg, c("--l")), min: 4.5 });
  if (fills === "solid") {
    for (const k of ["--link", "--g", "--a", "--r", "--p", "--c"]) checks.push({ what: `--bg on ${k}`, got: ratio(bg, c(k)), min: 4.5 });
    for (const [name, hex] of Object.entries(s.tones ?? {})) checks.push({ what: `--bg on --tone-${name}`, got: ratio(bg, rgb(hex)), min: 4.5 });
  }
  for (const k of ["--fg", "--mute", "--l"]) checks.push({ what: `${k} on ${needs[0]}`, got: ratio(c(k), needs[1]), min: 4.5 });
  for (const [k, on, tint] of tints) checks.push({ what: `${k} on ${on}`, got: ratio(c(k), tint), min: 3 });
  const pairs = [["--g", "--a"], ["--a", "--r"], ["--g", "--r"]];
  for (const x of ["--l", "--link"]) pairs.push(...states.map((y) => [x, y]));
  for (const [x, y] of pairs) checks.push({ what: `\u0394E2000 ${x} \u2194 ${y}`, got: de(c(x), c(y)), min: 20 });
  return checks.filter((m) => m.got < m.min);
}

// src/core/look.ts
var passed = /* @__PURE__ */ Symbol("look");
function gated(pair2) {
  const misses = ["light", "dark"].flatMap((m) => gate(pair2[m], "tint").map((x) => `${m}: ${x.what} is ${x.got.toFixed(2)}, under ${x.min}`));
  if (misses.length) throw new Error(`the look fails the gate:
${misses.join("\n")}`);
  return { light: pair2.light, dark: pair2.dark, [passed]: true };
}
var quote = (t) => `"${t.replace(/[\\"]/g, "\\$&")}"`;
var isAxis = (k) => k in rules;
var rule = (s, k) => {
  const t = rules[k];
  const v = s[k];
  return v === void 0 ? "" : t[v] ?? "";
};
function axes(s) {
  let out = Object.keys(rules).filter(isAxis).map((k) => rule(s, k)).join("");
  for (const [role2, at2] of Object.entries(drawn)) {
    const l = s.labels?.[role2];
    if (!l) continue;
    out += `${at2}{text-transform:${cases[l.case ?? "as-is"]}}`;
    if (l.prefix) out += `${at2}::before{content:${quote(l.prefix)}}`;
    if (l.suffix) out += `${at2}::after{content:${quote(l.suffix)}}`;
  }
  return out;
}
var vars = (t) => Object.entries(t).map(([k, v]) => `${k}:${v}`);
var schemeVars = (s) => [...vars(s.tokens), ...Object.entries(s.tones ?? {}).map(([k, v]) => `--tone-${k}:${v}`)];
function proseVars(prose2) {
  if (!prose2) return "";
  let out = "";
  for (const name of ["compact", "body", "doc"]) {
    const t = prose2[name];
    if (t) out += `--pr-${name}-size:${t.size};--pr-${name}-leading:${t.leading};--pr-${name}-flow:${t.flow};`;
  }
  return out;
}
function css(look, style = {}) {
  if ("tokens" in look) return `:root{${schemeVars(look).join(";")};color-scheme:${look["color-scheme"]}}`;
  const all = (entries) => entries.map((d) => `${d};`).join("");
  const head = `color-scheme:light dark;--space:${style.space ?? 1};--motion:${style.motion ?? 1};`;
  const tiles2 = { ...defaultStyle, "--radius": `${(style.radius ?? 1) * 12}px`, "--ease": curves[style.easing ?? "standard"] };
  return `:root{${head}${all(vars(tiles2))}${proseVars(style.prose)}${all(schemeVars(look.light))}}@media (prefers-color-scheme: dark){:root{${all(schemeVars(look.dark))}}}${axes(style)}`;
}
var tiles = `:where(:root){${vars(defaultStyle).join(";")}}`;
var choose = (setting, dark, schemes = {}) => (setting !== null && Object.prototype.hasOwnProperty.call(schemes, setting) ? schemes[setting] : void 0) ?? defaultPair[dark ? "dark" : "light"];

// src/core/code.ts
var code_exports = {};
__export(code_exports, {
  decode: () => decode,
  encode: () => encode
});
var TYPES = ["default", "mono", "serif", "inter"];
var EASINGS = ["standard", "calm", "bouncy", "spring"];
var CURVES = 3;
var KINDS = 3;
var FIGURES = ["default", "tabular"];
var PAGES = ["dots", "plain"];
var SURFACES = ["glass", "dashed", "solid"];
var FILLS = ["tint", "outline", "solid"];
var BUTTONS = ["plain", "filled", "pill"];
var MARKS = ["symbols", "text"];
var SECTIONS = ["title", "quiet"];
var CURRENTS = ["bar", "fill"];
var FRAMES = ["line", "fill"];
var CORNERS = ["one", "nested"];
var SIZES = ["fit", "readable"];
var CASES = ["as-is", "lower", "upper"];
var ROLES = ["kind", "header", "group", "section", "title", "button", "chip", "back", "said", "picked", "screen"];
var STEPS = Array.from({ length: 17 }, (_, i) => i / 4);
var SPAN = 3 * 17 ** 3 * 3 ** 3 * 2 ** 12;
var PRESSES = 2;
var MARK = /^[!-/:-@[-`{-~ ‹›·•]{0,4}$/u;
var b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var unb64 = (t) => Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
function step(x, axis) {
  const i = STEPS.indexOf(x);
  if (i < 0) throw new Error(`${axis} is off the code's quarter steps`);
  return i;
}
function encode(style, scheme = null) {
  const digits = [
    [TYPES.indexOf(style.type ?? "default") % KINDS, KINDS],
    [step(style.space ?? 1, "space"), 17],
    [step(style.radius ?? 0, "radius"), 17],
    [step(style.motion ?? 1, "motion"), 17],
    [EASINGS.indexOf(style.easing ?? "standard") % CURVES, CURVES],
    [SURFACES.indexOf(style.surface ?? "glass"), 3],
    [FILLS.indexOf(style.fills ?? "tint"), 3],
    [BUTTONS.indexOf(style.buttons ?? "plain") % PRESSES, PRESSES],
    [MARKS.indexOf(style.marks ?? "symbols"), 2],
    [SECTIONS.indexOf(style.sections ?? "title"), 2],
    [FIGURES.indexOf(style.figures ?? "tabular"), 2],
    [Math.floor(EASINGS.indexOf(style.easing ?? "standard") / CURVES), 2],
    [PAGES.indexOf(style.page ?? "dots"), 2],
    [Math.floor(TYPES.indexOf(style.type ?? "default") / KINDS), 2],
    [CURRENTS.indexOf(style.current ?? "bar"), 2],
    [FRAMES.indexOf(style.frames ?? "line"), 2],
    [CORNERS.indexOf(style.corners ?? "nested"), 2],
    [SIZES.indexOf(style.sizes ?? "readable"), 2],
    [Math.floor(BUTTONS.indexOf(style.buttons ?? "plain") / PRESSES), 2]
  ];
  let out = "1" + digits.reduceRight((n, [d, radix]) => n * radix + d, 0).toString(36).padStart(5, "0");
  const bytes = [];
  const utf8 = new TextEncoder();
  for (const [r, role2] of ROLES.entries()) {
    const l = style.labels?.[role2];
    if (!l) continue;
    bytes.push(r * 3 + CASES.indexOf(l.case ?? "as-is"));
    for (const t of [l.prefix ?? "", l.suffix ?? ""]) bytes.push(utf8.encode(t).length, ...utf8.encode(t));
  }
  if (bytes.length) out += "~" + b64(bytes);
  return scheme === null ? out : `${out}.${scheme}`;
}
function labels(bytes) {
  const out = {};
  const utf8 = new TextDecoder("utf-8", { fatal: true });
  let at2 = 0;
  const take = () => {
    const len = bytes[at2++];
    if (len === void 0 || at2 + len > bytes.length) throw new Error();
    const t = utf8.decode(new Uint8Array(bytes.slice(at2, at2 + len)));
    at2 += len;
    if (!MARK.test(t)) throw new Error();
    return t;
  };
  while (at2 < bytes.length) {
    const rc = bytes[at2++] ?? 0;
    const role2 = ROLES[Math.floor(rc / 3)];
    const c = CASES[rc % 3];
    if (!role2 || !c) throw new Error();
    out[role2] = { prefix: take(), suffix: take(), case: c };
  }
  return out;
}
function decode(code) {
  const m = /^([0-9a-z])([0-9a-z]{5,6})(?:~([A-Za-z0-9_-]+))?(?:\.(.*))?$/.exec(code);
  if (!m || m[1] === void 0 || m[2] === void 0) throw new Error("not a look code");
  if (m[1] !== "1") throw new Error(`version ${m[1]}: this reader takes 1`);
  const scheme = m[4] ?? null;
  if (scheme !== null && (scheme === "default" || !/^[a-z0-9][a-z0-9-]{0,31}$/.test(scheme)))
    throw new Error("a scheme name is a-z, 0-9 and -, at most 32, and never default");
  let n = parseInt(m[2], 36);
  if (n >= SPAN) throw new Error("an axis value this reader does not know: made by a newer blocks");
  const take = (all) => {
    const v = all[n % all.length];
    n = Math.floor(n / all.length);
    if (v === void 0) throw new Error("not a look code");
    return v;
  };
  const digit = (radix) => {
    const d = n % radix;
    n = Math.floor(n / radix);
    return d;
  };
  const kind = digit(KINDS);
  const space = take(STEPS);
  const radius = take(STEPS);
  const motion = take(STEPS);
  const curve = digit(CURVES);
  const surface = take(SURFACES);
  const fills = take(FILLS);
  const press = digit(PRESSES);
  const rest = { marks: take(MARKS), sections: take(SECTIONS), figures: take(FIGURES) };
  const easing = EASINGS[curve + CURVES * digit(2)];
  const page = take(PAGES);
  const type = TYPES[kind + KINDS * digit(2)];
  const more = { page, current: take(CURRENTS), frames: take(FRAMES), corners: take(CORNERS), sizes: take(SIZES) };
  const buttons = BUTTONS[press + PRESSES * digit(2)];
  if (easing === void 0 || type === void 0 || buttons === void 0) throw new Error("an axis value this reader does not know: made by a newer blocks");
  const style = { type, space, radius, motion, easing, surface, fills, buttons, ...rest, ...more, labels: {} };
  const bad = new Error("the labels part does not decode");
  try {
    if (m[3]) style.labels = labels(unb64(m[3]));
  } catch {
    throw bad;
  }
  if (encode(style, scheme) !== code) throw bad;
  return { style, scheme };
}

// src/gen/builders.ts
var screen = (fields) => ({ type: "screen", ...fields });
var modal = (fields) => ({ type: "modal", ...fields });
var sheet = (fields) => ({ type: "sheet", ...fields });
var section = (fields) => ({ type: "section", ...fields });
var list2 = (fields) => ({ type: "list", ...fields });
var row = (fields) => ({ type: "row", ...fields });
var card = (fields) => ({ type: "card", ...fields });
var choice = (fields) => ({ type: "choice", ...fields });
var form = (fields) => ({ type: "form", ...fields });
var config = (fields) => ({ type: "config", ...fields });
var secret = (fields) => ({ type: "secret", ...fields });
var run = (fields) => ({ type: "run", ...fields });
var button = (fields) => ({ type: "button", ...fields });
var chips = (fields) => ({ type: "chips", ...fields });
var stat = (fields) => ({ type: "stat", ...fields });
var text2 = (fields) => ({ type: "text", ...fields });
var images = (fields) => ({ type: "images", ...fields });
var web = (fields) => ({ type: "web", ...fields });
var diff = (fields) => ({ type: "diff", ...fields });
var editor = (fields) => ({ type: "editor", ...fields });
var scene = (fields) => ({ type: "scene", ...fields });
var diagram = (fields) => ({ type: "diagram", ...fields });
var composer = (fields) => ({ type: "composer", ...fields });
var lines2 = (fields) => ({ type: "lines", ...fields });
var prose = (fields) => ({ type: "prose", ...fields });
var hero = (fields) => ({ type: "hero", ...fields });
var media = (fields) => ({ type: "media", ...fields });
var nav = (fields) => ({ type: "nav", ...fields });
var sidebar = (fields) => ({ type: "sidebar", ...fields });
var island = (fields) => ({ type: "island", ...fields });
var table = (fields) => ({ type: "table", ...fields });
var steps = (fields) => ({ type: "steps", ...fields });
var chart = (fields) => ({ type: "chart", ...fields });
var toast = (fields) => ({ type: "toast", ...fields });
var pages = (fields) => ({ type: "pages", ...fields });
var timeline = (fields) => ({ type: "timeline", ...fields });
var import_ = (fields) => ({ type: "import", ...fields });
var message = (fields) => ({ type: "message", ...fields });
var tool = (fields) => ({ type: "tool", ...fields });
var boxplot = (fields) => ({ type: "boxplot", ...fields });
var heat = (fields) => ({ type: "heat", ...fields });
var plot = (fields) => ({ type: "plot", ...fields });
var glance = (fields) => ({ type: "glance", ...fields });
var gauge = (fields) => ({ type: "gauge", ...fields });
var terminal = (fields) => ({ type: "terminal", ...fields });
var face = (fields) => ({ type: "face", ...fields });
var keyrow = (fields) => ({ type: "keyrow", ...fields });
var tokens = (fields) => ({ type: "tokens", ...fields });
var alert = (fields) => ({ type: "alert", ...fields });
var filter = (fields) => ({ type: "filter", ...fields });
var skeleton = (fields) => ({ type: "skeleton", ...fields });
var pagination = (fields) => ({ type: "pagination", ...fields });
var tree_ = (fields) => ({ type: "tree", ...fields });
var command = (fields) => ({ type: "command", ...fields });
var carousel = (fields) => ({ type: "carousel", ...fields });
var toolbar = (fields) => ({ type: "toolbar", ...fields });
var hoverCard = (fields) => ({ type: "hover_card", ...fields });
var expr = {
  get: (v) => ({ get: v }),
  not: (v) => ({ not: v }),
  all: (...v) => ({ all: v }),
  any: (...v) => ({ any: v }),
  eq: (...v) => ({ eq: v }),
  lt: (...v) => ({ lt: v }),
  len: (v) => ({ len: v }),
  has: (...v) => ({ has: v }),
  is: (v) => ({ is: v }),
  add: (...v) => ({ add: v }),
  sub: (...v) => ({ sub: v }),
  mul: (...v) => ({ mul: v }),
  div: (...v) => ({ div: v }),
  cat: (...v) => ({ cat: v }),
  pick: (...v) => ({ pick: v })
};

// src/core/table.ts
var SIGN = { THB: "\u0E3F", USD: "$", EUR: "\u20AC" };
var at = (r, id) => r.cells[id];
var isDressed = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && "value" in v;
var isAct = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && "label" in v;
var cellValue = (v) => isDressed(v) ? v.value : v;
var keepDress = (was, next) => {
  const v = cellValue(next);
  return isDressed(was) && v !== void 0 ? { ...was, value: v } : next;
};
var unit = (c) => c.kind === "money" ? c.currency ? SIGN[c.currency] ?? c.currency : null : c.unit;
var grouped = (v, d, fixed2) => v.toLocaleString("en-US", { minimumFractionDigits: fixed2 ? d : 0, maximumFractionDigits: d });
var number = (c, v) => grouped(v, c.digits ?? 2, c.kind === "money");
function total(c, rows) {
  const cells = rows.map((r) => cellValue(at(r, c.id))).filter((v) => v !== void 0);
  const vs = cells.filter((v) => typeof v === "number");
  const sum = vs.reduce((a, v) => a + v, 0);
  if (!c.total) return null;
  if (c.total === "count") return ["count", String(cells.length)];
  if (!vs.length) return ["", "\u2014"];
  return c.total === "avg" ? ["avg", grouped(sum / vs.length, 1, false)] : ["", number(c, sum)];
}

// src/core/kind/chart.ts
var round = (v) => Math.floor(v + 0.5);
function decimals(x) {
  for (let d = 0; d < 6; d++) {
    const v = x * Math.pow(10, d);
    if (Math.abs(v - round(v)) < 1e-6) return d;
  }
  return 6;
}
function fixed(v, d) {
  const p = Math.pow(10, d);
  const n = round(v * p);
  const whole = Math.floor(n / p);
  const out = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return d > 0 ? `${out}.${String(n - whole * p).padStart(d, "0")}` : out;
}

// src/core/kind/plot.ts
var isPlotted = (o) => o["type"] === "plot" || o["type"] === "chart" && o["chart"] === "plot";
function grow(series, op) {
  const s = series.find((t) => t.name === op.series);
  const drop = op.drop ?? 0;
  if (!s || drop > s.x.length || op.x.length !== op.y.length) return void 0;
  s.x.splice(0, drop);
  s.y.splice(0, drop);
  for (const v of op.x) s.x.push(v);
  for (const v of op.y) s.y.push(v);
  return series;
}
function signed(v, d) {
  const s = fixed(Math.abs(v), d);
  return v < 0 && /[1-9]/.test(s) ? `-${s}` : s;
}
var shown = (v) => signed(v, Math.min(decimals(v), 2));
var unit2 = (text5, u) => u ? `${text5} ${u}` : text5;
function fallback(p) {
  const u = p.y?.unit ?? "";
  const lines3 = p.series.flatMap((s) => s.y.length ? [`${s.name} ${unit2(shown(s.y[s.y.length - 1] ?? 0), u)}`] : []);
  return lines3.length ? { title: p.title, subtitle: lines3.join(", ") } : { title: p.title };
}

// src/core/kind/terminal.ts
var HISTORY = 2e3;
var MOST = 500;
var sized = (n) => Number.isInteger(n) && n >= 1 && n <= MOST;
var off = (c, cols, rows) => !(c.row >= 0 && c.row < rows && c.col >= 0 && c.col < cols);
var isTerminal = (b) => b["type"] === "terminal" && typeof b["cols"] === "number" && Array.isArray(b["rows"]) && typeof b["cursor"] === "object";
function fits(t, p) {
  const held2 = t.history?.length ?? 0;
  const drop = p.drop ?? 0;
  if (drop < 0 || drop > held2 || held2 - drop + (p.scrolled?.length ?? 0) > HISTORY) return false;
  if (p.size && !(sized(p.size.cols) && sized(p.size.rows))) return false;
  const [cols, rows] = p.size ? [p.size.cols, p.size.rows] : [t.cols, t.rows.length];
  return !(p.rows ?? []).some((r) => !(r.at >= 0 && r.at < rows)) && !off(p.cursor ?? t.cursor, cols, rows);
}
function paint(t, p) {
  if (!fits(t, p)) return false;
  const drop = p.drop ?? 0;
  const scrolled = p.scrolled ?? [];
  if (drop > 0 || scrolled.length > 0) {
    const h = t.history ?? [];
    h.splice(0, drop);
    h.push(...structuredClone(scrolled));
    t.history = h;
  }
  if (p.size) {
    t.cols = p.size.cols;
    t.rows = Array.from({ length: p.size.rows }, () => ({ runs: [] }));
  }
  for (const r of p.rows ?? []) t.rows[r.at] = { runs: structuredClone(r.runs) };
  if (p.cursor) t.cursor = structuredClone(p.cursor);
  return true;
}
var line = (r) => (r?.runs ?? []).map((x) => x.text).join("").replace(/ +$/, "");
function fallback2(t) {
  const sub = line(t.rows[t.cursor.row]) || [...t.rows].reverse().map(line).find((s) => s !== "");
  return sub ? { title: t.title, subtitle: sub } : { title: t.title };
}

// src/core/kind/prose.ts
var clamp = (v, [lo, hi]) => typeof v === "number" && Number.isFinite(v) ? String(Math.min(Math.max(v, lo), hi)) : void 0;
function proseRhythm(rhythm) {
  if (rhythm == null) return {};
  if (typeof rhythm === "string") return { preset: rhythm };
  const vars2 = {};
  const s = clamp(rhythm.size, proseBounds.size);
  const l = clamp(rhythm.leading, proseBounds.leading);
  const f = clamp(rhythm.flow, proseBounds.flow);
  if (s !== void 0) vars2["--pr-size"] = s;
  if (l !== void 0) vars2["--pr-leading"] = l;
  if (f !== void 0) vars2["--pr-flow"] = f;
  const out = {};
  if (rhythm.preset != null) out.preset = rhythm.preset;
  if (Object.keys(vars2).length) out.vars = vars2;
  return out;
}
var AUTO_FOLD_OVER = 30;
var AUTO_FOLD_SHOW = 20;
function codeFold(fold, lines3, streaming) {
  if (fold === 0) return null;
  if (fold != null) return lines3 > fold ? fold : null;
  return !streaming && lines3 > AUTO_FOLD_OVER ? AUTO_FOLD_SHOW : null;
}
var tail = (spans) => spans?.[spans.length - 1];
var added = (spans, text5) => {
  const end = tail(spans);
  if (!spans || !end) return void 0;
  return end.cite != null ? [...spans, { text: text5 }] : [...spans.slice(0, -1), { ...end, text: end.text + text5 }];
};
function grow2(parts, op) {
  if (op.keep != null && op.keep > parts.length) return void 0;
  const out = [...parts.slice(0, op.keep ?? parts.length), ...structuredClone(op.parts ?? [])];
  if (!op.text) return out;
  const last = out[out.length - 1];
  if (!last || last.part === "rule") return void 0;
  if (last.part === "code") {
    out[out.length - 1] = { ...last, text: last.text + op.text };
    return out;
  }
  if (last.part === "table") {
    const row2 = last.rows[last.rows.length - 1] ?? last.head;
    const cell = added(row2[row2.length - 1], op.text);
    if (!cell) return void 0;
    const grown2 = [...row2.slice(0, -1), cell];
    out[out.length - 1] = last.rows.length ? { ...last, rows: [...last.rows.slice(0, -1), grown2] } : { ...last, head: grown2 };
    return out;
  }
  const grown = added(last.part === "list" ? last.items[last.items.length - 1] : last.spans, op.text);
  if (!grown) return void 0;
  out[out.length - 1] = last.part === "list" ? { ...last, items: [...last.items.slice(0, -1), grown] } : { ...last, spans: grown };
  return out;
}

// src/core/apply.ts
var isRec2 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
function locate(node2, id) {
  if (node2["id"] === id) return "root";
  for (const key of walked) {
    const list3 = node2[key];
    if (!Array.isArray(list3)) continue;
    for (let at2 = 0; at2 < list3.length; at2++) {
      const x = list3[at2];
      if (!isRec2(x)) continue;
      if (x["id"] === id) return { list: list3, at: at2 };
      const deeper = locate(x, id);
      if (deeper && deeper !== "root") return deeper;
    }
  }
  return void 0;
}
function get(root, id) {
  const s = locate(root, id);
  const v = s === "root" ? root : s?.list[s.at];
  return isRec2(v) ? v : void 0;
}
function place(root, into, child, before2, after) {
  const host = get(root, into);
  const key = host && typeof host["type"] === "string" ? hosts[host["type"]] : void 0;
  if (!host || !key) return false;
  const list3 = host[key] ?? (host[key] = []);
  if (!Array.isArray(list3)) return false;
  const find2 = (id) => id ? list3.findIndex((x) => isRec2(x) && x["id"] === id) : -1;
  const b = find2(before2);
  const a = find2(after);
  list3.splice(b >= 0 ? b : a >= 0 ? a + 1 : list3.length, 0, child);
  return true;
}
function grows(root, op) {
  const t = get(root, op.id);
  if (!t) return false;
  if (op.op === "paint") return isTerminal(t) && paint(t, op);
  if (op.op === "append") {
    const parts = (t["type"] === "text" || t["type"] === "prose") && Array.isArray(t["parts"]) ? grow2(t["parts"], op) : void 0;
    if (parts) t["parts"] = parts;
    return parts !== void 0;
  }
  const series = isPlotted(t) && Array.isArray(t["series"]) ? grow(t["series"], op) : void 0;
  if (series) t["series"] = series;
  return series !== void 0;
}
function apply(screen2, ops) {
  let out = structuredClone(screen2);
  for (const op of ops) {
    const root = out;
    switch (op.op) {
      case "merge": {
        const t = get(root, op.id);
        if (!t) return void 0;
        for (const [k, v] of Object.entries(op.fields)) if (v === null) delete t[k];
        else t[k] = v;
        break;
      }
      case "replace": {
        const s = locate(root, op.id);
        if (!s) return void 0;
        if (s !== "root") s.list[s.at] = structuredClone(op.block);
        else if ("type" in op.block) out = structuredClone(op.block);
        else return void 0;
        break;
      }
      case "remove":
      case "move": {
        const s = locate(root, op.id);
        if (!s || s === "root") return void 0;
        const [b] = s.list.splice(s.at, 1);
        if (op.op === "move" && !place(root, op.into, b, op.before)) return void 0;
        break;
      }
      case "insert":
        if (!place(root, op.into, structuredClone(op.block), op.before, op.after)) return void 0;
        break;
      case "screen":
        out = structuredClone(op.screen);
        break;
      case "append":
      case "points":
      case "paint":
        if (!grows(root, op)) return void 0;
        break;
      case "badge":
        if (root["type"] === "screen") root["badge"] = op.count;
        break;
      default:
        if (op.op !== "dot") return void 0;
    }
  }
  return out;
}

// src/core/kind/choice.ts
function choiceForm(b) {
  if (b.style === "follow_up") return "follow_up";
  if (b.layout === "chips") return "chips";
  if (b.options.some((o) => o.src != null)) return "tiles";
  if (b.layout === "cards" || b.options.some((o) => o.icon != null || o.subtitle != null || o.badge != null)) return "cards";
  return b.name ? "chips" : "answers";
}

// src/core/keys.ts
var apple = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
function pressed(key, e, mac) {
  const mod = key.startsWith("mod+");
  const k = mod ? key.slice(4) : key;
  const held2 = mac ? e.metaKey : e.ctrlKey;
  return e.key.toLowerCase() === k.toLowerCase() && held2 === mod && !e.altKey && (mac ? !e.ctrlKey : !e.metaKey);
}
var kbdKey = (key, mac = apple()) => {
  if (key === "mod") return mac ? "\u2318" : "Ctrl";
  if (key === "ctrl") return mac ? "\u2303" : "Ctrl";
  if (key === "alt") return mac ? "\u2325" : "Alt";
  return key === "shift" ? "\u21E7" : key;
};
var ARIA_KEYS = {
  "\u2318": "Meta",
  Cmd: "Meta",
  Command: "Meta",
  Meta: "Meta",
  "\u2303": "Control",
  Ctrl: "Control",
  ctrl: "Control",
  Control: "Control",
  "\u2325": "Alt",
  Opt: "Alt",
  Option: "Alt",
  Alt: "Alt",
  alt: "Alt",
  "\u21E7": "Shift",
  Shift: "Shift",
  shift: "Shift",
  "\u21A9": "Enter",
  "\u21B5": "Enter",
  Return: "Enter",
  Enter: "Enter",
  "\u232B": "Backspace",
  Backspace: "Backspace",
  "\u2326": "Delete",
  Del: "Delete",
  Delete: "Delete",
  Esc: "Escape",
  Escape: "Escape",
  "\u21E5": "Tab",
  Tab: "Tab",
  "\u2423": "Space",
  Space: "Space",
  "\u2191": "ArrowUp",
  "\u2193": "ArrowDown",
  "\u2190": "ArrowLeft",
  "\u2192": "ArrowRight"
};
var SPOKEN_KEYS = {
  "\u2318": "Command",
  "\u21E7": "Shift",
  "\u2325": "Option",
  "\u2303": "Control",
  Ctrl: "Control",
  ctrl: "Control",
  shift: "Shift",
  "\u21A9": "Return",
  "\u21B5": "Return",
  "\u232B": "Delete",
  Esc: "Escape",
  "\u21E5": "Tab",
  "\u2423": "Space"
};
var ariaKey = (k, mac) => {
  if (k === "mod") return mac ? "Meta" : "Control";
  return ARIA_KEYS[k] ?? k;
};
var spokenKey = (k, mac) => {
  if (k === "mod") return mac ? "Command" : "Control";
  if (k === "alt") return mac ? "Option" : "Alt";
  return SPOKEN_KEYS[k] ?? k;
};
var kbdAriaShortcuts = (keys, mac = apple()) => keys.map((k) => ariaKey(k, mac)).join("+");
var kbdAriaLabel = (keys, mac = apple()) => keys.map((k) => spokenKey(k, mac)).join(" ");
function affixParts(a) {
  if (a == null) return null;
  if (typeof a === "string") return a ? { text: a } : null;
  if (a.text) return { text: a.text };
  if (a.icon) return { icon: a.icon };
  if (a.kbd?.length) return { kbd: a.kbd };
  return null;
}

// src/core/kind/tokens.ts
var tokenRows = (b) => b.rows.filter((r) => r.type === "row");
var subtitleText = (r) => {
  if (r.subtitle == null) return "";
  return typeof r.subtitle === "string" ? r.subtitle : value(r.subtitle.text);
};
var tokenMatch = (r, q) => {
  const k = q.trim().toLowerCase();
  return !k || [r.title ?? "", subtitleText(r)].some((t) => t.toLowerCase().includes(k));
};
var tokenListId = (screen2, id) => `tk-${screen2}-${id ?? "tokens"}`.replace(/[^\w-]/g, "-");
var tokenShortcut = (n, mac) => n < 0 || n > 8 ? null : { keys: `${mac ? "Meta" : "Control"}+${n + 1}`, cap: `${mac ? "\u2318" : "Ctrl "}${n + 1}` };
function tokenKey(k, o) {
  const n = Array.from({ length: 9 }, (_, i) => i).find((i) => pressed(`mod+${i + 1}`, k, o.mac));
  if (n != null) return n < o.shown ? { pick: n } : null;
  if (k.key === "ArrowDown" || k.key === "ArrowUp") return { move: k.key === "ArrowDown" ? 1 : -1 };
  if (k.key === "Enter") return o.open && o.at < o.shown ? { pick: o.at } : null;
  if (k.key === "Escape") return o.open ? { shut: true } : null;
  return k.key === "Backspace" && o.typed === "" && o.tokens > 0 ? { drop: true } : null;
}

// src/core/kind/table.ts
var MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
var THAI = "\u0E21.\u0E04. \u0E01.\u0E1E. \u0E21\u0E35.\u0E04. \u0E40\u0E21.\u0E22. \u0E1E.\u0E04. \u0E21\u0E34.\u0E22. \u0E01.\u0E04. \u0E2A.\u0E04. \u0E01.\u0E22. \u0E15.\u0E04. \u0E1E.\u0E22. \u0E18.\u0E04.".split(" ");
var option = (c, value2) => c.options?.find((o) => o.value === value2);
function shown2(c, v, thai = false) {
  const u = cellValue(v);
  if (u === void 0) return "";
  if (typeof u === "boolean") return u ? "yes" : "no";
  if (Array.isArray(u)) return u.map((n) => number(c, n)).join(", ");
  if (isAct(u)) return u.label;
  if (typeof u === "object") return typeof u.text === "string" ? u.text : typeof u.text === "number" ? String(u.text) : "";
  if (typeof u === "number") return number(c, u);
  if (c.kind === "pick") return option(c, u)?.label ?? u;
  return c.kind === "date" ? dated(u, c.era === "be", thai) : u;
}
function dated(v, be, thai) {
  const d = /^(\d+)-(\d+)-(\d+)$/.exec(v);
  const month = d && (be && thai ? THAI : MON)[Number(d[2]) - 1];
  return d && month ? `${Number(d[3])} ${month} ${Number(d[1]) + (be ? 543 : 0)}` : v;
}
function worked(b, r) {
  if (!b.calc || r.group) return r;
  const cells = { ...r.cells };
  for (const c of b.columns) {
    const e = b.calc[c.id];
    if (e == null) continue;
    const s = Object.fromEntries(
      Object.entries(cells).map(([k, v2]) => {
        const u = cellValue(v2);
        return [k, u === void 0 || Array.isArray(u) || isAct(u) ? null : typeof u !== "object" ? u : typeof u.text === "string" || typeof u.text === "number" ? u.text : null];
      })
    );
    const v = evaluate(e, s);
    if (typeof v === "number" || typeof v === "string") cells[c.id] = keepDress(cells[c.id], v);
    else delete cells[c.id];
  }
  return { ...r, cells };
}
var numeric = (c) => c.kind === "number" || c.kind === "money" || c.kind === "bar";
var cellText = (c, v, thai) => {
  const u = cellValue(v);
  if (isAct(u)) return u.label;
  return typeof u === "object" && !Array.isArray(u) ? value(u.text) : shown2(c, v, thai);
};
var sortKey = (c, v) => {
  const u = cellValue(v);
  return c.kind === "date" && typeof u === "string" ? u : cellText(c, v, false).toLowerCase();
};
var cmp = (c, a, b) => {
  const ua = cellValue(a), ub = cellValue(b);
  return numeric(c) && typeof ua === "number" && typeof ub === "number" ? ua - ub : sortKey(c, a) < sortKey(c, b) ? -1 : sortKey(c, a) > sortKey(c, b) ? 1 : 0;
};
function facets(b, c) {
  const cells = b.rows.flatMap((r) => r.group || r.cells[c.id] === void 0 ? [] : [r.cells[c.id]]).filter((v) => v !== void 0);
  return [...new Set(cells.sort((x, y) => cmp(c, x, y)).map((v) => cellText(c, v, false)))];
}

// src/core/kind/filter.ts
var OPS = {
  pick: ["is", "is_not"],
  text: ["is", "is_not", "contains"],
  number: ["gt", "lt", "between", "is", "is_not"],
  date: ["between", "gt", "lt", "is"],
  bool: ["is"]
};
var ARITY = { is: (n) => n > 0, is_not: (n) => n > 0, contains: (n) => n === 1, gt: (n) => n === 1, lt: (n) => n === 1, between: (n) => n === 2 };
var SIGNS = { THB: "\u0E3F", USD: "$", EUR: "\u20AC" };
var ISO = /^\d{4}-\d{2}-\d{2}$/;
var isRec3 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var isClause = (v) => isRec3(v) && typeof v["field"] === "string" && typeof v["op"] === "string" && Array.isArray(v["values"]) && v["values"].every((x) => typeof x === "string");
var allowedOps = (kind) => OPS[kind];
function opLabel(op) {
  if (op === "is_not") return "is not";
  if (op === "gt") return ">";
  if (op === "lt") return "<";
  return op;
}
function opsFor(field2) {
  const base = allowedOps(field2.kind);
  if (!field2.ops?.length) return base;
  const kept2 = field2.ops.filter((o) => base.includes(o));
  return kept2.length ? kept2 : base;
}
function allowsOp(field2, op) {
  if (!allowedOps(field2.kind).includes(op)) return false;
  return !field2.ops || field2.ops.includes(op);
}
function defaultOp(field2) {
  const first2 = field2.ops?.[0];
  if (first2 && allowsOp(field2, first2)) return first2;
  if (field2.kind === "pick" || field2.kind === "bool") return "is";
  if (field2.kind === "text") return field2.options?.length ? "is" : "contains";
  if (field2.kind === "number") return "gt";
  if (field2.kind === "date") return "between";
  return "is";
}
function parseFilterNumber(raw) {
  const cleaned = raw.replace(/[,\s]/g, "");
  if (!/^[+-]?([0-9]+\.?[0-9]*|\.[0-9]+)$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}
function parseFilterBool(raw) {
  const s = raw.trim().toLowerCase();
  if (s === "true" || s === "yes" || s === "1") return true;
  if (s === "false" || s === "no" || s === "0") return false;
  return null;
}
function groupedNum(v, digits, fixed2) {
  const s = Math.abs(v).toFixed(digits);
  const [intPart = "0", fracRaw = ""] = s.split(".");
  const frac = fixed2 ? fracRaw : fracRaw.replace(/0+$/, "");
  const intGrouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const out = frac ? `${intGrouped}.${frac}` : intGrouped;
  return v < 0 && /[1-9]/.test(out) ? `-${out}` : out;
}
function formatFilterValue(field2, value2, thai = false) {
  if (field2.kind === "pick" || field2.kind === "text") {
    return field2.options?.find((o) => o.value === value2)?.label ?? value2;
  }
  if (field2.kind === "bool") {
    const b = parseFilterBool(value2);
    if (b === null) return value2;
    return b ? "yes" : "no";
  }
  if (field2.kind === "date") return dated(value2, field2.era === "be", thai);
  if (field2.kind === "number") {
    const n = parseFilterNumber(value2);
    if (n === null) return value2;
    if (field2.currency) {
      const fixed2 = Math.abs(n - Math.trunc(n)) > 1e-9;
      return `${SIGNS[field2.currency] ?? field2.currency}${groupedNum(n, 2, fixed2)}`;
    }
    const fmt = groupedNum(n, 2, false);
    return field2.unit ? `${fmt} ${field2.unit}` : fmt;
  }
  return value2;
}
function formatClauseValues(field2, clause, thai = false) {
  if (clause.op === "between" && clause.values.length >= 2) {
    const a = formatFilterValue(field2, clause.values[0] ?? "", thai);
    const b = formatFilterValue(field2, clause.values[1] ?? "", thai);
    const both = `${a} \u2013 ${b}`;
    return [both, both];
  }
  const parts = clause.values.map((v) => formatFilterValue(field2, v, thai));
  const full = parts.join(", ");
  const short = parts.length > 2 ? `${parts[0] ?? ""}, ${parts[1] ?? ""} +${parts.length - 2}` : full;
  return [short, full];
}
function upsertClause(active, next) {
  const idx = active.findIndex((c) => c.field === next.field && c.op === next.op);
  if (idx < 0) return [...active, next];
  return active.map((c, i) => {
    if (i !== idx) return c;
    if (next.op === "is" || next.op === "is_not") {
      const merged = [...c.values];
      for (const v of next.values) if (!merged.includes(v)) merged.push(v);
      return { ...c, values: merged };
    }
    return { ...c, values: [...next.values] };
  });
}
function legacyFacets(active) {
  const out = {};
  for (const c of active) {
    if (c.op !== "is") continue;
    const list3 = out[c.field] ?? (out[c.field] = []);
    for (const v of c.values) if (!list3.includes(v)) list3.push(v);
  }
  return out;
}
function fieldFromColumn(b, col) {
  let kind;
  if (col.kind === "tone" || col.kind === "pick") kind = "pick";
  else if (col.kind === "text") kind = "text";
  else if (col.kind === "number" || col.kind === "money" || col.kind === "bar") kind = "number";
  else if (col.kind === "date") kind = "date";
  else if (col.kind === "check") kind = "bool";
  else return null;
  let options;
  if (col.kind === "pick") options = col.options ?? void 0;
  else if (col.kind === "tone" || col.kind === "text") {
    const vals = facets(b, col);
    if (vals.length) options = vals.map((v) => ({ value: v, label: v }));
  }
  return {
    id: col.id,
    label: col.label,
    kind,
    ...options ? { options } : {},
    ...col.unit ? { unit: col.unit } : {},
    ...col.currency ? { currency: col.currency } : {},
    ...col.era ? { era: col.era } : {}
  };
}
function tableFilterFields(b) {
  const extra = b.filters?.fields ?? [];
  const out = [];
  for (const c of b.columns) {
    if (c.facet !== true) continue;
    const override = extra.find((f) => f.id === c.id);
    const derived = override ?? fieldFromColumn(b, c);
    if (derived) out.push(derived);
  }
  for (const f of extra) {
    if (!out.some((x) => x.id === f.id)) out.push(f);
  }
  return out;
}
function matchPick(col, cell, clause) {
  const plain3 = cellValue(cell);
  const raw = typeof plain3 === "string" ? plain3 : "";
  const disp = shown2(col, cell, false);
  const hit2 = (v) => {
    const lo = v.toLowerCase();
    return lo === raw.toLowerCase() || lo === disp.toLowerCase();
  };
  if (clause.op === "is") return clause.values.some(hit2);
  if (clause.op === "is_not") return !clause.values.some(hit2);
  return false;
}
function matchText(col, cell, clause) {
  const disp = shown2(col, cell, false).toLowerCase();
  if (clause.op === "is") return clause.values.some((v) => v.toLowerCase() === disp);
  if (clause.op === "is_not") return !clause.values.some((v) => v.toLowerCase() === disp);
  if (clause.op === "contains") return disp.includes((clause.values[0] ?? "").toLowerCase());
  return false;
}
function matchNumber(cell, clause) {
  const plain3 = cellValue(cell);
  if (typeof plain3 !== "number" || !Number.isFinite(plain3)) return false;
  if (clause.op === "gt") {
    const b = parseFilterNumber(clause.values[0] ?? "");
    return b !== null && plain3 > b;
  }
  if (clause.op === "lt") {
    const b = parseFilterNumber(clause.values[0] ?? "");
    return b !== null && plain3 < b;
  }
  if (clause.op === "between") {
    const lo = parseFilterNumber(clause.values[0] ?? "");
    const hi = parseFilterNumber(clause.values[1] ?? "");
    return lo !== null && hi !== null && plain3 >= lo && plain3 <= hi;
  }
  const targets = clause.values.map(parseFilterNumber).filter((n) => n !== null);
  if (clause.op === "is") return targets.some((t) => Math.abs(plain3 - t) <= Number.EPSILON);
  if (clause.op === "is_not") return !targets.some((t) => Math.abs(plain3 - t) <= Number.EPSILON);
  return false;
}
function matchDate(cell, clause) {
  const plain3 = cellValue(cell);
  if (typeof plain3 !== "string") return false;
  const d = plain3.trim();
  if (!d) return false;
  if (clause.op === "between") {
    const lo = (clause.values[0] ?? "").trim();
    const hi = (clause.values[1] ?? "").trim();
    return lo !== "" && hi !== "" && d >= lo && d <= hi;
  }
  if (clause.op === "gt") return d > (clause.values[0] ?? "").trim();
  if (clause.op === "lt") return d < (clause.values[0] ?? "").trim();
  if (clause.op === "is") return clause.values.some((v) => d === v.trim());
  return false;
}
function matchBool(cell, clause) {
  const plain3 = cellValue(cell);
  if (typeof plain3 !== "boolean" || clause.op !== "is") return false;
  return clause.values.map(parseFilterBool).some((t) => t === plain3);
}
function cellMatchesClause(col, cell, field2, clause) {
  if (cell === void 0) return false;
  if (field2.kind === "pick") return matchPick(col, cell, clause);
  if (field2.kind === "text") return matchText(col, cell, clause);
  if (field2.kind === "number") return matchNumber(cell, clause);
  if (field2.kind === "date") return matchDate(cell, clause);
  if (field2.kind === "bool") return matchBool(cell, clause);
  return true;
}
function matchesClauses(b, r, fields, active) {
  return active.every((clause) => {
    const col = b.columns.find((c) => c.id === clause.field);
    const field2 = fields.find((f) => f.id === clause.field);
    if (!col || !field2) return true;
    return cellMatchesClause(col, r.cells[col.id], field2, clause);
  });
}
function matchesTable(b, r, fields, active, query, thai = false) {
  if (!matchesClauses(b, r, fields, active)) return false;
  const words2 = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!words2.length) return true;
  const line2 = b.columns.map((c) => shown2(c, r.cells[c.id], thai).toLowerCase()).join(" ");
  return words2.every((w) => line2.includes(w));
}
function facetCounts(b, field2, fields, active, query, thai = false) {
  const out = /* @__PURE__ */ new Map();
  const col = b.columns.find((c) => c.id === field2.id);
  if (!col) return out;
  const others = active.filter((c) => c.field !== field2.id);
  for (const row2 of b.rows) {
    if (row2.group) continue;
    const r = worked(b, row2);
    if (!matchesTable(b, r, fields, others, query, thai)) continue;
    const cell = r.cells[col.id];
    if (cell === void 0) continue;
    const plain3 = cellValue(cell);
    const key = col.kind === "pick" && typeof plain3 === "string" ? plain3 : shown2(col, cell, false);
    out.set(key, (out.get(key) ?? 0) + 1);
  }
  return out;
}
function optionTones(b, field2) {
  const out = /* @__PURE__ */ new Map();
  const col = b.columns.find((c) => c.id === field2.id);
  if (!col || col.kind !== "tone") return out;
  for (const row2 of b.rows) {
    const cell = row2.cells[col.id];
    const plain3 = cellValue(cell);
    if (plain3 && typeof plain3 === "object" && !Array.isArray(plain3) && typeof plain3.tone === "string") {
      out.set(shown2(col, cell, false), plain3.tone);
    }
  }
  return out;
}
function validateFilterClauses(fields, active) {
  const ids2 = /* @__PURE__ */ new Set();
  for (const f of fields) {
    if (!f.id.trim()) return "a filter field needs an `id`";
    if (ids2.has(f.id)) return `two filter fields with the id ${f.id}`;
    ids2.add(f.id);
  }
  for (const c of active) {
    const f = fields.find((x) => x.id === c.field);
    if (!f) return `filter clause names unknown field \`${c.field}\``;
    if (!allowsOp(f, c.op)) return `operator \`${c.op}\` is not allowed for field \`${c.field}\``;
    const nonEmpty = c.values.every((v) => v.trim() !== "");
    const countOk = nonEmpty && ARITY[c.op](c.values.length);
    if (!countOk) return `operator \`${c.op}\` on \`${c.field}\` has invalid values`;
    if (f.kind === "number" && !c.values.every((v) => parseFilterNumber(v) !== null)) return `number filter \`${c.field}\` has a non-numeric value`;
    if (f.kind === "date" && !c.values.every((v) => ISO.test(v.trim()))) return `date filter \`${c.field}\` requires ISO YYYY-MM-DD values`;
    if (f.kind === "bool" && !c.values.every((v) => parseFilterBool(v) !== null)) return `bool filter \`${c.field}\` requires boolean values`;
  }
  return void 0;
}
function filterStateKeys(o) {
  const name = typeof o["name"] === "string" ? o["name"] : "";
  if (!name) return [];
  const keys = [name, `${name}.query`];
  if (Array.isArray(o["fields"])) {
    for (const f of o["fields"]) {
      if (isRec3(f) && typeof f["id"] === "string" && f["id"]) {
        keys.push(`${name}.${f["id"]}`, `${name}.${f["id"]}.op`);
      }
    }
  }
  return keys;
}
function filterStateEntries(name, fields, active, query) {
  const out = {
    [name]: active.length > 0 ? active.length : null,
    [`${name}.query`]: query ? query : null
  };
  for (const f of fields) {
    const clause = active.find((c) => c.field === f.id);
    out[`${name}.${f.id}.op`] = clause ? clause.op : null;
    if (!clause) {
      out[`${name}.${f.id}`] = null;
    } else if (f.kind === "bool") {
      out[`${name}.${f.id}`] = parseFilterBool(clause.values[0] ?? "");
    } else if (f.kind === "number" && clause.values.length === 1) {
      const n = parseFilterNumber(clause.values[0] ?? "");
      out[`${name}.${f.id}`] = n !== null ? n : clause.values.join(",");
    } else {
      out[`${name}.${f.id}`] = clause.values.join(",");
    }
  }
  return out;
}
function readStoredFilters(raw) {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) && v.every(isClause) ? v : null;
  } catch {
    return null;
  }
}
function filterFallback(f) {
  const parts = [];
  for (const c of f.active ?? []) {
    const field2 = f.fields.find((x) => x.id === c.field);
    if (!field2) continue;
    const [short] = formatClauseValues(field2, c, false);
    parts.push(`${field2.label} ${opLabel(c.op)} ${short}`);
  }
  const subtitle = parts.length ? parts.join(" \xB7 ") : f.count ?? void 0;
  return subtitle !== void 0 ? { title: "Filters", subtitle } : { title: "Filters" };
}

// src/core/kind/face.ts
var kook = { name: "kook", left: "(", right: ")", eye: "\xB0", mouth: "v" };
var masks = [
  kook,
  { name: "owo", left: "|", right: "|", eye: "o", mouth: "w" },
  { name: "zap", left: "<", right: ">", eye: "0", mouth: "_" },
  { name: "tin", left: "/", right: "\\", eye: "o", mouth: "-" },
  { name: "bit", left: "[", right: "]", eye: "o", mouth: "_" },
  { name: "dj", left: "d", right: "b", eye: "\xB7", mouth: "_" },
  { name: "moss", left: "{", right: "}", eye: "\u2022", mouth: "." },
  { name: "cat", left: "=", right: "=", eye: "o", mouth: "." }
];
var faceStates = ["idle", "working", "done", "needs", "fail"];
var fnv = (seed) => {
  let h = 2166136261;
  for (const b of new TextEncoder().encode(seed)) h = Math.imul(h ^ b, 16777619) >>> 0;
  return h;
};
var mask = (name, seed) => masks.find((m) => m.name === name) ?? masks[fnv(seed) % masks.length] ?? kook;
var faceName = (face2, seed) => mask(face2, seed).name;
var faceState = (state) => state === "merged" ? "done" : faceStates.find((s) => s === state) ?? "idle";
function faceFrames(face2, seed, state) {
  const m = mask(face2, seed);
  const at2 = (eye, mouth, left = m.left, right = m.right) => `${left}${eye}${mouth}${eye}${right}`;
  switch (state) {
    case "working":
      return ["-", "\\", "|", "/", "-", "\\", "|", "/"].map((s, i) => at2(i < 4 ? m.eye : "\xB0", s));
    case "done":
      return [at2("^", m.mouth), at2("^", "v", "\\", "/"), at2("^", m.mouth), at2("^", "v", "\\", "/"), at2("^", m.mouth)];
    case "needs":
      return [at2("O", "o", "!"), at2("O", "o", m.left, "!"), at2("O", "o"), at2("O", "o", "!")];
    case "fail":
      return [at2("x", m.mouth), at2("x", ".")];
    case "idle":
      return [at2(m.eye, m.mouth), at2("-", m.mouth), at2(m.eye, m.mouth), at2("-", m.mouth), at2(m.eye, m.mouth), at2(".", m.mouth)];
  }
}

// src/core/kind/keyrow.ts
var keyrowKeys = [
  ["esc", "esc"],
  ["tab", "tab"],
  ["ctrl", "ctrl"],
  ["\u2190", "left"],
  ["\u2191", "up"],
  ["\u2193", "down"],
  ["\u2192", "right"],
  ["/", "/"],
  ["|", "|"],
  ["~", "~"],
  ["-", "-"]
];

// src/core/kind/form.ts
var formColumns = (b) => (b.columns ?? 0) > 1 ? b.columns ?? 0 : 0;
var formFields = (b) => [...b.fields ?? [], ...(b.groups ?? []).flatMap((g) => g.fields)];
var groupKey = (g) => g.id ? g.id : g.label;
function groupCheck(g, read2, hidden) {
  const toggles = g.fields.filter((f) => f.type === "toggle" && !hidden?.has(f.name));
  if (!toggles.length) return null;
  const on = toggles.filter(read2).length;
  if (on === toggles.length) return "all";
  return on > 0 ? "some" : "none";
}
function groupPatch(g, next, hidden, disabled) {
  const out = {};
  for (const f of g.fields) {
    if (f.type === "toggle" && !hidden?.has(f.name) && !disabled?.has(f.name)) out[f.name] = next;
  }
  return out;
}

// src/core/kind/numpad.ts
var padKeys = [
  ["7", "7", null],
  ["8", "8", null],
  ["9", "9", null],
  ["undo", null, "padUndo"],
  ["4", "4", null],
  ["5", "5", null],
  ["6", "6", null],
  ["-", "\u2212", "padMinus"],
  ["1", "1", null],
  ["2", "2", null],
  ["3", "3", null],
  [".", ".", "padPoint"],
  ["0", "0", null],
  ["next", null, "padNext"]
];
var takesNumpad = (f) => f.type === "number" || f.type === "text" && f.keyboard === "number" && f.lines == null && f.code == null && f.currency == null;
var padFields = (b) => b.numpad ? formFields(b).filter(takesNumpad) : [];
function padTyped(value2, key) {
  if (key === "-") return value2.startsWith("-") ? value2.slice(1) : `-${value2}`;
  const sign = value2.startsWith("-") ? "-" : "";
  const digits = value2.slice(sign.length);
  if (key === ".") return digits.includes(".") ? value2 : `${sign}${digits || "0"}.`;
  return `${sign}${digits === "0" ? "" : digits}${key}`;
}
function padNext(values2, at2) {
  for (let k = 1; k <= values2.length; k++) {
    const i = (at2 + k) % values2.length;
    if (i !== at2 && !(values2[i] ?? "").trim()) return i;
  }
  return null;
}

// src/gen/shapes.ts
var kinds = {
  "alert": "Alert",
  "boxplot": "Boxplot",
  "button": "Button",
  "card": "Card",
  "carousel": "Carousel",
  "chart": "Chart",
  "chips": "Choice",
  "choice": "Choice",
  "command": "Command",
  "composer": "Composer",
  "config": "Form",
  "diagram": "Diagram",
  "diff": "Diff",
  "editor": "Editor",
  "face": "Face",
  "filter": "Filter",
  "form": "Form",
  "gauge": "Gauge",
  "glance": "Glance",
  "heat": "Heat",
  "hero": "Hero",
  "hover_card": "HoverCard",
  "images": "Images",
  "import": "Import",
  "island": "Island",
  "keyrow": "Keyrow",
  "lines": "Lines",
  "list": "List",
  "media": "Media",
  "message": "Message",
  "modal": "Modal",
  "nav": "Nav",
  "pages": "Pages",
  "pagination": "Pagination",
  "plot": "Plot",
  "prose": "Text",
  "row": "Row",
  "run": "Run",
  "scene": "Scene",
  "screen": "Screen",
  "secret": "Secret",
  "section": "Section",
  "sheet": "Modal",
  "sidebar": "Nav",
  "skeleton": "Skeleton",
  "stat": "Stat",
  "steps": "Steps",
  "table": "Table",
  "terminal": "Terminal",
  "text": "Text",
  "timeline": "Timeline",
  "toast": "Toast",
  "tokens": "Tokens",
  "tool": "Tool",
  "toolbar": "Toolbar",
  "tree": "Tree",
  "web": "Web"
};
var defs = {
  "Accept": {
    "anyOf": [
      {
        "enum": [
          "image",
          "pdf",
          "sheet"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Accessory": {
    "anyOf": [
      {
        "enum": [
          "chevron",
          "none"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Act": {
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "confirm": {
        "anyOf": [
          {
            "$ref": "#/$defs/Confirm"
          },
          {
            "type": "null"
          }
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "form": {
        "type": [
          "string",
          "null"
        ]
      },
      "haptic": {
        "anyOf": [
          {
            "$ref": "#/$defs/Haptic"
          },
          {
            "type": "null"
          }
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "kbd": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "pressed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/ButtonStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "Activity": {
    "properties": {
      "phrase": {
        "type": "string"
      },
      "shimmer": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "since": {
        "type": "string"
      }
    },
    "required": [
      "phrase",
      "since"
    ],
    "type": "object"
  },
  "Affix": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "$ref": "#/$defs/AffixPart"
      }
    ]
  },
  "AffixPart": {
    "properties": {
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "kbd": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "text": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "Alert": {
    "additionalProperties": true,
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "body": {
        "type": [
          "string",
          "null"
        ]
      },
      "dismiss": {
        "anyOf": [
          {
            "$ref": "#/$defs/AlertDismiss"
          },
          {
            "type": "null"
          }
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/AlertTone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "AlertDismiss": {
    "anyOf": [
      {
        "type": "boolean"
      },
      {
        "type": "string"
      }
    ]
  },
  "AlertTone": {
    "anyOf": [
      {
        "enum": [
          "info",
          "ok",
          "warn",
          "bad"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Align": {
    "anyOf": [
      {
        "enum": [
          "start",
          "end"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "AppBlock": {
    "additionalProperties": true,
    "properties": {
      "fallback": {
        "anyOf": [
          {
            "$ref": "#/$defs/Fallback"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "type": {
        "not": {
          "enum": [
            "screen",
            "modal",
            "sheet",
            "section",
            "list",
            "row",
            "card",
            "choice",
            "form",
            "config",
            "secret",
            "run",
            "button",
            "chips",
            "stat",
            "text",
            "images",
            "web",
            "diff",
            "editor",
            "scene",
            "diagram",
            "composer",
            "lines",
            "prose",
            "hero",
            "media",
            "nav",
            "sidebar",
            "island",
            "table",
            "steps",
            "chart",
            "toast",
            "pages",
            "timeline",
            "import",
            "message",
            "tool",
            "boxplot",
            "heat",
            "plot",
            "glance",
            "gauge",
            "terminal",
            "face",
            "keyrow",
            "tokens",
            "alert",
            "filter",
            "skeleton",
            "pagination",
            "tree",
            "command",
            "carousel",
            "toolbar",
            "hover_card"
          ]
        },
        "type": "string"
      }
    },
    "required": [
      "type"
    ],
    "type": "object"
  },
  "Attachment": {
    "properties": {
      "name": {
        "type": "string"
      },
      "src": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "$ref": "#/$defs/Tap"
      }
    },
    "required": [
      "name",
      "tap"
    ],
    "type": "object"
  },
  "Autosave": {
    "properties": {
      "action": {
        "type": "string"
      },
      "state": {
        "anyOf": [
          {
            "$ref": "#/$defs/SaveState"
          },
          {
            "type": "null"
          }
        ]
      },
      "version": {
        "type": [
          "string",
          "null"
        ]
      },
      "wait": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "action"
    ],
    "type": "object"
  },
  "AxisScale": {
    "anyOf": [
      {
        "enum": [
          "number",
          "time"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "BackdropFrames": {
    "properties": {
      "blink": {
        "type": [
          "string",
          "null"
        ]
      },
      "faces": {
        "anyOf": [
          {
            "$ref": "#/$defs/Facing"
          },
          {
            "type": "null"
          }
        ]
      },
      "looks": {
        "items": {
          "$ref": "#/$defs/BackdropLook"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "rest": {
        "type": "string"
      }
    },
    "required": [
      "rest"
    ],
    "type": "object"
  },
  "BackdropItem": {
    "properties": {
      "at": {
        "$ref": "#/$defs/BackdropSpot"
      },
      "compact": {
        "anyOf": [
          {
            "$ref": "#/$defs/BackdropSpot"
          },
          {
            "type": "null"
          }
        ]
      },
      "depth": {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      },
      "image": {
        "$ref": "#/$defs/BackdropFrames"
      },
      "land": {
        "anyOf": [
          {
            "$ref": "#/$defs/BackdropLand"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "image",
      "at",
      "depth"
    ],
    "type": "object"
  },
  "BackdropLand": {
    "properties": {
      "on": {
        "type": "string"
      },
      "x": {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      }
    },
    "required": [
      "on",
      "x"
    ],
    "type": "object"
  },
  "BackdropLayer": {
    "properties": {
      "items": {
        "items": {
          "$ref": "#/$defs/BackdropItem"
        },
        "type": "array"
      },
      "label": {
        "type": "string"
      }
    },
    "required": [
      "label",
      "items"
    ],
    "type": "object"
  },
  "BackdropLook": {
    "properties": {
      "src": {
        "type": "string"
      },
      "toward": {
        "$ref": "#/$defs/Toward"
      }
    },
    "required": [
      "toward",
      "src"
    ],
    "type": "object"
  },
  "BackdropSpot": {
    "properties": {
      "x": {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      },
      "y": {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      }
    },
    "required": [
      "x",
      "y"
    ],
    "type": "object"
  },
  "Band": {
    "properties": {
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "header": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "rows": {
        "items": {
          "$ref": "#/$defs/SceneRow"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "type": {
        "type": "string"
      }
    },
    "required": [
      "type",
      "id"
    ],
    "type": "object"
  },
  "Bar": {
    "properties": {
      "label": {
        "type": "string"
      },
      "sub": {
        "type": [
          "string",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      }
    },
    "required": [
      "label",
      "value"
    ],
    "type": "object"
  },
  "BarSeries": {
    "anyOf": [
      {
        "$ref": "#/$defs/SeriesColour"
      },
      {
        "items": {
          "$ref": "#/$defs/SeriesColour"
        },
        "type": "array"
      }
    ]
  },
  "BarToken": {
    "properties": {
      "avatar": {
        "type": [
          "string",
          "null"
        ]
      },
      "color": {
        "anyOf": [
          {
            "$ref": "#/$defs/SeriesColour"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": "string"
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "name"
    ],
    "type": "object"
  },
  "Block": {
    "anyOf": [
      {
        "$ref": "#/$defs/Screen",
        "properties": {
          "type": {
            "const": "screen",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Modal",
        "properties": {
          "type": {
            "const": "modal",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Modal",
        "properties": {
          "type": {
            "const": "sheet",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Section",
        "properties": {
          "type": {
            "const": "section",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/List",
        "properties": {
          "type": {
            "const": "list",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Row",
        "properties": {
          "type": {
            "const": "row",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Card",
        "properties": {
          "type": {
            "const": "card",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Choice",
        "properties": {
          "type": {
            "const": "choice",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Form",
        "properties": {
          "type": {
            "const": "form",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Form",
        "properties": {
          "type": {
            "const": "config",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Secret",
        "properties": {
          "type": {
            "const": "secret",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Run",
        "properties": {
          "type": {
            "const": "run",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Button",
        "properties": {
          "type": {
            "const": "button",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Choice",
        "properties": {
          "type": {
            "const": "chips",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Stat",
        "properties": {
          "type": {
            "const": "stat",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Text",
        "properties": {
          "type": {
            "const": "text",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Images",
        "properties": {
          "type": {
            "const": "images",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Web",
        "properties": {
          "type": {
            "const": "web",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Diff",
        "properties": {
          "type": {
            "const": "diff",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Editor",
        "properties": {
          "type": {
            "const": "editor",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Scene",
        "properties": {
          "type": {
            "const": "scene",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Diagram",
        "properties": {
          "type": {
            "const": "diagram",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Composer",
        "properties": {
          "type": {
            "const": "composer",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Lines",
        "properties": {
          "type": {
            "const": "lines",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Text",
        "properties": {
          "type": {
            "const": "prose",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Hero",
        "properties": {
          "type": {
            "const": "hero",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Media",
        "properties": {
          "type": {
            "const": "media",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Nav",
        "properties": {
          "type": {
            "const": "nav",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Nav",
        "properties": {
          "type": {
            "const": "sidebar",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Island",
        "properties": {
          "type": {
            "const": "island",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Table",
        "properties": {
          "type": {
            "const": "table",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Steps",
        "properties": {
          "type": {
            "const": "steps",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Chart",
        "properties": {
          "type": {
            "const": "chart",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Toast",
        "properties": {
          "type": {
            "const": "toast",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Pages",
        "properties": {
          "type": {
            "const": "pages",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Timeline",
        "properties": {
          "type": {
            "const": "timeline",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Import",
        "properties": {
          "type": {
            "const": "import",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Message",
        "properties": {
          "type": {
            "const": "message",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Tool",
        "properties": {
          "type": {
            "const": "tool",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Boxplot",
        "properties": {
          "type": {
            "const": "boxplot",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Heat",
        "properties": {
          "type": {
            "const": "heat",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Plot",
        "properties": {
          "type": {
            "const": "plot",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Glance",
        "properties": {
          "type": {
            "const": "glance",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Gauge",
        "properties": {
          "type": {
            "const": "gauge",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Terminal",
        "properties": {
          "type": {
            "const": "terminal",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Face",
        "properties": {
          "type": {
            "const": "face",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Keyrow",
        "properties": {
          "type": {
            "const": "keyrow",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Tokens",
        "properties": {
          "type": {
            "const": "tokens",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Alert",
        "properties": {
          "type": {
            "const": "alert",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Filter",
        "properties": {
          "type": {
            "const": "filter",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Skeleton",
        "properties": {
          "type": {
            "const": "skeleton",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Pagination",
        "properties": {
          "type": {
            "const": "pagination",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Tree",
        "properties": {
          "type": {
            "const": "tree",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Command",
        "properties": {
          "type": {
            "const": "command",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Carousel",
        "properties": {
          "type": {
            "const": "carousel",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Toolbar",
        "properties": {
          "type": {
            "const": "toolbar",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/HoverCard",
        "properties": {
          "type": {
            "const": "hover_card",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/AppBlock"
      }
    ]
  },
  "Bound": {
    "properties": {
      "get": {
        "type": "string"
      }
    },
    "required": [
      "get"
    ],
    "type": "object"
  },
  "Boxplot": {
    "additionalProperties": true,
    "properties": {
      "axis": {
        "type": "string"
      },
      "boxes": {
        "items": {
          "$ref": "#/$defs/PlotBox"
        },
        "type": "array"
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "selected": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "title",
      "axis",
      "boxes"
    ],
    "type": "object"
  },
  "BulkAction": {
    "properties": {
      "action": {
        "type": "string"
      },
      "bad": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "label": {
        "type": "string"
      }
    },
    "required": [
      "action",
      "label"
    ],
    "type": "object"
  },
  "Button": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "confirm": {
        "anyOf": [
          {
            "$ref": "#/$defs/Confirm"
          },
          {
            "type": "null"
          }
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "form": {
        "type": [
          "string",
          "null"
        ]
      },
      "group": {
        "type": [
          "string",
          "null"
        ]
      },
      "hint": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon_only": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "kbd": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "pressed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/ButtonStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "ButtonStyle": {
    "anyOf": [
      {
        "enum": [
          "primary",
          "plain",
          "destructive"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ButtonsAt": {
    "anyOf": [
      {
        "enum": [
          "footer",
          "header"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Card": {
    "additionalProperties": true,
    "properties": {
      "avatars": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "badges": {
        "items": {
          "$ref": "#/$defs/Chip"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "buttons": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "buttons_at": {
        "anyOf": [
          {
            "$ref": "#/$defs/ButtonsAt"
          },
          {
            "type": "null"
          }
        ]
      },
      "buttons_joined": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "color": {
        "type": [
          "string",
          "null"
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "dot": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "fold": {
        "anyOf": [
          {
            "$ref": "#/$defs/Fold"
          },
          {
            "type": "null"
          }
        ]
      },
      "front": {
        "anyOf": [
          {
            "$ref": "#/$defs/Block"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "kind": {
        "anyOf": [
          {
            "$ref": "#/$defs/CardKind"
          },
          {
            "type": "null"
          }
        ]
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "meta": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      },
      "push": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "anyOf": [
          {
            "$ref": "#/$defs/Toned"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "CardKind": {
    "anyOf": [
      {
        "enum": [
          "ask",
          "run",
          "secret",
          "config",
          "proposal"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Carousel": {
    "additionalProperties": true,
    "properties": {
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": "array"
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "indicators": {
        "anyOf": [
          {
            "$ref": "#/$defs/CarouselIndicator"
          },
          {
            "type": "null"
          }
        ]
      },
      "item_width": {
        "anyOf": [
          {
            "$ref": "#/$defs/CarouselWidth"
          },
          {
            "type": "null"
          }
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "peek": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "blocks"
    ],
    "type": "object"
  },
  "CarouselIndicator": {
    "anyOf": [
      {
        "enum": [
          "none",
          "dots",
          "counter"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "CarouselWidth": {
    "anyOf": [
      {
        "enum": [
          "compact",
          "medium",
          "wide",
          "full"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "CascaderField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "change_on_select": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "clear": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "options": {
        "items": {
          "$ref": "#/$defs/CascaderOption"
        },
        "type": "array"
      },
      "path_separator": {
        "type": [
          "string",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "search": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name",
      "options"
    ],
    "type": "object"
  },
  "CascaderOption": {
    "properties": {
      "children": {
        "items": {
          "$ref": "#/$defs/CascaderOption"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "disabled": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "value": {
        "type": "string"
      }
    },
    "required": [
      "value",
      "label"
    ],
    "type": "object"
  },
  "Cell": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "type": "number"
      },
      {
        "items": {
          "type": "number"
        },
        "type": "array"
      },
      {
        "$ref": "#/$defs/Label"
      },
      {
        "type": "boolean"
      },
      {
        "$ref": "#/$defs/Act"
      },
      {
        "$ref": "#/$defs/DressedCell"
      }
    ]
  },
  "CellAlign": {
    "anyOf": [
      {
        "enum": [
          "auto",
          "start",
          "center",
          "end"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "CellBadge": {
    "properties": {
      "hint": {
        "type": [
          "string",
          "null"
        ]
      },
      "text": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "text"
    ],
    "type": "object"
  },
  "CellValue": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "type": "number"
      },
      {
        "items": {
          "type": "number"
        },
        "type": "array"
      },
      {
        "$ref": "#/$defs/Label"
      },
      {
        "type": "boolean"
      },
      {
        "$ref": "#/$defs/Act"
      }
    ]
  },
  "Chart": {
    "anyOf": [
      {
        "$ref": "#/$defs/Plot",
        "properties": {
          "chart": {
            "const": "plot",
            "type": "string"
          }
        },
        "required": [
          "chart"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Boxplot",
        "properties": {
          "chart": {
            "const": "box",
            "type": "string"
          }
        },
        "required": [
          "chart"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Heat",
        "properties": {
          "chart": {
            "const": "heat",
            "type": "string"
          }
        },
        "required": [
          "chart"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Named"
      }
    ]
  },
  "ChartFormat": {
    "anyOf": [
      {
        "enum": [
          "count",
          "money",
          "percent"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ChartKind": {
    "anyOf": [
      {
        "enum": [
          "bar",
          "stacked",
          "line",
          "combo",
          "donut"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Check": {
    "properties": {
      "ok": {
        "$ref": "#/$defs/Expr"
      },
      "say": {
        "type": "string"
      }
    },
    "required": [
      "ok",
      "say"
    ],
    "type": "object"
  },
  "Chip": {
    "properties": {
      "color": {
        "type": [
          "string",
          "null"
        ]
      },
      "glyph": {
        "type": [
          "string",
          "null"
        ]
      },
      "mono": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "popover": {
        "anyOf": [
          {
            "$ref": "#/$defs/Popover"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "text": {
        "$ref": "#/$defs/Shown"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "text"
    ],
    "type": "object"
  },
  "Choice": {
    "additionalProperties": true,
    "properties": {
      "across": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/ChoiceDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "layout": {
        "anyOf": [
          {
            "$ref": "#/$defs/ChoiceLayout"
          },
          {
            "type": "null"
          }
        ]
      },
      "mode": {
        "anyOf": [
          {
            "$ref": "#/$defs/ChoiceMode"
          },
          {
            "type": "null"
          }
        ]
      },
      "multi": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "name": {
        "type": [
          "string",
          "null"
        ]
      },
      "options": {
        "items": {
          "$ref": "#/$defs/ChoiceOption"
        },
        "type": "array"
      },
      "other": {
        "anyOf": [
          {
            "$ref": "#/$defs/Other"
          },
          {
            "type": "null"
          }
        ]
      },
      "question": {
        "type": [
          "string",
          "null"
        ]
      },
      "recommended": {
        "type": [
          "string",
          "null"
        ]
      },
      "selected": {
        "anyOf": [
          {
            "$ref": "#/$defs/Picked"
          },
          {
            "type": "null"
          }
        ]
      },
      "settled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Settled"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/ChoiceStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "options"
    ],
    "type": "object"
  },
  "ChoiceDefault": {
    "properties": {
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "until": {
        "type": "string"
      },
      "value": {
        "type": "string"
      }
    },
    "required": [
      "value",
      "until"
    ],
    "type": "object"
  },
  "ChoiceLayout": {
    "anyOf": [
      {
        "enum": [
          "cards",
          "chips"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ChoiceMode": {
    "anyOf": [
      {
        "enum": [
          "send",
          "fill"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ChoiceOption": {
    "properties": {
      "acts": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "confirm": {
        "anyOf": [
          {
            "$ref": "#/$defs/Confirm"
          },
          {
            "type": "null"
          }
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "image": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "muted": {
        "anyOf": [
          {
            "$ref": "#/$defs/Muted"
          },
          {
            "type": "null"
          }
        ]
      },
      "src": {
        "type": [
          "string",
          "null"
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "type": "string"
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "value",
      "label"
    ],
    "type": "object"
  },
  "ChoiceStyle": {
    "anyOf": [
      {
        "enum": [
          "follow_up"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ColourField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "palette": {
        "items": {
          "$ref": "#/$defs/SeriesHue"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/SeriesHue"
          },
          {
            "type": "null"
          }
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Column": {
    "properties": {
      "align": {
        "anyOf": [
          {
            "$ref": "#/$defs/Align"
          },
          {
            "type": "null"
          }
        ]
      },
      "currency": {
        "type": [
          "string",
          "null"
        ]
      },
      "digits": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "edit": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "era": {
        "anyOf": [
          {
            "$ref": "#/$defs/Era"
          },
          {
            "type": "null"
          }
        ]
      },
      "facet": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "fill": {
        "anyOf": [
          {
            "$ref": "#/$defs/ColumnFill"
          },
          {
            "type": "null"
          }
        ]
      },
      "hide": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "highlight": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "kind": {
        "$ref": "#/$defs/ColumnKind"
      },
      "label": {
        "type": "string"
      },
      "max": {
        "type": [
          "number",
          "null"
        ]
      },
      "options": {
        "items": {
          "$ref": "#/$defs/PickOption"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "phone": {
        "anyOf": [
          {
            "$ref": "#/$defs/PhonePart"
          },
          {
            "type": "null"
          }
        ]
      },
      "pin": {
        "anyOf": [
          {
            "$ref": "#/$defs/Align"
          },
          {
            "type": "null"
          }
        ]
      },
      "sort": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "total": {
        "anyOf": [
          {
            "$ref": "#/$defs/Total"
          },
          {
            "type": "null"
          }
        ]
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      },
      "width": {
        "maximum": 65535,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "id",
      "label",
      "kind"
    ],
    "type": "object"
  },
  "ColumnBand": {
    "properties": {
      "columns": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "label": {
        "type": "string"
      }
    },
    "required": [
      "label",
      "columns"
    ],
    "type": "object"
  },
  "ColumnFill": {
    "anyOf": [
      {
        "type": "boolean"
      },
      {
        "$ref": "#/$defs/FillScope"
      }
    ]
  },
  "ColumnKind": {
    "anyOf": [
      {
        "enum": [
          "text",
          "number",
          "money",
          "date",
          "tone",
          "bar",
          "spark",
          "check",
          "pick",
          "act"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Command": {
    "additionalProperties": true,
    "properties": {
      "empty": {
        "anyOf": [
          {
            "$ref": "#/$defs/EmptyState"
          },
          {
            "type": "null"
          }
        ]
      },
      "footer": {
        "items": {
          "$ref": "#/$defs/CommandHint"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "groups": {
        "items": {
          "$ref": "#/$defs/CommandGroup"
        },
        "type": "array"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "query": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "groups"
    ],
    "type": "object"
  },
  "CommandGroup": {
    "properties": {
      "heading": {
        "type": [
          "string",
          "null"
        ]
      },
      "items": {
        "items": {
          "$ref": "#/$defs/CommandItem"
        },
        "type": "array"
      }
    },
    "required": [
      "items"
    ],
    "type": "object"
  },
  "CommandHint": {
    "properties": {
      "kbd": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "label": {
        "type": "string"
      }
    },
    "required": [
      "kbd",
      "label"
    ],
    "type": "object"
  },
  "CommandItem": {
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "disabled": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "keywords": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "shortcut": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "id",
      "label"
    ],
    "type": "object"
  },
  "Composer": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": "string"
      },
      "acts": {
        "additionalProperties": {
          "type": "string"
        },
        "type": [
          "object",
          "null"
        ]
      },
      "add": {
        "anyOf": [
          {
            "$ref": "#/$defs/Act"
          },
          {
            "type": "null"
          }
        ]
      },
      "caret": {
        "anyOf": [
          {
            "$ref": "#/$defs/SeriesColour"
          },
          {
            "type": "null"
          }
        ]
      },
      "chips": {
        "items": {
          "$ref": "#/$defs/ComposerChip"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "dictating": {
        "anyOf": [
          {
            "$ref": "#/$defs/Dictating"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "look": {
        "anyOf": [
          {
            "$ref": "#/$defs/ComposerLook"
          },
          {
            "type": "null"
          }
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "queued": {
        "items": {
          "$ref": "#/$defs/Queued"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      },
      "working": {
        "anyOf": [
          {
            "$ref": "#/$defs/Working"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "action"
    ],
    "type": "object"
  },
  "ComposerChip": {
    "properties": {
      "all": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "cur": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "name",
      "all"
    ],
    "type": "object"
  },
  "ComposerLook": {
    "anyOf": [
      {
        "enum": [
          "box",
          "pill"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Confirm": {
    "properties": {
      "destructive": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "message": {
        "type": [
          "string",
          "null"
        ]
      },
      "ok": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "CursorShape": {
    "anyOf": [
      {
        "enum": [
          "block",
          "bar",
          "underline"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "CustomPreset": {
    "properties": {
      "label": {
        "type": "string"
      },
      "value": {
        "type": "string"
      }
    },
    "required": [
      "label",
      "value"
    ],
    "type": "object"
  },
  "DateField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "max": {
        "type": [
          "string",
          "null"
        ]
      },
      "min": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "presets": {
        "items": {
          "$ref": "#/$defs/DatePreset"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "range": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "today": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "DatePreset": {
    "anyOf": [
      {
        "$ref": "#/$defs/DatePresetToken"
      },
      {
        "$ref": "#/$defs/CustomPreset"
      }
    ]
  },
  "DatePresetToken": {
    "anyOf": [
      {
        "enum": [
          "today",
          "yesterday",
          "last-7-days",
          "last-30-days",
          "this-month",
          "last-month",
          "this-quarter"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Density": {
    "anyOf": [
      {
        "enum": [
          "default",
          "compact"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Diagram": {
    "additionalProperties": true,
    "properties": {
      "counts": {
        "additionalProperties": {
          "type": "number"
        },
        "type": [
          "object",
          "null"
        ]
      },
      "edges": {
        "items": {
          "$ref": "#/$defs/DiagramEdge"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "layout": {
        "anyOf": [
          {
            "$ref": "#/$defs/DiagramLayout"
          },
          {
            "type": "null"
          }
        ]
      },
      "nodes": {
        "anyOf": [
          {
            "$ref": "#/$defs/Nodes"
          },
          {
            "type": "null"
          }
        ]
      },
      "selected": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "source": {
        "type": "string"
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "source"
    ],
    "type": "object"
  },
  "DiagramEdge": {
    "properties": {
      "from": {
        "type": "string"
      },
      "to": {
        "type": "string"
      }
    },
    "required": [
      "from",
      "to"
    ],
    "type": "object"
  },
  "DiagramLayout": {
    "anyOf": [
      {
        "enum": [
          "states",
          "layers"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Dictating": {
    "properties": {
      "heard": {
        "type": [
          "string",
          "null"
        ]
      },
      "level": {
        "type": [
          "number",
          "null"
        ]
      },
      "send": {
        "type": "string"
      },
      "stop": {
        "type": "string"
      }
    },
    "required": [
      "stop",
      "send"
    ],
    "type": "object"
  },
  "Diff": {
    "additionalProperties": true,
    "properties": {
      "added": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "file": {
        "type": "string"
      },
      "folded": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "from": {
        "type": [
          "string",
          "null"
        ]
      },
      "hunks": {
        "items": {
          "$ref": "#/$defs/Hunk"
        },
        "type": "array"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "removed": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "status": {
        "anyOf": [
          {
            "$ref": "#/$defs/DiffStatus"
          },
          {
            "type": "null"
          }
        ]
      },
      "summary": {
        "type": [
          "string",
          "null"
        ]
      },
      "trimmed": {
        "anyOf": [
          {
            "$ref": "#/$defs/DiffTrim"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "file",
      "hunks"
    ],
    "type": "object"
  },
  "DiffStatus": {
    "anyOf": [
      {
        "enum": [
          "modified",
          "added",
          "deleted",
          "renamed",
          "binary"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "DiffTrim": {
    "anyOf": [
      {
        "enum": [
          "lockfile",
          "generated",
          "too-big"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "DressedCell": {
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/CellBadge"
          },
          {
            "type": "null"
          }
        ]
      },
      "sub": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "$ref": "#/$defs/CellValue"
      }
    },
    "required": [
      "value"
    ],
    "type": "object"
  },
  "Editor": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": "string"
      },
      "errors": {
        "items": {
          "$ref": "#/$defs/LineError"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "first": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "text": {
        "type": "string"
      }
    },
    "required": [
      "name",
      "text",
      "action"
    ],
    "type": "object"
  },
  "EmptyState": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "$ref": "#/$defs/RichEmpty"
      }
    ]
  },
  "Era": {
    "anyOf": [
      {
        "enum": [
          "ce",
          "be"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ExportFormat": {
    "anyOf": [
      {
        "enum": [
          "csv",
          "xlsx"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Expr": {
    "anyOf": [
      {
        "additionalProperties": false,
        "properties": {
          "get": {
            "type": "string"
          }
        },
        "required": [
          "get"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "not": {
            "$ref": "#/$defs/Expr"
          }
        },
        "required": [
          "not"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "all": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "type": "array"
          }
        },
        "required": [
          "all"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "any": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "type": "array"
          }
        },
        "required": [
          "any"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "eq": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 2,
            "minItems": 2,
            "type": "array"
          }
        },
        "required": [
          "eq"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "lt": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 2,
            "minItems": 2,
            "type": "array"
          }
        },
        "required": [
          "lt"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "len": {
            "$ref": "#/$defs/Expr"
          }
        },
        "required": [
          "len"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "has": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 2,
            "minItems": 2,
            "type": "array"
          }
        },
        "required": [
          "has"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "is": {
            "$ref": "#/$defs/Match"
          }
        },
        "required": [
          "is"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "add": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 2,
            "minItems": 2,
            "type": "array"
          }
        },
        "required": [
          "add"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "sub": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 2,
            "minItems": 2,
            "type": "array"
          }
        },
        "required": [
          "sub"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "mul": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 2,
            "minItems": 2,
            "type": "array"
          }
        },
        "required": [
          "mul"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "div": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 2,
            "minItems": 2,
            "type": "array"
          }
        },
        "required": [
          "div"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "cat": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "type": "array"
          }
        },
        "required": [
          "cat"
        ],
        "type": "object"
      },
      {
        "additionalProperties": false,
        "properties": {
          "pick": {
            "items": {
              "$ref": "#/$defs/Expr"
            },
            "maxItems": 3,
            "minItems": 3,
            "type": "array"
          }
        },
        "required": [
          "pick"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/Lit"
      }
    ]
  },
  "Face": {
    "additionalProperties": true,
    "properties": {
      "face": {
        "anyOf": [
          {
            "$ref": "#/$defs/FaceName"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "state": {
        "anyOf": [
          {
            "$ref": "#/$defs/LaneState"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "FaceName": {
    "anyOf": [
      {
        "enum": [
          "kook",
          "owo",
          "zap",
          "tin",
          "bit",
          "dj",
          "moss",
          "cat"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Facing": {
    "anyOf": [
      {
        "enum": [
          "left",
          "right"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Fallback": {
    "properties": {
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "Field": {
    "anyOf": [
      {
        "$ref": "#/$defs/TextField",
        "properties": {
          "type": {
            "const": "text",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/ToggleField",
        "properties": {
          "type": {
            "const": "toggle",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/PickerField",
        "properties": {
          "type": {
            "const": "picker",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/SecretField",
        "properties": {
          "type": {
            "const": "secret",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/SearchField",
        "properties": {
          "type": {
            "const": "search",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/UploadField",
        "properties": {
          "type": {
            "const": "upload",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/ScanField",
        "properties": {
          "type": {
            "const": "scan",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/SliderField",
        "properties": {
          "type": {
            "const": "slider",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/TickField",
        "properties": {
          "type": {
            "const": "tick",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/DateField",
        "properties": {
          "type": {
            "const": "date",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/TimeField",
        "properties": {
          "type": {
            "const": "time",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/ColourField",
        "properties": {
          "type": {
            "const": "colour",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/SignatureField",
        "properties": {
          "type": {
            "const": "signature",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/NumberField",
        "properties": {
          "type": {
            "const": "number",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/CascaderField",
        "properties": {
          "type": {
            "const": "cascader",
            "type": "string"
          }
        },
        "required": [
          "type"
        ],
        "type": "object"
      },
      {
        "$ref": "#/$defs/OtherField"
      }
    ]
  },
  "FieldDefault": {
    "anyOf": [
      {
        "$ref": "#/$defs/FieldValue"
      },
      {
        "$ref": "#/$defs/NamedDefault"
      }
    ]
  },
  "FieldGroup": {
    "properties": {
      "fields": {
        "items": {
          "$ref": "#/$defs/Field"
        },
        "type": "array"
      },
      "fold": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionFold"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "meta": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "label",
      "fields"
    ],
    "type": "object"
  },
  "FieldValue": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "type": "number"
      },
      {
        "type": "boolean"
      }
    ]
  },
  "Figure": {
    "properties": {
      "act": {
        "type": [
          "string",
          "null"
        ]
      },
      "avatar": {
        "type": [
          "string",
          "null"
        ]
      },
      "avatars": {
        "items": {
          "$ref": "#/$defs/Person"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "coat": {
        "type": [
          "string",
          "null"
        ]
      },
      "count": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "grow": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "issue": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "limit": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "load": {
        "type": [
          "string",
          "null"
        ]
      },
      "moment": {
        "type": [
          "string",
          "null"
        ]
      },
      "state": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "swatch": {
        "anyOf": [
          {
            "$ref": "#/$defs/Swatch"
          },
          {
            "type": "null"
          }
        ]
      },
      "tile": {
        "anyOf": [
          {
            "$ref": "#/$defs/FigureTile"
          },
          {
            "type": "null"
          }
        ]
      },
      "tool": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "FigureTile": {
    "anyOf": [
      {
        "type": "boolean"
      },
      {
        "$ref": "#/$defs/Tone"
      }
    ]
  },
  "FileLink": {
    "properties": {
      "name": {
        "type": "string"
      },
      "src": {
        "type": "string"
      }
    },
    "required": [
      "name",
      "src"
    ],
    "type": "object"
  },
  "FileRef": {
    "properties": {
      "id": {
        "type": "string"
      },
      "name": {
        "type": [
          "string",
          "null"
        ]
      },
      "src": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "id"
    ],
    "type": "object"
  },
  "FillScope": {
    "anyOf": [
      {
        "enum": [
          "group",
          "all"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Filter": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "active": {
        "items": {
          "$ref": "#/$defs/FilterClause"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "count": {
        "type": [
          "string",
          "null"
        ]
      },
      "fields": {
        "items": {
          "$ref": "#/$defs/FilterField"
        },
        "type": "array"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": [
          "string",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "query": {
        "type": [
          "string",
          "null"
        ]
      },
      "search": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "fields"
    ],
    "type": "object"
  },
  "FilterClause": {
    "properties": {
      "field": {
        "type": "string"
      },
      "op": {
        "$ref": "#/$defs/FilterOp"
      },
      "values": {
        "items": {
          "type": "string"
        },
        "type": "array"
      }
    },
    "required": [
      "field",
      "op",
      "values"
    ],
    "type": "object"
  },
  "FilterField": {
    "properties": {
      "currency": {
        "type": [
          "string",
          "null"
        ]
      },
      "era": {
        "anyOf": [
          {
            "$ref": "#/$defs/Era"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": "string"
      },
      "kind": {
        "$ref": "#/$defs/FilterKind"
      },
      "label": {
        "type": "string"
      },
      "ops": {
        "items": {
          "$ref": "#/$defs/FilterOp"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "options": {
        "items": {
          "$ref": "#/$defs/PickOption"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "id",
      "label",
      "kind"
    ],
    "type": "object"
  },
  "FilterKind": {
    "anyOf": [
      {
        "enum": [
          "pick",
          "text",
          "number",
          "date",
          "bool"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "FilterOp": {
    "anyOf": [
      {
        "enum": [
          "is",
          "is_not",
          "contains",
          "gt",
          "lt",
          "between"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Fold": {
    "properties": {
      "line": {
        "type": "string"
      },
      "main": {
        "anyOf": [
          {
            "$ref": "#/$defs/FoldMain"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "line"
    ],
    "type": "object"
  },
  "FoldMain": {
    "properties": {
      "action": {
        "type": "string"
      },
      "block": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "label",
      "action"
    ],
    "type": "object"
  },
  "Form": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "autosave": {
        "anyOf": [
          {
            "$ref": "#/$defs/Autosave"
          },
          {
            "type": "null"
          }
        ]
      },
      "beside": {
        "anyOf": [
          {
            "$ref": "#/$defs/Act"
          },
          {
            "type": "null"
          }
        ]
      },
      "columns": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "fields": {
        "items": {
          "$ref": "#/$defs/Field"
        },
        "type": "array"
      },
      "groups": {
        "items": {
          "$ref": "#/$defs/FieldGroup"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "inline": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "live": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "more": {
        "type": [
          "string",
          "null"
        ]
      },
      "numpad": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "submit": {
        "anyOf": [
          {
            "$ref": "#/$defs/Submit"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "Gauge": {
    "additionalProperties": true,
    "properties": {
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "marks": {
        "items": {
          "$ref": "#/$defs/GaugeMark"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "sides": {
        "items": {
          "$ref": "#/$defs/GaugeSide"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "title": {
        "type": "string"
      },
      "value": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "GaugeMark": {
    "properties": {
      "at": {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      },
      "label": {
        "type": "string"
      }
    },
    "required": [
      "label",
      "at"
    ],
    "type": "object"
  },
  "GaugeSide": {
    "properties": {
      "label": {
        "type": "string"
      },
      "sub": {
        "type": [
          "string",
          "null"
        ]
      },
      "text": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "Gesture": {
    "properties": {
      "action": {
        "type": "string"
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "action",
      "name"
    ],
    "type": "object"
  },
  "Ghost": {
    "properties": {
      "opacity": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "src": {
        "type": "string"
      }
    },
    "required": [
      "src"
    ],
    "type": "object"
  },
  "Glance": {
    "additionalProperties": true,
    "properties": {
      "expanded": {
        "anyOf": [
          {
            "$ref": "#/$defs/GlanceBody"
          },
          {
            "type": "null"
          }
        ]
      },
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "leading": {
        "anyOf": [
          {
            "$ref": "#/$defs/GlanceSide"
          },
          {
            "type": "null"
          }
        ]
      },
      "medium": {
        "anyOf": [
          {
            "$ref": "#/$defs/GlanceBody"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "small": {
        "anyOf": [
          {
            "$ref": "#/$defs/GlanceBody"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "trailing": {
        "anyOf": [
          {
            "$ref": "#/$defs/GlanceSide"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "GlanceBody": {
    "properties": {
      "acts": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "foot": {
        "type": [
          "string",
          "null"
        ]
      },
      "line": {
        "type": [
          "string",
          "null"
        ]
      },
      "rows": {
        "items": {
          "$ref": "#/$defs/GlanceRow"
        },
        "type": [
          "array",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "GlanceRow": {
    "properties": {
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "GlanceSide": {
    "properties": {
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "text": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "GroupHead": {
    "properties": {
      "label": {
        "type": "string"
      },
      "meta": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "Haptic": {
    "anyOf": [
      {
        "enum": [
          "light",
          "success",
          "warning",
          "heavy"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "HeaderLook": {
    "anyOf": [
      {
        "enum": [
          "bar",
          "floating"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Heat": {
    "additionalProperties": true,
    "properties": {
      "columns": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "edges": {
        "anyOf": [
          {
            "$ref": "#/$defs/HeatEdges"
          },
          {
            "type": "null"
          }
        ]
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "grid": {
        "items": {
          "$ref": "#/$defs/HeatRow"
        },
        "type": "array"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "lang": {
        "type": [
          "string",
          "null"
        ]
      },
      "scale": {
        "anyOf": [
          {
            "$ref": "#/$defs/HeatScale"
          },
          {
            "type": "null"
          }
        ]
      },
      "selected": {
        "anyOf": [
          {
            "$ref": "#/$defs/HeatPick"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/HeatTone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title",
      "columns",
      "grid"
    ],
    "type": "object"
  },
  "HeatCell": {
    "properties": {
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "type": [
          "number",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "HeatEdges": {
    "anyOf": [
      {
        "enum": [
          "steps",
          "ends"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "HeatPick": {
    "properties": {
      "column": {
        "type": "string"
      },
      "row": {
        "type": "string"
      }
    },
    "required": [
      "row",
      "column"
    ],
    "type": "object"
  },
  "HeatRow": {
    "properties": {
      "cells": {
        "items": {
          "$ref": "#/$defs/HeatCell"
        },
        "type": "array"
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "name",
      "cells"
    ],
    "type": "object"
  },
  "HeatScale": {
    "properties": {
      "max": {
        "type": [
          "number",
          "null"
        ]
      },
      "min": {
        "type": [
          "number",
          "null"
        ]
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "HeatTone": {
    "anyOf": [
      {
        "enum": [
          "info",
          "ok",
          "warn",
          "bad",
          "accent",
          "mute"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Hero": {
    "additionalProperties": true,
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "backdrop": {
        "anyOf": [
          {
            "$ref": "#/$defs/BackdropLayer"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "layout": {
        "anyOf": [
          {
            "$ref": "#/$defs/HeroLayout"
          },
          {
            "type": "null"
          }
        ]
      },
      "logo": {
        "type": [
          "string",
          "null"
        ]
      },
      "media": {
        "anyOf": [
          {
            "$ref": "#/$defs/Media"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": "string"
      },
      "wordmark": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "HeroLayout": {
    "anyOf": [
      {
        "enum": [
          "start",
          "center"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "HoverCard": {
    "additionalProperties": true,
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": "array"
      },
      "dismiss": {
        "anyOf": [
          {
            "$ref": "#/$defs/HoverDismiss"
          },
          {
            "type": "null"
          }
        ]
      },
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "open": {
        "anyOf": [
          {
            "$ref": "#/$defs/HoverOpen"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "side": {
        "anyOf": [
          {
            "$ref": "#/$defs/HoverSide"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "anyOf": [
          {
            "$ref": "#/$defs/Toned"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "trigger": {
        "$ref": "#/$defs/Block"
      }
    },
    "required": [
      "trigger",
      "blocks"
    ],
    "type": "object"
  },
  "HoverDismiss": {
    "properties": {
      "after_ms": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "tap_outside": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "HoverOpen": {
    "anyOf": [
      {
        "enum": [
          "hover",
          "tap"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "HoverSide": {
    "anyOf": [
      {
        "enum": [
          "auto",
          "top",
          "bottom",
          "start",
          "end"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Hunk": {
    "properties": {
      "at": {
        "type": "string"
      },
      "lines": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "new": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "old": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "at",
      "lines"
    ],
    "type": "object"
  },
  "Image": {
    "properties": {
      "alt": {
        "type": [
          "string",
          "null"
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "caption": {
        "type": [
          "string",
          "null"
        ]
      },
      "src": {
        "type": "string"
      }
    },
    "required": [
      "src"
    ],
    "type": "object"
  },
  "ImageSize": {
    "anyOf": [
      {
        "enum": [
          "small",
          "large"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Images": {
    "additionalProperties": true,
    "properties": {
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "items": {
        "items": {
          "$ref": "#/$defs/Image"
        },
        "type": "array"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "size": {
        "anyOf": [
          {
            "$ref": "#/$defs/ImageSize"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "items"
    ],
    "type": "object"
  },
  "Import": {
    "additionalProperties": true,
    "properties": {
      "accept": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "columns": {
        "items": {
          "$ref": "#/$defs/ImportColumn"
        },
        "type": "array"
      },
      "done": {
        "anyOf": [
          {
            "$ref": "#/$defs/ImportDone"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "into": {
        "type": [
          "string",
          "null"
        ]
      },
      "mb": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "read": {
        "type": [
          "string",
          "null"
        ]
      },
      "refused": {
        "items": {
          "$ref": "#/$defs/ImportRow"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "sheet": {
        "anyOf": [
          {
            "$ref": "#/$defs/ImportSheet"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "template": {
        "anyOf": [
          {
            "$ref": "#/$defs/FileLink"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "title",
      "columns"
    ],
    "type": "object"
  },
  "ImportColumn": {
    "properties": {
      "key": {
        "type": "string"
      },
      "label": {
        "type": "string"
      },
      "required": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "type": {
        "anyOf": [
          {
            "$ref": "#/$defs/ImportType"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      }
    },
    "required": [
      "key",
      "label"
    ],
    "type": "object"
  },
  "ImportDone": {
    "properties": {
      "count": {
        "minimum": 0,
        "type": "integer"
      },
      "file": {
        "anyOf": [
          {
            "$ref": "#/$defs/FileLink"
          },
          {
            "type": "null"
          }
        ]
      },
      "left": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "count"
    ],
    "type": "object"
  },
  "ImportFile": {
    "properties": {
      "id": {
        "type": "string"
      },
      "name": {
        "type": "string"
      },
      "rows": {
        "minimum": 0,
        "type": "integer"
      },
      "sheet": {
        "type": [
          "string",
          "null"
        ]
      },
      "sheets": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "size": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "id",
      "name",
      "rows"
    ],
    "type": "object"
  },
  "ImportRow": {
    "properties": {
      "bad": {
        "additionalProperties": {
          "type": "string"
        },
        "type": [
          "object",
          "null"
        ]
      },
      "cells": {
        "additionalProperties": {
          "type": "string"
        },
        "type": "object"
      },
      "n": {
        "minimum": 0,
        "type": "integer"
      }
    },
    "required": [
      "n",
      "cells"
    ],
    "type": "object"
  },
  "ImportSheet": {
    "properties": {
      "bad": {
        "items": {
          "$ref": "#/$defs/ImportRow"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "file": {
        "$ref": "#/$defs/ImportFile"
      },
      "headers": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "map": {
        "additionalProperties": {
          "type": "string"
        },
        "type": "object"
      },
      "rows": {
        "items": {
          "$ref": "#/$defs/ImportRow"
        },
        "type": "array"
      }
    },
    "required": [
      "file",
      "headers",
      "map",
      "rows"
    ],
    "type": "object"
  },
  "ImportType": {
    "anyOf": [
      {
        "enum": [
          "text",
          "number",
          "money",
          "date",
          "choice"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Island": {
    "additionalProperties": true,
    "properties": {
      "events": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "fallback": {
        "$ref": "#/$defs/Fallback"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "props": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "size": {
        "anyOf": [
          {
            "$ref": "#/$defs/IslandSize"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "name",
      "fallback"
    ],
    "type": "object"
  },
  "IslandSize": {
    "properties": {
      "aspect": {
        "type": [
          "string",
          "null"
        ]
      },
      "height": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "width": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "Keyboard": {
    "anyOf": [
      {
        "enum": [
          "default",
          "url",
          "number"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Keyrow": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": "string"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "action"
    ],
    "type": "object"
  },
  "Label": {
    "properties": {
      "glyph": {
        "type": [
          "string",
          "null"
        ]
      },
      "hits": {
        "items": {
          "items": {
            "minimum": 0,
            "type": "integer"
          },
          "maxItems": 2,
          "minItems": 2,
          "type": "array"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "mono": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "popover": {
        "anyOf": [
          {
            "$ref": "#/$defs/Popover"
          },
          {
            "type": "null"
          }
        ]
      },
      "text": {
        "$ref": "#/$defs/Shown"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "text"
    ],
    "type": "object"
  },
  "Lane": {
    "properties": {
      "id": {
        "type": "string"
      },
      "since": {
        "type": [
          "string",
          "null"
        ]
      },
      "stage": {
        "type": [
          "string",
          "null"
        ]
      },
      "state": {
        "$ref": "#/$defs/LaneState"
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tool": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "id",
      "title",
      "state"
    ],
    "type": "object"
  },
  "LaneState": {
    "anyOf": [
      {
        "enum": [
          "working",
          "needs",
          "done",
          "idle",
          "fail",
          "merged"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Lang": {
    "anyOf": [
      {
        "enum": [
          "en",
          "th"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "LineError": {
    "properties": {
      "line": {
        "type": "integer"
      },
      "message": {
        "type": "string"
      }
    },
    "required": [
      "line",
      "message"
    ],
    "type": "object"
  },
  "LineItem": {
    "properties": {
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "kind": {
        "anyOf": [
          {
            "$ref": "#/$defs/LineKind"
          },
          {
            "type": "null"
          }
        ]
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "parent": {
        "type": [
          "string",
          "null"
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": "object"
      }
    },
    "required": [
      "id",
      "values"
    ],
    "type": "object"
  },
  "LineKind": {
    "anyOf": [
      {
        "enum": [
          "item",
          "note"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Lines": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "add": {
        "type": [
          "string",
          "null"
        ]
      },
      "autosave": {
        "anyOf": [
          {
            "$ref": "#/$defs/Autosave"
          },
          {
            "type": "null"
          }
        ]
      },
      "balance": {
        "items": {
          "type": "string"
        },
        "maxItems": 2,
        "minItems": 2,
        "type": [
          "array",
          "null"
        ]
      },
      "calc": {
        "additionalProperties": {
          "$ref": "#/$defs/Expr"
        },
        "type": [
          "object",
          "null"
        ]
      },
      "columns": {
        "items": {
          "$ref": "#/$defs/Field"
        },
        "type": "array"
      },
      "detail": {
        "items": {
          "$ref": "#/$defs/Field"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "errors": {
        "items": {
          "$ref": "#/$defs/RowError"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "items": {
        "items": {
          "$ref": "#/$defs/LineItem"
        },
        "type": "array"
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "max": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "min": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "scale": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "submit": {
        "anyOf": [
          {
            "$ref": "#/$defs/Submit"
          },
          {
            "type": "null"
          }
        ]
      },
      "sum": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      }
    },
    "required": [
      "name",
      "columns",
      "items"
    ],
    "type": "object"
  },
  "Link": {
    "properties": {
      "label": {
        "type": "string"
      },
      "tap": {
        "$ref": "#/$defs/Tap"
      }
    },
    "required": [
      "label",
      "tap"
    ],
    "type": "object"
  },
  "List": {
    "additionalProperties": true,
    "properties": {
      "across": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "columns": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "density": {
        "anyOf": [
          {
            "$ref": "#/$defs/Density"
          },
          {
            "type": "null"
          }
        ]
      },
      "empty": {
        "anyOf": [
          {
            "$ref": "#/$defs/EmptyState"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "more": {
        "anyOf": [
          {
            "$ref": "#/$defs/More"
          },
          {
            "type": "null"
          }
        ]
      },
      "reorder": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "rows": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": "array"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/ListStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "virtualize": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "required": [
      "rows"
    ],
    "type": "object"
  },
  "ListStyle": {
    "anyOf": [
      {
        "enum": [
          "feed",
          "pairs",
          "sources"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Lit": {
    "anyOf": [
      {
        "type": "null"
      },
      {
        "type": "boolean"
      },
      {
        "type": "number"
      },
      {
        "type": "string"
      }
    ]
  },
  "Load": {
    "anyOf": [
      {
        "enum": [
          "calm",
          "busy",
          "held"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Locale": {
    "properties": {
      "era": {
        "anyOf": [
          {
            "$ref": "#/$defs/Era"
          },
          {
            "type": "null"
          }
        ]
      },
      "lang": {
        "anyOf": [
          {
            "$ref": "#/$defs/Lang"
          },
          {
            "type": "null"
          }
        ]
      },
      "today": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "Mark": {
    "properties": {
      "at": {
        "items": {
          "type": "number"
        },
        "type": "array"
      },
      "fixed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "group": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "kind": {
        "$ref": "#/$defs/MarkKind"
      },
      "path": {
        "items": {
          "items": {
            "type": "number"
          },
          "type": "array"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "text": {
        "type": [
          "string",
          "null"
        ]
      },
      "to": {
        "items": {
          "type": "number"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "id",
      "kind",
      "at"
    ],
    "type": "object"
  },
  "MarkKind": {
    "anyOf": [
      {
        "enum": [
          "arrow",
          "box",
          "ellipse",
          "text",
          "pin",
          "highlight",
          "line"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "MarkTool": {
    "anyOf": [
      {
        "$ref": "#/$defs/MarkKind"
      },
      {
        "$ref": "#/$defs/NamedTool"
      }
    ]
  },
  "Match": {
    "properties": {
      "pattern": {
        "$ref": "#/$defs/Pattern"
      },
      "value": {
        "$ref": "#/$defs/Expr"
      }
    },
    "required": [
      "value",
      "pattern"
    ],
    "type": "object"
  },
  "Media": {
    "additionalProperties": true,
    "properties": {
      "alt": {
        "type": "string"
      },
      "caption": {
        "type": [
          "string",
          "null"
        ]
      },
      "draw": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "height": {
        "minimum": 0,
        "type": "integer"
      },
      "hint": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "marks": {
        "items": {
          "$ref": "#/$defs/Mark"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "move": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "poster": {
        "type": [
          "string",
          "null"
        ]
      },
      "remove": {
        "anyOf": [
          {
            "$ref": "#/$defs/Removal"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "src": {
        "type": "string"
      },
      "stretch": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "tools": {
        "items": {
          "$ref": "#/$defs/MarkTool"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "video": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "width": {
        "minimum": 0,
        "type": "integer"
      }
    },
    "required": [
      "src",
      "alt",
      "width",
      "height"
    ],
    "type": "object"
  },
  "Message": {
    "additionalProperties": true,
    "properties": {
      "activity": {
        "anyOf": [
          {
            "$ref": "#/$defs/Activity"
          },
          {
            "type": "null"
          }
        ]
      },
      "arriving": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "avatar": {
        "type": [
          "string",
          "null"
        ]
      },
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "color": {
        "anyOf": [
          {
            "$ref": "#/$defs/SeriesColour"
          },
          {
            "type": "null"
          }
        ]
      },
      "files": {
        "items": {
          "$ref": "#/$defs/Attachment"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "look": {
        "anyOf": [
          {
            "$ref": "#/$defs/MessageLook"
          },
          {
            "type": "null"
          }
        ]
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "mood": {
        "anyOf": [
          {
            "$ref": "#/$defs/Mood"
          },
          {
            "type": "null"
          }
        ]
      },
      "name": {
        "type": "string"
      },
      "react": {
        "type": [
          "string",
          "null"
        ]
      },
      "reactions": {
        "items": {
          "$ref": "#/$defs/Reaction"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "role": {
        "$ref": "#/$defs/Role"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "time": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "role",
      "name"
    ],
    "type": "object"
  },
  "MessageLook": {
    "anyOf": [
      {
        "enum": [
          "default",
          "group"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Modal": {
    "additionalProperties": true,
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": "array"
      },
      "busy": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "cancel": {
        "type": [
          "string",
          "null"
        ]
      },
      "close": {
        "type": [
          "string",
          "null"
        ]
      },
      "destructive": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "done": {
        "anyOf": [
          {
            "$ref": "#/$defs/Submit"
          },
          {
            "type": "null"
          }
        ]
      },
      "drag": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "locale": {
        "anyOf": [
          {
            "$ref": "#/$defs/Locale"
          },
          {
            "type": "null"
          }
        ]
      },
      "message": {
        "type": [
          "string",
          "null"
        ]
      },
      "meta": {
        "type": [
          "string",
          "null"
        ]
      },
      "ok": {
        "type": [
          "string",
          "null"
        ]
      },
      "phone": {
        "anyOf": [
          {
            "$ref": "#/$defs/ModalPhone"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "size": {
        "anyOf": [
          {
            "$ref": "#/$defs/ModalSize"
          },
          {
            "type": "null"
          }
        ]
      },
      "status": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "tab": {
        "anyOf": [
          {
            "$ref": "#/$defs/ModalTab"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "unsaved": {
        "anyOf": [
          {
            "$ref": "#/$defs/Confirm"
          },
          {
            "type": "null"
          }
        ]
      },
      "variant": {
        "anyOf": [
          {
            "$ref": "#/$defs/ModalVariant"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title",
      "blocks"
    ],
    "type": "object"
  },
  "ModalBox": {
    "properties": {
      "at": {
        "anyOf": [
          {
            "$ref": "#/$defs/ModalEdge"
          },
          {
            "type": "null"
          }
        ]
      },
      "h": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "tall": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "w": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "ModalEdge": {
    "anyOf": [
      {
        "enum": [
          "start",
          "end"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ModalPhone": {
    "anyOf": [
      {
        "enum": [
          "full",
          "sheet"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ModalScale": {
    "anyOf": [
      {
        "enum": [
          "standard",
          "wide",
          "full"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ModalSize": {
    "anyOf": [
      {
        "$ref": "#/$defs/ModalScale"
      },
      {
        "$ref": "#/$defs/ModalBox"
      }
    ]
  },
  "ModalTab": {
    "properties": {
      "flag": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "ModalVariant": {
    "anyOf": [
      {
        "enum": [
          "dialog",
          "alert",
          "tool",
          "side",
          "full"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Mood": {
    "anyOf": [
      {
        "enum": [
          "idle",
          "curious",
          "busy",
          "happy",
          "needs-you"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "More": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "$ref": "#/$defs/Page"
      }
    ]
  },
  "Muted": {
    "properties": {
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "Named": {
    "additionalProperties": true,
    "properties": {
      "chart": {
        "$ref": "#/$defs/ChartKind"
      },
      "currency": {
        "type": [
          "string",
          "null"
        ]
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "era": {
        "anyOf": [
          {
            "$ref": "#/$defs/Era"
          },
          {
            "type": "null"
          }
        ]
      },
      "format": {
        "anyOf": [
          {
            "$ref": "#/$defs/ChartFormat"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "lang": {
        "type": [
          "string",
          "null"
        ]
      },
      "move": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "selected": {
        "type": [
          "string",
          "null"
        ]
      },
      "series": {
        "items": {
          "$ref": "#/$defs/Series"
        },
        "type": "array"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "x": {
        "items": {
          "type": "string"
        },
        "type": "array"
      }
    },
    "required": [
      "title",
      "chart",
      "x",
      "series"
    ],
    "type": "object"
  },
  "NamedDefault": {
    "properties": {
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "$ref": "#/$defs/FieldValue"
      }
    },
    "required": [
      "value"
    ],
    "type": "object"
  },
  "NamedTool": {
    "properties": {
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "kind": {
        "$ref": "#/$defs/MarkKind"
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "kind"
    ],
    "type": "object"
  },
  "Nav": {
    "additionalProperties": true,
    "properties": {
      "brand": {
        "anyOf": [
          {
            "$ref": "#/$defs/NavLink"
          },
          {
            "type": "null"
          }
        ]
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "footer": {
        "items": {
          "$ref": "#/$defs/NavFooter"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "groups": {
        "items": {
          "$ref": "#/$defs/NavGroup"
        },
        "type": "array"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "items": {
        "items": {
          "$ref": "#/$defs/NavCrumb"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "max_visible": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "phone": {
        "anyOf": [
          {
            "$ref": "#/$defs/NavPhone"
          },
          {
            "type": "null"
          }
        ]
      },
      "pinned": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "variant": {
        "anyOf": [
          {
            "$ref": "#/$defs/NavVariant"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "label",
      "groups"
    ],
    "type": "object"
  },
  "NavBadge": {
    "properties": {
      "count": {
        "minimum": 0,
        "type": "integer"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "count"
    ],
    "type": "object"
  },
  "NavCrumb": {
    "properties": {
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "NavFooter": {
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/NavBadge"
          },
          {
            "type": "null"
          }
        ]
      },
      "current": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "href": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "image": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "NavGroup": {
    "properties": {
      "links": {
        "items": {
          "$ref": "#/$defs/NavItem"
        },
        "type": "array"
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "wide": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "required": [
      "links"
    ],
    "type": "object"
  },
  "NavItem": {
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/NavBadge"
          },
          {
            "type": "null"
          }
        ]
      },
      "children": {
        "items": {
          "$ref": "#/$defs/NavLink"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "current": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "href": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "image": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "muted": {
        "anyOf": [
          {
            "$ref": "#/$defs/Muted"
          },
          {
            "type": "null"
          }
        ]
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "NavLink": {
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/NavBadge"
          },
          {
            "type": "null"
          }
        ]
      },
      "current": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "href": {
        "type": "string"
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "image": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "muted": {
        "anyOf": [
          {
            "$ref": "#/$defs/Muted"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "label",
      "href"
    ],
    "type": "object"
  },
  "NavPhone": {
    "anyOf": [
      {
        "enum": [
          "tabs",
          "labelled",
          "drawer"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "NavVariant": {
    "anyOf": [
      {
        "enum": [
          "side",
          "bar",
          "trail"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Node": {
    "properties": {
      "chips": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "coat": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "limit": {
        "type": [
          "string",
          "null"
        ]
      },
      "look": {
        "anyOf": [
          {
            "$ref": "#/$defs/NodeLook"
          },
          {
            "type": "null"
          }
        ]
      },
      "state": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "NodeLook": {
    "anyOf": [
      {
        "enum": [
          "ghost",
          "dim"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Nodes": {
    "anyOf": [
      {
        "items": {
          "$ref": "#/$defs/Node"
        },
        "type": "array"
      },
      {
        "additionalProperties": {
          "$ref": "#/$defs/Node"
        },
        "type": "object"
      }
    ]
  },
  "NumberField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "disabled": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "max": {
        "type": [
          "number",
          "null"
        ]
      },
      "min": {
        "type": [
          "number",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "precision": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "prefix": {
        "type": [
          "string",
          "null"
        ]
      },
      "read_only": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "required": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "step": {
        "type": [
          "number",
          "null"
        ]
      },
      "suffix": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "type": [
          "number",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Other": {
    "properties": {
      "for": {
        "type": [
          "string",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "OtherField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "type": {
        "type": "string"
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name",
      "type"
    ],
    "type": "object"
  },
  "Page": {
    "properties": {
      "action": {
        "type": "string"
      },
      "cursor": {
        "type": "string"
      }
    },
    "required": [
      "action",
      "cursor"
    ],
    "type": "object"
  },
  "PageImage": {
    "properties": {
      "alt": {
        "type": "string"
      },
      "height": {
        "minimum": 0,
        "type": "integer"
      },
      "src": {
        "type": "string"
      },
      "width": {
        "minimum": 0,
        "type": "integer"
      }
    },
    "required": [
      "src",
      "alt",
      "width",
      "height"
    ],
    "type": "object"
  },
  "Pages": {
    "additionalProperties": true,
    "properties": {
      "fallback": {
        "anyOf": [
          {
            "$ref": "#/$defs/Fallback"
          },
          {
            "type": "null"
          }
        ]
      },
      "file": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "note": {
        "type": [
          "string",
          "null"
        ]
      },
      "pages": {
        "items": {
          "$ref": "#/$defs/PageImage"
        },
        "type": "array"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "pages"
    ],
    "type": "object"
  },
  "Pagination": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": [
          "string",
          "null"
        ]
      },
      "page": {
        "minimum": 0,
        "type": "integer"
      },
      "pages": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "per_page": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "sizes": {
        "items": {
          "minimum": 0,
          "type": "integer"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "total": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "page"
    ],
    "type": "object"
  },
  "Part": {
    "oneOf": [
      {
        "properties": {
          "level": {
            "maximum": 255,
            "minimum": 0,
            "type": "integer"
          },
          "part": {
            "const": "heading",
            "type": "string"
          },
          "spans": {
            "items": {
              "$ref": "#/$defs/Span"
            },
            "type": "array"
          }
        },
        "required": [
          "part",
          "level",
          "spans"
        ],
        "type": "object"
      },
      {
        "properties": {
          "part": {
            "const": "para",
            "type": "string"
          },
          "spans": {
            "items": {
              "$ref": "#/$defs/Span"
            },
            "type": "array"
          }
        },
        "required": [
          "part",
          "spans"
        ],
        "type": "object"
      },
      {
        "properties": {
          "depth": {
            "maximum": 255,
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "items": {
            "items": {
              "items": {
                "$ref": "#/$defs/Span"
              },
              "type": "array"
            },
            "type": "array"
          },
          "ordered": {
            "type": "boolean"
          },
          "part": {
            "const": "list",
            "type": "string"
          },
          "start": {
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          }
        },
        "required": [
          "part",
          "ordered",
          "items"
        ],
        "type": "object"
      },
      {
        "properties": {
          "part": {
            "const": "quote",
            "type": "string"
          },
          "spans": {
            "items": {
              "$ref": "#/$defs/Span"
            },
            "type": "array"
          }
        },
        "required": [
          "part",
          "spans"
        ],
        "type": "object"
      },
      {
        "properties": {
          "first": {
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "fold": {
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "highlight": {
            "items": {
              "minimum": 0,
              "type": "integer"
            },
            "type": [
              "array",
              "null"
            ]
          },
          "lang": {
            "type": [
              "string",
              "null"
            ]
          },
          "line": {
            "type": [
              "string",
              "null"
            ]
          },
          "mark": {
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "part": {
            "const": "code",
            "type": "string"
          },
          "text": {
            "type": "string"
          }
        },
        "required": [
          "part",
          "text"
        ],
        "type": "object"
      },
      {
        "properties": {
          "part": {
            "const": "rule",
            "type": "string"
          }
        },
        "required": [
          "part"
        ],
        "type": "object"
      },
      {
        "properties": {
          "align": {
            "items": {
              "$ref": "#/$defs/CellAlign"
            },
            "type": "array"
          },
          "head": {
            "items": {
              "items": {
                "$ref": "#/$defs/Span"
              },
              "type": "array"
            },
            "type": "array"
          },
          "part": {
            "const": "table",
            "type": "string"
          },
          "rows": {
            "items": {
              "items": {
                "items": {
                  "$ref": "#/$defs/Span"
                },
                "type": "array"
              },
              "type": "array"
            },
            "type": "array"
          }
        },
        "required": [
          "part",
          "head",
          "rows"
        ],
        "type": "object"
      }
    ]
  },
  "Pattern": {
    "anyOf": [
      {
        "enum": [
          "filled",
          "email",
          "url",
          "number"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Peak": {
    "properties": {
      "label": {
        "type": "string"
      },
      "y": {
        "type": "number"
      }
    },
    "required": [
      "y",
      "label"
    ],
    "type": "object"
  },
  "Pending": {
    "properties": {
      "count": {
        "type": "string"
      },
      "discard": {
        "$ref": "#/$defs/Tap"
      },
      "review": {
        "$ref": "#/$defs/Tap"
      },
      "text": {
        "type": "string"
      }
    },
    "required": [
      "count",
      "text",
      "discard",
      "review"
    ],
    "type": "object"
  },
  "Person": {
    "properties": {
      "arriving": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "image": {
        "type": [
          "string",
          "null"
        ]
      },
      "mood": {
        "anyOf": [
          {
            "$ref": "#/$defs/Mood"
          },
          {
            "type": "null"
          }
        ]
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "PhonePart": {
    "anyOf": [
      {
        "enum": [
          "title",
          "tag",
          "value",
          "meta",
          "hide"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "PickOption": {
    "properties": {
      "label": {
        "type": "string"
      },
      "value": {
        "type": "string"
      }
    },
    "required": [
      "value",
      "label"
    ],
    "type": "object"
  },
  "Picked": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "items": {
          "type": "string"
        },
        "type": "array"
      }
    ]
  },
  "PickerField": {
    "additionalProperties": true,
    "properties": {
      "as": {
        "anyOf": [
          {
            "$ref": "#/$defs/PickerLook"
          },
          {
            "type": "null"
          }
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "clear": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "create": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "multi": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "options": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "query": {
        "type": [
          "string",
          "null"
        ]
      },
      "search": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldValue"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "PickerLook": {
    "anyOf": [
      {
        "enum": [
          "dropdown",
          "segmented"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Plot": {
    "additionalProperties": true,
    "properties": {
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "peak": {
        "anyOf": [
          {
            "$ref": "#/$defs/Peak"
          },
          {
            "type": "null"
          }
        ]
      },
      "series": {
        "items": {
          "$ref": "#/$defs/Trace"
        },
        "type": "array"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "target": {
        "anyOf": [
          {
            "$ref": "#/$defs/Target"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "window": {
        "type": [
          "number",
          "null"
        ]
      },
      "x": {
        "anyOf": [
          {
            "$ref": "#/$defs/PlotAxis"
          },
          {
            "type": "null"
          }
        ]
      },
      "y": {
        "anyOf": [
          {
            "$ref": "#/$defs/PlotAxis"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title",
      "series"
    ],
    "type": "object"
  },
  "PlotAxis": {
    "properties": {
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "max": {
        "type": [
          "number",
          "null"
        ]
      },
      "min": {
        "type": [
          "number",
          "null"
        ]
      },
      "scale": {
        "anyOf": [
          {
            "$ref": "#/$defs/AxisScale"
          },
          {
            "type": "null"
          }
        ]
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "PlotBox": {
    "properties": {
      "max": {
        "type": "number"
      },
      "median": {
        "type": "number"
      },
      "min": {
        "type": "number"
      },
      "name": {
        "type": "string"
      },
      "outliers": {
        "items": {
          "type": "number"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "q1": {
        "type": "number"
      },
      "q3": {
        "type": "number"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "name",
      "min",
      "q1",
      "median",
      "q3",
      "max"
    ],
    "type": "object"
  },
  "Popover": {
    "properties": {
      "items": {
        "items": {
          "$ref": "#/$defs/Label"
        },
        "type": "array"
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "items"
    ],
    "type": "object"
  },
  "ProseKnobs": {
    "properties": {
      "flow": {
        "type": [
          "number",
          "null"
        ]
      },
      "leading": {
        "type": [
          "number",
          "null"
        ]
      },
      "preset": {
        "anyOf": [
          {
            "$ref": "#/$defs/ProsePreset"
          },
          {
            "type": "null"
          }
        ]
      },
      "size": {
        "type": [
          "number",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "ProsePreset": {
    "anyOf": [
      {
        "enum": [
          "compact",
          "body",
          "doc"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ProseRhythm": {
    "anyOf": [
      {
        "$ref": "#/$defs/ProsePreset"
      },
      {
        "$ref": "#/$defs/ProseKnobs"
      }
    ]
  },
  "Queued": {
    "properties": {
      "q": {
        "minimum": 0,
        "type": "integer"
      },
      "text": {
        "type": "string"
      }
    },
    "required": [
      "q",
      "text"
    ],
    "type": "object"
  },
  "Reaction": {
    "properties": {
      "count": {
        "minimum": 0,
        "type": "integer"
      },
      "emoji": {
        "type": "string"
      },
      "mine": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "required": [
      "emoji",
      "count"
    ],
    "type": "object"
  },
  "Removal": {
    "properties": {
      "action": {
        "type": "string"
      },
      "confirm": {
        "anyOf": [
          {
            "$ref": "#/$defs/Confirm"
          },
          {
            "type": "null"
          }
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "kinds": {
        "items": {
          "$ref": "#/$defs/MarkKind"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "action",
      "name"
    ],
    "type": "object"
  },
  "RichEmpty": {
    "properties": {
      "action": {
        "anyOf": [
          {
            "$ref": "#/$defs/Act"
          },
          {
            "type": "null"
          }
        ]
      },
      "detail": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "Role": {
    "anyOf": [
      {
        "enum": [
          "agent",
          "owner",
          "system"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Round": {
    "properties": {
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "lane": {
        "anyOf": [
          {
            "$ref": "#/$defs/RoundLane"
          },
          {
            "type": "null"
          }
        ]
      },
      "links": {
        "items": {
          "$ref": "#/$defs/Link"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "since": {
        "type": [
          "string",
          "null"
        ]
      },
      "state": {
        "$ref": "#/$defs/LaneState"
      },
      "summary": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "id",
      "name",
      "state"
    ],
    "type": "object"
  },
  "RoundLane": {
    "properties": {
      "harness": {
        "type": [
          "string",
          "null"
        ]
      },
      "host": {
        "type": [
          "string",
          "null"
        ]
      },
      "lines": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "model": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "Row": {
    "additionalProperties": true,
    "properties": {
      "accessory": {
        "anyOf": [
          {
            "$ref": "#/$defs/Accessory"
          },
          {
            "type": "null"
          }
        ]
      },
      "actor": {
        "anyOf": [
          {
            "$ref": "#/$defs/RowActor"
          },
          {
            "type": "null"
          }
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "badges": {
        "items": {
          "$ref": "#/$defs/Chip"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "bar": {
        "anyOf": [
          {
            "$ref": "#/$defs/Bar"
          },
          {
            "type": "null"
          }
        ]
      },
      "body": {
        "type": [
          "string",
          "null"
        ]
      },
      "button": {
        "anyOf": [
          {
            "$ref": "#/$defs/Act"
          },
          {
            "type": "null"
          }
        ]
      },
      "buttons": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "buttons_joined": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "cells": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "current": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "detail": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "detail_label": {
        "type": [
          "string",
          "null"
        ]
      },
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "handle": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "indent": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "key": {
        "type": [
          "string",
          "null"
        ]
      },
      "lifted": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "meta": {
        "items": {
          "$ref": "#/$defs/Toned"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "muted": {
        "anyOf": [
          {
            "$ref": "#/$defs/Muted"
          },
          {
            "type": "null"
          }
        ]
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "peek": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "rail": {
        "anyOf": [
          {
            "$ref": "#/$defs/RowRail"
          },
          {
            "type": "null"
          }
        ]
      },
      "rounds": {
        "items": {
          "$ref": "#/$defs/Round"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "sticky": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/RowStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "anyOf": [
          {
            "$ref": "#/$defs/Toned"
          },
          {
            "type": "null"
          }
        ]
      },
      "swipe": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tick": {
        "anyOf": [
          {
            "$ref": "#/$defs/RowTick"
          },
          {
            "type": "null"
          }
        ]
      },
      "time": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "unread": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "RowActor": {
    "properties": {
      "avatar": {
        "type": [
          "string",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "RowDetail": {
    "properties": {
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": "array"
      },
      "column": {
        "type": [
          "string",
          "null"
        ]
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "required": [
      "blocks"
    ],
    "type": "object"
  },
  "RowError": {
    "properties": {
      "message": {
        "type": "string"
      },
      "name": {
        "type": [
          "string",
          "null"
        ]
      },
      "row": {
        "type": [
          "string",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/RowTone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "RowRail": {
    "properties": {
      "label": {
        "type": "string"
      },
      "sub": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "RowStyle": {
    "anyOf": [
      {
        "enum": [
          "link",
          "destructive"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "RowTick": {
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "checked": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "disabled": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "RowTone": {
    "anyOf": [
      {
        "enum": [
          "bad",
          "warn"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Run": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": "string"
      },
      "command": {
        "type": "string"
      },
      "dir": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "settled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Settled"
          },
          {
            "type": "null"
          }
        ]
      },
      "sha": {
        "type": "string"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "touches": {
        "type": [
          "string",
          "null"
        ]
      },
      "until": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "action",
      "command",
      "sha"
    ],
    "type": "object"
  },
  "SaveState": {
    "anyOf": [
      {
        "enum": [
          "saved",
          "dirty",
          "saving",
          "conflict"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ScanField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "file": {
        "anyOf": [
          {
            "$ref": "#/$defs/FileRef"
          },
          {
            "type": "null"
          }
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "max": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Scene": {
    "additionalProperties": true,
    "properties": {
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "lanes": {
        "items": {
          "$ref": "#/$defs/Lane"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "load": {
        "anyOf": [
          {
            "$ref": "#/$defs/Load"
          },
          {
            "type": "null"
          }
        ]
      },
      "repos": {
        "items": {
          "$ref": "#/$defs/SceneRepo"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "weather": {
        "anyOf": [
          {
            "$ref": "#/$defs/Weather"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "SceneRepo": {
    "properties": {
      "blocks": {
        "items": {
          "$ref": "#/$defs/Band"
        },
        "type": "array"
      },
      "color": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "title",
      "blocks"
    ],
    "type": "object"
  },
  "SceneRow": {
    "properties": {
      "blocked_by": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "host": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "needs": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "id",
      "title"
    ],
    "type": "object"
  },
  "Screen": {
    "additionalProperties": true,
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "aside": {
        "type": [
          "string",
          "null"
        ]
      },
      "at": {
        "type": [
          "string",
          "null"
        ]
      },
      "back": {
        "type": [
          "string",
          "null"
        ]
      },
      "badge": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "bar": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "call": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenCall"
          },
          {
            "type": "null"
          }
        ]
      },
      "chrome": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenChrome"
          },
          {
            "type": "null"
          }
        ]
      },
      "done": {
        "anyOf": [
          {
            "$ref": "#/$defs/Submit"
          },
          {
            "type": "null"
          }
        ]
      },
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "focus": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "follow": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "footer": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenFooter"
          },
          {
            "type": "null"
          }
        ]
      },
      "header": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenHeader"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "large": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "locale": {
        "anyOf": [
          {
            "$ref": "#/$defs/Locale"
          },
          {
            "type": "null"
          }
        ]
      },
      "main_tab": {
        "type": [
          "string",
          "null"
        ]
      },
      "mark": {
        "type": [
          "string",
          "null"
        ]
      },
      "narrow": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "pending": {
        "anyOf": [
          {
            "$ref": "#/$defs/Pending"
          },
          {
            "type": "null"
          }
        ]
      },
      "personas": {
        "items": {
          "additionalProperties": true,
          "type": "object"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "pill": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenPill"
          },
          {
            "type": "null"
          }
        ]
      },
      "refresh": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "search": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenSearch"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "side_stack": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "sites": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "source": {
        "type": [
          "string",
          "null"
        ]
      },
      "state": {
        "additionalProperties": {
          "$ref": "#/$defs/Lit"
        },
        "type": [
          "object",
          "null"
        ]
      },
      "status": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "stream": {
        "type": [
          "string",
          "null"
        ]
      },
      "threads": {
        "items": {
          "additionalProperties": true,
          "type": "object"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "toggle": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenToggle"
          },
          {
            "type": "null"
          }
        ]
      },
      "trail": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "url": {
        "type": [
          "string",
          "null"
        ]
      },
      "width": {
        "anyOf": [
          {
            "$ref": "#/$defs/ScreenWidth"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "ScreenCall": {
    "properties": {
      "avatar": {
        "type": [
          "string",
          "null"
        ]
      },
      "end": {
        "$ref": "#/$defs/Act"
      },
      "since": {
        "minimum": 0,
        "type": "integer"
      },
      "tap": {
        "$ref": "#/$defs/Act"
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "title",
      "since",
      "tap",
      "end"
    ],
    "type": "object"
  },
  "ScreenChrome": {
    "properties": {
      "corner": {
        "anyOf": [
          {
            "$ref": "#/$defs/Act"
          },
          {
            "type": "null"
          }
        ]
      },
      "search": {
        "anyOf": [
          {
            "$ref": "#/$defs/SearchField"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "ScreenFooter": {
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "primary": {
        "anyOf": [
          {
            "$ref": "#/$defs/Act"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "ScreenHeader": {
    "properties": {
      "figures": {
        "items": {
          "$ref": "#/$defs/Figure"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "look": {
        "anyOf": [
          {
            "$ref": "#/$defs/HeaderLook"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "ScreenPill": {
    "properties": {
      "avatars": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "ScreenSearch": {
    "properties": {
      "action": {
        "type": "string"
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "results": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "action"
    ],
    "type": "object"
  },
  "ScreenToggle": {
    "properties": {
      "action": {
        "type": "string"
      },
      "off": {
        "type": "string"
      },
      "on": {
        "type": "string"
      },
      "pressed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "on",
      "off",
      "action"
    ],
    "type": "object"
  },
  "ScreenWidth": {
    "anyOf": [
      {
        "enum": [
          "narrow",
          "medium",
          "wide"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SearchField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "filters": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "prefix": {
        "anyOf": [
          {
            "$ref": "#/$defs/Affix"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "suffix": {
        "anyOf": [
          {
            "$ref": "#/$defs/Affix"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Secret": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": "string"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "set": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "settled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Settled"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "name",
      "action"
    ],
    "type": "object"
  },
  "SecretField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "prefix": {
        "anyOf": [
          {
            "$ref": "#/$defs/Affix"
          },
          {
            "type": "null"
          }
        ]
      },
      "reveal": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "set": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "suffix": {
        "anyOf": [
          {
            "$ref": "#/$defs/Affix"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Section": {
    "additionalProperties": true,
    "properties": {
      "anchor": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionAnchor"
          },
          {
            "type": "null"
          }
        ]
      },
      "backdrop": {
        "anyOf": [
          {
            "$ref": "#/$defs/BackdropLayer"
          },
          {
            "type": "null"
          }
        ]
      },
      "bar": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": "array"
      },
      "column": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionColumn"
          },
          {
            "type": "null"
          }
        ]
      },
      "columns": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionColumns"
          },
          {
            "type": "null"
          }
        ]
      },
      "drawer": {
        "type": [
          "string",
          "null"
        ]
      },
      "first": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "fold": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionFold"
          },
          {
            "type": "null"
          }
        ]
      },
      "foot": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionFoot"
          },
          {
            "type": "null"
          }
        ]
      },
      "footer": {
        "type": [
          "string",
          "null"
        ]
      },
      "frame": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionFrame"
          },
          {
            "type": "null"
          }
        ]
      },
      "header": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "look": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionLook"
          },
          {
            "type": "null"
          }
        ]
      },
      "move": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "pane": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "side": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionSide"
          },
          {
            "type": "null"
          }
        ]
      },
      "stretch": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "tab": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "blocks"
    ],
    "type": "object"
  },
  "SectionAnchor": {
    "anyOf": [
      {
        "enum": [
          "start",
          "end"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SectionColumn": {
    "properties": {
      "fill": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "max": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "min": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "width": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "SectionColumns": {
    "anyOf": [
      {
        "type": "boolean"
      },
      {
        "$ref": "#/$defs/SectionPhone"
      }
    ]
  },
  "SectionEdge": {
    "anyOf": [
      {
        "enum": [
          "end",
          "start"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SectionFold": {
    "properties": {
      "open": {
        "type": "boolean"
      }
    },
    "required": [
      "open"
    ],
    "type": "object"
  },
  "SectionFoot": {
    "properties": {
      "profile": {
        "$ref": "#/$defs/Act"
      },
      "quick": {
        "$ref": "#/$defs/Act"
      }
    },
    "required": [
      "profile",
      "quick"
    ],
    "type": "object"
  },
  "SectionFrame": {
    "anyOf": [
      {
        "enum": [
          "inset",
          "window",
          "phone"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SectionLook": {
    "anyOf": [
      {
        "enum": [
          "default",
          "trace"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SectionPhone": {
    "anyOf": [
      {
        "enum": [
          "stack",
          "tabs"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SectionSide": {
    "anyOf": [
      {
        "type": "boolean"
      },
      {
        "$ref": "#/$defs/SectionEdge"
      }
    ]
  },
  "Series": {
    "properties": {
      "as": {
        "anyOf": [
          {
            "$ref": "#/$defs/SeriesMark"
          },
          {
            "type": "null"
          }
        ]
      },
      "dash": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "fixed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "step": {
        "type": [
          "number",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "values": {
        "items": {
          "type": "number"
        },
        "type": "array"
      }
    },
    "required": [
      "name",
      "values"
    ],
    "type": "object"
  },
  "SeriesColour": {
    "anyOf": [
      {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      },
      {
        "$ref": "#/$defs/SeriesHue"
      }
    ]
  },
  "SeriesHue": {
    "anyOf": [
      {
        "enum": [
          "blue",
          "teal",
          "green",
          "olive",
          "amber",
          "orange",
          "red",
          "rose",
          "purple",
          "indigo",
          "brown",
          "slate"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SeriesMark": {
    "anyOf": [
      {
        "enum": [
          "bar",
          "line"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SetState": {
    "properties": {
      "key": {
        "type": "string"
      },
      "to": {
        "$ref": "#/$defs/Expr"
      }
    },
    "required": [
      "key",
      "to"
    ],
    "type": "object"
  },
  "Settled": {
    "properties": {
      "reopen": {
        "type": [
          "string",
          "null"
        ]
      },
      "text": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "text"
    ],
    "type": "object"
  },
  "Shown": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "type": "number"
      },
      {
        "$ref": "#/$defs/Bound"
      },
      {
        "$ref": "#/$defs/Time"
      }
    ]
  },
  "SignatureField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "file": {
        "anyOf": [
          {
            "$ref": "#/$defs/FileRef"
          },
          {
            "type": "null"
          }
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "typed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Skeleton": {
    "additionalProperties": true,
    "properties": {
      "columns": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "height": {
        "anyOf": [
          {
            "$ref": "#/$defs/SkeletonHeight"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "lines": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "rows": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "variant": {
        "anyOf": [
          {
            "$ref": "#/$defs/SkeletonVariant"
          },
          {
            "type": "null"
          }
        ]
      },
      "width": {
        "anyOf": [
          {
            "$ref": "#/$defs/SkeletonWidth"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "SkeletonHeight": {
    "anyOf": [
      {
        "enum": [
          "xs",
          "sm",
          "md",
          "lg",
          "xl"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SkeletonVariant": {
    "anyOf": [
      {
        "enum": [
          "line",
          "text",
          "rect",
          "circle",
          "card",
          "list",
          "table"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SkeletonWidth": {
    "anyOf": [
      {
        "enum": [
          "xs",
          "sm",
          "md",
          "lg",
          "full"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Sky": {
    "anyOf": [
      {
        "enum": [
          "clear",
          "windy",
          "fog",
          "storm"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "SliderField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "max": {
        "type": "number"
      },
      "min": {
        "type": "number"
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "step": {
        "type": [
          "number",
          "null"
        ]
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "type": [
          "number",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name",
      "min",
      "max"
    ],
    "type": "object"
  },
  "SortDir": {
    "anyOf": [
      {
        "enum": [
          "asc",
          "desc"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Span": {
    "properties": {
      "bold": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "check": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "cite": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "code": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "image": {
        "type": [
          "string",
          "null"
        ]
      },
      "italic": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "kbd": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "link": {
        "type": [
          "string",
          "null"
        ]
      },
      "strike": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "text": {
        "type": "string"
      }
    },
    "required": [
      "text"
    ],
    "type": "object"
  },
  "Stage": {
    "properties": {
      "id": {
        "type": "string"
      },
      "label": {
        "type": "string"
      },
      "sub": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "id",
      "label"
    ],
    "type": "object"
  },
  "Stat": {
    "additionalProperties": true,
    "properties": {
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "items": {
        "items": {
          "$ref": "#/$defs/Tile"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "pick": {
        "anyOf": [
          {
            "$ref": "#/$defs/StatPick"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "spark": {
        "items": {
          "type": "number"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "StatPick": {
    "properties": {
      "default": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Steps": {
    "additionalProperties": true,
    "properties": {
      "bars": {
        "items": {
          "$ref": "#/$defs/Bar"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "captions": {
        "items": {
          "$ref": "#/$defs/StoryCaption"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "compact": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "current": {
        "type": [
          "string",
          "null"
        ]
      },
      "done": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "fallback": {
        "anyOf": [
          {
            "$ref": "#/$defs/Fallback"
          },
          {
            "type": "null"
          }
        ]
      },
      "from": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "items": {
        "items": {
          "$ref": "#/$defs/StepsTick"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "repeat": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "steps": {
        "items": {
          "$ref": "#/$defs/Stage"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "stories": {
        "items": {
          "$ref": "#/$defs/Storyline"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/StepsStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "summary": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "to": {
        "type": [
          "string",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "type": "object"
  },
  "StepsStyle": {
    "anyOf": [
      {
        "enum": [
          "stepper",
          "dots",
          "ticks",
          "play"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "StepsTick": {
    "properties": {
      "current": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "meta": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "StoryCaption": {
    "properties": {
      "step": {
        "minimum": 0,
        "type": "integer"
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "title",
      "step"
    ],
    "type": "object"
  },
  "StorySet": {
    "properties": {
      "mood": {
        "$ref": "#/$defs/Mood"
      },
      "target": {
        "type": "string"
      }
    },
    "required": [
      "target",
      "mood"
    ],
    "type": "object"
  },
  "StoryStep": {
    "properties": {
      "hide": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "hold": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "set": {
        "items": {
          "$ref": "#/$defs/StorySet"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "Storyline": {
    "properties": {
      "id": {
        "type": "string"
      },
      "label": {
        "type": "string"
      },
      "steps": {
        "items": {
          "$ref": "#/$defs/StoryStep"
        },
        "type": "array"
      }
    },
    "required": [
      "id",
      "label",
      "steps"
    ],
    "type": "object"
  },
  "Submit": {
    "properties": {
      "action": {
        "type": "string"
      },
      "empty": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "off": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "label",
      "action"
    ],
    "type": "object"
  },
  "Swatch": {
    "properties": {
      "colour": {
        "type": "string"
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "colour"
    ],
    "type": "object"
  },
  "Table": {
    "additionalProperties": true,
    "properties": {
      "bands": {
        "items": {
          "$ref": "#/$defs/ColumnBand"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "calc": {
        "additionalProperties": {
          "$ref": "#/$defs/Expr"
        },
        "type": [
          "object",
          "null"
        ]
      },
      "columns": {
        "items": {
          "$ref": "#/$defs/Column"
        },
        "type": "array"
      },
      "density": {
        "anyOf": [
          {
            "$ref": "#/$defs/TableDensity"
          },
          {
            "type": "null"
          }
        ]
      },
      "edit": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "empty": {
        "anyOf": [
          {
            "$ref": "#/$defs/EmptyState"
          },
          {
            "type": "null"
          }
        ]
      },
      "export": {
        "items": {
          "$ref": "#/$defs/ExportFormat"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "filter": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "filters": {
        "anyOf": [
          {
            "$ref": "#/$defs/TableFilters"
          },
          {
            "type": "null"
          }
        ]
      },
      "hide": {
        "items": {
          "$ref": "#/$defs/TablePart"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "more": {
        "anyOf": [
          {
            "$ref": "#/$defs/Page"
          },
          {
            "type": "null"
          }
        ]
      },
      "phone": {
        "anyOf": [
          {
            "$ref": "#/$defs/TablePhone"
          },
          {
            "type": "null"
          }
        ]
      },
      "reorder": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "rows": {
        "items": {
          "$ref": "#/$defs/TableRow"
        },
        "type": "array"
      },
      "select": {
        "anyOf": [
          {
            "$ref": "#/$defs/TableSelect"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "sort": {
        "anyOf": [
          {
            "$ref": "#/$defs/TableSort"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "virtualize": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "required": [
      "columns",
      "rows"
    ],
    "type": "object"
  },
  "TableDensity": {
    "anyOf": [
      {
        "enum": [
          "default",
          "compact",
          "comfortable"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "TableFilters": {
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "active": {
        "items": {
          "$ref": "#/$defs/FilterClause"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "fields": {
        "items": {
          "$ref": "#/$defs/FilterField"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "query": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "TablePart": {
    "anyOf": [
      {
        "enum": [
          "count",
          "columns",
          "density"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "TablePhone": {
    "anyOf": [
      {
        "enum": [
          "cards",
          "grid"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "TableRow": {
    "properties": {
      "cells": {
        "additionalProperties": {
          "$ref": "#/$defs/Cell"
        },
        "type": "object"
      },
      "detail": {
        "items": {
          "$ref": "#/$defs/RowDetail"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "estimated": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "fixed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "fold": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionFold"
          },
          {
            "type": "null"
          }
        ]
      },
      "group": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "head": {
        "anyOf": [
          {
            "$ref": "#/$defs/GroupHead"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": "string"
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "id",
      "cells"
    ],
    "type": "object"
  },
  "TableSelect": {
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/BulkAction"
        },
        "type": "array"
      }
    },
    "required": [
      "actions"
    ],
    "type": "object"
  },
  "TableSort": {
    "properties": {
      "by": {
        "type": "string"
      },
      "dir": {
        "$ref": "#/$defs/SortDir"
      }
    },
    "required": [
      "by",
      "dir"
    ],
    "type": "object"
  },
  "Tap": {
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "copy": {
        "type": [
          "string",
          "null"
        ]
      },
      "focus": {
        "type": [
          "string",
          "null"
        ]
      },
      "keep": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "open": {
        "type": [
          "string",
          "null"
        ]
      },
      "set": {
        "items": {
          "$ref": "#/$defs/SetState"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "sheet": {
        "type": [
          "string",
          "null"
        ]
      },
      "thread": {
        "type": [
          "string",
          "null"
        ]
      },
      "url": {
        "type": [
          "string",
          "null"
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "Target": {
    "properties": {
      "max": {
        "type": "number"
      },
      "min": {
        "type": "number"
      }
    },
    "required": [
      "min",
      "max"
    ],
    "type": "object"
  },
  "TermColour": {
    "anyOf": [
      {
        "maximum": 255,
        "minimum": 0,
        "type": "integer"
      },
      {
        "items": {
          "maximum": 255,
          "minimum": 0,
          "type": "integer"
        },
        "maxItems": 3,
        "minItems": 3,
        "type": "array"
      }
    ]
  },
  "TermCursor": {
    "properties": {
      "col": {
        "maximum": 65535,
        "minimum": 0,
        "type": "integer"
      },
      "hidden": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "row": {
        "maximum": 65535,
        "minimum": 0,
        "type": "integer"
      },
      "shape": {
        "anyOf": [
          {
            "$ref": "#/$defs/CursorShape"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "row",
      "col"
    ],
    "type": "object"
  },
  "TermRow": {
    "properties": {
      "runs": {
        "items": {
          "$ref": "#/$defs/TermRun"
        },
        "type": "array"
      }
    },
    "required": [
      "runs"
    ],
    "type": "object"
  },
  "TermRun": {
    "properties": {
      "bg": {
        "anyOf": [
          {
            "$ref": "#/$defs/TermColour"
          },
          {
            "type": "null"
          }
        ]
      },
      "bold": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "cells": {
        "maximum": 65535,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "fg": {
        "anyOf": [
          {
            "$ref": "#/$defs/TermColour"
          },
          {
            "type": "null"
          }
        ]
      },
      "inverse": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "italic": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "link": {
        "type": [
          "string",
          "null"
        ]
      },
      "text": {
        "type": "string"
      },
      "underline": {
        "type": [
          "boolean",
          "null"
        ]
      }
    },
    "required": [
      "text"
    ],
    "type": "object"
  },
  "Terminal": {
    "additionalProperties": true,
    "properties": {
      "cols": {
        "maximum": 65535,
        "minimum": 0,
        "type": "integer"
      },
      "cursor": {
        "$ref": "#/$defs/TermCursor"
      },
      "earlier": {
        "anyOf": [
          {
            "$ref": "#/$defs/Page"
          },
          {
            "type": "null"
          }
        ]
      },
      "history": {
        "items": {
          "$ref": "#/$defs/TermRow"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "input": {
        "type": [
          "string",
          "null"
        ]
      },
      "rows": {
        "items": {
          "$ref": "#/$defs/TermRow"
        },
        "type": "array"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "title",
      "cols",
      "rows",
      "cursor"
    ],
    "type": "object"
  },
  "Text": {
    "additionalProperties": true,
    "properties": {
      "center": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "font": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "markdown": {
        "type": [
          "string",
          "null"
        ]
      },
      "parts": {
        "items": {
          "$ref": "#/$defs/Part"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "rhythm": {
        "anyOf": [
          {
            "$ref": "#/$defs/ProseRhythm"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "size": {
        "type": [
          "number",
          "null"
        ]
      },
      "sources": {
        "type": [
          "string",
          "null"
        ]
      },
      "streaming": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/TextStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "text": {
        "type": [
          "string",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "top": {
        "type": [
          "number",
          "null"
        ]
      },
      "until": {
        "type": [
          "string",
          "null"
        ]
      },
      "weight": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "TextField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "code": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "currency": {
        "type": [
          "string",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "keyboard": {
        "anyOf": [
          {
            "$ref": "#/$defs/Keyboard"
          },
          {
            "type": "null"
          }
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "lines": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "max": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "prefix": {
        "anyOf": [
          {
            "$ref": "#/$defs/Affix"
          },
          {
            "type": "null"
          }
        ]
      },
      "preview": {
        "anyOf": [
          {
            "$ref": "#/$defs/TextPreview"
          },
          {
            "type": "null"
          }
        ]
      },
      "rich": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "suffix": {
        "anyOf": [
          {
            "$ref": "#/$defs/Affix"
          },
          {
            "type": "null"
          }
        ]
      },
      "under": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldValue"
          },
          {
            "type": "null"
          }
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "TextPreview": {
    "anyOf": [
      {
        "enum": [
          "markdown"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "TextStyle": {
    "anyOf": [
      {
        "enum": [
          "body",
          "footnote"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "TickField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "keyboard": {
        "anyOf": [
          {
            "$ref": "#/$defs/Keyboard"
          },
          {
            "type": "null"
          }
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "on": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "sub": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldValue"
          },
          {
            "type": "null"
          }
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "Tile": {
    "properties": {
      "figure": {
        "anyOf": [
          {
            "$ref": "#/$defs/Figure"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "spark": {
        "items": {
          "type": "number"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "unit": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "$ref": "#/$defs/Shown"
      }
    },
    "required": [
      "label",
      "value"
    ],
    "type": "object"
  },
  "Time": {
    "properties": {
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "since": {
        "type": [
          "string",
          "null"
        ]
      },
      "until": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "TimeAside": {
    "properties": {
      "label": {
        "type": "string"
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "TimeBar": {
    "properties": {
      "end": {
        "type": "string"
      },
      "fixed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "progress": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "series": {
        "anyOf": [
          {
            "$ref": "#/$defs/BarSeries"
          },
          {
            "type": "null"
          }
        ]
      },
      "start": {
        "type": "string"
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "id",
      "start",
      "end"
    ],
    "type": "object"
  },
  "TimeField": {
    "additionalProperties": true,
    "properties": {
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "max": {
        "type": [
          "string",
          "null"
        ]
      },
      "min": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "step": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "TimeRow": {
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "aside": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "bars": {
        "items": {
          "$ref": "#/$defs/TimeBar"
        },
        "type": "array"
      },
      "children": {
        "items": {
          "$ref": "#/$defs/TimeRow"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "detail": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "draw": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "flags": {
        "items": {
          "$ref": "#/$defs/Label"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "fold": {
        "anyOf": [
          {
            "$ref": "#/$defs/SectionFold"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": "string"
      },
      "move": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "stretch": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "subtitle": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "title",
      "bars"
    ],
    "type": "object"
  },
  "Timeline": {
    "additionalProperties": true,
    "properties": {
      "aside": {
        "anyOf": [
          {
            "$ref": "#/$defs/TimeAside"
          },
          {
            "type": "null"
          }
        ]
      },
      "draw": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "fold": {
        "anyOf": [
          {
            "$ref": "#/$defs/TimelineFold"
          },
          {
            "type": "null"
          }
        ]
      },
      "from": {
        "type": "string"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "move": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "off": {
        "items": {
          "type": "string"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "stretch": {
        "anyOf": [
          {
            "$ref": "#/$defs/Gesture"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "to": {
        "type": "string"
      },
      "today": {
        "type": [
          "string",
          "null"
        ]
      },
      "tracks": {
        "items": {
          "$ref": "#/$defs/TimeRow"
        },
        "type": "array"
      }
    },
    "required": [
      "from",
      "to",
      "tracks"
    ],
    "type": "object"
  },
  "TimelineFold": {
    "anyOf": [
      {
        "enum": [
          "one",
          "many"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Toast": {
    "additionalProperties": true,
    "properties": {
      "fallback": {
        "anyOf": [
          {
            "$ref": "#/$defs/Fallback"
          },
          {
            "type": "null"
          }
        ]
      },
      "haptic": {
        "anyOf": [
          {
            "$ref": "#/$defs/Haptic"
          },
          {
            "type": "null"
          }
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "undo": {
        "anyOf": [
          {
            "$ref": "#/$defs/Undo"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "ToggleField": {
    "additionalProperties": true,
    "properties": {
      "as": {
        "anyOf": [
          {
            "$ref": "#/$defs/ToggleLook"
          },
          {
            "type": "null"
          }
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldValue"
          },
          {
            "type": "null"
          }
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "ToggleLook": {
    "anyOf": [
      {
        "enum": [
          "switch",
          "check"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Tokens": {
    "additionalProperties": true,
    "properties": {
      "action": {
        "type": "string"
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "filter": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "query": {
        "type": [
          "string",
          "null"
        ]
      },
      "rows": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": "array"
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "tokens": {
        "items": {
          "$ref": "#/$defs/BarToken"
        },
        "type": "array"
      }
    },
    "required": [
      "label",
      "action",
      "tokens",
      "rows"
    ],
    "type": "object"
  },
  "Tone": {
    "anyOf": [
      {
        "enum": [
          "ok",
          "warn",
          "bad",
          "info",
          "mute",
          "accent",
          "working",
          "needs",
          "done",
          "fail",
          "idle"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Toned": {
    "anyOf": [
      {
        "type": "string"
      },
      {
        "$ref": "#/$defs/Label"
      }
    ]
  },
  "Tool": {
    "additionalProperties": true,
    "properties": {
      "blocks": {
        "items": {
          "$ref": "#/$defs/Block"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "body": {
        "type": [
          "string",
          "null"
        ]
      },
      "duration_ms": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "highlight": {
        "items": {
          "minimum": 0,
          "type": "integer"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "items": {
        "items": {
          "$ref": "#/$defs/TraceItem"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "kind": {
        "anyOf": [
          {
            "$ref": "#/$defs/ToolKind"
          },
          {
            "type": "null"
          }
        ]
      },
      "name": {
        "type": "string"
      },
      "settled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Settled"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "since": {
        "type": [
          "string",
          "null"
        ]
      },
      "state": {
        "$ref": "#/$defs/ToolState"
      },
      "summary": {
        "type": [
          "string",
          "null"
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "name",
      "state"
    ],
    "type": "object"
  },
  "ToolKind": {
    "anyOf": [
      {
        "enum": [
          "tool",
          "thought",
          "source",
          "plan"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ToolState": {
    "anyOf": [
      {
        "enum": [
          "running",
          "done",
          "failed"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Toolbar": {
    "additionalProperties": true,
    "properties": {
      "center": {
        "items": {
          "$ref": "#/$defs/ToolbarItem"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "end": {
        "items": {
          "$ref": "#/$defs/ToolbarItem"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "overflow": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "start": {
        "items": {
          "$ref": "#/$defs/ToolbarItem"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/ToolbarStyle"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "ToolbarItem": {
    "properties": {
      "confirm": {
        "anyOf": [
          {
            "$ref": "#/$defs/Confirm"
          },
          {
            "type": "null"
          }
        ]
      },
      "group": {
        "items": {
          "$ref": "#/$defs/ToolbarItem"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "label": {
        "type": "string"
      },
      "menu": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "pressed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "priority": {
        "anyOf": [
          {
            "$ref": "#/$defs/ToolbarPriority"
          },
          {
            "type": "null"
          }
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/ButtonStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "value": {
        "anyOf": [
          {
            "$ref": "#/$defs/Shown"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "label"
    ],
    "type": "object"
  },
  "ToolbarPriority": {
    "anyOf": [
      {
        "enum": [
          "normal",
          "low"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "ToolbarStyle": {
    "anyOf": [
      {
        "enum": [
          "actions",
          "status"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Total": {
    "anyOf": [
      {
        "enum": [
          "sum",
          "avg",
          "count"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Toward": {
    "anyOf": [
      {
        "enum": [
          "front",
          "left",
          "right",
          "up",
          "down",
          "up-left",
          "up-right",
          "down-left",
          "down-right"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Trace": {
    "properties": {
      "name": {
        "type": "string"
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      },
      "x": {
        "items": {
          "type": "number"
        },
        "type": "array"
      },
      "y": {
        "items": {
          "type": "number"
        },
        "type": "array"
      }
    },
    "required": [
      "name",
      "x",
      "y"
    ],
    "type": "object"
  },
  "TraceItem": {
    "properties": {
      "label": {
        "type": "string"
      },
      "state": {
        "$ref": "#/$defs/TraceItemState"
      }
    },
    "required": [
      "label",
      "state"
    ],
    "type": "object"
  },
  "TraceItemState": {
    "anyOf": [
      {
        "enum": [
          "todo",
          "running",
          "done",
          "failed"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Tree": {
    "additionalProperties": true,
    "properties": {
      "density": {
        "anyOf": [
          {
            "$ref": "#/$defs/Density"
          },
          {
            "type": "null"
          }
        ]
      },
      "empty": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "nodes": {
        "items": {
          "$ref": "#/$defs/TreeItem"
        },
        "type": "array"
      },
      "search": {
        "anyOf": [
          {
            "$ref": "#/$defs/TreeSearch"
          },
          {
            "type": "null"
          }
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "toggle": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "nodes"
    ],
    "type": "object"
  },
  "TreeItem": {
    "properties": {
      "actions": {
        "items": {
          "$ref": "#/$defs/Act"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "children": {
        "items": {
          "$ref": "#/$defs/TreeItem"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "expanded": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "icon": {
        "type": [
          "string",
          "null"
        ]
      },
      "id": {
        "type": "string"
      },
      "label": {
        "type": "string"
      },
      "more": {
        "anyOf": [
          {
            "$ref": "#/$defs/More"
          },
          {
            "type": "null"
          }
        ]
      },
      "selected": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "subtitle": {
        "anyOf": [
          {
            "$ref": "#/$defs/Toned"
          },
          {
            "type": "null"
          }
        ]
      },
      "tap": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tap"
          },
          {
            "type": "null"
          }
        ]
      },
      "tone": {
        "anyOf": [
          {
            "$ref": "#/$defs/Tone"
          },
          {
            "type": "null"
          }
        ]
      }
    },
    "required": [
      "id",
      "label"
    ],
    "type": "object"
  },
  "TreeSearch": {
    "properties": {
      "action": {
        "type": [
          "string",
          "null"
        ]
      },
      "placeholder": {
        "type": [
          "string",
          "null"
        ]
      },
      "value": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "Undo": {
    "properties": {
      "action": {
        "type": "string"
      },
      "confirm": {
        "anyOf": [
          {
            "$ref": "#/$defs/Confirm"
          },
          {
            "type": "null"
          }
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "values": {
        "additionalProperties": true,
        "type": [
          "object",
          "null"
        ]
      }
    },
    "required": [
      "action"
    ],
    "type": "object"
  },
  "UploadField": {
    "additionalProperties": true,
    "properties": {
      "accept": {
        "items": {
          "$ref": "#/$defs/Accept"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "badge": {
        "anyOf": [
          {
            "$ref": "#/$defs/Label"
          },
          {
            "type": "null"
          }
        ]
      },
      "capture": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "changed": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "checks": {
        "items": {
          "$ref": "#/$defs/Check"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "default": {
        "anyOf": [
          {
            "$ref": "#/$defs/FieldDefault"
          },
          {
            "type": "null"
          }
        ]
      },
      "divider": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "doc": {
        "type": [
          "string",
          "null"
        ]
      },
      "enabled": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "error": {
        "type": [
          "string",
          "null"
        ]
      },
      "files": {
        "items": {
          "$ref": "#/$defs/FileRef"
        },
        "type": [
          "array",
          "null"
        ]
      },
      "ghost": {
        "anyOf": [
          {
            "$ref": "#/$defs/Ghost"
          },
          {
            "type": "null"
          }
        ]
      },
      "label": {
        "type": [
          "string",
          "null"
        ]
      },
      "many": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "mb": {
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "name": {
        "type": "string"
      },
      "open": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "style": {
        "anyOf": [
          {
            "$ref": "#/$defs/UploadStyle"
          },
          {
            "type": "null"
          }
        ]
      },
      "was": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "name"
    ],
    "type": "object"
  },
  "UploadStyle": {
    "anyOf": [
      {
        "enum": [
          "files",
          "photo"
        ],
        "type": "string"
      },
      {
        "type": "string"
      }
    ]
  },
  "Weather": {
    "properties": {
      "fog": {
        "maximum": 255,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "line": {
        "type": [
          "string",
          "null"
        ]
      },
      "sky": {
        "$ref": "#/$defs/Sky"
      },
      "storm": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "wind": {
        "type": [
          "number",
          "null"
        ]
      }
    },
    "required": [
      "sky"
    ],
    "type": "object"
  },
  "Web": {
    "additionalProperties": true,
    "properties": {
      "height": {
        "minimum": 0,
        "type": "integer"
      },
      "id": {
        "type": [
          "string",
          "null"
        ]
      },
      "show": {
        "anyOf": [
          {
            "$ref": "#/$defs/Expr"
          },
          {
            "type": "null"
          }
        ]
      },
      "src": {
        "type": "string"
      }
    },
    "required": [
      "src",
      "height"
    ],
    "type": "object"
  },
  "Working": {
    "properties": {
      "since": {
        "type": "string"
      }
    },
    "required": [
      "since"
    ],
    "type": "object"
  }
};

// src/core/check.ts
var LISTS = ["blocks", "rows", "buttons", "cells", "detail"];
var LINKS = ["url", "href", "link", "open", "src"];
var KINDS2 = Object.keys(kinds);
var isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var str2 = (v) => typeof v === "string" ? v : void 0;
var sorted2 = (o) => Object.keys(o).sort();
var linkable = (url2) => {
  const head = url2.replace(/[\u0000-\u0020\u007f-\u009f]/g, "").split(/[/?#]/, 1)[0] ?? "";
  const at2 = head.indexOf(":");
  return at2 < 0 || ["http", "https", "mailto", "tel", "sms"].includes(head.slice(0, at2).toLowerCase());
};
var imageUrl = (url2) => {
  const s = url2.trim();
  if (!s) return false;
  const clean = s.replace(/[\u0000-\u0020\u007f-\u009f]/g, "");
  const head = clean.split(/[/?#]/, 1)[0] ?? "";
  const at2 = head.indexOf(":");
  if (at2 < 0) return s.includes("/") || s.includes(".");
  const scheme = head.slice(0, at2).toLowerCase();
  if (scheme === "http" || scheme === "https") return true;
  return scheme === "data" && head.slice(at2 + 1).toLowerCase() === "image" && clean[head.length] === "/";
};
var typed = (t, v) => t === "null" ? v === null : t === "array" ? Array.isArray(v) : t === "object" ? isObj(v) : t === "integer" ? Number.isInteger(v) : typeof v === t;
function fits2(s, v) {
  if (typeof s === "boolean") return s;
  if (s.$ref !== void 0 && !fits2(defs[s.$ref.replace("#/$defs/", "")] ?? false, v)) return false;
  if (s.type !== void 0 && ![s.type].flat().some((t) => typed(t, v))) return false;
  if ("const" in s && s.const !== v) return false;
  if (s.enum && !s.enum.includes(v)) return false;
  if (s.not !== void 0 && fits2(s.not, v)) return false;
  const alts = s.anyOf ?? s.oneOf;
  if (alts && !alts.some((a) => fits2(a, v))) return false;
  if (typeof v === "number" && (v < (s.minimum ?? -Infinity) || v > (s.maximum ?? Infinity))) return false;
  if (Array.isArray(v)) {
    if (v.length < (s.minItems ?? 0) || v.length > (s.maxItems ?? Infinity)) return false;
    const items2 = s.items;
    return items2 === void 0 || v.every((x) => fits2(items2, x));
  }
  if (!isObj(v)) return true;
  if (s.required?.some((k) => !(k in v))) return false;
  return Object.entries(v).every(([k, x]) => {
    const p = s.properties?.[k] ?? s.additionalProperties;
    return p === void 0 || fits2(p, x);
  });
}
function props(s, v) {
  if (typeof s === "boolean") return {};
  const alt = (s.anyOf ?? s.oneOf)?.find((a) => fits2(a, v));
  return { ...s.$ref === void 0 ? {} : props(defs[s.$ref.replace("#/$defs/", "")] ?? false, v), ...s.properties, ...alt === void 0 ? {} : props(alt, v) };
}
var stripTracks = (xs) => xs.map((r) => isObj(r) ? { ...r, ..."detail" in r ? { detail: [] } : null, ...Array.isArray(r["children"]) ? { children: stripTracks(r["children"]) } : null } : r);
function shallow(o) {
  const top = { ...o };
  for (const k of LISTS) if (k in top && !(k === "buttons" && top["type"] === "row") && !(k === "rows" && top["type"] === "skeleton") && (k !== "detail" || top["type"] === "row")) top[k] = [];
  if (Array.isArray(top["rounds"])) top["rounds"] = top["rounds"].map((r) => isObj(r) && "blocks" in r ? { ...r, blocks: [] } : r);
  if (Array.isArray(top["tracks"])) top["tracks"] = stripTracks(top["tracks"]);
  return top;
}
function dedupWords(o) {
  const seen = /* @__PURE__ */ new Set();
  const action = (w) => isObj(o[w]) ? str2(o[w]["action"]) : void 0;
  const twice = WORDS.filter((w) => {
    const a = action(w);
    return a !== void 0 && (seen.has(a) || !seen.add(a));
  });
  const v = { ...o };
  for (const w of twice) delete v[w];
  return v;
}
var dedupTracks = (xs) => xs.map((r) => {
  if (!isObj(r)) return r;
  const v = dedupWords(r);
  if (Array.isArray(v["children"])) v["children"] = dedupTracks(v["children"]);
  return v;
});
function sentOnce(top) {
  const v = dedupWords(top);
  if (Array.isArray(v["tracks"])) v["tracks"] = dedupTracks(v["tracks"]);
  return v;
}
function trackDetails2(xs, prefix, lists) {
  xs.forEach((r, i) => {
    if (!isObj(r)) return;
    if ("detail" in r) lists.push([`${prefix}/${i}/detail`, r["detail"]]);
    if (Array.isArray(r["children"])) trackDetails2(r["children"], `${prefix}/${i}/children`, lists);
  });
}
function placed(o) {
  const lists = LISTS.filter((k) => (o["type"] !== "table" && o["type"] !== "terminal" || k !== "rows") && (o["type"] !== "row" || k !== "buttons") && (k !== "detail" || o["type"] === "row") && k in o).map((k) => [k, o[k]]);
  const rounds = Array.isArray(o["rounds"]) ? o["rounds"] : [];
  rounds.forEach((r, i) => isObj(r) && "blocks" in r && lists.push([`rounds/${i}/blocks`, r["blocks"]]));
  const tracks = Array.isArray(o["tracks"]) ? o["tracks"] : [];
  trackDetails2(tracks, "tracks", lists);
  return lists.flatMap(([at2, l]) => Array.isArray(l) ? l.map((v, i) => [`${at2}/${i}`, v]) : []);
}
var tracksHaveGesture = (xs) => xs.some((r) => isObj(r) && (WORDS.some((w) => isObj(r[w])) || Array.isArray(r["children"]) && tracksHaveGesture(r["children"])));
var hit = (v) => Array.isArray(v) ? v.some(hit) : isObj(v) && !("type" in v) && ("hits" in v && "text" in v || Object.values(v).some(hit));
function unrow(s, o) {
  if (isObj(s["rail"]) && str2(s["rail"]["label"])?.trim() === "") return "empty `rail.label`";
  if (Array.isArray(s["meta"]) && s["meta"].length > 2) return "more than two `meta` lines";
  if (Array.isArray(s["buttons"]) && s["buttons"].length > 3) return "more than three `buttons`";
  if (s["button"] != null && s["buttons"] != null) return "both `button` and `buttons`";
  const hitWhy = unhit(s);
  if (hitWhy !== void 0) return hitWhy;
  const cv = o["cells"];
  if (cv != null) {
    if (!Array.isArray(cv)) return "`cells` must be a list of rows";
    if (cv.length === 0 || cv.length > 2) return "`cells` must hold one or two rows";
    if (o["rounds"] != null) return "both `cells` and `rounds`";
    if (o["swipe"] != null) return "both `cells` and `swipe`";
    if (o["tap"] != null) return "both `cells` and `tap`";
    if (cv.some((c) => !isObj(c) || c["type"] !== "row")) return "a block other than a `row` in `cells`";
    if (cv.some((c) => isObj(c) && (c["cells"] != null || c["rail"] != null))) return "a cell row may not hold `cells` or `rail`";
  }
  return void 0;
}
function unhit(s) {
  const l = s["subtitle"];
  if (!isObj(l) || !Array.isArray(l["hits"])) return void 0;
  const text5 = l["text"];
  if (typeof text5 !== "string") return "hits on a subtitle whose text is not a plain string";
  const n = Array.from(text5).length;
  for (const r of l["hits"]) {
    const [from, to] = Array.isArray(r) ? r : [];
    if (typeof from !== "number" || typeof to !== "number") continue;
    if (from >= to) return `a hit [${from}, ${to}) that is empty or reversed`;
    if (to > n) return `a hit [${from}, ${to}) past the subtitle's ${n} characters`;
  }
  return void 0;
}
function unplaced(s) {
  const steps2 = Array.isArray(s["steps"]) ? s["steps"] : [];
  if (steps2.length === 0) return void 0;
  const at2 = s["current"] == null ? void 0 : steps2.some((x) => isObj(x) && x["id"] === s["current"]);
  const done = s["done"] === true;
  if (s["bars"] != null) return "a steps block with both steps and bars";
  if (at2 === false) return "a stepper whose current names no step";
  if (at2 === true && done) return "a stepper both done and at a current step";
  if (at2 === void 0 && !done) return "a stepper with neither a current step nor done";
  return void 0;
}
function unstat(s) {
  const pick2 = s["pick"];
  if (!isObj(pick2)) return void 0;
  if (str2(pick2["name"]) === "") return "`pick.name` is empty";
  const items2 = s["items"];
  if (!Array.isArray(items2)) return "`pick` requires `items`";
  const seen = /* @__PURE__ */ new Set();
  for (const tile of items2) {
    const id = isObj(tile) ? str2(tile["id"]) : void 0;
    if (!id) return "every tile needs a non-empty `id` when `pick` is set";
    if (seen.has(id)) return `duplicate tile id \`${id}\``;
    seen.add(id);
  }
  const def = str2(pick2["default"]);
  if (def !== void 0 && !seen.has(def)) return `\`pick.default\` \`${def}\` names no tile`;
  return void 0;
}
function unscreen(s) {
  const f = s["footer"];
  if (!isObj(f)) return void 0;
  const n = (Array.isArray(f["actions"]) ? f["actions"].length : 0) + (isObj(f["primary"]) ? 1 : 0);
  if (n === 0) return "a footer with no buttons";
  if (n > 3) return "a footer with more than three buttons";
  return void 0;
}
function unfilter(o) {
  const action = str2(o["action"]);
  const name = str2(o["name"]);
  if (!action && !name) return "a filter needs `action` or `name`";
  const fields = Array.isArray(o["fields"]) ? o["fields"].filter(isObj) : [];
  const active = Array.isArray(o["active"]) ? o["active"].filter(isObj) : [];
  return unfilterClauses(fields, active);
}
function untable(o) {
  const f = o["filters"];
  if (!isObj(f)) return void 0;
  const cols = Array.isArray(o["columns"]) ? o["columns"].filter(isObj) : [];
  const extra = Array.isArray(f["fields"]) ? f["fields"].filter(isObj) : [];
  const extraIds = /* @__PURE__ */ new Set();
  for (const x of extra) {
    const id = str2(x["id"]) ?? "";
    if (extraIds.has(id)) return `two filter fields with the id ${id}`;
    extraIds.add(id);
  }
  const fields = facetFields(cols, extra);
  for (const x of extra) if (!fields.some((y) => y["id"] === x["id"])) fields.push(x);
  const active = Array.isArray(f["active"]) ? f["active"].filter(isObj) : [];
  return unfilterClauses(fields, active);
}
function facetFields(cols, extra) {
  const fields = [];
  for (const c of cols) {
    if (c["facet"] !== true) continue;
    const id = str2(c["id"]) ?? "";
    const override = extra.find((x) => x["id"] === id);
    if (override) {
      fields.push(override);
      continue;
    }
    const kind = COLUMN_FILTER[str2(c["kind"]) ?? ""];
    if (kind) fields.push({ id, kind });
  }
  return fields;
}
var COLUMN_FILTER = { tone: "pick", pick: "pick", text: "text", number: "number", money: "number", bar: "number", date: "date", check: "bool" };
var FILTER_OPS = {
  pick: ["is", "is_not"],
  text: ["is", "is_not", "contains"],
  number: ["gt", "lt", "between", "is", "is_not"],
  date: ["between", "gt", "lt", "is"],
  bool: ["is"]
};
function unfilterClauses(fields, active) {
  const ids2 = /* @__PURE__ */ new Set();
  for (const f of fields) {
    const id = str2(f["id"]) ?? "";
    if (!id.trim()) return "a filter field needs an `id`";
    if (ids2.has(id)) return `two filter fields with the id ${id}`;
    ids2.add(id);
  }
  for (const c of active) {
    const why = unclause(fields, c);
    if (why) return why;
  }
  return void 0;
}
var ARITY2 = { is: (n) => n > 0, is_not: (n) => n > 0, contains: (n) => n === 1, gt: (n) => n === 1, lt: (n) => n === 1, between: (n) => n === 2 };
var VALUE_OK = {
  number: [(v) => /^[+-]?([0-9]+\.?[0-9]*|\.[0-9]+)$/.test(v.replace(/[,\s]/g, "")) && Number.isFinite(Number(v.replace(/[,\s]/g, ""))), "has a non-numeric value"],
  date: [(v) => /^\d{4}-\d{2}-\d{2}$/.test(v.trim()), "requires ISO YYYY-MM-DD values"],
  bool: [(v) => ["true", "false", "yes", "no", "1", "0"].includes(v.trim().toLowerCase()), "requires boolean values"]
};
function unclause(fields, c) {
  const fid = str2(c["field"]) ?? "";
  const f = fields.find((x) => x["id"] === fid);
  if (!f) return `filter clause names unknown field \`${fid}\``;
  const kind = str2(f["kind"]) ?? "";
  const op = str2(c["op"]) ?? "";
  const custom = Array.isArray(f["ops"]) ? f["ops"].filter((x) => typeof x === "string") : void 0;
  if (!(FILTER_OPS[kind] ?? []).includes(op) || custom && !custom.includes(op)) return `operator \`${op}\` is not allowed for field \`${fid}\``;
  const vals = Array.isArray(c["values"]) ? c["values"].filter((x) => typeof x === "string") : [];
  if (!vals.every((v) => v.trim() !== "") || !(ARITY2[op]?.(vals.length) ?? false)) return `operator \`${op}\` on \`${fid}\` has invalid values`;
  const check2 = VALUE_OK[kind];
  return check2 && !vals.every(check2[0]) ? `${kind} filter \`${fid}\` ${check2[1]}` : void 0;
}
function filterKeys(o) {
  const name = str2(o["name"]);
  if (!name) return [];
  const out = [name, `${name}.query`];
  if (Array.isArray(o["fields"])) {
    for (const f of o["fields"]) {
      const id = isObj(f) ? str2(f["id"]) : void 0;
      if (id) out.push(`${name}.${id}`, `${name}.${id}.op`);
    }
  }
  return out;
}
function untimelineTracks(xs) {
  for (const r of xs) {
    if (!isObj(r)) continue;
    if (Array.isArray(r["actions"])) {
      const menus = r["actions"].filter((a) => isObj(a) && Array.isArray(a["menu"]) && a["menu"].length > 0).length;
      const buttons = r["actions"].length - menus;
      if (buttons > 6) return "a timeline track takes at most six action buttons";
      if (menus > 1) return "a timeline track takes at most one action menu";
    }
    if (Array.isArray(r["children"])) {
      const why = untimelineTracks(r["children"]);
      if (why !== void 0) return why;
    }
  }
  return void 0;
}
function untimeline(s) {
  return Array.isArray(s["tracks"]) ? untimelineTracks(s["tracks"]) : void 0;
}
var Walk = class {
  constructor(app) {
    this.ids = /* @__PURE__ */ new Map();
    this.acts = /* @__PURE__ */ new Map();
    this.keys = [];
    this.rows = /* @__PURE__ */ new Set();
    this.aims = [];
    this.stage = new StoryRefs();
    this.lands = [];
    this.out = [];
    this.app = app;
  }
  block(v, at2, scope) {
    if (!isObj(v)) {
      this.out.push({ fault: "shape", kind: "", why: "a block that is no object" });
      return;
    }
    const kind = str2(v["type"]) ?? "";
    const id = str2(v["id"]);
    const tlNeed = kind === "timeline" && (v["fold"] === "one" || Array.isArray(v["tracks"]) && tracksHaveGesture(v["tracks"]));
    if (id === "") this.out.push({ fault: "unnamed", kind });
    else if (id !== void 0) {
      const first2 = this.ids.get(id);
      this.ids.set(id, at2);
      if (first2 !== void 0) this.out.push({ fault: "twice", id, at: [first2, at2] });
    } else if (kind === "island" || kind === "steps" && v["style"] === "play" || tlNeed || WORDS.some((w) => isObj(v[w]))) this.out.push({ fault: "unnamed", kind });
    const core = KINDS2.includes(kind);
    const fallback3 = isObj(v["fallback"]) ? str2(v["fallback"]["title"]) : void 0;
    if ((kind === "island" || this.app.includes(kind) && !core) && !fallback3) this.out.push({ fault: "bare", kind, id: id ?? "" });
    if (core) {
      const inner = id || scope;
      const top = shallow(v);
      if (kind === "tree") this.nodes(top, at2, inner);
      else if (kind === "command") this.commands(top, at2, inner);
      else this.sends(sentOnce(top), at2, inner);
      this.core(kind, v, top);
      const items2 = isObj(v["backdrop"]) && Array.isArray(v["backdrop"]["items"]) ? v["backdrop"]["items"] : [];
      items2.forEach((it, i) => isObj(it) && isObj(it["land"]) && typeof it["land"]["on"] === "string" && this.lands.push([at2, `${at2}/backdrop/items/${i}`, it["land"]["on"]]));
      const own2 = kind === "screen" && v["focus"] !== true || kind === "modal" || kind === "sheet";
      for (const [p, c] of placed(v)) {
        if (isObj(c) && c["type"] === "section" && c["side"] === true && !(own2 && p.startsWith("blocks/")))
          this.out.push({ fault: "shape", kind: "section", why: "side is set on a section that is not a non-focus screen's or a modal's own block" });
        this.block(c, `${at2}/${p}`, inner);
      }
    } else if (!this.app.includes(kind)) this.out.push({ fault: "unknown", kind });
  }
  nodes(v, at2, scope) {
    const held2 = ["nodes", "children"];
    this.sends(Object.fromEntries(Object.entries(v).filter(([k]) => !held2.includes(k))), at2, scope);
    for (const k of held2) (Array.isArray(v[k]) ? v[k] : []).forEach((n, i) => isObj(n) && this.nodes(n, `${at2}/${k}/${i}`, `${scope}/${str2(n["id"]) ?? ""}`));
  }
  commands(v, at2, scope) {
    const without = (o, k) => Object.fromEntries(Object.entries(o).filter(([f]) => f !== k));
    this.sends(without(v, "groups"), at2, scope);
    (Array.isArray(v["groups"]) ? v["groups"] : []).forEach((g, i) => {
      if (!isObj(g)) return;
      this.sends(without(g, "items"), `${at2}/groups/${i}`, scope);
      (Array.isArray(g["items"]) ? g["items"] : []).forEach((n, j) => isObj(n) && this.sends(n, `${at2}/groups/${i}/items/${j}`, `${scope}/${str2(n["id"]) ?? ""}`));
    });
  }
  sends(v, at2, scope) {
    if (Array.isArray(v)) return v.forEach((x, i) => (isObj(x) || Array.isArray(x)) && this.sends(x, `${at2}/${i}`, scope));
    if (!isObj(v)) return;
    if (("values" in v && "menu" in v || "bars" in v) && "id" in v) scope = `${scope}/${JSON.stringify(v["id"])}`;
    for (const k of LINKS) {
      const url2 = str2(v[k]);
      if (url2 !== void 0 && !linkable(url2)) this.out.push({ fault: "link", at: at2, url: url2 });
    }
    const action = str2(v["action"]);
    if (action !== void 0) {
      const key = JSON.stringify([scope, action]);
      const first2 = this.acts.get(key);
      this.acts.set(key, at2);
      if (first2 !== void 0) this.out.push({ fault: "act-twice", block: scope, action, at: [first2, at2] });
    }
    const value2 = str2(v["value"]);
    for (const k of sorted2(v)) if (k !== "fallback" && (isObj(v[k]) || Array.isArray(v[k]))) this.sends(v[k], `${at2}/${k}`, (k === "acts" || k === "muted") && value2 !== void 0 ? `${scope}/${value2}` : scope);
  }
  core(kind, o, top) {
    const def = defs[kinds[kind] ?? ""];
    if (!fits2({ $ref: "#/$defs/Block" }, top) || typeof def !== "object") {
      this.out.push({ fault: "shape", kind, why: "a block that does not fit its kind" });
    } else {
      const known = props(def, top);
      for (const field2 of sorted2(top)) if (!(field2 in known) && field2 !== "type" && field2 !== "fallback") this.out.push({ fault: "extra", kind, field: field2 });
      const why = kind === "steps" ? storyUnfit(top) ?? unplaced(top) : kind === "row" ? unrow(top, o) : kind === "stat" ? unstat(top) : kind === "screen" ? unscreen(top) : kind === "timeline" ? untimeline(top) : kind === "filter" ? unfilter(o) : kind === "table" ? untable(o) : void 0;
      if (why !== void 0) this.out.push({ fault: "shape", kind, why });
      if (Object.entries(o).some(([f, v]) => (kind !== "row" || f !== "subtitle") && hit(v))) this.out.push({ fault: "shape", kind, why: "hits on a label that is not a row's subtitle" });
    }
    const topFields = Array.isArray(o["fields"]) ? o["fields"] : [];
    const groupedFields = Array.isArray(o["groups"]) ? o["groups"].flatMap((g) => isObj(g) && Array.isArray(g["fields"]) ? g["fields"] : []) : [];
    const fields = kind === "form" || kind === "config" ? [...topFields, ...groupedFields] : [];
    const pick2 = kind === "stat" && isObj(o["pick"]) ? str2(o["pick"]["name"]) : void 0;
    const tlKey = kind === "timeline" && o["fold"] === "one" ? str2(o["id"]) : void 0;
    const names3 = kind === "chips" || kind === "choice" ? [o["name"]] : kind === "filter" ? filterKeys(o) : kind === "stat" ? pick2 ? [pick2] : [] : kind === "timeline" ? tlKey ? [tlKey] : [] : fields.map((f) => isObj(f) ? f["name"] : void 0);
    for (const n of names3) if (typeof n === "string") this.keys.push(n);
    const id = str2(o["id"]);
    if ((kind === "list" || kind === "table") && id !== void 0) this.rows.add(id);
    if (kind === "message" || kind === "steps") this.stage.walk(kind, o, id, this.keys);
    for (const f of fields) if (isObj(f) && f["type"] === "search" && typeof f["name"] === "string" && typeof f["filters"] === "string") this.aims.push([f["name"], f["filters"]]);
  }
};
function gets(v, out) {
  if (Array.isArray(v)) return v.forEach((x) => gets(x, out));
  if (!isObj(v)) return;
  const keys = Object.keys(v);
  const get2 = str2(v["get"]);
  if (keys.length === 1 && get2 !== void 0) return out.push(get2);
  for (const k of keys) if (k !== "calc") gets(v[k], out);
}
function check(screen2, app = []) {
  const w = new Walk(app);
  for (const kind of app) if (KINDS2.includes(kind)) w.out.push({ fault: "clash", kind });
  if (isObj(screen2) && isObj(screen2["state"])) w.keys.push(...sorted2(screen2["state"]));
  w.block(screen2, "", "");
  for (const [field2, id] of w.aims) if (!w.rows.has(id)) w.out.push({ fault: "aim", field: field2, id });
  w.out.push(...w.stage.faults(w.ids));
  for (const [holder, item, on] of w.lands) if (`${w.ids.get(on) ?? holder}/`.startsWith(`${holder}/`)) w.out.push({ fault: "land", item, on });
  const declared = /* @__PURE__ */ new Set();
  const twice = w.keys.filter((k) => declared.has(k) || !declared.add(k));
  const used = [];
  gets(screen2, used);
  const state = /* @__PURE__ */ new Set([...twice, ...used.filter((k) => !declared.has(k))]);
  for (const key of [...state].sort()) w.out.push({ fault: "state", key });
  return w.out;
}
function named3(v, out) {
  if (Array.isArray(v)) return v.forEach((x) => named3(x, out));
  if (!isObj(v)) return;
  const action = str2(v["action"]);
  if (action !== void 0) out.add(action);
  for (const x of Object.values(v)) named3(x, out);
}
function actions(screen2) {
  const out = /* @__PURE__ */ new Set();
  named3(screen2, out);
  return [...out].sort();
}

// src/core/kind/hero.ts
var heroArt = (url2) => {
  const s = url2?.trim();
  return s && imageUrl(s) ? s : void 0;
};
var masked = (c) => {
  const n = c.charCodeAt(0);
  return c === '"' || c === "\\" || n < 32 || n >= 127 && n <= 159 ? `%${n.toString(16).toUpperCase().padStart(2, "0")}` : c;
};
var heroMask = (url2) => `url("${[...url2].map(masked).join("")}")`;

// src/core/kind/toolbar.ts
var slots = (b) => {
  const all = [
    ["start", b.start ?? []],
    ["center", b.center ?? []],
    ["end", b.end ?? []]
  ];
  return all.filter(([name, items2]) => name !== "center" || items2.length);
};
var sent = (i) => i.confirm && i.tap?.action ? { tap: null, action: i.tap.action, values: i.tap.values ?? null, confirm: i.confirm } : { tap: i.tap ?? null, confirm: i.confirm ?? null };
var act = (i) => i.group?.length ? i.group.flatMap(act) : [{ label: i.label, icon: i.icon ?? null, ...sent(i), menu: i.menu ?? null, style: i.style ?? null, pressed: i.pressed ?? null }];
var folded = (b) => slots(b).flatMap(([, items2]) => items2.filter((i) => i.priority === "low").flatMap(act));

// src/core/kind/alert.ts
var marks = { ok: "\u2713", warn: "!", bad: "\xD7" };
var alertMark = (b) => b.icon?.trim() ? b.icon : marks[b.tone ?? ""] ?? "i";
var alertDismiss = (b) => typeof b.dismiss === "string" ? b.dismiss : null;
var alertDismissible = (b) => b.dismiss === true || typeof b.dismiss === "string";

// src/core/kind/section.ts
var deviceClass = (b) => `dev ${b.frame ?? ""}${b.first ? " first" : ""}${b.anchor === "end" ? " end" : ""}`;

// src/core/kind/button.ts
var buttonGroup = (b) => {
  const btn = b?.["type"] === "button" ? b : {};
  return typeof btn.group === "string" && btn.group.trim() ? btn.group : null;
};

// src/core/kind/steps/ticks.ts
var ticksReading = (i) => i.meta ? `${i.label} \xB7 ${i.meta}` : i.label;
var ticksTappable = (t) => (t.items ?? []).some((i) => i.tap != null);
var ticksName = (t) => t.title?.trim() ? t.title : "Status tracker";
function ticksShown(t) {
  const items2 = t.items ?? [];
  for (let i = items2.length - 1; i >= 0; i--) if (items2[i]?.current === true) return i;
  return items2.length - 1;
}
var ticksEmpty = (t) => t.empty?.trim() ? t.empty : "No status history";
function ticksKey(key, at2, n) {
  if (key === "ArrowLeft") return Math.max(0, at2 - 1);
  if (key === "ArrowRight") return Math.min(n - 1, at2 + 1);
  if (key === "Home") return 0;
  return key === "End" ? n - 1 : null;
}

// src/core/kind/nav/trail.ts
var crumbMost = (b) => Math.max(2, b.max_visible ?? 4);
function crumbTrail(b) {
  const n = (b.items ?? []).length;
  const most = crumbMost(b);
  const run2 = (a, z) => Array.from({ length: Math.max(0, z - a) }, (_, i) => a + i);
  if (n <= most) return { shown: run2(0, n), folded: [] };
  const tail2 = most > 2 ? 2 : 1;
  return { shown: [0, null, ...run2(n - tail2, n)], folded: run2(1, n - tail2) };
}
var STEP = { ArrowDown: 1, ArrowUp: -1 };
function crumbStep(key, at2, n) {
  const d = STEP[key];
  return d == null || n === 0 ? -1 : (at2 + d + n) % n;
}

// src/core/kind/pagination.ts
function pageWindow(page, pages2) {
  const n = Math.max(1, pages2);
  const cur = Math.min(Math.max(page, 1), n);
  const run2 = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  if (n <= 7) return run2(1, n);
  let mid2 = run2(cur - 1, cur + 1);
  if (cur <= 4) mid2 = run2(2, 5);
  else if (cur >= n - 3) mid2 = run2(n - 4, n - 1);
  const out = [1];
  if ((mid2[0] ?? 0) > 2) out.push(null);
  out.push(...mid2);
  if (out[out.length - 1] !== n - 1) out.push(null);
  out.push(n);
  return out;
}
var pageSize = (p) => p.per_page != null && p.per_page > 0 ? p.per_page : 20;
var pageCount = (p) => Math.max(1, p.pages ?? (p.total != null ? Math.ceil(p.total / pageSize(p)) : 1));
var pageAt = (p) => Math.min(Math.max(p.page, 1), pageCount(p));
var pageOf = (p) => `Page ${pageAt(p)} of ${pageCount(p)}`;
function pageRange(p) {
  if (p.total == null) return pageOf(p);
  if (p.total === 0) return "0 of 0";
  const size = pageSize(p);
  const first2 = (pageAt(p) - 1) * size + 1;
  return `${Math.min(first2, p.total)}\u2013${Math.min(first2 + size - 1, p.total)} of ${p.total}`;
}
function pageFilled(v, page, size) {
  if (typeof v === "string") return v.split("{page}").join(String(page)).split("{per_page}").join(String(size));
  if (Array.isArray(v)) return v.map((x) => pageFilled(x, page, size));
  if (typeof v === "object" && v !== null) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pageFilled(x, page, size)]));
  return v;
}

// src/core/icon.ts
var points2 = (p) => p.map((xy) => xy.join(",")).join(" ");
function lineIcon(name) {
  if (!name || !Object.prototype.hasOwnProperty.call(icons, name)) return null;
  return (icons[name] ?? []).map((m) => {
    if ("line" in m) return ["polyline", { points: points2(m.line) }];
    if ("shape" in m) return ["polygon", { points: points2(m.shape) }];
    if ("rect" in m) return ["rect", { x: String(m.rect.x), y: String(m.rect.y), width: String(m.rect.w), height: String(m.rect.h), rx: String(m.rect.r) }];
    return ["circle", { cx: String(m.circle.x), cy: String(m.circle.y), r: String(m.circle.r) }];
  });
}

// src/core/kind/sidebar.ts
var sideTabs = (b, extra = false) => {
  const all = [...b.groups.filter((g) => !g.wide).flatMap((g) => g.links), ...b.footer ?? []];
  const tabs = all.length <= 5 && !extra ? all : all.slice(0, 4);
  const rest = all.slice(tabs.length);
  return { tabs, more: rest.length > 0 || extra, here: rest.some((l) => l.current || "children" in l && l.children?.some((k) => k.current)) };
};
var sideIcon = (l) => [l.icon || l.label.slice(0, 1).toUpperCase(), /^[A-Z]{2}$/.test(l.icon ?? "")];
var sideCount = (b) => [b.count > 99 ? "99+" : String(b.count), `${b.count} ${b.tone === "bad" ? "need attention" : "new"}`];
var isParent = (l) => "children" in l && !!l.children?.length;
var isMenu = (l) => "menu" in l && !!l.menu?.length;
function sideSheet(b, only, extra = [], word2 = "More", off2) {
  const id = b.id ?? "side";
  const to = [];
  let n = 0;
  let here = null;
  const row2 = (title, go, current, badge, bad = false, muted = false) => {
    const rid = `${id}-r${n++}`;
    if (current) here = rid;
    const at2 = go === null ? null : { action: "side", values: { at: to.push(go) - 1 } };
    const own2 = at2 ? { tap: at2 } : {};
    const tap = muted ? { muted: own2 } : { ...own2, ...at2 ? { accessory: "chevron" } : {} };
    return { type: "row", id: rid, title, ...bad ? { style: "destructive" } : {}, ...badge ? { badge: { text: sideCount(badge)[0], tone: badge.tone === "bad" ? "bad" : null } } : {}, ...tap };
  };
  const named4 = (l) => l.icon && !sideIcon(l)[1] && !lineIcon(l.icon) ? `${l.icon}  ${l.label}` : l.label;
  const goes = (l) => {
    const m = "muted" in l ? l.muted : null;
    if (m) return m.tap ? { label: l.label, tap: m.tap } : null;
    return l.href && linkable(l.href) ? l.href : null;
  };
  const list3 = (k, ls) => ls.length ? [{ type: "list", id: `${id}-${k}`, rows: ls.map((l) => row2(named4(l), goes(l), l.current, l.badge, false, "muted" in l && !!l.muted)) }] : [];
  const actList = (k, acts2) => acts2.length ? [{ type: "list", id: `${id}-${k}`, rows: acts2.map((a) => row2(a.label, actionOf(a) && off2?.has(actionOf(a) ?? "") ? null : a, false, null, a.tone === "bad")) }] : [];
  if (only) return { sheet: { id: `${id}-sheet`, title: only.label, blocks: isMenu(only) ? actList("only", only.menu) : list3("only", ("children" in only ? only.children : null) ?? []) }, to, here };
  const { tabs } = sideTabs(b, extra.length > 0);
  const blocks = b.groups.flatMap((g, gi) => {
    if (g.wide) return [];
    const left = g.links.filter((l) => !tabs.includes(l));
    const parents = left.filter(isParent).map((l, pi) => ({ type: "section", id: `${id}-g${gi}p${pi}`, header: l.label, blocks: list3(`g${gi}p${pi}l`, l.children) }));
    const inner = [...list3(`g${gi}`, left.filter((l) => !isParent(l))), ...parents];
    return g.title && inner.length ? [{ type: "section", id: `${id}-g${gi}s`, header: g.title, blocks: inner }] : inner;
  });
  const footLeft = (b.footer ?? []).filter((l) => !tabs.includes(l));
  const footMenus = footLeft.filter(isMenu).map((l, fi) => ({ type: "section", id: `${id}-fp${fi}`, header: l.label, blocks: actList(`fp${fi}l`, l.menu) }));
  const foot = [...list3("foot", footLeft.filter((l) => !isMenu(l))), ...footMenus];
  const rows = extra.map((t, i) => row2(t, i));
  const menu = rows.length ? [{ type: "list", id: `${id}-menu`, rows }] : [];
  return { sheet: { id: `${id}-sheet`, title: word2, blocks: [...blocks, ...foot, ...menu] }, to, here };
}

// src/core/kind/diff.ts
var RUN = 8;
var KEEP = 3;
var STATUS = { added: "added", deleted: "deleted", renamed: "renamed", binary: "binary" };
var TRIM = { lockfile: "lockfile", generated: "generated", "too-big": "too big" };
function diffMark(line2) {
  if (line2.startsWith("+")) return "add";
  return line2.startsWith("-") ? "del" : "ctx";
}
function diffHead(b) {
  const tags = [STATUS[b.status ?? ""], TRIM[b.trimmed ?? ""]].filter((t) => t != null);
  const counts = [];
  if (b.added != null) counts.push(["add", `+${b.added}`]);
  if (b.removed != null) counts.push(["del", `\u2212${b.removed}`]);
  return { file: b.from != null ? `${b.from} \u2192 ${b.file}` : b.file, tags, counts, hunks: b.trimmed == null && b.hunks.length > 0 };
}
function diffNumbers(old, now2, lines3) {
  if (old == null && now2 == null) return null;
  let [o, n] = [old ?? null, now2 ?? null];
  return lines3.map((l) => {
    const c = l.charAt(0);
    const [onOld, onNew] = [c !== "+" && c !== "\\", c !== "-" && c !== "\\"];
    const at2 = [onOld && o != null ? String(o) : "", onNew && n != null ? String(n) : ""];
    if (onOld && o != null) o += 1;
    if (onNew && n != null) n += 1;
    return at2;
  });
}
function diffFolds(lines3) {
  const out = [];
  let start2 = 0;
  [...lines3, "+"].forEach((l, i) => {
    if (!/^[-+\\]/.test(l)) return;
    if (i - start2 > RUN) out.push([start2 + KEEP, i - KEEP]);
    start2 = i + 1;
  });
  return out;
}

// src/core/kind/boxplot.ts
var close = (v) => Math.abs(v - Math.round(v)) < 1e-6;
var decimals2 = (v) => [0, 1].find((d) => close(v * 10 ** d)) ?? 2;
var values = (x) => [x.min, x.q1, x.median, x.q3, x.max, ...x.outliers ?? []];
function places(p) {
  return p.boxes.reduce((d, x) => Math.max(d, ...values(x).map(decimals2)), 0);
}
function boxFallback(p) {
  const d = places(p), u = p.unit ? ` ${p.unit}` : "";
  const f = { title: p.title };
  if (p.boxes.length) f.subtitle = p.boxes.map((x) => `${x.name} median ${x.median.toFixed(d)}${u}`).join(", ");
  if (p.tap) f.tap = p.tap;
  return f;
}

// src/core/kind/gauge.ts
var clamp2 = (v) => Math.max(0, Math.min(100, Math.round(v)));
var has = (v) => typeof v === "number";
var gaugeEmpty = (g) => g.empty || "No data yet";
var gaugeNumber = (g) => has(g.value) ? String(clamp2(g.value)) : "\u2013";
function gaugeMark(g) {
  const v = g.value;
  if (!has(v)) return null;
  return (g.marks ?? []).reduce((on, m) => m.at <= v && (!on || m.at > on.at) ? m : on, null);
}
function gaugeReading(g) {
  if (!has(g.value)) return null;
  const m = gaugeMark(g);
  return m ? `${gaugeNumber(g)}, ${m.label}` : gaugeNumber(g);
}
var sideFigure = (s) => s.text ?? (has(s.value) ? String(clamp2(s.value)) : "\u2013");
var sideReading = (s) => s.sub ? `${sideFigure(s)}, ${s.sub}` : sideFigure(s);
function gaugeFallback(g) {
  const sides = (g.sides ?? []).map((s) => `${s.label} ${sideReading(s)}`);
  return { title: g.title, subtitle: [gaugeReading(g) ?? gaugeEmpty(g), ...sides].join(" \xB7 ") };
}

// src/core/field/match.ts
function hits(text5, q) {
  const t = text5.toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => t.includes(w));
}
function typing(send2, busy, wait = 250) {
  let due;
  let flying = false;
  let next;
  const go = (q) => {
    flying = true;
    busy(true);
    void Promise.resolve(send2(q)).then(land, land);
  };
  const land = () => {
    flying = false;
    const q = next;
    next = void 0;
    if (q === void 0) busy(false);
    else go(q);
  };
  const now2 = (q) => {
    clearTimeout(due);
    if (flying) next = q;
    else go(q);
  };
  const key = (q) => {
    clearTimeout(due);
    due = setTimeout(() => now2(q), wait);
  };
  return { key, now: now2 };
}
var rec2 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
function text3(v) {
  if (typeof v === "string" || typeof v === "number") return String(v);
  return rec2(v) ? text3(v["text"]) : "";
}
function said(r) {
  if (!rec2(r)) return "";
  if (Array.isArray(r["cells"])) {
    const rail = rec2(r["rail"]) ? [text3(r["rail"]["label"]), text3(r["rail"]["sub"])] : [];
    return [...rail, ...r["cells"].map(said)].join(" ");
  }
  return (rec2(r["cells"]) ? Object.values(r["cells"]) : [r["title"], r["subtitle"], r["value"]]).map(text3).join(" ");
}
function each(v, f) {
  if (Array.isArray(v)) return v.forEach((x) => each(x, f));
  if (!rec2(v)) return;
  f(v);
  each(v["blocks"], f);
}
function seeks(screen2, state) {
  const rows = {};
  const aims = [];
  each(screen2, (b) => {
    if ((b["type"] === "list" || b["type"] === "table") && typeof b["id"] === "string" && Array.isArray(b["rows"])) rows[b["id"]] = b["rows"];
    const chrome = b["type"] === "screen" && rec2(b["chrome"]) && rec2(b["chrome"]["search"]) ? [{ ...b["chrome"]["search"], type: "search" }] : [];
    const grouped3 = Array.isArray(b["groups"]) ? b["groups"].flatMap((g) => rec2(g) && Array.isArray(g["fields"]) ? g["fields"] : []) : [];
    const fields = b["type"] === "form" || b["type"] === "config" ? [...Array.isArray(b["fields"]) ? b["fields"] : [], ...grouped3] : chrome;
    for (const x of Array.isArray(fields) ? fields : []) if (rec2(x) && x["type"] === "search" && typeof x["name"] === "string" && typeof x["filters"] === "string") aims.push([x["name"], x["filters"]]);
  });
  const out = {};
  for (const [name, id] of aims) {
    const all = (rows[id] ?? []).filter((r) => !(rec2(r) && r["group"]));
    const q = String(state[name] ?? "");
    out[id] = { name, q, n: all.filter((r) => hits(said(r), q)).length, m: all.length };
  }
  return out;
}

// src/core/kind/tree.ts
var treeEmpty = (t) => t.empty || "Nothing here";
function treeFallback(t) {
  const top = t.nodes.map((n) => n.label);
  return { title: t.title ?? "Tree", subtitle: top.length ? top.join(" \xB7 ") : treeEmpty(t) };
}

// src/core/kind/command.ts
var commandEmpty = (b) => b.empty ?? "No results";
function commandFallback(b) {
  const all = b.groups.flatMap((g) => g.items.map((c) => c.label));
  const e = commandEmpty(b);
  const none = typeof e === "string" ? e : e.title;
  return { title: b.placeholder ?? "Commands", subtitle: all.length ? all.join(" \xB7 ") : none };
}

// src/core/built.ts
var checked = /* @__PURE__ */ Symbol("built");
var KINDS3 = Object.keys(hooks);
var LISTS2 = ["blocks", "rows", "buttons", "peek", "cells", "detail"];
var DRAWN = ["row", "text", "island"];
var NAMED = ["title", "label", "header", "question", "name", "file", "command", "source", "src"];
var isObj2 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var isTable = (o) => o["type"] === "table" && Array.isArray(o["columns"]) && Array.isArray(o["rows"]);
var isFilter = (o) => o["type"] === "filter" && Array.isArray(o["fields"]);
var isPlot = (o) => isPlotted(o) && typeof o["title"] === "string" && Array.isArray(o["series"]);
var isBoxplot = (o) => (o["type"] === "boxplot" || o["type"] === "chart" && o["chart"] === "box") && typeof o["title"] === "string" && Array.isArray(o["boxes"]);
var isGauge = (o) => o["type"] === "gauge" && typeof o["title"] === "string";
var isTree = (o) => o["type"] === "tree" && Array.isArray(o["nodes"]);
var isCommand = (o) => o["type"] === "command" && Array.isArray(o["groups"]);
var text4 = (o, k) => typeof o[k] === "string" && o[k] !== "" ? o[k] : void 0;
function tabled(t) {
  const rows = t.rows.filter((r) => !r.group).map((r) => worked(t, r));
  const n = rows.length;
  const sum = t.columns.find((c) => c.total === "sum");
  const v = sum && total(sum, rows);
  const count = `${n} row${n === 1 ? "" : "s"}`;
  const sub = sum && v ? `${count} \xB7 total ${sum.label.toLowerCase()} ${unit(sum) ?? ""}${v[1]}` : count;
  return { title: t.title ?? "Table", subtitle: sub };
}
function plain2(o, kind) {
  if (isTable(o)) return tabled(o);
  if (isFilter(o)) return filterFallback(o);
  if (isPlot(o)) return fallback(o);
  if (isBoxplot(o)) return boxFallback(o);
  if (isGauge(o)) return gaugeFallback(o);
  if (isTerminal(o)) return fallback2(o);
  if (isTree(o)) return treeFallback(o);
  if (isCommand(o)) return commandFallback(o);
  if (kind === "skeleton") return { title: text4(o, "label") ?? LOADING };
  const subtitle = text4(o, kind === "alert" ? "body" : "subtitle");
  const f = { title: NAMED.map((k) => text4(o, k)).find((t) => t !== void 0) ?? kind };
  if (subtitle !== void 0) f.subtitle = subtitle;
  if (isObj2(o["tap"])) f.tap = o["tap"];
  return f;
}
var copy = (v) => isObj2(v) ? fill({ ...v }) : v;
var each2 = (l) => Array.isArray(l) ? l.map(copy) : l;
var fillTracks = (xs) => xs.map((r) => isObj2(r) ? { ...r, ..."detail" in r ? { detail: each2(r["detail"]) } : null, ...Array.isArray(r["children"]) ? { children: fillTracks(r["children"]) } : null } : r);
function fill(o) {
  const kind = typeof o["type"] === "string" ? o["type"] : "";
  if (KINDS3.includes(kind) && !DRAWN.includes(kind) && o["fallback"] === void 0) o["fallback"] = plain2(o, kind);
  for (const k of LISTS2) if (k in o && !(k === "buttons" && kind === "row") && (k !== "detail" || kind === "row")) o[k] = each2(o[k]);
  if (kind === "hover_card" && isObj2(o["trigger"])) o["trigger"] = copy(o["trigger"]);
  if (kind === "card" && isObj2(o["front"])) o["front"] = copy(o["front"]);
  if (Array.isArray(o["rounds"])) o["rounds"] = o["rounds"].map((r) => isObj2(r) && "blocks" in r ? { ...r, blocks: each2(r["blocks"]) } : r);
  if (Array.isArray(o["tracks"])) o["tracks"] = fillTracks(o["tracks"]);
  return o;
}
function built(screen2) {
  const out = { ...screen2, [checked]: true };
  fill(out);
  return out;
}

// src/core/share.ts
var isObj3 = (v) => typeof v === "object" && v !== null;
function share(prev, next) {
  if (!isObj3(prev) || !isObj3(next) || Array.isArray(prev) !== Array.isArray(next)) return next;
  const out = next;
  const keys = Object.keys(next);
  let same = keys.length === Object.keys(prev).length;
  for (const k of keys) {
    const v = share(prev[k], next[k]);
    if (v !== next[k]) out[k] = v;
    same = same && k in prev && v === prev[k];
  }
  return same ? prev : next;
}

// src/core/haptic.ts
var PATTERNS2 = /* @__PURE__ */ new Map([
  ["light", [10]],
  ["success", [10, 60, 10]],
  ["warning", [30, 60, 30]],
  ["heavy", [40]]
]);
function haptic(h) {
  const p = typeof h === "string" ? PATTERNS2.get(h) : void 0;
  if (p && typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(p);
}

// src/core/settled.ts
var settledGlyph = (tone) => {
  if (tone === "bad" || tone === "fail") return "\u2715";
  if (tone === "warn" || tone === "needs") return "!";
  return "\u2713";
};

// src/core/nonce.ts
var nonce = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");

// src/core/field/picker.ts
var SEGMENTS = 4;
var AUTO_SEARCH = 8;
var once = (all) => [...new Set(all.filter((o) => o != null && o !== "").map(String))];
var choices = (x) => once([x.value, ...x.options ?? []]);
var segments = (x) => {
  if (x.as !== "segmented") return null;
  const all = once([...x.options ?? [], x.value]);
  return all.length <= SEGMENTS ? all : null;
};
var searched = (x) => !!(x.multi || x.create || x.query || x.search === true || x.search == null && segments(x) == null && (x.options?.length ?? 0) >= AUTO_SEARCH);
function shortlist(x, q, picked2) {
  const all = choices(x);
  const words2 = q.toLowerCase().split(/\s+/).filter(Boolean);
  const typed2 = q.trim();
  const known = [...all, ...picked2].some((o) => o.toLowerCase() === typed2.toLowerCase());
  const hits2 = all.filter((o) => words2.every((w) => o.toLowerCase().includes(w)) && !(x.multi && picked2.includes(o)));
  return { hits: hits2, add: x.create && typed2 && !known ? typed2 : null };
}

// src/core/field/currency.ts
function grouped2(text5) {
  const minus = text5.trimStart().startsWith("-") ? "-" : "";
  const kept2 = text5.replace(/[^\d.]/g, "");
  const at2 = kept2.indexOf(".");
  const whole = (at2 < 0 ? kept2 : kept2.slice(0, at2)).replace(/^0+/, "") || (/^[0.]/.test(kept2) ? "0" : "");
  const part = at2 < 0 ? "" : `.${kept2.slice(at2 + 1).replace(/\./g, "")}`;
  return minus + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + part;
}
function ungrouped(shown3) {
  const raw = shown3.replace(/,/g, "").trim();
  const n = Number(raw);
  return raw && raw !== "-" && raw !== "." && Number.isFinite(n) ? n : null;
}
var kept = (typed2, at2) => typed2.slice(0, at2).replace(/[^\d.]/g, "").length;
function caret(shown3, count) {
  let seen = 0;
  for (let i = 0; i < shown3.length; i++) {
    if (seen === count) return i;
    if (/[\d.]/.test(shown3.charAt(i))) seen++;
  }
  return shown3.length;
}

// src/core/field/code.ts
function codeDigits(text5, len) {
  return text5.replace(/[^0-9]/g, "").slice(0, Math.max(1, len));
}

// src/core/field/slider.ts
var reads = (x, n) => {
  const t = String(Number(n.toFixed(6)));
  return x.unit ? `${t}\xA0${x.unit}` : t;
};
var along = (x, n) => x.max > x.min ? Math.min(1, Math.max(0, (n - x.min) / (x.max - x.min))) : 0;

// src/core/field/tick.ts
var tickHeld = (x, v) => !!x.error && v !== false && String(v ?? "") === String(x.value ?? "");

// src/core/field/date.ts
var dayStart = (x, locale) => x.value ?? (x.today === true ? locale.today ?? "" : "");
var dayShown = (day, locale) => dated(day, locale.era === "be", locale.lang === "th");
var civil = (z0) => {
  const z = z0 + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const m = mp < 10 ? mp + 3 : mp - 9;
  return [yoe + era * 400 + (m <= 2 ? 1 : 0), m, doy - Math.floor((153 * mp + 2) / 5) + 1];
};
var first = (y0, m0) => {
  const at2 = y0 * 12 + m0 - 1;
  const ym = Math.floor(at2 / 12);
  const m = at2 - ym * 12 + 1;
  const y = m <= 2 ? ym - 1 : ym;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (m > 2 ? m - 3 : m + 9) + 2) / 5);
  return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468;
};
var pad = (n, w) => String(n).padStart(w, "0");
var iso = (n) => {
  const [y, m, d] = civil(n);
  return `${pad(y, 4)}-${pad(m, 2)}-${pad(d, 2)}`;
};
var num2 = (day) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  const n = first(Number(m[1]), Number(m[2])) + Number(m[3]) - 1;
  return iso(n) === day ? n : null;
};
var TOKENS = {
  today: ["dpToday", (t) => [t, t]],
  yesterday: ["dpYesterday", (t) => [t - 1, t - 1]],
  "last-7-days": ["dpLast7", (t) => [t - 6, t]],
  "last-30-days": ["dpLast30", (t) => [t - 29, t]],
  "this-month": ["dpThisMonth", (t, y, m) => [first(y, m), t]],
  "last-month": ["dpLastMonth", (_, y, m) => [first(y, m - 1), first(y, m) - 1]],
  "this-quarter": ["dpThisQuarter", (t, y, m) => [first(y, Math.floor((m - 1) / 3) * 3 + 1), t]]
};
function presetSpan(p, today2, min, max) {
  let span;
  if (typeof p === "string") {
    const t = today2 == null ? null : num2(today2);
    const rule2 = TOKENS[p];
    if (t == null || !rule2) return null;
    const [y, m] = civil(t);
    span = rule2[1](t, y, m);
  } else {
    const [a = "", b = a] = p.value.split("/");
    const [x, y] = [num2(a), num2(b)];
    span = x == null || y == null ? null : [x, y];
  }
  if (!span) return null;
  const lo = Math.max(span[0], (min ? num2(min) : null) ?? -Infinity);
  const hi = Math.min(span[1], (max ? num2(max) : null) ?? Infinity);
  return lo <= hi ? [iso(lo), iso(hi)] : null;
}
var presetLabel = (p, word2) => typeof p === "string" ? word2(TOKENS[p]?.[0] ?? "") : p.label;
function monthOf(day, by) {
  const n = num2(day);
  if (n == null) return null;
  const [y, m] = civil(n);
  return iso(first(y, m + by));
}
function dayGrid(start2) {
  const n = num2(start2);
  if (n == null) return [];
  const lead = ((n + 4) % 7 + 7) % 7;
  const m = start2.slice(5, 7);
  const out = Array.from({ length: lead }, () => null);
  for (let d = n; iso(d).slice(5, 7) === m; d++) out.push(iso(d));
  return out;
}
var daySpan = (a, b) => {
  const [x, y] = [num2(a), num2(b)];
  return x == null || y == null ? 0 : y - x + 1;
};
var monthHeading = (start2, locale) => dayShown(start2, locale).replace(/^\d+ /, "");
var dayClicked = (pending, day) => pending == null ? { pending: day, range: null } : { pending: null, range: pending <= day ? `${pending}/${day}` : `${day}/${pending}` };

// src/core/field/number.ts
var PLACES = 6;
var numStride = (x) => x.step != null && x.step > 0 ? x.step : 1;
function numClamp(x, n) {
  const lo = x.min ?? -Infinity;
  const held2 = Math.min(Math.max(n, lo), Math.max(x.max ?? Infinity, lo));
  if (x.precision == null) return held2;
  const k = 10 ** Math.min(x.precision, PLACES);
  return Math.round(held2 * k) / k;
}
var numStepped = (x, n, times) => numClamp(x, n + numStride(x) * times);
var numShown = (x, n) => x.precision == null ? String(Number(n.toFixed(PLACES))) : n.toFixed(Math.min(x.precision, PLACES));
var numCan = (x, n, up) => !x.disabled && !x.read_only && (up ? x.max == null || n < x.max : x.min == null || n > x.min);
function numCommitted(x, text5, was) {
  const t = text5.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? numClamp(x, n) : was;
}
function numKeyed(x, key, shift, n) {
  const times = shift ? 10 : 1;
  if (key === "ArrowUp") return numStepped(x, n, times);
  if (key === "ArrowDown") return numStepped(x, n, -times);
  if (key === "Home") return x.min ?? null;
  if (key === "End") return x.max ?? null;
  return null;
}

// src/core/field/cascader.ts
var AUTO_SEARCH2 = 8;
var branch = (o) => (o.children?.length ?? 0) > 0;
function casWalk(x, path) {
  let level = x.options;
  const out = [];
  for (const v of path) {
    const o = level.find((c) => c.value === v);
    if (!o) return null;
    out.push(o);
    level = o.children ?? [];
  }
  return out;
}
var casSeparator = (x) => x.path_separator ?? " / ";
var casLabels = (x, path) => (casWalk(x, path) ?? []).map((o) => o.label);
function casPaths(x) {
  const out = [];
  const go = (level, at2) => {
    for (const o of level.filter((c) => !c.disabled)) {
      const here = { values: [...at2.values, o.value], labels: [...at2.labels, o.label] };
      if (!branch(o) || x.change_on_select) out.push(here);
      go(o.children ?? [], here);
    }
  };
  go(x.options, { values: [], labels: [] });
  return out;
}
function casSearched(x) {
  const count = (l) => l.reduce((n, o) => n + 1 + count(o.children ?? []), 0);
  return x.search ?? count(x.options) >= AUTO_SEARCH2;
}
function casFound(x, q) {
  const words2 = q.toLowerCase().split(/\s+/).filter(Boolean);
  return casPaths(x).filter((p) => words2.every((w) => p.labels.join(" ").toLowerCase().includes(w)));
}
function casColumns(x, trail) {
  const out = [x.options];
  for (const o of casWalk(x, trail) ?? []) if (branch(o)) out.push(o.children ?? []);
  return out;
}
var casEnds = (x, o) => !o.disabled && (!branch(o) || !!x.change_on_select);
var casOpens = (o) => !o.disabled && branch(o);
var pathOf = (v) => Array.isArray(v) ? v.filter((s) => typeof s === "string") : null;

// src/core/field/colour.ts
var swatches = (x) => {
  const out = [];
  for (const n of x.palette ?? seriesNames) {
    const k = seriesNames.indexOf(n);
    if (k >= 0) out.push([k, n]);
  }
  return out;
};

// src/core/field/files.ts
var OWN = {
  image: (_, m) => m.startsWith("image/"),
  pdf: (n, m) => m === "application/pdf" || /\.pdf$/i.test(n),
  sheet: (n, m) => m === "text/csv" || m.endsWith("spreadsheetml.sheet") || /\.(csv|xlsx)$/i.test(n)
};
var MIME = { image: "image/*", pdf: ".pdf,application/pdf", sheet: ".csv,.xlsx,text/csv" };
var fill2 = (text5, v) => text5.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
var accepts = (accept = []) => accept.map((a) => MIME[a] ?? a).join(",");
function refused(x, name, mime, size) {
  const kinds3 = x.accept ?? [];
  if (kinds3.length && !kinds3.some((k) => (OWN[k] ?? ((_, m) => m === k))(name, mime))) return "type";
  return x.mb != null && size > x.mb * 1048576 ? "size" : void 0;
}
var sized2 = (n) => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
var EXT = [["text/plain", ".txt"], ["wordprocessingml.document", ".docx"], ["presentationml.presentation", ".pptx"], ["application/msword", ".doc"], ["application/vnd.ms-excel", ".xls"]];
function kindOf(accept) {
  const a = accept.trim().toLowerCase();
  if (a === "image" || a.startsWith("image/")) return "image";
  if (a === "pdf" || a === ".pdf" || a === "application/pdf") return "pdf";
  if (a === "sheet" || a === ".csv" || a === ".xlsx" || a === "text/csv" || a.endsWith("spreadsheetml.sheet")) return "sheet";
  const known = EXT.find(([m]) => a.endsWith(m));
  if (known) return known[1];
  const [main, sub] = a.split("/");
  return sub === void 0 ? a : sub === "*" ? main ?? a : `.${sub.split(/[.+-]/).pop() ?? sub}`;
}
var kinds2 = (x, w) => [...new Set((x.accept ?? []).map((a) => x.style === "photo" && kindOf(a) === "image" ? "photo" : kindOf(a)))].map((k) => w(k) || k).join(w("or"));
function hint(x, w, on) {
  if (!on) return w("off");
  const mb = x.mb != null ? fill2(w(x.many ? "each" : "upTo"), { mb: x.mb }) : "";
  return [kinds2(x, w), mb].filter(Boolean).join(" \xB7 ");
}
function pick(x, rows, w) {
  const image = !!x.accept?.length && x.accept.every((a) => a === "image");
  if (!x.many && rows.some((r) => r.state !== "refused")) return w("replace");
  return w(`${image ? "photo" : "file"}${x.many ? "N" : "1"}`);
}
function status(x, r, w) {
  if (r.state === "uploading") return fill2(w("uploading"), { p: Math.round(r.part * 100) });
  if (r.state === "failed") return `${w("failed")} \xB7 ${sized2(r.size)}`;
  if (r.state === "refused") return r.why === "size" ? fill2(w("tooBig"), { size: sized2(r.size), mb: x.mb }) : fill2(w("onlyType"), { types: kinds2(x, w) });
  return r.size ? sized2(r.size) : "";
}
var held = (x) => (x.files ?? []).map((f) => ({ name: f.name ?? f.id, size: 0, mime: "", state: "done", part: 1, id: f.id, src: f.src ?? void 0 }));
var ids = (rows) => rows.flatMap((r) => r.state === "done" && r.id != null ? [r.id] : []);
var waits = (rows) => ({ up: rows.filter((r) => r.state === "uploading").length, failed: rows.filter((r) => r.state === "failed").length });
function picked(x, rows, files, names3) {
  const keep = x.many ? rows.filter((r) => r.state !== "refused") : [];
  for (const r of x.many ? [] : rows) r.stop?.abort();
  const fresh = (x.many ? files : files.slice(0, 1)).map((blob, i) => {
    const name = names3[i] ?? "", why = refused(x, name, blob.type, blob.size);
    return { name, size: blob.size, mime: blob.type, state: why ? "refused" : "uploading", part: 0, why, blob: why ? void 0 : blob };
  });
  return { rows: [...keep, ...fresh], send: fresh.filter((r) => r.state === "uploading") };
}
function send(r, file, about, again) {
  if (!r.blob) return;
  const stop = new AbortController();
  Object.assign(r, { state: "uploading", part: 0, stop });
  const progress = (p) => (r.part = Math.min(1, Math.max(0, p)), again());
  file(r.blob, { ...about, name: r.name, mime: r.mime, size: r.size, progress, signal: stop.signal }).then(
    (ref) => !stop.signal.aborted && (Object.assign(r, { state: "done", part: 1, id: ref.id, src: ref.src ?? r.src, name: ref.name ?? r.name, blob: void 0 }), again()),
    () => !stop.signal.aborted && (r.state = "failed", again())
  );
}
var scanner = () => import(new URL("./scan.js", import.meta.url).href);
var slug = (label, or2) => label.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || or2;
var scanHeld = (x) => x.file ? held({ name: x.name, files: [x.file] }) : [];
var scanned = (x, pdf, pages2, first2) => {
  const name = `${slug(x.label ?? x.name, "scan")}.pdf`;
  return { name, size: pdf.size, mime: "application/pdf", state: "uploading", part: 0, blob: pdf, pages: pages2, src: first2 };
};
function scanLine(r, w) {
  const head = r.state === "uploading" ? fill2(w("uploading"), { p: Math.round(r.part * 100) }) : r.state === "failed" ? w("failed") : "";
  return [head, r.pages ? fill2(w(r.pages > 1 ? "scannedN" : "scanned1"), { n: r.pages, kb: Math.max(1, Math.round(r.size / 1024)) }) : ""].filter(Boolean).join(" \xB7 ");
}
var scanHint = (x, w, on) => on ? fill2(w("scanHint"), { max: x.max ?? 20 }) : w("scanOff");
var taken = (input) => {
  const files = Array.from(input.files ?? []);
  input.value = "";
  return [files, files.map((f) => f.name)];
};
async function ghostShot(x, w, pick2) {
  if (!x.ghost) return;
  const label = x.label ?? x.name, blob = await (await scanner()).camera({ label, ghost: { src: x.ghost.src, opacity: x.ghost.opacity ?? 40 }, w, pick: pick2 });
  return blob && [[blob], [`${slug(label, "photo")}.jpg`]];
}

// src/core/field/changed.ts
function defaultValue(d) {
  return typeof d === "object" && d !== null && "value" in d ? d.value : d;
}
function defaultLabel(d) {
  return typeof d === "object" && d !== null && "label" in d && typeof d.label === "string" && d.label.length > 0 ? d.label : null;
}
function initialValue(x) {
  if (x.type === "toggle") return x.value === true;
  if (x.type === "slider") return x.value ?? x.min;
  if (x.type === "tick") return x.on === true ? x.value ?? "" : false;
  if (x.type === "text" || x.type === "picker" || x.type === "secret" || x.type === "search" || x.type === "date" || x.type === "time" || x.type === "colour" || x.type === "number" || x.type === "cascader") return x.value ?? null;
  return null;
}
function asText(now2) {
  if (typeof now2 === "string") return now2;
  if (typeof now2 === "number" || typeof now2 === "boolean") return String(now2);
  return "";
}
function matchesDefault(now2, want, currency) {
  if (typeof want === "boolean") return now2 === true === want;
  if (typeof want === "number") {
    let got = null;
    if (typeof now2 === "number") got = now2;
    else if (typeof now2 === "string") {
      if (currency) got = ungrouped(now2);
      else {
        const t = now2.trim();
        got = t.length > 0 ? Number(t) : null;
      }
    }
    return got != null && Number.isFinite(got) && got === want;
  }
  return asText(now2) === want;
}
function isSlider(x) {
  return x.type === "slider" && "min" in x && typeof x.min === "number" && "max" in x && typeof x.max === "number";
}
function currencyOf(x) {
  return x.type === "text" && "currency" in x && typeof x.currency === "string" ? x.currency : null;
}
function isChanged(x, current) {
  if (x.changed === true) return true;
  if (x.changed === false) return false;
  if (x.default == null) return false;
  const now2 = current !== void 0 && current !== null ? current : initialValue(x);
  return !matchesDefault(now2, defaultValue(x.default), currencyOf(x) != null);
}
function defaultNote(x, current, word2) {
  if (!isChanged(x, current) || x.default == null) return null;
  const label = defaultLabel(x.default);
  if (label != null) return label;
  const v = defaultValue(x.default);
  const code = currencyOf(x);
  let shown3;
  if (isSlider(x) && typeof v === "number") shown3 = reads(x, v);
  else if (x.type === "number" && typeof v === "number") shown3 = numShown(x, v);
  else if (code != null && typeof v === "number") shown3 = `${code} ${grouped2(String(v))}`;
  else if (typeof v === "boolean") shown3 = v ? "on" : "off";
  else shown3 = String(v);
  return `${word2("default")} ${shown3}`;
}
export {
  FADE_EPS,
  FOLLOW_NEAR,
  accepts,
  actionOf,
  actions,
  affixParts,
  alert,
  alertDismiss,
  alertDismissible,
  alertMark,
  allowedOps,
  allowsOp,
  along,
  apple,
  apply,
  autoGroupSummary,
  bottomGap,
  boxplot,
  built,
  button,
  buttonGroup,
  card,
  caret,
  carousel,
  casColumns,
  casEnds,
  casFound,
  casLabels,
  casOpens,
  casPaths,
  casSearched,
  casSeparator,
  casWalk,
  cases,
  cellMatchesClause,
  chart,
  check,
  chips,
  choice,
  choiceForm,
  choices,
  choose,
  codeDigits,
  codeFold,
  columns,
  command,
  composer,
  config,
  counted,
  crumbMost,
  crumbStep,
  crumbTrail,
  css,
  curves,
  dayClicked,
  dayGrid,
  dayShown,
  daySpan,
  dayStart,
  defaultNote,
  defaultOp,
  defaultPair,
  defaultStyle,
  deviceClass,
  diagram,
  diff,
  diffFolds,
  diffHead,
  diffMark,
  diffNumbers,
  drawn,
  editor,
  emojiFound,
  emojiGroups,
  emojiName,
  evaluate,
  expect,
  expr,
  ext,
  face,
  faceFrames,
  faceName,
  faceState,
  faceStates,
  facetCounts,
  fadeEdge,
  figureTile,
  figured,
  fill2 as fill,
  filter,
  filterStateEntries,
  filterStateKeys,
  find,
  finishes,
  followStep,
  form,
  formColumns,
  formFields,
  formatClauseValues,
  formatDurationMs,
  formatFilterValue,
  gate,
  gated,
  gauge,
  ghostShot,
  glance,
  glyph,
  groupCheck,
  groupKey,
  groupPatch,
  grouped2 as grouped,
  haptic,
  heat,
  held,
  hero,
  heroArt,
  heroMask,
  highlightSet,
  hint,
  hitRuns,
  hits,
  hooks,
  hosts,
  hoverCard,
  hue,
  iconFallback,
  icons,
  ids,
  imageUrl,
  images,
  import_,
  initial,
  isChanged,
  isCustomTone,
  isSettledTool,
  island,
  kbdAriaLabel,
  kbdAriaShortcuts,
  kbdKey,
  kept,
  keyrow,
  keyrowKeys,
  legacyFacets,
  lineIcon,
  lines2 as lines,
  linkable,
  list2 as list,
  lit,
  code_exports as lookCode,
  matchesClauses,
  matchesTable,
  media,
  message,
  messageRuns,
  modal,
  monthHeading,
  monthOf,
  named2 as named,
  names,
  nav,
  navDrawer,
  nonce,
  numCan,
  numClamp,
  numCommitted,
  numKeyed,
  numShown,
  numStepped,
  numStride,
  opLabel,
  opsFor,
  optionTones,
  padFields,
  padKeys,
  padNext,
  padTyped,
  pageAt,
  pageCount,
  pageFilled,
  pageOf,
  pageRange,
  pageSize,
  pageWindow,
  pages,
  pagination,
  parseFilterBool,
  parseFilterNumber,
  pathOf,
  phoneTabs,
  pick,
  picked,
  plot,
  presetLabel,
  presetSpan,
  pressed,
  prose,
  proseBounds,
  proseDefaults,
  proseRhythm,
  quickEmoji,
  reacted,
  reactionName,
  readStoredFilters,
  reads,
  refused,
  role,
  roleWord,
  roles,
  row,
  rules,
  run,
  said,
  scanHeld,
  scanHint,
  scanLine,
  scanned,
  scanner,
  scene,
  screen,
  screenFollows,
  searched,
  secret,
  section,
  seeks,
  segments,
  send,
  seriesDark,
  seriesLight,
  seriesNames,
  settledGlyph,
  share,
  sheet,
  shortlist,
  shownReactions,
  sideColumn,
  sideCount,
  sideIcon,
  sideSheet,
  sideTabs,
  sidebar,
  sized2 as sized,
  skeleton,
  skeletonBones,
  skeletonClass,
  skeletonColumns,
  skeletonName,
  sourceIndexMap,
  splitFence,
  splitTraceSummary,
  start,
  stat,
  status,
  steps,
  storyAt,
  storyHeld,
  storyHidden,
  storyLine,
  storyLit,
  storyMoods,
  storyNext,
  swatchOf,
  swatches,
  table,
  tableFilterFields,
  taken,
  takesNumpad,
  termColours,
  terminal,
  text2 as text,
  tickHeld,
  ticksEmpty,
  ticksKey,
  ticksName,
  ticksReading,
  ticksShown,
  ticksTappable,
  tileTone,
  tiles,
  timeline,
  toast,
  tokenKey,
  tokenListId,
  tokenMatch,
  tokenRows,
  tokenShortcut,
  tokens,
  toneGlyph,
  toneVar,
  tool,
  toolbar,
  folded as toolbarFolded,
  slots as toolbarSlots,
  traceItemGlyph,
  traceStateGlyph,
  traceSummary,
  tree,
  tree_,
  typing,
  ungrouped,
  upsertClause,
  validateFilterClauses,
  value,
  view,
  waits,
  walked,
  web,
  word
};
