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
    /// A file's diff; `trimmed` draws it as one row, and with `folded` its header folds it.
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
