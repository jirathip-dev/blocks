use crate::theme::{Axis, Rule};

pick!(
    /// The text and control sizes: the renderer's own, or readable: dense on a wide screen, larger text and 44 px targets on a phone.
    pub Sizes { Fit, Readable }
);

const READABLE: &[Rule] = &[Rule::sheet(concat!(
                ":root{--fs:14px;--fs-meta:12px;--hit:36px;--ctl:30px}",
                ".st{flex-direction:row;flex-wrap:wrap;align-items:baseline;column-gap:4px;gap:2px 4px;padding:var(--s3) var(--s4);color:var(--fg)}",
                ".st b{font-size:calc(1.6 * var(--fs));line-height:1.2}.st :is(.m,.spark){flex-basis:100%}.st small{color:var(--mute);font-size:var(--fs-meta)}",
                ".spark{height:var(--s4);margin-top:var(--s2);overflow:visible}.spark>polyline{fill:none;stroke-width:1.5px;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}",
                ":is(.df,.dff,.dfb){font-size:var(--fs-meta)}",
                "@media (max-width:599px){:root{--fs:16px;--fs-meta:13px;--fs-input:16px;--hit:52px;--ctl:44px}",
                ":is(button,a.btn,select,summary,input:not([type=checkbox]):not([type=radio])){min-height:var(--ctl)}",
                "label:has(>input:is([type=checkbox],[type=radio])){min-height:var(--ctl)}label:not(.fd):has(>input:is([type=checkbox],[type=radio])){display:inline-flex;align-items:center}",
                "input:is([type=checkbox],[type=radio]):not(label>*){height:var(--ctl);margin-block:0}",
                ":is(.b-nav a,.web .wm a){display:inline-flex;align-items:center;min-height:var(--ctl)}.ed,:is(.sdm,.sdx){min-height:var(--ctl)}:is(.sdm,.sdx){min-width:var(--ctl);justify-content:center}.cmp .pk select{height:var(--ctl)}.tmw{--pitch:54px;--bh:46px}",
                ".mdk{height:var(--ctl)}.st{box-sizing:border-box;flex:1 1 40%;min-width:0}:is(.scr-corner,.sbar,.sfoot)>button.scr-rnd{min-height:0}",
                ".scr>.tabh{margin:var(--s4) 0 var(--s3);padding:0 var(--s3)}.scr>.tabh>.b-screen__title{font-weight:600;letter-spacing:-.022em}}",
            ))];

pub(super) const AXIS: Axis = Axis {
    name: "sizes",
    values: &[("fit", &[]), ("readable", READABLE)],
    of: |s| match s.sizes {
        Sizes::Fit => &[],
        Sizes::Readable => READABLE,
    },
};
