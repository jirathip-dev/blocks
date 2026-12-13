use std::collections::BTreeSet;

use serde_json::Value;

use crate::guard::cx::{shown, Cx};
use crate::guard::{Rule, Seen, Severity};
use crate::kind::{sign, MONTHS, THAI};

pub(super) const RULE: Rule = Rule {
    id: "lint/format-mixed",
    severity: Severity::Error,
    since: 13,
    what: "two blocks on one screen write money, numbers, dates or units in different styles",
    fix: "Write each in one style across the screen, such as `$1,200` for money and `5 Jan 2026` for dates.",
};

const CODES: [&str; 3] = ["THB", "USD", "EUR"];
const UNITS: [&str; 16] = [
    "kg", "g", "km", "m", "cm", "mm", "mi", "lb", "KB", "MB", "GB", "TB", "ms", "s", "min", "h",
];
const SKIP: [&str; 10] = [
    "id", "type", "action", "src", "href", "url", "open", "sheet", "thread", "focus",
];

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
enum Family {
    Money,
    Number,
    Date,
    Unit,
}

impl Family {
    fn word(self) -> &'static str {
        match self {
            Family::Money => "money",
            Family::Number => "numbers",
            Family::Date => "dates",
            Family::Unit => "units",
        }
    }
}

struct Style {
    family: Family,
    mark: &'static str,
    unit: &'static str,
    digits: Option<&'static str>,
}

impl Style {
    fn clashes(&self, o: &Style) -> bool {
        let digits = matches!((self.digits, o.digits), (Some(a), Some(b)) if a != b);
        self.family == o.family && self.unit == o.unit && (self.mark != o.mark || digits)
    }
}

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    let mut seen: Vec<(&str, Style, String)> = vec![];
    for b in cx.blocks.iter().filter(|b| !b.hidden) {
        shown(b.o, &mut |o, k, x| match x {
            Value::String(s)
                if !SKIP.contains(&k)
                    && !(k == "value" && (matches!(b.kind, "choice" | "chips") || o.contains_key("action")))
                    && !iso(s.trim()) =>
            {
                seen.extend(styles(s).into_iter().map(|(st, t)| (b.at.as_str(), st, t)));
            }
            _ => {}
        });
    }
    let mut fired = BTreeSet::new();
    for (i, (at, a, t)) in seen.iter().enumerate() {
        let Some((was, wt)) = seen
            .iter()
            .take(i)
            .find(|(_, b, _)| b.clashes(a))
            .map(|(w, _, t)| (*w, t))
        else {
            continue;
        };
        if fired.insert(a.family) {
            let detail = format!("{}: `{wt}` in {was}, `{t}` in {at}", a.family.word());
            out.push(RULE.saw(at, detail));
        }
    }
}

const MARKS: [char; 17] = [
    ',', '.', ';', ':', '!', '?', '(', ')', '[', ']', '{', '}', '"', '\'', '*', '_', '`',
];

fn trim(t: &str) -> &str {
    t.trim_matches(MARKS)
}

fn iso(t: &str) -> bool {
    let mut p = t.split('-');
    let lens: Vec<usize> = p.clone().map(str::len).collect();
    lens == [4, 2, 2] && p.all(|x| x.chars().all(|c| c.is_ascii_digit()))
}

fn slashed(t: &str) -> bool {
    let p: Vec<&str> = t.split('/').collect();
    let digits = p.iter().all(|x| !x.is_empty() && x.chars().all(|c| c.is_ascii_digit()));
    let lens: Vec<usize> = p.iter().map(|x| x.len()).collect();
    digits && matches!(lens.as_slice(), [1 | 2, 1 | 2, 2 | 4])
}

fn padded(t: &str) -> bool {
    let int = t.split(['.', ',']).next().unwrap_or_default();
    int.len() > 1 && int.starts_with('0')
}

fn month(t: &str) -> bool {
    MONTHS.iter().chain(THAI.iter()).any(|m| trim(m) == t)
}

