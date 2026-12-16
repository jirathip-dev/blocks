use crate::theme::{Axis, Rule};

pick!(
    /// How the selected sidebar row, tab and chip show: an accent bar or fill, or a soft grey fill.
    pub Current { Bar, Fill }
);

const FILL: &[Rule] = &[Rule::sheet(concat!(
                ".sd{--icon:16px}.sdp{border-right-color:transparent}:is(.sdh,.sdf,.sdgr+.sdgr){border-color:transparent}",
                ".sdgt{color:var(--mute);font-size:var(--fs-meta);font-weight:500}",
                ".sdk{color:var(--fg);font-weight:500}.sdk:hover{background:var(--line)}.sdi{color:var(--mute)}.sdk:is([aria-current=page],.in) .sdi{color:var(--fg)}img.sdi{width:var(--icon);height:var(--icon)}",
                ".sdk[aria-current=page],.sd[data-side=rail] .sdk.in,.sdtb .sdk:is(.in,[aria-expanded=true]){box-shadow:none;background:var(--edge);color:var(--fg);font-weight:500}",
                ".sdk .tag{border:0;padding:0;background:none;color:var(--mute);font-size:var(--fs-meta);font-weight:500}",
                ".sdk[aria-current=page] .tag,.sd[data-side=rail] .sdk.in .tag,.sdtb .sdk:is(.in,[aria-expanded=true]) .tag{color:var(--fg)}",
                ".sdk .tag.bad::before{content:\"\";display:inline-block;width:6px;height:6px;margin-right:5px;border-radius:50%;background:var(--r);vertical-align:1px}",
                ".chips{gap:var(--s2);padding:0}.chips button{padding:0 var(--s3);border:0;background:none;color:var(--mute);font-weight:500}",
                ":root{--tab-mark:none;--tab-fill:var(--edge)}.chips button.on{box-shadow:none;background:var(--edge);color:var(--fg)}button.st[aria-pressed=true]{box-shadow:none;background:var(--edge);border-color:var(--edge);color:var(--fg)}button.st[aria-pressed=true] :is(.m,small){color:var(--fg)}",
                "@media (min-width:600px){.sdk{min-height:28px;gap:var(--s2);padding:0 var(--s2);font-size:13px}.sdgr{padding:var(--s1) 0}.sdgr+.sdgr{margin-top:var(--s3)}.sdgt{padding:var(--s1) var(--s2);min-height:0;font-size:12px}.sd[data-side=rail] .sdk .tag{position:static}}",
            ))];

pub(super) const AXIS: Axis = Axis {
    name: "current",
    values: &[("bar", &[]), ("fill", FILL)],
    of: |s| match s.current {
        Current::Bar => &[],
        Current::Fill => FILL,
    },
};
