use blocks::behave::start;
use blocks::expr::{Lit, State};
use blocks::site::{self, Head, Look, Site};
use blocks::tree::expect;
use blocks::{apply, diff, samples, theme, Block, Built, Label, Screen, SectionFold, Text, TimeAside, Timeline};

fn aside_timeline() -> Timeline {
    let (_, b) = samples()
        .into_iter()
        .find(|(_, b)| matches!(b, Block::Timeline(t) if t.id.as_deref() == Some("aside")))
        .unwrap();
    let Block::Timeline(t) = b else { unreachable!() };
    *t
}

fn plain_timeline() -> Timeline {
    let (_, b) = samples().into_iter().find(|(k, _)| *k == "timeline").unwrap();
    let Block::Timeline(t) = b else { unreachable!() };
    *t
}

fn crew_modal() -> Block {
    samples()
        .into_iter()
        .find(|(_, b)| matches!(b, Block::Modal(m) if m.id.as_deref() == Some("crew-docs")))
        .map(|(_, b)| b)
        .unwrap()
}

fn page(block: Block) -> String {
    page_with_locale(block, None)
}

fn page_with_locale(block: Block, locale: Option<blocks::Locale>) -> String {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let style = std::fs::read_to_string(root.join("fixtures/styles/still.json")).unwrap();
    let look = Look {
        schemes: theme::default().clone(),
        style: serde_json::from_str(&style).unwrap(),
    };
    let s = Site {
        head: Head {
            title: "t",
            description: "d",
            canonical: "https://x.test/",
            image: None,
            icon: None,
            lang: "en",
        },
        look: &look,
        css: &[],
        action: "/act",
        live: None,
    };
    let mut screen = Screen::new().id("s").blocks(vec![block]);
    screen.locale = locale;
    let built = Built::of(&screen);
    site::page(&built, &s)
}

#[test]
fn timeline_aside_and_modal_samples_pass_built_check_and_detect_duplicate_detail_ids() {
    for block in [Block::Timeline(Box::new(aside_timeline())), crew_modal()] {
        let built = Built::of(&Screen::new().id("s").blocks(vec![block]));
        assert_eq!(built.check(&[]), vec![]);
    }
    let mut dup = aside_timeline();
    dup.tracks[0].detail = Some(vec![Block::Text(Box::new(
        Text::new().markdown("dup").id("aside-s2-docs"),
    ))]);
    let built = Built::of(&Screen::new().id("s").blocks(vec![Block::Timeline(Box::new(dup))]));
    let faults = built.check(&[]);
    assert!(
        faults
            .iter()
            .any(|f| matches!(f, blocks::Fault::Twice { id, .. } if id == "aside-s2-docs")),
        "expected duplicate id fault, got {faults:?}"
    );
}

#[test]
fn expect_tree_includes_only_open_track_detail_and_behave_seeds_detail_form_fields() {
    let t = aside_timeline();
    let built = Built::of(&Screen::new().id("s").blocks(vec![Block::Timeline(Box::new(t))]));
    let tree = expect(&built, Block::KINDS, &State::new());
    let tm = &tree.children[0];
    let ids: Vec<&str> = tm.children.iter().filter_map(|c| c.id.as_deref()).collect();
    assert_eq!(ids, ["aside-s2-docs", "aside-s2-create"]);
    let state = start(&built);
    assert_eq!(state.get("aside_record"), Some(&Lit::Null));
}

