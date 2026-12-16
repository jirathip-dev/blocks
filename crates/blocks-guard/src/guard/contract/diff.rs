use super::{
    norm, norm_href, norm_opt, ActionItem, ContractReport, ContractWaiver, ContractWaivers, DataItem, DataKind,
    FieldItem, Inventory, RelocatedItem, WaivedItem,
};
use crate::guard::{finding, Finding, Seen, VERSION};

/// Compares `after` against the baseline `before` inventory, applying explicit `waivers`.
pub fn check(before: &Inventory, after: &Inventory, waivers: &ContractWaivers, file: &str) -> ContractReport {
    let mut preserved = 0usize;
    let mut relocated = vec![];
    let mut waived = vec![];
    let mut findings = vec![];

    check_actions(
        before,
        after,
        waivers,
        file,
        &mut preserved,
        &mut relocated,
        &mut waived,
        &mut findings,
    );
    check_fields(
        before,
        after,
        waivers,
        file,
        &mut preserved,
        &mut relocated,
        &mut waived,
        &mut findings,
    );
    check_data(
        before,
        after,
        waivers,
        file,
        &mut preserved,
        &mut relocated,
        &mut waived,
        &mut findings,
    );

    ContractReport {
        pass: findings.is_empty(),
        guard: VERSION,
        preserved,
        relocated,
        waived,
        findings,
    }
}

fn check_actions(
    before: &Inventory,
    after: &Inventory,
    waivers: &ContractWaivers,
    file: &str,
    preserved: &mut usize,
    relocated: &mut Vec<RelocatedItem>,
    waived: &mut Vec<WaivedItem>,
    findings: &mut Vec<Finding>,
) {
    let assignments = match_one_to_one(&before.actions, &after.actions, action_score);
    for (b, target_idx) in before.actions.iter().zip(assignments) {
        let name = action_display(b);
        let Some(found) = target_idx.and_then(|i| after.actions.get(i)) else {
            if let Some(w) = find_waiver(
                waivers,
                "contract/missing-action",
                &[b.id.as_deref(), b.href.as_deref(), Some(b.label.as_str())],
            ) {
                waived.push(waived_item(w));
            } else {
                push_finding(findings, "contract/missing-action", &b.at, name, file);
            }
            continue;
        };
        if b.confirm && !found.confirm {
            if let Some(w) = find_waiver(
                waivers,
                "contract/lost-confirm",
                &[b.id.as_deref(), b.href.as_deref(), Some(b.label.as_str())],
            ) {
                waived.push(waived_item(w));
            } else {
                push_finding(findings, "contract/lost-confirm", &found.at, name.clone(), file);
            }
        }
        record_placement("action", name, &b.container, &found.container, preserved, relocated);
    }
}

fn check_fields(
    before: &Inventory,
    after: &Inventory,
    waivers: &ContractWaivers,
    file: &str,
    preserved: &mut usize,
    relocated: &mut Vec<RelocatedItem>,
    waived: &mut Vec<WaivedItem>,
    findings: &mut Vec<Finding>,
) {
    let assignments = match_one_to_one(&before.fields, &after.fields, field_score);
    for (b, target_idx) in before.fields.iter().zip(assignments) {
        let name = field_display(b);
        let Some(found) = target_idx.and_then(|i| after.fields.get(i)) else {
            if let Some(w) = find_waiver(
                waivers,
                "contract/missing-field",
                &[Some(b.name.as_str()), b.label.as_deref()],
            ) {
                waived.push(waived_item(w));
            } else {
                push_finding(findings, "contract/missing-field", &b.at, name, file);
            }
            continue;
        };
        record_placement("field", name, &b.container, &found.container, preserved, relocated);
    }
}