fn number(t: &str) -> Option<&'static str> {
    let (body, compact) = t.strip_suffix(['K', 'M', 'B']).map_or((t, false), |b| (b, true));
    let (int, frac) = body.split_once('.').unwrap_or((body, ""));
    let groups: Vec<&str> = int.split(',').collect();
    let digits = |g: &str| g.chars().all(|c| c.is_ascii_digit());
    let lead = groups
        .first()
        .is_some_and(|g| !g.is_empty() && (groups.len() == 1 || g.len() <= 3));
    let rest = groups.iter().skip(1).all(|g| g.len() == 3);
    if !(lead && rest && groups.iter().all(|g| digits(g)) && digits(frac)) {
        return None;
    }
    Some(if compact {
        "compact"
    } else if groups.len() > 1 {
        "grouped"
    } else if int.len() >= 4 {
        "plain"
    } else {
        ""
    })
}

fn styles(s: &str) -> Vec<(Style, String)> {
    let tokens: Vec<&str> = s.split_whitespace().map(trim).filter(|t| !t.is_empty()).collect();
    let signs: Vec<&str> = CODES.iter().filter_map(|c| sign(c)).collect();
    let near = |i: usize| [i.checked_sub(1).and_then(|p| tokens.get(p)), tokens.get(i + 1)];
    let bound = |t: &&str| CODES.contains(t) || month(t);
    let style = |family, mark, digits| Style {
        family,
        mark,
        unit: "",
        digits: Some(digits).filter(|d: &&str| !d.is_empty()),
    };
    let unit = |mark, u: &str| {
        UNITS.iter().find(|x| **x == u).map(|unit| Style {
            family: Family::Unit,
            mark,
            unit,
            digits: None,
        })
    };
    let mut out = vec![];
    for (i, t) in tokens.iter().enumerate() {
        let joined = t.find(|c: char| !(c.is_ascii_digit() || c == ',' || c == '.'));
        let (head, tail) = joined.map_or((*t, ""), |j| t.split_at(j));
        let signed = signs.iter().find_map(|g| t.strip_prefix(g)).and_then(number);
        let found = if iso(t) {
            Some((style(Family::Date, "2026-01-05", ""), (*t).to_string()))
        } else if slashed(t) {
            Some((style(Family::Date, "05/01/2026", ""), (*t).to_string()))
        } else if month(t) && near(i).into_iter().flatten().any(|n| number(n).is_some()) {
            let [before, after] = near(i).map(|n| n.copied().filter(|n| number(n).is_some()));
            let date: Vec<&str> = before.into_iter().chain([*t]).chain(after).collect();
            Some((style(Family::Date, "5 Jan 2026", ""), date.join(" ")))
        } else if let Some(d) = signed {
            Some((style(Family::Money, "$1", d), (*t).to_string()))
        } else if CODES.contains(t) {
            let n = near(i).into_iter().flatten().rev().find(|n| number(n).is_some());
            n.map(|n| {
                (
                    style(Family::Money, "USD 1", number(n).unwrap_or_default()),
                    format!("{t} {n}"),
                )
            })
        } else if let Some(u) = unit("5kg", tail).filter(|_| !head.is_empty() && number(head).is_some()) {
            Some((u, (*t).to_string()))
        } else if let Some(d) = number(t).filter(|_| !padded(t)) {
            if near(i).into_iter().flatten().any(bound) {
                None
            } else if let Some((u, n)) = tokens.get(i + 1).and_then(|n| Some((unit("5 kg", n)?, n))) {
                Some((u, format!("{t} {n}")))
            } else {
                let wide = d != "plain" || head.split('.').next().is_some_and(|n| n.len() >= 5);
                let st = style(Family::Number, "", d);
                (wide && st.digits.is_some()).then(|| (st, (*t).to_string()))
            }
        } else {
            None
        };
        out.extend(found);
    }
    out
}
