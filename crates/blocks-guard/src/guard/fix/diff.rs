#[derive(Clone, Copy, PartialEq, Eq)]
enum Op {
    Equal,
    Delete,
    Insert,
}

struct EditLine<'a> {
    op: Op,
    line: &'a str,
}

fn split_lines(text: &str) -> Vec<&str> {
    if text.is_empty() {
        return vec![];
    }
    text.lines().collect()
}

fn build_lcs_table(a: &[&str], b: &[&str]) -> Vec<usize> {
    let n = a.len();
    let m = b.len();
    let cols = m + 1;
    let mut dp = vec![0usize; (n + 1) * cols];
    for i in (0..n).rev() {
        for j in (0..m).rev() {
            let val = if a.get(i) == b.get(j) {
                dp.get((i + 1) * cols + (j + 1)).copied().unwrap_or(0) + 1
            } else {
                let down = dp.get((i + 1) * cols + j).copied().unwrap_or(0);
                let right = dp.get(i * cols + (j + 1)).copied().unwrap_or(0);
                down.max(right)
            };
            if let Some(slot) = dp.get_mut(i * cols + j) {
                *slot = val;
            }
        }
    }
    dp
}

fn lcs_ops<'a>(a: &[&'a str], b: &[&'a str]) -> Vec<EditLine<'a>> {
    let n = a.len();
    let m = b.len();
    if n.saturating_mul(m) > 250_000 {
        let mut out = Vec::with_capacity(n + m);
        out.extend(a.iter().map(|line| EditLine { op: Op::Delete, line }));
        out.extend(b.iter().map(|line| EditLine { op: Op::Insert, line }));
        return out;
    }
    let cols = m + 1;
    let dp = build_lcs_table(a, b);
    let mut out = Vec::with_capacity(n + m);
    let (mut i, mut j) = (0usize, 0usize);
    while i < n && j < m {
        if a.get(i) == b.get(j) {
            if let Some(&line) = a.get(i) {
                out.push(EditLine { op: Op::Equal, line });
            }
            i += 1;
            j += 1;
        } else if dp.get((i + 1) * cols + j).copied().unwrap_or(0) >= dp.get(i * cols + (j + 1)).copied().unwrap_or(0) {
            if let Some(&line) = a.get(i) {
                out.push(EditLine { op: Op::Delete, line });
            }
            i += 1;
        } else {
            if let Some(&line) = b.get(j) {
                out.push(EditLine { op: Op::Insert, line });
            }
            j += 1;
        }
    }
    out.extend(
        a.get(i..)
            .unwrap_or_default()
            .iter()
            .map(|line| EditLine { op: Op::Delete, line }),
    );
    out.extend(
        b.get(j..)
            .unwrap_or_default()
            .iter()
            .map(|line| EditLine { op: Op::Insert, line }),
    );
    out
}

fn diff_lines<'a>(old: &[&'a str], new: &[&'a str]) -> Vec<EditLine<'a>> {
    let mut prefix = 0usize;
    while prefix < old.len() && prefix < new.len() && old.get(prefix) == new.get(prefix) {
        prefix += 1;
    }
    let mut suffix = 0usize;
    while suffix + prefix < old.len()
        && suffix + prefix < new.len()
        && old.get(old.len() - 1 - suffix) == new.get(new.len() - 1 - suffix)
    {
        suffix += 1;
    }
    let mut ops = Vec::with_capacity(old.len() + new.len());
    for l in old.get(..prefix).unwrap_or_default() {
        ops.push(EditLine { op: Op::Equal, line: l });
    }
    let mid_old = old.get(prefix..old.len() - suffix).unwrap_or_default();
    let mid_new = new.get(prefix..new.len() - suffix).unwrap_or_default();
    ops.extend(lcs_ops(mid_old, mid_new));
    for l in old.get(old.len() - suffix..).unwrap_or_default() {
        ops.push(EditLine { op: Op::Equal, line: l });
    }
    ops
}

fn format_hunks(ops: &[EditLine<'_>], ctx: usize, out: &mut String) {
    let mut changed = vec![];
    for (idx, item) in ops.iter().enumerate() {
        if item.op != Op::Equal {
            changed.push(idx);
        }
    }
    if changed.is_empty() {
        return;
    }
    let mut groups: Vec<(usize, usize)> = vec![];
    for idx in changed {
        let start = idx.saturating_sub(ctx);
        let end = (idx + ctx + 1).min(ops.len());
        if let Some(last) = groups.last_mut() {
            if start <= last.1 {
                last.1 = last.1.max(end);
                continue;
            }
        }
        groups.push((start, end));
    }
    for (start, end) in groups {
        let mut old_start = 1usize;
        let mut new_start = 1usize;
        for item in ops.get(..start).unwrap_or_default() {
            if item.op != Op::Insert {
                old_start += 1;
            }
            if item.op != Op::Delete {
                new_start += 1;
            }
        }
        let slice = ops.get(start..end).unwrap_or_default();
        let old_count = slice.iter().filter(|e| e.op != Op::Insert).count();
        let new_count = slice.iter().filter(|e| e.op != Op::Delete).count();
        let adj_old = if old_count == 0 {
            old_start.saturating_sub(1)
        } else {
            old_start
        };
        let adj_new = if new_count == 0 {
            new_start.saturating_sub(1)
        } else {
            new_start
        };
        out.push_str(&format!("@@ -{adj_old},{old_count} +{adj_new},{new_count} @@\n"));
        for item in slice {
            let prefix = match item.op {
                Op::Equal => ' ',
                Op::Delete => '-',
                Op::Insert => '+',
            };
            out.push(prefix);
            out.push_str(item.line);
            out.push('\n');
        }
    }
}

/// Produces a unified diff between `before` and `after` for `path`, or empty string when identical.
#[must_use]
pub fn unified_diff(path: &str, before: &str, after: &str) -> String {
    if before == after {
        return String::new();
    }
    let old = split_lines(before);
    let new = split_lines(after);
    let ops = diff_lines(&old, &new);
    let mut out = format!("--- a/{path}\n+++ b/{path}\n");
    format_hunks(&ops, 3, &mut out);
    out
}

/// Produces a unified diff showing deletion of `path` with original `before` contents.
#[must_use]
pub fn deletion_diff(path: &str, before: &str) -> String {
    let old = split_lines(before);
    let ops: Vec<EditLine<'_>> = old
        .iter()
        .map(|l| EditLine {
            op: Op::Delete,
            line: l,
        })
        .collect();
    let mut out = format!("--- a/{path}\n+++ /dev/null\n");
    format_hunks(&ops, 3, &mut out);
    out
}
