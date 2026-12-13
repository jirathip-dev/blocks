use std::collections::{BTreeMap, BTreeSet};

use super::{
    finding, rule, Baseline, Finding, Hatch, Held, Ignored, Known, Opened, Outcome, Scope, Seen, Severity, VERSION,
};

fn guard(id: &str, path: &str, at: &str, detail: &str) -> Option<Finding> {
    let seen = Seen {
        rule: id.into(),
        at: at.into(),
        detail: detail.into(),
        ..Seen::default()
    };
    finding(seen, path)
}

fn drawn(rule: &str) -> bool {
    rule.starts_with("render/") || (rule.starts_with("css/") && rule != "css/no-restyle")
}

fn reasoned(b: Option<&Baseline>, hatch: Hatch, at: &str) -> bool {
    b.and_then(|b| b.hatches.get(&hatch))
        .is_some_and(|l| l.iter().any(|o| o.at == at && o.reason.is_some()))
}

fn known(f: &Finding, reason: Option<super::Reason>) -> Known {
    Known {
        rule: f.rule.clone(),
        at: f.at.clone(),
        reason,
    }
}

fn default_reason() -> Option<super::Reason> {
    super::Reason::try_from(format!("tightened at guard v{VERSION}")).ok()
}

/// The verdict on the fixtures in `scope`: each finding is ignored, known, warned or new, and a stale entry, an unused ignore or a grown baseline is new.
pub fn judge(found: &[Finding], held: &Held, scope: &Scope) -> Outcome {
    let mut out = Outcome {
        guard: VERSION,
        pass: true,
        new: vec![],
        warned: vec![],
        known: vec![],
        ignored: vec![],
        checked: scope.fixtures.values().cloned().collect(),
        skipped: scope.skipped.clone(),
    };
    for (name, path) in &scope.fixtures {
        let ignores = held.ignores.get(name).map_or(&[][..], Vec::as_slice);
        let entries = held.baselines.get(name).map_or(&[][..], |b| b.known.as_slice());
        let (mut used_ignores, mut used_entries) = (BTreeSet::new(), BTreeSet::new());
        for f in found.iter().filter(|f| f.file == *path) {
            let f = f.clone();
            if let Some((i, ig)) = ignores.iter().enumerate().find(|(_, ig)| ig.covers(&f)) {
                used_ignores.insert(i);
                let reason = ig.reason.clone().into();
                out.ignored.push(Ignored { finding: f, reason });
            } else if f.severity == Severity::Warn {
                out.warned.push(f);
            } else if let Some(i) = entries.iter().position(|k| k.covers(&f)) {
                used_entries.insert(i);
                out.known.push(f);
            } else {
                out.new.push(f);
            }
        }
        let ran = |rule: &str| (scope.rendered || !drawn(rule)) && (scope.states || rule != "guard/state-fixtures");
        for (_, ig) in ignores
            .iter()
            .enumerate()
            .filter(|(i, ig)| !used_ignores.contains(i) && ran(&ig.rule))
        {
            out.new.extend(guard("guard/unused-ignore", path, &ig.at, &ig.rule));
        }
        for (_, k) in entries
            .iter()
            .enumerate()
            .filter(|(i, k)| !used_entries.contains(i) && ran(&k.rule))
        {
            out.new.extend(guard("guard/baseline-stale", path, &k.at, &k.rule));
        }
        if let Some(base) = &held.base {
            let was = base.get(name);
            let clean = base
                .values()
                .map(|b| b.guard)
                .max()
                .filter(|_| held.on_base.contains(name));
            let floor = was.map_or(clean.unwrap_or(u16::MAX), |b| b.guard);
            for k in entries {
                let kept = was.is_some_and(|b| b.known.iter().any(|o| o.same_key(k)));
                let state_waiver = k.rule == "guard/state-fixtures" && k.reason.is_some();
                if !kept && !state_waiver && rule(&k.rule).is_none_or(|r| r.since <= floor) {
                    out.new.extend(guard("guard/baseline-grew", path, &k.at, &k.rule));
                }
            }
            let mine = held.baselines.get(name);
            let was = held.hatched.get(name).map_or(&[][..], Vec::as_slice);
            for (h, at) in scope.hatches.get(name).into_iter().flatten() {
                if !was.iter().any(|(wh, wat)| wh == h && wat == at) && !reasoned(mine, *h, at) {
                    out.new.extend(guard("guard/hatch-grew", path, at, h.name()));
                }
            }
        }
    }
    let sheets = found.iter().filter(|f| !scope.fixtures.values().any(|p| *p == f.file));
    let (warned, new): (Vec<Finding>, _) = sheets.cloned().partition(|f| f.severity == Severity::Warn);
    out.warned.extend(warned);
    out.new.extend(new);
    out.pass = out.new.is_empty();
    out
}

/// A fixture's baseline rewritten from its unignored `found` and its `hatches`: what `old` knew, plus errors of rules newer than it, keeping its drawn entries unless `rendered`, state entries unless `states` resolved them, and each hatch's reason.
pub fn tighten(
    old: Option<&Baseline>,
    found: &[Finding],
    hatches: &[(Hatch, String)],
    rendered: bool,
    states: bool,
) -> Baseline {
    let floor = old.map_or(0, |b| b.guard);
    let mut known: Vec<Known> = found
        .iter()
        .filter(|f| f.severity == Severity::Error && !f.rule.starts_with("guard/"))
        .filter_map(|f| {
            let prev = old.and_then(|b| b.known.iter().find(|k| k.covers(f)));
            if prev.is_some() || rule(&f.rule).is_some_and(|r| r.since > floor) {
                let reason = prev.and_then(|k| k.reason.clone()).or_else(default_reason);
                Some(known(f, reason))
            } else {
                None
            }
        })
        .collect();
    known.extend(
        old.iter()
            .flat_map(|b| &b.known)
            .filter(|k| {
                (!rendered && drawn(&k.rule))
                    || (k.rule == "guard/state-fixtures" && (!states || found.iter().any(|f| k.covers(f))))
            })
            .map(|k| Known {
                rule: k.rule.clone(),
                at: k.at.clone(),
                reason: k.reason.clone().or_else(default_reason),
            }),
    );
    known.sort();
    known.dedup_by(|a, b| a.same_key(b));
    let mut opened: BTreeMap<Hatch, Vec<Opened>> = BTreeMap::new();
    for (h, at) in hatches {
        let was = old.and_then(|b| b.hatches.get(h)?.iter().find(|o| o.at == *at));
        let reason = was.and_then(|o| o.reason.clone());
        opened.entry(*h).or_default().push(Opened { at: at.clone(), reason });
    }
    Baseline {
        guard: VERSION,
        known,
        hatches: opened,
    }
}
