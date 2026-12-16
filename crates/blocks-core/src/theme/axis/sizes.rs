use crate::theme::{Axis, Rule};

pick!(
    /// The text and control sizes: the renderer's own, or readable: dense on a wide screen, larger text and 44 px targets on a phone.
    pub Sizes { Fit, Readable }
);

impl Sizes {
    pub(crate) const fn omitted() -> Self {
        Self::Readable
    }
}

const FIT: &[Rule] = &[Rule::sheet(concat!(
    ":root{--fs:13px;--fs-meta:11px;--hit:44px;--ctl:28px;--st-basis:0;--pitch-sm:32px;--bh-sm:28px}",
    "@media (max-width:599px){:root{--ctl:44px}.scr>.tabh:not(.float){margin:var(--s3) 0 var(--s2);padding:0 var(--s2)}.scr>.tabh:not(.float)>.b-screen__title{font-weight:400;letter-spacing:normal}}",
    ".st{flex:1 1 0;min-width:max-content;flex-direction:column;flex-wrap:nowrap;align-items:stretch;gap:0;padding:var(--s2)}",
    ".st b{font-size:var(--fs);line-height:normal}.st :is(.m,.spark){flex-basis:auto}",
    ".spark{height:var(--s3);margin-top:0}",
))];

pub(super) const AXIS: Axis = Axis {
    name: "sizes",
    values: &[("readable", &[]), ("fit", FIT)],
    of: |s| match s.sizes {
        Sizes::Readable => &[],
        Sizes::Fit => FIT,
    },
};