#[test]
fn ssr_draws_aside_column_fold_buttons_and_open_detail_only_when_aside_is_present() {
    let html = page(Block::Timeline(Box::new(aside_timeline())));
    for want in [
        "class=\"tmw tmas\"",
        "<div class=\"tmca\">Docs</div>",
        "class=\"tmaf\"",
        "data-action=\"fold\"",
        "aria-expanded=\"false\"",
        "aria-expanded=\"true\"",
        "name=\"row\" value=\"s1\"",
        "name=\"open\" value=\"true\"",
        "name=\"row\" value=\"s2\"",
        "name=\"open\" value=\"false\"",
        "class=\"tmdet\"",
        "data-id=\"aside-s2-docs\"",
        "data-id=\"aside-s2-create\"",
        ">4/5<",
    ] {
        assert!(html.contains(want), "missing {want} in {html}");
    }
    assert!(!html.contains("data-id=\"aside-s1-docs\""));

    let plain = page(Block::Timeline(Box::new(plain_timeline())));
    for absent in ["tmas", "tmlead", "tmca", "tmaf", "tmdet"] {
        assert!(!plain.contains(absent), "unexpected {absent} in plain timeline");
    }
}

#[test]
fn diff_and_apply_round_trip_opening_a_closed_track_detail() {
    let before = aside_timeline();
    let mut after = before.clone();
    after.tracks[0].fold = Some(SectionFold { open: true });
    after.tracks[1].fold = Some(SectionFold { open: false });
    after.tracks[2].aside = Some(Label {
        text: "5/5".into(),
        ..Label::default()
    });
    after.aside = Some(TimeAside { label: "Docs".into() });
    let a = Block::Screen(Box::new(
        Screen::new().id("s").blocks(vec![Block::Timeline(Box::new(before))]),
    ));
    let b = Block::Screen(Box::new(
        Screen::new().id("s").blocks(vec![Block::Timeline(Box::new(after))]),
    ));
    let ops = diff(&a, &b);
    assert_ne!(ops.len(), 0);
    let mut cur = a;
    apply(&mut cur, &ops).unwrap();
    assert_eq!(cur, b);
}

fn fold_timeline() -> Timeline {
    let (_, b) = samples()
        .into_iter()
        .find(|(_, b)| matches!(b, Block::Timeline(t) if t.id.as_deref() == Some("fold")))
        .unwrap();
    let Block::Timeline(t) = b else { unreachable!() };
    *t
}

#[test]
fn fold_timeline_passes_check_seeds_open_parent_and_resolves_child_gestures() {
    use blocks::behave::view;
    use blocks::expr::Expr;
    use blocks::gesture::{Rules, Word};
    use blocks::{BarGrab, BarPart};

    let t = fold_timeline();
    let screen = Screen::new().id("s").blocks(vec![Block::Timeline(Box::new(t.clone()))]);
    let built = Built::of(&screen);
    assert_eq!(built.check(&[]), vec![]);

    let state = start(&built);
    assert_eq!(state.get("fold"), Some(&Lit::Str("j2".into())));

    let mut closed = t.clone();
    closed.tracks[1].fold = None;
    let built_closed = Built::of(&Screen::new().id("s").blocks(vec![Block::Timeline(Box::new(closed))]));
    assert_eq!(start(&built_closed).get("fold"), Some(&Lit::Null));

    let bar = |id: &str, part: BarPart| BarGrab::Bar { bar: id.into(), part };
    let row = |id: &str| BarGrab::Row { row: id.into() };
    assert_eq!(t.word(&bar("f21", BarPart::Body)), Some(Word::Move));
    assert_eq!(t.word(&bar("f21", BarPart::End)), Some(Word::Stretch));
    assert_eq!(t.word(&bar("f23", BarPart::Body)), Some(Word::Move));
    assert_eq!(t.word(&bar("f23", BarPart::End)), None);
    assert_eq!(t.word(&row("j2-crew")), Some(Word::Draw));
    assert_eq!(t.word(&row("j2-del")), None);
    assert_eq!(t.word(&bar("f20", BarPart::Body)), None);

    let mut gated = t.clone();
    if let Some(acts) = gated.tracks[0].actions.as_mut() {
        acts[0].enabled = Some(Expr::Lit(Lit::Bool(false)));
    }
    let built_gated = Built::of(&Screen::new().id("s").blocks(vec![Block::Timeline(Box::new(gated))]));
    let seen = view(&built_gated, &start(&built_gated));
    assert!(seen.acts.contains("assign"));
}

