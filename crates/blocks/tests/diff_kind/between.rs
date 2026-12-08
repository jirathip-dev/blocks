use blocks::Diff;

fn numbered(n: usize, edited: &[usize]) -> String {
    (1..=n)
        .map(|i| {
            if edited.contains(&i) {
                format!("line {i}, edited\n")
            } else {
                format!("line {i}\n")
            }
        })
        .collect()
}

fn shown(d: &Diff) -> Vec<(String, Vec<String>)> {
    d.hunks.iter().map(|h| (h.at.clone(), h.lines.clone())).collect()
}

fn hunk(at: &str, lines: &[&str]) -> (String, Vec<String>) {
    (at.into(), lines.iter().map(|l| (*l).to_string()).collect())
}

#[test]
fn one_changed_line_has_three_lines_of_context() {
    let d = Diff::between("notes.txt", &numbered(40, &[]), &numbered(40, &[18]));
    assert_eq!(d.file, "notes.txt");
    assert_eq!((d.added, d.removed, d.summary.as_deref()), (Some(1), Some(1), None));
    let lines = [
        " line 15",
        " line 16",
        " line 17",
        "-line 18",
        "+line 18, edited",
        " line 19",
        " line 20",
        " line 21",
    ];
    assert_eq!(shown(&d), vec![hunk("@@ -15,7 +15,7 @@", &lines)]);
    let first = d.hunks.first().map(|h| (h.old, h.new));
    assert_eq!(
        (first, d.added, d.removed),
        (Some((Some(15), Some(15))), Some(1), Some(1))
    );
}

#[test]
fn far_changes_give_two_hunks() {
    let d = Diff::between("notes.txt", &numbered(40, &[]), &numbered(40, &[5, 30]));
    assert_eq!((d.added, d.removed, d.summary.as_deref()), (Some(2), Some(2), None));
    let ats: Vec<String> = d.hunks.iter().map(|h| h.at.clone()).collect();
    assert_eq!(ats, ["@@ -2,7 +2,7 @@", "@@ -27,7 +27,7 @@"]);
}

#[test]
fn changes_six_lines_apart_join_one_hunk() {
    let d = Diff::between("notes.txt", &numbered(40, &[]), &numbered(40, &[10, 17]));
    let ats: Vec<String> = d.hunks.iter().map(|h| h.at.clone()).collect();
    assert_eq!(ats, ["@@ -7,14 +7,14 @@"]);
    let d = Diff::between("notes.txt", &numbered(40, &[]), &numbered(40, &[10, 18]));
    assert_eq!(d.hunks.len(), 2);
}

#[test]
fn close_changes_join_one_hunk() {
    let d = Diff::between("notes.txt", &numbered(40, &[]), &numbered(40, &[10, 15]));
    assert_eq!(d.hunks.len(), 1);
    assert_eq!(d.hunks.first().map(|h| h.at.as_str()), Some("@@ -7,12 +7,12 @@"));
}

#[test]
fn a_new_file_starts_at_zero() {
    let d = Diff::between("todo.md", "", "# Todo\n\n- ship 612\n");
    assert_eq!((d.added, d.removed, d.summary.as_deref()), (Some(3), Some(0), None));
    assert_eq!(
        shown(&d),
        vec![hunk("@@ -0,0 +1,3 @@", &["+# Todo", "+", "+- ship 612"])]
    );
}

#[test]
fn an_emptied_file_ends_at_zero() {
    let d = Diff::between("todo.md", "# Todo\n\n- ship 612\n", "");
    assert_eq!((d.added, d.removed, d.summary.as_deref()), (Some(0), Some(3), None));
    assert_eq!(
        shown(&d),
        vec![hunk("@@ -1,3 +0,0 @@", &["-# Todo", "-", "-- ship 612"])]
    );
}

#[test]
fn a_lost_last_newline_is_marked() {
    let d = Diff::between("VERSION", "0.4.1\n", "0.4.2");
    let lines = ["-0.4.1", "+0.4.2", "\\ No newline at end of file"];
    assert_eq!(shown(&d), vec![hunk("@@ -1 +1 @@", &lines)]);
    let d = Diff::between("VERSION", "0.4.1", "0.4.2");
    let lines = [
        "-0.4.1",
        "\\ No newline at end of file",
        "+0.4.2",
        "\\ No newline at end of file",
    ];
    assert_eq!(shown(&d), vec![hunk("@@ -1 +1 @@", &lines)]);
}

#[test]
fn the_same_text_has_no_hunks_and_zero_counts() {
    let d = Diff::between("notes.txt", &numbered(40, &[]), &numbered(40, &[]));
    assert_eq!(d.hunks, Vec::new());
    assert_eq!((d.added, d.removed, d.summary), (Some(0), Some(0), None));
}

#[test]
fn a_carriage_return_stays_in_its_line() {
    let d = Diff::between("a.txt", "a\r\nb\r\n", "a\r\nc\r\n");
    assert_eq!(shown(&d), vec![hunk("@@ -1,2 +1,2 @@", &[" a\r", "-b\r", "+c\r"])]);
}