fn check_data(
    before: &Inventory,
    after: &Inventory,
    waivers: &ContractWaivers,
    file: &str,
    preserved: &mut usize,
    relocated: &mut Vec<RelocatedItem>,
    waived: &mut Vec<WaivedItem>,
    findings: &mut Vec<Finding>,
) {
    let assignments = match_one_to_one(&before.data, &after.data, data_score);
    for (b, target_idx) in before.data.iter().zip(assignments) {
        let name = data_display(b);
        let Some(found) = target_idx.and_then(|i| after.data.get(i)) else {
            if let Some(w) = find_waiver(
                waivers,
                "contract/missing-data",
                &[b.key.as_deref(), Some(b.label.as_str())],
            ) {
                waived.push(waived_item(w));
            } else {
                push_finding(findings, "contract/missing-data", &b.at, name, file);
            }
            continue;
        };
        record_placement("data", name, &b.container, &found.container, preserved, relocated);
    }
}

fn match_one_to_one<B, A, S: Ord>(
    before: &[B],
    after: &[A],
    score: impl Fn(&B, &A) -> Option<S>,
) -> Vec<Option<usize>> {
    let mut pairs: Vec<(S, usize, usize)> = vec![];
    for (bi, b) in before.iter().enumerate() {
        for (ai, a) in after.iter().enumerate() {
            if let Some(s) = score(b, a) {
                pairs.push((s, bi, ai));
            }
        }
    }
    pairs.sort();
    let mut matched_b = vec![None; before.len()];
    let mut used_a = vec![false; after.len()];
    for (_, bi, ai) in pairs {
        if let (Some(slot), Some(used)) = (matched_b.get_mut(bi), used_a.get_mut(ai)) {
            if slot.is_none() && !*used {
                *slot = Some(ai);
                *used = true;
            }
        }
    }
    matched_b
}

fn action_score(b: &ActionItem, a: &ActionItem) -> Option<(u8, u8, u8)> {
    let bid = norm_opt(b.id.as_deref());
    let aid = norm_opt(a.id.as_deref());
    if !bid.is_empty() && !aid.is_empty() && bid != aid {
        return None;
    }
    let bh = b.href.as_deref().map(norm_href).filter(|s| !s.is_empty());
    let ah = a.href.as_deref().map(norm_href).filter(|s| !s.is_empty());
    if bh.is_some() && ah.is_some() && bh != ah {
        return None;
    }
    let bl = norm(&b.label);
    let al = norm(&a.label);
    let id_match = !bid.is_empty() && bid == aid;
    let href_match = bh.is_some() && bh == ah;
    let label_match = !bl.is_empty() && bl == al;
    let cross_match = (!bid.is_empty() && bid == al) || (!aid.is_empty() && aid == bl);
    let tier = if (id_match || href_match) && label_match {
        0
    } else if id_match || href_match {
        1
    } else if label_match {
        2
    } else if cross_match {
        3
    } else {
        return None;
    };
    let container_mismatch = u8::from(norm(&a.container) != norm(&b.container));
    let confirm_mismatch = u8::from(b.confirm && !a.confirm);
    Some((tier, container_mismatch, confirm_mismatch))
}

fn field_score(b: &FieldItem, a: &FieldItem) -> Option<(u8, u8)> {
    let bn = norm(&b.name);
    let an = norm(&a.name);
    let bl = norm_opt(b.label.as_deref());
    let al = norm_opt(a.label.as_deref());
    let b_distinct = !bn.is_empty() && !bl.is_empty() && bn != bl;
    let a_distinct = !an.is_empty() && !al.is_empty() && an != al;
    if b_distinct && a_distinct && bn != an {
        return None;
    }
    let name_match = !bn.is_empty() && bn == an;
    let label_match = !bl.is_empty() && bl == al;
    let cross_match = (!bn.is_empty() && bn == al) || (!an.is_empty() && an == bl);
    let tier = if name_match && label_match {
        0
    } else if name_match {
        1
    } else if label_match {
        2
    } else if cross_match {
        3
    } else {
        return None;
    };
    let container_mismatch = u8::from(norm(&a.container) != norm(&b.container));
    Some((tier, container_mismatch))
}

