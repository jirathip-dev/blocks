use std::ops::Range;

use serde::{Deserialize, Serialize};

use crate::kind::{Block, Hunk};

listed! { 17: Diff(Diff) = "diff" }

words!(
    DiffStatus {
        Modified,
        Added,
        Deleted,
        Renamed,
        Binary
    }
);

words!(
    DiffTrim {
        Lockfile,
        Generated,
        TooBig
    }
);

kind! {
    /// A file's diff; `trimmed` draws it as one row, and its header folds it (`folded: true` starts shut).
    pub struct Diff {
        id: Option<String>,
        file: String,
        summary: Option<String>,
        hunks: Vec<Hunk>,
        status: Option<DiffStatus>,
        from: Option<String>,
        added: Option<u32>,
        removed: Option<u32>,
        trimmed: Option<DiffTrim>,
        folded: Option<bool>,
    }
}

const LOCKS: [&str; 12] = [
    "Cargo.lock",
    "package-lock.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    "bun.lockb",
    "Gemfile.lock",
    "poetry.lock",
    "uv.lock",
    "composer.lock",
    "go.sum",
    "flake.lock",
    "Package.resolved",
];

impl Diff {
    /// The most changed lines `parse` keeps a file's hunks for; a bigger file comes trimmed.
    pub const TOO_BIG: u32 = 1000;

    /// Each file of a unified diff (`git diff`, a GitHub `.diff`), with its status, counts and numbered hunks.
    pub fn parse(text: &str) -> Vec<Diff> {
        let mut out: Vec<Diff> = vec![];
        let mut left = (0, 0);
        let mut dashes = false;
        for line in text.lines() {
            if left != (0, 0) || line.starts_with('\\') {
                let open = out.last_mut().and_then(|d| d.hunks.last_mut());
                if open.is_some_and(|k| take(k, line, &mut left)) {
                    continue;
                }
            }
            left = (0, 0);
            head(&mut out, line, &mut left, &mut dashes);
        }
        out.into_iter().map(done).collect()
    }
}

impl Hunk {
    /// The most unchanged lines in a row drawn unfolded.
    pub const RUN: usize = 8;

    /// The unchanged lines kept at each end of a folded run.
    pub const KEEP: usize = 3;

    /// Each line's old and new numbers, counted on from `old` and `new`; none on the side a line is not on.
    pub fn numbers(old: Option<u32>, new: Option<u32>, lines: &[&str]) -> Vec<(Option<u32>, Option<u32>)> {
        let (mut o, mut n) = (old, new);
        lines
            .iter()
            .map(|l| {
                let (on_old, on_new) = match l.chars().next() {
                    Some('+') => (false, true),
                    Some('-') => (true, false),
                    Some('\\') => (false, false),
                    _ => (true, true),
                };
                let at = (o.filter(|_| on_old), n.filter(|_| on_new));
                if on_old {
                    o = o.map(|x| x.saturating_add(1));
                }
                if on_new {
                    n = n.map(|x| x.saturating_add(1));
                }
                at
            })
            .collect()
    }

    /// The unchanged lines folded away: of each run over `RUN` lines, all but `KEEP` at each end.
    pub fn folds(lines: &[&str]) -> Vec<Range<usize>> {
        let mut out = vec![];
        let mut start = 0;
        for (i, l) in lines.iter().chain(std::iter::once(&"+")).enumerate() {
            if !matches!(l.chars().next(), Some('+' | '-' | '\\')) {
                continue;
            }
            if i - start > Self::RUN {
                out.push(start + Self::KEEP..i - Self::KEEP);
            }
            start = i + 1;
        }
        out
    }
}

fn take(k: &mut Hunk, line: &str, left: &mut (u32, u32)) -> bool {
    let (old, new) = *left;
    *left = match line.chars().next() {
        Some('+') => (old, new.saturating_sub(1)),
        Some('-') => (old.saturating_sub(1), new),
        Some('\\') => (old, new),
        Some(' ') | None => (old.saturating_sub(1), new.saturating_sub(1)),
        Some(_) => return false,
    };
    k.lines.push(line.into());
    true
}

