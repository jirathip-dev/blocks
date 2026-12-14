use blocks::{
    page_window, Block, Built, Fault, Nav, NavCrumb, NavVariant, PageSlot, Pagination, Screen, Steps, StepsStyle,
    StepsTick, Tap,
};

fn why(b: Block) -> Option<String> {
    let kind = serde_json::to_value(&b).unwrap()["type"].as_str().unwrap().to_owned();
    Built::of(&Screen::new().id("s").blocks(vec![b]))
        .check(&[])
        .into_iter()
        .find_map(|f| match f {
            Fault::Shape { kind: k, why } if k == kind => Some(why),
            _ => None,
        })
}

fn pager(page: u32) -> Pagination {
    Pagination::new(page).id("p").pages(20u32).action("page")
}

fn level(label: &str) -> NavCrumb {
    NavCrumb {
        label: label.into(),
        tap: Some(Tap {
            open: Some(label.into()),
            ..Tap::default()
        }),
        ..NavCrumb::default()
    }
}

fn trail(items: Vec<NavCrumb>) -> Nav {
    Nav::new("Trail", vec![])
        .id("b")
        .variant(NavVariant::Trail)
        .items(items)
}

fn shape(slots: &[PageSlot]) -> String {
    let word = |s: &PageSlot| match s {
        PageSlot::Page(p) => p.to_string(),
        PageSlot::Gap => "…".into(),
    };
    slots.iter().map(word).collect::<Vec<_>>().join(" ")
}

#[test]
fn each_unfit_pager_is_a_shape_fault_with_its_reason() {
    let bare = Pagination::new(1u32).id("p").pages(3u32);
    for (p, says) in [
        (pager(0), "a pager's page 0: pages count from 1"),
        (pager(1).pages(0u32), "a pager with 0 pages"),
        (pager(1).per_page(0u32), "a pager's per_page of 0"),
        (pager(1).sizes(Vec::<u32>::new()), "a pager's sizes empty or with a 0"),
        (pager(1).sizes(vec![20, 0]), "a pager's sizes empty or with a 0"),
        (
            Pagination::new(1u32).id("p").action("page"),
            "a pager with neither pages nor total",
        ),
        (bare.clone(), "a pager with no action, name or tap"),
    ] {
        assert_eq!(why(Block::Pagination(Box::new(p))).as_deref(), Some(says));
    }
    assert_eq!(why(Block::Pagination(Box::new(bare.name("page")))), None);
}

#[test]
fn a_blank_label_or_a_max_visible_under_two_is_a_shape_fault() {
    let nav = |n: Nav| why(Block::Nav(Box::new(n)));
    let blank = trail(vec![level("Home"), level(" ")]);
    assert_eq!(nav(blank).as_deref(), Some("trail level 1 has no label"));
    assert_eq!(nav(trail(vec![])).as_deref(), Some("a trail with no levels"));
    let one = trail(vec![level("Home")]).max_visible(1u8);
    assert_eq!(nav(one).as_deref(), Some("a trail's max_visible under 2"));
    let side = Nav::new("Side", vec![]).id("b").items(vec![level("Home")]);
    assert_eq!(
        nav(side).as_deref(),
        Some("`items` or `max_visible` on a nav that is not a trail")
    );
    let ticks = |items: Vec<StepsTick>| Steps::new().id("t").style(StepsStyle::Ticks).items(items);
    let steps = |s: Steps| why(Block::Steps(Box::new(s)));
    assert_eq!(
        steps(ticks(vec![StepsTick::default()])).as_deref(),
        Some("tick 0 has no label")
    );
    let plain = Steps::new().id("t").items(vec![StepsTick::default()]);
    assert_eq!(
        steps(plain).as_deref(),
        Some("`items` on a steps block whose style is not ticks")
    );
}

#[test]
fn the_pager_window_keeps_seven_slots_and_its_ends() {
    assert_eq!(shape(&pager(1).slots()), "1 2 3 4 5 … 20");
    assert_eq!(shape(&pager(5).slots()), "1 … 4 5 6 … 20");
    assert_eq!(shape(&pager(20).slots()), "1 … 16 17 18 19 20");
    assert_eq!(shape(&pager(99).slots()), "1 … 16 17 18 19 20");
    assert_eq!(shape(&page_window(2, 3)), "1 2 3");
    let total = Pagination::new(5u32).total(384u64).per_page(20u32).action("page");
    assert_eq!(
        (total.count(), total.range(), total.of()),
        (20, "81–100 of 384".into(), "Page 5 of 20".into())
    );
    let last = Pagination::new(20u32).total(384u64).action("page");
    assert_eq!(last.range(), "381–384 of 384");
}

#[test]
fn past_max_visible_the_middle_levels_fold_behind_the_root() {
    let six: Vec<NavCrumb> = ["A", "B", "C", "D", "E", "F"].map(level).to_vec();
    let t = trail(six.clone()).folds();
    assert_eq!(
        (t.shown, t.folded),
        (vec![Some(0), None, Some(4), Some(5)], vec![1, 2, 3])
    );
    let t = trail(six.clone()).max_visible(2u8).folds();
    assert_eq!((t.shown, t.folded), (vec![Some(0), None, Some(5)], vec![1, 2, 3, 4]));
    let t = trail(six).max_visible(6u8).folds();
    assert_eq!(t.folded, Vec::<usize>::new());
}

#[test]
fn the_samples_pass_the_check() {
    let all: Vec<Block> = blocks::samples()
        .into_iter()
        .filter(|(k, _)| ["steps", "nav", "pagination"].contains(k))
        .map(|(_, b)| b)
        .collect();
    assert_eq!(all.len(), 12);
    assert_eq!(Built::of(&Screen::new().id("s").blocks(all)).check(&[]), vec![]);
}
