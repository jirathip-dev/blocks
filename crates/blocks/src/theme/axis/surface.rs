use crate::theme::{Axis, Finish, Rule};

pick!(
    /// How a card's surface is drawn.
    pub Surface { Glass, Dashed, Solid }
);

const GLASS: &[Rule] = &[Rule::sheet(concat!(
    ":root{--glass-tint:color-mix(in oklab,var(--card) 92%,transparent);--glass-blur:none;",
    "--glass-rim:light-dark(color-mix(in oklab,var(--fg) 10%,transparent),color-mix(in oklab,var(--fg) 16%,transparent));",
    "--glass-shine:light-dark(color-mix(in oklab,var(--paper) 75%,transparent),color-mix(in oklab,var(--paper) 20%,transparent));",
    "--glass-lift:0 12px 32px light-dark(rgb(0 0 0/.1),rgb(0 0 0/.42))}",
    "@supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){:root{--glass-tint:color-mix(in oklab,var(--card) 78%,transparent);--glass-blur:blur(20px) saturate(160%)}",
    ".tabh:not(.float){background:color-mix(in oklab,var(--bg) 78%,transparent);-webkit-backdrop-filter:var(--glass-blur);backdrop-filter:var(--glass-blur)}}",
    "@media (prefers-reduced-transparency:reduce){:root{--glass-tint:var(--card);--glass-blur:none;--glass-rim:var(--edge);--glass-shine:transparent;--glass-lift:0 4px 12px light-dark(rgb(0 0 0/.08),rgb(0 0 0/.28))}.tabh:not(.float){background:var(--bg)}}",
    ":is(.cmp .cpr,.sdtb,.fd.sr.solo .sb,.sfind>.sb,.tabh>:is(button,a.btn):not(.primary),.sha>.b-screen__actions,.tabh.float>.b-screen__title,.mdh .mdx,.mdp>button,.mnu,dialog.md,.tst,.scr-rnd,.scr-pill,.scr-call,.scr-jump)",
    "{background:var(--glass-tint);border:1px solid var(--glass-rim);box-shadow:inset 0 1px 0 var(--glass-shine),var(--glass-lift);-webkit-backdrop-filter:var(--glass-blur);backdrop-filter:var(--glass-blur)}",
    ":is(.cmp .cpr,.sdtb,.fd.sr.solo .sb,.sfind>.sb,.tabh>:is(button,a.btn):not(.primary),.sha>.b-screen__actions,.tabh.float>.b-screen__title,.mdh .mdx,.mdp>button,.cmp .cpr>button,.mdf>button,.sdtb .sdk,.scr-jump){border-radius:var(--r-pill,999px)}",
    ".tabh>:is(button,a.btn):not(.primary){min-width:var(--hit);min-height:var(--hit);color:var(--fg);font-size:var(--fs-input)}",
    ".tabh:not(.float)>:is(button,a.btn):not(.primary,.sfo){padding:0 var(--s3)}",
    ".mdh .mdx{min-width:var(--hit);min-height:var(--hit);padding:0}",
    ".tabh:not(.float){padding-bottom:var(--s1);border-bottom:1px solid var(--line)}",
    ".tabh:not(.float)>.b-screen__title,.scr>.tabh:not(.float)>.b-screen__title{display:inline-flex;align-items:center;min-height:var(--hit);padding:0;font-size:calc(var(--fs) * 1.25);font-weight:600;letter-spacing:-.02em;line-height:1.15}",
    ".tabh>[role=img]~.tw.b-screen__title.as-screen-label{display:block;padding:0;border:0;background:none;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;line-height:var(--hit)}",
    ".fd.sr.solo .fl{display:block}",
    ".form:has(>.fd.sr.solo){position:sticky;top:calc(var(--hit) + var(--s4) + var(--s1));z-index:1;background:transparent;border:0;box-shadow:none}",
    ":is(.cmp .cpr>button:not(.primary),.mdf>.mdc,.sdtb .sdk[aria-current=page],.sdtb .sdk:is(.in,[aria-expanded=true]))",
    "{background:light-dark(color-mix(in oklab,var(--fg) 6%,transparent),color-mix(in oklab,var(--fg) 12%,transparent));border:1px solid var(--glass-rim);box-shadow:inset 0 1px 0 var(--glass-shine);color:var(--fg)}",
    ".mdf>button{min-height:var(--hit);padding:0 var(--s4)}.mdf>.mdo:not(.bad){color:var(--bg);background:var(--l);font-weight:600}",
))];
const DASHED: &[Rule] = &[Rule::on(Finish::Surface, "border-style:dashed")];
const SOLID: &[Rule] = &[Rule::on(Finish::Surface, "border-width:2px")];

pub(super) const AXIS: Axis = Axis {
    name: "surface",
    values: &[("glass", GLASS), ("dashed", DASHED), ("solid", SOLID)],
    of: |s| match s.surface {
        Surface::Glass => GLASS,
        Surface::Dashed => DASHED,
        Surface::Solid => SOLID,
    },
};
