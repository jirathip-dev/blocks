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
    let screen = Screen::new().id("s").blocks(vec![block]);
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