fn head(out: &mut Vec<Diff>, line: &str, left: &mut (u32, u32), dashes: &mut bool) {
    if let Some(rest) = line.strip_prefix("diff --git ") {
        out.push(Diff::new(git_path(rest), vec![]));
        *dashes = false;
        return;
    }
    if let Some(p) = line.strip_prefix("--- ") {
        if out.last().is_none_or(|d| *dashes || !d.hunks.is_empty()) {
            out.push(Diff::new(path(p), vec![]));
        }
        *dashes = true;
        if let Some(d) = out.last_mut().filter(|_| path(p) == "/dev/null") {
            d.status = Some(DiffStatus::Added);
        }
        return;
    }
    let Some(d) = out.last_mut() else {
        return;
    };
    if let Some(p) = line.strip_prefix("+++ ") {
        match path(p) {
            p if p == "/dev/null" => d.status = Some(DiffStatus::Deleted),
            p => d.file = p,
        }
    } else if line.starts_with("new file mode") {
        d.status = Some(DiffStatus::Added);
    } else if line.starts_with("deleted file mode") {
        d.status = Some(DiffStatus::Deleted);
    } else if let Some(p) = line.strip_prefix("rename from ") {
        d.from = Some(path(p));
        d.status = Some(DiffStatus::Renamed);
    } else if let Some(p) = line.strip_prefix("rename to ") {
        d.file = path(p);
    } else if line.starts_with("Binary files ") || line == "GIT binary patch" {
        if d.status != Some(DiffStatus::Renamed) {
            d.status = Some(DiffStatus::Binary);
        }
    } else if let Some((k, due)) = hunk(line) {
        d.hunks.push(k);
        *left = due;
    }
}

fn hunk(line: &str) -> Option<(Hunk, (u32, u32))> {
    let (old, rest) = line.strip_prefix("@@ -")?.split_once(" +")?;
    let (new, _) = rest.split_once(" @@")?;
    let span = |s: &str| -> Option<(u32, u32)> {
        let (at, n) = s.split_once(',').unwrap_or((s, "1"));
        Some((at.parse().ok()?, n.parse().ok()?))
    };
    let ((o, old), (n, new)) = (span(old)?, span(new)?);
    let k = Hunk {
        at: line.into(),
        lines: vec![],
        old: Some(o),
        new: Some(n),
    };
    Some((k, (old, new)))
}

fn path(p: &str) -> String {
    let p = p.split('\t').next().unwrap_or(p);
    let p = p.strip_prefix('"').and_then(|q| q.strip_suffix('"')).unwrap_or(p);
    p.strip_prefix("a/").or_else(|| p.strip_prefix("b/")).unwrap_or(p).into()
}

fn git_path(rest: &str) -> String {
    let half = rest.len() / 2;
    match (rest.get(..half), rest.get(half + 1..)) {
        (Some(a), Some(b)) if a.strip_prefix("a/").is_some_and(|a| Some(a) == b.strip_prefix("b/")) => path(b),
        _ => rest.rsplit_once(" b/").map_or_else(|| path(rest), |(_, b)| b.into()),
    }
}

fn done(mut d: Diff) -> Diff {
    let count = |sign: char| {
        let n = d.hunks.iter().flat_map(|k| &k.lines).filter(|l| l.starts_with(sign)).count();
        u32::try_from(n).unwrap_or(u32::MAX)
    };
    let (added, removed) = (count('+'), count('-'));
    if d.status != Some(DiffStatus::Binary) {
        d.added = Some(added);
        d.removed = Some(removed);
    }
    let name = d.file.rsplit('/').next().unwrap_or_default();
    d.trimmed = if LOCKS.contains(&name) {
        Some(DiffTrim::Lockfile)
    } else if added.saturating_add(removed) > Diff::TOO_BIG {
        Some(DiffTrim::TooBig)
    } else {
        None
    };
    if d.trimmed.is_some() {
        d.hunks.clear();
    } else if !d.hunks.is_empty() {
        d.folded = Some(false);
    }
    d
}

const CONTEXT: usize = 3;
const BOUND: usize = 1000;
const NO_NEWLINE: &str = "\\ No newline at end of file";

type Line<'a> = (&'a str, bool);

#[derive(Clone, Copy, PartialEq, Eq)]
enum Edit {
    Same,
    Gone,
    Added,
}