#[test]
fn timeline_check_rejects_excess_track_actions_menus_and_unnamed_fold_one() {
    use blocks::{Act, Fault, TimelineFold};

    let mut too_many = fold_timeline();
    too_many.tracks[2].actions = Some(
        (0..7)
            .map(|i| Act {
                label: format!("A{i}"),
                action: Some(format!("a{i}")),
                ..Act::default()
            })
            .collect(),
    );
    let faults = Built::of(&Screen::new().id("s").blocks(vec![Block::Timeline(Box::new(too_many))])).check(&[]);
    assert!(
        faults.iter().any(|f| matches!(f, Fault::Shape { .. })),
        "expected Shape for >6 buttons: {faults:?}"
    );

    let mut two_menus = fold_timeline();
    let menu = |label: &str, act: &str| Act {
        label: label.into(),
        menu: Some(vec![Act {
            label: "Item".into(),
            action: Some(act.into()),
            ..Act::default()
        }]),
        ..Act::default()
    };
    two_menus.tracks[0].children.as_mut().unwrap()[0].actions = Some(vec![menu("M1", "m1"), menu("M2", "m2")]);
    let faults = Built::of(&Screen::new().id("s").blocks(vec![Block::Timeline(Box::new(two_menus))])).check(&[]);
    assert!(
        faults.iter().any(|f| matches!(f, Fault::Shape { .. })),
        "expected Shape for >1 menu on child: {faults:?}"
    );

    let mut unnamed = fold_timeline();
    unnamed.id = None;
    unnamed.fold = Some(TimelineFold::One);
    let faults = Built::of(&Screen::new().id("s").blocks(vec![Block::Timeline(Box::new(unnamed))])).check(&[]);
    assert!(
        faults.iter().any(|f| matches!(f, Fault::Unnamed { .. })),
        "expected Unnamed for fold:one without id: {faults:?}"
    );

    let mut dup_act = fold_timeline();
    dup_act.tracks[2].actions.as_mut().unwrap().push(Act {
        label: "Again".into(),
        action: Some("assign".into()),
        ..Act::default()
    });
    let faults = Built::of(&Screen::new().id("s").blocks(vec![Block::Timeline(Box::new(dup_act))])).check(&[]);
    assert!(
        faults
            .iter()
            .any(|f| matches!(f, Fault::ActTwice { action, .. } if action == "assign")),
        "expected ActTwice on same track: {faults:?}"
    );
}

#[test]
fn ssr_draws_fold_carets_indented_children_flags_and_actions() {
    let html = page(Block::Timeline(Box::new(fold_timeline())));
    for want in [
        "class=\"tmw tmacts\"",
        "data-fold-one=\"fold\"",
        "data-track=\"j1\"",
        "data-track=\"j2\"",
        "data-track=\"j2-act\"",
        "data-track=\"j2-crew\"",
        "data-track=\"j2-del\"",
        "data-track=\"j3\"",
        "class=\"tmr tmch\"",
        "class=\"tmcbt\"",
        "aria-expanded=\"false\"",
        "aria-expanded=\"true\"",
        "class=\"tmfl\"",
        "class=\"tmact\"",
        "data-action=\"assign\"",
        "data-action=\"products\"",
        "Move whole job",
    ] {
        assert!(html.contains(want), "missing {want} in {html}");
    }
    assert!(!html.contains("data-track=\"j1-act\""));
}

#[test]
fn ssr_unnamed_timelines_scope_track_menu_popover_ids() {
    let mut a = fold_timeline();
    a.id = None;
    a.fold = None;
    let b = a.clone();
    let html =
        page(Block::Screen(Box::new(Screen::new().id("dual").blocks(vec![
            Block::Timeline(Box::new(a)),
            Block::Timeline(Box::new(b)),
        ]))));
    let targets: Vec<&str> = html
        .match_indices("popovertarget=\"")
        .filter_map(|(i, _)| html.get(i + 15..)?.split('"').next())
        .collect();
    assert!(
        targets.len() >= 4,
        "expected track menus from both timelines: {targets:?}"
    );
    let unique: std::collections::BTreeSet<&str> = targets.iter().copied().collect();
    assert_eq!(unique.len(), targets.len(), "duplicate popovertarget ids: {targets:?}");
}

