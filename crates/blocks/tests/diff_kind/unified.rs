use blocks::{Diff, DiffStatus, DiffTrim, Hunk};

const GIT: &str = "diff --git a/src/new.rs b/src/new.rs
new file mode 100644
index 0000000..e69de29
--- /dev/null
+++ b/src/new.rs
@@ -0,0 +1,2 @@
+fn a() {}
+fn b() {}
diff --git a/src/gone.rs b/src/gone.rs
deleted file mode 100644
index e69de29..0000000
--- a/src/gone.rs
+++ /dev/null
@@ -1 +0,0 @@
-fn gone() {}
\\ No newline at end of file
diff --git a/src/old name.rs b/src/new name.rs
similarity index 100%
rename from src/old name.rs
rename to src/new name.rs
diff --git a/logo.png b/logo.png
index 1234567..89abcde 100644
Binary files a/logo.png and b/logo.png differ
diff --git a/src/lib.rs b/src/lib.rs
index 1111111..2222222 100644
--- a/src/lib.rs
+++ b/src/lib.rs
@@ -3,3 +3,4 @@ pub mod a;
 use x;
--- not a header
+++ not a header either
+use y;
 use z;
@@ -40,3 +41,2 @@ fn last() {
 a
-b
 c
";

fn one(text: &str) -> Diff {
    let mut all = Diff::parse(text);
    assert_eq!(all.len(), 1, "{all:?}");
    all.remove(0)
}

#[test]
fn a_git_diff_parses_each_file_with_its_status_old_path_counts_and_numbered_hunks() {
    let all = Diff::parse(GIT);
    let files: Vec<(&str, Option<&DiffStatus>, Option<&str>)> = all
        .iter()
        .map(|d| (d.file.as_str(), d.status.as_ref(), d.from.as_deref()))
        .collect();
    assert_eq!(
        files,
        [
            ("src/new.rs", Some(&DiffStatus::Added), None),
            ("src/gone.rs", Some(&DiffStatus::Deleted), None),
            ("src/new name.rs", Some(&DiffStatus::Renamed), Some("src/old name.rs")),
            ("logo.png", Some(&DiffStatus::Binary), None),
            ("src/lib.rs", None, None),
        ]
    );
    let counts: Vec<_> = all
        .iter()
        .map(|d| (d.added, d.removed, d.hunks.len(), d.folded))
        .collect();
    assert_eq!(
        counts,
        [
            (Some(2), Some(0), 1, Some(false)),
            (Some(0), Some(1), 1, Some(false)),
            (Some(0), Some(0), 0, None),
            (None, None, 0, None),
            (Some(2), Some(2), 2, Some(false)),
        ]
    );
    assert_eq!(all[1].hunks[0].lines, ["-fn gone() {}", "\\ No newline at end of file"]);
    let lib = &all[4];
    let starts: Vec<_> = lib.hunks.iter().map(|k| (k.at.as_str(), k.old, k.new)).collect();
    assert_eq!(
        starts,
        [
            ("@@ -3,3 +3,4 @@ pub mod a;", Some(3), Some(3)),
            ("@@ -40,3 +41,2 @@ fn last() {", Some(40), Some(41))
        ]
    );
    assert_eq!(
        lib.hunks[0].lines,
        [
            " use x;",
            "--- not a header",
            "+++ not a header either",
            "+use y;",
            " use z;"
        ]
    );
    assert_eq!(lib.hunks[1].lines, [" a", "-b", " c"]);
}

#[test]
fn a_plain_unified_diff_with_no_git_lines_parses_each_file_from_its_dashes() {
    let all = Diff::parse(
        "--- a.txt\t2026-01-01 00:00:00\n+++ a.txt\t2026-01-02 00:00:00\n@@ -1 +1 @@\n-x\n+y\n--- /dev/null\n+++ b.txt\n@@ -0,0 +1 @@\n+z\n",
    );
    let files: Vec<_> = all
        .iter()
        .map(|d| (d.file.as_str(), d.status.clone(), d.added, d.removed))
        .collect();
    assert_eq!(
        files,
        [
            ("a.txt", None, Some(1), Some(1)),
            ("b.txt", Some(DiffStatus::Added), Some(1), Some(0))
        ]
    );
}

#[test]
fn a_lockfile_or_a_file_over_too_big_comes_trimmed_with_its_counts_and_no_hunks() {
    let lock = one("diff --git a/web/package-lock.json b/web/package-lock.json\n--- a/web/package-lock.json\n+++ b/web/package-lock.json\n@@ -1 +1 @@\n-1\n+2\n");
    assert_eq!(
        (lock.trimmed, lock.added, lock.removed, lock.hunks.len(), lock.folded),
        (Some(DiffTrim::Lockfile), Some(1), Some(1), 0, None)
    );
    let n = Diff::TOO_BIG + 1;
    let body: String = (0..n).map(|i| format!("+{i}\n")).collect();
    let big = one(&format!(
        "diff --git a/gen.rs b/gen.rs\n--- /dev/null\n+++ b/gen.rs\n@@ -0,0 +1,{n} @@\n{body}"
    ));
    assert_eq!(
        (big.trimmed, big.added, big.hunks.len()),
        (Some(DiffTrim::TooBig), Some(n), 0)
    );
}

#[test]
fn a_hunks_lines_number_on_from_its_start_on_the_side_each_is_on() {
    let lines = [" a", "-b", "+c", "\\ No newline at end of file", " d"];
    assert_eq!(
        Hunk::numbers(Some(7), Some(9), &lines),
        [
            (Some(7), Some(9)),
            (Some(8), None),
            (None, Some(10)),
            (None, None),
            (Some(9), Some(11))
        ]
    );
    assert_eq!(Hunk::numbers(None, None, &["-a"]), [(None, None)]);
}

#[test]
fn only_a_run_of_unchanged_lines_over_the_limit_folds_keeping_three_at_each_end() {
    let run = |n: usize| vec![" x"; n];
    let at_limit: Vec<&str> = [vec!["-a"], run(Hunk::RUN), vec!["+b"]].concat();
    assert_eq!(Hunk::folds(&at_limit), Vec::<std::ops::Range<usize>>::new());
    let over: Vec<&str> = [vec!["-a"], run(12), vec!["+b"], run(9)].concat();
    assert_eq!(Hunk::folds(&over), [4..10, 17..20]);
}

#[test]
fn todays_diff_json_reads_and_writes_back_unchanged() {
    let text =
        std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/../../fixtures/blocks/diff.json")).unwrap();
    let was: serde_json::Value = serde_json::from_str(&text).unwrap();
    let block: blocks::Block = serde_json::from_value(was.clone()).unwrap();
    assert_eq!(serde_json::to_value(&block).unwrap(), was);
}