impl Diff {
    /// The diff of `file` from `before` to `after`, as git shows it: 3 lines of context and its added and removed counts.
    #[must_use]
    pub fn between(file: impl Into<String>, before: &str, after: &str) -> Self {
        let (a, b) = (lines(before), lines(after));
        let steps = steps(&a, &b, &edits(&a, &b));
        let mut diff = Self::new(file, hunks(&steps));
        let added = steps.iter().filter(|s| s.0 == Edit::Added).count();
        let removed = steps.iter().filter(|s| s.0 == Edit::Gone).count();
        diff.added = Some(u32::try_from(added).unwrap_or(u32::MAX));
        diff.removed = Some(u32::try_from(removed).unwrap_or(u32::MAX));
        diff
    }
}

fn lines(text: &str) -> Vec<Line<'_>> {
    text.split_inclusive('\n')
        .map(|l| l.strip_suffix('\n').map_or((l, false), |t| (t, true)))
        .collect()
}

fn edits(a: &[Line<'_>], b: &[Line<'_>]) -> Vec<Edit> {
    let head = a.iter().zip(b).take_while(|(x, y)| x == y).count();
    let (a, b) = (a.get(head..).unwrap_or_default(), b.get(head..).unwrap_or_default());
    let tail = a.iter().rev().zip(b.iter().rev()).take_while(|(x, y)| x == y).count();
    let (a, b) = (
        a.get(..a.len() - tail).unwrap_or_default(),
        b.get(..b.len() - tail).unwrap_or_default(),
    );
    let middle = shortest(a, b).unwrap_or_else(|| {
        let gone = std::iter::repeat_n(Edit::Gone, a.len());
        gone.chain(std::iter::repeat_n(Edit::Added, b.len())).collect()
    });
    let same = |n| std::iter::repeat_n(Edit::Same, n);
    same(head).chain(middle).chain(same(tail)).collect()
}

fn shortest<T: PartialEq>(a: &[T], b: &[T]) -> Option<Vec<Edit>> {
    let (n, m) = (a.len(), b.len());
    let mut trace: Vec<Vec<Option<(usize, bool)>>> = Vec::new();
    for d in 0..=BOUND.min(n + m) {
        let mut row = Vec::with_capacity(d + 1);
        for i in 0..=d {
            let point = match trace.last() {
                None => Some((0, false)),
                Some(prev) => {
                    let down = prev.get(i).copied().flatten().map(|p| p.0).filter(|x| x + d - 2 * i <= m);
                    let right = i.checked_sub(1).and_then(|j| prev.get(j).copied().flatten()).map(|p| p.0 + 1);
                    match (down, right.filter(|x| *x <= n)) {
                        (Some(x), Some(r)) if x >= r => Some((x, true)),
                        (_, Some(r)) => Some((r, false)),
                        (Some(x), None) => Some((x, true)),
                        (None, None) => None,
                    }
                }
            };
            let point = point.map(|(mut x, down)| {
                let mut y = x + d - 2 * i;
                while x < n && y < m && a.get(x) == b.get(y) {
                    x += 1;
                    y += 1;
                }
                (x, down)
            });
            row.push(point);
            if point.is_some_and(|(x, _)| x == n && x + d - 2 * i == m) {
                trace.push(row);
                return back(&trace, i);
            }
        }
        trace.push(row);
    }
    None
}

fn back(trace: &[Vec<Option<(usize, bool)>>], mut i: usize) -> Option<Vec<Edit>> {
    let mut out = Vec::new();
    for d in (0..trace.len()).rev() {
        let (x, down) = trace.get(d)?.get(i).copied().flatten()?;
        let Some(prev) = d.checked_sub(1).and_then(|p| trace.get(p)) else {
            out.extend(std::iter::repeat_n(Edit::Same, x));
            break;
        };
        let from = if down { i } else { i.checked_sub(1)? };
        let (px, _) = prev.get(from).copied().flatten()?;
        let moved = if down { px } else { px + 1 };
        out.extend(std::iter::repeat_n(Edit::Same, x.checked_sub(moved)?));
        out.push(if down { Edit::Added } else { Edit::Gone });
        i = from;
    }
    out.reverse();
    Some(out)
}