fn data_score(b: &DataItem, a: &DataItem) -> Option<(u8, u8, u8)> {
    let bk = norm_opt(b.key.as_deref());
    let ak = norm_opt(a.key.as_deref());
    if !bk.is_empty() && !ak.is_empty() && bk != ak {
        return None;
    }
    let bl = norm(&b.label);
    let al = norm(&a.label);
    let key_match = !bk.is_empty() && bk == ak;
    let label_match = !bl.is_empty() && bl == al;
    let cross_match = (!bk.is_empty() && bk == al) || (!ak.is_empty() && ak == bl);
    let summary_match =
        b.kind == DataKind::Summary && a.kind == DataKind::Summary && (bl == "total" || bl == "summary");
    let tier = if key_match && label_match {
        0
    } else if key_match {
        1
    } else if label_match {
        2
    } else if cross_match {
        3
    } else if summary_match {
        4
    } else {
        return None;
    };
    let kind_mismatch = u8::from(a.kind != b.kind);
    let container_mismatch = u8::from(norm(&a.container) != norm(&b.container));
    Some((tier, kind_mismatch, container_mismatch))
}

fn find_waiver<'a>(waivers: &'a ContractWaivers, rule: &str, keys: &[Option<&str>]) -> Option<&'a ContractWaiver> {
    waivers.waivers.iter().find(|w| {
        if w.rule != rule {
            return false;
        }
        let target_norm = norm(&w.target);
        let target_href = norm_href(&w.target);
        keys.iter().flatten().any(|k| {
            let kn = norm(k);
            (!kn.is_empty() && kn == target_norm) || (!k.trim().is_empty() && norm_href(k) == target_href)
        })
    })
}

fn waived_item(w: &ContractWaiver) -> WaivedItem {
    WaivedItem {
        rule: w.rule.clone(),
        target: w.target.clone(),
        reason: String::from(w.reason.clone()),
    }
}

fn record_placement(
    category: &str,
    item: String,
    from: &str,
    to: &str,
    preserved: &mut usize,
    relocated: &mut Vec<RelocatedItem>,
) {
    if !from.is_empty() && !to.is_empty() && norm(from) != norm(to) {
        relocated.push(RelocatedItem {
            category: category.to_owned(),
            item,
            from: from.to_owned(),
            to: to.to_owned(),
        });
    } else {
        *preserved += 1;
    }
}

fn push_finding(findings: &mut Vec<Finding>, rule: &str, at: &str, detail: String, file: &str) {
    let seen = Seen {
        rule: rule.to_owned(),
        at: if at.is_empty() { detail.clone() } else { at.to_owned() },
        detail,
        file: Some(file.to_owned()),
        ..Seen::default()
    };
    if let Some(f) = finding(seen, file) {
        findings.push(f);
    }
}

fn action_display(a: &ActionItem) -> String {
    match (a.label.is_empty(), a.id.as_deref(), a.href.as_deref()) {
        (false, Some(id), _) => format!("{} ({id})", a.label),
        (false, None, Some(href)) => format!("{} ({href})", a.label),
        (false, None, None) => a.label.clone(),
        (true, Some(id), _) => id.to_owned(),
        (true, None, Some(href)) => href.to_owned(),
        (true, None, None) => "action".to_owned(),
    }
}

fn field_display(f: &FieldItem) -> String {
    match &f.label {
        Some(label) if norm(label) != norm(&f.name) => format!("{label} ({})", f.name),
        _ => f.name.clone(),
    }
}

fn data_display(d: &DataItem) -> String {
    match (d.label.is_empty(), d.key.as_deref()) {
        (false, Some(key)) if norm(key) != norm(&d.label) => format!("{} ({key})", d.label),
        (false, _) => d.label.clone(),
        (true, Some(key)) => key.to_owned(),
        (true, None) => "data".to_owned(),
    }
}