#[test]
fn ssr_timeline_today_line_precedence_and_off_day() {
    let base = plain_timeline();
    let tracks = base.tracks.len();
    assert_eq!(base.today.as_deref(), Some("2026-12-08"));
    let built = Built::of(
        &Screen::new()
            .id("s")
            .blocks(vec![Block::Timeline(Box::new(base.clone()))]),
    );
    assert_eq!(built.check(&[]), vec![]);

    let sample_html = page(Block::Timeline(Box::new(base.clone())));
    assert!(sample_html.contains("<span class=\"today\" aria-current=\"date\"><b>8</b><i>T</i></span>"));
    assert_eq!(
        sample_html
            .matches("<div class=\"tmnow\" style=\"--o:7\" aria-hidden=\"true\"></div>")
            .count(),
        tracks
    );

    let mut own = base.clone();
    own.today = Some("2026-12-03".into());
    let override_html = page_with_locale(
        Block::Timeline(Box::new(own)),
        Some(blocks::Locale {
            today: Some("2026-12-10".into()),
            ..blocks::Locale::default()
        }),
    );
    assert!(override_html.contains("<span class=\"today\" aria-current=\"date\"><b>3</b><i>T</i></span>"));
    assert_eq!(
        override_html
            .matches("<div class=\"tmnow\" style=\"--o:2\" aria-hidden=\"true\"></div>")
            .count(),
        tracks
    );
    assert!(!override_html.contains("aria-current=\"date\"><b>10</b>"));

    let mut fallback = base;
    fallback.today = None;
    let off_html = page_with_locale(
        Block::Timeline(Box::new(fallback)),
        Some(blocks::Locale {
            today: Some("2026-12-05".into()),
            ..blocks::Locale::default()
        }),
    );
    assert!(off_html.contains("<span class=\"off today\" aria-current=\"date\"><b>5</b><i>S</i></span>"));
    assert_eq!(
        off_html
            .matches("<div class=\"tmnow\" style=\"--o:4\" aria-hidden=\"true\"></div>")
            .count(),
        tracks
    );
}

#[test]
fn ssr_timeline_today_omits_out_of_range_and_missing() {
    let base = plain_timeline();
    for (tl_today, loc_today) in [
        (Some("2026-11-30"), Some("2026-12-08")),
        (Some("2027-01-01"), None),
        (Some("not-a-day"), Some("2026-12-08")),
        (None, Some("2026-11-01")),
        (None, None),
    ] {
        let mut t = base.clone();
        t.today = tl_today.map(str::to_owned);
        let loc = loc_today.map(|d| blocks::Locale {
            today: Some(d.into()),
            ..blocks::Locale::default()
        });
        let html = page_with_locale(Block::Timeline(Box::new(t)), loc);
        assert!(
            !html.contains("tmnow") && !html.contains("aria-current=\"date\""),
            "expected no today line for ({tl_today:?}, {loc_today:?})"
        );
    }
}

#[test]
fn diff_and_apply_round_trip_updating_timeline_today() {
    let before = plain_timeline();
    let mut moved = before.clone();
    moved.today = Some("2026-12-15".into());
    let mut cleared = moved.clone();
    cleared.today = None;

    for (from, to) in [(before, moved.clone()), (moved, cleared)] {
        let a = Block::Screen(Box::new(
            Screen::new().id("s").blocks(vec![Block::Timeline(Box::new(from))]),
        ));
        let b = Block::Screen(Box::new(
            Screen::new().id("s").blocks(vec![Block::Timeline(Box::new(to))]),
        ));
        let ops = diff(&a, &b);
        assert_ne!(ops.len(), 0);
        let mut cur = a;
        apply(&mut cur, &ops).unwrap();
        assert_eq!(cur, b);
    }
}