fn steps<'a>(a: &[Line<'a>], b: &[Line<'a>], edits: &[Edit]) -> Vec<(Edit, Line<'a>)> {
    let (mut x, mut y) = (a.iter(), b.iter());
    edits
        .iter()
        .filter_map(|e| {
            let line = match e {
                Edit::Same => {
                    y.next();
                    x.next()
                }
                Edit::Gone => x.next(),
                Edit::Added => y.next(),
            };
            line.map(|l| (*e, *l))
        })
        .collect()
}

fn hunks(steps: &[(Edit, Line<'_>)]) -> Vec<Hunk> {
    let changed: Vec<usize> = (0..steps.len())
        .filter(|i| steps.get(*i).is_some_and(|s| s.0 != Edit::Same))
        .collect();
    let mut groups: Vec<(usize, usize)> = Vec::new();
    for c in changed {
        match groups.last_mut() {
            Some(g) if c - g.1 <= 2 * CONTEXT + 1 => g.1 = c,
            _ => groups.push((c, c)),
        }
    }
    groups
        .into_iter()
        .map(|(first, last)| {
            let lo = first.saturating_sub(CONTEXT);
            let hi = (last + CONTEXT + 1).min(steps.len());
            let before = steps.get(..lo).unwrap_or_default();
            let shown = steps.get(lo..hi).unwrap_or_default();
            let count = |e: Edit| shown.iter().filter(|s| s.0 != e).count();
            let start = |e: Edit| before.iter().filter(|s| s.0 != e).count() + 1;
            let (old, new) = (
                span(start(Edit::Added), count(Edit::Added)),
                span(start(Edit::Gone), count(Edit::Gone)),
            );
            let at = format!("@@ -{} +{} @@", old.1, new.1);
            let mut lines = Vec::new();
            for (e, (text, end)) in shown {
                let sign = match e {
                    Edit::Same => ' ',
                    Edit::Gone => '-',
                    Edit::Added => '+',
                };
                lines.push(format!("{sign}{text}"));
                if !end {
                    lines.push(NO_NEWLINE.into());
                }
            }
            Hunk {
                at,
                lines,
                old: Some(old.0),
                new: Some(new.0),
            }
        })
        .collect()
}

fn span(start: usize, count: usize) -> (u32, String) {
    let at = if count == 0 { 0 } else { u32::try_from(start).unwrap_or(u32::MAX) };
    let text = match count {
        0 => "0,0".into(),
        1 => at.to_string(),
        _ => format!("{at},{count}"),
    };
    (at, text)
}

pub(super) fn sample() -> Vec<Block> {
    let hunk = Hunk {
        at: "@@ -1 +1 @@".into(),
        lines: vec!["-a".into(), "+b".into()],
        old: None,
        new: None,
    };
    let same: String = (1..=12).map(|i| format!("     let k{i} = {i};\n")).collect();
    let text = format!(
        "diff --git a/src/old.rs b/src/draw.rs\nsimilarity index 90%\nrename from src/old.rs\nrename to src/draw.rs\n\
         --- a/src/old.rs\n+++ b/src/draw.rs\n@@ -10,14 +10,14 @@ fn draw(b: &Diff) {{\n-    let wide = 1;\n+    let wide = ui.available_width();\n\
         {same}-    wide\n+    wide.max(1.0)\n@@ -40,2 +40,3 @@ fn hunk() {{\n     let pad = 2;\n+    let gap = 4;\n }}\n\
         diff --git a/docs/diff.md b/docs/diff.md\nnew file mode 100644\n--- /dev/null\n+++ b/docs/diff.md\n@@ -0,0 +1,2 @@\n+# Diff\n+Each file folds.\n"
    );
    let mut parsed = Diff::parse(&text).into_iter();
    let lock = Diff::new("Cargo.lock", vec![hunk.clone()])
        .id("lockfile")
        .trimmed(DiffTrim::Lockfile)
        .added(1u32)
        .removed(1u32);
    [
        Some(Diff::new("src/lib.rs", vec![hunk]).id("change")),
        parsed.next().map(|d| d.id("renamed")),
        Some(lock),
        parsed.next().map(|d| d.id("shut").folded(true)),
    ]
    .into_iter()
    .flatten()
    .map(|d| Block::Diff(Box::new(d)))
    .collect()
}
