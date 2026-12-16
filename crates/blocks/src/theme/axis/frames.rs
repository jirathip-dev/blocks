use crate::theme::{Axis, Rule};

pick!(
    /// How surfaces stand apart: a 1 px line round each, or a fill with no line.
    pub Frames { Line, Fill }
);

const FILL: &[Rule] = &[Rule::sheet(concat!(
                ":is(.as-surface,.sp,.pg,.im,.tm,.dcs,.mkbar,.rdb,.st){border-color:transparent;box-shadow:none}.sdtb{border-color:transparent}",
                ".st{background:var(--card)}.stats{gap:var(--s1);margin-inline:var(--s3)}",
                ".list{gap:0}.list>:is(.row,.rw){background:linear-gradient(var(--line),var(--line)) 50% 100%/calc(100% - 2 * var(--s3)) 1px no-repeat;border:0;box-shadow:none}",
                ".list>:is(.row,.rw):last-child{background:none}.list>.row.tap:hover{background:var(--card)}.list>.row[aria-current=page]{background:var(--edge)}",
                ".sh{color:var(--mute);font-size:var(--fs-meta);font-weight:500}.sec>.sh{margin:var(--s4) 0 var(--s1);padding:0 var(--s3)}",
                ".sec>.sh:has(>.sf){margin:0 0 var(--s2);padding:0}.sec>.sh:has(>.sf[aria-expanded=false]){margin:0}",
                ".sf{padding:var(--s2) var(--s3);background:var(--card);border:0;border-radius:var(--radius);color:var(--fg);font-size:var(--fs);font-weight:500}.sf>.as-header-label{font-size:var(--fs);font-weight:500}",
                ".sec:has(>.sh>.sf[aria-expanded=false])+.sec:has(>.sh>.sf),.sec:has(>.sh>.sf[aria-expanded=false])+form[hidden]+.sec:has(>.sh>.sf){margin-top:var(--s2)}@media (hover:hover){.sf:hover{background:color-mix(in oklab,var(--fg) var(--hover),var(--card))}}",
                ".list>.row{gap:10px;padding:0 var(--s3)}.rm{flex:0 1 auto;flex-wrap:nowrap;gap:0 10px}.rt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
                ".rs{flex-basis:auto;flex-shrink:0}:is(.rs,.rs.bad,.rs.warn,.rv){color:var(--mute);font-size:var(--fs-meta)}.list>.row[aria-current=page] :is(.rk,.rs,.rs.bad,.rs.warn,.rv){color:var(--fg)}",
                ".rv{margin-right:auto;font-variant-numeric:tabular-nums}.rv::before{content:\"·\";margin-right:10px}",
                ".rsg{width:16px;height:16px}.rsg .gl{display:block;box-sizing:border-box;width:13px;height:13px;padding:2px;border:1.5px solid var(--mute);border-radius:50%;font-size:0;background-clip:content-box}",
                ".rsg.working .gl{border-color:var(--g);background:conic-gradient(var(--g) 0 50%,transparent 0) content-box}",
                ".rsg.needs .gl{border-color:var(--a);background:var(--a) content-box;padding:3px}",
                ".rsg.fail .gl{border-color:var(--r);padding:1px;background:linear-gradient(45deg,transparent 42%,var(--r) 42% 58%,transparent 58%) content-box,linear-gradient(-45deg,transparent 42%,var(--r) 42% 58%,transparent 58%) content-box}",
                ".rsg.done .gl{background:conic-gradient(var(--mute) 0 75%,transparent 0) content-box}",
                ".rsg.merged .gl{border-color:var(--l)}.rsg.idle .gl{border-style:dashed}",
                ".st .m{color:var(--mute)}:is(.st.warn,.st.bad):not(.has-fig) .m::before{content:\"\";display:inline-block;width:7px;height:7px;margin-right:6px;border-radius:50%;background:var(--a);vertical-align:1px}.st.bad:not(.has-fig) .m::before{background:var(--r)}",
                "@media (max-width:599px){.list>.row{padding:var(--s2) var(--s3)}.rm{flex:1 1 auto;flex-wrap:wrap;gap:2px var(--s2)}.rs{flex-basis:100%}.rv{margin:0}.rv::before{content:none}.rsg{align-self:flex-start;margin-top:4px}}",
            ))];

pub(super) const AXIS: Axis = Axis {
    name: "frames",
    values: &[("line", &[]), ("fill", FILL)],
    of: |s| match s.frames {
        Frames::Line => &[],
        Frames::Fill => FILL,
    },
};
