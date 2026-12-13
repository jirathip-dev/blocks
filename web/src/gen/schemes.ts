export type Mode = "dark" | "light";

export type Token = "--bg" | "--card" | "--edge" | "--line" | "--scrim" | "--fg" | "--mute" | "--l" | "--link" | "--g" | "--a" | "--r" | "--p" | "--c" | "--fk-l" | "--fk-p" | "--fk-c" | "--fk-g" | "--fk-a";

export type Scheme = { label: string; "color-scheme": Mode; tokens: Record<Token, string>; tones?: Record<string, string> };

export const defaultPair: Record<Mode, Scheme> = {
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

export const defaultStyle: Record<string, string> = {
  "--build": "200ms",
  "--dot": "var(--edge)",
  "--dot-gap": "16px",
  "--dot-size": "2px",
  "--ease": "cubic-bezier(0.2, 0, 0, 1)",
  "--enter": "160ms",
  "--radius": "0px",
  "--rise": "8px",
  "--seam": "2px",
  "--settle": "160ms",
  "--stagger": "40ms"
};

export const rules = {
  type: { "default": ":root{font-family:system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif}", "mono": "", "serif": ":root{font-family:ui-serif,Georgia,Cambria,serif}", "inter": ":root{font-family:Inter,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif;font-feature-settings:\"cv11\";-webkit-font-smoothing:antialiased}:is(h1,h2,h3,.b-screen__title,.st b,.sdh .sdl){font-weight:600;letter-spacing:-.011em}.rt{font-weight:500}" },
  figures: { "default": "", "tabular": ".b-stat,.b-table,.b-lines,.b-chart{font-variant-numeric:tabular-nums}" },
  page: { "dots": "", "plain": ":root{--dot:transparent}" },
  current: { "bar": "", "fill": ".sd{--icon:16px}.sdp{border-right-color:transparent}:is(.sdh,.sdf,.sdgr+.sdgr){border-color:transparent}.sdgt{color:var(--mute);font-size:var(--fs-meta);font-weight:500}.sdk{color:var(--fg);font-weight:500}.sdk:hover{background:var(--line)}.sdi{color:var(--mute)}.sdk:is([aria-current=page],.in) .sdi{color:var(--fg)}img.sdi{width:var(--icon);height:var(--icon)}.sdk[aria-current=page],.sd[data-side=rail] .sdk.in,.sdtb .sdk:is(.in,[aria-expanded=true]){box-shadow:none;background:var(--edge);color:var(--fg);font-weight:500}.sdk .tag{border:0;padding:0;background:none;color:var(--mute);font-size:var(--fs-meta);font-weight:500}.sdk .tag.bad::before{content:\"\";display:inline-block;width:6px;height:6px;margin-right:5px;border-radius:50%;background:var(--r);vertical-align:1px}.chips{gap:var(--s2);padding:0}.chips button{padding:0 var(--s3);border:0;background:none;color:var(--mute);font-weight:500}:root{--tab-mark:none;--tab-fill:var(--edge)}.chips button.on{box-shadow:none;background:var(--edge);color:var(--fg)}button.st[aria-pressed=true]{box-shadow:none;background:var(--edge);border-color:var(--edge);color:var(--fg)}@media (min-width:600px){.sdk{min-height:28px;gap:var(--s2);padding:0 var(--s2);font-size:13px}.sdgr{padding:var(--s1) 0}.sdgr+.sdgr{margin-top:var(--s3)}.sdgt{padding:var(--s1) var(--s2);min-height:0;font-size:12px}.sd[data-side=rail] .sdk .tag{position:static}}" },
  frames: { "line": "", "fill": ":is(.as-surface,.sp,.pg,.im,.tm,.dcs,.empty,.mkbar,.rdb,.st){border-color:transparent;box-shadow:none}.sdtb{border-color:transparent}.st{background:var(--card)}.stats{gap:var(--s1);margin-inline:var(--s3)}.list{gap:0}.list>:is(.row,.rw){background:linear-gradient(var(--line),var(--line)) 50% 100%/calc(100% - 2 * var(--s3)) 1px no-repeat;border:0;box-shadow:none}.list>:is(.row,.rw):last-child{background:none}.list>.row.tap:hover{background:var(--card)}.list>.row[aria-current=page]{background:var(--edge)}.sh{color:var(--mute);font-size:var(--fs-meta);font-weight:500}.sec>.sh{margin:var(--s4) 0 var(--s1);padding:0 var(--s3)}.sec>.sh:has(>.sf){margin:0 0 var(--s2);padding:0}.sec>.sh:has(>.sf[aria-expanded=false]){margin:0}.sf{padding:var(--s2) var(--s3);background:var(--card);border:0;border-radius:var(--radius);color:var(--fg);font-size:var(--fs);font-weight:500}.sf>.as-header-label{font-size:var(--fs);font-weight:500}.sec:has(>.sh>.sf[aria-expanded=false])+.sec:has(>.sh>.sf),.sec:has(>.sh>.sf[aria-expanded=false])+form[hidden]+.sec:has(>.sh>.sf){margin-top:var(--s2)}@media (hover:hover){.sf:hover{background:color-mix(in oklab,var(--fg) var(--hover),var(--card))}}.list>.row{gap:10px;padding:0 var(--s3)}.rm{flex:0 1 auto;flex-wrap:nowrap;gap:0 10px}.rt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rs{flex-basis:auto;flex-shrink:0}:is(.rs,.rs.bad,.rs.warn,.rv){color:var(--mute);font-size:var(--fs-meta)}.rv{margin-right:auto;font-variant-numeric:tabular-nums}.rv::before{content:\"·\";margin-right:10px}.rsg{width:16px;height:16px}.rsg .gl{display:block;box-sizing:border-box;width:13px;height:13px;padding:2px;border:1.5px solid var(--mute);border-radius:50%;font-size:0;background-clip:content-box}.rsg.working .gl{border-color:var(--g);background:conic-gradient(var(--g) 0 50%,transparent 0) content-box}.rsg.needs .gl{border-color:var(--a);background:var(--a) content-box;padding:3px}.rsg.fail .gl{border-color:var(--r);padding:1px;background:linear-gradient(45deg,transparent 42%,var(--r) 42% 58%,transparent 58%) content-box,linear-gradient(-45deg,transparent 42%,var(--r) 42% 58%,transparent 58%) content-box}.rsg.done .gl{background:conic-gradient(var(--mute) 0 75%,transparent 0) content-box}.rsg.merged .gl{border-color:var(--l)}.rsg.idle .gl{border-style:dashed}.st .m{color:var(--mute)}:is(.st.warn,.st.bad) .m::before{content:\"\";display:inline-block;width:7px;height:7px;margin-right:6px;border-radius:50%;background:var(--a);vertical-align:1px}.st.bad .m::before{background:var(--r)}@media (max-width:599px){.list>.row{padding:var(--s2) var(--s3)}.rm{flex:1 1 auto;flex-wrap:wrap;gap:2px var(--s2)}.rs{flex-basis:100%}.rv{margin:0}.rv::before{content:none}.rsg{align-self:flex-start;margin-top:4px}}" },
  corners: { "one": "", "nested": ":root{--r-row:calc(var(--radius) * 2 / 3);--r-pill:999px}:is(button,a.btn,input,select,.row,.rw,.sdk,.tag){border-radius:var(--r-row)}:is(.chips button,.sdk .tag,.tabh.float>[data-action=back],.sha>.b-screen__actions,.sfo,.sfind>.sb,.scr-rnd,.scr-pill,.scr-call,.scr-end,.scr-side .row[aria-current=page]){border-radius:var(--r-pill)}" },
  sizes: { "fit": "", "readable": ":root{--fs:14px;--fs-meta:12px;--hit:36px;--ctl:30px}.st{flex-direction:row;flex-wrap:wrap;align-items:baseline;column-gap:4px;gap:2px 4px;padding:var(--s3) var(--s4);color:var(--fg)}.st b{font-size:calc(1.6 * var(--fs));line-height:1.2}.st :is(.m,.spark){flex-basis:100%}.st small{color:var(--mute);font-size:var(--fs-meta)}.spark{height:var(--s4);margin-top:var(--s2);overflow:visible}.spark>polyline{fill:none;stroke-width:1.5px;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}:is(.df,.dff,.dfb){font-size:var(--fs-meta)}@media (max-width:599px){:root{--fs:16px;--fs-meta:13px;--fs-input:16px;--hit:52px;--ctl:44px}:is(button,a.btn,select,summary,input:not([type=checkbox]):not([type=radio])){min-height:var(--ctl)}label:has(>input:is([type=checkbox],[type=radio])){min-height:var(--ctl)}label:not(.fd):has(>input:is([type=checkbox],[type=radio])){display:inline-flex;align-items:center}input:is([type=checkbox],[type=radio]):not(label>*){height:var(--ctl);margin-block:0}:is(.b-nav a,.web .wm a){display:inline-flex;align-items:center;min-height:var(--ctl)}.ed,:is(.sdm,.sdx){min-height:var(--ctl)}:is(.sdm,.sdx){min-width:var(--ctl);justify-content:center}.cmp .pk select{height:var(--ctl)}.tmw{--pitch:54px;--bh:46px}.mdk{height:var(--ctl)}.st{box-sizing:border-box;flex:1 1 40%;min-width:0}:is(.scr-corner,.sbar,.sfoot)>button.scr-rnd{min-height:0}.scr>.tabh{margin:var(--s4) 0 var(--s3);padding:0 var(--s3)}.scr>.tabh>.b-screen__title{font-weight:600;letter-spacing:-.022em}}" },
  surface: { "glass": ":root{--glass-tint:color-mix(in oklab,var(--card) 92%,transparent);--glass-blur:none;--glass-rim:light-dark(color-mix(in oklab,var(--fg) 10%,transparent),color-mix(in oklab,var(--fg) 16%,transparent));--glass-shine:light-dark(color-mix(in oklab,var(--paper) 75%,transparent),color-mix(in oklab,var(--paper) 20%,transparent));--glass-lift:0 12px 32px light-dark(rgb(0 0 0/.1),rgb(0 0 0/.42))}@supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){:root{--glass-tint:color-mix(in oklab,var(--card) 78%,transparent);--glass-blur:blur(20px) saturate(160%)}.tabh:not(.float){background:color-mix(in oklab,var(--bg) 78%,transparent);-webkit-backdrop-filter:var(--glass-blur);backdrop-filter:var(--glass-blur)}}@media (prefers-reduced-transparency:reduce){:root{--glass-tint:var(--card);--glass-blur:none;--glass-rim:var(--edge);--glass-shine:transparent;--glass-lift:0 4px 12px light-dark(rgb(0 0 0/.08),rgb(0 0 0/.28))}.tabh:not(.float){background:var(--bg)}}:is(.cmp .cpr,.sdtb,.fd.sr.solo .sb,.sfind>.sb,.tabh>:is(button,a.btn):not(.primary),.sha>.b-screen__actions,.tabh.float>.b-screen__title,.mdh .mdx,.mdp>button,.mnu,dialog.md,.tst,.scr-rnd,.scr-pill,.scr-call){background:var(--glass-tint);border:1px solid var(--glass-rim);box-shadow:inset 0 1px 0 var(--glass-shine),var(--glass-lift);-webkit-backdrop-filter:var(--glass-blur);backdrop-filter:var(--glass-blur)}:is(.cmp .cpr,.sdtb,.fd.sr.solo .sb,.sfind>.sb,.tabh>:is(button,a.btn):not(.primary),.sha>.b-screen__actions,.tabh.float>.b-screen__title,.mdh .mdx,.mdp>button,.cmp .cpr>button,.mdf>button,.sdtb .sdk){border-radius:var(--r-pill,999px)}.tabh>:is(button,a.btn):not(.primary){min-width:var(--hit);min-height:var(--hit);color:var(--fg);font-size:var(--fs-input)}.tabh:not(.float)>:is(button,a.btn):not(.primary,.sfo){padding:0 var(--s3)}.mdh .mdx{min-width:var(--hit);min-height:var(--hit);padding:0}.tabh:not(.float){padding-bottom:var(--s1);border-bottom:1px solid var(--line)}.tabh:not(.float)>.b-screen__title,.scr>.tabh:not(.float)>.b-screen__title{display:inline-flex;align-items:center;min-height:var(--hit);padding:0;font-size:calc(var(--fs) * 1.25);font-weight:600;letter-spacing:-.02em;line-height:1.15}.tabh>[role=img]~.tw.b-screen__title.as-screen-label{display:block;padding:0;border:0;background:none;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;line-height:var(--hit)}.fd.sr.solo .fl{display:block}.form:has(>.fd.sr.solo){position:sticky;top:calc(var(--hit) + var(--s4) + var(--s1));z-index:1;background:transparent;border:0;box-shadow:none}:is(.cmp .cpr>button:not(.primary),.mdf>.mdc,.sdtb .sdk[aria-current=page],.sdtb .sdk:is(.in,[aria-expanded=true])){background:light-dark(color-mix(in oklab,var(--fg) 6%,transparent),color-mix(in oklab,var(--fg) 12%,transparent));border:1px solid var(--glass-rim);box-shadow:inset 0 1px 0 var(--glass-shine);color:var(--fg)}.mdf>button{min-height:var(--hit);padding:0 var(--s4)}.mdf>.mdo:not(.bad){color:var(--bg);background:var(--l);font-weight:600}", "dashed": ".as-surface{border-style:dashed}", "solid": ".as-surface{border-width:2px}" },
  fills: { "tint": "", "outline": ".as-tint{background:none;color:var(--l);box-shadow:inset 0 0 0 1px var(--l)}", "solid": "" },
  buttons: { "plain": "", "filled": "button::before,a.btn::before{content:none}button::after,a.btn::after{content:\"\"}button.primary,a.btn.primary{background:var(--l);color:var(--bg);padding:0 var(--s3);font-weight:600}", "pill": "button::before,a.btn::before{content:none}button::after,a.btn::after{content:\"\"}button.primary,a.btn.primary{background:var(--l);color:var(--bg);padding:0 var(--s3);font-weight:600}button,a.btn{border-radius:999px}" },
  marks: { "symbols": "", "text": ".as-mark{width:auto;font-size:0}.as-mark::after{content:attr(data-mark);font-size:var(--fs-meta)}" },
  sections: { "title": "", "quiet": ".as-header-label{font-size:var(--fs-meta);font-weight:400}.as-section-label{font-size:var(--fs-meta);font-weight:400}" },
};

export const curves = { "standard": "cubic-bezier(0.2, 0, 0, 1)", "calm": "cubic-bezier(0.4, 0, 0.2, 1)", "bouncy": "cubic-bezier(0.34, 1.3, 0.64, 1)", "spring": "linear(0, 0.042, 0.141, 0.267, 0.399, 0.526, 0.639, 0.735, 0.813, 0.875, 0.922, 0.957, 0.981, 0.997, 1.007, 1.012, 1.015, 1.015, 1.014, 1.012, 1)" };

export const cases = { "as-is": "none", "lower": "lowercase", "upper": "uppercase" };

export const drawn = { "header": ".as-header-label", "section": ".as-section-label", "title": ".as-title-label", "button": ".as-button-label", "chip": ".as-chip-label", "picked": ".as-picked-label", "screen": ".as-screen-label" };

type Label = { prefix?: string; suffix?: string; case?: keyof typeof cases };

export type Axes = { [K in keyof typeof rules]?: keyof (typeof rules)[K] };

export type Scale = Axes & { space?: number; motion?: number; radius?: number; easing?: keyof typeof curves; labels?: Record<string, Label> };

export const termColours: readonly string[] = ["--bg","--r","--g","--a","--link","--p","--c","--fg","--mute","--r","--g","--a","--link","--p","--c","--fg","#000000","#00005f","#000087","#0000af","#0000d7","#0000ff","#005f00","#005f5f","#005f87","#005faf","#005fd7","#005fff","#008700","#00875f","#008787","#0087af","#0087d7","#0087ff","#00af00","#00af5f","#00af87","#00afaf","#00afd7","#00afff","#00d700","#00d75f","#00d787","#00d7af","#00d7d7","#00d7ff","#00ff00","#00ff5f","#00ff87","#00ffaf","#00ffd7","#00ffff","#5f0000","#5f005f","#5f0087","#5f00af","#5f00d7","#5f00ff","#5f5f00","#5f5f5f","#5f5f87","#5f5faf","#5f5fd7","#5f5fff","#5f8700","#5f875f","#5f8787","#5f87af","#5f87d7","#5f87ff","#5faf00","#5faf5f","#5faf87","#5fafaf","#5fafd7","#5fafff","#5fd700","#5fd75f","#5fd787","#5fd7af","#5fd7d7","#5fd7ff","#5fff00","#5fff5f","#5fff87","#5fffaf","#5fffd7","#5fffff","#870000","#87005f","#870087","#8700af","#8700d7","#8700ff","#875f00","#875f5f","#875f87","#875faf","#875fd7","#875fff","#878700","#87875f","#878787","#8787af","#8787d7","#8787ff","#87af00","#87af5f","#87af87","#87afaf","#87afd7","#87afff","#87d700","#87d75f","#87d787","#87d7af","#87d7d7","#87d7ff","#87ff00","#87ff5f","#87ff87","#87ffaf","#87ffd7","#87ffff","#af0000","#af005f","#af0087","#af00af","#af00d7","#af00ff","#af5f00","#af5f5f","#af5f87","#af5faf","#af5fd7","#af5fff","#af8700","#af875f","#af8787","#af87af","#af87d7","#af87ff","#afaf00","#afaf5f","#afaf87","#afafaf","#afafd7","#afafff","#afd700","#afd75f","#afd787","#afd7af","#afd7d7","#afd7ff","#afff00","#afff5f","#afff87","#afffaf","#afffd7","#afffff","#d70000","#d7005f","#d70087","#d700af","#d700d7","#d700ff","#d75f00","#d75f5f","#d75f87","#d75faf","#d75fd7","#d75fff","#d78700","#d7875f","#d78787","#d787af","#d787d7","#d787ff","#d7af00","#d7af5f","#d7af87","#d7afaf","#d7afd7","#d7afff","#d7d700","#d7d75f","#d7d787","#d7d7af","#d7d7d7","#d7d7ff","#d7ff00","#d7ff5f","#d7ff87","#d7ffaf","#d7ffd7","#d7ffff","#ff0000","#ff005f","#ff0087","#ff00af","#ff00d7","#ff00ff","#ff5f00","#ff5f5f","#ff5f87","#ff5faf","#ff5fd7","#ff5fff","#ff8700","#ff875f","#ff8787","#ff87af","#ff87d7","#ff87ff","#ffaf00","#ffaf5f","#ffaf87","#ffafaf","#ffafd7","#ffafff","#ffd700","#ffd75f","#ffd787","#ffd7af","#ffd7d7","#ffd7ff","#ffff00","#ffff5f","#ffff87","#ffffaf","#ffffd7","#ffffff","#080808","#121212","#1c1c1c","#262626","#303030","#3a3a3a","#444444","#4e4e4e","#585858","#626262","#6c6c6c","#767676","#808080","#8a8a8a","#949494","#9e9e9e","#a8a8a8","#b2b2b2","#bcbcbc","#c6c6c6","#d0d0d0","#dadada","#e4e4e4","#eeeeee"];

export const seriesNames: readonly string[] = ["blue","teal","green","olive","amber","orange","red","rose","purple","indigo","brown","slate"];

export const seriesLight: readonly string[] = ["#1d64bd","#0f7c78","#2a7f3e","#6b7514","#966706","#be4e10","#b82830","#b3327c","#843aa8","#3b40ba","#7b4d32","#5a636a"];

export const seriesDark: readonly string[] = ["#5ca4f8","#36c2be","#52c870","#a8bd38","#e6b632","#f57e36","#f05b62","#ee6cb8","#be7ee8","#787ef2","#a87c64","#98a2ab"];

export type IconMark = { line: [number, number][] } | { shape: [number, number][] } | { rect: { x: number; y: number; w: number; h: number; r: number } } | { circle: { x: number; y: number; r: number } };

export const icons: Record<string, readonly IconMark[]> = {"chat":[{"rect":{"x":2.25,"y":2.75,"w":11.5,"h":8.5,"r":3.0}},{"line":[[5.0,11.25],[3.5,13.75],[8.0,11.25]]}],"chevron-left":[{"line":[[10.25,2.75],[5.0,8.0],[10.25,13.25]]}],"folder":[{"shape":[[2.25,3.25],[6.25,3.25],[7.75,4.75],[13.75,4.75],[13.75,12.75],[2.25,12.75]]}],"gear":[{"circle":{"x":8.0,"y":8.0,"r":2.0}},{"circle":{"x":8.0,"y":8.0,"r":4.5}},{"line":[[8.0,1.75],[8.0,3.25]]},{"line":[[8.0,12.75],[8.0,14.25]]},{"line":[[1.75,8.0],[3.25,8.0]]},{"line":[[12.75,8.0],[14.25,8.0]]},{"line":[[3.6,3.6],[4.65,4.65]]},{"line":[[11.35,11.35],[12.4,12.4]]},{"line":[[3.6,12.4],[4.65,11.35]]},{"line":[[11.35,4.65],[12.4,3.6]]}],"grid":[{"rect":{"x":2.25,"y":2.25,"w":4.75,"h":4.75,"r":1.25}},{"rect":{"x":9.0,"y":2.25,"w":4.75,"h":4.75,"r":1.25}},{"rect":{"x":2.25,"y":9.0,"w":4.75,"h":4.75,"r":1.25}},{"rect":{"x":9.0,"y":9.0,"w":4.75,"h":4.75,"r":1.25}}],"home":[{"shape":[[2.25,7.0],[8.0,2.25],[13.75,7.0],[13.75,13.75],[2.25,13.75]]},{"line":[[6.25,13.75],[6.25,10.0],[9.75,10.0],[9.75,13.75]]}],"inbox":[{"line":[[2.25,9.5],[5.25,9.5],[6.25,11.25],[9.75,11.25],[10.75,9.5],[13.75,9.5]]},{"shape":[[3.5,3.25],[12.5,3.25],[13.75,9.5],[13.75,13.75],[2.25,13.75],[2.25,9.5]]}],"list":[{"line":[[2.25,4.0],[2.75,4.0]]},{"line":[[2.25,8.0],[2.75,8.0]]},{"line":[[2.25,12.0],[2.75,12.0]]},{"line":[[5.75,4.0],[13.75,4.0]]},{"line":[[5.75,8.0],[13.75,8.0]]},{"line":[[5.75,12.0],[13.75,12.0]]}],"mic":[{"rect":{"x":5.75,"y":1.75,"w":4.5,"h":7.75,"r":2.25}},{"line":[[3.5,7.5],[3.75,9.25],[5.0,10.75],[8.0,11.75],[11.0,10.75],[12.25,9.25],[12.5,7.5]]},{"line":[[8.0,11.75],[8.0,14.25]]},{"line":[[5.75,14.25],[10.25,14.25]]}],"phone":[{"shape":[[3.25,2.25],[5.75,2.25],[6.75,5.25],[5.25,6.75],[9.25,10.75],[10.75,9.25],[13.75,10.25],[13.75,12.75],[12.75,13.75],[10.5,13.75],[6.5,12.0],[4.0,9.5],[2.25,5.5],[2.25,3.25]]}],"plus":[{"rect":{"x":2.25,"y":2.25,"w":11.5,"h":11.5,"r":3.0}},{"line":[[5.5,8.0],[10.5,8.0]]},{"line":[[8.0,5.5],[8.0,10.5]]}],"search":[{"circle":{"x":7.0,"y":7.0,"r":4.25}},{"line":[[10.25,10.25],[13.75,13.75]]}],"send":[{"line":[[8.0,13.75],[8.0,2.5]]},{"line":[[3.75,6.75],[8.0,2.5],[12.25,6.75]]}],"user":[{"circle":{"x":8.0,"y":5.5,"r":2.75}},{"line":[[2.75,13.75],[3.5,11.25],[5.5,9.75],[10.5,9.75],[12.5,11.25],[13.25,13.75]]}]};