#[test]
fn a_huge_unrelated_text_is_one_hunk_that_replaces_all() {
    let before: String = (0..3000).map(|i| format!("a{i}\n")).collect();
    let after: String = (0..3000).map(|i| format!("b{i}\n")).collect();
    let d = Diff::between("big", &before, &after);
    assert_eq!(d.hunks.len(), 1);
    assert_eq!(d.hunks.first().map(|h| h.at.as_str()), Some("@@ -1,3000 +1,3000 @@"));
    assert_eq!(
        (d.added, d.removed, d.summary.as_deref()),
        (Some(3000), Some(3000), None)
    );
}

fn apply(before: &str, d: &Diff) -> String {
    let mut src: Vec<String> = before.split_inclusive('\n').map(String::from).collect();
    src.reverse();
    let mut out: Vec<String> = vec![];
    let mut at = 1;
    for h in &d.hunks {
        let old = h.at.split(' ').nth(1).unwrap().trim_start_matches('-');
        let start: usize = old.split(',').next().unwrap().parse().unwrap();
        let start = if old.ends_with(",0") { start + 1 } else { start };
        while at < start {
            out.push(src.pop().unwrap());
            at += 1;
        }
        for (i, l) in h.lines.iter().enumerate() {
            match l.split_at(1) {
                (" ", t) => {
                    src.pop().unwrap();
                    out.push(format!("{t}\n"));
                    at += 1;
                }
                ("-", _) => {
                    src.pop().unwrap();
                    at += 1;
                }
                ("+", t) => out.push(format!("{t}\n")),
                _ => {
                    if !h.lines[i - 1].starts_with('-') {
                        out.last_mut().unwrap().pop();
                    }
                }
            }
        }
    }
    while let Some(l) = src.pop() {
        out.push(l);
    }
    out.concat()
}

fn lcs(a: &[&str], b: &[&str]) -> usize {
    let mut row = vec![0usize; b.len() + 1];
    for x in a {
        let mut diag = 0;
        for (j, y) in b.iter().enumerate() {
            let up = row[j + 1];
            row[j + 1] = if x == y { diag + 1 } else { up.max(row[j]) };
            diag = up;
        }
    }
    row[b.len()]
}

#[test]
fn applying_the_hunks_to_before_gives_after_with_the_fewest_edits() {
    let mut seed: u64 = 0x9e37_79b9_7f4a_7c15;
    let mut next = |n: u64| {
        seed ^= seed << 13;
        seed ^= seed >> 7;
        seed ^= seed << 17;
        seed % n
    };
    for _ in 0..2000 {
        let mut text = |len: u64| -> String {
            let n = next(len);
            let mut s: String = (0..n)
                .map(|_| format!("{}\n", char::from(b'a' + u8::try_from(next(4)).unwrap())))
                .collect();
            if next(3) == 0 {
                s.pop();
            }
            s
        };
        let (before, after) = (text(30), text(30));
        let d = Diff::between("f", &before, &after);
        assert_eq!(apply(&before, &d), after, "{before:?} -> {after:?}: {:?}", d.hunks);
        let a: Vec<&str> = before.split_inclusive('\n').collect();
        let b: Vec<&str> = after.split_inclusive('\n').collect();
        let edits = d
            .hunks
            .iter()
            .flat_map(|h| &h.lines)
            .filter(|l| l.starts_with(['+', '-']))
            .count();
        assert_eq!(edits, a.len() + b.len() - 2 * lcs(&a, &b), "{before:?} -> {after:?}");
    }
}

fn edit(blocks: Option<Vec<blocks::Block>>) -> blocks::Block {
    let tool = blocks::Tool::new("Edit", blocks::ToolState::Done)
        .id("t1")
        .body("The file has been updated.");
    let tool = match blocks {
        Some(b) => tool.blocks(b),
        None => tool,
    };
    let msg = blocks::Message::new(blocks::Role::Agent, "Scout")
        .id("m")
        .blocks(vec![blocks::Block::Tool(Box::new(tool))]);
    blocks::Block::Message(Box::new(msg))
}

#[test]
fn a_patch_reaches_the_blocks_inside_a_tool() {
    let d = Diff::between("src/run.rs", "a\n", "b\n").id("d1");
    let (old, new) = (edit(Some(vec![])), edit(Some(vec![blocks::Block::Diff(Box::new(d))])));
    let ops = blocks::diff(&old, &new);
    assert!(
        matches!(ops.as_slice(), [blocks::Op::Insert { into, .. }] if into == "t1"),
        "{ops:?}"
    );
    let mut got = old;
    blocks::apply(&mut got, &ops).unwrap();
    assert_eq!(got, new);
    blocks::apply(&mut got, &[blocks::Op::Remove { id: "d1".into() }]).unwrap();
    assert_eq!(got, edit(Some(vec![])));
}

#[test]
fn an_id_inside_a_tool_counts_for_the_unique_id_rule() {
    let twin = Diff::between("a", "", "x\n").id("t1");
    let v = serde_json::to_value(edit(Some(vec![blocks::Block::Diff(Box::new(twin))]))).unwrap();
    let faults = blocks::Built::new(v).check(&[]);
    assert!(
        faults.iter().any(|f| matches!(f, blocks::Fault::Twice { .. })),
        "{faults:?}"
    );
}
